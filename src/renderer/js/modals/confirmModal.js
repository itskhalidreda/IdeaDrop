// IdeaDrop - Custom Confirmation Modal
// CUSTOM CALM NEO-BRUTALIST CONFIRMATION MODAL LOGIC
// ========================================================
let customConfirmCallback = null;
let customSecondaryCallback = null;
let customCancelCallback = null;

function showCustomConfirm({
  title,
  message,
  confirmText = 'Delete',
  confirmColor = 'neo-btn-danger',
  cancelText = 'Cancel',
  secondaryText = null,
  onSecondary = null,
  onCancel = null,
  iconType = 'trash',
  onConfirm
}) {
  const modal = document.getElementById('customConfirmModal');
  const titleEl = document.getElementById('confirmModalTitle');
  const msgEl = document.getElementById('confirmModalMsg');
  const confirmBtn = document.getElementById('confirmModalActionBtn');
  const cancelBtn = document.getElementById('confirmModalCancelBtn');
  const secondaryBtn = document.getElementById('confirmModalSecondaryBtn');
  const iconContainer = document.getElementById('confirmModalIcon');

  if (titleEl) titleEl.innerText = title;
  if (msgEl) msgEl.innerText = message;
  if (cancelBtn) cancelBtn.innerText = cancelText;

  const rightGroup = document.getElementById('confirmModalRightGroup');
  const buttonsRow = document.getElementById('confirmModalButtonsRow');

  if (secondaryBtn) {
    if (secondaryText) {
      secondaryBtn.innerText = secondaryText;
      secondaryBtn.classList.remove('hidden');
      if (buttonsRow) buttonsRow.className = "flex items-center justify-between gap-2 w-full";
      if (rightGroup) rightGroup.className = "flex items-center gap-2 flex-1 justify-end";
      if (cancelBtn) cancelBtn.className = "px-3.5 py-2 text-xs font-bold neo-btn-secondary rounded-xl transition cursor-pointer";
      if (confirmBtn) {
        confirmBtn.innerText = confirmText;
        confirmBtn.className = `px-3.5 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${confirmColor}`;
      }
    } else {
      secondaryBtn.classList.add('hidden');
      if (buttonsRow) buttonsRow.className = "flex items-center gap-2 w-full";
      if (rightGroup) rightGroup.className = "flex items-center gap-2 w-full";
      if (cancelBtn) cancelBtn.className = "flex-1 px-3 py-2.5 text-xs font-bold neo-btn-secondary rounded-xl transition cursor-pointer";
      if (confirmBtn) {
        confirmBtn.innerText = confirmText;
        confirmBtn.className = `flex-1 px-3 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${confirmColor}`;
      }
    }
  }

  if (iconContainer) {
    if (iconType === 'trash') {
      iconContainer.className = "w-12 h-12 rounded-2xl bg-white border-2 border-[#000A3A] flex items-center justify-center text-[#FF4D4D] mb-3 shadow-[2px_2px_0px_#000A3A]";
      iconContainer.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;
    } else if (iconType === 'warning') {
      iconContainer.className = "w-12 h-12 rounded-2xl bg-white border-2 border-[#000A3A] flex items-center justify-center text-[#FE8A5F] mb-3 shadow-[2px_2px_0px_#000A3A]";
      iconContainer.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    } else {
      iconContainer.className = "w-12 h-12 rounded-2xl bg-white border-2 border-[#000A3A] flex items-center justify-center text-[#5850EC] mb-3 shadow-[2px_2px_0px_#000A3A]";
      iconContainer.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`;
    }
  }

  customConfirmCallback = onConfirm;
  customSecondaryCallback = onSecondary;
  customCancelCallback = onCancel;
  if (modal) modal.classList.remove('hidden');
  updateModalOpenState();
}

function handleConfirmAction() {
  const modal = document.getElementById('customConfirmModal');
  if (modal) modal.classList.add('hidden');
  updateModalOpenState();
  if (customConfirmCallback) {
    const cb = customConfirmCallback;
    customConfirmCallback = null;
    customSecondaryCallback = null;
    customCancelCallback = null;
    cb();
  }
}

function handleSecondaryAction() {
  const modal = document.getElementById('customConfirmModal');
  if (modal) modal.classList.add('hidden');
  updateModalOpenState();
  if (customSecondaryCallback) {
    const cb = customSecondaryCallback;
    customConfirmCallback = null;
    customSecondaryCallback = null;
    customCancelCallback = null;
    cb();
  }
}

function closeCustomConfirm() {
  const modal = document.getElementById('customConfirmModal');
  if (modal) modal.classList.add('hidden');
  const cancelCb = customCancelCallback;
  customConfirmCallback = null;
  customSecondaryCallback = null;
  customCancelCallback = null;
  updateModalOpenState();
  if (cancelCb) cancelCb();
}

// ========================================================