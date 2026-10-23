/**
 * IdeaDrop - Background Reminder Scheduler & Desktop Notifications
 */

const { Notification } = require('electron');
const path = require('path');
const { loadNotes, saveNotes, loadSettings } = require('../../services/storage/localStorage');
const { scheduleAutoSync } = require('../sync/syncCoordinator');

let reminderCheckInterval = null;
const notifiedNotesInSession = new Set();
const appStartTime = Date.now();

function suppressReminderKey(key) {
  if (key) notifiedNotesInSession.add(key);
}

function suppressRemindersForNotes(notesArray) {
  if (!Array.isArray(notesArray)) return;
  const now = Date.now();
  notesArray.forEach(n => {
    if (n.reminderTimestamp && Number(n.reminderTimestamp) <= now) {
      notifiedNotesInSession.add(`manual:${n.id}:${n.reminderTimestamp}`);
    }
    if (n.autoReminderTimestamp && Number(n.autoReminderTimestamp) <= now) {
      notifiedNotesInSession.add(`auto:${n.id}:${n.autoReminderTimestamp}`);
    }
  });
}

function checkDueReminders(options = {}) {
  const { 
    onOpenNoteDetail = () => {}, 
    onNotesUpdated = () => {},
    onReminderTriggered = () => {}
  } = options;

  try {
    const notes = loadNotes();
    let updated = false;
    const now = Date.now();

    const settings = loadSettings();
    const autoDays = (settings && settings.autoReviewReminderDays) ? Number(settings.autoReviewReminderDays) : 3;
    const rootDir = path.join(__dirname, '..', '..', '..');
    const iconPath = path.join(rootDir, 'assets', 'icon.png');

    notes.forEach(note => {
      // 0. Archived notes NEVER trigger desktop reminder notifications
      if (note.archived) return;

      // 1. Manual User Reminder Trigger
      if (note.reminderTimestamp && !note.reminderTriggered && Number(note.reminderTimestamp) <= now) {
        const reminderKey = `manual:${note.id}:${note.reminderTimestamp}`;
        const ts = Number(note.reminderTimestamp);

        note.reminderTriggered = true;
        note.needsReview = true;
        note.updatedAt = now;
        updated = true;

        // ONLY fire desktop notification if:
        // - Reminder became due live in this session (within last 2 minutes or since app start)
        // - And has not already been notified or suppressed
        const isLiveReminder = ts >= (appStartTime - 60000);

        if (isLiveReminder && !notifiedNotesInSession.has(reminderKey)) {
          notifiedNotesInSession.add(reminderKey);
          const noteTitle = (note.title && note.title.trim()) || 'IdeaDrop Note';
          const snippet = (note.excerpt && note.excerpt.trim() && note.excerpt !== note.title) ? note.excerpt.trim() : '';
          const notifBody = snippet 
            ? `${snippet}\nDon't forget to check this note!` 
            : "Don't forget to check this note!";

          if (Notification.isSupported()) {
            const notif = new Notification({
              title: noteTitle,
              body: notifBody,
              icon: iconPath,
              silent: false
            });
            notif.on('click', () => {
              onOpenNoteDetail(note.id);
            });
            notif.show();
          }
          try {
            onReminderTriggered({ noteId: note.id, noteTitle, notifBody });
          } catch (_) {}
        } else {
          notifiedNotesInSession.add(reminderKey);
        }
      }
      // 2. Auto-Reminder for Unreviewed Notes
      else if (note.needsReview && !note.autoReminderTriggered && !note.reminderTimestamp) {
        if (!note.autoReminderTimestamp) {
          const baseTime = (note.id && note.id > 1000000000000) ? note.id : (note.createdAt || now);
          note.autoReminderDays = autoDays;
          note.autoReminderTimestamp = baseTime + (autoDays * 24 * 60 * 60 * 1000);
          note.updatedAt = now;
          updated = true;
        }

        if (Number(note.autoReminderTimestamp) <= now) {
          const reminderKey = `auto:${note.id}:${note.autoReminderTimestamp}`;
          const ts = Number(note.autoReminderTimestamp);

          note.autoReminderTriggered = true;
          note.updatedAt = now;
          updated = true;

          // Only fire desktop notification if due time was reached recently in this live session
          const isRecentlyDue = ts >= (appStartTime - 60000) && (now - ts) <= (60 * 60 * 1000);

          if (isRecentlyDue && !notifiedNotesInSession.has(reminderKey)) {
            notifiedNotesInSession.add(reminderKey);
            const noteTitle = (note.title && note.title.trim()) || 'IdeaDrop Note';
            const snippet = (note.excerpt && note.excerpt.trim() && note.excerpt !== note.title) ? note.excerpt.trim() : '';
            const notifBody = snippet 
              ? `${snippet}\nYou haven't reviewed this note yet!` 
              : "You haven't reviewed this note yet. Don't forget to check it out!";

            if (Notification.isSupported()) {
              const notif = new Notification({
                title: noteTitle,
                body: notifBody,
                icon: iconPath,
                silent: false
              });
              notif.on('click', () => {
                onOpenNoteDetail(note.id);
              });
              notif.show();
            }
            try {
              onReminderTriggered({ noteId: note.id, noteTitle, notifBody });
            } catch (_) {}
          } else {
            notifiedNotesInSession.add(reminderKey);
          }
        }
      }
    });

    if (updated) {
      saveNotes(notes);
      onNotesUpdated(notes);
      scheduleAutoSync(400);
    }
  } catch (err) {
    console.error('[Reminders] Error checking due reminders:', err);
  }
}

function startReminderWatcher(options = {}, intervalMs = 5000) {
  stopReminderWatcher();
  checkDueReminders(options);
  reminderCheckInterval = setInterval(() => checkDueReminders(options), intervalMs);
}

function stopReminderWatcher() {
  if (reminderCheckInterval) {
    clearInterval(reminderCheckInterval);
    reminderCheckInterval = null;
  }
}

module.exports = {
  checkDueReminders,
  startReminderWatcher,
  stopReminderWatcher,
  suppressReminderKey,
  suppressRemindersForNotes
};
