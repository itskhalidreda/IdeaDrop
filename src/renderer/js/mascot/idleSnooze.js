// IdeaDrop - Idle Snooze Engine (0.0% CPU Optimization)
// Halts 60fps compositor swapchain when user is idle for 6 seconds
// Resumes immediately with zero lag upon any cursor or key event
var idleTimer = null;
const IDLE_TIMEOUT_MS = 6000;

function resetIdleTimer() {
  if (document.body.classList.contains('app-idle')) {
    document.body.classList.remove('app-idle');
  }
  clearTimeout(idleTimer);
  if (!document.body.classList.contains('modal-open') && !document.body.classList.contains('app-inactive')) {
    idleTimer = setTimeout(() => {
      document.body.classList.add('app-idle');
      if (typeof window.gc === 'function') {
        try { window.gc(); } catch (_) {}
      }
    }, IDLE_TIMEOUT_MS);
  }
}
window.resetIdleTimer = resetIdleTimer;

function initIdleSnooze() {
  ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart'].forEach(evt => {
    window.addEventListener(evt, resetIdleTimer, { passive: true });
  });
  resetIdleTimer();

  // Pause animations when window is inactive or blurred to save CPU and battery
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      document.body.classList.add('app-inactive');
    } else {
      document.body.classList.remove('app-inactive');
      if (typeof window.resetIdleTimer === 'function') window.resetIdleTimer();
    }
  });
  window.addEventListener('blur', () => {
    document.body.classList.add('app-inactive');
  });
  window.addEventListener('focus', () => {
    document.body.classList.remove('app-inactive');
    if (typeof window.resetIdleTimer === 'function') window.resetIdleTimer();
  });
}
