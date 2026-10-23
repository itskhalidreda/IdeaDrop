/**
 * IdeaDrop - Cloud Sync Coordinator
 * Silent, idle debounced background sync with Supabase and smart UI change detection.
 */

const supabaseService = require('../../services/supabaseService');
const { loadNotes, saveNotes } = require('../../services/storage/localStorage');
const { getMainWindow } = require('../windows/mainWindow');

const DEFAULT_IDLE_DELAY_MS = 4000; // 4 seconds of idle inactivity before background sync

let syncDebounceTimer = null;
let isSyncInProgress = false;
let pendingSyncRequested = false;

function notifySyncStatus(status, details) {
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('sync:status', { status, details, timestamp: Date.now() });
  }
}

function notifyAuthStateChanged(user) {
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('auth:state-changed', { user });
  }
}

/**
 * Schedule auto-sync after user idle period.
 * Resets the timer if another note action happens before delay expires.
 */
function scheduleAutoSync(delayMs = DEFAULT_IDLE_DELAY_MS) {
  // If legacy callers pass small delays (e.g. 200ms or 300ms), map to idle delay
  const finalDelay = (delayMs > 0 && delayMs < 1000) ? DEFAULT_IDLE_DELAY_MS : delayMs;

  if (syncDebounceTimer) {
    clearTimeout(syncDebounceTimer);
  }

  syncDebounceTimer = setTimeout(() => {
    syncDebounceTimer = null;
    performSync().catch(err => {
      console.warn('[AutoSync] Error:', err?.message || err);
    });
  }, finalDelay);
}

/**
 * Flush any pending sync immediately (e.g. when app loses focus, minimizes, or closes).
 */
function flushPendingSync() {
  if (syncDebounceTimer) {
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = null;
    performSync().catch(() => {});
  }
}

async function performSync(options = {}) {
  const { isManual = false } = options;

  if (isSyncInProgress) {
    pendingSyncRequested = true;
    return { success: true, pending: true };
  }
  isSyncInProgress = true;
  try {
    const { user } = await supabaseService.getCurrentUser();
    if (!user) {
      notifySyncStatus('idle', 'Not signed in');
      return { success: false, reason: 'not_logged_in' };
    }

    if (isManual) {
      notifySyncStatus('syncing', 'Syncing notes with cloud...');
    }

    const currentNotes = loadNotes();
    const res = await supabaseService.syncNotes(currentNotes);
    if (res.success && Array.isArray(res.notes)) {
      saveNotes(res.notes);
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        // Crucial for Silent Sync: ONLY re-render the UI if there are actual inbound changes from the cloud!
        // Local-first updates are already visible, so we avoid DOM wipeout and flickering.
        if (res.hasInboundChanges || isManual) {
          mainWindow.webContents.send('notes:updated', res.notes);
        }
      }
      notifySyncStatus('success', 'All notes backed up & synced');
    } else {
      if (res.isOffline || (supabaseService.isNetworkError && supabaseService.isNetworkError(res.error))) {
        notifySyncStatus('offline', 'Offline (Working locally)');
      } else {
        notifySyncStatus('error', res.error || 'Sync failed');
      }
    }
    return res;
  } catch (err) {
    if (supabaseService.isNetworkError && supabaseService.isNetworkError(err)) {
      notifySyncStatus('offline', 'Offline (Working locally)');
    } else {
      notifySyncStatus('error', err.message || 'Sync failed');
    }
    return { success: false, error: err.message };
  } finally {
    isSyncInProgress = false;
    if (pendingSyncRequested) {
      pendingSyncRequested = false;
      scheduleAutoSync(DEFAULT_IDLE_DELAY_MS);
    }
  }
}

module.exports = {
  notifySyncStatus,
  notifyAuthStateChanged,
  scheduleAutoSync,
  flushPendingSync,
  performSync
};
