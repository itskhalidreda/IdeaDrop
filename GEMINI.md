# Strict Code Quality & Architecture Rules

1. Single Source of Truth & Zero Redundancy:
   - Every state, configuration, and helper function must have a single authoritative source.
   - Never duplicate logic or create parallel event listeners for the same action.

2. Immediate Pruning of Dead Code:
   - When a feature, button, or workflow is removed or redesigned, immediately delete its corresponding functions, IPC handlers, styles, and state variables. Never leave orphan/zombie code.

3. Strict Modular Separation:
   - Keep entry files minimal. Do not inline heavy business logic into index.html or main.js.
   - Keep files focused on a single responsibility (Controller, Renderer, Service, Storage).

4. Strict Design Token Adherence:
   - Do not use arbitrary inline Tailwind shadow or border values (e.g., `shadow-[1.5px_...]` or `border-[1.25px]`).
   - All interactive controls, cards, and overlays MUST strictly use the centralized Neo-Brutalist Design System utility classes (.neo-btn-*, .neo-card-*, .neo-modal, .neo-window-btn, .neo-chip, etc.).

5. No All-Caps Typography:
   - Never use `uppercase` CSS classes or write UI labels in ALL CAPS.
   - Always use Title Case or Sentence case where only the first letter is capitalized (e.g., `Tags`, `Tag Name`, never `TAGS` or `AVAILABLE TAGS`).
