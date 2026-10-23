/**
 * IdeaDrop - Smart Input Engine (Notion-like Fluid Writing Experience)
 * Provides inline markdown shortcuts, smart list continuation,
 * smart exit on empty Enter, Tab indentation, and interactive checkbox toggles.
 * 
 * Single Source of Truth for all text inputs:
 * - Note Detail Content Modal
 * - Bottom Quick Capture
 * - Spotlight Quick Capture
 */

(function (root, factory) {
  const instance = factory();
  if (typeof window !== 'undefined') {
    window.SmartInputEngine = instance;
  }
  if (typeof root !== 'undefined') {
    root.SmartInputEngine = instance;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : this, function () {

  /**
   * Insert text at cursor while preserving native Undo/Redo (Ctrl+Z)
   */
  function insertTextAtCursor(textarea, text, selectStart, selectEnd) {
    if (!textarea) return;
    textarea.focus();
    const start = selectStart != null ? selectStart : textarea.selectionStart;
    const end = selectEnd != null ? selectEnd : textarea.selectionEnd;

    textarea.setSelectionRange(start, end);

    let success = false;
    try {
      if (text === '') {
        success = document.execCommand('delete', false, null);
      } else {
        success = document.execCommand('insertText', false, text);
      }
    } catch (_) {
      success = false;
    }

    if (!success) {
      textarea.setRangeText(text, start, end, 'end');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  /**
   * Main KeyDown Handler for smart shortcuts & continuations
   * @param {KeyboardEvent} e
   * @param {HTMLTextAreaElement} textarea
   * @param {Object} options { allowSubmitOnEnter: boolean, onSubmit: function }
   */
  function handleSmartKeyDown(e, textarea, options = {}) {
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    // 1. TAB KEY: Indent / Unindent (2 spaces)
    if (e.key === 'Tab') {
      e.preventDefault();
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;

      if (e.shiftKey) {
        // Shift+Tab: Unindent (remove up to 2 leading spaces)
        const lineText = val.substring(lineStart, start);
        const matchSpaces = lineText.match(/^(\s{1,2})/);
        if (matchSpaces) {
          const count = matchSpaces[1].length;
          insertTextAtCursor(textarea, '', lineStart, lineStart + count);
        }
      } else {
        // Tab: Indent (insert 2 spaces at start of line or cursor)
        insertTextAtCursor(textarea, '  ', lineStart, lineStart);
      }
      return;
    }

    // 2. SPACE KEY: Instant Markdown Transformations
    if (e.key === ' ' && start === end) {
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      const textBefore = val.substring(lineStart, start);

      // A. Checkboxes: "[] " or "[ ] " -> "☐ ", "[x] " -> "☑ "
      const todoMatch = textBefore.match(/^(\s*)(\[\]|\[ \]|\[x\])$/i);
      if (todoMatch) {
        e.preventDefault();
        const indent = todoMatch[1];
        const isChecked = todoMatch[2].toLowerCase() === '[x]';
        const glyph = isChecked ? '☑ ' : '☐ ';
        insertTextAtCursor(textarea, `${indent}${glyph}`, lineStart, start);
        return;
      }

      // B. Bullets: "- " or "* " -> "• "
      const bulletMatch = textBefore.match(/^(\s*)([-*])$/);
      if (bulletMatch) {
        e.preventDefault();
        const indent = bulletMatch[1];
        insertTextAtCursor(textarea, `${indent}• `, lineStart, start);
        return;
      }

      // C. Quotes / Callouts: "> " -> "│ "
      const quoteMatch = textBefore.match(/^(\s*)>$/);
      if (quoteMatch) {
        e.preventDefault();
        const indent = quoteMatch[1];
        insertTextAtCursor(textarea, `${indent}│ `, lineStart, start);
        return;
      }

      // D. Divider: "--- " or "*** " or "___ " -> creates clean horizontal divider
      const dividerMatch = textBefore.match(/^(\s*)([-_─*]{3,})$/);
      if (dividerMatch) {
        e.preventDefault();
        insertTextAtCursor(textarea, '────────────────────\n', lineStart, start);
        return;
      }

      // E. Numbered lists: ensure neat spacing for "1." or "١."
      const numPrefixMatch = textBefore.match(/^(\s*)([0-9]+|[٠-٩]+)([\.\)\-])$/);
      if (numPrefixMatch) {
        // Allowed natural spacing
      }
    }

    // 3. BACKSPACE KEY: Smart prefix removal (undo list prefix on backspace)
    if (e.key === 'Backspace' && start === end) {
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      const textBefore = val.substring(lineStart, start);

      // Revert "• " back to "- "
      const bulletPrefix = textBefore.match(/^(\s*)• $/);
      if (bulletPrefix) {
        e.preventDefault();
        const indent = bulletPrefix[1];
        insertTextAtCursor(textarea, `${indent}- `, lineStart, start);
        return;
      }

      // Revert "☐ " or "☑ " back to "[] "
      const todoPrefix = textBefore.match(/^(\s*)(☐|☑) $/);
      if (todoPrefix) {
        e.preventDefault();
        const indent = todoPrefix[1];
        insertTextAtCursor(textarea, `${indent}[] `, lineStart, start);
        return;
      }

      // Revert "│ " back to "> "
      const quotePrefix = textBefore.match(/^(\s*)│ $/);
      if (quotePrefix) {
        e.preventDefault();
        const indent = quotePrefix[1];
        insertTextAtCursor(textarea, `${indent}> `, lineStart, start);
        return;
      }
    }

    // 4. ENTER KEY: Smart continuation, Dividers & Smart Exit
    if (e.key === 'Enter') {
      // In quick capture fields, Enter without shift might submit unless inside an active multi-line list
      const isShift = e.shiftKey;
      const allowSubmit = !!options.allowSubmitOnEnter;

      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      let lineEnd = val.indexOf('\n', start);
      if (lineEnd === -1) lineEnd = val.length;

      const fullLine = val.substring(lineStart, lineEnd);

      // Divider check: "---", "___", or "***" on Enter -> creates clean visual divider
      const dividerMatch = fullLine.match(/^(\s*)([-_─*]{3,})$/);
      if (dividerMatch && start === lineEnd) {
        e.preventDefault();
        const dividerText = '────────────────────\n';
        insertTextAtCursor(textarea, dividerText, lineStart, lineEnd);
        return;
      }

      // Check for Checklist items: "☐", "☑", "[ ]", "[x]"
      const todoMatch = fullLine.match(/^(\s*)(☐|☑|\[ \]|\[x\])(\s*)(.*)$/i);
      if (todoMatch && !isShift) {
        const indent = todoMatch[1];
        const content = (todoMatch[4] || '').trim();

        // Smart Exit: Enter on empty checkbox removes it and restores clean normal line
        if (!content) {
          e.preventDefault();
          insertTextAtCursor(textarea, '', lineStart, lineEnd);
          return;
        }

        // Continuation: Continue with uncompleted checkbox
        e.preventDefault();
        insertTextAtCursor(textarea, `\n${indent}☐ `, start, end);
        return;
      }

      // Check for Bullet points: "•", "-", "*"
      const bulletMatch = fullLine.match(/^(\s*)([•\-\*])(\s*)(.*)$/);
      if (bulletMatch && !isShift) {
        const indent = bulletMatch[1];
        const symbol = bulletMatch[2];
        const hasSpace = bulletMatch[3].length > 0;
        const content = (bulletMatch[4] || '').trim();

        if (hasSpace || !content) {
          // Smart Exit: Enter on empty bullet removes it
          if (!content) {
            e.preventDefault();
            insertTextAtCursor(textarea, '', lineStart, lineEnd);
            return;
          }

          // Continuation
          e.preventDefault();
          const nextSymbol = (symbol === '-' || symbol === '*') ? '•' : symbol;
          insertTextAtCursor(textarea, `\n${indent}${nextSymbol} `, start, end);
          return;
        }
      }

      // Check for Numbered lists: "1.", "1)", "١.", etc.
      const numberMatch = fullLine.match(/^(\s*)([0-9]+|[٠-٩]+)([\.\)\-])(\s*)(.*)$/);
      if (numberMatch && !isShift) {
        const indent = numberMatch[1];
        const rawNum = numberMatch[2];
        const delim = numberMatch[3];
        const hasSpace = numberMatch[4].length > 0;
        const content = (numberMatch[5] || '').trim();

        if (hasSpace || !content) {
          // Smart Exit: Enter on empty number removes it
          if (!content) {
            e.preventDefault();
            insertTextAtCursor(textarea, '', lineStart, lineEnd);
            return;
          }

          // Continuation: auto-increment number
          e.preventDefault();
          const isArabic = /[٠-٩]/.test(rawNum);
          let nextNumStr;
          if (isArabic) {
            const western = rawNum.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
            const nextVal = parseInt(western, 10) + 1;
            nextNumStr = String(nextVal).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
          } else {
            const nextVal = parseInt(rawNum, 10) + 1;
            nextNumStr = String(nextVal);
          }

          insertTextAtCursor(textarea, `\n${indent}${nextNumStr}${delim} `, start, end);
          return;
        }
      }

      // Check for Quotes: "│" or ">"
      const quoteMatch = fullLine.match(/^(\s*)([│>])(\s*)(.*)$/);
      if (quoteMatch && !isShift) {
        const indent = quoteMatch[1];
        const content = (quoteMatch[4] || '').trim();

        if (!content) {
          e.preventDefault();
          insertTextAtCursor(textarea, '', lineStart, lineEnd);
          return;
        }

        e.preventDefault();
        insertTextAtCursor(textarea, `\n${indent}│ `, start, end);
        return;
      }

      // If in a quick-capture field that submits on Enter when not in a list
      if (allowSubmit && !isShift) {
        if (typeof options.onSubmit === 'function') {
          e.preventDefault();
          options.onSubmit();
        }
      }
    }
  }

  /**
   * Handle clicking directly on checkboxes inside a textarea to toggle them!
   * @param {MouseEvent} e
   * @param {HTMLTextAreaElement} textarea
   */
  function handleSmartClick(e, textarea) {
    if (!textarea) return;

    // Delay briefly so selectionStart updates accurately to click location
    setTimeout(() => {
      const pos = textarea.selectionStart;
      const val = textarea.value;
      if (pos == null || pos >= val.length + 1) return;

      // Check character at or immediately adjacent to cursor
      const checkIndices = [pos, pos - 1, pos + 1].filter(i => i >= 0 && i < val.length);
      for (const idx of checkIndices) {
        const char = val[idx];
        if (char === '☐' || char === '☑') {
          const toggled = char === '☐' ? '☑' : '☐';
          
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
            SoundEngine.playClick();
          }

          insertTextAtCursor(textarea, toggled, idx, idx + 1);
          // Restore caret position
          textarea.setSelectionRange(pos, pos);
          break;
        }
      }
    }, 10);
  }

  /**
   * Attach smart input capabilities to a textarea
   * @param {HTMLTextAreaElement} textarea
   * @param {Object} options
   */
  function attachSmartInput(textarea, options = {}) {
    if (!textarea || textarea._hasSmartInputAttached) return;
    textarea._hasSmartInputAttached = true;

    textarea.addEventListener('keydown', (e) => {
      handleSmartKeyDown(e, textarea, options);
    });

    textarea.addEventListener('click', (e) => {
      handleSmartClick(e, textarea);
    });
  }

  /**
   * Render note content with rich interactive checkboxes and styled lists for note cards & view mode
   * @param {string} rawText
   * @param {Object} options { noteId: number, allowInteractiveToggle: boolean, maxLines: number, isCard: boolean }
   * @returns {string} HTML string
   */
  function renderFormattedNoteContent(rawText, options = {}) {
    if (!rawText) return '';

    const allLines = rawText.split('\n');
    const noteId = options.noteId != null ? options.noteId : '';
    const isCard = !!options.isCard;

    // Preserve original line indices for toggleNoteCheckbox compatibility
    let indexedLines = allLines.map((line, idx) => ({ line, originalIdx: idx }));

    if (options.maxLines != null && options.maxLines > 0) {
      indexedLines = indexedLines.filter(item => item.line.trim().length > 0).slice(0, options.maxLines);
    }

    // Pre-calculate contiguous checklist group directions
    // The first item in a contiguous group determines the direction (RTL / LTR) for the whole group.
    const todoGroupDirs = new Array(indexedLines.length).fill(null);
    let currentGroupDir = null;

    for (let i = 0; i < indexedLines.length; i++) {
      const line = indexedLines[i].line;
      const isTodo = /^(\s*)(☐|☑|\[ \]|\[x\])\s*(.*)$/i.test(line);
      if (isTodo) {
        const match = line.match(/^(\s*)(☐|☑|\[ \]|\[x\])\s*(.*)$/i);
        const text = (match[3] || '').trim();
        if (currentGroupDir === null) {
          currentGroupDir = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';
        }
        todoGroupDirs[i] = currentGroupDir;
      } else {
        currentGroupDir = null; // breaks the checklist group!
      }
    }

    return indexedLines.map((item, i) => {
      const line = item.line;
      const originalLineIdx = item.originalIdx;

      // 1. Checklist Item: ☐ or ☑ or [ ] or [x]
      const todoMatch = line.match(/^(\s*)(☐|☑|\[ \]|\[x\])\s*(.*)$/i);
      if (todoMatch) {
        const indent = todoMatch[1] || '';
        const symbol = todoMatch[2].toLowerCase();
        const text = todoMatch[3] || '';
        const isChecked = symbol === '☑' || symbol === '[x]';
        const indentPx = indent.length * 8;
        const groupDir = todoGroupDirs[i] || 'ltr';

        return `
          <div class="note-todo-item flex items-start gap-2.5 ${isCard ? 'my-0.5' : 'my-1'}" dir="${groupDir}" style="margin-inline-start: ${indentPx}px;">
            <button type="button" 
                    onclick="event.stopPropagation(); if(typeof toggleNoteCheckbox==='function') toggleNoteCheckbox(${noteId}, ${originalLineIdx}, event);"
                    class="neo-checkbox-squircle ${isChecked ? 'checked' : ''}"
                    data-checked="${isChecked ? 'true' : 'false'}"
                    title="${isChecked ? 'Mark incomplete' : 'Mark completed'}">
              ${isChecked ? `
                <svg class="w-3.5 h-3.5 text-[#000A3A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              ` : ''}
            </button>
            <span class="flex-1 text-xs md:text-sm font-medium ${isChecked ? 'line-through text-[#8A8793]' : 'text-[#000A3A]'} leading-snug pt-0.5" dir="${groupDir}" style="text-align: ${groupDir === 'rtl' ? 'right' : 'left'};">
              ${escapeHtml(text)}
            </span>
          </div>
        `;
      }

      // 2. Bullet Point: • or - or *
      const bulletMatch = line.match(/^(\s*)([•\-\*])\s+(.*)$/);
      if (bulletMatch) {
        const indent = bulletMatch[1] || '';
        const text = bulletMatch[3] || '';
        const indentPx = indent.length * 8;
        const isRtl = /[\u0600-\u06FF]/.test(text);

        return `
          <div class="note-bullet-item flex items-start gap-2 my-[1px]" dir="${isRtl ? 'rtl' : 'ltr'}" style="margin-inline-start: ${indentPx}px;">
            <span class="w-1.5 h-1.5 rounded-full bg-[#000A3A] shrink-0 mt-[7px]"></span>
            <span class="flex-1 text-xs md:text-sm font-medium text-[#000A3A] leading-snug" dir="auto">
              ${escapeHtml(text)}
            </span>
          </div>
        `;
      }

      // 3. Numbered List: 1. or 1)
      const numMatch = line.match(/^(\s*)([0-9]+|[٠-٩]+)([\.\)\-])\s+(.*)$/);
      if (numMatch) {
        const indent = numMatch[1] || '';
        const num = numMatch[2] + numMatch[3];
        const text = numMatch[4] || '';
        const indentPx = indent.length * 8;
        const isRtl = /[\u0600-\u06FF]/.test(text);

        return `
          <div class="note-numbered-item flex items-start gap-2 my-[1px]" dir="${isRtl ? 'rtl' : 'ltr'}" style="margin-inline-start: ${indentPx}px;">
            <span class="text-xs md:text-sm font-bold text-[#FE8A5F] shrink-0 select-none">${escapeHtml(num)}</span>
            <span class="flex-1 text-xs md:text-sm font-medium text-[#000A3A] leading-snug" dir="auto">
              ${escapeHtml(text)}
            </span>
          </div>
        `;
      }

      // 4. Divider: ─── or --- or *** or ___
      const dividerMatch = line.match(/^(\s*)([-_─*]{3,})\s*$/);
      if (dividerMatch) {
        return `<div class="w-full my-1.5 border-t-[1.5px] border-[#000A3A]/20"></div>`;
      }

      // 5. Quote: │ or >
      const quoteMatch = line.match(/^(\s*)([│>])\s+(.*)$/);
      if (quoteMatch) {
        const text = quoteMatch[3] || '';
        return `
          <div class="ps-3 border-s-2 border-[#FE8A5F] text-[#6B696F] italic text-xs md:text-sm my-0.5" dir="auto">
            ${escapeHtml(text)}
          </div>
        `;
      }

      // Normal paragraph line: compact line-height and close together
      return line.trim() ? `<div class="text-xs md:text-sm text-[#000A3A] leading-snug my-[1px]" dir="auto">${escapeHtml(line)}</div>` : `<div class="h-1.5"></div>`;
    }).join('');
  }

  /**
   * Initializes the Interactive Smart Canvas for Note Detail Modal
   * Unified single-document contenteditable surface for seamless Ctrl+A,
   * natural multi-line mouse drag selection, real .neo-checkbox-squircle buttons,
   * balanced line spacing, divider support, and consistent contiguous checklist group direction (BiDi).
   * 
   * @param {HTMLElement} canvasContainer
   * @param {HTMLTextAreaElement} hiddenInput
   * @param {Function} onContentChange
   * @returns {Object} { loadContent, getContent, focus }
   */
  function initInteractiveCanvas(canvasContainer, hiddenInput, onContentChange) {
    if (!canvasContainer) return null;

    canvasContainer.contentEditable = 'true';
    canvasContainer.spellcheck = false;

    function placeCaretAtEnd(el) {
      if (!el) return;
      try {
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (_) {}
    }

    function placeCaretAtStart(el) {
      if (!el) return;
      try {
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(el);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (_) {}
    }

    function setCaretAtOffset(el, offset) {
      if (!el) return;
      try {
        const range = document.createRange();
        const sel = window.getSelection();
        const textNode = el.firstChild;
        if (textNode && textNode.nodeType === 3) {
          range.setStart(textNode, Math.min(offset, textNode.textContent.length));
          range.collapse(true);
        } else {
          range.selectNodeContents(el);
          range.collapse(true);
        }
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (_) {
        placeCaretAtEnd(el);
      }
    }

    function getCurrentRow() {
      const sel = window.getSelection();
      if (!sel || !sel.anchorNode) return null;
      let curr = sel.anchorNode;
      while (curr && curr !== canvasContainer) {
        if (curr.classList && curr.classList.contains('canvas-row')) return curr;
        curr = curr.parentNode;
      }
      return null;
    }

    function getSplitTextAtCaret(textEl) {
      if (!textEl) return { left: '', right: '' };
      const full = (textEl.innerText || textEl.textContent || '').replace(/[\r\n]+/g, '');
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return { left: full, right: '' };
      try {
        const range = sel.getRangeAt(0);
        const preRange = range.cloneRange();
        preRange.selectNodeContents(textEl);
        preRange.setEnd(range.endContainer, range.endOffset);
        const offset = preRange.toString().length;
        return {
          left: full.slice(0, offset),
          right: full.slice(offset)
        };
      } catch (_) {
        return { left: full, right: '' };
      }
    }

    function serializeCanvas() {
      const lines = [];
      for (const row of canvasContainer.children) {
        const type = row.dataset.type;
        const textEl = row.querySelector('.canvas-text');
        const text = (textEl ? (textEl.innerText || textEl.textContent || '') : '').replace(/[\r\n]+/g, ' ').trimEnd();

        if (type === 'todo') {
          const btn = row.querySelector('.neo-checkbox-squircle');
          const isChecked = btn && (btn.classList.contains('checked') || btn.dataset.checked === 'true');
          lines.push((isChecked ? '☑ ' : '☐ ') + text);
        } else if (type === 'bullet') {
          lines.push('• ' + text);
        } else if (type === 'divider') {
          lines.push('────────────────────');
        } else {
          lines.push(text);
        }
      }
      return lines.join('\n');
    }

    function syncToHidden(triggerDirty = true) {
      const val = serializeCanvas();
      if (hiddenInput && hiddenInput.value !== val) {
        hiddenInput.value = val;
        if (triggerDirty && typeof onContentChange === 'function') {
          onContentChange();
        }
      }
    }

    /**
     * Enforce consistent direction across contiguous checklist groups.
     * The first checkbox in a contiguous group sets the direction (RTL or LTR).
     * Any non-todo row (text, bullet, divider) breaks the group.
     */
    function updateChecklistGroupDirections() {
      let currentGroupDir = null;

      for (const row of canvasContainer.children) {
        const type = row.dataset.type;
        if (type === 'todo') {
          const textEl = row.querySelector('.canvas-text');
          const text = (textEl ? (textEl.innerText || textEl.textContent || '') : '').trim();

          if (currentGroupDir === null) {
            currentGroupDir = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';
          }

          row.dir = currentGroupDir;
          if (textEl) {
            textEl.dir = currentGroupDir;
            textEl.style.textAlign = currentGroupDir === 'rtl' ? 'right' : 'left';
          }
        } else {
          currentGroupDir = null; // breaks the contiguous checklist group
          if (type !== 'divider') {
            const textEl = row.querySelector('.canvas-text');
            const text = (textEl ? (textEl.innerText || textEl.textContent || '') : '').trim();
            const isRtl = /[\u0600-\u06FF]/.test(text);
            row.dir = isRtl ? 'rtl' : 'ltr';
            if (textEl) {
              textEl.dir = isRtl ? 'rtl' : 'ltr';
              textEl.style.textAlign = isRtl ? 'right' : 'left';
            }
          }
        }
      }
    }

    function createRow(type, text = '', isChecked = false) {
      if (type === 'divider') {
        const row = document.createElement('div');
        row.className = 'canvas-row canvas-divider-row w-full my-2 py-0.5 select-none cursor-pointer';
        row.dataset.type = 'divider';
        row.contentEditable = 'false';
        row.tabIndex = 0;
        row.innerHTML = '<div class="w-full border-t-[1.5px] border-[#000A3A]/25 hover:border-[#000A3A]/60 transition-colors pointer-events-none"></div>';
        row.onkeydown = (e) => {
          if (e.key === 'Backspace' || e.key === 'Delete') {
            e.preventDefault();
            const prev = row.previousElementSibling;
            const next = row.nextElementSibling;
            row.remove();
            syncToHidden(true);
            updateChecklistGroupDirections();
            if (prev) {
              const t = prev.querySelector('.canvas-text');
              if (t) placeCaretAtEnd(t);
            } else if (next) {
              const t = next.querySelector('.canvas-text');
              if (t) placeCaretAtStart(t);
            }
          }
        };
        return row;
      }

      if (type === 'todo') {
        const row = document.createElement('div');
        row.className = 'canvas-row flex items-start gap-2.5 my-1 group';
        row.dataset.type = 'todo';

        const widget = document.createElement('span');
        widget.contentEditable = 'false';
        widget.className = 'canvas-widget shrink-0 select-none';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'neo-checkbox-squircle ' + (isChecked ? 'checked' : '');
        btn.dataset.checked = isChecked ? 'true' : 'false';
        btn.title = isChecked ? 'Mark incomplete' : 'Mark completed';
        if (isChecked) {
          btn.innerHTML = '<svg class="w-3.5 h-3.5 text-[#000A3A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        }

        const textEl = document.createElement('span');
        textEl.className = 'canvas-text flex-1 outline-none text-sm leading-snug pt-0.5 ' + (isChecked ? 'line-through text-[#8A8793]' : 'text-[#000A3A]');
        textEl.innerText = text;

        btn.onclick = (e) => {
          e.stopPropagation();
          const nowChecked = !(btn.classList.contains('checked') || btn.dataset.checked === 'true');
          if (nowChecked) {
            btn.classList.add('checked');
            btn.dataset.checked = 'true';
            btn.title = 'Mark incomplete';
            btn.innerHTML = '<svg class="w-3.5 h-3.5 text-[#000A3A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            textEl.classList.add('line-through', 'text-[#8A8793]');
            textEl.classList.remove('text-[#000A3A]');
          } else {
            btn.classList.remove('checked');
            btn.dataset.checked = 'false';
            btn.title = 'Mark completed';
            btn.innerHTML = '';
            textEl.classList.remove('line-through', 'text-[#8A8793]');
            textEl.classList.add('text-[#000A3A]');
          }

          if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
            SoundEngine.playClick();
          }

          syncToHidden(true);
        };

        widget.appendChild(btn);
        row.appendChild(widget);
        row.appendChild(textEl);
        return row;
      }

      if (type === 'bullet') {
        const row = document.createElement('div');
        row.className = 'canvas-row flex items-start gap-2 my-[1px] group';
        row.dataset.type = 'bullet';

        const widget = document.createElement('span');
        widget.contentEditable = 'false';
        widget.className = 'canvas-widget shrink-0 select-none w-1.5 h-1.5 rounded-full bg-[#000A3A] mt-[7px] ms-1';

        const textEl = document.createElement('span');
        textEl.className = 'canvas-text flex-1 outline-none text-sm leading-snug text-[#000A3A]';
        textEl.innerText = text;

        row.appendChild(widget);
        row.appendChild(textEl);
        return row;
      }

      // Default: Text row
      const row = document.createElement('div');
      row.className = 'canvas-row flex items-start my-[1px] group';
      row.dataset.type = 'text';

      const textEl = document.createElement('span');
      textEl.className = 'canvas-text flex-1 outline-none text-sm leading-snug text-[#000A3A] min-h-[1.25rem]';
      textEl.innerText = text;

      row.appendChild(textEl);
      return row;
    }

    function loadContent(rawText) {
      canvasContainer.innerHTML = '';
      const text = rawText != null ? String(rawText) : '';
      const lines = text.split('\n');

      if (lines.length === 0 || (lines.length === 1 && lines[0] === '')) {
        canvasContainer.appendChild(createRow('text', ''));
      } else {
        for (const line of lines) {
          const dividerMatch = line.match(/^(\s*)([-_─*]{3,})\s*$/);
          if (dividerMatch) {
            canvasContainer.appendChild(createRow('divider'));
            continue;
          }

          const todoMatch = line.match(/^(\s*)(☐|☑|\[ \]|\[x\])\s*(.*)$/i);
          if (todoMatch) {
            const isChecked = todoMatch[2] === '☑' || todoMatch[2].toLowerCase() === '[x]';
            canvasContainer.appendChild(createRow('todo', todoMatch[3] || '', isChecked));
            continue;
          }

          const bulletMatch = line.match(/^(\s*)([•\-\*])\s+(.*)$/);
          if (bulletMatch) {
            canvasContainer.appendChild(createRow('bullet', bulletMatch[3] || '', false));
            continue;
          }

          canvasContainer.appendChild(createRow('text', line, false));
        }
      }

      updateChecklistGroupDirections();

      if (hiddenInput) {
        hiddenInput.value = text;
      }
    }

    // Unified Event Listeners on canvasContainer
    canvasContainer.onkeydown = (e) => {
      // 1. Full Document Select All (Ctrl+A / Cmd+A)
      if (e.key === 'a' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const range = document.createRange();
        range.selectNodeContents(canvasContainer);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        return;
      }

      // 2. Enter Key
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const row = getCurrentRow();
        if (!row) return;

        const type = row.dataset.type;
        const textEl = row.querySelector('.canvas-text');
        const fullText = (textEl ? (textEl.innerText || textEl.textContent || '') : '').replace(/[\r\n]+/g, '');

        // Check if typing "---" on enter
        if (/^(\s*)([-_─*]{3,})\s*$/.test(fullText)) {
          const dividerRow = createRow('divider', '', false);
          const newRow = createRow('text', '', false);
          row.replaceWith(dividerRow);
          dividerRow.after(newRow);
          const t = newRow.querySelector('.canvas-text');
          if (t) placeCaretAtStart(t);
          syncToHidden(true);
          updateChecklistGroupDirections();
          return;
        }

        if (type === 'todo') {
          if (!fullText.trim()) {
            // Smart exit: empty todo item converts to normal line
            const newRow = createRow('text', '', false);
            row.replaceWith(newRow);
            const t = newRow.querySelector('.canvas-text');
            if (t) placeCaretAtStart(t);
          } else {
            const { left, right } = getSplitTextAtCaret(textEl);
            textEl.innerText = left;
            const newRow = createRow('todo', right, false);
            row.after(newRow);
            const t = newRow.querySelector('.canvas-text');
            if (t) placeCaretAtStart(t);
          }
        } else if (type === 'bullet') {
          if (!fullText.trim()) {
            const newRow = createRow('text', '', false);
            row.replaceWith(newRow);
            const t = newRow.querySelector('.canvas-text');
            if (t) placeCaretAtStart(t);
          } else {
            const { left, right } = getSplitTextAtCaret(textEl);
            textEl.innerText = left;
            const newRow = createRow('bullet', right, false);
            row.after(newRow);
            const t = newRow.querySelector('.canvas-text');
            if (t) placeCaretAtStart(t);
          }
        } else {
          const { left, right } = getSplitTextAtCaret(textEl);
          textEl.innerText = left;
          const newRow = createRow('text', right, false);
          row.after(newRow);
          const t = newRow.querySelector('.canvas-text');
          if (t) placeCaretAtStart(t);
        }

        syncToHidden(true);
        updateChecklistGroupDirections();
        return;
      }

      // 3. Backspace Key
      if (e.key === 'Backspace') {
        const sel = window.getSelection();
        if (!sel || !sel.isCollapsed) {
          // Range deletion (e.g. after Ctrl+A or drag-selection)
          setTimeout(() => {
            if (canvasContainer.children.length === 0 || (canvasContainer.childNodes.length === 1 && canvasContainer.firstChild.nodeType === 3)) {
              canvasContainer.innerHTML = '';
              const r = createRow('text', '');
              canvasContainer.appendChild(r);
              const t = r.querySelector('.canvas-text');
              if (t) placeCaretAtStart(t);
            }
            syncToHidden(true);
            updateChecklistGroupDirections();
          }, 0);
          return;
        }

        const row = getCurrentRow();
        if (!row) return;

        const textEl = row.querySelector('.canvas-text');
        const type = row.dataset.type;

        let isAtStart = false;
        if (sel && sel.rangeCount) {
          const range = sel.getRangeAt(0);
          const preRange = range.cloneRange();
          preRange.selectNodeContents(textEl || row);
          preRange.setEnd(range.endContainer, range.endOffset);
          isAtStart = preRange.toString().length === 0;
        }

        if (isAtStart) {
          if (type === 'todo' || type === 'bullet') {
            e.preventDefault();
            const text = textEl ? (textEl.innerText || textEl.textContent || '') : '';
            const newRow = createRow('text', text, false);
            row.replaceWith(newRow);
            const t = newRow.querySelector('.canvas-text');
            if (t) placeCaretAtStart(t);
            syncToHidden(true);
            updateChecklistGroupDirections();
            return;
          }

          const prev = row.previousElementSibling;
          if (prev && prev.dataset.type === 'divider') {
            e.preventDefault();
            prev.remove();
            syncToHidden(true);
            updateChecklistGroupDirections();
            return;
          }

          if (prev && canvasContainer.children.length > 1) {
            e.preventDefault();
            const prevTextEl = prev.querySelector('.canvas-text');
            const currText = textEl ? (textEl.innerText || textEl.textContent || '') : '';
            const prevOffset = prevTextEl ? (prevTextEl.innerText || prevTextEl.textContent || '').length : 0;
            
            if (prevTextEl && currText) {
              prevTextEl.innerText += currText;
            }
            row.remove();
            if (prevTextEl) {
              setCaretAtOffset(prevTextEl, prevOffset);
            }
            syncToHidden(true);
            updateChecklistGroupDirections();
            return;
          }
        }
      }
    };

    canvasContainer.oninput = () => {
      if (canvasContainer.children.length === 0 || (canvasContainer.childNodes.length === 1 && canvasContainer.firstChild.nodeType === 3)) {
        const txt = canvasContainer.innerText || '';
        canvasContainer.innerHTML = '';
        const row = createRow('text', txt);
        canvasContainer.appendChild(row);
        const t = row.querySelector('.canvas-text');
        if (t) placeCaretAtEnd(t);
        syncToHidden(true);
        return;
      }

      const row = getCurrentRow();
      if (row) {
        const type = row.dataset.type;
        const textEl = row.querySelector('.canvas-text');
        const val = (textEl ? (textEl.innerText || textEl.textContent || '') : '').replace(/[\r\n]+/g, '');

        // Check divider: "---", "***", "___"
        if (/^(\s*)([-_─*]{3,})\s*$/.test(val)) {
          const dividerRow = createRow('divider', '', false);
          const newRow = createRow('text', '', false);
          row.replaceWith(dividerRow);
          dividerRow.after(newRow);
          const t = newRow.querySelector('.canvas-text');
          if (t) placeCaretAtStart(t);
          syncToHidden(true);
          updateChecklistGroupDirections();
          return;
        }

        // Check "[] " or "[ ] "
        if (type !== 'todo' && /^(\[\]|\[ \])\s*/.test(val)) {
          const clean = val.replace(/^(\[\]|\[ \])\s*/, '');
          const newRow = createRow('todo', clean, false);
          row.replaceWith(newRow);
          const t = newRow.querySelector('.canvas-text');
          if (t) placeCaretAtEnd(t);
          syncToHidden(true);
          updateChecklistGroupDirections();
          return;
        }

        // Check "- " or "* "
        if (type !== 'bullet' && /^[-*]\s+/.test(val)) {
          const clean = val.replace(/^[-*]\s+/, '');
          const newRow = createRow('bullet', clean, false);
          row.replaceWith(newRow);
          const t = newRow.querySelector('.canvas-text');
          if (t) placeCaretAtEnd(t);
          syncToHidden(true);
          updateChecklistGroupDirections();
          return;
        }
      }

      syncToHidden(true);
      updateChecklistGroupDirections();
    };

    canvasContainer.onpaste = (e) => {
      const text = (e.clipboardData || window.clipboardData).getData('text');
      if (text && text.includes('\n')) {
        e.preventDefault();
        const lines = text.split('\n');
        const row = getCurrentRow() || canvasContainer.lastElementChild;
        let currentParent = row;

        for (let i = 0; i < lines.length; i++) {
          const l = lines[i];
          const dividerMatch = l.match(/^(\s*)([-_─*]{3,})\s*$/);
          let newRow;
          if (dividerMatch) {
            newRow = createRow('divider', '', false);
          } else {
            const todoMatch = l.match(/^(\s*)(☐|☑|\[ \]|\[x\])\s*(.*)$/i);
            if (todoMatch) {
              const isChecked = todoMatch[2] === '☑' || todoMatch[2].toLowerCase() === '[x]';
              newRow = createRow('todo', todoMatch[3] || '', isChecked);
            } else if (/^(\s*)([•\-\*])\s+(.*)$/.test(l)) {
              newRow = createRow('bullet', l.replace(/^(\s*)([•\-\*])\s+/, ''), false);
            } else {
              newRow = createRow('text', l, false);
            }
          }

          if (currentParent) {
            currentParent.after(newRow);
            currentParent = newRow;
          } else {
            canvasContainer.appendChild(newRow);
            currentParent = newRow;
          }
        }
        syncToHidden(true);
        updateChecklistGroupDirections();
      }
    };

    // Clicking anywhere in empty canvas area focuses the last line
    canvasContainer.onclick = (e) => {
      if (e.target === canvasContainer) {
        const last = canvasContainer.lastElementChild;
        if (last) {
          const target = last.querySelector('.canvas-text');
          if (target) {
            target.focus();
            placeCaretAtEnd(target);
          }
        }
      }
    };

    return {
      loadContent,
      getContent: serializeCanvas,
      focus: () => {
        const first = canvasContainer.firstElementChild;
        if (first) {
          const target = first.querySelector('.canvas-text');
          if (target) {
            target.focus();
            placeCaretAtStart(target);
          }
        }
      }
    };
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  return {
    insertTextAtCursor,
    handleSmartKeyDown,
    handleSmartClick,
    attachSmartInput,
    renderFormattedNoteContent,
    initInteractiveCanvas
  };
});
