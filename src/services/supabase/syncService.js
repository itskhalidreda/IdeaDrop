/**
 * IdeaDrop - Supabase Cloud Notes Synchronization Service
 * Handles bidirectional sync, conflict resolution, offline queue flushing, and cloud mutations.
 */

const { getSupabase, ensureClient, isNetworkError } = require('./client');
const { getCurrentUser } = require('./authService');
const {
  loadPendingDeletions,
  removePendingDeletions,
  recordPendingDeletion
} = require('../storage/pendingDeletions');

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
  const hasReminder = !!(note.reminder || note.reminderTimestamp || note.needsReview);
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
    reminder_triggered: hasReminder ? !!note.reminderTriggered : false,
    needs_review: !!note.needsReview,
    auto_reminder_timestamp: note.autoReminderTimestamp ? Number(note.autoReminderTimestamp) : null,
    auto_reminder_triggered: !!note.autoReminderTriggered,
    order_index: typeof note.order === 'number' ? note.order : 0,
    stream_order: typeof note.streamOrder === 'number' ? note.streamOrder : 0,
    created_at: Number(note.createdAt || note.id || Date.now()),
    updated_at: new Date(note.updatedAt || Date.now()).toISOString()
  };
}

/**
 * Convert Supabase database row to local note format
 */
function dbRowToLocalNote(row) {
  const hasReminder = !!(row.reminder || row.reminder_timestamp || row.needs_review);
  return {
    id: Number(row.id),
    title: row.title || '',
    excerpt: row.excerpt || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    tag: row.tag || (Array.isArray(row.tags) && row.tags[0]) || '',
    time: row.created_at ? formatRelativeTime(row.created_at) : 'الآن',
    createdAt: Number(row.created_at || row.id),
    updatedAt: new Date(row.updated_at || row.created_at || Date.now()).getTime(),
    pinned: !!row.pinned,
    archived: !!row.archived,
    reminder: row.reminder || null,
    reminderTimestamp: row.reminder_timestamp ? Number(row.reminder_timestamp) : null,
    reminderTriggered: hasReminder ? !!row.reminder_triggered : false,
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
  const supabase = getSupabase();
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
        } else if (!isNetworkError(delErr)) {
          console.warn('[Supabase] Error deleting pending notes:', delErr);
        }
      } catch (e) {
        if (!isNetworkError(e)) {
          console.warn('[Supabase] Exception deleting pending notes:', e);
        }
      }
    }

    const currentPendingDeletions = new Set(loadPendingDeletions());

    // 1. Fetch all cloud notes for current user
    const { data: cloudRows, error: fetchErr } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', user.id);

    if (fetchErr) {
      if (isNetworkError(fetchErr)) {
        console.log('[Supabase Sync] Cloud backend unreachable (running in offline-first mode).');
        return { success: false, error: 'Cloud unreachable (offline mode)', isOffline: true, notes: localNotes };
      }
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
    let hasInboundChanges = false;

    // Check local notes: push to cloud if not in cloud or if local is newer
    for (const [id, localNote] of localNotesMap.entries()) {
      if (!cloudNotesMap.has(id)) {
        rowsToUpsert.push(localNoteToDb(localNote, user.id));
        mergedNotes.push(localNote);
      } else {
        const cloudRow = cloudNotesMap.get(id);
        const cloudUpdatedAt = new Date(cloudRow.updated_at || cloudRow.created_at || 0).getTime();
        const localUpdatedAt = Number(localNote.updatedAt || localNote.createdAt || localNote.id || 0);

        if (localUpdatedAt >= cloudUpdatedAt) {
          rowsToUpsert.push(localNoteToDb(localNote, user.id));
          mergedNotes.push(localNote);
        } else {
          const mergedFromCloud = dbRowToLocalNote(cloudRow);
          mergedNotes.push(mergedFromCloud);
          hasInboundChanges = true;
        }
      }
    }

    // Check cloud notes: if in cloud but not locally, bring it down to local (if not deleted)
    for (const [id, cloudRow] of cloudNotesMap.entries()) {
      if (!localNotesMap.has(id) && !currentPendingDeletions.has(id)) {
        mergedNotes.push(dbRowToLocalNote(cloudRow));
        hasInboundChanges = true;
      }
    }

    if (mergedNotes.length !== (localNotes || []).length) {
      hasInboundChanges = true;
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

    // Sort notes: pinned first, then by createdAt / id desc
    mergedNotes.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.createdAt || b.id) - (a.createdAt || a.id);
    });

    return {
      success: true,
      notes: mergedNotes,
      hasInboundChanges,
      syncedCount: mergedNotes.length
    };
  } catch (err) {
    console.error('[Supabase Sync] Exception:', err);
    return { success: false, error: err.message, notes: localNotes };
  }
}

/**
 * Upsert a single note to cloud
 */
async function upsertNoteToCloud(note) {
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Supabase client not initialized' };
  const { user } = await getCurrentUser();
  if (!user) return { success: false, error: 'User not logged in' };

  try {
    const row = localNoteToDb(note, user.id);
    const { error } = await supabase.from('notes').upsert([row]);
    if (error) {
      if (!isNetworkError(error)) {
        console.warn('[Supabase] Failed to upsert note to cloud:', error);
      }
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err) {
    if (!isNetworkError(err)) {
      console.warn('[Supabase] Failed to upsert note to cloud:', err);
    }
    return { success: false, error: err.message };
  }
}

/**
 * Delete a note from cloud
 */
async function deleteNoteFromCloud(noteId) {
  recordPendingDeletion(noteId);
  ensureClient();
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Supabase client not initialized' };
  const { user } = await getCurrentUser();
  if (!user) return { success: false, error: 'User not logged in' };

  try {
    const { error } = await supabase.from('notes').delete().eq('id', Number(noteId)).eq('user_id', user.id);
    if (!error) {
      removePendingDeletions([noteId]);
      return { success: true };
    } else {
      if (!isNetworkError(error)) {
        console.warn('[Supabase] Failed to delete note from cloud:', error);
      }
      return { success: false, error: error.message };
    }
  } catch (err) {
    if (!isNetworkError(err)) {
      console.warn('[Supabase] Failed to delete note from cloud:', err);
    }
    return { success: false, error: err.message };
  }
}

module.exports = {
  localNoteToDb,
  dbRowToLocalNote,
  formatRelativeTime,
  syncNotes,
  upsertNoteToCloud,
  deleteNoteFromCloud
};
