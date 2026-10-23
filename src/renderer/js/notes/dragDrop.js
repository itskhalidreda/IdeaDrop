// IdeaDrop - Drag & Drop Reordering
    // DRAG AND DROP REORDERING (PINNED & UNPINNED)
    // ========================================================
    let isDraggedPinned = false;

    function handleDragStart(e, id, isPinned) {
      if (e.target.closest('button') || e.target.closest('input')) {
        e.preventDefault();
        return false;
      }
      isCardDragging = true;
      draggedNoteId = id;
      isDraggedPinned = isPinned;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(id));

      const card = document.getElementById(`note-card-${id}`) || e.currentTarget;
      setTimeout(() => {
        if (card) card.classList.add('dragging-card');
      }, 0);
      activateTrashBasket('note', id);
    }

    function handleDragOver(e, id, isPinned) {
      if (draggedTagName) {
        if (e.preventDefault) e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        return false;
      }
      // Pinned can only swap with pinned; unpinned can only swap with unpinned
      if (isPinned !== isDraggedPinned || id === draggedNoteId) {
        return false;
      }
      if (e.preventDefault) e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      return false;
    }

    function handleDragEnter(e, id, isPinned) {
      if (draggedTagName) {
        const card = document.getElementById(`note-card-${id}`) || e.currentTarget;
        if (card) card.classList.add('tag-over-note-indicator');
        return;
      }
      if (isPinned !== isDraggedPinned || id === draggedNoteId) {
        return;
      }
      const card = document.getElementById(`note-card-${id}`) || e.currentTarget;
      if (card && !card.classList.contains('dragging-card')) {
        card.classList.add('drag-over-indicator');
      }
    }

    function handleDragLeave(e, id, isPinned) {
      const card = document.getElementById(`note-card-${id}`) || e.currentTarget;
      if (card && (!e.relatedTarget || !card.contains(e.relatedTarget))) {
        card.classList.remove('drag-over-indicator');
        card.classList.remove('tag-over-note-indicator');
      }
    }

    function handleDrop(e, targetId, isTargetPinned) {
      if (e.stopPropagation) e.stopPropagation();
      if (e.preventDefault) e.preventDefault();

      document.querySelectorAll('.drag-over-indicator').forEach(el => el.classList.remove('drag-over-indicator'));
      document.querySelectorAll('.tag-over-note-indicator').forEach(el => el.classList.remove('tag-over-note-indicator'));

      // If a tag is dropped on this note card, assign tag to note!
      if (draggedTagName) {
        const note = notes.find(n => n.id === targetId);
        if (note) {
          const currentTags = getNoteTags(note);
          const cleanTag = draggedTagName.trim().replace(/^#+/, '');
          if (currentTags.some(t => t.toLowerCase() === cleanTag.toLowerCase())) {
            SoundEngine.playClick?.();
            showToast(`Note already has #${cleanTag}`, ICONS.check);
          } else {
            currentTags.push(cleanTag);
            setNoteTags(note, currentTags);
            note.updatedAt = Date.now();
            persistNotes();
            SoundEngine.playSuccess?.();
            showToast(`Added #${cleanTag} to note!`, ICONS.check);
            renderNotes();
          }
        }
        return false;
      }

      // Reject invalid drops (cross-category or dropping onto self)
      if (isTargetPinned !== isDraggedPinned || !draggedNoteId || draggedNoteId === targetId) {
        return false;
      }

      const filtered = getFilteredNotes();

      if (isDraggedPinned) {
        const visiblePinned = filtered
          .filter(n => n.pinned)
          .sort((a, b) => {
            if (a.order != null && b.order != null) return a.order - b.order;
            if (a.order != null) return -1;
            if (b.order != null) return 1;
            return b.id - a.id;
          });

        const draggedIdx = visiblePinned.findIndex(n => n.id === draggedNoteId);
        const targetIdx = visiblePinned.findIndex(n => n.id === targetId);

        if (draggedIdx !== -1 && targetIdx !== -1) {
          // Normalize existing order values to match current visual sorted positions
          visiblePinned.forEach((p, idx) => {
            p.order = idx + 1;
          });

          // Pure Swap: only the dragged note and target note exchange orders
          const draggedNote = visiblePinned[draggedIdx];
          const targetNote = visiblePinned[targetIdx];

          const tempOrder = draggedNote.order;
          draggedNote.order = targetNote.order;
          targetNote.order = tempOrder;
          draggedNote.updatedAt = Date.now();
          targetNote.updatedAt = Date.now();

          // Also swap their positions in the main notes array
          const mainIdxA = notes.findIndex(n => n.id === draggedNoteId);
          const mainIdxB = notes.findIndex(n => n.id === targetId);
          if (mainIdxA !== -1 && mainIdxB !== -1) {
            const temp = notes[mainIdxA];
            notes[mainIdxA] = notes[mainIdxB];
            notes[mainIdxB] = temp;
          }

          persistNotes();
          SoundEngine.playCapture?.();
          showToast("Pinned notes swapped!", ICONS.pinSolid);
          renderNotes();
        }
      } else {
        const visibleStream = filtered
          .filter(n => !n.pinned)
          .sort((a, b) => {
            if (a.streamOrder != null && b.streamOrder != null) return a.streamOrder - b.streamOrder;
            if (a.streamOrder != null) return -1;
            if (b.streamOrder != null) return 1;
            return b.id - a.id;
          });

        const draggedIdx = visibleStream.findIndex(n => n.id === draggedNoteId);
        const targetIdx = visibleStream.findIndex(n => n.id === targetId);

        if (draggedIdx !== -1 && targetIdx !== -1) {
          // Normalize existing stream orders to match current visual sorted positions
          visibleStream.forEach((s, idx) => {
            s.streamOrder = idx + 1;
          });

          // Pure Swap: only the dragged note and target note exchange orders
          const draggedNote = visibleStream[draggedIdx];
          const targetNote = visibleStream[targetIdx];

          const tempOrder = draggedNote.streamOrder;
          draggedNote.streamOrder = targetNote.streamOrder;
          targetNote.streamOrder = tempOrder;
          draggedNote.updatedAt = Date.now();
          targetNote.updatedAt = Date.now();

          // Also swap their positions in the main notes array
          const mainIdxA = notes.findIndex(n => n.id === draggedNoteId);
          const mainIdxB = notes.findIndex(n => n.id === targetId);
          if (mainIdxA !== -1 && mainIdxB !== -1) {
            const temp = notes[mainIdxA];
            notes[mainIdxA] = notes[mainIdxB];
            notes[mainIdxB] = temp;
          }

          persistNotes();
          SoundEngine.playCapture?.();
          showToast("Notes swapped!", ICONS.check);
          renderNotes();
        }
      }

      return false;
    }

    function handleDragEnd(e) {
      draggedNoteId = null;
      isDraggedPinned = false;
      setTimeout(() => {
        isCardDragging = false;
      }, 100);
      document.querySelectorAll('.dragging-card').forEach(el => el.classList.remove('dragging-card'));
      document.querySelectorAll('.drag-over-indicator').forEach(el => el.classList.remove('drag-over-indicator'));
      document.querySelectorAll('.tag-over-note-indicator').forEach(el => el.classList.remove('tag-over-note-indicator'));
      deactivateTrashBasket();
    }

    // ========================================================