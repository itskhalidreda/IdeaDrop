/**
 * IdeaDrop - Supabase Authentication & Profile Service
 * Manages email/password, OAuth, OTP verification, sessions, and profile updates.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
let shell = null;
try {
  shell = require('electron').shell;
} catch (_) {}

const {
  getSupabase,
  ensureClient,
  getCurrentSession,
  setCurrentSession
} = require('./client');

const {
  recordActiveSession,
  removeActiveSession,
  loadMultiSessions,
  saveMultiSessions,
  getCachedAvatar,
  cacheAvatarForUser,
  getSessionFilePath
} = require('./sessionStorage');

/**
 * Sign up a new user with Email and Password
 */
async function signUp(identifier, password, displayName = '', username = '') {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const cleanId = (identifier || '').trim();

    let signUpPayload = {
      email: cleanId,
      password,
      options: {
        data: {
          display_name: displayName.trim() || username.trim() || cleanId.split('@')[0],
          username: username.trim()
        },
        emailRedirectTo: 'http://localhost:3000'
      }
    };

    const { data, error } = await supabase.auth.signUp(signUpPayload);

    if (error) {
      return { success: false, error: error.message };
    }

    // Supabase anti-enumeration protection returns a user with empty identities when user already exists
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        error: 'User already registered'
      };
    }

    const isConfirmed = !!(data.user?.email_confirmed_at || data.user?.confirmed_at);

    if (!isConfirmed) {
      try {
        await supabase.auth.signOut();
      } catch (_) {}
      setCurrentSession(null);
      return {
        success: true,
        user: data.user,
        session: null,
        requiresEmailConfirmation: true
      };
    }

    if (data.session) {
      setCurrentSession(data.session);
    }
    if (data.session && data.user) {
      recordActiveSession(data.user, data.session);
    }
    return {
      success: true,
      user: data.user,
      session: data.session,
      requiresEmailConfirmation: false
    };
  } catch (err) {
    return { success: false, error: err.message || 'Unexpected signup error' };
  }
}

/**
 * Sign in an existing user with Email and Password
 */
async function signIn(identifier, password) {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    let currentSession = getCurrentSession() || getLocalStoredSession();
    if (currentSession?.user && currentSession?.access_token) {
      recordActiveSession(currentSession.user, currentSession);
    }

    const cleanId = (identifier || '').trim();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanId,
      password
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Strictly enforce email confirmation before establishing session or granting access
    const isConfirmed = !!(data.user?.email_confirmed_at || data.user?.confirmed_at);
    if (!isConfirmed) {
      try {
        await supabase.auth.signOut();
      } catch (_) {}
      setCurrentSession(null);
      return {
        success: false,
        error: 'Email not confirmed'
      };
    }

    const graceCheck = await checkAndHandleGracePeriodReactivation(supabase, data.user);
    if (!graceCheck.allowed) {
      return { success: false, error: graceCheck.error };
    }
    const finalUser = graceCheck.user || data.user;

    if (data.session) {
      data.session.user = finalUser;
      setCurrentSession(data.session);
    }
    if (finalUser && data.session) {
      recordActiveSession(finalUser, data.session);
    }
    return {
      success: true,
      user: finalUser,
      session: data.session,
      reactivatedFromDeletion: !!graceCheck.reactivatedFromDeletion
    };
  } catch (err) {
    return { success: false, error: err.message || 'Unexpected signin error' };
  }
}

/**
 * Sign in via OAuth (e.g. Google) using system browser and local loopback callback server
 */
async function signInWithOAuth(provider = 'google') {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };

  let currentSession = getCurrentSession();
  if (currentSession?.user && currentSession?.access_token) {
    recordActiveSession(currentSession.user, currentSession);
  }

  return new Promise(async (resolve) => {
    let server = null;
    let timeoutId = null;

    const cleanup = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (server) {
        try { server.close(); } catch (_) {}
        server = null;
      }
    };

    try {
      server = http.createServer(async (req, res) => {
        try {
          const reqUrl = new URL(req.url, `http://${req.headers.host}`);

          if (reqUrl.pathname === '/callback' && req.method === 'POST') {
            let body = '';
            req.on('data', chunk => { body += chunk; });
            req.on('end', async () => {
              try {
                const parsed = JSON.parse(body || '{}');
                const { access_token, refresh_token } = parsed;

                if (!access_token) {
                  res.writeHead(400, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: 'No access token provided' }));
                  cleanup();
                  return resolve({ success: false, error: 'Authentication failed: No access token returned' });
                }

                const { data, error } = await supabase.auth.setSession({
                  access_token,
                  refresh_token: refresh_token || access_token
                });

                if (error) {
                  res.writeHead(400, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: error.message }));
                  cleanup();
                  return resolve({ success: false, error: error.message });
                }

                setCurrentSession(data.session);
                if (data.user && data.session) {
                  recordActiveSession(data.user, data.session);
                }

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true }));
                cleanup();
                return resolve({
                  success: true,
                  user: data.user,
                  session: data.session
                });
              } catch (parseErr) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: parseErr.message }));
                cleanup();
                return resolve({ success: false, error: parseErr.message });
              }
            });
            return;
          }

          if (reqUrl.pathname === '/callback' && req.method === 'GET') {
            const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>IdeaDrop Authentication</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #FAF7F5; color: #000A3A; }
    .card { background: white; border: 2px solid #000A3A; border-radius: 16px; box-shadow: 4px 4px 0px #000A3A; padding: 2rem 2.5rem; text-align: center; max-width: 360px; }
    h2 { margin: 0 0 0.5rem; font-size: 1.25rem; }
    p { margin: 0; color: #6B696F; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Connecting to IdeaDrop...</h2>
    <p>Completing secure authentication. You may close this tab momentarily.</p>
  </div>
  <script>
    (function() {
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');

      if (access_token) {
        fetch('/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ access_token, refresh_token })
        }).then(() => {
          document.querySelector('h2').innerText = 'Signed in successfully!';
          document.querySelector('p').innerText = 'You can now close this tab and return to IdeaDrop.';
          setTimeout(() => window.close(), 1500);
        }).catch(() => {
          document.querySelector('h2').innerText = 'Connection error';
        });
      } else {
        const queryParams = new URLSearchParams(window.location.search);
        const code = queryParams.get('code');
        if (code) {
          document.querySelector('p').innerText = 'Exchanging authorization code...';
        }
      }
    })();
  </script>
</body>
</html>`;
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(html);
            return;
          }

          res.writeHead(404);
          res.end();
        } catch (serverErr) {
          cleanup();
          resolve({ success: false, error: serverErr.message });
        }
      });

      server.listen(0, '127.0.0.1', async () => {
        const port = server.address().port;
        const redirectUri = `http://127.0.0.1:${port}/callback`;

        try {
          const { data, error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
              redirectTo: redirectUri,
              skipBrowserRedirect: true
            }
          });

          if (error || !data?.url) {
            cleanup();
            return resolve({ success: false, error: error?.message || 'Failed to get OAuth login URL' });
          }

          if (shell) {
            shell.openExternal(data.url);
          } else {
            console.log('[Supabase OAuth] Open URL in browser:', data.url);
          }

          timeoutId = setTimeout(() => {
            cleanup();
            resolve({ success: false, error: 'Sign in timed out after 3 minutes. Please try again.' });
          }, 180000);
        } catch (oauthErr) {
          cleanup();
          console.error('[Supabase OAuth Error]:', oauthErr);
          const isNet = oauthErr.message?.includes('fetch failed') || oauthErr.message?.includes('ENOTFOUND');
          return resolve({
            success: false,
            error: isNet 
              ? 'Unable to connect to the server. Please check your internet connection.' 
              : 'Sign in failed. Please try again.'
          });
        }
      });

      server.on('error', (err) => {
        cleanup();
        resolve({ success: false, error: `Loopback server error: ${err.message}` });
      });
    } catch (err) {
      cleanup();
      resolve({ success: false, error: err.message });
    }
  });
}

/**
 * Sign out current active user
 */
async function signOut() {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    let currentSession = getCurrentSession() || getLocalStoredSession();
    const signingOutUserId = currentSession?.user?.id;
    await supabase.auth.signOut();
    if (signingOutUserId) {
      removeActiveSession(signingOutUserId);
    }
    setCurrentSession(null);
    const sessionFilePath = getSessionFilePath();
    if (sessionFilePath && fs.existsSync(sessionFilePath)) {
      try {
        fs.unlinkSync(sessionFilePath);
      } catch (_) {}
    }
    return { success: true };
  } catch (err) {
    console.error('[Supabase SignOut Error]:', err);
    if (err.message?.includes('fetch failed') || err.message?.includes('ENOTFOUND')) {
      return { success: true };
    }
    return { success: false, error: 'Sign out failed. Please try again.' };
  }
}

function getLocalStoredSession() {
  try {
    const sPath = getSessionFilePath() || path.join(__dirname, '..', '..', '..', 'data', 'auth_session.json');
    if (!fs.existsSync(sPath)) return null;
    const raw = fs.readFileSync(sPath, 'utf8');
    const data = JSON.parse(raw);
    for (const val of Object.values(data)) {
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          if (parsed && (parsed.access_token || parsed.user)) return parsed;
        } catch (_) {}
      } else if (val && (val.access_token || val.user)) {
        return val;
      }
    }
  } catch (_) {}
  return null;
}

function saveLocalStoredSession(session) {
  try {
    const sPath = getSessionFilePath() || path.join(__dirname, '..', '..', '..', 'data', 'auth_session.json');
    if (!fs.existsSync(sPath)) return;
    const raw = fs.readFileSync(sPath, 'utf8');
    const data = JSON.parse(raw);
    for (const k of Object.keys(data)) {
      if (k.endsWith('-auth-token')) {
        const parsed = typeof data[k] === 'string' ? JSON.parse(data[k]) : data[k];
        parsed.user = { ...(parsed.user || {}), ...(session.user || {}) };
        if (!session.user?.new_email && parsed.user?.new_email) {
          delete parsed.user.new_email;
        }
        data[k] = JSON.stringify(parsed);
        fs.writeFileSync(sPath, JSON.stringify(data, null, 2), 'utf8');
        break;
      }
    }
  } catch (e) {
    console.warn('[Supabase] Failed to persist local session update:', e);
  }
}

/**
 * Get current authenticated user and session (Offline-First with instant local cache)
 */
async function getCurrentUser() {
  ensureClient();
  const supabase = getSupabase();
  const localSession = getLocalStoredSession();
  let currentSession = getCurrentSession();
  if (localSession && localSession.user) {
    currentSession = localSession;
    setCurrentSession(localSession);
  }

  const enrichUserWithAvatar = (u) => {
    if (!u) return u;
    const cached = getCachedAvatar(u.id);
    if (cached) {
      u.cachedAvatar = cached;
      if (u.user_metadata) {
        u.user_metadata.cached_avatar = cached;
      }
    } else {
      const remoteUrl = u.user_metadata?.avatar_url || u.user_metadata?.picture;
      if (remoteUrl && remoteUrl.startsWith('http')) {
        cacheAvatarForUser(u.id, remoteUrl).then(base64 => {
          if (base64 && currentSession?.user) {
            currentSession.user.cachedAvatar = base64;
          }
        }).catch(() => {});
      }
    }
    return u;
  };

  if (!supabase) {
    const activeUser = enrichUserWithAvatar(currentSession?.user || null);
    return {
      user: activeUser,
      session: currentSession
    };
  }

  try {
    // Fetch both session and fresh user object from cloud (with 800ms timeout for instant offline fallback)
    const fetchPromise = Promise.all([
      supabase.auth.getSession().catch(() => ({ data: {} })),
      supabase.auth.getUser().catch(() => ({ data: {} }))
    ]).then(([sRes, uRes]) => {
      if (sRes?.data?.session) {
        currentSession = sRes.data.session;
      }
      if (uRes?.data?.user) {
        const freshUser = uRes.data.user;
        if (freshUser.email && freshUser.new_email && freshUser.email.toLowerCase() === freshUser.new_email.toLowerCase()) {
          delete freshUser.new_email;
        }
        if (!currentSession) {
          currentSession = { user: freshUser };
        } else {
          currentSession.user = { ...(currentSession.user || {}), ...freshUser };
          if (!freshUser.new_email && currentSession.user.new_email) {
            delete currentSession.user.new_email;
          }
        }
      }
      if (currentSession?.user) {
        setCurrentSession(currentSession);
        recordActiveSession(currentSession.user, currentSession);
        saveLocalStoredSession(currentSession);
      }
      return currentSession;
    }).catch(() => currentSession);

    const timeoutPromise = new Promise(resolve => setTimeout(() => resolve(currentSession), 800));
    await Promise.race([fetchPromise, timeoutPromise]);

    const activeUser = enrichUserWithAvatar(currentSession?.user || localSession?.user || null);
    return {
      user: activeUser,
      session: currentSession || localSession
    };
  } catch (err) {
    const fallbackUser = enrichUserWithAvatar(currentSession?.user || localSession?.user || null);
    return {
      user: fallbackUser,
      session: currentSession || localSession
    };
  }
}

let recoveryServer = null;
let recoveryTimeout = null;

function stopRecoveryServer() {
  if (recoveryTimeout) {
    clearTimeout(recoveryTimeout);
    recoveryTimeout = null;
  }
  if (recoveryServer) {
    try {
      recoveryServer.close();
    } catch (_) {}
    recoveryServer = null;
  }
}

/**
 * Start a local loopback server to capture password recovery authorization tokens
 */
function startRecoveryServer(onAuthorized) {
  stopRecoveryServer();

  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url, `http://${req.headers.host}`);

        // Handle POST /callback
        if (reqUrl.pathname === '/callback' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk; });
          req.on('end', async () => {
            try {
              const parsed = JSON.parse(body || '{}');
              const { access_token, refresh_token, code, token_hash } = parsed;

              ensureClient();
              const supabase = getSupabase();
              let authResult = null;

              if (access_token) {
                authResult = await supabase.auth.setSession({
                  access_token,
                  refresh_token: refresh_token || access_token
                });
              } else if (code) {
                authResult = await supabase.auth.exchangeCodeForSession(code);
              } else if (token_hash) {
                authResult = await supabase.auth.verifyOtp({
                  token_hash,
                  type: 'recovery'
                });
              }

              if (authResult?.error) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: authResult.error.message }));
                return;
              }

              if (authResult?.data?.session) {
                setCurrentSession(authResult.data.session);
                if (authResult.data.user) {
                  recordActiveSession(authResult.data.user, authResult.data.session);
                }
              }

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: true }));

              // Notify caller that user is authorized to reset password
              if (typeof onAuthorized === 'function') {
                onAuthorized({
                  user: authResult?.data?.user || null,
                  session: authResult?.data?.session || null
                });
              }

              // Gracefully close recovery server after 3 seconds
              setTimeout(() => {
                stopRecoveryServer();
              }, 3000);
            } catch (err) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        // Handle GET /callback (renders confirmation page in user's browser)
        if (reqUrl.pathname === '/callback' && req.method === 'GET') {
          const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>IdeaDrop - Password Reset</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      background: #FAF7F5;
      color: #000A3A;
      padding: 1.5rem;
    }
    .card {
      background: #FFFFFF;
      border: 2px solid #000A3A;
      border-radius: 16px;
      box-shadow: 4px 4px 0px #000A3A;
      padding: 2.25rem 2rem;
      text-align: center;
      max-width: 400px;
      width: 100%;
    }
    .icon-box {
      width: 56px;
      height: 56px;
      border-radius: 14px;
      border: 2px solid #000A3A;
      background: #FE8A5F;
      color: #000A3A;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1.25rem auto;
      transition: all 0.2s ease;
    }
    .icon-box.success {
      background: #10B981;
      color: #FFFFFF;
    }
    .icon-box.error {
      background: #EF4444;
      color: #FFFFFF;
    }
    h2 {
      margin: 0 0 0.5rem;
      font-size: 1.25rem;
      font-weight: 800;
    }
    p {
      margin: 0 0 1rem;
      color: #6B696F;
      font-size: 0.9rem;
      line-height: 1.45;
    }
    .badge {
      display: inline-block;
      padding: 0.35rem 0.85rem;
      background: #FAF7F5;
      border: 1.5px solid #000A3A;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 700;
      color: #000A3A;
    }
    .spinner {
      width: 24px;
      height: 24px;
      border: 3px solid rgba(0, 10, 58, 0.15);
      border-top-color: #000A3A;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0.5rem auto;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <div class="card">
    <div id="iconBox" class="icon-box">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
      </svg>
    </div>
    <h2 id="titleText">Authorizing Password Reset...</h2>
    <p id="descText">Connecting to IdeaDrop. Please wait a moment...</p>
    <div id="loader" class="spinner"></div>
    <div id="statusBadge" class="badge" style="display:none;">Ready</div>
  </div>

  <script>
    (function() {
      const hash = window.location.hash.substring(1);
      const hashParams = new URLSearchParams(hash);
      const queryParams = new URLSearchParams(window.location.search);

      const access_token = hashParams.get('access_token');
      const refresh_token = hashParams.get('refresh_token');
      const token_hash = queryParams.get('token_hash');
      const code = queryParams.get('code');
      const error_description = hashParams.get('error_description') || queryParams.get('error_description');

      const iconBox = document.getElementById('iconBox');
      const titleText = document.getElementById('titleText');
      const descText = document.getElementById('descText');
      const loader = document.getElementById('loader');
      const badge = document.getElementById('statusBadge');

      if (error_description) {
        if (loader) loader.style.display = 'none';
        iconBox.className = 'icon-box error';
        titleText.innerText = 'Reset Link Invalid';
        descText.innerText = decodeURIComponent(error_description).replace(/\\+/g, ' ');
        return;
      }

      const payload = {};
      if (access_token) {
        payload.access_token = access_token;
        payload.refresh_token = refresh_token;
      } else if (code) {
        payload.code = code;
      } else if (token_hash) {
        payload.token_hash = token_hash;
      }

      if (payload.access_token || payload.code || payload.token_hash) {
        fetch('/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => {
          if (loader) loader.style.display = 'none';
          if (data.success) {
            iconBox.className = 'icon-box success';
            iconBox.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            titleText.innerText = 'Password Reset Authorized!';
            descText.innerText = 'You can now return to IdeaDrop to set your new password.';
            badge.style.display = 'inline-block';
            badge.innerText = 'Closing in 2s...';
            setTimeout(() => {
              window.close();
            }, 2500);
          } else {
            iconBox.className = 'icon-box error';
            titleText.innerText = 'Authorization Error';
            descText.innerText = data.error || 'Failed to verify recovery token. Please try again.';
          }
        })
        .catch(() => {
          if (loader) loader.style.display = 'none';
          iconBox.className = 'icon-box error';
          titleText.innerText = 'Connection Error';
          descText.innerText = 'Could not reach IdeaDrop desktop app. Please make sure IdeaDrop is running.';
        });
      } else {
        if (loader) loader.style.display = 'none';
        titleText.innerText = 'No Reset Token Found';
        descText.innerText = 'The link does not appear to contain a valid reset token.';
      }
    })();
  </script>
</body>
</html>`;
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(html);
          return;
        }

        res.writeHead(404);
        res.end();
      } catch (err) {
        res.writeHead(500);
        res.end();
      }
    });

    const tryListen = (portToTry) => {
      server.listen(portToTry, '127.0.0.1', () => {
        recoveryServer = server;
        const actualPort = server.address().port;
        // 10 minutes timeout to clean up idle server
        recoveryTimeout = setTimeout(() => {
          stopRecoveryServer();
        }, 10 * 60 * 1000);
        resolve({ port: actualPort });
      });

      server.on('error', (err) => {
        if (portToTry !== 0 && err.code === 'EADDRINUSE') {
          tryListen(0);
        } else {
          resolve({ port: 0, error: err.message });
        }
      });
    };

    tryListen(54321);
  });
}

/**
 * Send password reset email with loopback callback listener
 */
async function requestPasswordReset(email, onAuthorized) {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };

  try {
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    const serverInfo = await startRecoveryServer(onAuthorized);
    if (!serverInfo.port) {
      return { success: false, error: 'Failed to start local recovery listener.' };
    }

    const redirectUri = `http://127.0.0.1:${serverInfo.port}/callback`;

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: redirectUri
    });

    if (error) {
      stopRecoveryServer();
      console.error('[Supabase ResetPassword Error]:', error);
      const isRateLimit = error.message?.toLowerCase().includes('rate limit') || 
                          error.message?.toLowerCase().includes('too many') ||
                          error.status === 429;
      if (isRateLimit) {
        return {
          success: false,
          error: 'Too many requests: Please wait a few minutes before trying again.'
        };
      }
      return {
        success: false,
        error: error.message || 'Unable to send recovery email. Please try again.'
      };
    }

    return {
      success: true,
      port: serverInfo.port,
      redirectUri
    };
  } catch (err) {
    stopRecoveryServer();
    console.error('[Supabase ResetPassword Exception]:', err);
    return {
      success: false,
      error: 'Unable to connect to the server. Please check your internet connection.'
    };
  }
}

/**
 * Send password reset email (convenience facade)
 */
async function resetPassword(email, onAuthorized) {
  return await requestPasswordReset(email, onAuthorized);
}

/**
 * Verify OTP confirmation code sent to email
 */
async function verifyOtp(email, token) {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const cleanToken = (token || '').trim().replace(/[\s\-]/g, '');
    let { data, error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: cleanToken,
      type: 'recovery'
    });

    if (error) {
      const fallback = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: cleanToken,
        type: 'email'
      });
      if (fallback.error) {
        return { success: false, error: error.message || fallback.error.message };
      }
      data = fallback.data;
    }

    if (data?.session) {
      setCurrentSession(data.session);
      if (data?.user) {
        recordActiveSession(data.user, data.session);
      }
    }

    return {
      success: true,
      user: data?.user || null,
      session: data?.session || null
    };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to verify confirmation code' };
  }
}

/**
 * Verify Email OTP
 */
async function verifyEmailOtp(email, token, type = 'recovery') {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    let { data, error } = await supabase.auth.verifyOtp({
      email: (email || '').trim(),
      token: (token || '').trim(),
      type: type || 'recovery'
    });

    if (error) {
      if (type === 'recovery' || type === 'email_change') {
        const fb = await supabase.auth.verifyOtp({
          email: (email || '').trim(),
          token: (token || '').trim(),
          type: 'email'
        });
        if (!fb.error) {
          data = fb.data;
          error = null;
        }
      }
    }

    if (error) {
      return { success: false, error: error.message };
    }

    if (data?.session) {
      setCurrentSession(data.session);
    }
    const refreshed = await getCurrentUser();
    if (refreshed.user && (refreshed.session || data?.session)) {
      recordActiveSession(refreshed.user, refreshed.session || data.session);
    }

    return {
      success: true,
      user: refreshed.user || data?.user,
      session: refreshed.session || data?.session
    };
  } catch (err) {
    console.error('[Supabase SignOut Error]:', err);
    if (err.message?.includes('fetch failed') || err.message?.includes('ENOTFOUND')) {
      return { success: true };
    }
    return { success: false, error: 'Sign out failed. Please try again.' };
  }
}

/**
 * Update current user profile
 */
async function updateProfile(updates = {}) {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const payload = {};
    const metadataUpdates = {};

    if (updates.displayName !== undefined && updates.displayName !== null) {
      metadataUpdates.display_name = updates.displayName.trim();
    }
    if (updates.firstName !== undefined && updates.firstName !== null) {
      metadataUpdates.first_name = updates.firstName.trim();
    }
    if (updates.lastName !== undefined && updates.lastName !== null) {
      metadataUpdates.last_name = updates.lastName.trim();
    }
    if (updates.username !== undefined && updates.username !== null) {
      metadataUpdates.username = updates.username.trim().replace(/^@+/, '');
    }
    if (updates.phone !== undefined && updates.phone !== null) {
      metadataUpdates.phone = updates.phone.trim();
    }
    if (updates.collaborationRequest !== undefined) {
      metadataUpdates.collaboration_request = Boolean(updates.collaborationRequest);
    }
    if (updates.blockedUsers !== undefined) {
      metadataUpdates.blocked_users = Array.isArray(updates.blockedUsers) ? updates.blockedUsers : [];
    }
    if (updates.avatarUrl !== undefined && updates.avatarUrl !== null) {
      const url = updates.avatarUrl.trim();
      if (url.startsWith('data:')) {
        metadataUpdates.avatar_url = 'custom';
      } else {
        metadataUpdates.avatar_url = url;
      }
    }

    if (metadataUpdates.first_name !== undefined || metadataUpdates.last_name !== undefined) {
      let currentSession = getCurrentSession() || getLocalStoredSession();
      const f = metadataUpdates.first_name !== undefined ? metadataUpdates.first_name : (currentSession?.user?.user_metadata?.first_name || '');
      const l = metadataUpdates.last_name !== undefined ? metadataUpdates.last_name : (currentSession?.user?.user_metadata?.last_name || '');
      metadataUpdates.full_name = `${f} ${l}`.trim();
      if (!metadataUpdates.display_name && metadataUpdates.full_name) {
        metadataUpdates.display_name = metadataUpdates.full_name;
      }
    }

    if (Object.keys(metadataUpdates).length > 0) {
      payload.data = metadataUpdates;
    }
    if (updates.email && updates.email.trim()) {
      payload.email = updates.email.trim();
    }
    if (updates.newPassword && updates.newPassword.trim()) {
      payload.password = updates.newPassword.trim();
    }

    let remoteUser = null;
    let remoteError = null;
    try {
      const { data, error } = await supabase.auth.updateUser(payload);
      if (error) {
        remoteError = error.message;
      } else {
        remoteUser = data?.user;
      }
    } catch (netErr) {
      remoteError = netErr.message;
    }

    try {
      const { data: refData } = await supabase.auth.refreshSession();
      if (refData?.session) {
        setCurrentSession(refData.session);
      }
    } catch (_) {}

    let currentSession = getCurrentSession() || getLocalStoredSession();
    if (currentSession?.user) {
      currentSession.user.user_metadata = {
        ...(currentSession.user.user_metadata || {}),
        ...metadataUpdates
      };
      if (remoteUser) {
        currentSession.user = remoteUser;
      }
      setCurrentSession(currentSession);
      recordActiveSession(currentSession.user, currentSession);

      return {
        success: true,
        user: currentSession.user,
        emailUpdateSent: !!updates.email && (remoteUser?.new_email || false),
        remoteError
      };
    }

    if (remoteError) {
      return { success: false, error: remoteError };
    }

    return {
      success: true,
      user: remoteUser,
      emailUpdateSent: !!updates.email && (remoteUser?.new_email || false)
    };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to update profile' };
  }
}


/**
 * Check and handle 14-day grace period reactivation or expiration
 */
async function checkAndHandleGracePeriodReactivation(supabase, user) {
  if (!user || !user.user_metadata) return { allowed: true, user };

  const isPending = user.user_metadata.is_pending_deletion;
  const scheduledStr = user.user_metadata.scheduled_deletion_at;

  if (!isPending || !scheduledStr) {
    return { allowed: true, user };
  }

  const scheduledTime = new Date(scheduledStr).getTime();
  const now = Date.now();

  if (now < scheduledTime) {
    // Within 14 days -> Automatically cancel deletion and restore account!
    console.log('[Supabase Auth] User logged in within 14-day grace period. Cancelling deletion and restoring account...');
    try {
      const { data: updated, error } = await supabase.auth.updateUser({
        data: {
          is_pending_deletion: false,
          scheduled_deletion_at: null
        }
      });
      if (!error && updated?.user) {
        user = updated.user;
      } else {
        user.user_metadata.is_pending_deletion = false;
        user.user_metadata.scheduled_deletion_at = null;
      }
    } catch (e) {
      console.warn('[Supabase Auth] Reactivation metadata update note:', e);
      user.user_metadata.is_pending_deletion = false;
      user.user_metadata.scheduled_deletion_at = null;
    }
    return { allowed: true, user, reactivatedFromDeletion: true };
  } else {
    // 14 days passed -> Permanent wipe!
    console.log('[Supabase Auth] 14-day grace period expired. Permanently wiping account and notes...');
    try {
      await supabase.from('notes').delete().eq('user_id', user.id);
      await supabase.rpc('delete_user');
    } catch (_) {}
    await signOut();
    return {
      allowed: false,
      error: 'This account was permanently deleted because 14 days passed since deletion was requested.'
    };
  }
}

/**
 * Delete account data & sign out
 */
async function deleteAccount() {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const { user } = await getCurrentUser();
    if (user && user.id) {
      // 1. Delete all user notes from cloud database
      try {
        await supabase.from('notes').delete().eq('user_id', user.id);
      } catch (e) {
        console.warn('[Supabase] Notes deletion on account delete warning:', e);
      }

      // 2. Try deleting from auth.users via RPC delete_user()
      let authDeleted = false;
      try {
        const { error: rpcErr } = await supabase.rpc('delete_user');
        if (!rpcErr) {
          authDeleted = true;
          console.log('[Supabase] User successfully deleted from auth.users via delete_user RPC');
        } else {
          console.warn('[Supabase] delete_user RPC note:', rpcErr.message);
        }
      } catch (rpcEx) {
        console.warn('[Supabase] delete_user RPC exception:', rpcEx.message);
      }

      // 3. Try deleting via service role key if configured
      if (!authDeleted && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        try {
          const { createClient } = require('@supabase/supabase-js');
          const adminSupabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
            auth: { autoRefreshToken: false, persistSession: false }
          });
          const { error: adminErr } = await adminSupabase.auth.admin.deleteUser(user.id);
          if (!adminErr) {
            authDeleted = true;
            console.log('[Supabase] User successfully deleted from auth.users via admin client');
          } else {
            console.warn('[Supabase] Admin deleteUser error:', adminErr.message);
          }
        } catch (adminEx) {
          console.warn('[Supabase] Admin client exception:', adminEx.message);
        }
      }
    }

    // 4. Always wipe local session and sign out
    await signOut();
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to delete account' };
  }
}

/**
 * Unlink an identity provider
 */
async function unlinkIdentity(provider = 'google') {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const { data: idData, error: idErr } = await supabase.auth.getUserIdentities();
    if (idErr) {
      return { success: false, error: idErr.message };
    }
    const identities = idData?.identities || [];
    const targetIdentity = identities.find(i => i.provider === provider);
    if (!targetIdentity) {
      return { success: false, error: `No linked ${provider} account found.` };
    }
    if (identities.length <= 1) {
      return { success: false, error: 'Cannot unlink the only sign-in method on your account. Set a password first.' };
    }

    const { error: unlinkErr } = await supabase.auth.unlinkIdentity(targetIdentity);
    if (unlinkErr) {
      console.error('[Supabase Unlink Error] Manual linking is disabled in project configuration:', unlinkErr);
      return {
        success: false,
        error: 'Unable to unlink account at this time. Please try again later.'
      };
    }

    const { data: refreshedUser } = await supabase.auth.getUser();
    if (refreshedUser?.user) {
      let currentSession = getCurrentSession() || getLocalStoredSession();
      if (currentSession) {
        currentSession = {
          ...currentSession,
          user: refreshedUser.user
        };
        setCurrentSession(currentSession);
        recordActiveSession(refreshedUser.user, currentSession);
      }
    }

    return { success: true, user: refreshedUser?.user || getCurrentSession()?.user };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to unlink account' };
  }
}

/**
 * Change user password directly (no email/OTP needed when already logged in)
 */
async function changePassword(currentPassword, newPassword) {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };

  try {
    const { user } = await getCurrentUser();
    if (!user || !user.email) {
      return { success: false, error: 'You must be signed in to change your password.' };
    }

    const cleanNew = (newPassword || '').trim();
    if (cleanNew.length < 6) {
      return { success: false, error: 'New password must be at least 6 characters.' };
    }

    // If current password is provided, verify it first against Supabase
    if (currentPassword && currentPassword.trim()) {
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword.trim()
      });
      if (verifyErr) {
        return { success: false, error: 'Current password is incorrect.' };
      }
    }

    // Directly update password on the authenticated user without sending emails
    const { data, error: updateErr } = await supabase.auth.updateUser({
      password: cleanNew
    });

    if (updateErr) {
      return { success: false, error: updateErr.message };
    }

    if (data?.user) {
      let currentSession = getCurrentSession() || getLocalStoredSession();
      if (currentSession) {
        currentSession.user = data.user;
        setCurrentSession(currentSession);
        recordActiveSession(data.user, currentSession);
      }
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to update password' };
  }
}

/**
 * Change user email address with current password confirmation
 */
async function switchSession(userId) {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Database service unavailable' };

  try {
    let currentSession = getCurrentSession() || getLocalStoredSession();
    if (currentSession?.user && currentSession?.access_token) {
      recordActiveSession(currentSession.user, currentSession);
    }

    const map = loadMultiSessions();
    const entry = map[userId];
    if (!entry || !entry.session || !entry.session.access_token) {
      return { success: false, error: 'No saved credentials for this account' };
    }

    const { data, error } = await supabase.auth.setSession({
      access_token: entry.session.access_token,
      refresh_token: entry.session.refresh_token
    });

    if (error) {
      return { success: false, error: error.message };
    }

    setCurrentSession(data.session);
    if (data.session && data.user) {
      recordActiveSession(data.user, data.session);
    }

    return {
      success: true,
      user: data.user,
      session: data.session
    };
  } catch (err) {
    console.error('[Supabase SignOut Error]:', err);
    if (err.message?.includes('fetch failed') || err.message?.includes('ENOTFOUND')) {
      return { success: true };
    }
    return { success: false, error: 'Sign out failed. Please try again.' };
  }
}

/**
 * Return list of active sessions
 */
function getActiveSessionsList() {
  const map = loadMultiSessions();
  let currentSession = getCurrentSession();
  const activeId = currentSession?.user?.id;

  return Object.values(map).map(item => ({
    id: item.userId,
    userId: item.userId,
    email: item.email,
    displayName: item.displayName || item.email.split('@')[0],
    avatarUrl: getCachedAvatar(item.userId) || item.avatarUrl || 'initial',
    isActive: item.userId === activeId,
    lastActive: item.lastActive || 0
  })).sort((a, b) => b.lastActive - a.lastActive);
}

module.exports = {
  signUp,
  signIn,
  signInWithOAuth,
  signOut,
  getLocalStoredSession,
  getCurrentUser,
  resetPassword,
  requestPasswordReset,
  stopRecoveryServer,
  verifyOtp,
  verifyEmailOtp,
  updateProfile,
  deleteAccount,
  changePassword,
  switchSession,
  getActiveSessionsList
};
