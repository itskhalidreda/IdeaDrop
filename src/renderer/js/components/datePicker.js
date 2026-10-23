// IdeaDrop - Custom Date & Time Picker & Reminders
    // MODAL STATE & PERFORMANCE OPTIMIZATION
    // ========================================================
    function updateModalOpenState() {
      const anyModalOpen = Boolean(
        (document.getElementById('settingsModal') && !document.getElementById('settingsModal').classList.contains('hidden')) ||
        (document.getElementById('noteDetailModal') && !document.getElementById('noteDetailModal').classList.contains('hidden')) ||
        (document.getElementById('reminderModal') && !document.getElementById('reminderModal').classList.contains('hidden')) ||
        (document.getElementById('newTagModal') && !document.getElementById('newTagModal').classList.contains('hidden')) ||
        (document.getElementById('updateAvailableModal') && !document.getElementById('updateAvailableModal').classList.contains('hidden')) ||
        (document.getElementById('whatsNewModal') && !document.getElementById('whatsNewModal').classList.contains('hidden')) ||
        (document.getElementById('customConfirmModal') && !document.getElementById('customConfirmModal').classList.contains('hidden'))
      );
      if (anyModalOpen) {
        document.body.classList.add('modal-open');
      } else {
        document.body.classList.remove('modal-open');
      }
    }
    const updateModalOpenClass = updateModalOpenState;


    // ========================================================
    // REMINDER SYSTEM & ACTIVE STATE CONTROLS
    // ========================================================
    // isNoteReminderActive is defined authoritatively in helpers.js

    function cleanupExpiredReminders() {
      if (!Array.isArray(notes)) return;
      let changed = false;
      const now = Date.now();
      notes.forEach(n => {
        if (n.reminderTimestamp && !n.reminderTriggered && Number(n.reminderTimestamp) <= now) {
          n.reminderTriggered = true;
          n.needsReview = true;
          n.updatedAt = now;
          changed = true;
        }
      });
      if (changed) {
        persistNotes();
        renderNotes();
        updateSidebarCounts();
      }
    }

    // ========================================================
    // CALM NEO-BRUTALIST CUSTOM DATE & TIME PICKER STATE
    // ========================================================
    let pickerViewingYear = new Date().getFullYear();
    let pickerViewingMonth = new Date().getMonth(); // 0-11
    let pickerSelectedYear = new Date().getFullYear();
    let pickerSelectedMonth = new Date().getMonth();
    let pickerSelectedDay = new Date().getDate();
    let pickerAmPm = 'AM';

    function setPickerAmPm(period) {
      pickerAmPm = period;
      const btnAm = document.getElementById('pickerBtnAm');
      const btnPm = document.getElementById('pickerBtnPm');
      if (btnAm && btnPm) {
        const baseClass = "flex-1 h-full rounded-lg text-xs flex items-center justify-center cursor-pointer transition-colors select-none border";
        if (period === 'AM') {
          btnAm.className = `${baseClass} font-black bg-[#C9C9FD] text-[#000A3A] border-[#000A3A]`;
          btnPm.className = `${baseClass} font-bold text-[#6B696F] hover:text-[#000A3A] border-transparent`;
        } else {
          btnAm.className = `${baseClass} font-bold text-[#6B696F] hover:text-[#000A3A] border-transparent`;
          btnPm.className = `${baseClass} font-black bg-[#C9C9FD] text-[#000A3A] border-[#000A3A]`;
        }
      }
      updatePickerPreview();
    }

    let pickerRepeatDays = [];
    const REPEAT_DAYS_ORDER = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const DAY_NAME_TO_INDEX = { 'SU': 0, 'MO': 1, 'TU': 2, 'WE': 3, 'THU': 4, 'TH': 4, 'FR': 5, 'SA': 6 };

    function togglePickerRepeatDay(dayCode) {
      if (!dayCode) return;
      const key = dayCode.slice(0, 2);
      const upper = key.toUpperCase();
      const existingIdx = pickerRepeatDays.findIndex(d => d.slice(0, 2).toUpperCase() === upper);
      if (existingIdx > -1) {
        pickerRepeatDays.splice(existingIdx, 1);
      } else {
        const canonical = REPEAT_DAYS_ORDER.find(d => d.toUpperCase() === upper) || dayCode;
        pickerRepeatDays.push(canonical);
      }
      renderRepeatDaysUI();
    }

    function renderRepeatDaysUI() {
      REPEAT_DAYS_ORDER.forEach(day => {
        const btn = document.getElementById(`repeatDayBtn_${day}`);
        if (btn) {
          const isActive = pickerRepeatDays.some(d => d.slice(0, 2).toUpperCase() === day.toUpperCase());
          const baseClass = "w-full aspect-square rounded-xl text-xs flex items-center justify-center cursor-pointer transition-colors select-none border-2";
          if (isActive) {
            btn.className = `${baseClass} font-black bg-[#C9C9FD] text-[#000A3A] border-[#000A3A]`;
          } else {
            btn.className = `${baseClass} font-bold text-[#6B696F] hover:text-[#000A3A] hover:bg-[#FAF7F5] hover:border-[#000A3A]/20 border-transparent`;
          }
        }
      });
    }

    function getNextRepeatOccurrence(note) {
      if (!note || !Array.isArray(note.reminderRepeatDays) || note.reminderRepeatDays.length === 0) return null;
      const targetIndices = note.reminderRepeatDays.map(d => DAY_NAME_TO_INDEX[d.slice(0, 2).toUpperCase()]).filter(n => n !== undefined);
      if (targetIndices.length === 0) return null;

      const baseDate = note.reminderTimestamp ? new Date(Number(note.reminderTimestamp)) : new Date();
      const hr = baseDate.getHours();
      const min = baseDate.getMinutes();

      const now = new Date();
      for (let offset = 1; offset <= 14; offset++) {
        const candidate = new Date(now);
        candidate.setDate(now.getDate() + offset);
        candidate.setHours(hr, min, 0, 0);
        if (targetIndices.includes(candidate.getDay()) && candidate.getTime() > Date.now()) {
          return candidate;
        }
      }
      return null;
    }

    function changePickerMonth(delta) {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();

      let targetMonth = pickerViewingMonth + delta;
      let targetYear = pickerViewingYear;
      if (targetMonth < 0) {
        targetMonth = 11;
        targetYear--;
      } else if (targetMonth > 11) {
        targetMonth = 0;
        targetYear++;
      }

      // Do not allow going before current month of current year
      if (targetYear < currentYear || (targetYear === currentYear && targetMonth < currentMonth)) {
        return;
      }

      pickerViewingYear = targetYear;
      pickerViewingMonth = targetMonth;
      renderCustomCalendar();
    }

    function selectPickerDate(year, month, day) {
      const target = new Date(year, month, day, 23, 59, 59);
      if (target.getTime() < Date.now()) {
        showToast("Cannot select a date in the past", ICONS.warning);
        return;
      }
      pickerSelectedYear = year;
      pickerSelectedMonth = month;
      pickerSelectedDay = day;
      renderCustomCalendar();
      updatePickerPreview();
    }


    function onPickerHourChange(el) {
      let val = parseInt(el.value, 10);
      if (isNaN(val) || val < 1) val = 1;
      if (val > 12) val = 12;
      el.value = String(val).padStart(2, '0');
      updatePickerPreview();
    }

    function onPickerMinuteChange(el) {
      let val = parseInt(el.value, 10);
      if (isNaN(val) || val < 0) val = 0;
      if (val > 59) val = 59;
      el.value = String(val).padStart(2, '0');
      updatePickerPreview();
    }

    function onPickerTimeInput() {
      updatePickerPreview();
    }

    function renderCustomCalendar() {
      const titleEl = document.getElementById('calMonthYearTitle');
      const gridEl = document.getElementById('calDaysGrid');
      const prevBtn = document.getElementById('calPrevMonth');
      if (!titleEl || !gridEl) return;

      const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      titleEl.innerText = `${months[pickerViewingMonth]} ${pickerViewingYear}`;

      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const currentDay = now.getDate();

      // Disable previous month button if at current month
      if (prevBtn) {
        const isCurrentMonth = (pickerViewingYear === currentYear && pickerViewingMonth === currentMonth);
        prevBtn.disabled = isCurrentMonth;
        prevBtn.style.opacity = isCurrentMonth ? '0.3' : '1';
        prevBtn.style.cursor = isCurrentMonth ? 'not-allowed' : 'pointer';
      }

      gridEl.innerHTML = '';

      const firstDayOfWeek = new Date(pickerViewingYear, pickerViewingMonth, 1).getDay();
      const daysInMonth = new Date(pickerViewingYear, pickerViewingMonth + 1, 0).getDate();

      // Leading empty placeholders
      for (let i = 0; i < firstDayOfWeek; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = "w-full aspect-square";
        gridEl.appendChild(emptyCell);
      }

      // Day cells
      for (let d = 1; d <= daysInMonth; d++) {
        const dayBtn = document.createElement('button');
        dayBtn.type = "button";
        dayBtn.innerText = d;

        const isToday = (pickerViewingYear === currentYear && pickerViewingMonth === currentMonth && d === currentDay);
        const isSelected = (pickerViewingYear === pickerSelectedYear && pickerViewingMonth === pickerSelectedMonth && d === pickerSelectedDay);
        const dayCheck = new Date(pickerViewingYear, pickerViewingMonth, d, 23, 59, 59);
        const isPast = dayCheck.getTime() < now.getTime();

        const baseClass = "w-full aspect-square rounded-xl text-xs flex items-center justify-center select-none transition-colors border-2";

        if (isPast) {
          dayBtn.className = `${baseClass} font-medium text-[#6B696F]/30 border-transparent cursor-not-allowed`;
          dayBtn.disabled = true;
        } else if (isSelected) {
          dayBtn.className = `${baseClass} font-black bg-[#C9C9FD] text-[#000A3A] border-[#000A3A] cursor-pointer`;
        } else if (isToday) {
          dayBtn.className = `${baseClass} font-bold text-[#000A3A] border-[#FE8A5F] bg-white hover:bg-[#FAF7F5] cursor-pointer`;
        } else {
          dayBtn.className = `${baseClass} font-bold text-[#000A3A] border-transparent hover:border-[#000A3A]/20 hover:bg-[#FAF7F5] cursor-pointer`;
        }

        if (!isPast) {
          dayBtn.onclick = () => selectPickerDate(pickerViewingYear, pickerViewingMonth, d);
        }

        gridEl.appendChild(dayBtn);
      }
    }

    function updatePickerPreview() {
      const hrInput = document.getElementById('pickerHourInput');
      const minInput = document.getElementById('pickerMinuteInput');
      let hr = hrInput ? parseInt(hrInput.value, 10) : 9;
      let min = minInput ? parseInt(minInput.value, 10) : 0;
      if (isNaN(hr) || hr < 1) hr = 12;
      if (hr > 12) hr = 12;
      if (isNaN(min) || min < 0) min = 0;
      if (min > 59) min = 59;

      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const fullDaysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const monthStr = months[pickerSelectedMonth] || 'Oct';
      const minStr = String(min).padStart(2, '0');
      const periodStr = pickerAmPm === 'AM' ? 'A.M.' : 'P.M.';

      const targetD = new Date(pickerSelectedYear, pickerSelectedMonth, pickerSelectedDay);
      const dayName = fullDaysOfWeek[targetD.getDay()] || 'Monday';

      const dayNameEl = document.getElementById('summaryDayName');
      if (dayNameEl) {
        dayNameEl.innerText = dayName.toUpperCase();
      }

      const subtitleEl = document.getElementById('summaryDateTimeSubtitle');
      if (subtitleEl) {
        subtitleEl.innerText = `${pickerSelectedDay} ${monthStr}, ${hr}:${minStr} ${periodStr}`;
      }
    }

    let reminderModalOrigin = 'home';

    function openReminderModal(noteId, event, origin = 'home') {
      if (event && event.stopPropagation) event.stopPropagation();
      currentReminderNoteId = noteId;
      reminderModalOrigin = origin || 'home';
      const note = notes.find(n => n.id === noteId);
      if (!note) return;

      const modal = document.getElementById('reminderModal');
      if (modal) modal.classList.remove('hidden');
      updateModalOpenState();

      // Configure Back vs Cancel button text
      const btnCancel = document.getElementById('btnReminderCancel');
      if (btnCancel) {
        btnCancel.innerText = (origin === 'noteDetail') ? 'Back' : 'Cancel';
      }

      if (isNoteReminderActive(note)) {
        const d = new Date(Number(note.reminderTimestamp));
        pickerViewingYear = d.getFullYear();
        pickerViewingMonth = d.getMonth();
        pickerSelectedYear = d.getFullYear();
        pickerSelectedMonth = d.getMonth();
        pickerSelectedDay = d.getDate();

        let hr = d.getHours();
        const ampm = hr >= 12 ? 'PM' : 'AM';
        if (hr > 12) hr -= 12;
        if (hr === 0) hr = 12;

        const hrInput = document.getElementById('pickerHourInput');
        const minInput = document.getElementById('pickerMinuteInput');
        if (hrInput) hrInput.value = String(hr).padStart(2, '0');
        if (minInput) minInput.value = String(d.getMinutes()).padStart(2, '0');
        setPickerAmPm(ampm);
      } else {
        // Default: today (or tomorrow if past 8pm), 9:00 AM
        const now = new Date();
        if (now.getHours() >= 20) {
          now.setDate(now.getDate() + 1);
        }
        pickerViewingYear = now.getFullYear();
        pickerViewingMonth = now.getMonth();
        pickerSelectedYear = now.getFullYear();
        pickerSelectedMonth = now.getMonth();
        pickerSelectedDay = now.getDate();

        const hrInput = document.getElementById('pickerHourInput');
        const minInput = document.getElementById('pickerMinuteInput');
        if (hrInput) hrInput.value = "09";
        if (minInput) minInput.value = "00";
        setPickerAmPm('AM');
      }

      if (Array.isArray(note.reminderRepeatDays)) {
        pickerRepeatDays = [...note.reminderRepeatDays];
      } else if (typeof note.reminderRepeat === 'string' && note.reminderRepeat.trim()) {
        pickerRepeatDays = note.reminderRepeat.split(',').map(s => s.trim()).filter(Boolean);
      } else {
        pickerRepeatDays = [];
      }
      renderRepeatDaysUI();
      renderCustomCalendar();
      updatePickerPreview();

      // Left Action Button: Remove if active reminder exists, Reset if none
      const btnRemove = document.getElementById('btnRemoveReminder');
      const btnReset = document.getElementById('btnResetReminder');
      if (isNoteReminderActive(note)) {
        if (btnRemove) btnRemove.classList.remove('hidden');
        if (btnReset) btnReset.classList.add('hidden');
      } else {
        if (btnRemove) btnRemove.classList.add('hidden');
        if (btnReset) btnReset.classList.remove('hidden');
      }
    }

    function resetPickerDefaults() {
      const now = new Date();
      if (now.getHours() >= 20) {
        now.setDate(now.getDate() + 1);
      }
      pickerViewingYear = now.getFullYear();
      pickerViewingMonth = now.getMonth();
      pickerSelectedYear = now.getFullYear();
      pickerSelectedMonth = now.getMonth();
      pickerSelectedDay = now.getDate();

      const hrInput = document.getElementById('pickerHourInput');
      const minInput = document.getElementById('pickerMinuteInput');
      if (hrInput) hrInput.value = "09";
      if (minInput) minInput.value = "00";
      setPickerAmPm('AM');

      pickerRepeatDays = [];
      renderRepeatDaysUI();
      renderCustomCalendar();
      updatePickerPreview();
      showToast("Reset schedule to default", ICONS.bellOutline);
    }

    let isReminderClosingTransition = false;

    function closeReminderModal() {
      const modal = document.getElementById('reminderModal');
      if (!modal || modal.classList.contains('hidden')) return;
      if (isReminderClosingTransition) return;

      const wasFromNoteDetail = (reminderModalOrigin === 'noteDetail');
      const targetNoteId = currentReminderNoteId;
      currentReminderNoteId = null;
      reminderModalOrigin = 'home';

      if (wasFromNoteDetail && targetNoteId) {
        const reminderCard = document.getElementById('reminderModalCard');
        const detailModal = document.getElementById('noteDetailModal');
        const detailCard = document.getElementById('noteDetailModalCard');

        if (reminderCard && detailModal && detailCard) {
          isReminderClosingTransition = true;
          reminderCard.classList.remove('modal-swipe-in-left', 'modal-swipe-in-right', 'modal-swipe-out-left', 'tag-view-swipe-in-left', 'tag-view-swipe-in-right', 'tag-view-swipe-out-left');
          reminderCard.classList.add('modal-swipe-out-right');

          setTimeout(() => {
            modal.classList.add('hidden');
            reminderCard.classList.remove('modal-swipe-out-right');

            const cache = window.pendingNoteEditCache && window.pendingNoteEditCache.noteId === targetNoteId
              ? { ...window.pendingNoteEditCache }
              : null;
            window.pendingNoteEditCache = null;

            if (typeof openNoteDetailModal === 'function') {
              openNoteDetailModal(targetNoteId, cache);
            }

            detailCard.classList.remove('modal-swipe-out-left', 'modal-swipe-out-right', 'modal-swipe-in-right', 'tag-view-swipe-out-left', 'tag-view-swipe-out-right', 'tag-view-swipe-in-right');
            detailCard.classList.add('modal-swipe-in-left');

            setTimeout(() => {
              detailCard.classList.remove('modal-swipe-in-left');
              isReminderClosingTransition = false;
            }, 190);
          }, 140);
          return;
        }
      }

      modal.classList.add('hidden');
      updateModalOpenState();

      if (wasFromNoteDetail && targetNoteId && typeof openNoteDetailModal === 'function') {
        const cache = window.pendingNoteEditCache && window.pendingNoteEditCache.noteId === targetNoteId
          ? { ...window.pendingNoteEditCache }
          : null;
        window.pendingNoteEditCache = null;
        openNoteDetailModal(targetNoteId, cache);
      }
    }


    function saveCustomReminder() {
      if (!currentReminderNoteId) return;
      const note = notes.find(n => n.id === currentReminderNoteId);
      if (!note) return;

      const hrInput = document.getElementById('pickerHourInput');
      const minInput = document.getElementById('pickerMinuteInput');

      let hour = hrInput ? parseInt(hrInput.value, 10) : 9;
      if (isNaN(hour) || hour < 1) hour = 12;
      if (hour > 12) hour = 12;

      let minute = minInput ? parseInt(minInput.value, 10) : 0;
      if (isNaN(minute) || minute < 0) minute = 0;
      if (minute > 59) minute = 59;

      if (pickerAmPm === 'PM' && hour < 12) hour += 12;
      if (pickerAmPm === 'AM' && hour === 12) hour = 0;

      const targetDate = new Date(pickerSelectedYear, pickerSelectedMonth, pickerSelectedDay, hour, minute, 0, 0);

      if (targetDate.getTime() <= Date.now()) {
        showToast("Please choose a future date & time!", ICONS.warning);
        return;
      }

      const isToday = targetDate.toDateString() === new Date().toDateString();
      const timeFormatted = targetDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      const formatted = isToday 
        ? `Today, ${timeFormatted}`
        : `${targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${timeFormatted}`;

      note.reminder = formatted;
      note.reminderTimestamp = targetDate.getTime();
      note.reminderRepeatDays = [...pickerRepeatDays];
      note.reminderRepeat = pickerRepeatDays.length > 0 ? pickerRepeatDays.join(', ') : null;
      note.reminderTriggered = false;
      // User set manual reminder -> cancel 3-day auto-reminder completely!
      note.autoReminderTimestamp = null;
      note.autoReminderTriggered = true;
      note.needsReview = true;
      note.updatedAt = Date.now();

      persistNotes();
      showToast(`Reminder set for ${formatted}`, ICONS.bellSolid);
      renderNotes();
      updateSidebarCounts();
      closeReminderModal();
    }

    function clearCurrentReminder() {
      if (!currentReminderNoteId) return;
      const note = notes.find(n => n.id === currentReminderNoteId);
      if (note) {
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
        showToast("Reminder removed.", ICONS.bellOutline);
        renderNotes();
        updateSidebarCounts();
      }
      closeReminderModal();
    }

    window.togglePickerRepeatDay = togglePickerRepeatDay;
    window.renderRepeatDaysUI = renderRepeatDaysUI;
    window.getNextRepeatOccurrence = getNextRepeatOccurrence;
    window.resetPickerDefaults = resetPickerDefaults;
    window.setPickerAmPm = setPickerAmPm;
    window.changePickerMonth = changePickerMonth;
    window.openReminderModal = openReminderModal;
    window.closeReminderModal = closeReminderModal;
    window.saveCustomReminder = saveCustomReminder;
    window.clearCurrentReminder = clearCurrentReminder;

    // ========================================================