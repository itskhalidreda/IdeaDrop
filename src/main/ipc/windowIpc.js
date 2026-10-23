/**
 * IdeaDrop - Window & Spotlight IPC Handlers
 */

const { ipcMain } = require('electron');
const { getMainWindow, toggleWindowFullScreen, isWindowInFullScreen } = require('../windows/mainWindow');
const { toggleSpotlight, closeSpotlight } = require('../windows/spotlightWindow');

function registerWindowIpc() {
  ipcMain.on('window:minimize', () => {
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (isWindowInFullScreen()) {
        toggleWindowFullScreen();
      }
      mainWindow.minimize();
    }
  });

  ipcMain.on('window:maximize', () => {
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (isWindowInFullScreen()) {
        toggleWindowFullScreen();
        return;
      }
      if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
      } else {
        mainWindow.maximize();
      }
    }
  });

  ipcMain.handle('window:isMaximized', () => {
    const mainWindow = getMainWindow();
    return mainWindow && !mainWindow.isDestroyed() ? mainWindow.isMaximized() : false;
  });

  ipcMain.on('window:close', () => {
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
  });

  ipcMain.on('spotlight:hide', () => {
    closeSpotlight();
  });

  ipcMain.on('spotlight:toggle', () => {
    toggleSpotlight();
  });

  ipcMain.on('window:toggleFullScreen', () => {
    toggleWindowFullScreen();
  });

  ipcMain.handle('window:isFullScreen', () => {
    return isWindowInFullScreen();
  });
}

module.exports = {
  registerWindowIpc
};
