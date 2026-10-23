/**
 * IdeaDrop - Auto-Updater & External Link IPC Handlers
 */

const { ipcMain, app, shell } = require('electron');
const { fetchLatestGitHubRelease, fetchGitHubReleaseByTag } = require('../updater/updateManager');
const { getMainWindow } = require('../windows/mainWindow');

let autoUpdater = null;
let autoUpdaterInitialized = false;

function sendUpdateStatus(status, data = {}) {
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents) {
    mainWindow.webContents.send('updater:status', { status, ...data });
  }
}

function initAutoUpdater() {
  if (autoUpdaterInitialized) return autoUpdater;
  try {
    const { autoUpdater: au } = require('electron-updater');
    autoUpdater = au;
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = false;

    autoUpdater.on('checking-for-update', () => {
      sendUpdateStatus('checking');
    });

    autoUpdater.on('update-available', (info) => {
      sendUpdateStatus('available', { version: info.version });
    });

    autoUpdater.on('update-not-available', (info) => {
      sendUpdateStatus('not-available', { version: info.version });
    });

    autoUpdater.on('error', (err) => {
      console.error('[autoUpdater] error:', err);
      sendUpdateStatus('error', { message: err ? (err.message || 'Update failed') : 'Unknown error' });
    });

    autoUpdater.on('download-progress', (progressObj) => {
      sendUpdateStatus('downloading', {
        percent: Math.round(progressObj.percent || 0),
        transferred: progressObj.transferred,
        total: progressObj.total
      });
    });

    autoUpdater.on('update-downloaded', (info) => {
      sendUpdateStatus('downloaded', { version: info.version });
    });

    autoUpdaterInitialized = true;
  } catch (err) {
    console.error('[autoUpdater] init error:', err);
  }
  return autoUpdater;
}

function registerUpdaterIpc() {
  ipcMain.handle('app:getVersion', () => {
    return app ? app.getVersion() : '2.0.0';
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
        if (app && app.isPackaged) {
          const updater = initAutoUpdater();
          if (updater) {
            updater.checkForUpdates().catch(e => console.log('[autoUpdater] check:', e?.message));
          }
        }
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
      const releaseInfo = await fetchLatestGitHubRelease();
      const downloadUrl = releaseInfo ? releaseInfo.downloadUrl : null;

      if (app && app.isPackaged) {
        const updater = initAutoUpdater();
        if (updater) {
          try {
            await updater.checkForUpdates();
            await updater.downloadUpdate();
            return { success: true, downloadUrl };
          } catch (dlErr) {
            console.error('[autoUpdater] download error:', dlErr);
            return { success: false, error: dlErr.message, downloadUrl };
          }
        }
      }
      return { success: false, isDev: !app.isPackaged, downloadUrl };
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
    const updater = initAutoUpdater();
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
