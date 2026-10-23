/**
 * IdeaDrop - Auto-Updater & External Link IPC Handlers
 */

const { ipcMain, app, shell } = require('electron');
const { fetchLatestGitHubRelease, fetchGitHubReleaseByTag } = require('../updater/updateManager');
const { getMainWindow } = require('../windows/mainWindow');

let autoUpdater = null;
function getAutoUpdater() {
  if (!autoUpdater) {
    try {
      autoUpdater = require('electron-updater').autoUpdater;
    } catch (_) {}
  }
  return autoUpdater;
}

function sendUpdateStatus(status, data = {}) {
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater:status', { status, ...data });
  }
}

function registerUpdaterIpc() {
  ipcMain.handle('app:getVersion', () => {
    return app ? app.getVersion() : '1.2.0';
  });

  ipcMain.handle('updater:check', async (_event, options = {}) => {
    try {
      const isManual = Boolean(options && options.isManual);
      const releaseInfo = await fetchLatestGitHubRelease();

      if (!releaseInfo || !releaseInfo.success) {
        sendUpdateStatus('error', { ...(releaseInfo || {}), isManual });
        return releaseInfo || { success: false, error: 'Network error' };
      }

      if (releaseInfo.hasUpdate) {
        sendUpdateStatus('available', { ...releaseInfo, isManual });
      } else {
        sendUpdateStatus('not-available', { ...releaseInfo, isManual });
      }
      return releaseInfo;
    } catch (err) {
      console.error('[Updater] Check failed:', err);
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('updater:download', async () => {
    try {
      const updater = getAutoUpdater();
      if (app && app.isPackaged && updater) {
        updater.downloadUpdate();
        return { success: true };
      }
      return { success: false, error: 'Cannot download updates in dev mode' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('updater:getReleaseNotes', async (_event, tag) => {
    return fetchGitHubReleaseByTag(tag);
  });

  ipcMain.handle('app:openExternal', async (_event, url) => {
    if (url && typeof url === 'string') {
      try {
        if (shell) await shell.openExternal(url);
        return { success: true };
      } catch (err) {
        return { success: false, error: err.message };
      }
    }
    return { success: false, error: 'Invalid URL' };
  });

  ipcMain.handle('updater:restartAndInstall', () => {
    const updater = getAutoUpdater();
    if (app) app.isQuitting = true;
    if (updater) updater.quitAndInstall(false, true);
  });

  ipcMain.on('app:toggleDevTools', () => {
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.toggleDevTools();
    }
  });
}

module.exports = {
  sendUpdateStatus,
  registerUpdaterIpc
};
