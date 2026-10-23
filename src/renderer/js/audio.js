// IdeaDrop - Audio Engine
    // CALM NEO-BRUTALIST AUDIO ENGINE (WEB AUDIO API SYNTHESIS)
    // ========================================================
    const SoundEngine = {
      ctx: null,
      enabled: localStorage.getItem('ideadrop_sound_effects') !== 'false',
      volumes: {
        master: 100,
        hover: 100,
        click: 80,
        capture: 85,
        success: 80,
        pin: 75,
        delete: 80
      },

      init() {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
        this.loadVolumes();
      },

      loadVolumes() {
        try {
          const saved = localStorage.getItem('ideadrop_sound_volumes');
          if (saved) {
            this.volumes = { ...this.volumes, ...JSON.parse(saved) };
          }
        } catch (_) {}
      },

      saveVolumes() {
        localStorage.setItem('ideadrop_sound_volumes', JSON.stringify(this.volumes));
      },

      setVolume(soundName, val) {
        const num = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
        this.volumes[soundName] = num;
        this.saveVolumes();
        if (this.enabled) {
          if (soundName === 'hover') this.playHover();
          else if (soundName === 'click') this.playClick();
          else if (soundName === 'capture') this.playDrop();
          else if (soundName === 'success') this.playSuccess();
          else if (soundName === 'pin') this.playPin();
          else if (soundName === 'delete') this.playDelete();
          else if (soundName === 'master') this.playClick();
        }
      },

      // 1. Hover Enter: Crisp 10ms tactile micro-tick (880Hz -> 420Hz)
      playHover() {
        if (!this.enabled) return;
        const masterMult = (this.volumes.master / 100);
        const v = (this.volumes.hover / 100) * masterMult;
        if (v <= 0) return;
        try {
          this.init();
          if (!this.ctx) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(420, now + 0.01);

          gain.gain.setValueAtTime(0.03 * v, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.01);

          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.012);
        } catch (_) {}
      },

      // 2. Idea Capture: Same delightful marimba completion chime as success
      playDrop() {
        if (!this.enabled) return;
        const masterMult = (this.volumes.master / 100);
        const v = (this.volumes.capture / 100) * masterMult;
        if (v <= 0) return;
        try {
          this.init();
          if (!this.ctx) return;
          const now = this.ctx.currentTime;

          const osc1 = this.ctx.createOscillator();
          const gain1 = this.ctx.createGain();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(659.25, now);
          gain1.gain.setValueAtTime(0.09 * v, now);
          gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          osc1.connect(gain1);
          gain1.connect(this.ctx.destination);
          osc1.start(now);
          osc1.stop(now + 0.19);

          const osc2 = this.ctx.createOscillator();
          const gain2 = this.ctx.createGain();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(880, now + 0.05);
          gain2.gain.setValueAtTime(0.11 * v, now + 0.05);
          gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
          osc2.connect(gain2);
          gain2.connect(this.ctx.destination);
          osc2.start(now + 0.05);
          osc2.stop(now + 0.29);
        } catch (_) {}
      },

      // 3. Success Chime: Marimba completion chord
      playSuccess() {
        if (!this.enabled) return;
        const masterMult = (this.volumes.master / 100);
        const v = (this.volumes.success / 100) * masterMult;
        if (v <= 0) return;
        try {
          this.init();
          if (!this.ctx) return;
          const now = this.ctx.currentTime;

          const osc1 = this.ctx.createOscillator();
          const gain1 = this.ctx.createGain();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(659.25, now);
          gain1.gain.setValueAtTime(0.09 * v, now);
          gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          osc1.connect(gain1);
          gain1.connect(this.ctx.destination);
          osc1.start(now);
          osc1.stop(now + 0.19);

          const osc2 = this.ctx.createOscillator();
          const gain2 = this.ctx.createGain();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(880, now + 0.05);
          gain2.gain.setValueAtTime(0.11 * v, now + 0.05);
          gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
          osc2.connect(gain2);
          gain2.connect(this.ctx.destination);
          osc2.start(now + 0.05);
          osc2.stop(now + 0.29);
        } catch (_) {}
      },

      // 4. Pin Snap: Crisp magnetic latch
      playPin() {
        if (!this.enabled) return;
        const masterMult = (this.volumes.master / 100);
        const v = (this.volumes.pin / 100) * masterMult;
        if (v <= 0) return;
        try {
          this.init();
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(1100, this.ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(450, this.ctx.currentTime + 0.02);

          gain.gain.setValueAtTime(0.07 * v, this.ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.02);

          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start();
          osc.stop(this.ctx.currentTime + 0.022);
        } catch (_) {}
      },

      // 5. Delete Rustle: Soft double-tap rustle
      playDelete() {
        if (!this.enabled) return;
        const masterMult = (this.volumes.master / 100);
        const v = (this.volumes.delete / 100) * masterMult;
        if (v <= 0) return;
        try {
          this.init();
          if (!this.ctx) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(260, now);
          osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);

          gain.gain.setValueAtTime(0.08 * v, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.055);
        } catch (_) {}
      },

      // 6. Tactile Button Click: Crisp mechanical switch snap
      playClick() {
        if (!this.enabled) return;
        const masterMult = (this.volumes.master / 100);
        const v = (this.volumes.click / 100) * masterMult;
        if (v <= 0) return;
        try {
          this.init();
          if (!this.ctx) return;
          const now = this.ctx.currentTime;

          // Crisp mechanical transient snap
          const osc1 = this.ctx.createOscillator();
          const gain1 = this.ctx.createGain();
          osc1.type = 'triangle';
          osc1.frequency.setValueAtTime(1400, now);
          osc1.frequency.exponentialRampToValueAtTime(500, now + 0.008);
          gain1.gain.setValueAtTime(0.09 * v, now);
          gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.01);
          osc1.connect(gain1);
          gain1.connect(this.ctx.destination);
          osc1.start(now);
          osc1.stop(now + 0.012);

          // Solid mechanical bottom-out body
          const osc2 = this.ctx.createOscillator();
          const gain2 = this.ctx.createGain();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(480, now);
          osc2.frequency.exponentialRampToValueAtTime(240, now + 0.016);
          gain2.gain.setValueAtTime(0.07 * v, now);
          gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
          osc2.connect(gain2);
          gain2.connect(this.ctx.destination);
          osc2.start(now);
          osc2.stop(now + 0.02);
        } catch (_) {}
      }
    };

    function toggleSoundPreference(enabled) {
      SoundEngine.enabled = Boolean(enabled);
      localStorage.setItem('ideadrop_sound_effects', String(enabled));
      if (enabled) {
        SoundEngine.playHover();
      }
    }

    function handleVolumeChange(soundName, val) {
      const num = parseInt(val, 10);
      SoundEngine.setVolume(soundName, num);
      const label = document.getElementById(`volLabel${capitalize(soundName)}`);
      if (label) label.innerText = `${num}%`;
    }

    // Global Delegated Hover Sound Handler (Exactly once on enter, silent on inner elements)
    const INTERACTIVE_SELECTOR = 'button, a, .note-card, .sidebar-tab-btn, .settings-tab-btn, .settings-sidebar-tab-btn, .filter-tag-btn, [data-hover-sound]';
    let lastEnteredElement = null;
    let lastEnteredTime = 0;

    document.addEventListener('mouseover', (e) => {
      if (!SoundEngine.enabled) return;
      const target = e.target.closest(INTERACTIVE_SELECTOR);
      if (!target) return;

      const fromTarget = e.relatedTarget ? e.relatedTarget.closest(INTERACTIVE_SELECTOR) : null;

      // 1. Moving between children inside the EXACT SAME button/card -> SILENT!
      if (target === fromTarget) return;

      // 2. Moving from an action button back into its parent note card -> card already entered, SILENT!
      if (fromTarget && target.contains(fromTarget)) return;

      // 3. Prevent micro border jitter on the SAME element within 35ms
      const now = Date.now();
      if (target === lastEnteredElement && (now - lastEnteredTime < 35)) return;

      lastEnteredElement = target;
      lastEnteredTime = now;
      SoundEngine.playHover();
    });

    // Global Delegated Tactile Click Handler (Instant 0ms physical click feedback)
    document.addEventListener('pointerdown', (e) => {
      if (!SoundEngine.enabled) return;
      if (e.button !== 0) return; // Only primary mouse button

      const target = e.target.closest('button, .note-card, .sidebar-tab-btn, .settings-tab-btn, a, input[type="checkbox"], input[type="radio"], [role="button"], .neo-btn');
      if (!target) return;

      SoundEngine.playClick();
    });

    // Check if running in Electron environment
