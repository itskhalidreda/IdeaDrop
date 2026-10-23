/**
 * IdeaDrop - Local Storage Module
 * Manages atomic read/write operations for notes.json and settings.json on disk.
 */

const fs = require('fs');
const path = require('path');

let customDataDir = null;

function getDataDir() {
  if (customDataDir) return customDataDir;
  try {
    const { app } = require('electron');
    if (app && app.isPackaged) {
      return path.join(app.getPath('userData'), 'data');
    }
  } catch (_) {}
  // In dev mode, use local project data directory
  return path.join(__dirname, '..', '..', '..', 'data');
}

function setDataDir(dir) {
  customDataDir = dir;
}

const DEFAULT_SETTINGS = {
  shortcut: 'CommandOrControl+Shift+Space',
  defaultViewMode: 'grid',
  mascotEnabled: true,
  zzzEnabled: true,
  autoReviewOnOpen: false,
  autoReviewReminderDays: 3,
  runAtStartup: true
};

let currentUserId = null;
let cachedNotes = null;

function setCurrentUserId(id) {
  currentUserId = id;
  cachedNotes = null;
}

function getCurrentUserId() {
  return currentUserId;
}

function initStorage() {
  const dataDir = getDataDir();
  const dataFilePath = path.join(dataDir, 'notes.json');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataFilePath)) {
    fs.writeFileSync(dataFilePath, '[]', 'utf8');
  }

  // Pre-load currentUserId from local auth_session.json for instant offline access
  try {
    const sessionPath = path.join(dataDir, 'auth_session.json');
    if (fs.existsSync(sessionPath)) {
      const raw = fs.readFileSync(sessionPath, 'utf8');
      const data = JSON.parse(raw);
      for (const val of Object.values(data)) {
        if (typeof val === 'string') {
          try {
            const parsed = JSON.parse(val);
            if (parsed && parsed.user && parsed.user.id) {
              currentUserId = parsed.user.id;
              break;
            }
          } catch (_) {}
        } else if (val && val.user && val.user.id) {
          currentUserId = val.user.id;
          break;
        }
      }
    }
  } catch (_) {}
}

function getNotesFilePath(userId = currentUserId) {
  const dataDir = getDataDir();
  if (userId) {
    return path.join(dataDir, `notes_${userId}.json`);
  }
  return path.join(dataDir, 'notes.json');
}

function getSettingsFilePath() {
  return path.join(getDataDir(), 'settings.json');
}

function loadNotes(userId = currentUserId) {
  if (cachedNotes && userId === currentUserId) return cachedNotes;
  try {
    const dataDir = getDataDir();
    const dataFilePath = path.join(dataDir, 'notes.json');
    const targetPath = getNotesFilePath(userId);

    if (!fs.existsSync(targetPath)) {
      return [];
    }
    const raw = fs.readFileSync(targetPath, 'utf8');
    cachedNotes = JSON.parse(raw);
    return cachedNotes;
  } catch (err) {
    console.error('[LocalStorage] Error loading notes:', err);
    return [];
  }
}

function loadLegacyNotes() {
  try {
    const dataDir = getDataDir();
    const dataFilePath = path.join(dataDir, 'notes.json');
    if (fs.existsSync(dataFilePath)) {
      const raw = fs.readFileSync(dataFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch (err) {
    console.error('[LocalStorage] Error loading legacy notes:', err);
  }
  return [];
}

function clearLegacyNotes() {
  try {
    const dataDir = getDataDir();
    const dataFilePath = path.join(dataDir, 'notes.json');
    fs.writeFileSync(dataFilePath, '[]', 'utf8');
    if (!currentUserId) {
      cachedNotes = [];
    }
    return true;
  } catch (err) {
    console.error('[LocalStorage] Error clearing legacy notes:', err);
    return false;
  }
}

function saveNotes(notes, userId = currentUserId) {
  try {
    if (userId === currentUserId) {
      cachedNotes = notes;
    }
    const targetPath = getNotesFilePath(userId);
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(targetPath, JSON.stringify(notes, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[LocalStorage] Error saving notes:', err);
    return false;
  }
}

function loadSettings() {
  try {
    const settingsFilePath = getSettingsFilePath();
    if (fs.existsSync(settingsFilePath)) {
      const raw = fs.readFileSync(settingsFilePath, 'utf8');
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.error('[LocalStorage] Error loading settings:', err);
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettings(settings) {
  try {
    const settingsFilePath = getSettingsFilePath();
    const dir = path.dirname(settingsFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[LocalStorage] Error saving settings:', err);
    return false;
  }
}

function invalidateNotesCache() {
  cachedNotes = null;
}

module.exports = {
  getDataDir,
  setDataDir,
  DEFAULT_SETTINGS,
  setCurrentUserId,
  getCurrentUserId,
  initStorage,
  getNotesFilePath,
  getSettingsFilePath,
  loadNotes,
  saveNotes,
  loadLegacyNotes,
  clearLegacyNotes,
  loadSettings,
  saveSettings,
  invalidateNotesCache
};
