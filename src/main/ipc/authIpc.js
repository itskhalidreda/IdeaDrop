/**
 * IdeaDrop - Authentication & Cloud Sync IPC Handlers
 */

const { ipcMain } = require('electron');
const supabaseService = require('../../services/supabaseService');
const { loadNotes, saveNotes, loadLegacyNotes, clearLegacyNotes, loadSettings, saveSettings, setCurrentUserId } = require('../../services/storage/localStorage');
const { getMainWindow } = require('../windows/mainWindow');
const { notifyAuthStateChanged, notifySyncStatus, performSync } = require('../sync/syncCoordinator');

function registerAuthIpc() {
  ipcMain.handle('auth:signUp', async (_event, identifier, password, displayName, username) => {
    const res = await supabaseService.signUp(identifier, password, displayName, username);
    if (res.success && res.user) {
      setCurrentUserId(res.user.id);
      notifyAuthStateChanged(res.user);
      const local = loadNotes();
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', local);
      }
      performSync().catch(() => {});
    }
    return res;
  });

  ipcMain.handle('auth:signIn', async (_event, identifier, password) => {
    const res = await supabaseService.signIn(identifier, password);
    if (res.success && res.user) {
      setCurrentUserId(res.user.id);
      notifyAuthStateChanged(res.user);
      const local = loadNotes();
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', local);
      }
      performSync().catch(() => {});
    }
    return res;
  });

  ipcMain.handle('auth:signInWithOAuth', async (_event, provider) => {
    const res = await supabaseService.signInWithOAuth(provider);
    if (res.success && res.user) {
      setCurrentUserId(res.user.id);
      notifyAuthStateChanged(res.user);
      const local = loadNotes();
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', local);
      }
      performSync().catch(() => {});
    }
    return res;
  });

  ipcMain.handle('auth:switchSession', async (_event, userId) => {
    const res = await supabaseService.switchSession(userId);
    if (res.success && res.user) {
      setCurrentUserId(res.user.id);
      notifyAuthStateChanged(res.user);
      const local = loadNotes();
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', local);
      }
      performSync().catch(() => {});
    }
    return res;
  });

  ipcMain.handle('auth:listActiveSessions', async () => {
    return supabaseService.getActiveSessionsList();
  });

  ipcMain.handle('auth:removeSession', async (_event, userId) => {
    supabaseService.removeActiveSession(userId);
    return { success: true };
  });

  ipcMain.handle('auth:signOut', async () => {
    const res = await supabaseService.signOut();
    setCurrentUserId(null);
    saveNotes([]);
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notes:updated', []);
    }
    notifyAuthStateChanged(null);
    notifySyncStatus('idle', 'Logged out');
    return res;
  });

  ipcMain.handle('auth:getUser', async () => {
    return await supabaseService.getCurrentUser();
  });

  ipcMain.handle('auth:requestPasswordReset', async (_event, email) => {
    return await supabaseService.requestPasswordReset(email, ({ user }) => {
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('auth:recovery-authorized', {
          email: user?.email || email,
          user
        });
      }
    });
  });

  ipcMain.handle('auth:cancelPasswordRecovery', async () => {
    supabaseService.stopRecoveryServer();
    return { success: true };
  });

  ipcMain.handle('auth:resetPassword', async (_event, email) => {
    return await supabaseService.requestPasswordReset(email, ({ user }) => {
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('auth:recovery-authorized', {
          email: user?.email || email,
          user
        });
      }
    });
  });

  ipcMain.handle('auth:verifyOtp', async (_event, email, token) => {
    const res = await supabaseService.verifyOtp(email, token);
    if (res.success && res.user) {
      notifyAuthStateChanged(res.user);
    }
    return res;
  });


  ipcMain.handle('auth:verifyEmailOtp', async (_event, email, token, type) => {
    const res = await supabaseService.verifyEmailOtp(email, token, type);
    if (res.success && res.user) {
      notifyAuthStateChanged(res.user);
    }
    return res;
  });

  ipcMain.handle('auth:updateProfile', async (_event, updates) => {
    const res = await supabaseService.updateProfile(updates);
    if (res.success && res.user) {
      notifyAuthStateChanged(res.user);
    }
    return res;
  });

  ipcMain.handle('auth:changePassword', async (_event, currentPassword, newPassword) => {
    return await supabaseService.changePassword(currentPassword, newPassword);
  });

  ipcMain.handle('auth:deleteAccount', async () => {
    const res = await supabaseService.deleteAccount();
    saveNotes([]);
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notes:updated', []);
    }
    notifyAuthStateChanged(null);
    return res;
  });

  ipcMain.handle('notes:sync', async () => {
    return await performSync();
  });

  ipcMain.handle('notes:checkLegacyLocal', async () => {
    try {
      const settings = loadSettings();
      if (settings && settings.legacyMigrated) {
        return { hasLegacy: false, count: 0 };
      }
      const legacy = loadLegacyNotes();
      const count = Array.isArray(legacy) ? legacy.length : 0;
      return { hasLegacy: count > 0, count };
    } catch (_) {
      return { hasLegacy: false, count: 0 };
    }
  });

  ipcMain.handle('notes:migrateLocalToCloud', async () => {
    try {
      const settings = loadSettings();
      settings.legacyMigrated = true;
      saveSettings(settings);

      const legacy = loadLegacyNotes();
      if (!Array.isArray(legacy) || legacy.length === 0) {
        clearLegacyNotes();
        return { success: true, count: 0 };
      }
      const res = await supabaseService.syncNotes(legacy);
      if (res.success && Array.isArray(res.notes)) {
        saveNotes(res.notes);
        clearLegacyNotes();
        const mainWindow = getMainWindow();
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('notes:updated', res.notes);
        }
        notifySyncStatus('success', 'Migrated to cloud');
        return { success: true, count: res.notes.length, notes: res.notes };
      } else {
        return { success: false, error: res.error || 'Failed to migrate notes' };
      }
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('notes:discardLegacyLocal', async () => {
    try {
      const settings = loadSettings();
      settings.legacyMigrated = true;
      saveSettings(settings);
      clearLegacyNotes();
      saveNotes([]);
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', []);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
}

module.exports = {
  registerAuthIpc
};
