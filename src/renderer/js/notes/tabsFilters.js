// IdeaDrop - Tabs, Filters, & Search
    // ========================================================
    // TABS, FILTERS & MASCOT REMINDER NOTIFICATIONS
    // ========================================================
    function switchSidebarTab(tab) {
      currentTab = tab;

      const tabs = [
        { id: 'navHome', name: 'home', iconContainer: 'navHomeIconContainer', outline: ICONS.homeOutline, solid: ICONS.homeSolid },
        { id: 'navReview', name: 'review', iconContainer: 'navReviewIconContainer', outline: ICONS.bellOutline, solid: ICONS.bellSolid },
        { id: 'navArchive', name: 'archive', iconContainer: 'navArchiveIconContainer', outline: ICONS.bookmarkOutline, solid: ICONS.bookmarkSolid }
      ];

      tabs.forEach(t => {
        const btn = document.getElementById(t.id);
        const iconEl = document.getElementById(t.iconContainer);
        if (t.name === tab) {
          btn.className = "sidebar-tab-btn active-tab w-full flex items-center justify-between text-sm font-semibold text-[#000A3A]";
          if (iconEl) iconEl.innerHTML = t.solid;
        } else {
          btn.className = "sidebar-tab-btn w-full flex items-center justify-between text-sm font-medium text-[#6B696F]";
          if (iconEl) iconEl.innerHTML = t.outline;
        }
      });

      renderNotes();
      updateSidebarCounts();
    }

    function setFilter(tag) {
      currentFilterTag = tag;
      document.querySelectorAll('.filter-tag-btn').forEach(btn => {
        btn.classList.remove('active-tag');
      });
      const activeBtn = document.getElementById(`filter${tag}`) || event?.target;
      if (activeBtn && activeBtn.classList && activeBtn.classList.contains('filter-tag-btn')) {
        activeBtn.classList.add('active-tag');
      }
      renderNotes();
    }

    function handleSearch(val) {
      searchQuery = val.trim();
      const input = document.getElementById('searchInput');
      const clearBtn = document.getElementById('btnClearSearch');
      if (input) {
        if (searchQuery.length > 0) {
          input.classList.add('search-active');
          if (clearBtn) clearBtn.classList.remove('hidden');
        } else {
          input.classList.remove('search-active');
          if (clearBtn) clearBtn.classList.add('hidden');
        }
      }
      renderNotes();
    }

    function clearSearch() {
      const input = document.getElementById('searchInput');
      if (input) {
        input.value = '';
        handleSearch('');
        input.focus();
      }
    }

    function updateSidebarCounts() {
      // Calculate active due reminders only (not future scheduled notes)
      const dueNotes = notes.filter(n => typeof isNoteReminderDue === 'function' ? isNoteReminderDue(n) : false);
      const dueCount = dueNotes.length;

      // Subtle indicator dot on sidebar Reminders tab (single source of truth for due alert)
      const dueDot = document.getElementById('reviewDueDot');
      if (dueDot) {
        if (dueCount > 0) {
          dueDot.classList.remove('hidden');
          dueDot.title = `${dueCount} reminder${dueCount > 1 ? 's' : ''} due`;
        } else {
          dueDot.classList.add('hidden');
        }
      }
    }

    function getCustomTagsStorageKey() {
      if (currentUser && currentUser.id) {
        return 'ideadrop_custom_tags_' + currentUser.id;
      }
      return 'ideadrop_custom_tags_guest';
    }

    function saveCustomTag(tagName) {
      const clean = (tagName || '').trim().replace(/^#+/, '');
      if (!clean) return;
      try {
        const key = getCustomTagsStorageKey();
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        if (!list.includes(clean)) {
          list.push(clean);
          localStorage.setItem(key, JSON.stringify(list));
        }
      } catch (_) {}
    }

    function renderAllFilterChips() {
      const container = document.getElementById('filterChipsContainer');
      const plusBtn = document.getElementById('btnAddNewTag');
      const filterAllBtn = document.getElementById('filterAll');
      if (!container || !plusBtn) return;

      const existingCustom = container.querySelectorAll('.custom-tag-chip');
      existingCustom.forEach(btn => btn.remove());

      const allTags = getAllKnownTags();
      allTags.forEach(tag => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.id = `filter${tag}`;
        chip.setAttribute('data-tag', tag);
        chip.setAttribute('draggable', 'true');
        const isActive = (currentFilterTag.toLowerCase() === tag.toLowerCase());
        chip.className = `filter-tag-btn custom-tag-chip px-3.5 py-1 rounded-xl text-xs font-semibold text-[#000A3A] select-none cursor-pointer shrink-0 ${isActive ? 'active-tag' : ''}`;
        chip.textContent = tag;
        
        chip.onclick = (e) => {
          if (isTagDraggingJustFinished) return;
          setFilter(tag);
        };

        chip.ondragstart = (e) => handleTagDragStart(e, tag);
        chip.ondragover = (e) => handleTagDragOver(e, tag);
        chip.ondragenter = (e) => handleTagDragEnter(e, tag);
        chip.ondragleave = (e) => handleTagDragLeave(e, tag);
        chip.ondrop = (e) => handleTagDrop(e, tag);
        chip.ondragend = (e) => handleTagDragEnd(e);

        container.insertBefore(chip, plusBtn);
      });

      if (!container.dataset.wheelBound) {
        container.dataset.wheelBound = 'true';
        container.addEventListener('wheel', (e) => {
          if (e.deltaY !== 0) {
            container.scrollLeft += e.deltaY;
            e.preventDefault();
          }
        }, { passive: false });
      }

      if (filterAllBtn) {
        if (currentFilterTag === 'All') {
          filterAllBtn.classList.add('active-tag');
        } else {
          filterAllBtn.classList.remove('active-tag');
        }
      }
    }

    function handleTagDragStart(e, tag) {
      draggedTagName = tag;
      e.dataTransfer.effectAllowed = 'copyMove';
      e.dataTransfer.setData('text/plain', tag);
      const chip = document.getElementById(`filter${tag}`) || e.currentTarget;
      setTimeout(() => {
        if (chip) chip.classList.add('dragging-tag');
      }, 0);
      activateTagTrashBasket(tag);
    }

    function handleTagDragOver(e, tag) {
      if (!draggedTagName || draggedTagName.toLowerCase() === tag.toLowerCase()) return;
      if (e.preventDefault) e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      return false;
    }

    function handleTagDragEnter(e, tag) {
      if (!draggedTagName || draggedTagName.toLowerCase() === tag.toLowerCase()) return;
      const chip = document.getElementById(`filter${tag}`) || e.currentTarget;
      if (chip && !chip.classList.contains('dragging-tag')) {
        chip.classList.add('tag-reorder-target');
      }
    }

    function handleTagDragLeave(e, tag) {
      const chip = document.getElementById(`filter${tag}`) || e.currentTarget;
      if (chip && (!e.relatedTarget || !chip.contains(e.relatedTarget))) {
        chip.classList.remove('tag-reorder-target');
      }
    }

    function handleTagDrop(e, targetTag) {
      if (e.stopPropagation) e.stopPropagation();
      if (e.preventDefault) e.preventDefault();

      document.querySelectorAll('.tag-reorder-target').forEach(el => el.classList.remove('tag-reorder-target'));

      if (!draggedTagName || draggedTagName.toLowerCase() === targetTag.toLowerCase()) {
        return false;
      }

      const allTags = getAllKnownTags();
      const fromIdx = allTags.findIndex(t => t.toLowerCase() === draggedTagName.toLowerCase());
      const toIdx = allTags.findIndex(t => t.toLowerCase() === targetTag.toLowerCase());

      if (fromIdx !== -1 && toIdx !== -1) {
        const [moved] = allTags.splice(fromIdx, 1);
        allTags.splice(toIdx, 0, moved);
        try {
          const key = getCustomTagsStorageKey();
          localStorage.setItem(key, JSON.stringify(allTags));
        } catch (_) {}
        SoundEngine.playPop?.();
        renderAllFilterChips();
        showToast(`Reordered #${moved}`, ICONS.check);
      }
      return false;
    }

    function handleTagDragEnd(e) {
      draggedTagName = null;
      document.querySelectorAll('.dragging-tag').forEach(el => el.classList.remove('dragging-tag'));
      document.querySelectorAll('.tag-reorder-target').forEach(el => el.classList.remove('tag-reorder-target'));
      document.querySelectorAll('.tag-over-note-indicator').forEach(el => el.classList.remove('tag-over-note-indicator'));
      deactivateTagTrashBasket();
      isTagDraggingJustFinished = true;
      setTimeout(() => {
        isTagDraggingJustFinished = false;
      }, 120);
    }

    let currentBasketType = null; // 'tag' | 'note'
    let currentBasketItem = null;

    function activateTrashBasket(type, item) {
      currentBasketType = type;
      currentBasketItem = item;
      const btn = document.getElementById('btnEditTags');
      if (!btn) return;
      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = btn.innerHTML;
        btn.dataset.originalClass = btn.className;
      }
      btn.className = "px-3 py-1 text-xs font-bold bg-[#FF4D4D] text-white border-2 border-[#000A3A] rounded-xl flex items-center gap-1.5 flex-shrink-0 shadow-[2px_2px_0px_#000A3A] transition-all animate-pulse scale-105";
      btn.innerHTML = `
        <svg class="pointer-events-none" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
        <span class="pointer-events-none">Drop to Delete</span>
      `;
      btn.ondragover = (e) => {
        if (draggedTagName || draggedNoteId) {
          if (e.preventDefault) e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          btn.classList.add('scale-110', 'bg-red-600');
          return false;
        }
      };
      btn.ondragleave = (e) => {
        if (!e.relatedTarget || !btn.contains(e.relatedTarget)) {
          btn.classList.remove('scale-110', 'bg-red-600');
        }
      };
      btn.ondrop = (e) => {
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        btn.classList.remove('scale-110', 'bg-red-600');
        const dropType = currentBasketType;
        const dropItem = currentBasketItem;
        deactivateTrashBasket();
        if (dropType === 'tag') {
          handleTagDragEnd(e);
          if (dropItem) {
            setTimeout(() => {
              confirmDeleteCustomTag(dropItem);
            }, 30);
          }
        } else if (dropType === 'note') {
          handleDragEnd(e);
          if (dropItem) {
            setTimeout(() => {
              confirmDeleteNote(dropItem);
            }, 30);
          }
        }
        return false;
      };
    }

    function deactivateTrashBasket() {
      currentBasketType = null;
      currentBasketItem = null;
      const btn = document.getElementById('btnEditTags');
      if (!btn) return;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
        btn.className = btn.dataset.originalClass;
        delete btn.dataset.originalHtml;
        delete btn.dataset.originalClass;
      }
      btn.ondragover = null;
      btn.ondragleave = null;
      btn.ondrop = null;
    }

    function activateTagTrashBasket(tag) {
      activateTrashBasket('tag', tag);
    }

    function deactivateTagTrashBasket() {
      deactivateTrashBasket();
    }

    function confirmDeleteNote(noteId) {
      const note = notes.find(n => n.id === noteId);
      if (!note) return;
      const titlePreview = (note.title || 'Untitled Note').trim();
      const truncated = titlePreview.length > 40 ? titlePreview.substring(0, 40) + '...' : titlePreview;

      showCustomConfirm({
        title: "Delete this note?",
        message: `Are you sure you want to permanently delete "${truncated}"? This action cannot be undone.`,
        confirmText: "Delete Note",
        confirmColor: "neo-btn-danger",
        iconType: "trash",
        onConfirm: () => {
          notes = notes.filter(n => n.id !== noteId);
          if (isElectron && window.electronAPI.deleteNote) {
            if (!navigator.onLine) {
              updateSyncStatusUI('offline', 'Network offline - changes saved locally');
            } else {
              updateSyncStatusUI('syncing', 'Deleting from cloud...');
            }
            window.electronAPI.deleteNote(noteId);
          } else {
            persistNotes();
          }
          renderNotes();
          updateSidebarCounts();
          if (currentDetailNoteId === noteId) {
            closeNoteDetailModal(true);
          }
          SoundEngine.playDelete();
          showToast("Note deleted.", ICONS.trash);
        }
      });
    }

    function confirmDeleteCustomTag(tagName, event) {
      if (event) {
        event.stopPropagation();
        event.preventDefault();
      }
      const clean = (tagName || '').trim().replace(/^#+/, '');
      if (!clean) return;

      const editTagsModal = document.getElementById('editTagsModal');
      const wasEditTagsOpen = editTagsModal && !editTagsModal.classList.contains('hidden');
      if (wasEditTagsOpen && typeof switchToDeleteTagView === 'function') {
        switchToDeleteTagView(clean, event);
        return;
      }

      const notesCount = (typeof notes !== 'undefined' && Array.isArray(notes))
        ? notes.filter(n => getNoteTags(n).some(t => t.toLowerCase() === clean.toLowerCase())).length
        : 0;
      const countMsg = notesCount > 0 ? ` (${notesCount} note${notesCount > 1 ? 's' : ''} will be untagged)` : '';

      showCustomConfirm({
        title: `Delete #${clean}?`,
        message: `Are you sure you want to remove "#${clean}"?${countMsg}`,
        confirmText: "Delete Tag",
        confirmColor: "neo-btn-danger",
        iconType: "trash",
        onConfirm: () => {
          deleteCustomTag(clean);
        }
      });
    }

    function deleteCustomTag(clean) {
      try {
        const key = getCustomTagsStorageKey();
        let list = JSON.parse(localStorage.getItem(key) || '[]');
        list = list.filter(t => t.toLowerCase() !== clean.toLowerCase());
        localStorage.setItem(key, JSON.stringify(list));
      } catch (_) {}

      // Untag any notes with this tag
      let updatedAny = false;
      if (Array.isArray(notes)) {
        notes.forEach(n => {
          const currentTags = getNoteTags(n);
          if (currentTags.some(t => t.toLowerCase() === clean.toLowerCase())) {
            const remaining = currentTags.filter(t => t.toLowerCase() !== clean.toLowerCase());
            setNoteTags(n, remaining);
            updatedAny = true;
          }
        });
      }
      if (updatedAny) {
        persistNotes();
      }

      // If current filter was this tag, reset to All
      if (currentFilterTag.toLowerCase() === clean.toLowerCase()) {
        currentFilterTag = 'All';
      }

      // If note detail modal is open with this tag, remove it from selectedDetailTags
      if (Array.isArray(selectedDetailTags)) {
        selectedDetailTags = selectedDetailTags.filter(t => t.toLowerCase() !== clean.toLowerCase());
        updateNoteDetailModalTagsUi();
      }

      renderAllFilterChips();
      renderNotes();
      renderNoteDetailTags(selectedDetailTags);
      renderEditTagsList();
      SoundEngine.playDelete();
      showToast(`Tag #${clean} deleted`, ICONS.trash);
    }

    // ========================================================
