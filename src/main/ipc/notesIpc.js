const { suppressRemindersForNotes } = require('../reminders/reminderScheduler');
/**
 * IdeaDrop - Notes Data IPC Handlers
 */

const { ipcMain } = require('electron');
const { loadNotes, saveNotes, loadSettings } = require('../../services/storage/localStorage');
const { recordPendingDeletion } = require('../../services/storage/pendingDeletions');
const { getMainWindow } = require('../windows/mainWindow');
const { scheduleAutoSync } = require('../sync/syncCoordinator');

function registerNotesIpc() {
  ipcMain.handle('notes:get', async () => {
    return loadNotes();
  });

  ipcMain.handle('notes:saveAll', async (event, notes) => {
    if (Array.isArray(notes)) {
      notes.forEach(n => {
        if (!n.updatedAt) n.updatedAt = Date.now();
      });
    }
    saveNotes(notes);
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed() && event && event.sender !== mainWindow.webContents) {
      mainWindow.webContents.send('notes:updated', notes);
    }
    scheduleAutoSync();
    return true;
  });

  ipcMain.handle('notes:add', async (event, newNote) => {
    const current = loadNotes();
    const settings = loadSettings();
    const autoDays = (settings && settings.autoReviewReminderDays) ? Number(settings.autoReviewReminderDays) : 3;

    if (newNote) {
      newNote.updatedAt = Date.now();
      if (newNote.needsReview && !newNote.reminderTimestamp) {
        newNote.autoReminderDays = autoDays;
        newNote.autoReminderTimestamp = Date.now() + (autoDays * 24 * 60 * 60 * 1000);
        newNote.autoReminderTriggered = false;
      }
    }

    if (newNote && !newNote.pinned) {
      current.filter(n => !n.pinned).forEach(n => {
        if (n.streamOrder != null) n.streamOrder += 1;
      });
      newNote.streamOrder = 1;
    }

    current.unshift(newNote);
    saveNotes(current);

    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notes:updated', current);
    }
    scheduleAutoSync();
    return current;
  });

  ipcMain.handle('notes:delete', async (_event, noteId) => {
    const current = loadNotes();
    const filtered = current.filter(n => Number(n.id) !== Number(noteId));
    saveNotes(filtered);

    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notes:updated', filtered);
    }
    recordPendingDeletion(noteId);
    scheduleAutoSync();
    return true;
  });

  ipcMain.handle('notes:import', async (event, importedNotes) => {
    if (!Array.isArray(importedNotes) || importedNotes.length === 0) {
      return { success: false, error: 'No notes to import' };
    }
    const current = loadNotes();
    const existingIdMap = new Map(current.map(n => [Number(n.id), n]));
    const now = Date.now();
    let addedCount = 0;
    let updatedCount = 0;

    const sanitized = importedNotes.map((imp, idx) => {
      const noteId = Number(imp.id) || (now + idx * 10);
      const isArchived = !!imp.archived;
      const isPinned = !!imp.pinned;
      const excerpt = (imp.excerpt || imp.body || imp.content || '').trim();
      const title = (imp.title || '').trim() || (excerpt ? excerpt.slice(0, 40) : 'Untitled Note');
      const color = imp.color || '#FFFFFF';

      let tags = [];
      if (Array.isArray(imp.tags)) {
        tags = imp.tags.map(t => String(t).trim()).filter(Boolean);
      } else if (typeof imp.tag === 'string' && imp.tag.trim()) {
        tags = [imp.tag.trim()];
      }

      const createdAt = Number(imp.createdAt) || noteId;
      const updatedAt = Number(imp.updatedAt) || now;

      let reminderTimestamp = imp.reminderTimestamp ? Number(imp.reminderTimestamp) : null;
      let reminder = imp.reminder || null;
      let reminderRepeat = imp.reminderRepeat || null;
      let reminderRepeatDays = Array.isArray(imp.reminderRepeatDays) ? imp.reminderRepeatDays : null;
      let needsReview = !!imp.needsReview;
      let reminderTriggered = !!imp.reminderTriggered;

      // Handle reminder status for imported notes
      if (reminderTimestamp) {
        if (reminderTimestamp <= now) {
          // Overdue / past reminder: marked as triggered and queued for in-app review,
          // but desktop notification is suppressed!
          reminderTriggered = true;
          needsReview = true;
        } else {
          // Future scheduled reminder: stays armed to trigger live when its time arrives!
          reminderTriggered = false;
        }
      }

      let autoReminderTimestamp = imp.autoReminderTimestamp ? Number(imp.autoReminderTimestamp) : null;
      let autoReminderTriggered = !!imp.autoReminderTriggered;
      if (autoReminderTimestamp && autoReminderTimestamp <= now) {
        autoReminderTriggered = true;
      }

      return {
        id: noteId,
        title,
        excerpt,
        color,
        tags,
        tag: tags[0] || '',
        pinned: isPinned,
        archived: isArchived,
        archivedAt: isArchived ? (imp.archivedAt ? Number(imp.archivedAt) : now) : null,
        reminder,
        reminderTimestamp,
        reminderRepeat,
        reminderRepeatDays,
        reminderTriggered,
        needsReview,
        autoReminderTimestamp,
        autoReminderTriggered,
        createdAt,
        updatedAt
      };
    });

    // Suppress desktop notifications for all imported notes with past reminders
    suppressRemindersForNotes(sanitized);

    // Merge notes into library without duplicates
    sanitized.forEach(note => {
      if (existingIdMap.has(note.id)) {
        const idx = current.findIndex(n => Number(n.id) === note.id);
        if (idx !== -1) {
          current[idx] = note;
          updatedCount++;
        }
      } else {
        current.unshift(note);
        existingIdMap.set(note.id, note);
        addedCount++;
      }
    });

    saveNotes(current);
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notes:updated', current);
    }
    scheduleAutoSync();
    return { success: true, count: addedCount + updatedCount, addedCount, updatedCount, notes: current };
  });
}

module.exports = {
  registerNotesIpc
};
