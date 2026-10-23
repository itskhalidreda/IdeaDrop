/**
 * IdeaDrop - Settings & System IPC Handlers
 */

const { ipcMain, app } = require('electron');
const { loadSettings, saveSettings } = require('../../services/storage/localStorage');
const { registerGlobalShortcut } = require('../shortcuts/shortcutManager');
const { updateTrayMenu } = require('../tray/trayManager');
const { toggleSpotlight } = require('../windows/spotlightWindow');
const { getMainWindow } = require('../windows/mainWindow');

function applyStartupSetting(enable) {
  try {
    if (app && app.isPackaged) {
      app.setLoginItemSettings({
        openAtLogin: !!enable,
        openAsHidden: true,
        args: ['--hidden']
      });
    }
  } catch (err) {
    console.warn('[Settings] Failed to set login item settings:', err);
  }
}

function registerSettingsIpc() {
  ipcMain.handle('settings:get', async () => {
    return loadSettings();
  });

  ipcMain.handle('settings:save', async (event, newSettings) => {
    saveSettings(newSettings);
    return true;
  });

  ipcMain.handle('settings:setShortcut', async (event, newShortcut) => {
    const result = registerGlobalShortcut(
      newShortcut,
      () => toggleSpotlight(),
      () => updateTrayMenu({ onShowMainWindow: () => getMainWindow()?.show(), onToggleSpotlight: () => toggleSpotlight() })
    );
    if (result.success) {
      const s = loadSettings();
      s.shortcut = result.shortcut;
      saveSettings(s);
    }
    return result;
  });

  ipcMain.handle('settings:setStartup', async (event, enabled) => {
    const s = loadSettings();
    s.runAtStartup = !!enabled;
    saveSettings(s);
    applyStartupSetting(s.runAtStartup);
    return { success: true, enabled: s.runAtStartup };
  });

}

module.exports = {
  applyStartupSetting,
  registerSettingsIpc
};
