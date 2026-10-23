// IdeaDrop - Text & Formatting Helpers
    // DYNAMIC LIVE RELATIVE TIME FORMATTING
    // ========================================================
    function normalizeNoteTimestamps() {
      const now = Date.now();
      if (Array.isArray(notes)) {
        notes.forEach((n, idx) => {
          if (!n.createdAt) {
            if (typeof n.id === 'number' && n.id > 1600000000000) {
              n.createdAt = n.id;
            } else {
              n.createdAt = now - (idx * 3600000 * 4);
            }
          }
          // Sanitize orphan reminder triggers (e.g. cleared reminder or corrupt cloud row)
          if (!n.reminder && !n.reminderTimestamp && !n.needsReview && n.reminderTriggered) {
            n.reminderTriggered = false;
          }
        });
      }
    }

    function formatRelativeTime(timestamp) {
      if (!timestamp) return 'Just now';
      const now = Date.now();
      const diffSec = Math.floor((now - timestamp) / 1000);

      if (diffSec < 45) {
        return 'Just now';
      }
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) {
        return diffMin === 1 ? '1 minute ago' : `${diffMin} minutes ago`;
      }
      const diffHours = Math.floor(diffMin / 60);
      const noteDate = new Date(timestamp);
      const isToday = noteDate.toDateString() === new Date().toDateString();

      if (diffHours < 24 && isToday) {
        if (diffHours === 1) return '1 hour ago';
        if (diffHours < 4) return `${diffHours} hours ago`;
        return `Today, ${noteDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
      }

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (noteDate.toDateString() === yesterday.toDateString()) {
        return `Yesterday, ${noteDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
      }

      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) {
        return `${noteDate.toLocaleDateString([], { weekday: 'short' })}, ${noteDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
      }

      // Older dates
      return `${noteDate.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${noteDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    }

    function getNoteTimeDisplay(note) {
      if (!note) return 'Just now';
      if (note.createdAt) {
        return formatRelativeTime(note.createdAt);
      }
      return note.time || 'Just now';
    }

    function updateAllNoteTimes() {
      const labels = document.querySelectorAll('.note-time-label');
      labels.forEach(el => {
        const noteId = Number(el.getAttribute('data-note-id'));
        const note = notes.find(n => n.id === noteId);
        if (note) {
          const formatted = getNoteTimeDisplay(note);
          if (el.innerText !== formatted) {
            el.innerText = formatted;
          }
        }
      });

      if (currentDetailNoteId) {
        const modalTimeEl = document.getElementById('noteDetailTime');
        const activeNote = notes.find(n => n.id === currentDetailNoteId);
        if (modalTimeEl && activeNote) {
          modalTimeEl.innerText = getNoteTimeDisplay(activeNote);
        }
      }
    }

    // ========================================================
    // REMINDER & REVIEW QUEUE HELPERS
    // ========================================================
    function isNoteReminderActive(note) {
      if (!note) return false;
      if (note.reminderTriggered && (note.reminderTimestamp || note.reminder || note.needsReview)) return true;
      if (note.reminderTimestamp) return true;
      if (note.reminder) return true;
      return false;
    }

    function isNoteReminderDue(note) {
      if (!note || note.archived) return false;
      const now = Date.now();
      // 1. Manual reminder time reached or passed
      if (note.reminderTimestamp && Number(note.reminderTimestamp) <= now) return true;
      // 2. Manual reminder triggered and awaiting review
      if (note.reminderTriggered && (note.reminderTimestamp || note.reminder || note.needsReview)) return true;
      // 3. Auto-review reminder time reached or passed
      if (note.autoReminderTimestamp && Number(note.autoReminderTimestamp) <= now && !note.autoReminderTriggered) return true;
      return false;
    }

    function formatReminderDateTime(timestamp) {
      if (!timestamp) return '';
      const date = new Date(Number(timestamp));
      const now = new Date();
      const isToday = date.toDateString() === now.toDateString();
      
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const isTomorrow = date.toDateString() === tomorrow.toDateString();

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const isYesterday = date.toDateString() === yesterday.toDateString();

      const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

      if (isToday) return `Today, ${timeStr}`;
      if (isTomorrow) return `Tomorrow, ${timeStr}`;
      if (isYesterday) return `Yesterday, ${timeStr}`;

      return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
    }

    function getNoteReminderStatus(note) {
      if (!note || note.archived) return null;
      const now = Date.now();

      // 1. Manual user reminder
      if (note.reminderTimestamp) {
        const ts = Number(note.reminderTimestamp);
        const timeFormatted = formatReminderDateTime(ts);
        if (ts <= now) {
          return {
            isDue: true,
            type: 'due',
            badgeText: 'Due Now',
            timeText: timeFormatted,
            label: `Due (${timeFormatted})`
          };
        } else {
          return {
            isDue: false,
            type: 'scheduled',
            badgeText: timeFormatted,
            timeText: timeFormatted,
            label: `Scheduled: ${timeFormatted}`
          };
        }
      }

      // 2. Previously triggered manual reminder awaiting review
      if (note.reminderTriggered && note.needsReview) {
        return {
          isDue: true,
          type: 'due',
          badgeText: 'Due Now',
          timeText: 'Reminder due',
          label: 'Due Now'
        };
      }

      // 3. Auto-review reminder (e.g. 3-day unreviewed check)
      if (note.autoReminderTimestamp) {
        const ts = Number(note.autoReminderTimestamp);
        const timeFormatted = formatReminderDateTime(ts);
        if (ts <= now) {
          return {
            isDue: true,
            type: 'due',
            badgeText: 'Review Due',
            timeText: timeFormatted,
            label: `Review Due (${timeFormatted})`
          };
        } else {
          const daysLeft = Math.max(1, Math.ceil((ts - now) / (24 * 60 * 60 * 1000)));
          return {
            isDue: false,
            type: 'auto_scheduled',
            badgeText: `Review in ${daysLeft}d`,
            timeText: `In ${daysLeft} day${daysLeft > 1 ? 's' : ''}`,
            label: `Auto-review in ${daysLeft} day${daysLeft > 1 ? 's' : ''}`
          };
        }
      }

      // 4. Note marked for review
      if (note.needsReview) {
        return {
          isDue: false,
          type: 'review',
          badgeText: 'Review',
          timeText: 'Needs attention',
          label: 'Needs Review'
        };
      }

      return null;
    }

    function isNoteInReviewTab(note) {
      if (!note || note.archived) return false;
      // 1. Has an active manual reminder
      if (isNoteReminderActive(note)) return true;
      // 2. Has an active manual reminder timestamp in the future that hasn't triggered
      if (note.reminderTimestamp && Number(note.reminderTimestamp) > Date.now() && !note.reminderTriggered) return true;
      // 3. Has an auto-review reminder scheduled (e.g. initial 3-day reminder) that hasn't triggered
      if (note.autoReminderTimestamp && !note.autoReminderTriggered) return true;
      // 4. Note needs review (captured unreviewed note, triggered reminder awaiting review, or marked for review)
      if (note.needsReview) return true;
      return false;
    }

    // ========================================================
    // MULTI-TAG HELPERS (Full backward compatibility for note.tag & note.tags)
    // ========================================================
    function getNoteTags(note) {
      if (!note) return [];
      if (Array.isArray(note.tags) && note.tags.length > 0) {
        return note.tags
          .filter(t => typeof t === 'string' && t.trim())
          .map(t => t.trim().replace(/^#+/, ''));
      }
      if (note.tag && typeof note.tag === 'string' && note.tag.trim()) {
        return [note.tag.trim().replace(/^#+/, '')];
      }
      return [];
    }

    function setNoteTags(note, tagsArray) {
      if (!note) return;
      const clean = Array.from(new Set(
        (Array.isArray(tagsArray) ? tagsArray : [tagsArray])
          .map(t => typeof t === 'string' ? t.trim().replace(/^#+/, '') : '')
          .filter(Boolean)
      ));
      note.tags = clean;
      note.tag = clean.length > 0 ? clean[0] : '';
    }

    // ========================================================
    // SMART TITLE & CONTENT SEPARATION (Apple Notes Style)
    // ========================================================
    function splitNoteTitleAndContent(rawText) {
      const clean = (rawText || '').trim();
      if (!clean) return { title: 'Untitled Note', excerpt: '' };

      // 1. Manual separator support: " // " or "::"
      if (clean.includes(' // ')) {
        const parts = clean.split(' // ');
        const title = (parts[0] || '').trim();
        const rest = parts.slice(1).join(' // ').trim();
        return { title: title || 'Note', excerpt: rest };
      }
      if (clean.includes('::')) {
        const parts = clean.split('::');
        const title = (parts[0] || '').trim();
        const rest = parts.slice(1).join('::').trim();
        return { title: title || 'Note', excerpt: rest };
      }

      // 2. Multiline support (Shift+Enter or pasted multi-line thoughts)
      // First line is Title, subsequent lines are Content
      if (clean.includes('\n')) {
        const lines = clean.split('\n');
        const title = (lines[0] || '').trim();
        const rest = lines.slice(1).join('\n').trim();
        return { title: title || 'Note', excerpt: rest };
      }

      // 3. Single-line note: Title is the whole line, Content is empty (not duplicated)
      return { title: clean, excerpt: '' };
    }

    function persistNotes() {
      if (isElectron) {
        if (!navigator.onLine) {
          updateSyncStatusUI('offline', 'Network offline - changes saved locally');
        }
        window.electronAPI.saveAllNotes(notes);
      } else {
        localStorage.setItem('ideadrop_notes', JSON.stringify(notes));
      }
    }

    // ========================================================