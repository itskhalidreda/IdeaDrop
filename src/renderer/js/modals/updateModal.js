// IdeaDrop - Software Updates & Changelog
    // Software Updates & What's New System
    // ==========================================
    let currentUpdateState = 'idle'; // 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error'
    let availableUpdateInfo = null;
    let appCurrentVersion = '2.0.1';

    // Clean SVG icons for changelog features
    const CHANGELOG_ICONS = {
      tag: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>',
      layers: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>',
      target: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
      zap: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>',
      search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>',
      mascot: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>',
      bell: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>'
    };

    // Built-in rich highlights for versions (fallback & offline & instant display)
    const CHANGELOG_DATA = {
      '2.0.2': {
        title: "Brand Colors and Official Icon Transparency",
        date: "October 2026",
        features: [
          {
            title: "Updated Brand Color and 100% Transparent Icon",
            description: "Refreshed brand palette with periwinkle vector squircle, transparent desktop icon without bounding box, and prominent sidebar typography."
          },
          {
            title: "Live Download Progress Tracking",
            description: "Real-time percentage and progress bar for in-app updates with seamless auto-updater event listeners."
          },
          {
            title: "Direct Browser Download Fallback",
            description: "Direct download button in the update dialog providing an instant web download alternative if firewalls restrict background updater."
          }
        ]
      },
      '2.0.1': {
        title: "Official Brand Identity & Enhanced Auto-Updater",
        date: "October 2026",
        features: [
          {
            title: "New Official Brand Identity & Logos",
            description: "Refreshed visual identity with official vector logo wordmark in the titlebar, full brand logo in the collapsible sidebar, and custom squircle app icon."
          },
          {
            title: "Live Download Progress Tracking",
            description: "Real-time percentage and progress bar for in-app updates with seamless auto-updater event listeners."
          },
          {
            title: "Direct Browser Download Fallback",
            description: "Direct download button in the update dialog providing an instant web download alternative if firewalls restrict background updater."
          },
          {
            title: "Performance & UI Refinements",
            description: "Fine-tuned sidebar collapse transitions and brutalist typography balance."
          }
        ]
      },
      '2.0.0': {
        title: "IdeaDrop 2.0 - Cloud Sync, Supabase Auth & Smart Canvas Engine",
        date: "October 2026",
        features: [
          {
            title: "Supabase Cloud Sync & Realtime Backup",
            description: "Seamlessly backup and synchronize your notes across devices with instant realtime cloud updates, offline-first fallback, and conflict-free local caching."
          },
          {
            title: "Multi-Account Authentication & User Profiles",
            description: "Full user identity system supporting email OTP confirmation, secure password logins, Google OAuth, tactile account switcher popover, and profile customization."
          },
          {
            title: "Smart Interactive Document Canvas",
            description: "Notion-like fluid document editing engine with single-surface Ctrl+A full-text selection, smooth keyboard navigation, and natural selection without rigid block controls."
          },
          {
            title: "Tactile Brutalist Squircle Checklists",
            description: "Custom 22x22px squircle check boxes featuring dark navy brutalist borders, pointer cursor, smooth check animation, and warm peach/orange active state."
          },
          {
            title: "Bi-Directional Checklist Flow",
            description: "Intelligent RTL & LTR text alignment inheritance across checklist sequences, perfectly tailoring Arabic and English notes."
          },
          {
            title: "Instant Markdown Dividers",
            description: "Type '---', '***', or '___' to instantly spawn clean horizontal dividers and continue typing seamlessly below."
          },
          {
            title: "Modular Architecture & High Performance",
            description: "Completely decoupled modular controllers, ultra-fast memory management, and lightweight instant desktop launch."
          }
        ]
      },
      '1.2.0': {
        title: "Smart Interactive Canvas & BiDi Checklist Polish",
        date: "October 2026",
        features: [
          {
            title: "Smart Interactive Document Canvas",
            description: "Unified document canvas allowing seamless Ctrl+A full-text selection, natural cursor navigation, and Notion-like fluidity without disjointed block controls."
          },
          {
            title: "Brutalist Squircle Checklists",
            description: "Custom 22x22px squircle check boxes with dark navy border, tactile pointer cursor, smooth check animation, and warm peach/orange active state."
          },
          {
            title: "Bi-Directional Checklist Grouping",
            description: "Consecutive checklists inherit the reading direction (Arabic RTL / English LTR) of the first item in the group with zero manual switching."
          },
          {
            title: "Instant Divider Shortcuts",
            description: "Type '---', '***', or '___' anywhere in the note to immediately insert a crisp horizontal rule and continue writing below."
          },
          {
            title: "Optimized Card Density & Spacing",
            description: "Dashboard note cards are strictly capped at 2 preview lines with balanced, proportional line heights across regular text, bullets, and checklists."
          },
          {
            title: "Minimalist Update Experience",
            description: "Streamlined, clutter-free update dialog and clean post-update release notes matching the app's brutalist design language."
          }
        ]
      },
      '1.1.1': {
        title: "Clean What's New Window & Startup Persistence Polish",
        date: "October 2026",
        features: [
          {
            title: "Redesigned What's New Window",
            description: "Clean, text-first release notes layout matching the Update Available modal with elegant brutalist typography."
          },
          {
            title: "Guaranteed One-Time Startup Display",
            description: "Fixed modal state callback and implemented atomic persistence so post-update notes only display once upon updating."
          },
          {
            title: "Vertical Hashtag Drum Picker",
            description: "Type `#` inline in Spotlight or Quick Capture to spin a tactile vertical drum wheel with candidate tags, arrow navigation, and clean Arabic support."
          },
          {
            title: "1-to-1 Direct Note Swap",
            description: "Dragging a note onto another performs a direct position swap between only those two notes, keeping all other notes perfectly in place."
          }
        ]
      },
      '1.1.0': {
        title: "Interactive Hashtag Drum Picker, 1-to-1 Note Swap & Consent Updates",
        date: "October 2026",
        features: [
          {
            icon: CHANGELOG_ICONS.tag,
            badge: "New Feature",
            badgeColor: "bg-[#FFE600]",
            title: "Vertical Hashtag Drum Picker",
            description: "Type `#` inline in Spotlight or Quick Capture to spin a tactile vertical drum wheel with candidate tags, arrow navigation, and clean Arabic support."
          },
          {
            icon: CHANGELOG_ICONS.layers,
            badge: "Workflow",
            badgeColor: "bg-[#C9C9FD]",
            title: "1-to-1 Direct Note Swap",
            description: "Dragging a note onto another now performs a direct position swap between only those two notes, keeping all other notes perfectly in place."
          },
          {
            icon: CHANGELOG_ICONS.zap,
            badge: "Updates",
            badgeColor: "bg-[#FE8A5F]",
            title: "Consent-Based Update Downloads",
            description: "Automatic background downloads are disabled. A clear 'Download Update' button lets you review release notes and choose when to download."
          },
          {
            icon: CHANGELOG_ICONS.target,
            badge: "Audio",
            badgeColor: "bg-emerald-100",
            title: "Synchronized Tactile Click Sound",
            description: "Unified realistic mechanical switch click audio across all tag interactions in both the Spotlight and the main app window."
          }
        ]
      },
      '1.0.3': {
        title: "Smart Auto Bullets, Archive State & Editor Polish",
        date: "October 2026",
        features: [
          {
            icon: CHANGELOG_ICONS.zap,
            badge: "Productivity",
            badgeColor: "bg-[#FE8A5F]",
            title: "Smart Auto Bullets & Numbered Lists",
            description: "Type `- ` or `* ` to start bullets automatically. Press Enter to continue, or Enter again on an empty item to cancel and exit."
          },
          {
            icon: CHANGELOG_ICONS.layers,
            badge: "Workflow",
            badgeColor: "bg-[#C9C9FD]",
            title: "Archive State & Pin Preservation",
            description: "Archived notes keep their pinned state, tags, and reminders across all tabs. Note modal stays open when archiving so you remain in control."
          },
          {
            icon: CHANGELOG_ICONS.tag,
            badge: "UI Polish",
            badgeColor: "bg-[#FFE600]",
            title: "Hover-Bridged Tags Popover",
            description: "The +N tags popover now stays open seamlessly on hover or click, allowing you to delete multiple tags without accidental closing."
          },
          {
            icon: CHANGELOG_ICONS.target,
            badge: "Editor",
            badgeColor: "bg-emerald-100",
            title: "Flexible Auto-Resizing Content Box",
            description: "Editor dynamically expands with your text up to a balanced limit, with smooth internal scrolling for longer notes."
          }
        ]
      },
      '1.0.2': {
        title: "Sidebar Scaling, Drag & Drop Polish & Font Accessibility",
        date: "October 2026",
        features: [
          {
            icon: CHANGELOG_ICONS.layers,
            badge: "Accessibility",
            badgeColor: "bg-[#C9C9FD]",
            title: "Adaptive Sidebar for All Font Sizes",
            description: "The sidebar now scales proportionally with your chosen text size — no more overflowing badges or cramped labels at Huge / 130% font scale."
          },
          {
            icon: CHANGELOG_ICONS.zap,
            badge: "UI Polish",
            badgeColor: "bg-[#FFE600]",
            title: "Fluid Drag & Drop Reordering",
            description: "Notes and tags now reorder with smooth displacement animations. Drop a note and neighbours glide out of the way naturally."
          },
          {
            icon: CHANGELOG_ICONS.tag,
            badge: "New Feature",
            badgeColor: "bg-[#FE8A5F]",
            title: "Multi-Tag Selection & Tag Drag to Note",
            description: "Assign multiple tags to a note at once, and drag any tag directly onto a note card to tag it instantly."
          },
          {
            icon: CHANGELOG_ICONS.bell,
            badge: "Reminders",
            badgeColor: "bg-emerald-100",
            title: "Smart Reminder Scheduling",
            description: "Auto-reminder for new notes after a configurable number of days. Setting a manual reminder cancels the automatic one."
          }
        ]
      },
      '1.0.1': {
        title: "Tag Management Redesign & UI Polish",
        date: "October 2026",
        features: [
          {
            icon: CHANGELOG_ICONS.tag,
            badge: "New Feature",
            badgeColor: "bg-[#FE8A5F]",
            title: "Dedicated Edit Tags Window",
            description: "Easily manage your custom tags! Rename any tag inline or safely delete unused tags with instant sync across all your notes."
          },
          {
            icon: CHANGELOG_ICONS.layers,
            badge: "UI Polish",
            badgeColor: "bg-[#C9C9FD]",
            title: "Streamlined Tag Chips",
            description: "Tag chips in the top bar are now clean and distraction-free, without accidental delete triggers."
          },
          {
            icon: CHANGELOG_ICONS.target,
            badge: "Workflow",
            badgeColor: "bg-[#FFE600]",
            title: "Interactive Note Tag Toggles",
            description: "Assign or unassign tags inside note details with a single click. Notes re-index immediately."
          },
          {
            icon: CHANGELOG_ICONS.zap,
            badge: "Performance",
            badgeColor: "bg-emerald-100",
            title: "Tactile Audio & Animation Polish",
            description: "Smoother Neo-Brutalist animations, updated sound triggers, and optimized memory usage."
          }
        ]
      },
      '1.0.0': {
        title: "Initial Launch of IdeaDrop Desktop",
        date: "September 2026",
        features: [
          {
            icon: CHANGELOG_ICONS.search,
            badge: "Core",
            badgeColor: "bg-[#C9C9FD]",
            title: "Instant Global Spotlight (Ctrl+Shift+Space)",
            description: "Summon the quick capture bar from anywhere across Windows in under 5ms."
          },
          {
            icon: CHANGELOG_ICONS.mascot,
            badge: "Mascot",
            badgeColor: "bg-[#FFE600]",
            title: "Living Mascot 'Wisp'",
            description: "An animated companion that reacts to your writing, sleeps when idle, and wakes on activity."
          },
          {
            icon: CHANGELOG_ICONS.bell,
            badge: "Review",
            badgeColor: "bg-[#FE8A5F]",
            title: "Calm Spaced Review & Reminders",
            description: "Never lose a thought. Triage notes, set reminders, and build your digital brain."
          }
        ]
      }
    };

    function isNewerVersion(remote, local) {
      if (!remote || !local) return false;
      const parse = v => (v || '').replace(/[^0-9.]/g, '').split('.').map(n => parseInt(n, 10) || 0);
      const r = parse(remote);
      const l = parse(local);
      for (let i = 0; i < Math.max(r.length, l.length); i++) {
        const rv = r[i] || 0;
        const lv = l[i] || 0;
        if (rv > lv) return true;
        if (rv < lv) return false;
      }
      return false;
    }

    function renderReleaseNotesMarkdown(md) {
      if (!md || typeof md !== 'string' || !md.trim()) {
        return '<p class="text-zinc-500 italic">No detailed release notes provided for this version.</p>';
      }

      let html = md
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      // Headers
      html = html.replace(/^### (.*$)/gim, '<h4 class="font-bold text-xs text-[#000A3A] mt-2 mb-1">$1</h4>');
      html = html.replace(/^## (.*$)/gim, '<h3 class="font-bold text-sm text-[#000A3A] mt-3 mb-1.5 pb-1 border-b border-zinc-200">$1</h3>');
      html = html.replace(/^# (.*$)/gim, '<h2 class="font-bold text-base text-[#000A3A] mt-3 mb-2">$1</h2>');

      // Bold & Italic
      html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-[#000A3A]">$1</strong>');
      html = html.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');

      // Bullet points
      const lines = html.split('\n');
      let inList = false;
      let result = [];

      for (let line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          if (!inList) {
            result.push('<ul class="space-y-1.5 my-2">');
            inList = true;
          }
          const itemContent = trimmed.substring(2);
          result.push(`<li class="flex items-start gap-2 text-xs text-[#000A3A]"><span class="text-[#FE8A5F] font-bold select-none">•</span><span>${itemContent}</span></li>`);
        } else {
          if (inList) {
            result.push('</ul>');
            inList = false;
          }
          if (trimmed.length > 0 && !trimmed.startsWith('<h')) {
            result.push(`<p class="text-xs text-[#000A3A] my-1 leading-relaxed">${trimmed}</p>`);
          } else {
            result.push(trimmed);
          }
        }
      }
      if (inList) {
        result.push('</ul>');
      }

      return result.join('\n');
    }

    // ------------------------------------------
    // Search Bar Update Button
    // ------------------------------------------
    function showSearchBarUpdateButton(version) {
      const btn = document.getElementById('searchUpdateBtn');
      const label = document.getElementById('searchUpdateBtnLabel');
      if (!btn) return;

      if (currentUpdateState === 'downloaded') {
        if (label) label.textContent = 'Restart to Update';
        btn.classList.remove('bg-[#FE8A5F]');
        btn.classList.add('bg-[#FFE600]');
      } else {
        if (label) label.textContent = version ? `Update v${version}` : 'Update';
        btn.classList.remove('bg-[#FFE600]');
        btn.classList.add('bg-[#FE8A5F]');
      }
      btn.classList.remove('hidden');
    }

    function hideSearchBarUpdateButton() {
      const btn = document.getElementById('searchUpdateBtn');
      if (btn) btn.classList.add('hidden');
    }

    // ------------------------------------------
    // Snooze Management (Remind Me Later)
    // ------------------------------------------
    function isUpdateSnoozed(version) {
      try {
        const raw = localStorage.getItem('ideadrop_snooze_update');
        if (!raw) return false;
        const data = JSON.parse(raw);
        if (data && data.version === version && data.timestamp) {
          // Snooze duration: 12 hours (12 * 60 * 60 * 1000 = 43,200,000 ms)
          const twelveHours = 12 * 60 * 60 * 1000;
          if (Date.now() - data.timestamp < twelveHours) {
            return true;
          }
        }
      } catch (_) {}
      return false;
    }

    function handleUpdateModalDismiss() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      const ver = availableUpdateInfo ? availableUpdateInfo.latestVersion : '';
      try {
        localStorage.setItem('ideadrop_snooze_update', JSON.stringify({
          version: ver,
          timestamp: Date.now()
        }));
      } catch (_) {}

      closeUpdateAvailableModal();
    }

    // ------------------------------------------
    // Update Available Modal
    // ------------------------------------------
    function openUpdateAvailableModal(updateData) {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }

      if (updateData) {
        availableUpdateInfo = updateData;
      }

      const modal = document.getElementById('updateAvailableModal');
      const badge = document.getElementById('updateModalNewVersionBadge');
      const currentVerText = document.getElementById('updateModalCurrentVersionText');
      const releaseNotesEl = document.getElementById('updateModalReleaseNotes');
      const progressContainer = document.getElementById('updateModalProgressContainer');
      const primaryBtn = document.getElementById('btnUpdateModalPrimary');
      const primaryBtnText = document.getElementById('btnUpdateModalPrimaryText');
      const spinner = document.getElementById('btnUpdateModalSpinner');

      const latestVer = (availableUpdateInfo && availableUpdateInfo.latestVersion) ? availableUpdateInfo.latestVersion : '2.0.1';
      const currentVer = appCurrentVersion || '2.0.1';

      if (badge) badge.textContent = `v${latestVer}`;
      if (currentVerText) currentVerText.textContent = `Currently installed: v${currentVer}`;

      if (releaseNotesEl) {
        if (availableUpdateInfo && availableUpdateInfo.releaseNotes) {
          releaseNotesEl.innerHTML = renderReleaseNotesMarkdown(availableUpdateInfo.releaseNotes);
        } else if (CHANGELOG_DATA[latestVer]) {
          const ch = CHANGELOG_DATA[latestVer];
          releaseNotesEl.innerHTML = `
            <div class="space-y-2">
              <h4 class="font-bold text-xs text-[#000A3A]">${ch.title} (${ch.date})</h4>
              <ul class="space-y-1.5">
                ${ch.features.map(f => `<li class="flex items-start gap-1.5"><span class="text-[#FE8A5F] font-bold">•</span><span><strong>${escapeHtml(f.title)}:</strong> ${escapeHtml(f.description)}</span></li>`).join('')}
              </ul>
            </div>
          `;
        } else {
          releaseNotesEl.innerHTML = `
            <div class="space-y-1.5 text-xs text-[#000A3A]">
              <p class="font-semibold">IdeaDrop v${escapeHtml(latestVer)} includes:</p>
              <ul class="space-y-1 pl-1">
                <li>• Performance, memory, and offline capture optimizations.</li>
                <li>• User experience and tactile interaction enhancements.</li>
                <li>• Important stability fixes and UI polish.</li>
              </ul>
            </div>
          `;
        }
      }

      // Configure button and progress state based on currentUpdateState
      if (currentUpdateState === 'downloaded') {
        if (progressContainer) progressContainer.classList.add('hidden');
        if (primaryBtnText) primaryBtnText.textContent = 'Restart & Install Now';
        if (primaryBtn) {
          primaryBtn.disabled = false;
          primaryBtn.classList.remove('bg-[#FE8A5F]');
          primaryBtn.classList.add('bg-[#FFE600]');
        }
        if (spinner) spinner.classList.add('hidden');
      } else if (currentUpdateState === 'downloading') {
        if (progressContainer) progressContainer.classList.remove('hidden');
        if (primaryBtnText) primaryBtnText.textContent = 'Downloading...';
        if (primaryBtn) primaryBtn.disabled = true;
        if (spinner) spinner.classList.remove('hidden');
      } else {
        if (progressContainer) progressContainer.classList.add('hidden');
        if (primaryBtnText) primaryBtnText.textContent = 'Download Update';
        if (primaryBtn) {
          primaryBtn.disabled = false;
          primaryBtn.classList.remove('bg-[#FFE600]');
          primaryBtn.classList.add('bg-[#FE8A5F]');
        }
        if (spinner) spinner.classList.add('hidden');
      }

      if (modal) modal.classList.remove('hidden');
      updateModalOpenState();
    }

    function closeUpdateAvailableModal() {
      const modal = document.getElementById('updateAvailableModal');
      if (modal) modal.classList.add('hidden');
      updateModalOpenState();
    }

    async function handleUpdateModalPrimaryAction() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }

      // Case 1: Update is already downloaded -> restart and install
      if (currentUpdateState === 'downloaded') {
        if (isElectron && window.electronAPI.restartAndInstallUpdate) {
          window.electronAPI.restartAndInstallUpdate();
        }
        return;
      }

      // Case 2: User explicitly confirmed -> trigger download now
      currentUpdateState = 'downloading';
      const progressContainer = document.getElementById('updateModalProgressContainer');
      const progressBar = document.getElementById('updateModalProgressBar');
      const progressPercent = document.getElementById('updateModalProgressPercent');
      const progressLabel = document.getElementById('updateModalProgressLabel');
      const primaryBtn = document.getElementById('btnUpdateModalPrimary');
      const primaryBtnText = document.getElementById('btnUpdateModalPrimaryText');
      const spinner = document.getElementById('btnUpdateModalSpinner');
      const statusText = document.getElementById('updateStatusText');
      const btnLabel = document.getElementById('btnCheckUpdateLabel');

      if (progressContainer) progressContainer.classList.remove('hidden');
      if (progressBar) progressBar.style.width = '0%';
      if (progressPercent) progressPercent.textContent = '0%';
      if (progressLabel) progressLabel.textContent = 'Downloading update...';
      if (primaryBtnText) primaryBtnText.textContent = 'Downloading...';
      if (primaryBtn) primaryBtn.disabled = true;
      if (spinner) spinner.classList.remove('hidden');
      if (statusText) statusText.textContent = 'Downloading update: 0%';
      if (btnLabel) btnLabel.textContent = 'Downloading...';

      if (isElectron && window.electronAPI.downloadUpdate) {
        try {
          const res = await window.electronAPI.downloadUpdate();
          // If in unpackaged / dev mode and downloadUrl exists, open external browser fallback
          if (res && res.downloadUrl && (!res.success || res.isDev)) {
            window.electronAPI.openExternal(res.downloadUrl);
            showToast("Opening installer download in your browser...", ICONS.check);
            closeUpdateAvailableModal();
            return;
          }
          if (res && !res.success) {
            showToast(res.error || "Failed to start download", ICONS.error);
            currentUpdateState = 'available';
            if (primaryBtn) primaryBtn.disabled = false;
            if (primaryBtnText) primaryBtnText.textContent = 'Download Update';
            if (spinner) spinner.classList.add('hidden');
            if (progressContainer) progressContainer.classList.add('hidden');
          }
        } catch (err) {
          currentUpdateState = 'available';
          if (primaryBtn) primaryBtn.disabled = false;
          if (primaryBtnText) primaryBtnText.textContent = 'Download Update';
          if (spinner) spinner.classList.add('hidden');
          if (progressContainer) progressContainer.classList.add('hidden');
        }
      } else {
        // Fallback for browser testing
        setTimeout(() => {
          handleUpdaterStatusEvent({ status: 'downloading', percent: 60 });
          setTimeout(() => {
            handleUpdaterStatusEvent({ status: 'downloaded', version: availableUpdateInfo?.latestVersion || '1.0.3' });
          }, 1200);
        }, 600);
      }
    }

    // ------------------------------------------
    
    function handleDirectBrowserDownload() {
      const url = (availableUpdateInfo && availableUpdateInfo.downloadUrl)
        ? availableUpdateInfo.downloadUrl
        : 'https://github.com/itskhalidreda/IdeaDrop/releases/latest';
      if (isElectron && window.electronAPI && window.electronAPI.openExternal) {
        window.electronAPI.openExternal(url);
      } else {
        window.open(url, '_blank');
      }
      showToast('Opening direct download in your browser...', ICONS.check);
    }
    // What's New Modal (Post-Update Highlights)
    // ------------------------------------------
    function markVersionAsSeen(ver) {
      if (!ver) return;
      try {
        localStorage.setItem('ideadrop_last_seen_version', ver);
        localStorage.setItem('ideadrop_whats_new_seen_' + ver, 'true');
        if (typeof appSettings === 'object' && appSettings) {
          appSettings.lastSeenVersion = ver;
          if (typeof saveAppSettings === 'function') {
            saveAppSettings();
          }
        }
      } catch (err) {
        console.warn('Failed to mark version as seen:', err);
      }
    }

    function openWhatsNewModal(version) {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }

      const ver = version || appCurrentVersion || '2.0.1';
      const modal = document.getElementById('whatsNewModal');
      const badge = document.getElementById('whatsNewVersionBadge');
      const subheading = document.getElementById('whatsNewSubheading');
      const bannerVer = document.getElementById('whatsNewBannerVersion');
      const listContainer = document.getElementById('whatsNewListContainer');

      if (badge) badge.textContent = `v${ver}`;
      if (subheading) subheading.textContent = `Here are the latest updates & improvements in v${ver}.`;
      if (bannerVer) bannerVer.textContent = `v${ver}`;

      if (listContainer) {
        listContainer.innerHTML = '';
        const data = CHANGELOG_DATA[ver] || CHANGELOG_DATA['2.0.2'] || CHANGELOG_DATA['2.0.1'] || CHANGELOG_DATA['2.0.0'] || CHANGELOG_DATA['1.2.0'] || CHANGELOG_DATA['1.1.1'] || CHANGELOG_DATA['1.1.0'] || CHANGELOG_DATA['1.0.3'] || CHANGELOG_DATA['1.0.1'];

        if (data && Array.isArray(data.features)) {
          listContainer.innerHTML = `
            <div class="space-y-2">
              ${data.title ? `<h4 class="font-bold text-xs text-[#000A3A] mb-2">${escapeHtml(data.title)}${data.date ? ` (${escapeHtml(data.date)})` : ''}</h4>` : ''}
              <ul class="space-y-1.5">
                ${data.features.map(f => `
                  <li class="flex items-start gap-1.5">
                    <span class="text-[#FE8A5F] font-bold">•</span>
                    <span class="text-xs text-[#000A3A] leading-relaxed"><strong class="font-bold text-[#000A3A]">${escapeHtml(f.title)}:</strong> <span class="text-[#4A4850]">${escapeHtml(f.description)}</span></span>
                  </li>
                `).join('')}
              </ul>
            </div>
          `;
        } else {
          listContainer.innerHTML = `
            <div class="space-y-1">
              <h4 class="font-bold text-xs text-[#000A3A]">Version v${escapeHtml(ver)}</h4>
              <p class="text-xs text-[#4A4850] leading-relaxed">This update brings performance refinements, smoother Neo-Brutalist animations, and stability fixes to IdeaDrop.</p>
            </div>
          `;
        }
      }

      if (modal) modal.classList.remove('hidden');
      updateModalOpenState();
    }

    function closeWhatsNewModal() {
      const modal = document.getElementById('whatsNewModal');
      if (modal) modal.classList.add('hidden');
      updateModalOpenState();

      // Ensure current version is recorded as seen when user closes the modal
      try {
        const ver = appCurrentVersion || '2.0.1';
        markVersionAsSeen(ver);
      } catch (_) {}
    }

    function checkWhatsNewOnStartup(currentVersion) {
      if (!currentVersion) return false;
      // In-memory guard: Never run more than once per application session
      if (window.__whatsNewChecked) return false;
      window.__whatsNewChecked = true;

      try {
        // Direct key check: If this exact version was already seen/dismissed, never show again!
        if (localStorage.getItem('ideadrop_whats_new_seen_' + currentVersion) === 'true') {
          return false;
        }

        // Read from appSettings (disk file) first, then fallback to localStorage
        const fileSeen = (typeof appSettings === 'object' && appSettings && appSettings.lastSeenVersion) ? appSettings.lastSeenVersion : null;
        const localSeen = localStorage.getItem('ideadrop_last_seen_version');
        const lastSeen = fileSeen || localSeen;

        if (lastSeen) {
          // If already marked as seen for this version (or higher), do not show!
          if (!isNewerVersion(currentVersion, lastSeen)) {
            markVersionAsSeen(currentVersion);
            return false;
          }

          // New version detected!
          // Mark as seen FIRST so persistence is guaranteed even if modal rendering has any issue
          markVersionAsSeen(currentVersion);
          openWhatsNewModal(currentVersion);
          return true;
        } else {
          // Fresh install: save current version immediately without interrupting onboarding
          markVersionAsSeen(currentVersion);
        }
      } catch (err) {
        console.error('checkWhatsNewOnStartup error:', err);
      }
      return false;
    }

    // ------------------------------------------
    // Background Startup Update Check
    // ------------------------------------------
    async function checkSoftwareUpdateOnStartup(allowPopup = true) {
      if (!isElectron || !window.electronAPI.checkForUpdates) return;
      if (navigator.onLine === false) return; // Do not attempt when offline

      try {
        const res = await window.electronAPI.checkForUpdates({ isManual: false });
        if (res && res.success && res.hasUpdate) {
          availableUpdateInfo = res;
          // Show Update button next to search bar
          showSearchBarUpdateButton(res.latestVersion);

          // If allowed and not snoozed, show Update Available modal
          if (allowPopup && !isUpdateSnoozed(res.latestVersion)) {
            openUpdateAvailableModal(res);
          }
        }
      } catch (err) {
        console.log('Startup update check:', err ? err.message : '');
      }
    }

    // ------------------------------------------
    // App Launch Orchestrator
    // ------------------------------------------
    function initAppUpdateWorkflow(version) {
      appCurrentVersion = version;

      // 1. Check if user just updated -> show What's New popup
      const whatsNewShown = checkWhatsNewOnStartup(version);

      // 2. Perform background check for new updates
      setTimeout(async () => {
        // If What's New was shown, do not popup Update Available over it, but still show the search bar update button!
        await checkSoftwareUpdateOnStartup(!whatsNewShown);
      }, 2500);
    }

    // ------------------------------------------
    // Status Event Receiver from electron-updater
    // ------------------------------------------
    function handleUpdaterStatusEvent(data) {
      const statusText = document.getElementById('updateStatusText');
      const btn = document.getElementById('btnCheckUpdate');
      const btnLabel = document.getElementById('btnCheckUpdateLabel');
      const spinner = document.getElementById('updateSpinner');

      const st = data ? data.status : '';
      currentUpdateState = st;

      if (st === 'checking') {
        if (statusText) statusText.textContent = 'Checking GitHub for updates...';
        if (btnLabel) btnLabel.textContent = 'Checking...';
        if (spinner) spinner.classList.remove('hidden');
        if (btn) btn.disabled = true;
      } else if (st === 'available') {
        const ver = data.version ? `v${data.version}` : '';
        if (statusText) statusText.innerHTML = `New update <strong class="text-[#000A3A]">${ver}</strong> is available!`;
        if (btnLabel) btnLabel.textContent = 'Download Update';
        if (spinner) spinner.classList.add('hidden');
        if (btn) btn.disabled = false;

        availableUpdateInfo = { ...availableUpdateInfo, latestVersion: data.version, hasUpdate: true, ...data };
        showSearchBarUpdateButton(data.version);
        showToast(`New update ${ver} available!`, ICONS.check);
      } else if (st === 'not-available') {
        if (statusText) statusText.textContent = "You're on the latest version!";
        if (btnLabel) btnLabel.textContent = 'Check for Updates';
        if (spinner) spinner.classList.add('hidden');
        if (btn) btn.disabled = false;
        hideSearchBarUpdateButton();
        if (data && data.isManual) {
          showToast("IdeaDrop is up to date!", ICONS.check);
        }
      } else if (st === 'downloading') {
        const pct = data.percent !== undefined ? data.percent : 0;
        if (statusText) statusText.textContent = `Downloading update: ${pct}%`;
        if (btnLabel) btnLabel.textContent = `${pct}%`;
        if (spinner) spinner.classList.remove('hidden');
        if (btn) btn.disabled = true;

        // Update modal progress bar if open
        const progressContainer = document.getElementById('updateModalProgressContainer');
        const progressBar = document.getElementById('updateModalProgressBar');
        const progressPercent = document.getElementById('updateModalProgressPercent');
        const primaryBtnText = document.getElementById('btnUpdateModalPrimaryText');
        const primaryBtn = document.getElementById('btnUpdateModalPrimary');

        if (progressContainer) progressContainer.classList.remove('hidden');
        if (progressBar) progressBar.style.width = `${pct}%`;
        if (progressPercent) progressPercent.textContent = `${pct}%`;
        if (primaryBtnText) primaryBtnText.textContent = `Downloading... ${pct}%`;
        if (primaryBtn) primaryBtn.disabled = true;
      } else if (st === 'downloaded') {
        const ver = data.version ? `v${data.version}` : '';
        if (statusText) statusText.textContent = `Update ${ver} is ready to install!`;
        if (btnLabel) btnLabel.textContent = 'Restart & Install';
        if (spinner) spinner.classList.add('hidden');
        if (btn) {
          btn.disabled = false;
          btn.classList.remove('bg-white');
          btn.classList.add('bg-[#FFE600]');
        }

        // Update modal & search bar button
        showSearchBarUpdateButton(data.version);
        const progressContainer = document.getElementById('updateModalProgressContainer');
        const primaryBtnText = document.getElementById('btnUpdateModalPrimaryText');
        const primaryBtn = document.getElementById('btnUpdateModalPrimary');

        if (progressContainer) progressContainer.classList.add('hidden');
        if (primaryBtnText) primaryBtnText.textContent = 'Restart & Install Now';
        if (primaryBtn) {
          primaryBtn.disabled = false;
          primaryBtn.classList.remove('bg-[#FE8A5F]');
          primaryBtn.classList.add('bg-[#FFE600]');
        }
        showToast(`Update ${ver} ready! Click Restart to apply.`, ICONS.check);
      } else if (st === 'error') {
        if (statusText) statusText.textContent = 'Check failed (offline or server error)';
        if (btnLabel) btnLabel.textContent = 'Check for Updates';
        if (spinner) spinner.classList.add('hidden');
        if (btn) btn.disabled = false;
        if (data && data.isManual) {
          showToast('Could not reach update server. Check connection.', ICONS.error);
        }
      }
    }

    async function handleManualCheckUpdate() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }

      if (currentUpdateState === 'downloaded') {
        if (isElectron && window.electronAPI.restartAndInstallUpdate) {
          window.electronAPI.restartAndInstallUpdate();
        }
        return;
      }

      if (currentUpdateState === 'available' && availableUpdateInfo && availableUpdateInfo.hasUpdate) {
        openUpdateAvailableModal(availableUpdateInfo);
        return;
      }

      const statusText = document.getElementById('updateStatusText');
      const btn = document.getElementById('btnCheckUpdate');
      const btnLabel = document.getElementById('btnCheckUpdateLabel');
      const spinner = document.getElementById('updateSpinner');

      if (navigator.onLine === false) {
        if (statusText) statusText.textContent = 'Cannot check for updates while offline.';
        if (btnLabel) btnLabel.textContent = 'Check for Updates';
        if (spinner) spinner.classList.add('hidden');
        if (btn) btn.disabled = false;
        if (typeof SoundEngine !== 'undefined' && SoundEngine.playTrash) {
          SoundEngine.playTrash();
        }
        showToast('Cannot check updates while offline', ICONS.warning);
        return;
      }

      if (statusText) statusText.textContent = 'Checking GitHub for updates...';
      if (btnLabel) btnLabel.textContent = 'Checking...';
      if (spinner) spinner.classList.remove('hidden');
      if (btn) btn.disabled = true;

      if (!isElectron || !window.electronAPI.checkForUpdates) {
        setTimeout(() => {
          if (statusText) statusText.textContent = "You're on the latest version!";
          if (btnLabel) btnLabel.textContent = 'Check for Updates';
          if (spinner) spinner.classList.add('hidden');
          if (btn) btn.disabled = false;
          showToast("✓ IdeaDrop is up to date!", ICONS.check);
        }, 600);
        return;
      }

      try {
        const res = await window.electronAPI.checkForUpdates({ isManual: true });
        if (spinner) spinner.classList.add('hidden');
        if (btn) btn.disabled = false;

        if (res && res.success) {
          const currentV = res.currentVersion || appCurrentVersion || '2.0.1';
          const latestV = res.latestVersion || currentV;

          if (res.hasUpdate) {
            currentUpdateState = 'available';
            availableUpdateInfo = res;
            statusText.innerHTML = `New update <strong class="text-[#000A3A]">v${latestV}</strong> is available! (Current: v${currentV})`;
            btnLabel.textContent = 'Download Update';
            showSearchBarUpdateButton(latestV);
            openUpdateAvailableModal(res);
            showToast(`New update v${latestV} available!`, ICONS.check);
          } else {
            statusText.innerHTML = `You are on the latest version! (<strong class="text-[#000A3A]">v${currentV}</strong>) ✓`;
            btnLabel.textContent = 'Check for Updates';
            hideSearchBarUpdateButton();
            showToast(`IdeaDrop is up to date! (v${currentV})`, ICONS.check);
          }
        } else {
          statusText.textContent = 'Could not reach update server. Check connection.';
          btnLabel.textContent = 'Retry Check';
          showToast('Could not reach update server', ICONS.error);
        }
      } catch (err) {
        if (statusText) statusText.textContent = 'Update check failed';
        if (btnLabel) btnLabel.textContent = 'Retry Check';
        if (spinner) spinner.classList.add('hidden');
        if (btn) btn.disabled = false;
      }
    }



    // ========================================================