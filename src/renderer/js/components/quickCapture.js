// IdeaDrop - Quick Capture & Drum Wheel
    // QUICK CAPTURE HASHTAG AUTOCOMPLETE & FRAMED PILLS
    // ========================================================
    let selectedQuickTags = [];
    let isQuickTagPopupOpen = false;
    let quickTagSelectedIndex = 0;
    let quickTagFilteredList = [];

    function checkQuickTagTrigger() {
      const input = document.getElementById('bottomQuickInput');
      if (!input) return;
      const cursor = input.selectionStart != null ? input.selectionStart : input.value.length;
      const textBefore = input.value.slice(0, cursor);

      // Match #tag query right before cursor
      const match = textBefore.match(/(?:^|\s)#([^\s#]*)$/);
      if (match) {
        const query = match[1];
        openQuickTagPopup(query);
      } else {
        closeQuickTagPopup();
      }
    }

    function openQuickTagPopup(query = '') {
      const popup = document.getElementById('quickTagAutocompletePopup');
      const countEl = document.getElementById('quickTagCount');
      if (!popup) return;

      const q = (query || '').trim().toLowerCase();
      const allKnown = getAllKnownTags();

      // Filter out tags that are already selected in the quick capture bar
      const available = allKnown.filter(t => !selectedQuickTags.some(sq => sq.toLowerCase() === t.toLowerCase()));

      let matched = [];
      if (!q) {
        matched = available;
      } else {
        const starts = [];
        const contains = [];
        available.forEach(t => {
          const lower = t.toLowerCase();
          if (lower.startsWith(q)) {
            starts.push(t);
          } else if (lower.includes(q)) {
            contains.push(t);
          }
        });
        matched = [...starts, ...contains];
      }

      const exactExists = allKnown.some(t => t.toLowerCase() === q) || selectedQuickTags.some(sq => sq.toLowerCase() === q);
      const items = matched.map(tag => ({ tag, isNew: false }));

      if (query.trim() && !exactExists) {
        items.push({ tag: query.trim().replace(/^#+/, ''), isNew: true });
      }

      quickTagFilteredList = items;

      if (quickTagFilteredList.length === 0) {
        if (query.trim()) {
          quickTagFilteredList = [{ tag: query.trim().replace(/^#+/, ''), isNew: true }];
        } else {
          const defaultTags = ['Ideas', 'Notes', 'Personal', 'Work'];
          quickTagFilteredList = defaultTags.map(tag => ({ tag, isNew: false }));
        }
      }

      if (quickTagSelectedIndex >= quickTagFilteredList.length) {
        quickTagSelectedIndex = 0;
      }

      if (countEl) {
        countEl.textContent = `${quickTagFilteredList.length} tag${quickTagFilteredList.length === 1 ? '' : 's'} • ↑↓ / Scroll`;
      }

      renderMainDrumSlots();
      popup.classList.remove('hidden');
      popup.classList.add('flex');
      isQuickTagPopupOpen = true;

      updateMainPickerPosition();
    }

    function getMainCaretCoords(textarea, charIndex) {
      let mirror = document.getElementById('main-input-caret-mirror');
      if (!mirror) {
        mirror = document.createElement('div');
        mirror.id = 'main-input-caret-mirror';
        document.body.appendChild(mirror);
      }

      const computed = window.getComputedStyle(textarea);
      const props = [
        'direction', 'boxSizing', 'width', 'overflowX', 'overflowY',
        'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
        'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
        'fontStyle', 'fontVariant', 'fontWeight', 'fontSize',
        'lineHeight', 'fontFamily', 'textAlign', 'textTransform',
        'letterSpacing', 'wordSpacing'
      ];

      props.forEach(p => {
        mirror.style[p] = computed[p];
      });

      mirror.style.position = 'absolute';
      mirror.style.top = '-9999px';
      mirror.style.left = '-9999px';
      mirror.style.visibility = 'hidden';
      mirror.style.pointerEvents = 'none';
      mirror.style.whiteSpace = 'pre-wrap';
      mirror.style.wordBreak = 'break-word';
      mirror.style.width = `${textarea.clientWidth}px`;
      mirror.style.height = 'auto';

      const safeIdx = Math.max(0, Math.min(charIndex, textarea.value.length));
      const beforeText = textarea.value.slice(0, safeIdx);
      mirror.textContent = beforeText;

      const marker = document.createElement('span');
      marker.textContent = textarea.value.slice(safeIdx, safeIdx + 1) || '#';
      mirror.appendChild(marker);

      return {
        top: marker.offsetTop,
        left: marker.offsetLeft,
        height: marker.offsetHeight || 24
      };
    }

    function updateMainPickerPosition() {
      const popup = document.getElementById('quickTagAutocompletePopup');
      const card = document.getElementById('bottomInputCard');
      const input = document.getElementById('bottomQuickInput');
      if (!popup || !card || !input) return;

      const cursor = input.selectionStart != null ? input.selectionStart : input.value.length;
      const textBefore = input.value.slice(0, cursor);
      const lastHash = textBefore.lastIndexOf('#');
      const hashPos = lastHash !== -1 ? lastHash : cursor;

      const coords = getMainCaretCoords(input, hashPos);
      const inputRect = input.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const computed = window.getComputedStyle(input);
      const isRtl = (computed.direction === 'rtl') || (input.dir === 'rtl') || /[\u0600-\u06FF]/.test(textBefore);
      const popupWidth = popup.offsetWidth || 100;

      const caretX = (inputRect.left - cardRect.left) + coords.left - input.scrollLeft;
      const lineCenterY = (inputRect.top - cardRect.top) + coords.top + (coords.height / 2) - input.scrollTop;

      let leftPos;
      if (isRtl) {
        leftPos = caretX - popupWidth + 24;
      } else {
        leftPos = caretX - 18;
      }

      const minLeft = Math.max(12, (inputRect.left - cardRect.left) - 8);
      const maxLeft = Math.max(minLeft, card.clientWidth - popupWidth - 45); // avoid send arrow button
      leftPos = Math.max(minLeft, Math.min(leftPos, maxLeft));

      popup.style.left = `${leftPos}px`;

      // Vertically align Slot 2 (the bottom active slot) dead on the typing line (offset 69px from top)
      popup.style.top = `${lineCenterY - 69}px`;
    }

    function renderMainDrumSlots() {
      const total = quickTagFilteredList.length;
      if (total === 0) return;

      const offsets = [-2, -1, 0];

      offsets.forEach((offset, slotIdx) => {
        const slotEl = document.getElementById(`mainReelSlot-${slotIdx}`);
        if (!slotEl) return;

        if (total === 1 && offset !== 0) {
          slotEl.innerHTML = '';
          return;
        }

        const itemIdx = ((quickTagSelectedIndex + offset) % total + total) % total;
        const item = quickTagFilteredList[itemIdx];

        if (!item) {
          slotEl.innerHTML = '';
          return;
        }

        if (offset === 0) {
          // BOTTOM ACTIVE SLOT ON THE TYPING LINE (Flat, no shadow, bold, height 28px)
          if (item.isNew) {
            slotEl.innerHTML = `
              <div class="flex flex-row items-center justify-center gap-1.5 w-full h-[28px] px-2.5 bg-[#C9C9FD] border border-[#000A3A] rounded-xl shadow-none">
                <span class="text-[#FE8A5F] font-black text-xs shrink-0 select-none">+</span>
                <span class="text-[#000A3A] font-black text-xs shrink-0 select-none">#</span>
                <bdi class="truncate font-bold text-[#000A3A] text-[13px] leading-tight">${escapeHtml(item.tag)}</bdi>
              </div>
            `;
          } else {
            slotEl.innerHTML = `
              <div class="flex flex-row items-center justify-center gap-1.5 w-full h-[28px] px-2.5 bg-[#C9C9FD] border border-[#000A3A] rounded-xl shadow-none">
                <span class="text-[#000A3A] font-black text-xs shrink-0 select-none">#</span>
                <bdi class="truncate font-bold text-[#000A3A] text-[13px] leading-tight">${escapeHtml(item.tag)}</bdi>
              </div>
            `;
          }
          slotEl.style.opacity = '1';
          slotEl.style.transform = 'scale(1)';
        } else if (offset === -1) {
          // UPPER SLOT (immediately above active, semi-bold, height 24px)
          if (item.isNew) {
            slotEl.innerHTML = `
              <div class="flex flex-row items-center justify-center gap-1 w-full h-[24px] min-w-0 px-1">
                <span class="text-[#FE8A5F] font-bold text-[11px] shrink-0 select-none">+</span>
                <span class="text-[#000A3A]/70 font-bold text-[11px] shrink-0 select-none">#</span>
                <bdi class="truncate font-semibold text-[#000A3A]/85 text-[12px] leading-tight">${escapeHtml(item.tag)}</bdi>
              </div>
            `;
          } else {
            slotEl.innerHTML = `
              <div class="flex flex-row items-center justify-center gap-1 w-full h-[24px] min-w-0 px-1">
                <span class="text-[#000A3A]/60 font-bold text-[11px] shrink-0 select-none">#</span>
                <bdi class="truncate font-semibold text-[#000A3A]/85 text-[12px] leading-tight">${escapeHtml(item.tag)}</bdi>
              </div>
            `;
          }
          slotEl.style.opacity = '0.75';
          slotEl.style.transform = 'scale(0.97)';
        } else {
          // TOP-MOST SLOT (-2, semi-bold, height 24px)
          if (item.isNew) {
            slotEl.innerHTML = `
              <div class="flex flex-row items-center justify-center gap-1 w-full h-[24px] min-w-0 px-1">
                <span class="text-[#FE8A5F]/70 text-[10px] font-bold shrink-0 select-none">+</span>
                <span class="text-[#000A3A]/50 text-[10px] font-bold shrink-0 select-none">#</span>
                <bdi class="truncate font-semibold text-[#000A3A]/60 text-[11px] leading-tight">${escapeHtml(item.tag)}</bdi>
              </div>
            `;
          } else {
            slotEl.innerHTML = `
              <div class="flex flex-row items-center justify-center gap-1 w-full h-[24px] min-w-0 px-1">
                <span class="text-[#000A3A]/40 text-[10px] font-bold shrink-0 select-none">#</span>
                <bdi class="truncate font-semibold text-[#000A3A]/60 text-[11px] leading-tight">${escapeHtml(item.tag)}</bdi>
              </div>
            `;
          }
          slotEl.style.opacity = '0.35';
          slotEl.style.transform = 'scale(0.92)';
        }
      });
    }

    function rollMainDrum(direction) {
      if (!quickTagFilteredList || quickTagFilteredList.length === 0) return;
      const total = quickTagFilteredList.length;
      quickTagSelectedIndex = ((quickTagSelectedIndex + direction) % total + total) % total;
      renderMainDrumSlots();
      updateMainPickerPosition();
      SoundEngine.playClick?.();
    }

    function onMainReelSlotClick(offset) {
      if (offset === 0) {
        const target = quickTagFilteredList[quickTagSelectedIndex];
        if (target) selectQuickTag(target.tag);
      } else {
        rollMainDrum(offset);
      }
    }

    function closeQuickTagPopup() {
      const popup = document.getElementById('quickTagAutocompletePopup');
      if (popup) {
        popup.classList.add('hidden');
        popup.classList.remove('flex');
      }
      isQuickTagPopupOpen = false;
      quickTagSelectedIndex = 0;
      quickTagFilteredList = [];
    }

    function selectQuickTag(tagName, e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const clean = (tagName || '').trim().replace(/^#+/, '');
      if (!clean) return;

      if (!selectedQuickTags.some(t => t.toLowerCase() === clean.toLowerCase())) {
        selectedQuickTags.push(clean);
      }

      saveCustomTag(clean);
      renderAllFilterChips();

      const input = document.getElementById('bottomQuickInput');
      if (input) {
        const cursor = input.selectionStart != null ? input.selectionStart : input.value.length;
        const textBefore = input.value.slice(0, cursor);
        const textAfter = input.value.slice(cursor);

        const cleanedBefore = textBefore.replace(/#([^\s#]*)$/, '').trimEnd();
        const nextBefore = cleanedBefore.length > 0 ? (cleanedBefore + ' ') : '';
        input.value = nextBefore + textAfter.trimStart();
        const newPos = nextBefore.length;
        input.setSelectionRange(newPos, newPos);
        input.focus();
      }

      closeQuickTagPopup();
      renderQuickSelectedTags();
      SoundEngine.playClick?.();
    }

    function renderQuickSelectedTags() {
      const container = document.getElementById('quickTagsSelectedList');
      if (!container) return;

      if (selectedQuickTags.length === 0) {
        container.innerHTML = '';
        return;
      }

      container.innerHTML = selectedQuickTags.map(tag => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#000A3A] text-white border border-[#000A3A] text-xs font-bold shadow-[2px_2px_0px_#000A3A] animate-tag-pill shrink-0 select-none">
          <span class="text-[#FE8A5F] font-black">#</span>
          <span>${escapeHtml(tag)}</span>
          <button type="button" 
                  onclick="removeQuickSelectedTag('${escapeHtml(tag)}', event)" 
                  class="hover:text-[#FE8A5F] text-[11px] font-black ml-0.5 transition cursor-pointer leading-none" 
                  title="Remove tag">✕</button>
        </span>
      `).join('');
    }

    function removeQuickSelectedTag(tag, e) {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      const clean = (tag || '').trim().replace(/^#+/, '');
      const idx = selectedQuickTags.findIndex(t => t.toLowerCase() === clean.toLowerCase());
      if (idx !== -1) {
        selectedQuickTags.splice(idx, 1);
        renderQuickSelectedTags();
        SoundEngine.playClick?.();
      }
      const input = document.getElementById('bottomQuickInput');
      if (input) input.focus();
    }

    let lastMainWheelTime = 0;
    function handleMainDrumWheel(e) {
      e.preventDefault();
      e.stopPropagation();
      const now = Date.now();
      if (now - lastMainWheelTime < 60) return;
      lastMainWheelTime = now;

      if (e.deltaY > 0) {
        rollMainDrum(1);
      } else if (e.deltaY < 0) {
        rollMainDrum(-1);
      }
    }

    function autoResizeBottomInput() {
      const input = document.getElementById('bottomQuickInput');
      if (!input) return;
      input.style.height = 'auto';
      const scrollH = input.scrollHeight;
      const targetH = Math.max(24, Math.min(scrollH, 120));
      input.style.height = targetH + 'px';
      input.style.overflowY = scrollH > 120 ? 'auto' : 'hidden';
    }
    window.autoResizeBottomInput = autoResizeBottomInput;

    document.addEventListener('DOMContentLoaded', () => {
      autoResizeBottomInput();
      const mainPickerEl = document.getElementById('quickTagAutocompletePopup');
      if (mainPickerEl) mainPickerEl.addEventListener('wheel', handleMainDrumWheel, { passive: false });

      const bottomQuickInputEl = document.getElementById('bottomQuickInput');
      if (bottomQuickInputEl) {
        bottomQuickInputEl.addEventListener('wheel', (e) => {
          if (isQuickTagPopupOpen) {
            handleMainDrumWheel(e);
          }
        }, { passive: false });
        bottomQuickInputEl.addEventListener('click', (e) => {
          if (typeof SmartInputEngine !== 'undefined') {
            SmartInputEngine.handleSmartClick(e, bottomQuickInputEl);
          }
        });
      }
    });

    function onBottomInputKey(e) {
      // 5-Slot Drum Reel keyboard navigation when tag autocomplete popup is open
      if (isQuickTagPopupOpen && quickTagFilteredList.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          rollMainDrum(1);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          rollMainDrum(-1);
          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          const targetItem = quickTagFilteredList[quickTagSelectedIndex];
          if (targetItem) {
            selectQuickTag(targetItem.tag);
          } else {
            closeQuickTagPopup();
          }
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          closeQuickTagPopup();
          return;
        }
      }

      // Backspace on empty input removes the most recent framed tag
      if (e.key === 'Backspace') {
        const input = e.target;
        if (input.selectionStart === 0 && input.selectionEnd === 0 && selectedQuickTags.length > 0) {
          e.preventDefault();
          removeQuickSelectedTag(selectedQuickTags[selectedQuickTags.length - 1]);
          return;
        }
      }

      if (typeof SmartInputEngine !== 'undefined') {
        SmartInputEngine.handleSmartKeyDown(e, e.target, {
          allowSubmitOnEnter: !e.shiftKey,
          onSubmit: () => submitBottomQuickNote()
        });
        if (e.defaultPrevented) {
          setTimeout(autoResizeBottomInput, 0);
          return;
        }
      }

      if (e.key === 'Enter') {
        if (e.shiftKey) {
          setTimeout(autoResizeBottomInput, 0);
          return;
        }
        e.preventDefault();
        submitBottomQuickNote();
      }
    }

    function submitBottomQuickNote() {
      const input = document.getElementById('bottomQuickInput');
      const val = input.value.trim();
      if (!val && selectedQuickTags.length === 0) return;

      closeQuickTagPopup();
      triggerSaveCelebration(val);
      input.value = '';
      autoResizeBottomInput();
      applySmartBiDi(input);
    }

    function triggerSaveCelebration(text) {
      // 1. Mascot jumps happily in SUCCESS state with saved.svg!
      if (zzzBox) {
        zzzBox.style.transition = 'all 0.16s ease-out';
        zzzBox.style.opacity = '0';
        zzzBox.style.transform = 'translateY(-12px) scale(0.65)';
      }
      if (sparklesBox) sparklesBox.classList.remove('hidden');

      // Switch to success vector mascot (saved.svg)
      if (mascotPeekingImg) {
        mascotPeekingImg.className = "absolute inset-0 w-[79px] h-auto object-contain block drop-shadow-none translate-y-[80px] pointer-events-none";
      }
      if (mascotSleepingImg) {
        mascotSleepingImg.className = "absolute inset-0 w-[79px] h-auto object-contain block drop-shadow-none translate-y-[80px] pointer-events-none";
      }
      if (mascotSavedImg) {
        mascotSavedImg.className = "absolute bottom-[-3px] right-[7px] w-[64px] h-[86px] object-contain block drop-shadow-none translate-y-0 pointer-events-none transition-transform duration-200";
      }

      if (mascotDualStage) {
        mascotDualStage.classList.remove('animate-mascot-jump');
        void mascotDualStage.offsetWidth; // Trigger reflow
        mascotDualStage.classList.add('animate-mascot-jump');
      }

      // 2. Change input placeholder to feedback
      const input = document.getElementById('bottomQuickInput');
      const oldPlaceholder = input.placeholder;
      input.placeholder = "Note saved!";
      input.classList.add('text-[#FE8C61]');

      // 3. Add note to state & local file
      const newId = Date.now();
      const noteText = text || (selectedQuickTags.length > 0 ? `#${selectedQuickTags.join(' #')}` : 'New note');
      const { title, excerpt } = splitNoteTitleAndContent(noteText);
      const autoDays = (appSettings && appSettings.autoReviewReminderDays) ? Number(appSettings.autoReviewReminderDays) : 3;

      // Ensure newly captured note sits at the very top of stream
      notes.filter(n => !n.pinned).forEach(n => {
        if (n.streamOrder != null) n.streamOrder += 1;
      });

      let assignedTags = [...selectedQuickTags];
      if (assignedTags.length === 0 && currentFilterTag !== 'All') {
        assignedTags.push(currentFilterTag);
      }
      const primaryTag = assignedTags[0] || (currentFilterTag === 'All' ? '' : currentFilterTag);

      const newNote = {
        id: newId,
        title: title,
        excerpt: excerpt,
        tag: primaryTag,
        tags: assignedTags,
        time: "Just now",
        createdAt: newId,
        updatedAt: newId,
        pinned: false,
        archived: false,
        reminder: null,
        needsReview: true, // Captured notes start in Reminders queue!
        autoReminderDays: autoDays,
        autoReminderTimestamp: newId + (autoDays * 24 * 60 * 60 * 1000),
        autoReminderTriggered: false,
        streamOrder: 1
      };
      setNoteTags(newNote, assignedTags);
      notes.unshift(newNote);
      persistNotes();
      renderNotes();
      updateSidebarCounts();

      // Persist any new tags and refresh sidebar
      assignedTags.forEach(t => saveCustomTag(t));
      renderAllFilterChips();

      // Clear quick capture tags state
      selectedQuickTags = [];
      renderQuickSelectedTags();

      const card = document.getElementById(`note-card-${newId}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      SoundEngine.playDrop();
      showToast("Note saved!", ICONS.check);

      // 4. Reset after celebration
      setTimeout(() => {
        if (mascotDualStage) {
          mascotDualStage.classList.remove('animate-mascot-jump');
        }
        if (mascotSavedImg) {
          mascotSavedImg.className = "absolute bottom-[-3px] right-[7px] w-[64px] h-[86px] object-contain block drop-shadow-none translate-y-[130px] pointer-events-none transition-transform duration-200";
        }
        updateBottomQuickInputPlaceholder();
        input.classList.remove('text-[#FE8C61]');
        isTyping = false;
        putMascotToSleep();
      }, 1400);
    }

    function handleMascotClick() {
      wakeMascotUp();
      const input = document.getElementById('bottomQuickInput');
      if (input) {
        input.focus();
        showToast("Wisp is awake! What's on your mind?", ICONS.check);
      }
    }

    // ========================================================