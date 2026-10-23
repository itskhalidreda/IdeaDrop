/**
 * Local Confirmation HTTP Server
 * Listens on http://localhost:3000 to handle Supabase email confirmation redirects.
 * Displays a friendly, branded "Email Confirmed" landing page and notifies the desktop app.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { getMainWindow } = require('../windows/mainWindow');

let confirmServer = null;
const CONFIRMATION_HTML_PATH = path.join(__dirname, 'confirmation.html');

function getConfirmationHtml() {
  try {
    if (fs.existsSync(CONFIRMATION_HTML_PATH)) {
      return fs.readFileSync(CONFIRMATION_HTML_PATH, 'utf8');
    }
  } catch (err) {
    console.warn('[Confirmation Server] Could not read confirmation.html:', err.message);
  }
  return '<!DOCTYPE html><html><body><h1>Email Confirmed Successfully!</h1></body></html>';
}

function startConfirmationServer() {
  if (confirmServer) return;

  const server = http.createServer((req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(getConfirmationHtml());

    // Notify desktop app via IPC that confirmation occurred
    try {
      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('auth:emailConfirmedNotification');
      }
    } catch (_) {}
  });

  server.listen(3000, '127.0.0.1', () => {
    confirmServer = server;
  });

  server.on('error', (err) => {
    // Port 3000 occupied or unavailable, log and fail gracefully
    console.warn('[Confirmation Server] Port 3000 notice:', err.message);
  });
}

function stopConfirmationServer() {
  if (confirmServer) {
    try {
      confirmServer.close();
    } catch (_) {}
    confirmServer = null;
  }
}

module.exports = {
  startConfirmationServer,
  stopConfirmationServer,
  getConfirmationHtml,
  CONFIRMATION_HTML_PATH
};
