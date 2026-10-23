/**
 * IdeaDrop - Supabase Client Initialization Module
 * Provides unified, singleton Supabase client with WebSocket polyfill & persistence.
 */

try {
  if (typeof global.WebSocket === 'undefined') {
    global.WebSocket = require('ws');
  }
} catch (_) {}

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const { createAuthStorage, recordActiveSession } = require('./sessionStorage');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://iyhpcjafclepqzvordxl.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_gMmv5fH9ETwITMksi3U0ew_dE6QKcN9';

let supabase = null;
let currentSession = null;

function isNetworkError(err) {
  if (!err) return false;
  const msg = (err.message || String(err)).toLowerCase();
  const details = (err.details || '').toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('enotfound') ||
    msg.includes('econnrefused') ||
    msg.includes('etimedout') ||
    msg.includes('network') ||
    details.includes('enotfound') ||
    details.includes('fetch failed') ||
    details.includes('econnrefused')
  );
}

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

    supabase.auth.onAuthStateChange((_event, session) => {
      currentSession = session;
      if (session?.user) {
        recordActiveSession(session.user, session);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      currentSession = data?.session || null;
      if (currentSession?.user) {
        recordActiveSession(currentSession.user, currentSession);
      }
    }).catch(err => {
      if (!isNetworkError(err)) {
        console.warn('[Supabase] Error checking initial session:', err);
      }
    });

    return true;
  } catch (err) {
    if (!isNetworkError(err)) {
      console.error('[Supabase] Init error:', err);
    }
    return false;
  }
}

function ensureClient() {
  if (supabase) return true;
  let defaultDataDir = path.join(__dirname, '..', '..', '..', 'data');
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

function getSupabase() {
  ensureClient();
  return supabase;
}

function getCurrentSession() {
  return currentSession;
}

function setCurrentSession(s) {
  currentSession = s;
}

try {
  ensureClient();
} catch (_) {}

module.exports = {
  SUPABASE_URL,
  SUPABASE_KEY,
  init,
  ensureClient,
  getSupabase,
  getCurrentSession,
  setCurrentSession,
  isNetworkError
};
