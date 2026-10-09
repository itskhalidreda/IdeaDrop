const { app, BrowserWindow, globalShortcut, ipcMain, screen, Notification, Tray, Menu, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');

const fs = require('fs');
const supabaseService = require('./src/services/supabaseService');

// Detect if app was launched via Windows startup / silent background flag
const isStartupLaunch = process.argv.includes('--hidden') || process.argv.includes('--spotlight-only');

// Ultra-lightweight performance, memory & idle optimization switches
app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess,CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('disable-http-cache');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=64 --optimize_for_size --expose-gc');

let mainWindow = null;
let spotlightWindow = null;
let tray = null;
let reminderCheckInterval = null;
app.isQuitting = false;

// Development Mode Isolation:
// Ensures dev instance has its own process lock and never touches production installed app
if (!app.isPackaged) {
  app.setName('ideadrop-dev');
  try {
    app.setPath('userData', path.join(app.getPath('appData'), 'ideadrop-dev'));
  } catch (_) {}
}

// Single-instance lock: ensures clicking shortcut or app icon focuses existing instance
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });
}

// Local Data File Path: in production packaged app, use app.getPath('userData') for guaranteed write access
function getDataDir() {
  try {
    if (app && app.isPackaged) {
      return path.join(app.getPath('userData'), 'data');
    }
  } catch (_) {}
  // In dev mode, use local project data directory so testing is 100% isolated
  return path.join(__dirname, 'data');
}



const dataDir = getDataDir();
const dataFilePath = path.join(dataDir, 'notes.json');
const settingsFilePath = path.join(dataDir, 'settings.json');

// Ensure data directory and file exist
function initStorage() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataFilePath)) {
    fs.writeFileSync(dataFilePath, '[]', 'utf8');
  }
}

let currentUserId = null;
let cachedNotes = null;

function getNotesFilePath(userId = currentUserId) {
  if (userId) {
    return path.join(dataDir, `notes_${userId}.json`);
  }
  return path.join(dataDir, 'notes.json');
}

function loadNotes() {
  if (cachedNotes) return cachedNotes;
  try {
    const targetPath = getNotesFilePath();
    if (!fs.existsSync(targetPath)) {
      if (currentUserId && fs.existsSync(dataFilePath)) {
        try {
          const raw = fs.readFileSync(dataFilePath, 'utf8');
          cachedNotes = JSON.parse(raw);
          saveNotes(cachedNotes);
          return cachedNotes;
        } catch (_) {}
      }
      return [];
    }
    const raw = fs.readFileSync(targetPath, 'utf8');
    cachedNotes = JSON.parse(raw);
    return cachedNotes;
  } catch (err) {
    console.error('Error loading notes:', err);
    return [];
  }
}

function saveNotes(notes) {
  try {
    cachedNotes = notes;
    const targetPath = getNotesFilePath();
    fs.writeFileSync(targetPath, JSON.stringify(notes, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error saving notes:', err);
    return false;
  }
}

// User Settings Persistence & Dynamic Shortcut Management
const DEFAULT_SETTINGS = {
  shortcut: 'CommandOrControl+Shift+Space',
  defaultViewMode: 'grid',
  mascotEnabled: true,
  zzzEnabled: true,
  autoReviewOnOpen: false,
  autoReviewReminderDays: 3,
  runAtStartup: true
};

let currentGlobalShortcut = 'CommandOrControl+Shift+Space';

function loadSettings() {
  try {
    if (fs.existsSync(settingsFilePath)) {
      const raw = fs.readFileSync(settingsFilePath, 'utf8');
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.error('Error loading settings:', err);
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettings(settings) {
  try {
    fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error saving settings:', err);
    return false;
  }
}

function applyStartupSetting(enable) {
  try {
    // Only register Windows startup if the app is packaged (production build)
    // In dev mode, registering process.execPath causes the raw Electron welcome window on boot
    if (app.isPackaged) {
      app.setLoginItemSettings({
        openAtLogin: Boolean(enable),
        path: process.execPath,
        args: ['--hidden', '--spotlight-only']
      });
    } else {
      // In dev mode, ensure any leftover dev startup registration is disabled
      app.setLoginItemSettings({
        openAtLogin: false
      });
    }
  } catch (err) {
    console.warn('Error setting login item settings:', err);
  }
}

function registerGlobalShortcut(shortcutKey) {
  const target = shortcutKey && typeof shortcutKey === 'string' ? shortcutKey.trim() : 'CommandOrControl+Shift+Space';
  
  if (currentGlobalShortcut) {
    try {
      globalShortcut.unregister(currentGlobalShortcut);
    } catch (e) {
      console.warn('Error unregistering previous shortcut:', e);
    }
  }

  try {
    const success = globalShortcut.register(target, () => {
      toggleSpotlight();
    });
    if (success) {
      currentGlobalShortcut = target;
      console.log(`Global shortcut registered successfully: ${target}`);
      updateTrayMenu();
      return { success: true, shortcut: target };
    } else {
      console.warn(`Failed to register shortcut: ${target}`);
      if (currentGlobalShortcut && currentGlobalShortcut !== target) {
        try { globalShortcut.register(currentGlobalShortcut, () => toggleSpotlight()); } catch (_) {}
      }
      return { 
        success: false, 
        error: 'Shortcut is already registered by another application or reserved by Windows', 
        shortcut: currentGlobalShortcut 
      };
    }
  } catch (err) {
    console.error(`Error registering shortcut ${target}:`, err);
    if (currentGlobalShortcut && currentGlobalShortcut !== target) {
      try { globalShortcut.register(currentGlobalShortcut, () => toggleSpotlight()); } catch (_) {}
    }
    return { success: false, error: err.message, shortcut: currentGlobalShortcut };
  }
}

// Create Main Desktop Window
function createMainWindow(showImmediately = true) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (showImmediately) {
      mainWindow.show();
      mainWindow.focus();
    }
    return mainWindow;
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    frame: false, // Frameless for custom Calm Neo-Brutalism titlebar
    transparent: true,
    hasShadow: false, // Avoid OS blurred shadow; our neo-brutalist shadow is rendered on #appRoot
    backgroundColor: '#00000000',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    show: false, // Prevent white flash before HTML paints
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
      spellcheck: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Support F11 fullscreen toggle (F12 / DevTools disabled for production)
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown') {
      if (input.key === 'F11') {
        toggleWindowFullScreen();
        event.preventDefault();
        return;
      }
      // Block F12 and Ctrl+Shift+I in production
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

  mainWindow.on('enter-full-screen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:fullscreen-changed', true);
    }
  });

  mainWindow.on('leave-full-screen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:fullscreen-changed', false);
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
    }
  });


  // Intercept window close: hide/minimize to System Tray instead of terminating app
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  return mainWindow;
}

// Show & Focus Main Window (from Tray, second-instance, or desktop shortcut)
function showMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else {
    createMainWindow(true);
  }
}

// System Tray Integration
function createTray() {
  if (tray) return;

  const iconPath = process.platform === 'win32'
    ? path.join(__dirname, 'assets', 'icon.ico')
    : path.join(__dirname, 'assets', 'icon.png');

  try {
    tray = new Tray(iconPath);
  } catch (err) {
    try {
      tray = new Tray(path.join(__dirname, 'assets', 'icon.png'));
    } catch (e2) {
      console.error('Failed to create tray icon:', e2);
      return;
    }
  }

  updateTrayMenu();
  tray.setToolTip('IdeaDrop - Thought Capture & Review');

  // Left click on tray icon toggles or brings main window to front
  tray.on('click', () => {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible() && !mainWindow.isMinimized()) {
      mainWindow.hide();
    } else {
      showMainWindow();
    }
  });

  // Double click always shows main window
  tray.on('double-click', () => {
    showMainWindow();
  });
}

function updateTrayMenu() {
  if (!tray || tray.isDestroyed()) return;

  const shortcutText = currentGlobalShortcut
    ? currentGlobalShortcut.replace(/CommandOrControl/g, 'Ctrl').replace(/\+/g, ' + ')
    : 'Ctrl + Shift + Space';

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open IdeaDrop',
      click: () => showMainWindow()
    },
    {
      label: `Quick Capture (${shortcutText})`,
      click: () => toggleSpotlight()
    },
    { type: 'separator' },
    {
      label: 'Quit IdeaDrop',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
}

// Background Reminder Watcher & Desktop Notifications
function checkDueReminders() {
  try {
    const notes = loadNotes();
    let updated = false;
    const now = Date.now();

    const settings = loadSettings();
    const autoDays = (settings && settings.autoReviewReminderDays) ? Number(settings.autoReviewReminderDays) : 3;

    notes.forEach(note => {
      // 1. Manual User Reminder Trigger
      if (note.reminderTimestamp && !note.reminderTriggered && Number(note.reminderTimestamp) <= now) {
        const noteTitle = (note.title && note.title.trim()) || 'IdeaDrop Note';
        const snippet = (note.excerpt && note.excerpt.trim() && note.excerpt !== note.title) ? note.excerpt.trim() : '';
        const notifBody = snippet 
          ? `${snippet}\nDon't forget to check this note!` 
          : "Don't forget to check this note!";

        // Clear reminder so bell icon becomes inactive immediately
        note.reminder = null;
        note.reminderTimestamp = null;
        note.reminderTriggered = true;
        note.needsReview = true;
        updated = true;

        if (Notification.isSupported()) {
          const notif = new Notification({
            title: noteTitle,
            body: notifBody,
            icon: path.join(__dirname, 'assets', 'icon.png'),
            silent: false
          });
          notif.on('click', () => {
            if (!mainWindow || mainWindow.isDestroyed()) {
              createMainWindow();
              mainWindow.once('ready-to-show', () => {
                mainWindow.show();
                mainWindow.focus();
                mainWindow.webContents.send('note:openDetail', note.id);
              });
            } else {
              if (mainWindow.isMinimized()) mainWindow.restore();
              mainWindow.show();
              mainWindow.focus();
              mainWindow.webContents.send('note:openDetail', note.id);
            }
          });
          notif.show();
        }
      }
      // 2. Auto-Reminder for Unopened / Unreviewed Notes (after configured days)
      else if (note.needsReview && !note.autoReminderTriggered && !note.reminderTimestamp) {
        if (!note.autoReminderTimestamp) {
          const baseTime = (note.id && note.id > 1000000000000) ? note.id : (note.createdAt || now);
          note.autoReminderDays = autoDays;
          note.autoReminderTimestamp = baseTime + (autoDays * 24 * 60 * 60 * 1000);
          updated = true;
        }

        if (Number(note.autoReminderTimestamp) <= now) {
          const noteTitle = (note.title && note.title.trim()) || 'IdeaDrop Note';
          const snippet = (note.excerpt && note.excerpt.trim() && note.excerpt !== note.title) ? note.excerpt.trim() : '';
          const notifBody = snippet 
            ? `${snippet}\nYou haven't reviewed this note yet!` 
            : "You haven't reviewed this note yet. Don't forget to check it out!";

          note.autoReminderTriggered = true;
          updated = true;

          if (Notification.isSupported()) {
            const notif = new Notification({
              title: noteTitle,
              body: notifBody,
              icon: path.join(__dirname, 'assets', 'icon.png'),
              silent: false
            });
            notif.on('click', () => {
              if (!mainWindow || mainWindow.isDestroyed()) {
                createMainWindow();
                mainWindow.once('ready-to-show', () => {
                  mainWindow.show();
                  mainWindow.focus();
                  mainWindow.webContents.send('note:openDetail', note.id);
                });
              } else {
                if (mainWindow.isMinimized()) mainWindow.restore();
                mainWindow.show();
                mainWindow.focus();
                mainWindow.webContents.send('note:openDetail', note.id);
              }
            });
            notif.show();
          }
        }
      }
    });

    if (updated) {
      saveNotes(notes);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', notes);
      }
    }
  } catch (err) {
    console.error('Error checking due reminders:', err);
  }
}

let spotlightShowingTime = 0;
let isSpotlightFadingOut = false;

// Hide spotlight window with smooth fade-out (keeps it pre-warmed for instant < 5ms display with 0.0% background CPU)
function closeSpotlight(immediate = false) {
  if (!spotlightWindow || spotlightWindow.isDestroyed()) return;

  if (immediate) {
    try { spotlightWindow.hide(); } catch (_) {}
    isSpotlightFadingOut = false;
    if (global.gc) { try { global.gc(); } catch (_) {} }
    return;
  }

  if (isSpotlightFadingOut) return;
  isSpotlightFadingOut = true;

  try {
    spotlightWindow.webContents.send('spotlight:fade-out');
  } catch (_) {}

  setTimeout(() => {
    if (spotlightWindow && !spotlightWindow.isDestroyed()) {
      try {
        spotlightWindow.hide();
      } catch (_) {}
      if (global.gc) { try { global.gc(); } catch (_) {} }
    }
    isSpotlightFadingOut = false;
  }, 140);
}

// Create Floating Global Quick Capture (Spotlight) Window Pre-warmed
function createSpotlightWindow() {
  if (spotlightWindow && !spotlightWindow.isDestroyed()) return;

  const winWidth = 780;
  const winHeight = 360;

  spotlightWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
      spellcheck: false
    }
  });

  centerSpotlightWindow();

  spotlightWindow.loadFile(path.join(__dirname, 'src', 'spotlight.html'));

  spotlightWindow.on('blur', () => {
    // Prevent immediate flicker if Windows fires blur within 250ms of showing
    if (Date.now() - spotlightShowingTime < 250) {
      if (spotlightWindow && !spotlightWindow.isDestroyed() && spotlightWindow.isVisible()) {
        spotlightWindow.focus();
      }
      return;
    }
    closeSpotlight();
  });

  spotlightWindow.on('closed', () => {
    spotlightWindow = null;
  });
}

function centerSpotlightWindow() {
  if (!spotlightWindow || spotlightWindow.isDestroyed()) return;

  const winWidth = 780;
  const winHeight = 360;

  // Locate the display where user cursor currently is, or fallback to primary display
  const cursorPoint = screen.getCursorScreenPoint();
  const activeDisplay = screen.getDisplayNearestPoint(cursorPoint) || screen.getPrimaryDisplay();
  const { x: displayX, y: displayY, width: displayWidth, height: displayHeight } = activeDisplay.workArea;

  // Center window cleanly on active screen
  const posX = Math.round(displayX + (displayWidth - winWidth) / 2);
  const posY = Math.round(displayY + (displayHeight - winHeight) / 2);

  spotlightWindow.setBounds({
    x: posX,
    y: posY,
    width: winWidth,
    height: winHeight
  });
}

async function toggleSpotlight() {
  try {
    const { user } = await supabaseService.getCurrentUser();
    if (!user) {
      showMainWindow();
      return;
    }
  } catch (_) {}

  if (spotlightWindow && !spotlightWindow.isDestroyed()) {
    if (spotlightWindow.isVisible() && !isSpotlightFadingOut) {
      closeSpotlight();
    } else {
      isSpotlightFadingOut = false;
      centerSpotlightWindow();
      spotlightShowingTime = Date.now();
      spotlightWindow.show();
      spotlightWindow.focus();
      spotlightWindow.webContents.send('spotlight:focused');
    }
  } else {
    createSpotlightWindow();
    spotlightWindow.once('ready-to-show', () => {
      isSpotlightFadingOut = false;
      centerSpotlightWindow();
      spotlightShowingTime = Date.now();
      spotlightWindow.show();
      spotlightWindow.focus();
      spotlightWindow.webContents.send('spotlight:focused');
    });
  }
}

// App Ready
app.whenReady().then(() => {
  // Set Windows Application User Model ID so desktop notifications route cleanly as 'IdeaDrop'
  app.setAppUserModelId('IdeaDrop');

  initStorage();

  // Initialize Supabase Authentication & Realtime Cloud Engine
  supabaseService.init(dataDir);
  supabaseService.getCurrentUser().then(({ user }) => {
    if (user) {
      currentUserId = user.id;
      cachedNotes = null;
    }
  }).catch(() => {});
  setTimeout(() => {
    performSync().catch(err => console.warn('[Supabase] Initial sync note:', err?.message || err));
  }, 2500);

  const settings = loadSettings();
  applyStartupSetting(settings.runAtStartup !== false);

  // Initialize System Tray
  createTray();

  if (!isStartupLaunch) {
    createMainWindow(true);
  }
  // Note: If launched at Windows startup (--hidden / --spotlight-only), mainWindow is NOT created.
  // The app runs silently in the background consuming minimal RAM waiting for the global shortcut or tray!

  // Register Global Desktop Shortcut from settings
  const regResult = registerGlobalShortcut(settings.shortcut);
  if (!regResult.success && settings.shortcut !== 'CommandOrControl+Shift+Space') {
    console.warn(`Initial shortcut ${settings.shortcut} failed, attempting CommandOrControl+Shift+Space fallback`);
    registerGlobalShortcut('CommandOrControl+Shift+Space');
  }

  // Pre-warm spotlight window in background so global shortcut pops up in < 5ms instantly!
  createSpotlightWindow();

  // Start background reminder watcher (checks in-memory every 10s for prompt alerts)
  checkDueReminders();
  reminderCheckInterval = setInterval(checkDueReminders, 10000);

  // Auto-updater: check silently on startup in production (checks only, does not auto-download)
  if (app.isPackaged) {
    setTimeout(() => {
      try {
        autoUpdater.checkForUpdates().catch(err => {
          console.log('Background update check:', err ? err.message : '');
        });
      } catch (_) {}
    }, 4000);
  }

  // Background update check function for silent periodic polling
  async function checkForRemoteUpdatesSilently() {
    try {
      const releaseInfo = await fetchLatestGitHubRelease();
      if (releaseInfo && releaseInfo.hasUpdate) {
        sendUpdateStatus('available', {
          version: releaseInfo.latestVersion,
          releaseName: releaseInfo.releaseName,
          releaseNotes: releaseInfo.releaseNotes,
          htmlUrl: releaseInfo.htmlUrl,
          downloadUrl: releaseInfo.downloadUrl
        });
      }
    } catch (_) {}
  }

  // Initial startup check after 3 seconds
  setTimeout(checkForRemoteUpdatesSilently, 3000);

  // Periodic check every 30 minutes while app is running
  setInterval(checkForRemoteUpdatesSilently, 30 * 60 * 1000);

  app.on('activate', () => {
    showMainWindow();
  });
});

app.on('before-quit', () => {
  app.isQuitting = true;
});

// App Shutdown
app.on('will-quit', () => {
  if (reminderCheckInterval) clearInterval(reminderCheckInterval);
  globalShortcut.unregisterAll();
  if (spotlightWindow && !spotlightWindow.isDestroyed()) {
    try {
      spotlightWindow.destroy();
    } catch (_) {}
    spotlightWindow = null;
  }
  if (tray && !tray.isDestroyed()) {
    try {
      tray.destroy();
    } catch (_) {}
    tray = null;
  }
});

app.on('window-all-closed', () => {
  if (app.isQuitting && process.platform !== 'darwin') {
    app.quit();
  }
});

// Cloud Sync Helpers & State Broadcasting
function notifyAuthStateChanged(user) {
  currentUserId = user ? user.id : null;
  cachedNotes = null;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('auth:state-changed', { user });
  }
  if (spotlightWindow && !spotlightWindow.isDestroyed()) {
    spotlightWindow.webContents.send('auth:state-changed', { user });
  }
}

function notifySyncStatus(status, details) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('sync:status', { status, details });
  }
}

let syncDebounceTimer = null;
let isSyncInProgress = false;
let pendingSyncRequested = false;

function scheduleAutoSync(delayMs = 350) {
  if (syncDebounceTimer) {
    clearTimeout(syncDebounceTimer);
  }
  syncDebounceTimer = setTimeout(() => {
    syncDebounceTimer = null;
    performSync().catch(err => {
      console.warn('[AutoSync] Error:', err);
    });
  }, delayMs);
}

async function performSync() {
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

    notifySyncStatus('syncing', 'Syncing notes with cloud...');
    const currentNotes = loadNotes();
    const res = await supabaseService.syncNotes(currentNotes);
    if (res.success && Array.isArray(res.notes)) {
      saveNotes(res.notes);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', res.notes);
      }
      notifySyncStatus('success', 'Synced with cloud');
    } else {
      notifySyncStatus('error', res.error || 'Sync failed');
    }
    return res;
  } catch (err) {
    notifySyncStatus('error', err.message || 'Sync failed');
    return { success: false, error: err.message };
  } finally {
    isSyncInProgress = false;
    if (pendingSyncRequested) {
      pendingSyncRequested = false;
      scheduleAutoSync(150);
    }
  }
}

function syncWithCloudInBackground() {
  scheduleAutoSync(100);
}

// IPC Handlers for Data Persistence
ipcMain.handle('notes:get', async () => {
  return loadNotes();
});

ipcMain.handle('notes:saveAll', async (event, notes) => {
  saveNotes(notes);
  // If caller was not mainWindow (e.g. was spotlight), notify mainWindow
  if (mainWindow && !mainWindow.isDestroyed() && event && event.sender !== mainWindow.webContents) {
    mainWindow.webContents.send('notes:updated', notes);
  }
  // Automatically sync changes to cloud
  scheduleAutoSync(300);
  return true;
});

ipcMain.handle('notes:add', async (event, newNote) => {
  const current = loadNotes();
  const settings = loadSettings();
  const autoDays = (settings && settings.autoReviewReminderDays) ? Number(settings.autoReviewReminderDays) : 3;
  if (newNote && newNote.needsReview && !newNote.reminderTimestamp) {
    newNote.autoReminderDays = autoDays;
    newNote.autoReminderTimestamp = Date.now() + (autoDays * 24 * 60 * 60 * 1000);
    newNote.autoReminderTriggered = false;
  }
  if (newNote && !newNote.pinned) {
    current.filter(n => !n.pinned).forEach(n => {
      if (n.streamOrder != null) n.streamOrder += 1;
    });
    newNote.streamOrder = 1;
  }
  current.unshift(newNote);
  saveNotes(current);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('notes:updated', current);
  }
  // Automatically sync to cloud
  scheduleAutoSync(200);
  return current;
});

ipcMain.handle('notes:delete', async (_event, noteId) => {
  const current = loadNotes();
  const filtered = current.filter(n => Number(n.id) !== Number(noteId));
  saveNotes(filtered);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('notes:updated', filtered);
  }
  // Record pending deletion & sync to cloud
  supabaseService.recordPendingDeletion(noteId);
  scheduleAutoSync(200);
  return true;
});

// Supabase Authentication & Sync IPC Handlers
ipcMain.handle('auth:signUp', async (_event, identifier, password, displayName, username, isPhone) => {
  const res = await supabaseService.signUp(identifier, password, displayName, username, isPhone);
  if (res.success && res.user) {
    notifyAuthStateChanged(res.user);
    const local = loadNotes();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notes:updated', local);
    }
    performSync().catch(() => {});
  }
  return res;
});

ipcMain.handle('auth:signIn', async (_event, identifier, password, isPhone) => {
  const res = await supabaseService.signIn(identifier, password, isPhone);
  if (res.success && res.user) {
    notifyAuthStateChanged(res.user);
    const local = loadNotes();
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
    notifyAuthStateChanged(res.user);
    const local = loadNotes();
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
    notifyAuthStateChanged(res.user);
    const userNotes = loadNotes();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notes:updated', userNotes);
    }
    performSync().catch(err => console.warn('[Supabase] Sync error after switch:', err));
  }
  return res;
});

ipcMain.handle('auth:listActiveSessions', async () => {
  return supabaseService.getActiveSessionsList();
});

ipcMain.handle('auth:signOut', async () => {
  const res = await supabaseService.signOut();
  currentUserId = null;
  cachedNotes = null;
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

ipcMain.handle('auth:resetPassword', async (_event, email) => {
  return await supabaseService.resetPassword(email);
});

ipcMain.handle('auth:verifyOtp', async (_event, email, token) => {
  const res = await supabaseService.verifyOtp(email, token);
  if (res.success && res.user) {
    notifyAuthStateChanged(res.user);
  }
  return res;
});

ipcMain.handle('auth:sendPhoneOtp', async (_event, phone, channel) => {
  return await supabaseService.sendPhoneOtp(phone, channel);
});

ipcMain.handle('auth:verifyPhoneOtp', async (_event, phone, token) => {
  const res = await supabaseService.verifyPhoneOtp(phone, token);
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

ipcMain.handle('auth:unlinkIdentity', async (_event, provider) => {
  const res = await supabaseService.unlinkIdentity(provider);
  if (res.success && res.user) {
    notifyAuthStateChanged(res.user);
  }
  return res;
});

ipcMain.handle('auth:deleteAccount', async () => {
  const res = await supabaseService.deleteAccount();
  saveNotes([]);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('notes:updated', []);
  }
  notifyAuthStateChanged(null);
  return res;
});

ipcMain.handle('notes:sync', async () => {
  return await performSync();
});

// Legacy Local Data Migration Handlers
ipcMain.handle('notes:checkLegacyLocal', async () => {
  try {
    const settings = loadSettings();
    if (settings && settings.legacyMigrated) {
      return { hasLegacy: false, count: 0 };
    }
    const local = loadNotes();
    const count = Array.isArray(local) ? local.length : 0;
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

    const local = loadNotes();
    if (!Array.isArray(local) || local.length === 0) {
      return { success: true, count: 0 };
    }
    const res = await supabaseService.syncNotes(local);
    if (res.success && Array.isArray(res.notes)) {
      saveNotes(res.notes);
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

    saveNotes([]);
    // Pull any existing cloud notes for this user
    const res = await supabaseService.syncNotes([]);
    if (res.success && Array.isArray(res.notes)) {
      saveNotes(res.notes);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', res.notes);
      }
    } else {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('notes:updated', []);
      }
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// IPC Handlers for Window Controls (Minimize, Maximize, Close)
ipcMain.on('window:minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window:maximize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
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
  return mainWindow ? mainWindow.isMaximized() : false;
});

ipcMain.on('window:close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.hide();
  }
});

ipcMain.on('spotlight:hide', () => {
  closeSpotlight(true);
});

ipcMain.on('spotlight:toggle', () => {
  toggleSpotlight();
});

// IPC Handlers for Settings & Shortcuts
ipcMain.handle('settings:get', async () => {
  const settings = loadSettings();
  settings.currentShortcut = currentGlobalShortcut;
  return settings;
});

ipcMain.handle('settings:save', async (event, newSettings) => {
  const current = loadSettings();
  const updated = { ...current, ...newSettings };
  saveSettings(updated);
  return updated;
});

ipcMain.handle('settings:setShortcut', async (event, newShortcut) => {
  const result = registerGlobalShortcut(newShortcut);
  if (result.success) {
    const settings = loadSettings();
    settings.shortcut = result.shortcut;
    saveSettings(settings);
  }
  return result;
});

ipcMain.handle('notes:import', async (event, importedNotes) => {
  if (Array.isArray(importedNotes) && importedNotes.length > 0) {
    saveNotes(importedNotes);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notes:updated', importedNotes);
    }
    scheduleAutoSync(200);
    return { success: true, count: importedNotes.length };
  }
  return { success: false, error: 'Invalid notes array format' };
});

// IPC Handler: Toggle Windows Startup Setting
ipcMain.handle('settings:setStartup', async (event, enabled) => {
  const settings = loadSettings();
  settings.runAtStartup = Boolean(enabled);
  saveSettings(settings);
  applyStartupSetting(settings.runAtStartup);
  return { success: true, runAtStartup: settings.runAtStartup };
});

// IPC Handler: Test Desktop Notification
ipcMain.handle('reminder:testNotification', async () => {
  if (Notification.isSupported()) {
    const current = loadNotes();
    const sample = (current && current.length > 0) ? current[0] : { title: 'IdeaDrop Note', excerpt: 'Review your thoughts and ideas.' };
    const notifTitle = (sample.title && sample.title.trim()) || 'IdeaDrop Note';
    const snippet = (sample.excerpt && sample.excerpt.trim() && sample.excerpt !== sample.title) ? sample.excerpt.trim() : '';
    const notifBody = snippet ? `${snippet}\nDon't forget to check this note!` : "Don't forget to check this note!";

    const notif = new Notification({
      title: notifTitle,
      body: notifBody,
      icon: path.join(__dirname, 'assets', 'icon.png'),
      silent: false
    });
    notif.on('click', () => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        createMainWindow();
        mainWindow.once('ready-to-show', () => {
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('note:openDetail', sample.id || 1);
        });
      } else {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('note:openDetail', sample.id || 1);
      }
    });
    notif.show();
    return { success: true };
  }
  return { success: false, error: 'Native notifications not supported on this platform' };
});

// IPC Handler: Real-time System Resource & Performance Metrics
ipcMain.handle('system:getMetrics', async () => {
  if (global.gc) {
    try { global.gc(); } catch (_) {}
  }

  const metrics = app.getAppMetrics();
  let totalWorkingSetKB = 0;
  let totalPrivateKB = 0;
  let totalPercentCPU = 0;

  metrics.forEach(m => {
    totalWorkingSetKB += (m.memory?.workingSetSize || 0);
    totalPrivateKB += (m.memory?.privateBytes || 0);
    totalPercentCPU += (m.cpu?.percentCPUUsage || 0);
  });

  const mainProcMem = process.memoryUsage();
  const isSpotlightVisible = Boolean(spotlightWindow && !spotlightWindow.isDestroyed() && spotlightWindow.isVisible());
  const isSpotlightRunning = Boolean(spotlightWindow && !spotlightWindow.isDestroyed());

  // Dedicated RAM is unshared memory allocated exclusively for IdeaDrop
  // (Excludes Windows system DLLs & DirectX shared drivers mapped across processes)
  const dedicatedRAMMB = totalPrivateKB > 0
    ? Math.round(totalPrivateKB / 1024)
    : Math.round(mainProcMem.rss / (1024 * 1024) + 35);

  const roundedCPU = Math.round(totalPercentCPU * 10) / 10;

  return {
    processCount: metrics.length,
    totalRAMMB: dedicatedRAMMB,
    workingSetMB: Math.round(totalWorkingSetKB / 1024),
    heapUsedMB: Math.round(mainProcMem.heapUsed / (1024 * 1024)),
    cpuPercent: roundedCPU < 0.1 ? 0.0 : roundedCPU,
    isStartupLaunch: Boolean(isStartupLaunch),
    openAtLogin: app.getLoginItemSettings().openAtLogin,
    spotlightRunning: isSpotlightRunning,
    spotlightVisible: isSpotlightVisible
  };
});

// ==========================================
// Auto-Updater Integration (electron-updater)
// ==========================================
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = false;

function sendUpdateStatus(status, data = {}) {
  try {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents) {
      mainWindow.webContents.send('updater:status', { status, ...data });
    }
  } catch (_) {}
}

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
  sendUpdateStatus('error', { message: err ? (err.message || 'Check failed') : 'Unknown error' });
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

// IPC Handler: Get Current App Version
ipcMain.handle('app:getVersion', () => app.getVersion());

// Helper: Semantic Version Comparison (returns true if remote > local)
function isNewerVersion(remote, local) {
  if (!remote || !local) return false;
  const parse = v => (v || '').replace(/[^0-9.]/g, '').split('.').map(n => parseInt(n, 10) || 0);
  const r = parse(remote);
  const l = parse(local);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

// Live GitHub Releases query via HTTPS
function fetchLatestGitHubRelease() {
  const currentVersion = app.getVersion();
  return new Promise((resolve) => {
    const https = require('https');
    const req = https.get({
      hostname: 'api.github.com',
      path: '/repos/itskhalidreda/IdeaDrop/releases/latest',
      headers: {
        'User-Agent': 'IdeaDrop-App/' + currentVersion,
        'Accept': 'application/vnd.github.v3+json'
      },
      timeout: 7000
    }, (res) => {
      let rawData = '';
      res.on('data', chunk => rawData += chunk);
      res.on('end', () => {
        try {
          if (res.statusCode === 200) {
            const release = JSON.parse(rawData);
            const rawTag = release.tag_name || '';
            const cleanTag = rawTag.replace(/^v/i, '');
            const hasUpdate = isNewerVersion(cleanTag, currentVersion);

            let downloadUrl = release.html_url;
            if (Array.isArray(release.assets)) {
              const exeAsset = release.assets.find(a => a.name && (a.name.endsWith('.exe') || a.name.includes('Setup')));
              if (exeAsset && exeAsset.browser_download_url) {
                downloadUrl = exeAsset.browser_download_url;
              }
            }

            resolve({
              success: true,
              currentVersion,
              latestVersion: cleanTag,
              hasUpdate,
              releaseName: release.name || (`v${cleanTag}`),
              releaseNotes: release.body || '',
              publishedAt: release.published_at,
              htmlUrl: release.html_url,
              downloadUrl: downloadUrl
            });
          } else if (res.statusCode === 404) {
            // Repo has no releases yet or is currently private
            resolve({
              success: true,
              currentVersion,
              latestVersion: currentVersion,
              hasUpdate: false,
              isUpToDate: true,
              notice: 'Current version is up to date.'
            });
          } else {
            resolve({
              success: true,
              currentVersion,
              latestVersion: currentVersion,
              hasUpdate: false,
              isUpToDate: true
            });
          }
        } catch (_) {
          resolve({ success: true, currentVersion, latestVersion: currentVersion, hasUpdate: false });
        }
      });
    });

    req.on('error', () => {
      resolve({ success: false, error: 'Network error', currentVersion });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({ success: false, error: 'Connection timed out', currentVersion });
    });
  });
}

// Fetch GitHub release details for a specific tag (used for "What's New" modal)
function fetchGitHubReleaseByTag(tag) {
  const currentVersion = app.getVersion();
  return new Promise((resolve) => {
    const https = require('https');
    const cleanTag = (tag || '').startsWith('v') ? tag : `v${tag}`;
    const req = https.get({
      hostname: 'api.github.com',
      path: `/repos/itskhalidreda/IdeaDrop/releases/tags/${cleanTag}`,
      headers: {
        'User-Agent': 'IdeaDrop-App/' + currentVersion,
        'Accept': 'application/vnd.github.v3+json'
      },
      timeout: 7000
    }, (res) => {
      let rawData = '';
      res.on('data', chunk => rawData += chunk);
      res.on('end', () => {
        try {
          if (res.statusCode === 200) {
            const release = JSON.parse(rawData);
            resolve({
              success: true,
              tagName: release.tag_name,
              name: release.name,
              releaseNotes: release.body || '',
              publishedAt: release.published_at,
              htmlUrl: release.html_url
            });
          } else {
            resolve({ success: false, statusCode: res.statusCode });
          }
        } catch (_) {
          resolve({ success: false });
        }
      });
    });

    req.on('error', () => resolve({ success: false }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ success: false });
    });
  });
}

// IPC Handler: Trigger Manual Update Check (checks only, does not auto-download)
ipcMain.handle('updater:check', async () => {
  const versionInfo = await fetchLatestGitHubRelease();

  // If running in packaged app and a new update is found on GitHub, check electron-updater
  if (app.isPackaged && versionInfo.hasUpdate) {
    try {
      autoUpdater.checkForUpdates().catch(e => console.log('electron-updater check:', e.message));
    } catch (_) {}
  }

  return versionInfo;
});

// IPC Handler: Trigger Explicit Download of Available Update
ipcMain.handle('updater:download', async () => {
  if (app.isPackaged) {
    try {
      await autoUpdater.downloadUpdate();
      return { success: true };
    } catch (err) {
      console.error('Error starting update download:', err);
      return { success: false, error: err.message };
    }
  } else {
    // In unpackaged / dev mode, return downloadUrl for browser fallback
    const releaseInfo = await fetchLatestGitHubRelease();
    return { success: true, isDev: true, downloadUrl: releaseInfo ? releaseInfo.downloadUrl : null };
  }
});

// IPC Handler: Get Release Notes for a specific version tag
ipcMain.handle('updater:getReleaseNotes', async (_event, tag) => {
  return await fetchGitHubReleaseByTag(tag);
});

// IPC Handler: Open External URLs in User's Default Browser
ipcMain.handle('app:openExternal', async (_event, url) => {
  try {
    if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
      await shell.openExternal(url);
      return { success: true };
    }
  } catch (err) {
    console.error('Error opening external URL:', err);
  }
  return { success: false };
});

// IPC Handler: Quit and Install Update
ipcMain.handle('updater:restartAndInstall', () => {
  try {
    autoUpdater.quitAndInstall();
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Fullscreen Toggle Helper (with debounce to prevent rapid bouncing)
let lastFullScreenToggleTime = 0;
function toggleWindowFullScreen() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const now = Date.now();
  if (now - lastFullScreenToggleTime < 350) return;
  lastFullScreenToggleTime = now;
  const isFull = mainWindow.isFullScreen();
  mainWindow.setFullScreen(!isFull);
}

// IPC Handler: Toggle Developer Tools (disabled in production release)
ipcMain.on('app:toggleDevTools', () => {
  // Disabled in production release
});

// IPC Handler: Toggle Fullscreen
ipcMain.on('window:toggleFullScreen', () => {
  toggleWindowFullScreen();
});

ipcMain.handle('window:isFullScreen', () => {
  return mainWindow && !mainWindow.isDestroyed() ? mainWindow.isFullScreen() : false;
});





