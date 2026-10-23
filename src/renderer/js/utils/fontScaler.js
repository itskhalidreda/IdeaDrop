// IdeaDrop - Text Size & Accessibility
    // TEXT SIZE & ACCESSIBILITY PREFERENCES
    // ========================================================
    const FONT_SCALES = {
      small: { root: '14.5px', label: 'Small', percent: '90%' },
      normal: { root: '16px', label: 'Default', percent: '100%' },
      large: { root: '18.5px', label: 'Large', percent: '115%' },
      xlarge: { root: '21px', label: 'Huge', percent: '130%' }
    };

    function setFontScalePreference(scaleKey, showNotification = true) {
      if (!FONT_SCALES[scaleKey]) scaleKey = 'normal';
      appSettings.fontScale = scaleKey;
      applyFontScale(scaleKey);
      saveAppSettings();
      updateFontScaleUI(scaleKey);
      if (showNotification) {
        const item = FONT_SCALES[scaleKey];
        SoundEngine.playClick?.();
        showToast(`Text Size: ${item.label} (${item.percent})`, ICONS.check);
      }
    }

    function applyFontScale(scaleKey) {
      const item = FONT_SCALES[scaleKey] || FONT_SCALES.normal;
      document.documentElement.style.fontSize = item.root;
      document.body.classList.remove('font-scale-small', 'font-scale-normal', 'font-scale-large', 'font-scale-xlarge');
      document.body.classList.add(`font-scale-${scaleKey}`);
    }

    function updateFontScaleUI(scaleKey) {
      const item = FONT_SCALES[scaleKey] || FONT_SCALES.normal;
      const badge = document.getElementById('prefFontPercentBadge');
      if (badge) badge.innerText = item.percent;

      const mapping = {
        small: 'prefFontSmall',
        normal: 'prefFontNormal',
        large: 'prefFontLarge',
        xlarge: 'prefFontXLarge'
      };
      Object.keys(mapping).forEach(k => {
        const btn = document.getElementById(mapping[k]);
        if (btn) {
          btn.className = (k === scaleKey) ? "font-scale-chip active-font-scale" : "font-scale-chip";
        }
      });
    }

    function adjustFontScaleStep(direction) {
      const keys = ['small', 'normal', 'large', 'xlarge'];
      const current = appSettings.fontScale || 'normal';
      let idx = keys.indexOf(current);
      if (idx === -1) idx = 1;
      let nextIdx = idx + direction;
      if (nextIdx < 0) nextIdx = 0;
      if (nextIdx >= keys.length) nextIdx = keys.length - 1;
      setFontScalePreference(keys[nextIdx], true);
    }



    // ==========================================
