// IdeaDrop - Window Controls & Titlebar
// WINDOW CONTROLS
// ========================================================
function handleWindowMinimize() {
  if (isElectron) window.electronAPI.minimizeWindow();
}
function handleWindowMaximize() {
  if (isElectron) window.electronAPI.maximizeWindow();
}
function handleWindowClose() {
  if (typeof window.cancelPasswordRecoveryFlow === 'function') {
    window.cancelPasswordRecoveryFlow();
  }
  if (typeof closeSettingsModal === 'function') {
    closeSettingsModal();
  }
  if (typeof closeAuthModal === 'function') {
    closeAuthModal();
  }
  if (isElectron) window.electronAPI.closeWindow();
}

function applyMaximizedState(isMax) {
  const btnMax = document.getElementById('btnMaximize');
  if (btnMax) {
    btnMax.innerText = isMax ? '❐' : '□';
    btnMax.title = isMax ? 'Restore' : 'Maximize';
  }
}

function applyFullScreenState(isFull) {
  const btnMax = document.getElementById('btnMaximize');
  if (btnMax) {
    btnMax.innerText = isFull ? '❐' : '□';
    btnMax.title = isFull ? 'Exit Fullscreen (F11)' : 'Maximize';
  }
}

if (typeof window !== 'undefined' && typeof window.electronAPI !== 'undefined') {
  if (window.electronAPI.onMaximizedChanged) {
    window.electronAPI.onMaximizedChanged((isMax) => {
      applyMaximizedState(isMax);
    });
  }
  if (window.electronAPI.onFullScreenChanged) {
    window.electronAPI.onFullScreenChanged((isFull) => {
      applyFullScreenState(isFull);
    });
  }
}

// Helper: Filter notes according to currentTab, currentFilterTag, and searchQuery
function getFilteredNotes() {
  return notes.filter(n => {
    if (currentTab === 'archive') {
      if (!n.archived) return false;
    } else if (currentTab === 'review') {
      // In Reminders / Review tab: show notes needing review or with active/pending reminders
      if (!isNoteInReviewTab(n)) return false;
    } else {
      // Home stream: show all active notes
      if (n.archived) return false;
    }

    if (currentFilterTag && currentFilterTag.toLowerCase() !== 'all') {
      const noteTags = getNoteTags(n);
      if (!noteTags.some(t => t.toLowerCase() === currentFilterTag.toLowerCase())) {
        return false;
      }
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (n.title || '').toLowerCase().includes(q);
      const matchExcerpt = (n.excerpt || '').toLowerCase().includes(q);
      const noteTags = getNoteTags(n).join(' ').toLowerCase();
      const matchTag = noteTags.includes(q);
      if (!matchTitle && !matchExcerpt && !matchTag) return false;
    }

    return true;
  });
}

// ========================================================
