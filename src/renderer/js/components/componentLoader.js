/**
 * IdeaDrop - Modal & Component Dynamic Loader
 * Loads modular modal templates from disk or network into the DOM container.
 */

async function loadModalComponents() {
  const container = document.getElementById('modalsContainer');
  if (!container) {
    console.error('[ComponentLoader] #modalsContainer element not found in DOM.');
    return;
  }

  try {
    if (window.electronAPI && typeof window.electronAPI.loadModalTemplates === 'function') {
      const templates = await window.electronAPI.loadModalTemplates();
      const keys = Object.keys(templates);
      if (keys.length > 0) {
        container.innerHTML = Object.values(templates).join('\n\n');
        return;
      }
    }

    // Web / browser fetch fallback
    const modalNames = [
      'reminderModal',
      'noteDetailModal',
      'settingsModal',
      'authModal',
      'migrationModal',
      'tagsModal',
      'confirmModal',
      'updateModal'
    ];

    const htmlArray = await Promise.all(
      modalNames.map(async (name) => {
        try {
          const res = await fetch(`./components/modals/${name}.html`);
          if (res.ok) return await res.text();
        } catch (e) {
          console.warn(`[ComponentLoader] Could not fetch ${name}.html:`, e);
        }
        return '';
      })
    );

    container.innerHTML = htmlArray.filter(Boolean).join('\n\n');
  } catch (err) {
    console.error('[ComponentLoader] Failed to load modal component templates:', err);
  }
}

window.loadModalComponents = loadModalComponents;
