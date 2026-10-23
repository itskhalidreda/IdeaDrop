// IdeaDrop - Tags Management Modal
    // EDIT TAGS, CREATE NEW TAG & DELETE CONFIRMATION (IN-FRAME SWIPE WITH FADE)
    // ========================================================
    let tagModalOpenedFromEditTags = false;
    let tagModalSavedFromNoteDetail = false;
    let tagPendingDeletion = null;

    function switchToNewTagView() {
      tagModalOpenedFromEditTags = true;
      tagPendingDeletion = null;
      const viewEdit = document.getElementById('tagViewEdit');
      const viewNew = document.getElementById('tagViewNew');
      const viewDelete = document.getElementById('tagViewDelete');
      const input = document.getElementById('newTagNameInput');
      if (!viewEdit || !viewNew) return;
      if (viewDelete) viewDelete.classList.add('hidden');

      viewEdit.classList.remove('tag-view-swipe-in-left', 'tag-view-swipe-in-right', 'tag-view-swipe-out-right');
      viewEdit.classList.add('tag-view-swipe-out-left');

      setTimeout(() => {
        viewEdit.classList.add('hidden');
        viewEdit.classList.remove('tag-view-swipe-out-left');

        viewNew.classList.remove('hidden', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left');
        viewNew.classList.add('tag-view-swipe-in-right');

        if (input) {
          input.value = '';
          setTimeout(() => input.focus(), 60);
        }
      }, 140);
    }

    function switchToEditTagsView() {
      tagModalOpenedFromEditTags = false;
      tagPendingDeletion = null;
      const viewEdit = document.getElementById('tagViewEdit');
      const viewNew = document.getElementById('tagViewNew');
      const viewDelete = document.getElementById('tagViewDelete');
      if (!viewEdit || !viewNew) return;
      if (viewDelete) viewDelete.classList.add('hidden');

      renderEditTagsList();

      viewNew.classList.remove('tag-view-swipe-in-left', 'tag-view-swipe-in-right', 'tag-view-swipe-out-left');
      viewNew.classList.add('tag-view-swipe-out-right');

      setTimeout(() => {
        viewNew.classList.add('hidden');
        viewNew.classList.remove('tag-view-swipe-out-right');

        viewEdit.classList.remove('hidden', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-right');
        viewEdit.classList.add('tag-view-swipe-in-left');
      }, 140);
    }

    function switchToDeleteTagView(tagName, event) {
      if (event) {
        event.stopPropagation();
        event.preventDefault();
      }
      const clean = (tagName || '').trim().replace(/^#+/, '');
      if (!clean) return;

      tagPendingDeletion = clean;
      const viewEdit = document.getElementById('tagViewEdit');
      const viewDelete = document.getElementById('tagViewDelete');
      const titleEl = document.getElementById('deleteTagConfirmTitle');
      const msgEl = document.getElementById('deleteTagConfirmMsg');
      const btnEl = document.getElementById('deleteTagConfirmBtn');
      if (!viewEdit || !viewDelete) return;

      if (titleEl) titleEl.innerText = `Delete #${clean}?`;
      if (btnEl) btnEl.innerText = 'Delete Tag';
      if (msgEl) {
        const notesCount = (typeof notes !== 'undefined' && Array.isArray(notes))
          ? notes.filter(n => getNoteTags(n).some(t => t.toLowerCase() === clean.toLowerCase())).length
          : 0;
        msgEl.innerText = notesCount > 0 
          ? `Are you sure you want to remove "#${clean}"? (${notesCount} note${notesCount > 1 ? 's' : ''} will be untagged)`
          : `Are you sure you want to remove "#${clean}"? This action cannot be undone.`;
      }

      viewEdit.classList.remove('tag-view-swipe-in-left', 'tag-view-swipe-in-right', 'tag-view-swipe-out-right');
      viewEdit.classList.add('tag-view-swipe-out-left');

      setTimeout(() => {
        viewEdit.classList.add('hidden');
        viewEdit.classList.remove('tag-view-swipe-out-left');

        viewDelete.classList.remove('hidden', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left');
        viewDelete.classList.add('tag-view-swipe-in-right');
      }, 140);
    }

    function cancelDeleteTagView() {
      const viewEdit = document.getElementById('tagViewEdit');
      const viewDelete = document.getElementById('tagViewDelete');
      if (!viewEdit || !viewDelete) return;

      tagPendingDeletion = null;

      viewDelete.classList.remove('tag-view-swipe-in-left', 'tag-view-swipe-in-right', 'tag-view-swipe-out-left');
      viewDelete.classList.add('tag-view-swipe-out-right');

      setTimeout(() => {
        viewDelete.classList.add('hidden');
        viewDelete.classList.remove('tag-view-swipe-out-right');

        viewEdit.classList.remove('hidden', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-right');
        viewEdit.classList.add('tag-view-swipe-in-left');
      }, 140);
    }

    function executeDeleteTagInModal() {
      if (!tagPendingDeletion) {
        cancelDeleteTagView();
        return;
      }
      const tagToDelete = tagPendingDeletion;
      tagPendingDeletion = null;

      if (typeof deleteCustomTag === 'function') {
        deleteCustomTag(tagToDelete);
      }
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playDelete) {
        SoundEngine.playDelete();
      } else if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      showToast(`Tag #${tagToDelete} deleted`, ICONS.check);

      const viewEdit = document.getElementById('tagViewEdit');
      const viewDelete = document.getElementById('tagViewDelete');
      if (!viewEdit || !viewDelete) return;

      renderEditTagsList();

      viewDelete.classList.remove('tag-view-swipe-in-left', 'tag-view-swipe-in-right', 'tag-view-swipe-out-left');
      viewDelete.classList.add('tag-view-swipe-out-right');

      setTimeout(() => {
        viewDelete.classList.add('hidden');
        viewDelete.classList.remove('tag-view-swipe-out-right');

        viewEdit.classList.remove('hidden', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-right');
        viewEdit.classList.add('tag-view-swipe-in-left');
      }, 140);
    }

    function cancelOrCloseNewTagView() {
      if (tagModalOpenedFromEditTags) {
        switchToEditTagsView();
      } else {
        closeEditTagsModal();
      }
    }

    function handleTagModalBackdropClick() {
      const viewDelete = document.getElementById('tagViewDelete');
      if (viewDelete && !viewDelete.classList.contains('hidden')) {
        cancelDeleteTagView();
        return;
      }
      if (tagModalOpenedFromEditTags) {
        switchToEditTagsView();
      } else {
        closeEditTagsModal();
      }
    }

    function openEditTagsModal(fromNoteDetail = false) {
      const modal = document.getElementById('editTagsModal');
      const viewEdit = document.getElementById('tagViewEdit');
      const viewNew = document.getElementById('tagViewNew');
      const viewDelete = document.getElementById('tagViewDelete');
      if (!modal) return;

      tagModalOpenedFromEditTags = false;
      tagPendingDeletion = null;
      tagModalSavedFromNoteDetail = fromNoteDetail;

      if (viewNew) {
        viewNew.classList.add('hidden');
        viewNew.classList.remove('tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left', 'tag-view-swipe-in-right');
      }
      if (viewDelete) {
        viewDelete.classList.add('hidden');
        viewDelete.classList.remove('tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left', 'tag-view-swipe-in-right');
      }
      if (viewEdit) {
        viewEdit.classList.remove('hidden', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left', 'tag-view-swipe-in-right');
      }

      const backBtn = document.getElementById('btnBackToNoteFromTags');
      if (backBtn) {
        if (fromNoteDetail && window.pendingNoteEditCache) {
          backBtn.classList.remove('hidden');
        } else {
          backBtn.classList.add('hidden');
        }
      }

      modal.classList.remove('hidden');
      updateModalOpenState();
      renderEditTagsList();
    }

    function closeEditTagsModal() {
      const viewDelete = document.getElementById('tagViewDelete');
      if (viewDelete && !viewDelete.classList.contains('hidden')) {
        cancelDeleteTagView();
        return;
      }
      tagModalOpenedFromEditTags = false;
      tagPendingDeletion = null;
      const dummyNew = document.getElementById('newTagModal');
      if (dummyNew) dummyNew.classList.add('hidden');

      if (window.pendingNoteEditCache) {
        if (window.pendingNoteEditCache.isDirty) {
          if (typeof promptUnsavedNoteChanges === 'function') {
            promptUnsavedNoteChanges(
              // Discard: discard pending note edits and close modal
              () => {
                window.pendingNoteEditCache = null;
                const modal = document.getElementById('editTagsModal');
                if (modal) modal.classList.add('hidden');
                updateModalOpenState();
              },
              // Save: save pending note edits and close modal
              () => {
                if (typeof saveCachedNoteChanges === 'function') {
                  saveCachedNoteChanges();
                }
                window.pendingNoteEditCache = null;
                const modal = document.getElementById('editTagsModal');
                if (modal) modal.classList.add('hidden');
                updateModalOpenState();
              },
              // Keep Editing: return to Note Detail modal with all pending changes intact
              () => {
                if (typeof returnToNoteDetailFromTagsModal === 'function') {
                  returnToNoteDetailFromTagsModal();
                }
              }
            );
            return;
          }
        } else {
          if (typeof returnToNoteDetailFromTagsModal === 'function') {
            returnToNoteDetailFromTagsModal();
            return;
          }
        }
      }

      window.pendingNoteEditCache = null;
      const modal = document.getElementById('editTagsModal');
      if (modal) modal.classList.add('hidden');
      updateModalOpenState();
    }

    function renderEditTagsList() {
      const container = document.getElementById('editTagsListContainer');
      const emptyState = document.getElementById('editTagsEmptyState');
      if (!container) return;

      const allTags = getAllKnownTags();

      if (allTags.length === 0) {
        container.innerHTML = '';
        container.classList.add('hidden');
        if (emptyState) emptyState.classList.remove('hidden');
        return;
      }
      container.classList.remove('hidden');
      if (emptyState) emptyState.classList.add('hidden');

      container.innerHTML = allTags.map(tag => `
        <div class="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-white neo-border-card transition" id="editTagRow_${escapeHtml(tag)}">
          <!-- Tag Label / Rename Input -->
          <div class="flex-1 min-w-0">
            <span id="editTagLabel_${escapeHtml(tag)}" class="font-display font-bold text-sm text-[#000A3A] truncate block">#${escapeHtml(tag)}</span>
            <input
              id="editTagInput_${escapeHtml(tag)}"
              type="text"
              value="${escapeHtml(tag)}"
              class="hidden w-full px-2.5 py-1 font-display text-sm font-bold text-[#000A3A] bg-[#FAF7F5] neo-border-card rounded-lg focus:outline-none focus:bg-white"
              onkeydown="if(event.key==='Enter') submitRenameTag('${escapeHtml(tag)}'); if(event.key==='Escape') cancelRenameTag('${escapeHtml(tag)}');"
            />
          </div>
          <!-- Rename / Confirm Buttons -->
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button id="editTagRenameBtn_${escapeHtml(tag)}" onclick="startRenameTag('${escapeHtml(tag)}')" title="Rename tag" class="neo-icon-btn !w-7 !h-7 !rounded-lg flex-shrink-0 cursor-pointer">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>
            <button id="editTagConfirmBtn_${escapeHtml(tag)}" onclick="submitRenameTag('${escapeHtml(tag)}')" title="Save rename" class="hidden neo-btn-accent !w-7 !h-7 !rounded-lg flex-shrink-0 cursor-pointer p-0">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </button>
            <button id="editTagCancelBtn_${escapeHtml(tag)}" onclick="cancelRenameTag('${escapeHtml(tag)}')" title="Cancel rename" class="hidden neo-icon-btn neo-icon-btn-close !w-7 !h-7 !rounded-lg flex-shrink-0 cursor-pointer p-0">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
            <!-- Delete Button (calls in-frame delete confirmation view with swipe transition) -->
            <button onclick="switchToDeleteTagView('${escapeHtml(tag)}', event)" title="Delete tag" class="neo-btn-danger !w-7 !h-7 !rounded-lg flex-shrink-0 cursor-pointer p-0">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        </div>
      `).join('');
    }

    function startRenameTag(tag) {
      const label = document.getElementById(`editTagLabel_${tag}`);
      const input = document.getElementById(`editTagInput_${tag}`);
      const renameBtn = document.getElementById(`editTagRenameBtn_${tag}`);
      const confirmBtn = document.getElementById(`editTagConfirmBtn_${tag}`);
      const cancelBtn = document.getElementById(`editTagCancelBtn_${tag}`);
      if (label) label.classList.add('hidden');
      if (input) { input.classList.remove('hidden'); setTimeout(() => { input.focus(); input.select(); }, 30); }
      if (renameBtn) renameBtn.classList.add('hidden');
      if (confirmBtn) confirmBtn.classList.remove('hidden');
      if (cancelBtn) cancelBtn.classList.remove('hidden');
    }

    function cancelRenameTag(tag) {
      const label = document.getElementById(`editTagLabel_${tag}`);
      const input = document.getElementById(`editTagInput_${tag}`);
      const renameBtn = document.getElementById(`editTagRenameBtn_${tag}`);
      const confirmBtn = document.getElementById(`editTagConfirmBtn_${tag}`);
      const cancelBtn = document.getElementById(`editTagCancelBtn_${tag}`);
      if (input) input.value = tag; // reset
      if (label) label.classList.remove('hidden');
      if (input) input.classList.add('hidden');
      if (renameBtn) renameBtn.classList.remove('hidden');
      if (confirmBtn) confirmBtn.classList.add('hidden');
      if (cancelBtn) cancelBtn.classList.add('hidden');
    }

    function submitRenameTag(oldTag) {
      const input = document.getElementById(`editTagInput_${oldTag}`);
      if (!input) return;
      const newTag = (input.value || '').trim().replace(/^#+/, '').trim();
      if (!newTag) { showToast('Tag name cannot be empty', ICONS.check); return; }
      if (newTag.toLowerCase() === oldTag.toLowerCase()) { cancelRenameTag(oldTag); return; }

      // Check duplicate
      const existing = getAllKnownTags();
      if (existing.some(t => t.toLowerCase() === newTag.toLowerCase())) {
        showToast(`Tag "#${newTag}" already exists`, ICONS.check);
        return;
      }

      renameCustomTag(oldTag, newTag);
    }

    function renameCustomTag(oldName, newName) {
      // Update localStorage
      try {
        const key = getCustomTagsStorageKey();
        let list = JSON.parse(localStorage.getItem(key) || '[]');
        list = list.map(t => t.toLowerCase() === oldName.toLowerCase() ? newName : t);
        localStorage.setItem(key, JSON.stringify(list));
      } catch (_) {}

      // Update all notes with this tag
      let updatedAny = false;
      if (Array.isArray(notes)) {
        notes.forEach(n => {
          const currentTags = getNoteTags(n);
          if (currentTags.some(t => t.toLowerCase() === oldName.toLowerCase())) {
            const updated = currentTags.map(t => t.toLowerCase() === oldName.toLowerCase() ? newName : t);
            setNoteTags(n, updated);
            updatedAny = true;
          }
        });
      }
      if (updatedAny) persistNotes();

      // Update current filter if needed
      if (currentFilterTag.toLowerCase() === oldName.toLowerCase()) {
        currentFilterTag = newName;
      }

      // Update selectedDetailTags if needed
      if (Array.isArray(selectedDetailTags)) {
        selectedDetailTags = selectedDetailTags.map(t => t.toLowerCase() === oldName.toLowerCase() ? newName : t);
        updateNoteDetailModalTagsUi();
      }

      renderAllFilterChips();
      renderNotes();
      renderNoteDetailTags(selectedDetailTags);
      renderEditTagsList();
      showToast(`Tag renamed to #${newName}`, ICONS.check);
    }


    // ========================================================
    // CUSTOM TAG MODAL CONTROLS (NEW TAG & COMPATIBILITY)
    // ========================================================
    function openNewTagModal() {
      const modal = document.getElementById('editTagsModal');
      const dummyNew = document.getElementById('newTagModal');
      const viewEdit = document.getElementById('tagViewEdit');
      const viewNew = document.getElementById('tagViewNew');
      const viewDelete = document.getElementById('tagViewDelete');
      const input = document.getElementById('newTagNameInput');
      if (!modal) return;

      tagModalOpenedFromEditTags = false;
      tagPendingDeletion = null;
      if (viewEdit) {
        viewEdit.classList.add('hidden');
        viewEdit.classList.remove('tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left', 'tag-view-swipe-in-right');
      }
      if (viewDelete) {
        viewDelete.classList.add('hidden');
        viewDelete.classList.remove('tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left', 'tag-view-swipe-in-right');
      }
      if (viewNew) {
        viewNew.classList.remove('hidden', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left', 'tag-view-swipe-in-right');
      }

      if (dummyNew) dummyNew.classList.remove('hidden');
      modal.classList.remove('hidden');
      updateModalOpenState();

      if (input) {
        input.value = '';
        setTimeout(() => input.focus(), 60);
      }
    }

    function closeNewTagModal() {
      if (tagModalOpenedFromEditTags) {
        switchToEditTagsView();
        return;
      }
      closeEditTagsModal();
    }

    function submitCreateNewTag() {
      const input = document.getElementById('newTagNameInput');
      if (!input) return;
      const val = input.value.trim().replace(/^#+/, '');
      if (!val) {
        input.focus();
        return;
      }
      saveCustomTag(val);
      renderAllFilterChips();
      setFilter(val);

      if (tagModalOpenedFromEditTags) {
        switchToEditTagsView();
      } else {
        closeEditTagsModal();
      }
      showToast(`Tag created: #${val}`, ICONS.check);
    }

    // ========================================================
    // SIDEBAR RESPONSIVE COMPACT TOGGLE (Clean Square Buttons)
    // ========================================================
    let isSidebarCompact = false;
    function toggleSidebarCompact() {
      const sidebar = document.getElementById('appSidebar');
      if (!sidebar) return;
      sidebar.classList.toggle('sidebar-compact');
      isSidebarCompact = sidebar.classList.contains('sidebar-compact');
      if (isSidebarCompact && typeof closeAccountPopover === 'function') {
        closeAccountPopover();
      }
    }

    // ========================================================
