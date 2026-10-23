// IdeaDrop - Mascot Eye Tracking
    // INTERACTIVE MASCOT EYE-TRACKING SYSTEM (Zero-overhead RAF)
    // ========================================================
    let mascotEyeRaf = null;
    let lastMouseClientX = window.innerWidth / 2;
    let lastMouseClientY = window.innerHeight / 2;
    let hasMousePosition = false;

    function handleMascotMouseMove(e) {
      lastMouseClientX = e.clientX;
      lastMouseClientY = e.clientY;
      hasMousePosition = true;
      if (isMascotAwake && !mascotEyeRaf) {
        mascotEyeRaf = requestAnimationFrame(updateMascotEyes);
      }
    }

    function triggerMascotEyeUpdate() {
      if (isMascotAwake && !mascotEyeRaf) {
        mascotEyeRaf = requestAnimationFrame(updateMascotEyes);
      }
    }

    function resetMascotEyes() {
      if (mascotEyeRaf) {
        cancelAnimationFrame(mascotEyeRaf);
        mascotEyeRaf = null;
      }
      const pupils = document.getElementById('mascotPupils');
      if (pupils) {
        pupils.style.transform = 'translate(0px, 0px)';
      }
    }

    function updateMascotEyes() {
      mascotEyeRaf = null;
      const pupils = document.getElementById('mascotPupils');
      if (!pupils) return;

      if (!isMascotAwake) {
        pupils.style.transform = 'translate(0px, 0px)';
        return;
      }

      const stage = document.getElementById('mascotDualStage');
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      // Center of Wisp's eyes inside the 79x62 mascot viewBox:
      // X is approx 41.3 / 79 = 52.3% of width
      // Y is approx 47.6 / 62 = 76.8% of height
      const eyeCenterX = rect.left + (rect.width * 0.523);
      const eyeCenterY = rect.top + (rect.height * 0.768);

      const dx = lastMouseClientX - eyeCenterX;
      const dy = lastMouseClientY - eyeCenterY;
      const dist = Math.hypot(dx, dy);

      if (dist < 1) {
        pupils.style.transform = 'translate(0px, 0px)';
        return;
      }

      // Smooth responsive distance scaling:
      // When cursor is close, subtle micro-movements to avoid jitter
      // When cursor is far away, clamped to natural maximum so eyes don't distort
      // Max horizontal range: 2.4px, max vertical range: 1.6px
      const reachFactor = Math.min(dist / 70, 1);
      const angle = Math.atan2(dy, dx);
      const moveX = (Math.cos(angle) * 2.4 * reachFactor).toFixed(2);
      const moveY = (Math.sin(angle) * 1.6 * reachFactor).toFixed(2);

      pupils.style.transform = `translate(${moveX}px, ${moveY}px)`;
    }

    window.addEventListener('mousemove', handleMascotMouseMove, { passive: true });
    window.addEventListener('mouseleave', resetMascotEyes);

    // Friendly mascot greeting placeholders
    const MASCOT_PLACEHOLDERS = [
      "Ready when you are... what's on your mind?...",
      "What's inspiring you today?...",
      "Got a quick thought? Let's write it down...",
      "What's on your mind?...",
      "Drop an idea here, I'll keep it safe...",
      "Whisper a thought to me...",
      "What's floating in your head right now?...",
      "Drop a spark before it fades...",
      "Drop your thought, I've got you covered...",
      "Tell me what you're thinking...",
      "I'm all ears! What's on your mind?..."
    ];

    let lastMascotPlaceholderIndex = -1;
    function updateBottomQuickInputPlaceholder() {
      const input = document.getElementById('bottomQuickInput');
      if (!input) return;
      let newIndex;
      do {
        newIndex = Math.floor(Math.random() * MASCOT_PLACEHOLDERS.length);
      } while (newIndex === lastMascotPlaceholderIndex && MASCOT_PLACEHOLDERS.length > 1);
      lastMascotPlaceholderIndex = newIndex;
      input.placeholder = `${MASCOT_PLACEHOLDERS[newIndex]} (Enter)`;
    }

    // ========================================================