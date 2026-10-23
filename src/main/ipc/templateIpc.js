/**
 * IdeaDrop - Modal & Component Template IPC Service
 * Reads and serves modular HTML templates to the renderer process.
 */

const { ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

function registerTemplateIpc() {
  ipcMain.handle('templates:loadModals', async () => {
    try {
      const modalsDir = path.join(__dirname, '..', '..', 'renderer', 'components', 'modals');
      if (!fs.existsSync(modalsDir)) {
        console.warn('[TemplateIPC] Modals directory not found:', modalsDir);
        return {};
      }
      const files = await fs.promises.readdir(modalsDir);
      const templates = {};
      for (const file of files) {
        if (file.endsWith('.html')) {
          const key = path.basename(file, '.html');
          templates[key] = await fs.promises.readFile(path.join(modalsDir, file), 'utf-8');
        }
      }
      return templates;
    } catch (err) {
      console.error('[TemplateIPC] Error reading modal templates:', err);
      return {};
    }
  });
}

module.exports = {
  registerTemplateIpc
};
