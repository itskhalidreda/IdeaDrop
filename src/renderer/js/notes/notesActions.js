// IdeaDrop - Notes Actions (Pin, Archive, Delete)
// ARCHIVE & PINNING ACTIONS
// ========================================================
function archiveNote(id, event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const note = notes.find(n => n.id === id);
  if (!note) return;

  const card = document.getElementById(`note-card-${id}`);
  if (card) {
    card.style.transform = "scale(0.96) translateY(4px)";
    card.style.opacity = "0";
  }

  setTimeout(() => {
    note.archived = true;
    note.updatedAt = Date.now();
    persistNotes();
    renderNotes();
    showToast("Note moved to Archive!", ICONS.bookmarkSolid);
  }, 140);
}

function unarchiveNote(id, event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const note = notes.find(n => n.id === id);
  if (!note) return;

  note.archived = false;
  note.updatedAt = Date.now();
  persistNotes();
  renderNotes();
  showToast("Note restored to Home!", ICONS.homeSolid);
}

function togglePinNote(id, event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const note = notes.find(n => n.id === id);
  if (!note) return;

  SoundEngine.playPin();
  note.pinned = !note.pinned;
  note.updatedAt = Date.now();
  if (note.pinned) {
    // Guarantee newly pinned note is always at the VERY TOP (#1 position)
    const pinned = notes.filter(n => n.pinned && n.id !== id);
    pinned.sort((a, b) => (a.order || 0) - (b.order || 0));
    note.order = 1;
    pinned.forEach((p, idx) => {
      p.order = idx + 2;
    });
    showToast("Pinned to top of list!", ICONS.pinSolid);
  } else {
    delete note.order;
    showToast("Note unpinned.", ICONS.pinOutline);
  }
  persistNotes();
  renderNotes();
}

function toggleNoteCheckbox(id, lineIndex, event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const note = notes.find(n => n.id === id);
  if (!note || !note.excerpt) return;

  const lines = note.excerpt.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return;

  const line = lines[lineIndex];
  let newLine = line;
  if (line.includes('☐')) {
    newLine = line.replace('☐', '☑');
  } else if (line.includes('☑')) {
    newLine = line.replace('☑', '☐');
  } else if (/\[ \]/i.test(line)) {
    newLine = line.replace(/\[ \]/i, '[x]');
  } else if (/\[x\]/i.test(line)) {
    newLine = line.replace(/\[x\]/i, '[ ]');
  }

  if (newLine !== line) {
    lines[lineIndex] = newLine;
    note.excerpt = lines.join('\n');
    note.updatedAt = Date.now();

    if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
      SoundEngine.playClick();
    }

    persistNotes();
    renderNotes();
    if (typeof notifySyncStatus === 'function') {
      notifySyncStatus('syncing', 'Updating note...');
    }
  }
}
window.toggleNoteCheckbox = toggleNoteCheckbox;
