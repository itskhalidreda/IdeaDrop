const { app, BrowserWindow, globalShortcut, ipcMain, screen, Notification, Tray, Menu } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const fs = require('fs');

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

let cachedNotes = null;

function loadNotes() {
  if (cachedNotes) return cachedNotes;
  try {
    const raw = fs.readFileSync(dataFilePath, 'utf8');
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
    fs.writeFileSync(dataFilePath, JSON.stringify(notes, null, 2), 'utf8');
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
    app.setLoginItemSettings({
      openAtLogin: Boolean(enable),
      path: process.execPath,
      args: ['--hidden', '--spotlight-only']
    });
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

  mainWindow.once('ready-to-show', () => {
    if (showImmediately) {
      mainWindow.show();
      mainWindow.focus();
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

    notes.forEach(note => {
      if (note.reminderTimestamp && !note.reminderTriggered && Number(note.reminderTimestamp) <= now) {
        note.reminderTriggered = true;
        note.needsReview = true;
        updated = true;

        if (Notification.isSupported()) {
          const notif = new Notification({
            title: '🔔 IdeaDrop Reminder',
            body: note.title + (note.excerpt && note.excerpt !== note.title ? `\n${note.excerpt}` : ''),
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

function toggleSpotlight() {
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
  // Set Windows Application User Model ID so desktop notifications route cleanly
  app.setAppUserModelId('com.ideadrop.desktop');

  initStorage();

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

  // Start background reminder watcher (checks in-memory every 30s)
  checkDueReminders();
  reminderCheckInterval = setInterval(checkDueReminders, 30000);

  // Auto-updater: check silently on startup in production
  if (app.isPackaged) {
    setTimeout(() => {
      try {
        autoUpdater.checkForUpdatesAndNotify().catch(err => {
          console.log('Background update check:', err ? err.message : '');
        });
      } catch (_) {}
    }, 4000);
  }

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

// IPC Handlers for Data Persistence
ipcMain.handle('notes:get', async () => {
  return loadNotes();
});

ipcMain.handle('notes:saveAll', async (event, notes) => {
  saveNotes(notes);
  // If mainWindow is active and caller was spotlight, notify mainWindow
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('notes:updated', notes);
  }
  return true;
});

ipcMain.handle('notes:add', async (event, newNote) => {
  const current = loadNotes();
  current.unshift(newNote);
  saveNotes(current);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('notes:updated', current);
  }
  return current;
});

// IPC Handlers for Window Controls (Minimize, Maximize, Close)
ipcMain.on('window:minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window:maximize', () => {
  if (mainWindow) {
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
    const notif = new Notification({
      title: '🔔 IdeaDrop Desktop Notification Test',
      body: 'Desktop notifications are active! Click here to test opening a note.',
      icon: path.join(__dirname, 'assets', 'icon.png'),
      silent: false
    });
    notif.on('click', () => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        createMainWindow();
        mainWindow.once('ready-to-show', () => {
          mainWindow.show();
          mainWindow.focus();
          const current = loadNotes();
          mainWindow.webContents.send('note:openDetail', current[0]?.id || 1);
        });
      } else {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
        const current = loadNotes();
        mainWindow.webContents.send('note:openDetail', current[0]?.id || 1);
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
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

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
      path: '/repos/itskhalidreda/IdeaDrop-releases/releases/latest',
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

            resolve({
              success: true,
              currentVersion,
              latestVersion: cleanTag,
              hasUpdate,
              releaseName: release.name || (`v${cleanTag}`),
              publishedAt: release.published_at,
              htmlUrl: release.html_url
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

// IPC Handler: Trigger Manual Update Check
ipcMain.handle('updater:check', async () => {
  const versionInfo = await fetchLatestGitHubRelease();

  // If running in packaged app and a new update is found on GitHub, trigger electron-updater to download assets
  if (app.isPackaged && versionInfo.hasUpdate) {
    try {
      autoUpdater.checkForUpdates().catch(e => console.log('electron-updater background:', e.message));
    } catch (_) {}
  }

  return versionInfo;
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


