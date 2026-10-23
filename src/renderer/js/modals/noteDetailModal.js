// IdeaDrop - Note Detail & Edit Modal
// NOTE DETAIL & EDIT MODAL
// ========================================================
let currentDetailNoteId = null;
let selectedDetailTags = [];
let detailModalBaseline = null;
window.pendingNoteEditCache = null;

let isDraggingNoteDetailTag = false;
let draggedDetailTagName = null;

function getAllKnownTags() {
  const tagList = [];
  const tagLowerSet = new Set();

  function addTag(t) {
    if (!t || typeof t !== 'string') return;
    const clean = t.trim().replace(/^#+/, '');
    if (clean && !tagLowerSet.has(clean.toLowerCase())) {
      tagList.push(clean);
      tagLowerSet.add(clean.toLowerCase());
    }
  }

  try {
    const key = typeof getCustomTagsStorageKey === 'function' ? getCustomTagsStorageKey() : 'ideadrop_custom_tags_guest';
    const primary = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(primary)) primary.forEach(addTag);
  } catch (_) {}

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('ideadrop_custom_tags')) {
        try {
          const items = JSON.parse(localStorage.getItem(k) || '[]');
          if (Array.isArray(items)) items.forEach(addTag);
        } catch (_) {}
      }
    }
  } catch (_) {}

  if (Array.isArray(notes)) {
    notes.forEach(n => {
      const tags = typeof getNoteTags === 'function' ? getNoteTags(n) : ((Array.isArray(n.tags) && n.tags.length > 0) ? n.tags : (n.tag ? [n.tag] : []));
      tags.forEach(addTag);
    });
  }
  return tagList;
}

function autoResizeDetailContent(el) {
  if (!el) return;
  el.style.height = '';
}

function insertTextAtCursor(textarea, text, selectStart, selectEnd) {
  if (!textarea) return;
  textarea.focus();
  const start = selectStart != null ? selectStart : textarea.selectionStart;
  const end = selectEnd != null ? selectEnd : textarea.selectionEnd;

  textarea.setSelectionRange(start, end);

  let success = false;
  try {
    if (text === '') {
      success = document.execCommand('delete', false, null);
    } else {
      success = document.execCommand('insertText', false, text);
    }
  } catch (err) {
    success = false;
  }

  if (!success) {
    textarea.setRangeText(text, start, end, 'end');
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }
  autoResizeDetailContent(textarea);
}

function handleTitleEditorKeyDown(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    const canvasEl = document.getElementById('noteDetailInteractiveCanvas');
    if (canvasEl && canvasEl._canvasEngine && canvasEl._canvasEngine.focus) {
      canvasEl._canvasEngine.focus();
    } else {
      const content = document.getElementById('noteDetailContentInput');
      if (content) content.focus();
    }
  }
}

function handleContentEditorKeyDown(e) {
  const textarea = e.target;
  if (!textarea) return;

  if (typeof SmartInputEngine !== 'undefined') {
    SmartInputEngine.handleSmartKeyDown(e, textarea);
  }
}

// Dirty Tracking / Change Detection for Save Button
function checkNoteDetailModalDirty() {
  if (!currentDetailNoteId || !detailModalBaseline) return false;
  const titleInput = document.getElementById('noteDetailTitleInput');
  const contentInput = document.getElementById('noteDetailContentInput');
  if (contentInput && !contentInput._smartClickAttached) {
    contentInput._smartClickAttached = true;
    contentInput.addEventListener('click', (e) => {
      if (typeof SmartInputEngine !== 'undefined') {
        SmartInputEngine.handleSmartClick(e, contentInput);
      }
    });
  }

  const currentTitle = (titleInput ? titleInput.value : '').trim();
  const currentContent = (contentInput ? contentInput.value : '').trim();

  const titleChanged = currentTitle !== detailModalBaseline.title;
  const contentChanged = currentContent !== detailModalBaseline.content;

  const baseTagsSorted = [...(detailModalBaseline.tags || [])].map(t => t.toLowerCase()).sort();
  const currentTagsSorted = [...(selectedDetailTags || [])].map(t => t.toLowerCase()).sort();
  const tagsChanged = baseTagsSorted.length !== currentTagsSorted.length ||
                      baseTagsSorted.some((t, i) => t !== currentTagsSorted[i]);

  return titleChanged || contentChanged || tagsChanged;
}

function handleNoteDetailInputChange() {
  updateNoteDetailSaveButton();
}

function updateNoteDetailSaveButton() {
  const saveBtn = document.getElementById('btnSaveNoteDetail');
  if (!saveBtn) return;
  const isDirty = checkNoteDetailModalDirty();
  saveBtn.disabled = !isDirty;
  if (isDirty) {
    saveBtn.className = "neo-btn-accent w-24 h-8 text-xs rounded-xl cursor-pointer flex items-center justify-center font-bold";
  } else {
    saveBtn.className = "w-24 h-8 text-xs font-bold rounded-xl border border-[#000A3A]/30 bg-zinc-200 text-[#000A3A]/40 cursor-not-allowed select-none shadow-none pointer-events-none flex items-center justify-center";
  }
}

let isTagPickerOpen = false;
let isTagsMoreOpen = false;

function toggleTagsMorePopover(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  isTagsMoreOpen = !isTagsMoreOpen;
  if (isTagsMoreOpen) {
    closeTagPickerDropdown();
  }
  renderNoteDetailTags();
}

function closeTagsMorePopover() {
  if (!isTagsMoreOpen) return;
  isTagsMoreOpen = false;
  renderNoteDetailTags();
}

function toggleTagPickerDropdown(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  isTagPickerOpen = !isTagPickerOpen;
  if (isTagPickerOpen) {
    closeTagsMorePopover();
  }
  const dropdown = document.getElementById('tagPickerDropdown');
  if (dropdown) {
    if (isTagPickerOpen) {
      dropdown.classList.remove('hidden');
      dropdown.classList.add('flex');
      renderTagPickerAvailableChips();
      const input = document.getElementById('inlineNewTagInput');
      if (input) setTimeout(() => input.focus(), 60);
    } else {
      dropdown.classList.add('hidden');
      dropdown.classList.remove('flex');
    }
  }
}

function closeTagPickerDropdown() {
  isTagPickerOpen = false;
  const dropdown = document.getElementById('tagPickerDropdown');
  if (dropdown) {
    dropdown.classList.add('hidden');
    dropdown.classList.remove('flex');
  }
}

// Click outside listener to dismiss Tag Picker Dropdown & Tags More Popover (using pointerdown in capture phase)
document.addEventListener('pointerdown', (e) => {
  if (isTagPickerOpen) {
    const dropdown = document.getElementById('tagPickerDropdown');
    const trigger = document.getElementById('btnOpenTagPicker');
    if (dropdown && !dropdown.contains(e.target) && !trigger?.contains(e.target)) {
      closeTagPickerDropdown();
    }
  }
  if (isTagsMoreOpen) {
    const popover = document.getElementById('tagsMorePopover');
    const trigger = document.getElementById('btnTagsMoreTrigger');
    if (popover && !popover.contains(e.target) && !trigger?.contains(e.target)) {
      closeTagsMorePopover();
    }
  }
}, true);

// Drag and Drop Tag Removal
function handleNoteDetailTagDragStart(e, tag) {
  isDraggingNoteDetailTag = true;
  draggedDetailTagName = tag;
  if (e.dataTransfer) {
    e.dataTransfer.setData('text/plain', tag);
    e.dataTransfer.effectAllowed = 'move';
  }

  const btn = document.getElementById('btnOpenTagPicker');
  if (btn) {
    if (!btn.dataset.prevHtml) {
      btn.dataset.prevHtml = btn.innerHTML;
      btn.dataset.prevClass = btn.className;
    }
    btn.className = "px-3 py-1 text-xs font-bold bg-[#FF4D4D] text-white border-2 border-[#000A3A] rounded-xl flex items-center gap-1.5 flex-shrink-0 shadow-[2px_2px_0px_#000A3A] transition-all animate-pulse scale-105";
    btn.innerHTML = `
      <svg class="pointer-events-none" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      </svg>
      <span class="pointer-events-none">Drop to Delete</span>
    `;
  }
}

function handleNoteDetailTagDragEnd(e) {
  isDraggingNoteDetailTag = false;
  draggedDetailTagName = null;
  resetManageButtonAfterDrag();
}

function resetManageButtonAfterDrag() {
  const btn = document.getElementById('btnOpenTagPicker');
  if (btn && btn.dataset.prevHtml) {
    btn.className = btn.dataset.prevClass || "neo-btn-secondary px-3 py-1 text-xs rounded-xl flex items-center gap-1.5 cursor-pointer";
    btn.innerHTML = btn.dataset.prevHtml;
    delete btn.dataset.prevHtml;
    delete btn.dataset.prevClass;
  }
}

function setupManageButtonDropZone() {
  const btn = document.getElementById('btnOpenTagPicker');
  if (!btn) return;

  btn.ondragover = (e) => {
    if (draggedDetailTagName) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      btn.classList.add('scale-110', 'bg-red-600');
    }
  };

  btn.ondragleave = (e) => {
    if (!e.relatedTarget || !btn.contains(e.relatedTarget)) {
      btn.classList.remove('scale-110', 'bg-red-600');
    }
  };

  btn.onddrop = null;
  btn.ondrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btn.classList.remove('scale-110', 'bg-red-600');
    if (draggedDetailTagName) {
      const tagToRemove = draggedDetailTagName;
      removeDetailTag(tagToRemove);
      SoundEngine.playTrash?.();
      showToast(`Tag removed: #${tagToRemove}`, ICONS.trash);
    }
    resetManageButtonAfterDrag();
  };
}

function removeDetailTag(tag, e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  const clean = (tag || '').trim().replace(/^#+/, '');
  const idx = selectedDetailTags.findIndex(t => t.toLowerCase() === clean.toLowerCase());
  if (idx !== -1) {
    selectedDetailTags.splice(idx, 1);
    SoundEngine.playClick?.();
    if (selectedDetailTags.length <= 3) {
      isTagsMoreOpen = false;
    } else {
      isTagsMoreOpen = true;
    }
    renderNoteDetailTags(selectedDetailTags);
    if (isTagPickerOpen) renderTagPickerAvailableChips();
    updateNoteDetailSaveButton();
  }
}

function renderTagPickerAvailableChips() {
  const container = document.getElementById('tagPickerAvailableChips');
  if (!container) return;
  const allTags = getAllKnownTags();
  if (allTags.length === 0) {
    container.innerHTML = `<span class="text-xs text-[#6B696F] italic py-1">No tags yet. Type above to create one.</span>`;
    return;
  }
  container.innerHTML = allTags.map(tag => {
    const isSelected = selectedDetailTags.some(t => t.toLowerCase() === tag.toLowerCase());
    const activeClass = isSelected 
      ? 'bg-[#C9C9FD] text-[#000A3A] border-[#000A3A] font-bold shadow-none' 
      : 'bg-white hover:bg-zinc-50 text-[#000A3A] border-zinc-300 hover:border-[#000A3A] font-medium shadow-none';
    return `
      <button type="button" onclick="toggleDetailTag('${escapeHtml(tag)}', event)" class="inline-flex items-center rounded-lg border text-xs px-2.5 py-1 transition-all select-none cursor-pointer ${activeClass}" title="#${escapeHtml(tag)}">
        #${escapeHtml(tag)}
      </button>
    `;
  }).join('');
}

function updateNoteDetailModalTagsUi() {
  const hiddenInput = document.getElementById('noteDetailTagInput');
  if (hiddenInput) hiddenInput.value = selectedDetailTags.join(', ');
}

function renderNoteDetailTags(initialTags) {
  if (initialTags !== undefined && initialTags !== null) {
    if (Array.isArray(initialTags)) {
      selectedDetailTags = [...initialTags];
    } else if (typeof initialTags === 'string') {
      selectedDetailTags = initialTags.trim() ? [initialTags.trim().replace(/^#+/, '')] : [];
    }
  }
  updateNoteDetailModalTagsUi();

  const container = document.getElementById('noteDetailTagsChips');
  if (!container) return;

  if (selectedDetailTags.length === 0) {
    container.innerHTML = `<span class="text-xs text-[#6B696F]/80 italic py-0.5 select-none font-medium">No tags</span>`;
    return;
  }

  const MAX_VISIBLE = 3;
  const visibleTags = selectedDetailTags.slice(0, MAX_VISIBLE);
  const otherTags = selectedDetailTags.slice(MAX_VISIBLE);

  // Tag chip without 'X' button; supports Drag-to-Delete to 'Add Tag' button
  const renderSelectedChip = (tag) => `
    <span draggable="true" ondragstart="handleNoteDetailTagDragStart(event, '${escapeHtml(tag)}')" ondragend="handleNoteDetailTagDragEnd(event)" class="inline-flex items-center gap-1 rounded-lg border border-[#000A3A] text-xs px-2.5 py-0.5 bg-[#C9C9FD] text-[#000A3A] font-bold shadow-none select-none shrink-0 cursor-grab active:cursor-grabbing hover:translate-y-[-1px] transition-all" title="Drag to 'Add Tag' button to delete">
      #${escapeHtml(tag)}
    </span>
  `;

  let html = visibleTags.map(renderSelectedChip).join('');

  if (otherTags.length > 0) {
    const otherNames = otherTags.map(t => `#${t}`).join(', ');
    const isOpen = isTagsMoreOpen;
    html += `
      <div class="relative shrink-0">
        <button type="button" id="btnTagsMoreTrigger" onclick="toggleTagsMorePopover(event)" class="inline-flex items-center gap-1 rounded-lg border border-[#000A3A] text-xs px-2 py-0.5 bg-[#EEEDFE] hover:bg-[#C9C9FD] text-[#000A3A] font-bold shadow-none select-none cursor-pointer" title="More tags: ${escapeHtml(otherNames)}">
          <span>+${otherTags.length} more</span>
        </button>
        <div id="tagsMorePopover" class="absolute bottom-full left-0 mb-2 ${isOpen ? 'flex' : 'hidden'} flex-col p-2 bg-white border border-[#000A3A] shadow-none rounded-xl z-50 w-[215px]">
          <div class="flex items-center gap-1.5 flex-wrap max-h-40 overflow-y-auto custom-scrollbar p-0.5">
            ${otherTags.map(renderSelectedChip).join('')}
          </div>
        </div>
      </div>
    `;
  }

  container.innerHTML = html;
  if (isTagPickerOpen) renderTagPickerAvailableChips();
}

function toggleDetailTag(tag, e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  const clean = (tag || '').trim().replace(/^#+/, '');
  if (!clean) return;
  const idx = selectedDetailTags.findIndex(t => t.toLowerCase() === clean.toLowerCase());
  if (idx !== -1) {
    selectedDetailTags.splice(idx, 1);
  } else {
    selectedDetailTags.push(clean);
  }
  SoundEngine.playClick?.();
  renderNoteDetailTags(selectedDetailTags);
  if (isTagPickerOpen) renderTagPickerAvailableChips();
  updateNoteDetailSaveButton();
}

function submitInlineNewTag() {
  const input = document.getElementById('inlineNewTagInput');
  if (!input) return;
  const val = input.value.trim().replace(/^#+/, '');
  if (!val) {
    input.focus();
    return;
  }
  saveCustomTag(val);
  renderAllFilterChips();
  if (!selectedDetailTags.some(t => t.toLowerCase() === val.toLowerCase())) {
    selectedDetailTags.push(val);
  }
  input.value = '';
  renderNoteDetailTags(selectedDetailTags);
  if (isTagPickerOpen) renderTagPickerAvailableChips();
  updateNoteDetailSaveButton();
  showToast(`Tag added: #${val}`, ICONS.check);
}

function openNoteDetailModal(noteId, cachedState = null) {
  currentDetailNoteId = noteId;
  const note = notes.find(n => n.id === noteId);
  if (!note) return;

  const modal = document.getElementById('noteDetailModal');
  const timeEl = document.getElementById('noteDetailTime');
  const titleInput = document.getElementById('noteDetailTitleInput');
  const contentInput = document.getElementById('noteDetailContentInput');
  const tagInput = document.getElementById('noteDetailTagInput');
  const btnPin = document.getElementById('btnModalPin');
  const btnArchive = document.getElementById('btnModalArchive');
  const reminderBanner = document.getElementById('modalReminderBanner');
  const reminderText = document.getElementById('modalReminderText');

  const getCleanContent = (n) => {
    if (!n) return '';
    const raw = (n.excerpt || '').trim();
    // Do not repeat title in the content body if it was identically duplicated
    if (raw === (n.title || '').trim()) return '';
    return raw;
  };

  if (cachedState) {
    detailModalBaseline = cachedState.baseline || {
      title: (note.title || '').trim(),
      content: (cachedState.content != null ? cachedState.content : getCleanContent(note)).trim(),
      tags: [...getNoteTags(note)]
    };
  } else {
    detailModalBaseline = {
      title: (note.title || '').trim(),
      content: getCleanContent(note),
      tags: [...getNoteTags(note)]
    };
  }

  if (timeEl) timeEl.innerText = getNoteTimeDisplay(note);
  if (titleInput) {
    titleInput.value = cachedState ? cachedState.title : note.title;
    applySmartBiDi(titleInput);
  }
  if (contentInput) {
    contentInput.value = cachedState ? cachedState.content : getCleanContent(note);
    applySmartBiDi(contentInput);
    setTimeout(() => autoResizeDetailContent(contentInput), 0);

    const canvasEl = document.getElementById('noteDetailInteractiveCanvas');
    if (canvasEl && typeof SmartInputEngine !== 'undefined' && SmartInputEngine.initInteractiveCanvas) {
      if (!canvasEl._canvasEngine) {
        canvasEl._canvasEngine = SmartInputEngine.initInteractiveCanvas(canvasEl, contentInput, () => {
          handleNoteDetailInputChange();
        });
      }
      canvasEl._canvasEngine.loadContent(contentInput.value);
    }
  }
  if (tagInput) tagInput.value = (cachedState ? cachedState.tags : getNoteTags(note)).join(', ');

  closeTagPickerDropdown();
  selectedDetailTags = cachedState ? [...cachedState.tags] : [...getNoteTags(note)];
  renderNoteDetailTags(selectedDetailTags);

  // Pin button styling
  if (btnPin) {
    btnPin.innerHTML = note.pinned ? ICONS.pinSolid : ICONS.pinOutline;
    btnPin.className = note.pinned ? "neo-icon-btn neo-icon-btn-active bg-[#C9C9FD]" : "neo-icon-btn";
    btnPin.title = note.pinned ? "Unpin Note" : "Pin to Top";
  }

  // Reminder button styling
  const btnReminder = document.getElementById('btnModalReminder');
  const isReminderActive = isNoteReminderActive(note);
  const isDue = isNoteReminderDue(note);
  const reminderTimeDisplay = note.reminder || (note.reminderTimestamp ? formatReminderDateTime(note.reminderTimestamp) : '');
  if (btnReminder) {
    btnReminder.innerHTML = (isReminderActive || isDue) ? ICONS.bellSolid : ICONS.bellOutline;
    btnReminder.className = (isReminderActive || isDue) ? "neo-icon-btn neo-icon-btn-active bg-[#C9C9FD]" : "neo-icon-btn";
    btnReminder.title = (isReminderActive || isDue) ? (reminderTimeDisplay ? `Reminder: ${reminderTimeDisplay}` : "Reminder active") : "Set Reminder";
  }

  // Archive button styling
  if (btnArchive) {
    btnArchive.innerHTML = note.archived ? ICONS.bookmarkSolid : ICONS.bookmarkOutline;
    btnArchive.className = note.archived ? "neo-icon-btn neo-icon-btn-active bg-[#C9C9FD]" : "neo-icon-btn";
    btnArchive.title = note.archived ? "Restore Note" : "Archive Note";
  }

  // Active Reminder banner
  if (reminderBanner) {
    if (isReminderActive || isDue) {
      reminderBanner.classList.remove('hidden');
      if (reminderText) {
        if (isDue) {
          reminderText.innerText = `Reminder due${reminderTimeDisplay ? ': ' + reminderTimeDisplay : ' now'}`;
        } else {
          reminderText.innerText = `Reminder set for: ${reminderTimeDisplay}`;
        }
      }
    } else {
      reminderBanner.classList.add('hidden');
    }
  }

  // Auto-review preference check
  if (appSettings.autoReviewOnOpen && note.needsReview) {
    note.needsReview = false;
    note.autoReminderTimestamp = null;
    note.autoReminderTriggered = true;
    note.updatedAt = Date.now();
    persistNotes();
    renderNotes();
    updateSidebarCounts();
  }

  updateModalReviewBtn(note);
  setupManageButtonDropZone();
  updateNoteDetailSaveButton();

  modal.classList.remove('hidden');
  updateModalOpenState();
}

function promptUnsavedNoteChanges(onDiscard, onSave, onKeepEditing = null) {
  showCustomConfirm({
    title: 'Unsaved Changes',
    message: 'You have unsaved changes in this note. Would you like to save them or discard?',
    confirmText: 'Save',
    confirmColor: 'neo-btn-accent',
    secondaryText: 'Discard',
    onSecondary: onDiscard,
    cancelText: 'Keep Editing',
    onCancel: onKeepEditing,
    iconType: 'warning',
    onConfirm: onSave
  });
}

function closeNoteDetailModal(force = false) {
  const modal = document.getElementById('noteDetailModal');
  if (!modal || modal.classList.contains('hidden')) return;

  if (!force && checkNoteDetailModalDirty()) {
    promptUnsavedNoteChanges(
      // onDiscard
      () => {
        closeNoteDetailModal(true);
      },
      // onSave
      () => {
        saveNoteDetailModal();
      }
    );
    return;
  }

  modal.classList.add('hidden');
  closeTagPickerDropdown();
  isTagsMoreOpen = false;
  const popover = document.getElementById('tagsMorePopover');
  if (popover) {
    popover.classList.add('hidden');
    popover.classList.remove('flex');
  }
  currentDetailNoteId = null;
  detailModalBaseline = null;
  updateModalOpenState();
}

function saveNoteDetailModal() {
  if (!currentDetailNoteId) return;
  const note = notes.find(n => n.id === currentDetailNoteId);
  if (!note) return;

  const titleInput = document.getElementById('noteDetailTitleInput');
  const contentInput = document.getElementById('noteDetailContentInput');

  if (titleInput && titleInput.value.trim()) {
    note.title = titleInput.value.trim();
  }
  if (contentInput) {
    note.excerpt = contentInput.value.trim();
  }
  
  setNoteTags(note, selectedDetailTags);
  selectedDetailTags.forEach(t => saveCustomTag(t));
  renderAllFilterChips();

  note.updatedAt = Date.now();
  persistNotes();
  renderNotes();
  updateSidebarCounts();

  detailModalBaseline = null;
  window.pendingNoteEditCache = null;
  closeNoteDetailModal(true);
  showToast("Note updated!", ICONS.check);
}

function updateModalReviewBtn(note) {
  const btnReview = document.getElementById('btnModalReview');
  if (!btnReview) return;
  if (note && note.needsReview) {
    btnReview.classList.remove('hidden');
    btnReview.className = "neo-icon-btn bg-[#FE8A5F] text-[#000A3A]";
    btnReview.title = "Needs review - click to mark as reviewed";
  } else {
    btnReview.classList.add('hidden');
  }
}

function toggleReviewFromModal() {
  if (!currentDetailNoteId) return;
  const note = notes.find(n => n.id === currentDetailNoteId);
  if (!note) return;

  note.needsReview = false;
  note.autoReminderTimestamp = null;
  note.autoReminderTriggered = true;
  note.updatedAt = Date.now();
  persistNotes();
  renderNotes();
  updateSidebarCounts();
  updateModalReviewBtn(note);

  SoundEngine.playSuccess();
  showToast("Marked as reviewed!", ICONS.check);
}

function clearReminderFromModal() {
  if (!currentDetailNoteId) return;
  const note = notes.find(n => n.id === currentDetailNoteId);
  if (!note) return;

  if (Array.isArray(note.reminderRepeatDays) && note.reminderRepeatDays.length > 0 && typeof window.getNextRepeatOccurrence === 'function') {
    const nextDate = window.getNextRepeatOccurrence(note);
    if (nextDate) {
      const timeFormatted = nextDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      const isToday = nextDate.toDateString() === new Date().toDateString();
      const formatted = isToday 
        ? `Today, ${timeFormatted}`
        : `${nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${timeFormatted}`;

      note.reminder = formatted;
      note.reminderTimestamp = nextDate.getTime();
      note.reminderTriggered = false;
      note.needsReview = false;
      note.updatedAt = Date.now();
      persistNotes();
      renderNotes();
      updateSidebarCounts();

      const reminderBanner = document.getElementById('modalReminderBanner');
      const reminderText = document.getElementById('modalReminderText');
      if (reminderBanner && reminderText) {
        reminderText.innerText = `Recurring: next set for ${formatted}`;
      }

      SoundEngine.playSuccess();
      showToast(`Next reminder set for ${formatted}`, ICONS.bellSolid);
      return;
    }
  }

  note.reminder = null;
  note.reminderTimestamp = null;
  note.reminderRepeat = null;
  note.reminderRepeatDays = [];
  note.reminderTriggered = false;
  note.needsReview = false;
  note.autoReminderTimestamp = null;
  note.autoReminderTriggered = true;
  note.updatedAt = Date.now();
  persistNotes();
  renderNotes();
  updateSidebarCounts();

  const reminderBanner = document.getElementById('modalReminderBanner');
  if (reminderBanner) reminderBanner.classList.add('hidden');

  const btnReminder = document.getElementById('btnModalReminder');
  if (btnReminder) {
    btnReminder.innerHTML = ICONS.bellOutline;
    btnReminder.className = "neo-icon-btn";
    btnReminder.title = "Set Reminder";
  }

  SoundEngine.playSuccess();
  showToast("Reminder cleared!", ICONS.check);
}

function clearNoteReminder(id, event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const note = notes.find(n => n.id === id);
  if (!note) return;

  if (Array.isArray(note.reminderRepeatDays) && note.reminderRepeatDays.length > 0 && typeof window.getNextRepeatOccurrence === 'function') {
    const nextDate = window.getNextRepeatOccurrence(note);
    if (nextDate) {
      const timeFormatted = nextDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      const isToday = nextDate.toDateString() === new Date().toDateString();
      const formatted = isToday 
        ? `Today, ${timeFormatted}`
        : `${nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${timeFormatted}`;

      note.reminder = formatted;
      note.reminderTimestamp = nextDate.getTime();
      note.reminderTriggered = false;
      note.needsReview = false;
      note.updatedAt = Date.now();
      persistNotes();
      renderNotes();
      updateSidebarCounts();
      SoundEngine.playSuccess();
      showToast(`Next reminder set for ${formatted}`, ICONS.bellSolid);
      return;
    }
  }

  note.reminder = null;
  note.reminderTimestamp = null;
  note.reminderRepeat = null;
  note.reminderRepeatDays = [];
  note.reminderTriggered = false;
  note.needsReview = false;
  note.autoReminderTimestamp = null;
  note.autoReminderTriggered = true;
  note.updatedAt = Date.now();
  persistNotes();
  renderNotes();
  updateSidebarCounts();
  SoundEngine.playSuccess();
  showToast("Reminder cleared!", ICONS.check);
}

function deleteNoteFromModal() {
  if (!currentDetailNoteId) return;
  confirmDeleteNote(currentDetailNoteId);
}

function copyDetailField(field) {
  let text = '';
  if (field === 'title') {
    const el = document.getElementById('noteDetailTitleInput');
    text = el ? el.value.trim() : '';
  } else if (field === 'content') {
    const el = document.getElementById('noteDetailContentInput');
    text = el ? el.value.trim() : '';
  }

  if (!text) {
    showToast(field === 'title' ? "Title is empty." : "Content is empty.", ICONS.copy);
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      SoundEngine.playSuccess?.();
      showToast(field === 'title' ? "Title copied!" : "Content copied!", ICONS.copy);
    }).catch(() => {
      showToast("Failed to copy.", ICONS.trash);
    });
  } else {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      SoundEngine.playSuccess?.();
      showToast(field === 'title' ? "Title copied!" : "Content copied!", ICONS.copy);
    } catch (e) {
      showToast("Clipboard not supported.", ICONS.trash);
    }
  }
}

function togglePinFromModal() {
  if (!currentDetailNoteId) return;
  const note = notes.find(n => n.id === currentDetailNoteId);
  if (!note) return;

  const titleInput = document.getElementById('noteDetailTitleInput');
  const contentInput = document.getElementById('noteDetailContentInput');
  if (titleInput && titleInput.value.trim()) {
    note.title = titleInput.value.trim();
  }
  if (contentInput) {
    note.excerpt = contentInput.value.trim();
  }
  setNoteTags(note, selectedDetailTags);

  note.pinned = !note.pinned;
  note.updatedAt = Date.now();
  if (note.pinned) {
    const pinned = notes.filter(n => n.pinned && n.id !== currentDetailNoteId);
    pinned.sort((a, b) => (a.order || 0) - (b.order || 0));
    note.order = 1;
    pinned.forEach((p, idx) => {
      p.order = idx + 2;
      p.updatedAt = Date.now();
    });
    SoundEngine.playPin();
    showToast("Pinned to top of list!", ICONS.pinSolid);
  } else {
    delete note.order;
    SoundEngine.playPin();
    showToast("Note unpinned.", ICONS.pinOutline);
  }
  persistNotes();
  renderNotes();
  openNoteDetailModal(note.id);
}

function toggleArchiveFromModal() {
  if (!currentDetailNoteId) return;
  const note = notes.find(n => n.id === currentDetailNoteId);
  if (!note) return;

  const titleInput = document.getElementById('noteDetailTitleInput');
  const contentInput = document.getElementById('noteDetailContentInput');
  if (titleInput && titleInput.value.trim()) {
    note.title = titleInput.value.trim();
  }
  if (contentInput) {
    note.excerpt = contentInput.value.trim();
  }
  setNoteTags(note, selectedDetailTags);

  note.archived = !note.archived;
  note.updatedAt = Date.now();
  if (note.archived) {
    showToast("Note moved to Archive!", ICONS.bookmarkSolid);
  } else {
    showToast("Note restored to Home!", ICONS.homeSolid);
  }
  persistNotes();
  renderNotes();
  updateSidebarCounts();
  openNoteDetailModal(note.id);
}

let isNoteDetailTransitioning = false;

function openReminderFromModal() {
  if (isNoteDetailTransitioning) return;
  if (!currentDetailNoteId) return;
  const id = currentDetailNoteId;

  const detailModal = document.getElementById('noteDetailModal');
  const detailCard = document.getElementById('noteDetailModalCard');
  const reminderModal = document.getElementById('reminderModal');
  const reminderCard = document.getElementById('reminderModalCard');

  // Cache pending note edits so unsaved typing is preserved
  const titleInput = document.getElementById('noteDetailTitleInput');
  const contentInput = document.getElementById('noteDetailContentInput');
  window.pendingNoteEditCache = {
    noteId: id,
    title: titleInput ? titleInput.value : '',
    content: contentInput ? contentInput.value : '',
    tags: [...selectedDetailTags],
    baseline: detailModalBaseline ? { ...detailModalBaseline } : null,
    isDirty: checkNoteDetailModalDirty()
  };

  if (detailCard && reminderCard && reminderModal && detailModal) {
    isNoteDetailTransitioning = true;
    detailCard.classList.remove('modal-swipe-in-left', 'modal-swipe-in-right', 'modal-swipe-out-right', 'tag-view-swipe-in-left', 'tag-view-swipe-in-right', 'tag-view-swipe-out-right');
    detailCard.classList.add('modal-swipe-out-left');

    setTimeout(() => {
      detailModal.classList.add('hidden');
      detailCard.classList.remove('modal-swipe-out-left');

      if (typeof openReminderModal === 'function') {
        openReminderModal(id, null, 'noteDetail');
      }

      reminderCard.classList.remove('modal-swipe-out-left', 'modal-swipe-out-right', 'modal-swipe-in-left', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-left');
      reminderCard.classList.add('modal-swipe-in-right');

      setTimeout(() => {
        reminderCard.classList.remove('modal-swipe-in-right');
        isNoteDetailTransitioning = false;
      }, 190);
    }, 140);
  } else {
    closeNoteDetailModal(true);
    openReminderModal(id, null, 'noteDetail');
  }
}

// Seamless Bridge between Note Detail Modal and Edit Tags Modal
function openEditTagsFromNoteDetail() {
  if (!currentDetailNoteId) return;
  const titleInput = document.getElementById('noteDetailTitleInput');
  const contentInput = document.getElementById('noteDetailContentInput');

  window.pendingNoteEditCache = {
    noteId: currentDetailNoteId,
    title: titleInput ? titleInput.value : '',
    content: contentInput ? contentInput.value : '',
    tags: [...selectedDetailTags],
    baseline: detailModalBaseline ? { ...detailModalBaseline } : null,
    isDirty: checkNoteDetailModalDirty()
  };

  closeNoteDetailModal(true);
  openEditTagsModal(true);
}

function returnToNoteDetailFromTagsModal() {
  const modal = document.getElementById('editTagsModal');
  if (modal) modal.classList.add('hidden');
  updateModalOpenState();

  if (window.pendingNoteEditCache) {
    const cache = { ...window.pendingNoteEditCache };
    window.pendingNoteEditCache = null;
    openNoteDetailModal(cache.noteId, cache);
  }
}

function saveCachedNoteChanges() {
  if (!window.pendingNoteEditCache) return;
  const note = notes.find(n => n.id === window.pendingNoteEditCache.noteId);
  if (!note) return;

  if (window.pendingNoteEditCache.title && window.pendingNoteEditCache.title.trim()) {
    note.title = window.pendingNoteEditCache.title.trim();
  }
  note.excerpt = (window.pendingNoteEditCache.content && window.pendingNoteEditCache.content.trim()) || '';
  setNoteTags(note, window.pendingNoteEditCache.tags);
  window.pendingNoteEditCache.tags.forEach(t => saveCustomTag(t));
  note.updatedAt = Date.now();

  persistNotes();
  renderNotes();
  updateSidebarCounts();
  renderAllFilterChips();
  showToast("Note updated!", ICONS.check);
}

// Expose functions globally
window.openNoteDetailModal = openNoteDetailModal;
window.closeNoteDetailModal = closeNoteDetailModal;
window.saveNoteDetailModal = saveNoteDetailModal;
window.handleNoteDetailInputChange = handleNoteDetailInputChange;
window.handleTitleEditorKeyDown = handleTitleEditorKeyDown;
window.handleContentEditorKeyDown = handleContentEditorKeyDown;
window.handleNoteDetailTagDragStart = handleNoteDetailTagDragStart;
window.handleNoteDetailTagDragEnd = handleNoteDetailTagDragEnd;
window.openEditTagsFromNoteDetail = openEditTagsFromNoteDetail;
window.returnToNoteDetailFromTagsModal = returnToNoteDetailFromTagsModal;
window.promptUnsavedNoteChanges = promptUnsavedNoteChanges;
window.saveCachedNoteChanges = saveCachedNoteChanges;

// ========================================================