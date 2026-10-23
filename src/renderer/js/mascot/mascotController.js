// IdeaDrop - Mascot State Machine
    // MASCOT REACTIVITY & QUICK CAPTURE SYSTEM
    // ========================================================
    const mascotSleepingImg = document.getElementById('mascotSleepingImg');
    const mascotPeekingImg = document.getElementById('mascotPeekingImg');
    const mascotSavedImg = document.getElementById('mascotSavedImg');
    const mascotDualStage = document.getElementById('mascotDualStage');
    const zzzBox = document.getElementById('mascotZzzBox');
    const sparklesBox = document.getElementById('mascotSparklesBox');
    let isTyping = false;
    let isMascotAwake = false;
    let sleepTimeout = null;
    let wakePopTimeout = null;
    let settleBedTimeout = null;
    let idleBreatheTimeout = null;

    function onBottomInputFocus() {
      isTyping = true;
      wakeMascotUp();
    }

    function onBottomInputBlur() {
      const val = document.getElementById('bottomQuickInput').value.trim();
      if (!val && selectedQuickTags.length === 0) {
        isTyping = false;
        putMascotToSleep();
      }
    }

    function onBottomInputChange(val) {
      if (typeof autoResizeBottomInput === 'function') autoResizeBottomInput();
      if (val.trim() || selectedQuickTags.length > 0) {
        isTyping = true;
        wakeMascotUp();
      } else {
        isTyping = false;
        putMascotToSleep();
      }
      applySmartBiDi(document.getElementById('bottomQuickInput'));
      checkQuickTagTrigger();
    }

    function wakeMascotUp() {
      clearTimeout(sleepTimeout);
      clearTimeout(settleBedTimeout);
      clearTimeout(idleBreatheTimeout);

      if (mascotSavedImg) {
        mascotSavedImg.className = "absolute bottom-[-3px] right-[7px] w-[64px] h-[86px] object-contain block drop-shadow-none translate-y-[130px] pointer-events-none transition-transform duration-200";
      }

      if (isMascotAwake) return; // already awake, maintain state
      isMascotAwake = true;

      // 1. Zzz pops away immediately (POP!)
      if (zzzBox) {
        zzzBox.style.transition = 'transform 0.12s ease-in, opacity 0.12s ease-in';
        zzzBox.style.transform = 'translateY(-10px) scale(0)';
        zzzBox.style.opacity = '0';
      }
      if (sparklesBox) sparklesBox.classList.add('hidden');

      // 2. Sleeping mascot physically ducks down into the box (ZERO FADE, 100% solid)
      if (mascotSleepingImg) {
        mascotSleepingImg.className = "absolute inset-0 w-[79px] h-auto object-contain block drop-shadow-none mascot-duck-down";
      }

      // 3. Peeking mascot pops up energetically out of the box with paws landing on rim (ZERO FADE)
      clearTimeout(wakePopTimeout);
      wakePopTimeout = setTimeout(() => {
        if (mascotPeekingImg && isMascotAwake) {
          mascotPeekingImg.className = "absolute inset-0 w-[79px] h-auto object-contain block drop-shadow-none mascot-pop-up";
          triggerMascotEyeUpdate();
        }
      }, 70);
    }

    function putMascotToSleep() {
      clearTimeout(sleepTimeout);
      sleepTimeout = setTimeout(() => {
        if (!isTyping && isMascotAwake && selectedQuickTags.length === 0) {
          isMascotAwake = false;
          resetMascotEyes();
          if (sparklesBox) sparklesBox.classList.add('hidden');

          // 1. Peeking mascot gets drowsy, nods down, sinks into box (ZERO FADE)
          if (mascotPeekingImg) {
            mascotPeekingImg.className = "absolute inset-0 w-[79px] h-auto object-contain block drop-shadow-none mascot-sink-down pointer-events-none";
          }
          if (mascotSavedImg) {
            mascotSavedImg.className = "absolute bottom-[-3px] right-[7px] w-[64px] h-[86px] object-contain block drop-shadow-none translate-y-[130px] pointer-events-none transition-transform duration-200";
          }

          // 2. Sleeping mascot rises out of box and settles into bed (ZERO FADE)
          clearTimeout(settleBedTimeout);
          settleBedTimeout = setTimeout(() => {
            if (!isMascotAwake && mascotSleepingImg) {
              mascotSleepingImg.className = "absolute inset-0 w-[79px] h-auto object-contain block drop-shadow-none mascot-rise-up";
            }
          }, 90);

          // 3. Once fully settled, resume gentle idle breathing and restore peaceful Zzz
          clearTimeout(idleBreatheTimeout);
          idleBreatheTimeout = setTimeout(() => {
            if (!isMascotAwake) {
              if (mascotSleepingImg) {
                mascotSleepingImg.className = "absolute inset-0 w-[79px] h-auto object-contain block drop-shadow-none mascot-sleep-idle";
              }
              if (mascotPeekingImg) {
                mascotPeekingImg.className = "absolute inset-0 w-[79px] h-auto object-contain block drop-shadow-none translate-y-[68px] pointer-events-none";
              }
              if (mascotSavedImg) {
                mascotSavedImg.className = "absolute bottom-[-3px] right-[7px] w-[64px] h-[86px] object-contain block drop-shadow-none translate-y-[130px] pointer-events-none transition-transform duration-200";
              }
              if (zzzBox) {
                zzzBox.style.transition = 'transform 0.4s ease-out, opacity 0.4s ease-out';
                zzzBox.style.transform = 'translateY(0) scale(1)';
                zzzBox.style.opacity = '1';
              }
            }
          }, 450);
        }
      }, 550);
    }

    // ========================================================