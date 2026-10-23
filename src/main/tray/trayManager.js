/**
 * IdeaDrop - System Tray Manager
 * Sets up Windows taskbar notification area icon & quick menu.
 */

const { Tray, Menu, app } = require('electron');
const path = require('path');

let tray = null;

function createTray(options = {}) {
  if (tray) return tray;

  const {
    onShowMainWindow = () => {},
    onToggleSpotlight = () => {},
    getGlobalShortcut = () => 'CommandOrControl+Shift+Space'
  } = options;

  const rootDir = path.join(__dirname, '..', '..', '..');
  const iconPath = process.platform === 'win32'
    ? path.join(rootDir, 'assets', 'icon.ico')
    : path.join(rootDir, 'assets', 'icon.png');

  try {
    tray = new Tray(iconPath);
  } catch (err) {
    try {
      tray = new Tray(path.join(rootDir, 'assets', 'icon.png'));
    } catch (e2) {
      console.error('Failed to create tray icon:', e2);
      return null;
    }
  }

  updateTrayMenu({ onShowMainWindow, onToggleSpotlight, getGlobalShortcut });
  tray.setToolTip('IdeaDrop - Thought Capture & Review');

  tray.on('click', () => {
    onShowMainWindow();
  });

  tray.on('double-click', () => {
    onShowMainWindow();
  });

  return tray;
}

function updateTrayMenu(options = {}) {
  if (!tray || tray.isDestroyed()) return;

  const {
    onShowMainWindow = () => {},
    onToggleSpotlight = () => {},
    getGlobalShortcut = () => 'CommandOrControl+Shift+Space'
  } = options;

  const shortcut = getGlobalShortcut();
  const shortcutText = shortcut
    ? shortcut.replace(/CommandOrControl/g, 'Ctrl').replace(/\+/g, ' + ')
    : 'Ctrl + Shift + Space';

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open IdeaDrop',
      click: () => onShowMainWindow()
    },
    {
      label: `Quick Capture (${shortcutText})`,
      click: () => onToggleSpotlight()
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

function destroyTray() {
  if (tray && !tray.isDestroyed()) {
    tray.destroy();
    tray = null;
  }
}

module.exports = {
  createTray,
  updateTrayMenu,
  destroyTray
};
