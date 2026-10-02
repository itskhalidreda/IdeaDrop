// Provide WebSocket polyfill for Electron's embedded Node runtime (< 22)
try {
  if (typeof global.WebSocket === 'undefined') {
    global.WebSocket = require('ws');
  }
} catch (_) {}

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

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
    });

    // Check existing session
    supabase.auth.getSession().then(({ data }) => {
      currentSession = data?.session || null;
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
 * Sign up a new user with Email and Password
 */
async function signUp(email, password, displayName = '') {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          display_name: displayName.trim() || email.split('@')[0]
        }
      }
    });

    if (error) {
      return { success: false, error: error.message };
    }

    currentSession = data.session;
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
 * Sign in an existing user
 */
async function signIn(email, password) {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (error) {
      return { success: false, error: error.message };
    }

    currentSession = data.session;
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
 * Sign out current user
 */
async function signOut() {
  ensureClient();
  if (!supabase) return { success: false, error: 'Database service could not be initialized' };
  try {
    await supabase.auth.signOut();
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
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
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
      cloudNotesMap.set(Number(row.id), row);
    });

    const localNotesMap = new Map();
    (localNotes || []).forEach(note => {
      localNotesMap.set(Number(note.id), note);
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

    // Check cloud notes: if in cloud but not locally, bring it down to local
    for (const [id, cloudRow] of cloudNotesMap.entries()) {
      if (!localNotesMap.has(id)) {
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
  if (!supabase) return;
  const { user } = await getCurrentUser();
  if (!user) return; // Silent if not logged in

  try {
    const row = localNoteToDb(note, user.id);
    await supabase.from('notes').upsert([row]);
  } catch (err) {
    console.warn('[Supabase] Failed to upsert note to cloud:', err);
  }
}

/**
 * Delete a note from cloud
 */
async function deleteNoteFromCloud(noteId) {
  if (!supabase) return;
  const { user } = await getCurrentUser();
  if (!user) return;

  try {
    await supabase.from('notes').delete().eq('id', Number(noteId)).eq('user_id', user.id);
  } catch (err) {
    console.warn('[Supabase] Failed to delete note from cloud:', err);
  }
}

module.exports = {
  init,
  signUp,
  signIn,
  signOut,
  getCurrentUser,
  resetPassword,
  syncNotes,
  upsertNoteToCloud,
  deleteNoteFromCloud
};
