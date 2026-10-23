/**
 * IdeaDrop - Modular Main Process Entry Point
 * Coordinates windows, tray, global shortcuts, background reminders, and IPC.
 */

const { app } = require('electron');
const path = require('path');

// Performance & memory switches
app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess,CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('disable-http-cache');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=64 --optimize_for_size --expose-gc');

// Dev mode isolation
if (!app.isPackaged) {
  app.setName('ideadrop-dev');
  try {
    app.setPath('userData', path.join(app.getPath('appData'), 'ideadrop-dev'));
  } catch (_) {}
}

const { createMainWindow, showMainWindow, getMainWindow, toggleWindowFullScreen } = require('./windows/mainWindow');
const { createSpotlightWindow, toggleSpotlight } = require('./windows/spotlightWindow');
const { createTray, updateTrayMenu } = require('./tray/trayManager');
const { registerGlobalShortcut, getCurrentShortcut } = require('./shortcuts/shortcutManager');
const { startReminderWatcher } = require('./reminders/reminderScheduler');
const { registerAllIpc } = require('./ipc/index');
const { initStorage, loadSettings, getDataDir, setCurrentUserId } = require('../services/storage/localStorage');
const { applyStartupSetting } = require('./ipc/settingsIpc');
const { performSync } = require('./sync/syncCoordinator');
const { startConfirmationServer, stopConfirmationServer } = require('./auth/confirmationServer');
const supabaseService = require('../services/supabaseService');

app.isQuitting = false;

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });
}

const isStartupLaunch = process.argv.includes('--hidden') || process.argv.includes('--spotlight-only');

app.whenReady().then(() => {
  // Set Windows AUMID so Windows Action Center displays notifications in dev and prod
  if (process.platform === 'win32') {
    app.setAppUserModelId(app.isPackaged ? 'IdeaDrop' : process.execPath);
  }

  // Initialize local storage directory
  initStorage();

  // Initialize Supabase Client
  supabaseService.init(getDataDir());
  supabaseService.getCurrentUser().then(({ user }) => {
    if (user) {
      setCurrentUserId(user.id);
    }
  }).catch(() => {});

  setTimeout(() => {
    performSync().catch(err => console.warn('[Supabase] Initial sync note:', err?.message || err));
  }, 2500);

  const settings = loadSettings();
  applyStartupSetting(settings.runAtStartup !== false);

  // Initialize System Tray
  createTray({
    onShowMainWindow: () => showMainWindow(),
    onToggleSpotlight: () => toggleSpotlight(),
    getGlobalShortcut: () => getCurrentShortcut()
  });

  // Create Main Window if not hidden startup
  if (!isStartupLaunch) {
    createMainWindow({
      showImmediately: true,
      onToggleFullScreen: () => toggleWindowFullScreen()
    });
  }

  // Register Global Shortcut
  registerGlobalShortcut(
    settings.shortcut,
    () => toggleSpotlight(),
    () => updateTrayMenu({
      onShowMainWindow: () => showMainWindow(),
      onToggleSpotlight: () => toggleSpotlight(),
      getGlobalShortcut: () => getCurrentShortcut()
    })
  );

  // Pre-warm Spotlight Window in background for instant <5ms summoning
  createSpotlightWindow();

  // Start background reminder watcher
  startReminderWatcher({
    onOpenNoteDetail: (noteId) => {
      showMainWindow();
      const mainWin = getMainWindow();
      if (mainWin) mainWin.webContents.send('note:openDetail', noteId);
    },
    onNotesUpdated: (notes) => {
      const mainWin = getMainWindow();
      if (mainWin) mainWin.webContents.send('notes:updated', notes);
    },
    onReminderTriggered: (data) => {
      const mainWin = getMainWindow();
      if (mainWin && !mainWin.isDestroyed()) {
        if (!mainWin.isFocused()) {
          mainWin.flashFrame(true);
        }
        mainWin.webContents.send('reminder:triggered', data);
      }
    }
  });

  // Attach all modular IPC channels
  registerAllIpc();
  startConfirmationServer();
});

app.on('before-quit', () => {
  stopConfirmationServer();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && app.isQuitting) {
    app.quit();
  }
});
