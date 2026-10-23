const fs = require('fs');
const path = require('path');

let pendingDeletionsFilePath = null;

function initPendingDeletionsPath(customDir = null) {
  if (customDir) {
    pendingDeletionsFilePath = path.join(customDir, 'pending_deletions.json');
    return pendingDeletionsFilePath;
  }
  let dir = path.join(__dirname, '..', '..', '..', 'data');
  try {
    const { app } = require('electron');
    if (app && app.isPackaged) {
      dir = path.join(app.getPath('userData'), 'data');
    }
  } catch (_) {}
  pendingDeletionsFilePath = path.join(dir, 'pending_deletions.json');
  return pendingDeletionsFilePath;
}

function getPendingDeletionsFilePath() {
  if (pendingDeletionsFilePath) return pendingDeletionsFilePath;
  return initPendingDeletionsPath();
}

function loadPendingDeletions() {
  try {
    const p = getPendingDeletionsFilePath();
    if (!fs.existsSync(p)) return [];
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    return Array.isArray(data) ? data.map(Number) : [];
  } catch (_) {
    return [];
  }
}

function savePendingDeletions(list) {
  try {
    const p = getPendingDeletionsFilePath();
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(p, JSON.stringify(list || [], null, 2), 'utf8');
  } catch (err) {
    console.warn('[Storage] Failed to write pending deletions:', err);
  }
}

function recordPendingDeletion(noteId) {
  const list = loadPendingDeletions();
  const idNum = Number(noteId);
  if (!list.includes(idNum)) {
    list.push(idNum);
    savePendingDeletions(list);
  }
}

function removePendingDeletions(ids) {
  const list = loadPendingDeletions();
  const idSet = new Set((ids || []).map(Number));
  const remaining = list.filter(id => !idSet.has(id));
  savePendingDeletions(remaining);
}

module.exports = {
  initPendingDeletionsPath,
  getPendingDeletionsFilePath,
  loadPendingDeletions,
  savePendingDeletions,
  recordPendingDeletion,
  removePendingDeletions
};
