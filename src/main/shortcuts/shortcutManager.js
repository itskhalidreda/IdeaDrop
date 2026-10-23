/**
 * IdeaDrop - Global Shortcuts Manager
 * Registers and monitors system-wide accelerator combinations.
 */

const { globalShortcut } = require('electron');

let currentGlobalShortcut = 'CommandOrControl+Shift+Space';

function getCurrentShortcut() {
  return currentGlobalShortcut;
}

function registerGlobalShortcut(shortcutKey, onTrigger = () => {}, onUpdateMenu = () => {}) {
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
      onTrigger();
    });

    if (success) {
      currentGlobalShortcut = target;
      console.log(`Global shortcut registered successfully: ${target}`);
      onUpdateMenu();
      return { success: true, shortcut: target };
    } else {
      console.warn(`Failed to register shortcut: ${target}`);
      if (currentGlobalShortcut && currentGlobalShortcut !== target) {
        try { globalShortcut.register(currentGlobalShortcut, () => onTrigger()); } catch (_) {}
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
      try { globalShortcut.register(currentGlobalShortcut, () => onTrigger()); } catch (_) {}
    }
    return { success: false, error: err.message, shortcut: currentGlobalShortcut };
  }
}

function unregisterAll() {
  try {
    globalShortcut.unregisterAll();
  } catch (_) {}
}

module.exports = {
  getCurrentShortcut,
  registerGlobalShortcut,
  unregisterAll
};
