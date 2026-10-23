/**
 * IdeaDrop - Master IPC Registration Router
 * Centralizes and attaches all IPC listener domains to the Electron main process.
 */

const { registerWindowIpc } = require('./windowIpc');
const { registerNotesIpc } = require('./notesIpc');
const { registerSettingsIpc } = require('./settingsIpc');
const { registerUpdaterIpc } = require('./updaterIpc');
const { registerAuthIpc } = require('./authIpc');
const { registerTemplateIpc } = require('./templateIpc');

function registerAllIpc(options = {}) {
  registerWindowIpc();
  registerNotesIpc(options);
  registerSettingsIpc();
  registerUpdaterIpc();
  registerAuthIpc(options);
  registerTemplateIpc();
}

module.exports = {
  registerAllIpc
};
