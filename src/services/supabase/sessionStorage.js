/**
 * IdeaDrop - Supabase File-Backed Session & Multi-Session Storage
 */

const fs = require('fs');
const path = require('path');

let sessionFilePath = null;
let multiSessionsFilePath = null;

function setSessionFilePath(filePath) {
  sessionFilePath = filePath;
}

function getSessionFilePath() {
  return sessionFilePath;
}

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

function getMultiSessionsFilePath() {
  if (multiSessionsFilePath) return multiSessionsFilePath;
  let dir = sessionFilePath ? path.dirname(sessionFilePath) : path.join(__dirname, '..', '..', '..', 'data');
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

function getActiveSessionsList(currentSession = null) {
  const map = loadMultiSessions();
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

let avatarCacheFilePath = null;

function getAvatarCacheFilePath() {
  if (avatarCacheFilePath) return avatarCacheFilePath;
  let dir = sessionFilePath ? path.dirname(sessionFilePath) : path.join(__dirname, '..', '..', '..', 'data');
  try {
    const { app } = require('electron');
    if (app && app.isPackaged) {
      dir = path.join(app.getPath('userData'), 'data');
    }
  } catch (_) {}
  avatarCacheFilePath = path.join(dir, 'avatar_cache.json');
  return avatarCacheFilePath;
}

function loadAvatarCache() {
  try {
    const p = getAvatarCacheFilePath();
    if (!fs.existsSync(p)) return {};
    return JSON.parse(fs.readFileSync(p, 'utf8')) || {};
  } catch (_) {
    return {};
  }
}

function saveAvatarCache(cache) {
  try {
    const p = getAvatarCacheFilePath();
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(p, JSON.stringify(cache || {}, null, 2), 'utf8');
  } catch (err) {
    console.warn('[Supabase] Failed to write avatar cache:', err);
  }
}

function getCachedAvatar(userId) {
  if (!userId) return null;
  const cache = loadAvatarCache();
  return cache[userId] || null;
}

function cacheAvatarForUser(userId, remoteUrl) {
  if (!userId || !remoteUrl || !remoteUrl.startsWith('http')) return Promise.resolve(null);
  const cache = loadAvatarCache();
  if (cache[userId]) return Promise.resolve(cache[userId]);

  return new Promise((resolve) => {
    try {
      const client = remoteUrl.startsWith('https') ? require('https') : require('http');
      const req = client.get(remoteUrl, { timeout: 8000 }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(null);
        }
        const contentType = res.headers['content-type'] || 'image/jpeg';
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => {
          try {
            const buffer = Buffer.concat(chunks);
            const base64 = `data:${contentType};base64,${buffer.toString('base64')}`;
            const freshCache = loadAvatarCache();
            freshCache[userId] = base64;
            saveAvatarCache(freshCache);
            resolve(base64);
          } catch (_) {
            resolve(null);
          }
        });
      });
      req.on('error', () => resolve(null));
      req.on('timeout', () => {
        req.destroy();
        resolve(null);
      });
    } catch (_) {
      resolve(null);
    }
  });
}

module.exports = {
  createAuthStorage,
  setSessionFilePath,
  getSessionFilePath,
  getMultiSessionsFilePath,
  loadMultiSessions,
  saveMultiSessions,
  recordActiveSession,
  removeActiveSession,
  getActiveSessionsList,
  getAvatarCacheFilePath,
  loadAvatarCache,
  saveAvatarCache,
  getCachedAvatar,
  cacheAvatarForUser
};
