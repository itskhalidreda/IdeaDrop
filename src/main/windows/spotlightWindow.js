/**
 * IdeaDrop - Floating Global Quick Capture (Spotlight) Window
 */

const { BrowserWindow, screen } = require('electron');
const path = require('path');

let spotlightWindow = null;
let spotlightShowingTime = 0;
let isSpotlightFadingOut = false;

function createSpotlightWindow() {
  if (spotlightWindow && !spotlightWindow.isDestroyed()) return spotlightWindow;

  const winWidth = 780;
  const winHeight = 360;
  const rootDir = path.join(__dirname, '..', '..', '..');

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
      preload: path.join(rootDir, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
      spellcheck: false
    }
  });

  centerSpotlightWindow();
  spotlightWindow.loadFile(path.join(rootDir, 'src', 'spotlight.html'));

  spotlightWindow.on('blur', () => {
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

  return spotlightWindow;
}

function centerSpotlightWindow() {
  if (!spotlightWindow || spotlightWindow.isDestroyed()) return;

  const winWidth = 780;
  const winHeight = 360;

  const cursorPoint = screen.getCursorScreenPoint();
  const activeDisplay = screen.getDisplayNearestPoint(cursorPoint) || screen.getPrimaryDisplay();
  const { x: displayX, y: displayY, width: displayWidth, height: displayHeight } = activeDisplay.workArea;

  const posX = Math.round(displayX + (displayWidth - winWidth) / 2);
  const posY = Math.round(displayY + (displayHeight - winHeight) / 2);

  spotlightWindow.setBounds({
    x: posX,
    y: posY,
    width: winWidth,
    height: winHeight
  });
}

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

function showSpotlight() {
  if (!spotlightWindow || spotlightWindow.isDestroyed()) {
    createSpotlightWindow();
  }

  isSpotlightFadingOut = false;
  centerSpotlightWindow();
  spotlightShowingTime = Date.now();
  spotlightWindow.show();
  spotlightWindow.focus();
  spotlightWindow.webContents.send('spotlight:focused');
}

function toggleSpotlight() {
  if (spotlightWindow && !spotlightWindow.isDestroyed()) {
    if (spotlightWindow.isVisible() && !isSpotlightFadingOut) {
      closeSpotlight();
    } else {
      showSpotlight();
    }
  } else {
    createSpotlightWindow();
    spotlightWindow.once('ready-to-show', () => {
      showSpotlight();
    });
  }
}

function getSpotlightWindow() {
  return spotlightWindow;
}

module.exports = {
  createSpotlightWindow,
  centerSpotlightWindow,
  closeSpotlight,
  showSpotlight,
  toggleSpotlight,
  getSpotlightWindow
};
