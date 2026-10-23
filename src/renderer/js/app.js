// IdeaDrop - Main Frontend Entry Point
    // MODAL BACKDROPS & KEYBOARD ACCESSIBILITY
    // ========================================================
    window.addEventListener('click', (e) => {
      const noteModal = document.getElementById('noteDetailModal');
      const reminderModal = document.getElementById('reminderModal');
      const settingsModal = document.getElementById('settingsModal');
      const newTagModal = document.getElementById('newTagModal');
      const updateModal = document.getElementById('updateAvailableModal');
      const whatsNewModal = document.getElementById('whatsNewModal');

      if (e.target === noteModal) closeNoteDetailModal();
      if (e.target === reminderModal) closeReminderModal();
      if (e.target === settingsModal) closeSettingsModal();
      if (e.target === newTagModal) closeNewTagModal();
      if (e.target === updateModal) closeUpdateAvailableModal();
      if (e.target === whatsNewModal) closeWhatsNewModal();
      const customConfirmModal = document.getElementById('customConfirmModal');
      if (e.target === customConfirmModal) closeCustomConfirm();

      if (isTagsMoreOpen && !e.target.closest('#tagsMorePopover') && !e.target.closest('#btnTagsMoreTrigger')) {
        closeTagsMorePopover();
      }

      if (isQuickTagPopupOpen && !e.target.closest('#bottomInputCard')) {
        closeQuickTagPopup();
      }

      const sidebarAccountPop = document.getElementById('sidebarAccountPop');
      if (sidebarAccountPop && !sidebarAccountPop.classList.contains('hidden')) {
        if (!e.target.closest('#sidebarAccountPop') && !e.target.closest('#sidebarUserCard')) {
          closeAccountPopover();
        }
      }
    });

    window.addEventListener('keydown', (e) => {
      // If user is currently recording a shortcut in Settings modal, route all keys there
      if (isRecordingShortcut) {
        handleShortcutRecordingKeyDown(e);
        return;
      }

      if (e.key === 'Escape') {
        const sidebarAccountPop = document.getElementById('sidebarAccountPop');
        if (sidebarAccountPop && !sidebarAccountPop.classList.contains('hidden')) {
          closeAccountPopover();
          return;
        }

        if (isQuickTagPopupOpen) {
          closeQuickTagPopup();
          return;
        }

        const customConfirmModal = document.getElementById('customConfirmModal');
        if (customConfirmModal && !customConfirmModal.classList.contains('hidden')) {
          closeCustomConfirm();
          return;
        }

        const modalIds = [
          'noteDetailModal',
          'reminderModal',
          'settingsModal',
          'newTagModal',
          'editTagsModal',
          'updateAvailableModal',
          'whatsNewModal',
          'profileModal',
          'authModal'
        ];
        const hasOpenModal = modalIds.some(id => {
          const el = document.getElementById(id);
          return el && !el.classList.contains('hidden');
        });

        // If user is at initial mandatory login screen without an active session,
        // do not dismiss background modals (like What's New) on Escape
        const authModalEl = document.getElementById('authModal');
        if (authModalEl && !authModalEl.classList.contains('hidden') && !currentUser) {
          return;
        }

        if (hasOpenModal) {
          closeNoteDetailModal();
          closeReminderModal();
          closeSettingsModal();
          closeNewTagModal();
          if (typeof closeEditTagsModal === 'function') closeEditTagsModal();
          closeUpdateAvailableModal();
          closeWhatsNewModal();
          if (currentUser) {
            closeAuthModal();
          }
          return;
        }

        // If no modal is open and we are in fullscreen, exit fullscreen on Escape
        if (isElectron && window.electronAPI && window.electronAPI.isFullScreen) {
          window.electronAPI.isFullScreen().then(isFull => {
            if (isFull && window.electronAPI.toggleFullScreen) {
              window.electronAPI.toggleFullScreen();
            }
          }).catch(() => {});
        }
        return;
      }

      // F11 -> Toggle Fullscreen
      if (e.key === 'F11') {
        e.preventDefault();
        if (isElectron && window.electronAPI && window.electronAPI.toggleFullScreen) {
          window.electronAPI.toggleFullScreen();
        }
        return;
      }

      // Block F12 and Ctrl + Shift + I in production release
      if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i')) {
        e.preventDefault();
        return;
      }

      // Ctrl + , -> Open / Toggle Settings Modal (supports both English and Arabic/non-Latin keyboards via e.code)
      if ((e.ctrlKey || e.metaKey) && (e.key === ',' || e.code === 'Comma')) {
        e.preventDefault();
        toggleSettingsModal();
        return;
      }

      // Ctrl + = or Ctrl + + -> Increase Font / Zoom In
      if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+' || e.code === 'Equal' || e.code === 'NumpadAdd')) {
        e.preventDefault();
        adjustFontScaleStep(1);
        return;
      }

      // Ctrl + - -> Decrease Font / Zoom Out
      if ((e.ctrlKey || e.metaKey) && (e.key === '-' || e.key === '_' || e.code === 'Minus' || e.code === 'NumpadSubtract')) {
        e.preventDefault();
        adjustFontScaleStep(-1);
        return;
      }

      // Ctrl + 0 -> Reset Font Size to Default (100%)
      if ((e.ctrlKey || e.metaKey) && (e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0')) {
        e.preventDefault();
        setFontScalePreference('normal', true);
        return;
      }


      // Check if an interactive modal is currently open (notes detail, reminder, settings, etc.)
      const modalIds = [
        'noteDetailModal',
        'reminderModal',
        'settingsModal',
        'newTagModal',
        'editTagsModal',
        'updateAvailableModal',
        'whatsNewModal'
      ];
      const isModalOpen = modalIds.some(id => {
        const el = document.getElementById(id);
        return el && !el.classList.contains('hidden');
      });

      // Ctrl + N -> Focus quick note capture input (supports quick switching even if search is focused)
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'n' || e.code === 'KeyN') && !isModalOpen) {
        e.preventDefault();
        const bottomInput = document.getElementById('bottomQuickInput');
        if (bottomInput) {
          bottomInput.focus();
          bottomInput.select();
        }
        return;
      }

      // Ctrl + F -> Focus search input (supports quick switching even if bottom quick note is focused)
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'f' || e.code === 'KeyF') && !isModalOpen) {
        e.preventDefault();
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
        return;
      }
    });

    function showToast(message, icon = ICONS.check) {
      const toast = document.getElementById('toastNotification');
      const iconEl = document.getElementById('toastIcon');
      const msgEl = document.getElementById('toastMessage');

      if (iconEl) {
        if (typeof icon === 'string' && icon.trim().startsWith('<svg')) {
          iconEl.innerHTML = icon;
        } else {
          iconEl.innerHTML = `<span class="text-sm">${icon}</span>`;
        }
      }
      if (msgEl) msgEl.innerText = message;

      toast.classList.remove('opacity-0', 'translate-y-20');
      toast.classList.add('opacity-100', 'translate-y-0');

      setTimeout(() => {
        toast.classList.remove('opacity-100', 'translate-y-0');
        toast.classList.add('opacity-0', 'translate-y-20');
      }, 2000);
    }

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

// ========================================================
// CORE STORAGE LOADER & FALLBACKS
// ========================================================
async function loadInitialNotes() {
  if (isElectron) {
    try {
      const loaded = await window.electronAPI.getNotes();
      notes = Array.isArray(loaded) ? loaded : [];
    } catch (e) {
      console.error("Electron storage error:", e);
      fallbackStorage();
    }
  } else {
    fallbackStorage();
  }
  normalizeNoteTimestamps();
  cleanupExpiredReminders();
}

function fallbackStorage() {
  const stored = localStorage.getItem('ideadrop_notes');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      notes = Array.isArray(parsed) ? parsed : [];
    } catch(e) {
      notes = [];
    }
  } else {
    notes = [];
    persistNotes();
  }
  normalizeNoteTimestamps();
}

// ========================================================
// APPLICATION INITIALIZATION (ON DOM READY)
// ========================================================
document.addEventListener('DOMContentLoaded', async () => {
  // Load modular modal component templates before initializing UI & state
  if (typeof loadModalComponents === 'function') {
    await loadModalComponents();
  }

  SoundEngine.loadVolumes();
  await loadInitialNotes();
  await initSettings();
  renderAllFilterChips();
  renderNotes();
  updateBottomQuickInputPlaceholder();
  initSmartBiDi();
  if (typeof initIdleSnooze === 'function') initIdleSnooze();

  // Initialize Auth & Cloud Sync asynchronously in background without blocking offline rendering
  initAuth().catch(err => console.warn('[Auth] Background auth error:', err));

  // Live dynamic time update every 60 seconds
  setInterval(updateAllNoteTimes, 60000);
  // Auto-cleanup expired reminders every 15 seconds
  setInterval(cleanupExpiredReminders, 15000);

  // Listen for notes updates from global spotlight or background
  if (isElectron) {
    window.electronAPI.onNotesUpdated((updatedNotes) => {
      if (!Array.isArray(updatedNotes)) return;

      // Smart change check: if the incoming notes match our in-memory notes,
      // avoid re-rendering to prevent any DOM flashing or card flickering!
      if (Array.isArray(notes) && notes.length === updatedNotes.length) {
        const isIdentical = notes.every((n, i) => {
          const u = updatedNotes[i];
          return u && n.id === u.id && n.updatedAt === u.updatedAt && n.pinned === u.pinned && n.archived === u.archived && n.title === u.title && n.excerpt === u.excerpt && n.needsReview === u.needsReview;
        });
        if (isIdentical) {
          return;
        }
      }

      const isNewNoteAdded = Array.isArray(notes) && updatedNotes.length > notes.length;
      notes = updatedNotes;
      normalizeNoteTimestamps();
      renderAllFilterChips();
      renderNotes();
      updateSidebarCounts();
      if (isNewNoteAdded) {
        SoundEngine.playDrop();
      }
    });

    if (window.electronAPI.isMaximized) {
      window.electronAPI.isMaximized().then(isMax => {
        applyMaximizedState(isMax);
      });
    }
    if (window.electronAPI.onMaximizedChanged) {
      window.electronAPI.onMaximizedChanged((isMax) => {
        applyMaximizedState(isMax);
      });
    }
    if (window.electronAPI.isFullScreen) {
      window.electronAPI.isFullScreen().then(isFull => {
        if (isFull) applyFullScreenState(true);
      }).catch(() => {});
    }
    if (window.electronAPI.onFullScreenChanged) {
      window.electronAPI.onFullScreenChanged((isFull) => {
        applyFullScreenState(isFull);
      });
    }

    // Listen for notification click to open note detail modal
    if (window.electronAPI.onOpenNoteDetail) {
      window.electronAPI.onOpenNoteDetail(async (noteId) => {
        const id = Number(noteId);
        if (!notes || !notes.some(n => n.id === id)) {
          if (window.electronAPI.getNotes) {
            notes = await window.electronAPI.getNotes();
            renderNotes();
            updateSidebarCounts();
          }
        }
        openNoteDetailModal(id);
      });
    }

    // Listen for background reminder trigger events (sound chime & immediate UI update)
    if (window.electronAPI.onReminderTriggered) {
      window.electronAPI.onReminderTriggered(async (data) => {
        if (typeof SoundEngine !== 'undefined' && SoundEngine && typeof SoundEngine.playSuccess === 'function') {
          SoundEngine.playSuccess();
        }
        if (window.electronAPI.getNotes) {
          notes = await window.electronAPI.getNotes();
          renderNotes();
          updateSidebarCounts();
        }
      });
    }

    // Listen for software update status events
    if (window.electronAPI.onUpdateStatus) {
      window.electronAPI.onUpdateStatus((data) => {
        handleUpdaterStatusEvent(data);
      });
    }

    // Dynamically sync official app version
    if (window.electronAPI.getAppVersion) {
      window.electronAPI.getAppVersion().then(ver => {
        if (ver) {
          appCurrentVersion = ver;
          const aboutVer = document.getElementById('aboutAppVersion');
          if (aboutVer) aboutVer.textContent = `v${ver}`;
          const footerVer = document.getElementById('settingsFooterVersion');
          if (footerVer) footerVer.textContent = `v${ver}`;
          const statusText = document.getElementById('updateStatusText');
          if (statusText) statusText.textContent = `Version ${ver} is installed`;

          // Initialize App Update & What's New Workflow
          initAppUpdateWorkflow(ver);
        }
      });
    }
  } else {
    // Browser fallback: clean desk canvas background so window card and its shadow stand out
    const bodyEl = document.getElementById('appBody');
    if (bodyEl) {
      bodyEl.classList.remove('bg-transparent');
      bodyEl.classList.add('bg-[#EFECE6]');
    }
    initAppUpdateWorkflow('1.2.0');
  }

  // Responsive adaptation for Split View / Narrow window snapping
  const handleResponsiveSplitView = () => {
    const sidebar = document.getElementById('appSidebar');
    if (sidebar) {
      if (window.innerWidth < 768) {
        if (!sidebar.classList.contains('sidebar-compact')) {
          sidebar.classList.add('sidebar-compact');
        }
      }
    }

    const notesContainer = document.getElementById('notesContainer');
    if (notesContainer) {
      const isNarrow = notesContainer.clientWidth < 620 || window.innerWidth < 900;
      notesContainer.classList.toggle('auto-single-col', isNarrow);
    }
    if (typeof updateViewModeUI === 'function') {
      updateViewModeUI();
    }
  };

  window.addEventListener('resize', handleResponsiveSplitView);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => handleResponsiveSplitView());
    const nc = document.getElementById('notesContainer');
    if (nc) ro.observe(nc);
  }
  handleResponsiveSplitView();
});
