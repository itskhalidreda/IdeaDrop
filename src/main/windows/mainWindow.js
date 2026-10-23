/**
 * IdeaDrop - Main Application Window Controller
 */

const { BrowserWindow, app, screen } = require('electron');
const path = require('path');

let mainWindow = null;
let savedNormalBounds = { width: 1280, height: 820 };
let isWindowFullScreen = false;
let wasMaximizedBeforeFullScreen = false;
let isTogglingFullScreen = false;
let needsRestoreBoundsAfterMinimize = false;

function isWindowInFullScreen() {
  return isWindowFullScreen;
}

function createMainWindow(options = {}) {
  const { showImmediately = true, onToggleFullScreen = null } = options;

  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (showImmediately) {
      mainWindow.show();
      mainWindow.focus();
    }
    return mainWindow;
  }

  const rootDir = path.join(__dirname, '..', '..', '..');

  const windowOptions = {
    width: 1280,
    height: 820,
    minWidth: 400,
    minHeight: 360,
    frame: false,
    transparent: false,
    backgroundColor: '#FAF7F5',
    icon: path.join(rootDir, 'assets', 'icon.png'),
    show: false,
    webPreferences: {
      preload: path.join(rootDir, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
      spellcheck: false
    }
  };

  mainWindow = new BrowserWindow(windowOptions);

  savedNormalBounds = mainWindow.getBounds();

  mainWindow.loadFile(path.join(rootDir, 'src', 'index.html'));

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown') {
      if (input.key === 'F11') {
        event.preventDefault();
        if (typeof onToggleFullScreen === 'function') {
          onToggleFullScreen();
        } else {
          toggleWindowFullScreen();
        }
        return;
      }
      if (input.key === 'F12' || ((input.control || input.meta) && input.shift && input.key.toLowerCase() === 'i')) {
        event.preventDefault();
        return;
      }
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (showImmediately) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  const updateNormalBounds = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (!isWindowFullScreen && !isTogglingFullScreen && !needsRestoreBoundsAfterMinimize && !mainWindow.isMinimized() && !mainWindow.isMaximized()) {
        const bounds = mainWindow.getBounds();
        try {
          const display = screen.getDisplayMatching(bounds);
          if (bounds.width < (display.bounds.width - 20) && bounds.height < (display.bounds.height - 20)) {
            savedNormalBounds = bounds;
          }
        } catch (_) {}
      }
    }
  };

  mainWindow.on('resize', updateNormalBounds);
  mainWindow.on('move', updateNormalBounds);

  mainWindow.on('enter-full-screen', () => {
    isWindowFullScreen = true;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:fullscreen-changed', true);
    }
  });

  mainWindow.on('leave-full-screen', () => {
    isWindowFullScreen = false;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:fullscreen-changed', false);
      if (!wasMaximizedBeforeFullScreen) {
        setTimeout(() => {
          if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isMaximized()) {
            if (savedNormalBounds && savedNormalBounds.width >= 400 && savedNormalBounds.height >= 360) {
              mainWindow.setBounds(savedNormalBounds);
            } else {
              mainWindow.setSize(1280, 820);
              mainWindow.center();
            }
          }
        }, 50);
      }
    }
  });

  mainWindow.on('maximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:maximized-changed', true);
    }
  });

  mainWindow.on('unmaximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:maximized-changed', false);
      if (!isWindowFullScreen && savedNormalBounds) {
        mainWindow.setBounds(savedNormalBounds);
      }
    }
  });

  mainWindow.on('minimize', () => {
    if (isWindowFullScreen) {
      isWindowFullScreen = false;
      needsRestoreBoundsAfterMinimize = true;
      mainWindow.setFullScreen(false);
      if (mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('window:fullscreen-changed', false);
      }
    }
  });

  mainWindow.on('restore', () => {
    if (needsRestoreBoundsAfterMinimize) {
      needsRestoreBoundsAfterMinimize = false;
      setTimeout(() => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (wasMaximizedBeforeFullScreen) {
          mainWindow.maximize();
        } else if (savedNormalBounds && savedNormalBounds.width >= 400 && savedNormalBounds.height >= 360) {
          mainWindow.setBounds(savedNormalBounds);
        } else {
          mainWindow.setSize(1280, 820);
          mainWindow.center();
        }
        wasMaximizedBeforeFullScreen = false;
      }, 50);
    }
  });

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('blur', () => {
    try {
      const { flushPendingSync } = require('../sync/syncCoordinator');
      flushPendingSync();
    } catch (_) {}
  });

  mainWindow.on('hide', () => {
    try {
      const { flushPendingSync } = require('../sync/syncCoordinator');
      flushPendingSync();
    } catch (_) {}
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app:window-hidden');
      }
    } catch (_) {}
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    isWindowFullScreen = false;
    wasMaximizedBeforeFullScreen = false;
    needsRestoreBoundsAfterMinimize = false;
  });

  return mainWindow;
}

function showMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else {
    createMainWindow({ showImmediately: true });
  }
}

function getMainWindow() {
  return mainWindow;
}

function toggleWindowFullScreen() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (isTogglingFullScreen) return;
  isTogglingFullScreen = true;
  setTimeout(() => { isTogglingFullScreen = false; }, 300);

  if (!isWindowFullScreen) {
    // ENTER FULLSCREEN
    wasMaximizedBeforeFullScreen = mainWindow.isMaximized();
    if (!wasMaximizedBeforeFullScreen) {
      const bounds = mainWindow.getBounds();
      try {
        const display = screen.getDisplayMatching(bounds);
        if (bounds.width < display.bounds.width && bounds.height < display.bounds.height) {
          savedNormalBounds = bounds;
        }
      } catch (_) {
        savedNormalBounds = bounds;
      }
    }
    isWindowFullScreen = true;
    mainWindow.setFullScreen(true);
    if (mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
      mainWindow.webContents.send('window:fullscreen-changed', true);
    }
  } else {
    // EXIT FULLSCREEN
    isWindowFullScreen = false;
    mainWindow.setFullScreen(false);
    if (mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
      mainWindow.webContents.send('window:fullscreen-changed', false);
    }

    if (wasMaximizedBeforeFullScreen) {
      mainWindow.maximize();
    } else {
      mainWindow.unmaximize();
      const applyBounds = () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (savedNormalBounds && savedNormalBounds.width >= 400 && savedNormalBounds.height >= 360) {
          mainWindow.setBounds(savedNormalBounds);
        } else {
          mainWindow.setSize(1280, 820);
          mainWindow.center();
        }
      };
      applyBounds();
      setTimeout(applyBounds, 60);
    }
    wasMaximizedBeforeFullScreen = false;
  }
}

module.exports = {
  createMainWindow,
  showMainWindow,
  getMainWindow,
  toggleWindowFullScreen,
  isWindowInFullScreen
};
