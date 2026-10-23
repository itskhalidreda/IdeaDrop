// IdeaDrop - Settings & Shortcuts Modal
    // SETTINGS & SHORTCUTS MANAGEMENT
    // ========================================================
    let appSettings = {
      shortcut: 'CommandOrControl+Shift+Space',
      defaultViewMode: 'grid',
      fontScale: 'normal',
      mascotEnabled: true,
      zzzEnabled: true,
      autoReviewOnOpen: false,
      autoReviewReminderDays: 3,
      runAtStartup: true
    };

    let isRecordingShortcut = false;
    let pendingRecordedShortcut = null;
    let currentSettingsTab = 'general';

    async function initSettings() {
      if (isElectron && window.electronAPI.getSettings) {
        try {
          const loaded = await window.electronAPI.getSettings();
          if (loaded) {
            appSettings = { ...appSettings, ...loaded };
          }
        } catch (e) {
          console.error("Failed to load settings from Electron:", e);
        }
      } else {
        try {
          const saved = localStorage.getItem('ideadrop_settings');
          if (saved) {
            appSettings = { ...appSettings, ...JSON.parse(saved) };
          }
        } catch (e) {
          console.error("Failed to read settings from localStorage:", e);
        }
      }

      // Apply initial view mode if saved
      if (appSettings.defaultViewMode && appSettings.defaultViewMode !== currentViewMode) {
        setViewMode(appSettings.defaultViewMode);
      }

      // Apply initial font scale
      applyFontScale(appSettings.fontScale || 'normal');

      // Apply initial ZZZ state
      applyZzzState(appSettings.zzzEnabled !== false);

      // Apply initial startup setting checkbox
      const chkStartup = document.getElementById('prefRunAtStartup');
      if (chkStartup) chkStartup.checked = appSettings.runAtStartup !== false;

      // Update sound volume sliders UI
      updateVolumeSlidersUI();

      // Update shortcut display
      updateShortcutKbdUI(appSettings.shortcut || 'CommandOrControl+Shift+Space');

      // Keep version tags dynamically synced with package/appCurrentVersion
      const versionStr = typeof appCurrentVersion !== 'undefined' ? `v${appCurrentVersion}` : 'v1.2.0';
      const footerVer = document.getElementById('settingsFooterVersion');
      if (footerVer) footerVer.innerText = versionStr;
      const aboutVer = document.getElementById('aboutAppVersion');
      if (aboutVer) aboutVer.innerText = versionStr;
    }

    function updateVolumeSlidersUI() {
      if (!SoundEngine || !SoundEngine.volumes) return;
      const defaults = {
        master: 100,
        hover: 100,
        click: 80,
        capture: 85,
        success: 80,
        pin: 75,
        delete: 80
      };
      const soundKeys = ['master', 'hover', 'click', 'capture', 'success', 'pin', 'delete'];
      soundKeys.forEach(k => {
        const slider = document.getElementById(`vol${capitalize(k)}`);
        const label = document.getElementById(`volLabel${capitalize(k)}`);
        const val = SoundEngine.volumes[k] !== undefined ? SoundEngine.volumes[k] : defaults[k];
        if (slider) slider.value = val;
        if (label) label.innerText = `${val}%`;
      });
      const chkSound = document.getElementById('prefSoundEffects');
      if (chkSound) chkSound.checked = SoundEngine.enabled;
    }

    function applyZzzState(enabled) {
      const zzzEl = document.getElementById('mascotZzzBox');
      if (zzzEl) {
        zzzEl.style.display = enabled ? 'block' : 'none';
      }
      const chk = document.getElementById('prefMascotZzz');
      if (chk) chk.checked = enabled;
    }

    function toggleSettingsModal() {
      const modal = document.getElementById('settingsModal');
      if (!modal) return;

      if (modal.classList.contains('hidden')) {
        openSettingsModal();
      } else {
        closeSettingsModal();
      }
    }

    function openSettingsModal(targetTab = null) {
      if (typeof window.cancelPasswordRecoveryFlow === 'function') {
        window.cancelPasswordRecoveryFlow();
      }
      const modal = document.getElementById('settingsModal');
      if (!modal) return;

      // Update Live Data stats
      const totalNotesEl = document.getElementById('statTotalNotes');
      const reviewNotesEl = document.getElementById('statReviewNotes');
      const pinnedNotesEl = document.getElementById('statPinnedNotes');
      const archivedNotesEl = document.getElementById('statArchivedNotes');

      const total = notes.length;
      const inReview = notes.filter(n => !n.archived && isNoteReminderActive(n)).length;
      const pinned = notes.filter(n => !n.archived && n.pinned).length;
      const archived = notes.filter(n => n.archived).length;

      if (totalNotesEl) totalNotesEl.innerText = total;
      if (reviewNotesEl) reviewNotesEl.innerText = inReview;
      if (pinnedNotesEl) pinnedNotesEl.innerText = pinned;
      if (archivedNotesEl) archivedNotesEl.innerText = archived;

      // Update Checkboxes & View Mode selection
      const chkZzz = document.getElementById('prefMascotZzz');
      if (chkZzz) chkZzz.checked = appSettings.zzzEnabled !== false;

      const chkAuto = document.getElementById('prefAutoReview');
      if (chkAuto) chkAuto.checked = Boolean(appSettings.autoReviewOnOpen);

      const inpDays = document.getElementById('prefAutoReviewReminderDays');
      if (inpDays) inpDays.value = appSettings.autoReviewReminderDays || 3;

      const chkStartup = document.getElementById('prefRunAtStartup');
      if (chkStartup) chkStartup.checked = appSettings.runAtStartup !== false;

      updateFontScaleUI(appSettings.fontScale || 'normal');
      updateShortcutKbdUI(appSettings.shortcut || 'CommandOrControl+Shift+Space');
      updateVolumeSlidersUI();
      cancelRecordingShortcut();
      modal.classList.remove('hidden');
      updateModalOpenState();

      if (targetTab) {
        switchSettingsTab(targetTab);
      } else {
        switchSettingsTab(currentSettingsTab);
      }
    }

    function closeSettingsModal() {
      const modal = document.getElementById('settingsModal');
      if (modal) modal.classList.add('hidden');
      if (typeof window.cancelPasswordRecoveryFlow === 'function') {
        window.cancelPasswordRecoveryFlow();
      }
      cancelRecordingShortcut();
      updateModalOpenState();
      if (typeof window.resetIdleTimer === 'function') window.resetIdleTimer();
    }

    function switchSettingsTab(tabName) {
      if (currentSettingsTab === 'profile' && tabName !== 'profile') {
        if (typeof window.cancelPasswordRecoveryFlow === 'function') {
          window.cancelPasswordRecoveryFlow();
        }
      }
      currentSettingsTab = tabName;
      const tabs = ['general', 'profile', 'shortcuts', 'sound', 'about'];
      tabs.forEach(t => {
        const btn = document.getElementById(`btnTab${capitalize(t)}`);
        const content = document.getElementById(`settingsContent${capitalize(t)}`);
        if (btn) {
          if (t === tabName) {
            btn.classList.add('active-settings-tab');
          } else {
            btn.classList.remove('active-settings-tab');
          }
        }
        if (content) {
          if (t === tabName) {
            content.classList.remove('hidden');
          } else {
            content.classList.add('hidden');
          }
        }
      });

      if (tabName === 'profile') {
        if (typeof populateProfileSettings === 'function') {
          populateProfileSettings();
        }
        if (typeof refreshProfileFromServer === 'function') {
          refreshProfileFromServer();
        }
      }
    }

    function capitalize(str) {
      return str.charAt(0).toUpperCase() + str.slice(1);
    }

    function humanReadableShortcut(sc) {
      if (!sc) return 'Ctrl + Shift + Space';
      return sc
        .replace(/CommandOrControl/g, 'Ctrl')
        .replace(/\+/g, ' + ');
    }

    function updateShortcutKbdUI(shortcutStr) {
      const container = document.getElementById('shortcutDisplayKbd');
      if (!container) return;

      const normalized = shortcutStr || 'CommandOrControl+Shift+Space';
      const parts = normalized.split('+').map(p => {
        let clean = p.trim();
        if (clean === 'CommandOrControl') return 'Ctrl';
        if (clean === 'Control') return 'Ctrl';
        return clean;
      });

      let html = '';
      parts.forEach((p, idx) => {
        html += `<kbd class="neo-key">${escapeHtml(p)}</kbd>`;
        if (idx < parts.length - 1) {
          html += `<span class="text-xs font-bold text-[#000A3A]">+</span>`;
        }
      });
      container.innerHTML = html;
    }

    // Interactive Shortcut Recorder
    function startRecordingShortcut() {
      isRecordingShortcut = true;
      pendingRecordedShortcut = null;

      const recordBox = document.getElementById('shortcutRecordingBox');
      const displayRow = document.getElementById('shortcutDisplayRow');
      const preview = document.getElementById('recordingKeysPreview');
      const errEl = document.getElementById('recordingErrorMsg');
      const btnSave = document.getElementById('btnSaveRecordedShortcut');

      if (displayRow) displayRow.classList.add('hidden');
      if (recordBox) recordBox.classList.remove('hidden');
      if (errEl) errEl.classList.add('hidden');
      if (btnSave) btnSave.disabled = true;

      if (preview) {
        preview.innerHTML = `<span class="text-xs font-semibold text-zinc-400 italic">Press combination (e.g. Ctrl + Shift + Space)...</span>`;
      }
    }

    function cancelRecordingShortcut() {
      isRecordingShortcut = false;
      pendingRecordedShortcut = null;

      const recordBox = document.getElementById('shortcutRecordingBox');
      const displayRow = document.getElementById('shortcutDisplayRow');
      const errEl = document.getElementById('recordingErrorMsg');

      if (recordBox) recordBox.classList.add('hidden');
      if (displayRow) displayRow.classList.remove('hidden');
      if (errEl) errEl.classList.add('hidden');
    }

    function handleShortcutRecordingKeyDown(e) {
      if (!isRecordingShortcut) return;
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        cancelRecordingShortcut();
        return;
      }

      // Check modifier keys
      const hasCtrl = e.ctrlKey || e.metaKey;
      const hasAlt = e.altKey;
      const hasShift = e.shiftKey;

      // Extract primary key
      let key = e.key;
      let code = e.code;

      const isModifierOnly = ['Control', 'Shift', 'Alt', 'Meta'].includes(key);

      const preview = document.getElementById('recordingKeysPreview');
      const errEl = document.getElementById('recordingErrorMsg');
      const btnSave = document.getElementById('btnSaveRecordedShortcut');
      if (errEl) errEl.classList.add('hidden');

      if (isModifierOnly) {
        // Show partial combination
        const partialParts = [];
        if (hasCtrl) partialParts.push('Ctrl');
        if (hasAlt) partialParts.push('Alt');
        if (hasShift) partialParts.push('Shift');

        let html = partialParts.map(p => `<kbd class="neo-key">${p}</kbd>`).join('<span class="text-xs font-bold text-[#000A3A]">+</span>');
        html += `<span class="text-xs font-bold text-[#FE8A5F] ml-1">+ (press key)...</span>`;
        if (preview) preview.innerHTML = html;
        if (btnSave) btnSave.disabled = true;
        pendingRecordedShortcut = null;
        return;
      }

      // Normalize key name for Electron accelerator
      let acceleratorKey = '';
      if (code === 'Space' || key === ' ') {
        acceleratorKey = 'Space';
      } else if (code && code.startsWith('Key')) {
        acceleratorKey = code.slice(3).toUpperCase();
      } else if (code && code.startsWith('Digit')) {
        acceleratorKey = code.slice(5);
      } else if (/^F\d{1,2}$/i.test(key)) {
        acceleratorKey = key.toUpperCase();
      } else if (key === 'ArrowUp') {
        acceleratorKey = 'Up';
      } else if (key === 'ArrowDown') {
        acceleratorKey = 'Down';
      } else if (key === 'ArrowLeft') {
        acceleratorKey = 'Left';
      } else if (key === 'ArrowRight') {
        acceleratorKey = 'Right';
      } else if (key.length === 1) {
        acceleratorKey = key.toUpperCase();
      } else {
        acceleratorKey = key;
      }

      // Must have at least one modifier key or be a function key (F1-F12)
      const isFunctionKey = /^F\d{1,2}$/i.test(acceleratorKey);
      if (!hasCtrl && !hasAlt && !isFunctionKey) {
        if (errEl) {
          errEl.innerText = "Please combine with Alt or Ctrl (e.g. Alt + Space or Ctrl + Shift + Space).";
          errEl.classList.remove('hidden');
        }
        return;
      }

      const electronParts = [];
      const displayParts = [];

      if (hasCtrl) {
        electronParts.push('CommandOrControl');
        displayParts.push('Ctrl');
      }
      if (hasAlt) {
        electronParts.push('Alt');
        displayParts.push('Alt');
      }
      if (hasShift) {
        electronParts.push('Shift');
        displayParts.push('Shift');
      }

      electronParts.push(acceleratorKey);
      displayParts.push(acceleratorKey);

      pendingRecordedShortcut = electronParts.join('+');

      let previewHtml = displayParts.map(p => `<kbd class="neo-key">${escapeHtml(p)}</kbd>`).join('<span class="text-xs font-bold text-[#000A3A]">+</span>');
      if (preview) preview.innerHTML = previewHtml;
      if (btnSave) btnSave.disabled = false;
    }

    async function saveRecordedShortcut() {
      if (!pendingRecordedShortcut) return;
      await applyNewShortcut(pendingRecordedShortcut);
    }

    async function applyPresetShortcut(presetStr) {
      await applyNewShortcut(presetStr);
    }

    async function applyNewShortcut(shortcutStr) {
      const errEl = document.getElementById('recordingErrorMsg');

      if (isElectron && window.electronAPI.setShortcut) {
        try {
          const result = await window.electronAPI.setShortcut(shortcutStr);
          if (result.success) {
            appSettings.shortcut = result.shortcut;
            updateShortcutKbdUI(result.shortcut);
            cancelRecordingShortcut();
            showToast(`Global hotkey set to ${humanReadableShortcut(result.shortcut)}!`, ICONS.check);
          } else {
            if (errEl) {
              errEl.innerText = result.error || "Failed to register shortcut with Windows.";
              errEl.classList.remove('hidden');
            }
            showToast("Failed to register shortcut", ICONS.trash);
          }
        } catch (e) {
          console.error("Error setting shortcut:", e);
        }
      } else {
        // Browser fallback
        appSettings.shortcut = shortcutStr;
        localStorage.setItem('ideadrop_settings', JSON.stringify(appSettings));
        updateShortcutKbdUI(shortcutStr);
        cancelRecordingShortcut();
        showToast(`Saved hotkey preference: ${humanReadableShortcut(shortcutStr)}`, ICONS.check);
      }
    }



    async function saveAppSettings() {
      if (isElectron && window.electronAPI.saveSettings) {
        try {
          await window.electronAPI.saveSettings(appSettings);
        } catch (e) {
          console.error("Failed to save settings via Electron:", e);
        }
      } else {
        localStorage.setItem('ideadrop_settings', JSON.stringify(appSettings));
      }
    }

    function toggleZzzPreference(enabled) {
      appSettings.zzzEnabled = enabled;
      applyZzzState(enabled);
      saveAppSettings();
      showToast(enabled ? "Mascot ZZZ bubbles enabled!" : "Mascot ZZZ bubbles hidden.", ICONS.check);
    }

    function toggleAutoReviewPreference(enabled) {
      appSettings.autoReviewOnOpen = enabled;
      saveAppSettings();
      showToast(enabled ? "Auto-review on open enabled!" : "Auto-review disabled.", ICONS.check);
    }

    function updateAutoReviewDaysPreference(val) {
      let days = parseInt(val, 10);
      if (isNaN(days) || days < 1) days = 3;
      if (days > 30) days = 30;
      appSettings.autoReviewReminderDays = days;
      saveAppSettings();

      let updatedAny = false;
      notes.forEach(n => {
        if (n.needsReview && !n.reminderTimestamp && !n.autoReminderTriggered) {
          const baseTime = (n.id && n.id > 1000000000000) ? n.id : (n.createdAt || Date.now());
          n.autoReminderDays = days;
          n.autoReminderTimestamp = baseTime + (days * 24 * 60 * 60 * 1000);
          n.updatedAt = Date.now();
          updatedAny = true;
        }
      });
      if (updatedAny) {
        persistNotes();
        renderNotes();
        updateSidebarCounts();
      }
      showToast(`Reminder for unopened notes set to ${days} days!`, ICONS.check);
    }

    async function toggleStartupPreference(enabled) {
      appSettings.runAtStartup = enabled;
      if (isElectron && window.electronAPI.setStartupSetting) {
        try {
          const res = await window.electronAPI.setStartupSetting(enabled);
          if (res && res.success) {
            showToast(enabled ? "Launch at Windows startup enabled!" : "Startup launch disabled.", ICONS.check);
          }
        } catch (e) {
          console.error("Error setting startup preference:", e);
        }
      } else {
        saveAppSettings();
        showToast(enabled ? "Startup enabled (mock)" : "Startup disabled", ICONS.check);
      }
    }

    function exportNotesJSON() {
      try {
        if (!Array.isArray(notes) || notes.length === 0) {
          showToast("No notes to export", ICONS.info || ICONS.check);
          return;
        }

        // Clean, structured export preserving 100% of properties
        const exportList = notes.map(n => ({
          id: Number(n.id),
          title: n.title || '',
          excerpt: n.excerpt || n.body || n.content || '',
          color: n.color || '#FFFFFF',
          tags: Array.isArray(n.tags) ? n.tags : (n.tag ? [n.tag] : []),
          pinned: !!n.pinned,
          archived: !!n.archived,
          archivedAt: n.archived ? (n.archivedAt || null) : null,
          reminderTimestamp: n.reminderTimestamp ? Number(n.reminderTimestamp) : null,
          reminderRepeat: n.reminderRepeat || null,
          reminderRepeatDays: Array.isArray(n.reminderRepeatDays) ? n.reminderRepeatDays : null,
          reminderTriggered: !!n.reminderTriggered,
          needsReview: !!n.needsReview,
          autoReminderTimestamp: n.autoReminderTimestamp ? Number(n.autoReminderTimestamp) : null,
          autoReminderTriggered: !!n.autoReminderTriggered,
          createdAt: Number(n.createdAt || n.id),
          updatedAt: Number(n.updatedAt || Date.now())
        }));

        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportList, null, 2));
        const dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", dataStr);
        dlAnchor.setAttribute("download", `ideadrop-backup-${new Date().toISOString().slice(0, 10)}.json`);
        document.body.appendChild(dlAnchor);
        dlAnchor.click();
        dlAnchor.remove();
        showToast("Backup exported successfully!", ICONS.download);
      } catch (e) {
        console.error("Export error:", e);
        showToast("Failed to export notes", ICONS.trash);
      }
    }

    function triggerImportFileInput() {
      const fileInput = document.getElementById('importNotesFileInput');
      if (fileInput) {
        fileInput.value = '';
        fileInput.click();
      }
    }

    function handleImportNotesFile(event) {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          const rawNotes = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.notes) ? parsed.notes : null);
          if (!rawNotes || rawNotes.length === 0) {
            showToast("The JSON backup file is empty or invalid.", ICONS.trash);
            return;
          }

          showCustomConfirm({
            title: "Import Notes Backup?",
            message: `Found ${rawNotes.length} notes in backup file. Import and merge them into your notes library?`,
            confirmText: "Import Notes",
            confirmColor: "neo-btn-accent",
            iconType: "info",
            onConfirm: async () => {
              if (isElectron && window.electronAPI.importNotes) {
                const res = await window.electronAPI.importNotes(rawNotes);
                if (res && res.success && Array.isArray(res.notes)) {
                  notes = res.notes;
                }
              } else {
                notes = rawNotes;
                persistNotes();
              }

              normalizeNoteTimestamps();
              renderAllFilterChips();
              renderNotes();
              updateSidebarCounts();

              // Refresh stats inside modal
              const totalNotesEl = document.getElementById('statTotalNotes');
              const reviewNotesEl = document.getElementById('statReviewNotes');
              const pinnedNotesEl = document.getElementById('statPinnedNotes');
              const archivedNotesEl = document.getElementById('statArchivedNotes');

              if (totalNotesEl) totalNotesEl.innerText = notes.length;
              if (reviewNotesEl) reviewNotesEl.innerText = notes.filter(n => !n.archived && isNoteReminderActive(n)).length;
              if (pinnedNotesEl) pinnedNotesEl.innerText = notes.filter(n => !n.archived && n.pinned).length;
              if (archivedNotesEl) archivedNotesEl.innerText = notes.filter(n => n.archived).length;

              showToast(`Imported ${rawNotes.length} notes successfully!`, ICONS.check);
            }
          });
        } catch (err) {
          console.error("Import parse error:", err);
          showToast("Failed to parse backup JSON file.", ICONS.trash);
        }
      };
      reader.readAsText(file);
    }

    // ========================================================
