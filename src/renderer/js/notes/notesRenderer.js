// IdeaDrop - Notes Render Engine
    // RENDER SYSTEM (EXACT TO FIGMA REFERENCE)
    // ========================================================
    function renderNotes() {
      const pinnedListEl = document.getElementById('pinnedNotesList');
      const streamListEl = document.getElementById('streamNotesList');
      const pinnedWrapper = document.getElementById('pinnedSectionWrapper');
      const emptyStateEl = document.getElementById('emptyFeedState');
      const emptyTitle = document.getElementById('emptyStateTitle');
      const emptyDesc = document.getElementById('emptyStateDesc');

      pinnedListEl.innerHTML = '';
      streamListEl.innerHTML = '';

      const filtered = getFilteredNotes();

      // Update contextual empty state messages
      if (currentTab === 'review') {
        if (emptyTitle) emptyTitle.innerText = "No pending reminders!";
        if (emptyDesc) emptyDesc.innerText = "No notes currently need attention. New captures and scheduled reminders will appear here.";
      } else if (currentTab === 'archive') {
        if (emptyTitle) emptyTitle.innerText = "Archive is empty";
        if (emptyDesc) emptyDesc.innerText = "Notes you bookmark / archive will be stored here safely.";
      } else {
        if (emptyTitle) emptyTitle.innerText = "All caught up!";
        if (emptyDesc) emptyDesc.innerText = "No notes in this view. Use the bottom bar to capture a quick thought!";
      }

      // When in Reminders tab, prioritize due notes at the very top, then upcoming by time!
      const sortNotesForReview = (a, b) => {
        const aDue = typeof isNoteReminderDue === 'function' && isNoteReminderDue(a);
        const bDue = typeof isNoteReminderDue === 'function' && isNoteReminderDue(b);
        if (aDue && !bDue) return -1;
        if (!aDue && bDue) return 1;
        const aTs = a.reminderTimestamp ? Number(a.reminderTimestamp) : (a.autoReminderTimestamp ? Number(a.autoReminderTimestamp) : Infinity);
        const bTs = b.reminderTimestamp ? Number(b.reminderTimestamp) : (b.autoReminderTimestamp ? Number(b.autoReminderTimestamp) : Infinity);
        if (aTs !== Infinity || bTs !== Infinity) {
          if (aTs !== bTs) return aTs - bTs;
        }
        return b.id - a.id;
      };

      // Split into Pinned vs Stream across ALL tabs
      const pinnedNotes = filtered
        .filter(n => n.pinned)
        .sort((a, b) => {
          if (currentTab === 'review') return sortNotesForReview(a, b);
          if (a.order != null && b.order != null) return a.order - b.order;
          if (a.order != null) return -1;
          if (b.order != null) return 1;
          return b.id - a.id;
        });

      const streamNotes = filtered
        .filter(n => !n.pinned)
        .sort((a, b) => {
          if (currentTab === 'review') return sortNotesForReview(a, b);
          if (a.streamOrder != null && b.streamOrder != null) return a.streamOrder - b.streamOrder;
          if (a.streamOrder != null) return -1;
          if (b.streamOrder != null) return 1;
          return b.id - a.id;
        });

      // Render Pinned Section across ALL tabs whenever pinned notes exist
      if (pinnedNotes.length > 0) {
        pinnedWrapper.classList.remove('hidden');
        pinnedNotes.forEach(note => {
          pinnedListEl.appendChild(createNoteCardElement(note, true));
        });
      } else {
        pinnedWrapper.classList.add('hidden');
      }

      // Render Stream Section
      if (streamNotes.length > 0) {
        emptyStateEl.classList.add('hidden');
        streamNotes.forEach(note => {
          streamListEl.appendChild(createNoteCardElement(note, false));
        });
      } else if (pinnedNotes.length === 0) {
        emptyStateEl.classList.remove('hidden');
      } else {
        emptyStateEl.classList.add('hidden');
      }

      updateSidebarCounts();
      updateViewModeUI();
    }

    // View Mode UI Switcher (Grid: 2 cards side by side, List: 1 card full width)
    function updateViewModeUI() {
      const pinnedListEl = document.getElementById('pinnedNotesList');
      const streamListEl = document.getElementById('streamNotesList');
      const btnGrid = document.getElementById('btnViewGrid');
      const btnList = document.getElementById('btnViewList');
      const notesContainer = document.getElementById('notesContainer');

      const isNarrow = (notesContainer && notesContainer.clientWidth > 0)
        ? (notesContainer.clientWidth < 620)
        : (window.innerWidth < 900);

      if (currentViewMode === 'grid') {
        const gridClass = isNarrow ? 'notes-list-1col' : 'notes-grid-2col';
        if (pinnedListEl) pinnedListEl.className = gridClass;
        if (streamListEl) streamListEl.className = gridClass;
        if (btnGrid) {
          btnGrid.classList.add('bg-[#C9C9FD]', 'neo-border-pill', 'text-[#000A3A]');
          btnGrid.classList.remove('text-[#6B696F]');
        }
        if (btnList) {
          btnList.classList.remove('bg-[#C9C9FD]', 'neo-border-pill', 'text-[#000A3A]');
          btnList.classList.add('text-[#6B696F]');
        }
      } else {
        if (pinnedListEl) pinnedListEl.className = 'notes-list-1col';
        if (streamListEl) streamListEl.className = 'notes-list-1col';
        if (btnList) {
          btnList.classList.add('bg-[#C9C9FD]', 'neo-border-pill', 'text-[#000A3A]');
          btnList.classList.remove('text-[#6B696F]');
        }
        if (btnGrid) {
          btnGrid.classList.remove('bg-[#C9C9FD]', 'neo-border-pill', 'text-[#000A3A]');
          btnGrid.classList.add('text-[#6B696F]');
        }
      }
    }

    function setViewMode(mode) {
      currentViewMode = mode;
      localStorage.setItem('ideadrop_view_mode', mode);
      updateViewModeUI();
    }

    // Helper: Create Note Card DOM Element (Matching media_1790612765138.png)
    let isCardDragging = false;

    function createNoteCardElement(note, isPinned) {
      const card = document.createElement('div');
      card.id = `note-card-${note.id}`;

      const reminderStatus = typeof getNoteReminderStatus === 'function' ? getNoteReminderStatus(note) : null;
      const isDue = reminderStatus ? reminderStatus.isDue : (typeof isNoteReminderDue === 'function' && isNoteReminderDue(note));
      const isReviewTab = (currentTab === 'review');

      if (isDue) {
        card.setAttribute('data-reminder-due', 'true');
      }

      // Standardized note card container across all tabs
      card.className = `note-card relative neo-border-card rounded-2xl p-4 select-none cursor-pointer transition-all duration-150 flex flex-col justify-between h-full w-full max-w-full overflow-hidden`;
      
      // Card click opens detail modal (unless clicking an action button or actively dragging)
      card.onclick = (e) => {
        if (isCardDragging) return;
        if (e.target.closest('button') || e.target.closest('input')) return;
        openNoteDetailModal(note.id);
      };

      // Enable HTML5 Drag-and-Drop for all cards (pinned among pinned, unpinned among unpinned)
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', (e) => handleDragStart(e, note.id, isPinned));
      card.addEventListener('dragover', (e) => handleDragOver(e, note.id, isPinned));
      card.addEventListener('dragenter', (e) => handleDragEnter(e, note.id, isPinned));
      card.addEventListener('dragleave', (e) => handleDragLeave(e, note.id, isPinned));
      card.addEventListener('drop', (e) => handleDrop(e, note.id, isPinned));
      card.addEventListener('dragend', (e) => handleDragEnd(e));

      // Determine icons based on states
      const isReminderActive = isNoteReminderActive(note);
      const bellSvg = (isReminderActive || isDue) ? ICONS.bellSolid : ICONS.bellOutline;
      const pinSvg = note.pinned ? ICONS.pinSolid : ICONS.pinOutline;
      const bookmarkSvg = note.archived ? ICONS.bookmarkSolid : ICONS.bookmarkOutline;
      const bellTitle = isDue 
        ? 'Reminder is Due! Click to manage' 
        : (isReminderActive ? 'Reminder: ' + note.reminder : 'Set Reminder');

      // Drag affordance grip icon visible on all cards
      const dragGripHtml = `
        <div class="cursor-grab active:cursor-grabbing text-[#6B696F]/40 hover:text-[#000A3A] px-1 flex items-center justify-center rounded" title="Drag to reorder">
          ${ICONS.dragGrip}
        </div>
      `;

      // Reminder action bottom section for cards in the Reminders tab
      let reminderActionBottomHtml = '';
      if (isReviewTab) {
        if (isDue) {
          // Due reminder: prominent action button with Level 1 hover shadow
          reminderActionBottomHtml = `
            <div class="flex items-center justify-between mt-2.5 pt-2 border-t border-[#000A3A]/10">
              <span class="text-[11px] font-medium text-[#6B696F] flex items-center gap-1.5 truncate max-w-[200px]" title="${escapeHtml(reminderStatus?.label || 'Reminder due')}">
                <span class="w-2 h-2 rounded-full bg-[#FE8A5F] border border-[#000A3A] inline-block animate-pulse shrink-0"></span>
                <span class="truncate">${escapeHtml(reminderStatus?.timeText || 'Reminder due')}</span>
              </span>
              <button onclick="clearNoteReminder(${note.id}, event)" title="Done" class="px-3.5 py-1 bg-[#FE8A5F] hover:bg-[#ff9c74] text-[#000A3A] font-bold text-xs rounded-xl border border-[#000A3A] shadow-none hover:shadow-[1.5px_1.5px_0px_#000A3A] hover:translate-x-[-1px] hover:translate-y-[-1px] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer">
                <span>Done</span>
              </button>
            </div>
          `;
        } else {
          // Future scheduled reminder: calm display with lightweight cancel option
          const scheduledLabel = reminderStatus?.timeText || 'Scheduled';
          reminderActionBottomHtml = `
            <div class="flex items-center justify-between mt-2.5 pt-2 border-t border-[#000A3A]/10">
              <span class="text-[11px] font-medium text-[#6B696F] flex items-center gap-1.5 truncate max-w-[200px]" title="${escapeHtml(reminderStatus?.label || 'Scheduled')}">
                <svg class="w-3.5 h-3.5 text-[#6B696F] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                <span class="truncate">Scheduled: ${escapeHtml(scheduledLabel)}</span>
              </span>
              <button onclick="clearNoteReminder(${note.id}, event)" title="Cancel scheduled reminder" class="px-3 py-1 bg-white hover:bg-zinc-100 text-[#000A3A] font-semibold text-xs rounded-xl border border-[#000A3A] shadow-none hover:shadow-[1.5px_1.5px_0px_#000A3A] hover:translate-x-[-1px] hover:translate-y-[-1px] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer">
                <span>Cancel</span>
              </button>
            </div>
          `;
        }
      }

      // Unified Single Status Badge (Due, Scheduled, Review)
      let reviewBadgeHtml = '';
      if (isDue) {
        reviewBadgeHtml = `
          <span class="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FFE600] text-[#000A3A] border border-[#000A3A] rounded-lg text-[10px] font-bold uppercase tracking-wider shrink-0" title="Due Reminder">
            <svg class="w-2.5 h-2.5 fill-current" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
            <span>Due</span>
          </span>
        `;
      } else if (isReviewTab && reminderStatus?.isScheduled) {
        reviewBadgeHtml = `
          <span class="inline-flex items-center gap-1 px-2 py-0.5 bg-[#000A3A]/[0.08] text-[#000A3A] border border-[#000A3A]/25 rounded-lg text-[10px] font-semibold tracking-wide shrink-0" title="${escapeHtml(reminderStatus?.label || 'Scheduled')}">
            <svg class="w-2.5 h-2.5 text-[#000A3A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            <span>${escapeHtml(reminderStatus?.timeText || 'Scheduled')}</span>
          </span>
        `;
      } else if (note.needsReview) {
        reviewBadgeHtml = `
          <span class="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FE8A5F] text-[#000A3A] border border-[#000A3A] rounded-lg text-[10px] font-bold uppercase tracking-wider shrink-0" title="Needs Review">
            <svg class="w-2.5 h-2.5 fill-current" viewBox="64 20 24 24"><path d="M84.2502 39.5002C84.6644 39.5002 85.0002 39.836 85.0002 40.2502C85.0002 40.6644 84.6644 41.0002 84.2502 41.0002H75.5002C75.0859 41.0002 74.7502 40.6644 74.7502 40.2502C74.7502 39.836 75.0859 39.5002 75.5002 39.5002H84.2502ZM76.8556 26.2405C77.3241 27.1223 78.0133 28.236 78.8888 29.1116C79.7643 29.9871 80.8781 30.6763 81.7599 31.1448L76.0597 36.844C75.7061 37.1976 75.2472 37.4276 74.7521 37.4983L71.3195 37.9885C70.5569 38.0973 69.9031 37.4435 70.0119 36.6809L70.5021 33.2483C70.5728 32.7532 70.8028 32.2943 71.1564 31.9407L76.8556 26.2405ZM79.4191 23.677C80.3219 22.7744 81.7859 22.7743 82.6886 23.677L84.3234 25.3118C85.2261 26.2145 85.226 27.6785 84.3234 28.5813L82.8742 30.0305C82.7604 29.9742 82.6399 29.9132 82.5158 29.8479C81.6804 29.4081 80.6892 28.7908 79.9494 28.051C79.2096 27.3112 78.5923 26.32 78.1525 25.4846C78.0872 25.3605 78.0262 25.24 77.9699 25.1262L79.4191 23.677Z"/></svg>
            <span>Review</span>
          </span>
        `;
      }

      // Tag Badges: Strictly single-row with identical "+N" badge (no hover popup)
      const noteTags = getNoteTags(note);
      let maxVisibleTags = reviewBadgeHtml ? 1 : 2;
      if (!reviewBadgeHtml && noteTags.length >= 3) {
        const first3Len = noteTags.slice(0, 3).reduce((sum, t) => sum + t.length, 0);
        if (first3Len <= 14) {
          maxVisibleTags = 3;
        }
      }

      const visibleTags = noteTags.slice(0, maxVisibleTags);
      const remainingTags = noteTags.slice(maxVisibleTags);

      const visibleTagsHtml = visibleTags.map(tag => `
        <span class="px-2 py-0.5 bg-[#C9C9FD] border border-[#000A3A] rounded-lg text-[11px] font-semibold text-[#000A3A] truncate max-w-[85px] shrink-0 select-none" title="#${escapeHtml(tag)}">
          #${escapeHtml(tag)}
        </span>
      `).join('');

      let moreTagsHtml = '';
      if (remainingTags.length > 0) {
        const moreTooltip = remainingTags.map(t => '#' + t).join(', ');
        moreTagsHtml = `
          <span class="px-2 py-0.5 bg-[#C9C9FD] border border-[#000A3A] rounded-lg text-[11px] font-semibold text-[#000A3A] shrink-0 select-none cursor-default" title="${escapeHtml(moreTooltip)}">
            +${remainingTags.length}
          </span>
        `;
      }

      const tagBadgeHtml = (noteTags.length > 0) ? `${visibleTagsHtml}${moreTagsHtml}` : '';

      card.innerHTML = `
        <div class="flex-1 flex flex-col">
          <div class="flex items-start justify-between gap-2 mb-2 min-w-0">
            <!-- Review Badge, Tag & Timestamp (Strictly single-row flex-nowrap) -->
            <div class="flex items-center gap-1.5 flex-nowrap min-w-0 flex-1 overflow-hidden">
              ${reviewBadgeHtml}
              ${tagBadgeHtml}
              <span class="text-xs text-[#6B696F] font-normal note-time-label truncate shrink min-w-0 select-none" data-note-id="${note.id}">${escapeHtml(getNoteTimeDisplay(note))}</span>
            </div>

            <!-- Card Actions (Drag Grip, Bell, Pin, Bookmark) -->
            <div class="flex items-center gap-1 text-[#000A3A] flex-shrink-0">
              ${dragGripHtml}
              <!-- 1. BELL (Reminder) -->
              <button onclick="openReminderModal(${note.id}, event)" title="${bellTitle}" class="w-7 h-7 rounded hover:bg-black/5 flex items-center justify-center transition neo-btn">
                ${bellSvg}
              </button>

              <!-- 2. PIN -->
              <button onclick="togglePinNote(${note.id}, event)" title="${note.pinned ? 'Unpin Note' : 'Pin to Top'}" class="w-7 h-7 rounded hover:bg-black/5 flex items-center justify-center transition neo-btn">
                ${pinSvg}
              </button>

              <!-- 3. BOOKMARK (Archive Action) -->
              <button onclick="${note.archived ? `unarchiveNote(${note.id}, event)` : `archiveNote(${note.id}, event)`}" title="${note.archived ? 'Restore Note' : 'Archive Note'}" class="w-7 h-7 rounded hover:bg-black/5 flex items-center justify-center transition neo-btn">
                ${bookmarkSvg}
              </button>
            </div>
          </div>

          <!-- Note Title & Excerpt (Strict 2 lines max excerpt) -->
          <h3 class="font-semibold text-[15px] text-[#000A3A] tracking-tight leading-snug line-clamp-2" dir="auto" title="${escapeHtml(note.title)}">
            ${escapeHtml(note.title)}
          </h3>
          ${(note.excerpt && note.excerpt.trim() && note.excerpt.trim() !== note.title.trim()) ? `
            <div class="note-card-excerpt mt-1.5 overflow-hidden max-h-[54px] text-xs font-normal" dir="auto">
              ${(typeof SmartInputEngine !== 'undefined' && (note.excerpt.includes('☐') || note.excerpt.includes('☑') || /\[[ x]\]/i.test(note.excerpt)))
                ? SmartInputEngine.renderFormattedNoteContent(note.excerpt, { noteId: note.id, maxLines: 2, isCard: true })
                : `<p class="text-xs text-[#6B696F] leading-snug line-clamp-2" title="${escapeHtml(note.excerpt)}">${escapeHtml(note.excerpt)}</p>`
              }
            </div>
          ` : ''}
        </div>

        <!-- Bottom Action for Reminders Tab -->
        ${reminderActionBottomHtml}
      `;

      return card;
    }

    // ========================================================