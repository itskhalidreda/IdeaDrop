// Provide WebSocket polyfill for Electron's embedded Node runtime (< 22)
try {
  if (typeof global.WebSocket === 'undefined') {
    global.WebSocket = require('ws');
  }
} catch (_) {}

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const http = require('http');
let shell = null;
try {
  shell = require('electron').shell;
} catch (_) {}

const SUPABASE_URL = 'https://iyhpcjafclepqzvordxl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_gMmv5fH9ETwITMksi3U0ew_dE6QKcN9';

let supabase = null;
let currentSession = null;
let sessionFilePath = null;

/**
 * Custom file-backed storage provider for Supabase in Electron / Node
 */
function createAuthStorage(filePath) {
  sessionFilePath = filePath;
  return {
    getItem: (key) => {
      try {
        if (!fs.existsSync(sessionFilePath)) return null;
        const data = JSON.parse(fs.readFileSync(sessionFilePath, 'utf8'));
        return data[key] || null;
      } catch (err) {
        return null;
      }
    },
    setItem: (key, value) => {
      try {
        let data = {};
        if (fs.existsSync(sessionFilePath)) {
          try {
            data = JSON.parse(fs.readFileSync(sessionFilePath, 'utf8'));
          } catch (_) {}
        }
        data[key] = value;
        fs.writeFileSync(sessionFilePath, JSON.stringify(data, null, 2), 'utf8');
      } catch (err) {
        console.error('[SupabaseStorage] Failed to set item:', err);
      }
    },
    removeItem: (key) => {
      try {
        if (!fs.existsSync(sessionFilePath)) return;
        const data = JSON.parse(fs.readFileSync(sessionFilePath, 'utf8'));
        delete data[key];
        fs.writeFileSync(sessionFilePath, JSON.stringify(data, null, 2), 'utf8');
      } catch (err) {
        console.error('[SupabaseStorage] Failed to remove item:', err);
      }
    }
  };
}

let multiSessionsFilePath = null;

function getMultiSessionsFilePath() {
  if (multiSessionsFilePath) return multiSessionsFilePath;
  let dir = sessionFilePath ? path.dirname(sessionFilePath) : path.join(__dirname, '..', '..', 'data');
  try {
    const { app } = require('electron');
    if (app && app.isPackaged) {
      dir = path.join(app.getPath('userData'), 'data');
    }
  } catch (_) {}
  multiSessionsFilePath = path.join(dir, 'multi_sessions.json');
  return multiSessionsFilePath;
}

function loadMultiSessions() {
  try {
    const p = getMultiSessionsFilePath();
    if (!fs.existsSync(p)) return {};
    return JSON.parse(fs.readFileSync(p, 'utf8')) || {};
  } catch (_) {
    return {};
  }
}

function saveMultiSessions(map) {
  try {
    const p = getMultiSessionsFilePath();
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(p, JSON.stringify(map || {}, null, 2), 'utf8');
  } catch (err) {
    console.warn('[Supabase] Failed to write multi sessions:', err);
  }
}

function recordActiveSession(user, session) {
  if (!user?.id || !session?.access_token) return;
  const map = loadMultiSessions();
  map[user.id] = {
    userId: user.id,
    email: user.email,
    displayName: user.user_metadata?.display_name || user.email.split('@')[0],
    avatarUrl: user.user_metadata?.avatar_url || 'initial',
    session: {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at,
      user: session.user
    },
    lastActive: Date.now()
  };
  saveMultiSessions(map);
}

function removeActiveSession(userId) {
  if (!userId) return;
  const map = loadMultiSessions();
  delete map[userId];
  saveMultiSessions(map);
}

async function switchSession(userId) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service not initialized' };
  // Before switching away, save current active session
  if (currentSession?.user && currentSession?.access_token) {
    recordActiveSession(currentSession.user, currentSession);
  }
  const map = loadMultiSessions();
  const target = map[userId];
  if (!target || !target.session) {
    return { success: false, reason: 'requires_login', error: 'No active session found' };
  }
  try {
    const { data, error } = await supabase.auth.setSession({
      access_token: target.session.access_token,
      refresh_token: target.session.refresh_token
    });
    if (error) {
      removeActiveSession(userId);
      return { success: false, reason: 'requires_login', error: error.message };
    }
    currentSession = data.session;
    recordActiveSession(data.user, data.session);
    return {
      success: true,
      user: data.user,
      session: data.session
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

function getActiveSessionsList() {
  const map = loadMultiSessions();
  // Ensure current active session is recorded if present
  if (currentSession?.user && currentSession?.access_token && !map[currentSession.user.id]) {
    recordActiveSession(currentSession.user, currentSession);
  }
  const freshMap = loadMultiSessions();
  const list = [];
  for (const [id, item] of Object.entries(freshMap)) {
    if (item && item.session) {
      list.push({
        id: item.userId || id,
        email: item.email || '',
        displayName: item.displayName || '',
        avatarUrl: item.avatarUrl || 'initial',
        lastActive: item.lastActive || 0
      });
    }
  }
  return list;
}

/**
 * Initialize the Supabase Client with persistent session
 */
function init(dataDir) {
  try {
    const authStorage = createAuthStorage(path.join(dataDir, 'auth_session.json'));
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        storage: authStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
      },
      realtime: {
        transport: global.WebSocket
      }
    });

    // Listen to auth state transitions
    supabase.auth.onAuthStateChange((_event, session) => {
      currentSession = session;
      if (session?.user) {
        recordActiveSession(session.user, session);
      }
    });

    // Check existing session
    supabase.auth.getSession().then(({ data }) => {
      currentSession = data?.session || null;
      if (currentSession?.user) {
        recordActiveSession(currentSession.user, currentSession);
      }
    }).catch(err => {
      console.warn('[Supabase] Error checking initial session:', err);
    });

    return true;
  } catch (err) {
    console.error('[Supabase] Init error:', err);
    return false;
  }
}

// Helper to guarantee Supabase is always instantiated
function ensureClient() {
  if (supabase) return true;
  let defaultDataDir = path.join(__dirname, '..', '..', 'data');
  try {
    const { app } = require('electron');
    if (app && app.isPackaged) {
      defaultDataDir = path.join(app.getPath('userData'), 'data');
    }
  } catch (_) {}
  if (!fs.existsSync(defaultDataDir)) {
    try { fs.mkdirSync(defaultDataDir, { recursive: true }); } catch (_) {}
  }
  return init(defaultDataDir);
}

// Auto-initialize immediately at module load time
try {
  ensureClient();
} catch (e) {
  console.warn('[Supabase] Module auto-init warning:', e);
}

/**
 * Sign up a new user with Email or Phone and Password
 */
async function signUp(identifier, password, displayName = '', username = '', isPhone = false) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const cleanId = (identifier || '').trim();
    const effectiveIsPhone = isPhone || (!cleanId.includes('@') && /^[\d\+\s\-\(\)]+$/.test(cleanId));

    let signUpPayload = { password };
    const metadata = {
      display_name: displayName.trim() || username.trim() || cleanId.split('@')[0],
      username: username.trim()
    };

    if (effectiveIsPhone) {
      let phone = cleanId.replace(/[\s\-\(\)]/g, '');
      if (!phone.startsWith('+')) {
        phone = '+' + phone;
      }
      signUpPayload.phone = phone;
      signUpPayload.options = { data: metadata };
    } else {
      signUpPayload.email = cleanId;
      signUpPayload.options = { data: metadata };
    }

    const { data, error } = await supabase.auth.signUp(signUpPayload);

    if (error) {
      if (error.code === 'phone_provider_disabled') {
        return {
          success: false,
          error: 'phone_provider_disabled',
          message: 'Phone signups are currently disabled in Supabase. Please use Email or Google.'
        };
      }
      return { success: false, error: error.message };
    }

    currentSession = data.session;
    if (data.session && data.user) {
      recordActiveSession(data.user, data.session);
    }
    return {
      success: true,
      user: data.user,
      session: data.session,
      requiresEmailConfirmation: !data.session && !!data.user
    };
  } catch (err) {
    return { success: false, error: err.message || 'Unexpected signup error' };
  }
}

/**
 * Sign in an existing user with Email or Phone and Password
 */
async function signIn(identifier, password, isPhone = false) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    // Before signing in to another account, preserve the current active session
    if (currentSession?.user && currentSession?.access_token) {
      recordActiveSession(currentSession.user, currentSession);
    }

    const cleanId = (identifier || '').trim();
    const effectiveIsPhone = isPhone || (!cleanId.includes('@') && /^[\d\+\s\-\(\)]+$/.test(cleanId));

    let signInPayload = { password };
    if (effectiveIsPhone) {
      let phone = cleanId.replace(/[\s\-\(\)]/g, '');
      if (!phone.startsWith('+')) {
        phone = '+' + phone;
      }
      signInPayload.phone = phone;
    } else {
      signInPayload.email = cleanId;
    }

    const { data, error } = await supabase.auth.signInWithPassword(signInPayload);

    if (error) {
      if (error.code === 'phone_provider_disabled') {
        return {
          success: false,
          error: 'phone_provider_disabled',
          message: 'Phone sign-in is currently disabled in Supabase. Please use Email or Google.'
        };
      }
      return { success: false, error: error.message };
    }

    currentSession = data.session;
    if (data.user && data.session) {
      recordActiveSession(data.user, data.session);
    }
    return {
      success: true,
      user: data.user,
      session: data.session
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
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };

  // Preserve current session before starting OAuth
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

          if (reqUrl.pathname === '/auth/callback') {
            const code = reqUrl.searchParams.get('code');
            const error = reqUrl.searchParams.get('error') || reqUrl.searchParams.get('error_description');

            if (error) {
              res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end('<html><body style="font-family:sans-serif;text-align:center;padding:50px;"><h2>Authentication Failed</h2><p>' + error + '</p></body></html>');
              cleanup();
              return resolve({ success: false, error });
            }

            if (code) {
              const { data, error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
              if (exchangeErr) {
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end('<html><body style="font-family:sans-serif;text-align:center;padding:50px;"><h2>Authentication Error</h2><p>' + exchangeErr.message + '</p></body></html>');
                cleanup();
                return resolve({ success: false, error: exchangeErr.message });
              }

              currentSession = data.session;
              if (data.user && data.session) {
                recordActiveSession(data.user, data.session);
              }
              res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end(`
                <!DOCTYPE html>
                <html>
                  <head><meta charset="utf-8"><title>IdeaDrop - Signed In</title></head>
                  <body style="font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#FAF7F5;color:#000A3A;">
                    <div style="background:white;border:2px solid #000A3A;box-shadow:4px 4px 0px #000A3A;border-radius:16px;padding:32px 40px;text-align:center;max-width:380px;">
                      <h2 style="margin:0 0 8px 0;font-size:20px;">🎉 Welcome to IdeaDrop!</h2>
                      <p style="color:#6B696F;font-size:13px;line-height:1.5;margin:0 0 20px 0;">You have successfully signed in. You can close this tab and return to the desktop app.</p>
                      <button onclick="window.close()" style="background:#FE8A5F;color:#000A3A;font-weight:bold;border:1px solid #000A3A;padding:8px 18px;border-radius:10px;cursor:pointer;font-size:12px;">Close Tab</button>
                    </div>
                  </body>
                </html>
              `);
              setTimeout(cleanup, 1000);
              return resolve({
                success: true,
                user: data.user,
                session: data.session
              });
            }
          }

          if (reqUrl.pathname === '/auth/token') {
            const accessToken = reqUrl.searchParams.get('access_token');
            const refreshToken = reqUrl.searchParams.get('refresh_token');
            if (accessToken) {
              const { data, error: setErr } = await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken || ''
              });
              if (setErr) {
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end('<html><body><h2>Authentication Error: ' + setErr.message + '</h2></body></html>');
                cleanup();
                return resolve({ success: false, error: setErr.message });
              }
              currentSession = data.session;
              if (data.user && data.session) {
                recordActiveSession(data.user, data.session);
              }
              res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end(`
                <!DOCTYPE html>
                <html>
                  <head><meta charset="utf-8"><title>IdeaDrop - Signed In</title></head>
                  <body style="font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#FAF7F5;color:#000A3A;">
                    <div style="background:white;border:2px solid #000A3A;box-shadow:4px 4px 0px #000A3A;border-radius:16px;padding:32px 40px;text-align:center;max-width:380px;">
                      <h2 style="margin:0 0 8px 0;font-size:20px;">🎉 Welcome to IdeaDrop!</h2>
                      <p style="color:#6B696F;font-size:13px;line-height:1.5;margin:0 0 20px 0;">You have successfully signed in. You can close this tab and return to the desktop app.</p>
                      <button onclick="window.close()" style="background:#FE8A5F;color:#000A3A;font-weight:bold;border:1px solid #000A3A;padding:8px 18px;border-radius:10px;cursor:pointer;font-size:12px;">Close Tab</button>
                    </div>
                  </body>
                </html>
              `);
              setTimeout(cleanup, 1000);
              return resolve({
                success: true,
                user: data.user,
                session: data.session
              });
            }
          }

          // HTML redirect for hash fragment
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`
            <html>
              <body>
                <script>
                  if (window.location.hash) {
                    const params = new URLSearchParams(window.location.hash.substring(1));
                    const access_token = params.get('access_token');
                    const refresh_token = params.get('refresh_token');
                    if (access_token) {
                      window.location.href = '/auth/token?access_token=' + encodeURIComponent(access_token) + '&refresh_token=' + encodeURIComponent(refresh_token || '');
                    }
                  }
                </script>
              </body>
            </html>
          `);
        } catch (e) {
          cleanup();
          resolve({ success: false, error: e.message });
        }
      });

      server.listen(0, '127.0.0.1', async () => {
        const port = server.address().port;
        const redirectUrl = `http://localhost:${port}/auth/callback`;

        const { data, error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: redirectUrl,
            skipBrowserRedirect: true
          }
        });

        if (error || !data?.url) {
          cleanup();
          return resolve({ success: false, error: error?.message || 'Failed to generate OAuth URL' });
        }

        if (shell && shell.openExternal) {
          shell.openExternal(data.url);
        }

        timeoutId = setTimeout(() => {
          cleanup();
          resolve({ success: false, error: 'Authentication timed out. Please try again.' });
        }, 180000);
      });

      server.on('error', (err) => {
        cleanup();
        resolve({ success: false, error: 'Could not launch local auth listener: ' + err.message });
      });

    } catch (err) {
      cleanup();
      resolve({ success: false, error: err.message });
    }
  });
}

/**
 * Sign out current user
 */
async function signOut() {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const signingOutUserId = currentSession?.user?.id;
    await supabase.auth.signOut();
    if (signingOutUserId) {
      removeActiveSession(signingOutUserId);
    }
    currentSession = null;
    if (sessionFilePath && fs.existsSync(sessionFilePath)) {
      try {
        fs.unlinkSync(sessionFilePath);
      } catch (_) {}
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Get current authenticated user and session
 */
async function getCurrentUser() {
  ensureClient();
  if (!supabase) return { user: null, session: null };
  try {
    const { data } = await supabase.auth.getSession();
    currentSession = data?.session || null;
    return {
      user: currentSession?.user || null,
      session: currentSession
    };
  } catch (err) {
    return { user: null, session: null };
  }
}

/**
 * Send password reset email
 */
async function resetPassword(email) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) {
      if (error.message?.includes('Error sending recovery email') || error.status === 500) {
        return {
          success: false,
          error: 'Email delivery rate limit reached on Supabase. Please try again later or configure custom SMTP.',
          isRateLimit: true
        };
      }
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err) {
    if (err.message?.includes('Error sending recovery email') || err.status === 500) {
      return {
        success: false,
        error: 'Email delivery rate limit reached on Supabase. Please try again later or configure custom SMTP.',
        isRateLimit: true
      };
    }
    return { success: false, error: err.message };
  }
}

/**
 * Verify OTP confirmation code sent to email
 */
async function verifyOtp(email, token) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const cleanToken = (token || '').trim().replace(/[\s\-]/g, '');
    // Attempt verification as recovery token
    let { data, error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: cleanToken,
      type: 'recovery'
    });

    if (error) {
      // Fallback: attempt verification as email token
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
      currentSession = data.session;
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
 * Send Phone OTP via WhatsApp or SMS
 */
async function sendPhoneOtp(phone, channel = 'whatsapp') {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    let cleanPhone = (phone || '').trim().replace(/[\s\-\(\)]/g, '');
    if (!cleanPhone.startsWith('+')) {
      cleanPhone = '+' + cleanPhone;
    }
    const { data, error } = await supabase.auth.signInWithOtp({
      phone: cleanPhone,
      options: {
        channel: channel || 'whatsapp'
      }
    });
    if (error) {
      const isProviderDisabled = error.message?.toLowerCase().includes('provider') ||
        error.message?.toLowerCase().includes('disabled') ||
        error.message?.toLowerCase().includes('unsupported') ||
        error.code === 'phone_provider_disabled';
      return {
        success: false,
        error: error.message,
        code: error.code || 'provider_error',
        providerDisabled: isProviderDisabled
      };
    }
    return { success: true, data };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Verify Phone OTP code and link phone to user account
 */
async function verifyPhoneOtp(phone, token) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    let cleanPhone = (phone || '').trim().replace(/[\s\-\(\)]/g, '');
    if (!cleanPhone.startsWith('+')) {
      cleanPhone = '+' + cleanPhone;
    }
    let { data, error } = await supabase.auth.verifyOtp({
      phone: cleanPhone,
      token: (token || '').trim(),
      type: 'sms'
    });
    if (error) {
      const fallback = await supabase.auth.verifyOtp({
        phone: cleanPhone,
        token: (token || '').trim(),
        type: 'phone_change'
      });
      if (fallback.error) {
        return { success: false, error: error.message || fallback.error.message };
      }
      data = fallback.data;
    }

    if (data?.session) {
      currentSession = data.session;
    }

    // Persist verified phone into user_metadata
    await updateProfile({ phone: cleanPhone });
    const refreshed = await getCurrentUser();

    return {
      success: true,
      user: refreshed.user || data?.user,
      session: refreshed.session || data?.session
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/**
 * Verify Email OTP (supports type: 'recovery', 'email_change', 'email', 'signup')
 */
async function verifyEmailOtp(email, token, type = 'recovery') {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    let { data, error } = await supabase.auth.verifyOtp({
      email: (email || '').trim(),
      token: (token || '').trim(),
      type: type || 'recovery'
    });

    if (error) {
      if (type === 'recovery') {
        const fb = await supabase.auth.verifyOtp({
          email: (email || '').trim(),
          token: (token || '').trim(),
          type: 'email'
        });
        if (!fb.error) {
          data = fb.data;
          error = null;
        }
      } else if (type === 'email_change') {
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
      currentSession = data.session;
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
    return { success: false, error: err.message };
  }
}

/**
 * Update current user profile (display_name, avatar_url, email, password)
 */
async function updateProfile(updates = {}) {
  ensureClient();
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
      // Guard against giant base64 payloads inside JWT user_metadata which breaks HTTP headers
      if (url.startsWith('data:')) {
        metadataUpdates.avatar_url = 'custom';
      } else {
        metadataUpdates.avatar_url = url;
      }
    }

    // Auto-calculate full_name if first_name or last_name updated
    if (metadataUpdates.first_name !== undefined || metadataUpdates.last_name !== undefined) {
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

    const { data, error } = await supabase.auth.updateUser(payload);
    if (error) {
      return { success: false, error: error.message };
    }

    // Refresh session to keep token light and in sync
    try {
      const { data: refData } = await supabase.auth.refreshSession();
      if (refData?.session) {
        currentSession = refData.session;
      }
    } catch (_) {}

    if (data?.user) {
      currentSession = {
        ...currentSession,
        user: data.user
      };
    }

    if (currentSession?.user && currentSession?.access_token) {
      recordActiveSession(currentSession.user, currentSession);
    }

    return {
      success: true,
      user: data.user,
      emailUpdateSent: !!updates.email && data.user?.new_email
    };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to update profile' };
  }
}

/**
 * Delete account data & sign out
 */
async function deleteAccount() {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const { user } = await getCurrentUser();
    if (user && user.id) {
      // Delete user's notes from cloud
      try {
        await supabase.from('notes').delete().eq('user_id', user.id);
      } catch (e) {
        console.warn('[Supabase] Notes deletion on account delete warning:', e);
      }
    }
    await signOut();
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to delete account' };
  }
}

/**
 * Unlink an identity provider (e.g. 'google')
 */
async function unlinkIdentity(provider = 'google') {
  ensureClient();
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
      return { success: false, error: 'Cannot unlink the only sign-in method on your account.' };
    }

    const { error: unlinkErr } = await supabase.auth.unlinkIdentity(targetIdentity);
    if (unlinkErr) {
      return { success: false, error: unlinkErr.message };
    }

    // Refresh user data and session
    const { data: refreshedUser } = await supabase.auth.getUser();
    if (refreshedUser?.user) {
      if (currentSession) {
        currentSession = {
          ...currentSession,
          user: refreshedUser.user
        };
        recordActiveSession(refreshedUser.user, currentSession);
      }
    }

    return { success: true, user: refreshedUser?.user || currentSession?.user };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to unlink account' };
  }
}

/**
 * Format relative time helper for imported notes
 */
function formatRelativeTime(timestamp) {
  if (!timestamp) return 'اليوم';
  const now = Date.now();
  const diff = now - Number(timestamp);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'الآن';
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  if (hours < 24) return `منذ ${hours} ساعة`;
  if (days === 1) return 'أمس';
  if (days < 7) return `منذ ${days} أيام`;
  if (days < 30) return `منذ ${Math.floor(days / 7)} أسبوع`;
  return new Date(Number(timestamp)).toLocaleDateString('ar-EG');
}

/**
 * Convert local note object to Supabase database row
 */
function localNoteToDb(note, userId) {
  return {
    id: Number(note.id),
    user_id: userId,
    title: note.title || '',
    excerpt: note.excerpt || '',
    tags: Array.isArray(note.tags) ? note.tags : [],
    tag: note.tag || (Array.isArray(note.tags) && note.tags[0]) || '',
    pinned: !!note.pinned,
    archived: !!note.archived,
    reminder: note.reminder || null,
    reminder_timestamp: note.reminderTimestamp ? Number(note.reminderTimestamp) : null,
    reminder_triggered: !!note.reminderTriggered,
    needs_review: !!note.needsReview,
    auto_reminder_timestamp: note.autoReminderTimestamp ? Number(note.autoReminderTimestamp) : null,
    auto_reminder_triggered: note.autoReminderTriggered !== false,
    order_index: typeof note.order === 'number' ? note.order : 0,
    stream_order: typeof note.streamOrder === 'number' ? note.streamOrder : 0,
    created_at: Number(note.createdAt || note.id || Date.now()),
    updated_at: new Date().toISOString()
  };
}

/**
 * Convert Supabase database row to local note format
 */
function dbRowToLocalNote(row) {
  return {
    id: Number(row.id),
    title: row.title || '',
    excerpt: row.excerpt || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    tag: row.tag || (Array.isArray(row.tags) && row.tags[0]) || '',
    time: row.created_at ? formatRelativeTime(row.created_at) : 'الآن',
    createdAt: Number(row.created_at || row.id),
    pinned: !!row.pinned,
    archived: !!row.archived,
    reminder: row.reminder || null,
    reminderTimestamp: row.reminder_timestamp ? Number(row.reminder_timestamp) : null,
    reminderTriggered: !!row.reminder_triggered,
    needsReview: !!row.needs_review,
    autoReminderTimestamp: row.auto_reminder_timestamp ? Number(row.auto_reminder_timestamp) : null,
    autoReminderTriggered: !!row.auto_reminder_triggered,
    order: typeof row.order_index === 'number' ? row.order_index : 0,
    streamOrder: typeof row.stream_order === 'number' ? row.stream_order : 0
  };
}

let pendingDeletionsFilePath = null;

function getPendingDeletionsFilePath() {
  if (pendingDeletionsFilePath) return pendingDeletionsFilePath;
  let dir = sessionFilePath ? path.dirname(sessionFilePath) : path.join(__dirname, '..', '..', 'data');
  try {
    const { app } = require('electron');
    if (app && app.isPackaged) {
      dir = path.join(app.getPath('userData'), 'data');
    }
  } catch (_) {}
  pendingDeletionsFilePath = path.join(dir, 'pending_deletions.json');
  return pendingDeletionsFilePath;
}

function loadPendingDeletions() {
  try {
    const p = getPendingDeletionsFilePath();
    if (!fs.existsSync(p)) return [];
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    return Array.isArray(data) ? data.map(Number) : [];
  } catch (_) {
    return [];
  }
}

function savePendingDeletions(list) {
  try {
    const p = getPendingDeletionsFilePath();
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(p, JSON.stringify(list || [], null, 2), 'utf8');
  } catch (err) {
    console.warn('[Supabase] Failed to write pending deletions:', err);
  }
}

function recordPendingDeletion(noteId) {
  const list = loadPendingDeletions();
  const idNum = Number(noteId);
  if (!list.includes(idNum)) {
    list.push(idNum);
    savePendingDeletions(list);
  }
}

function removePendingDeletions(ids) {
  const list = loadPendingDeletions();
  const idSet = new Set((ids || []).map(Number));
  const remaining = list.filter(id => !idSet.has(id));
  savePendingDeletions(remaining);
}

/**
 * Bidirectional Sync between Local Notes and Cloud Supabase
 */
async function syncNotes(localNotes = []) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized', notes: localNotes };
  
  const { user } = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'User not logged in', notes: localNotes };
  }

  try {
    // 0. Flush any pending deletions first
    const pendingDeletions = loadPendingDeletions();
    if (pendingDeletions.length > 0) {
      try {
        const { error: delErr } = await supabase
          .from('notes')
          .delete()
          .in('id', pendingDeletions)
          .eq('user_id', user.id);
        if (!delErr) {
          removePendingDeletions(pendingDeletions);
        } else {
          console.warn('[Supabase] Error deleting pending notes:', delErr);
        }
      } catch (e) {
        console.warn('[Supabase] Exception deleting pending notes:', e);
      }
    }

    const currentPendingDeletions = new Set(loadPendingDeletions());

    // 1. Fetch all cloud notes for current user
    const { data: cloudRows, error: fetchErr } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', user.id);

    if (fetchErr) {
      console.error('[Supabase Sync] Fetch error:', fetchErr);
      return { success: false, error: fetchErr.message, notes: localNotes };
    }

    const cloudNotesMap = new Map();
    (cloudRows || []).forEach(row => {
      const rowId = Number(row.id);
      if (!currentPendingDeletions.has(rowId)) {
        cloudNotesMap.set(rowId, row);
      }
    });

    const localNotesMap = new Map();
    (localNotes || []).forEach(note => {
      const noteId = Number(note.id);
      if (!currentPendingDeletions.has(noteId)) {
        localNotesMap.set(noteId, note);
      }
    });

    const rowsToUpsert = [];
    const mergedNotes = [];

    // Check local notes: push to cloud if not in cloud or if local is newer
    for (const [id, localNote] of localNotesMap.entries()) {
      if (!cloudNotesMap.has(id)) {
        // Local note not in cloud -> insert to cloud
        rowsToUpsert.push(localNoteToDb(localNote, user.id));
        mergedNotes.push(localNote);
      } else {
        const cloudRow = cloudNotesMap.get(id);
        const cloudUpdatedAt = new Date(cloudRow.updated_at || cloudRow.created_at).getTime();
        const localTime = Number(localNote.createdAt || localNote.id);

        if (localTime > cloudUpdatedAt) {
          rowsToUpsert.push(localNoteToDb(localNote, user.id));
          mergedNotes.push(localNote);
        } else {
          mergedNotes.push(dbRowToLocalNote(cloudRow));
        }
      }
    }

    // Check cloud notes: if in cloud but not locally, bring it down to local (as long as it wasn't deleted)
    for (const [id, cloudRow] of cloudNotesMap.entries()) {
      if (!localNotesMap.has(id) && !currentPendingDeletions.has(id)) {
        mergedNotes.push(dbRowToLocalNote(cloudRow));
      }
    }

    // Upsert any missing/updated rows to cloud in batch
    if (rowsToUpsert.length > 0) {
      const { error: upsertErr } = await supabase
        .from('notes')
        .upsert(rowsToUpsert);

      if (upsertErr) {
        console.warn('[Supabase Sync] Upsert batch warning:', upsertErr);
        return { success: false, error: upsertErr.message, notes: localNotes };
      }
    }

    // Sort notes: pinned first, then by order / streamOrder / id desc
    mergedNotes.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.createdAt || b.id) - (a.createdAt || a.id);
    });

    return {
      success: true,
      notes: mergedNotes,
      syncedCount: mergedNotes.length
    };
  } catch (err) {
    console.error('[Supabase Sync] Exception:', err);
    return { success: false, error: err.message, notes: localNotes };
  }
}

/**
 * Upsert a single note to cloud (called when note is created or updated locally)
 */
async function upsertNoteToCloud(note) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Supabase client not initialized' };
  const { user } = await getCurrentUser();
  if (!user) return { success: false, error: 'User not logged in' };

  try {
    const row = localNoteToDb(note, user.id);
    const { error } = await supabase.from('notes').upsert([row]);
    if (error) {
      console.warn('[Supabase] Failed to upsert note to cloud:', error);
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err) {
    console.warn('[Supabase] Failed to upsert note to cloud:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Delete a note from cloud
 */
async function deleteNoteFromCloud(noteId) {
  recordPendingDeletion(noteId);
  ensureClient();
  if (!supabase) return { success: false, error: 'Supabase client not initialized' };
  const { user } = await getCurrentUser();
  if (!user) return { success: false, error: 'User not logged in' };

  try {
    const { error } = await supabase.from('notes').delete().eq('id', Number(noteId)).eq('user_id', user.id);
    if (!error) {
      removePendingDeletions([noteId]);
      return { success: true };
    } else {
      console.warn('[Supabase] Failed to delete note from cloud:', error);
      return { success: false, error: error.message };
    }
  } catch (err) {
    console.warn('[Supabase] Failed to delete note from cloud:', err);
    return { success: false, error: err.message };
  }
}

module.exports = {
  init,
  signUp,
  signIn,
  signInWithOAuth,
  signOut,
  getCurrentUser,
  resetPassword,
  verifyOtp,
  sendPhoneOtp,
  verifyPhoneOtp,
  verifyEmailOtp,
  updateProfile,
  unlinkIdentity,
  deleteAccount,
  syncNotes,
  upsertNoteToCloud,
  deleteNoteFromCloud,
  recordPendingDeletion,
  loadPendingDeletions,
  switchSession,
  getActiveSessionsList,
  recordActiveSession,
  removeActiveSession
};
