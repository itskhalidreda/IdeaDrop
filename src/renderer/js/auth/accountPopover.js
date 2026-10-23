// IdeaDrop - Account Popover & Multi-Account Switcher
    // SIDEBAR ACCOUNT POPOVER & MULTI-ACCOUNT SWITCHER
    // ========================================================
    function getSavedAccounts() {
      try {
        return JSON.parse(localStorage.getItem('ideadrop_saved_accounts') || '[]');
      } catch (_) {
        return [];
      }
    }

    function saveAccountToHistory(user) {
      if (!user || !user.id || !user.email) return;
      try {
        let accounts = getSavedAccounts();
        const existingIdx = accounts.findIndex(a => a.id === user.id);
        const accData = {
          id: user.id,
          email: user.email,
          displayName: user.user_metadata?.display_name || user.email.split('@')[0],
          avatarUrl: user.user_metadata?.avatar_url || 'initial',
          lastSeen: Date.now()
        };
        if (existingIdx !== -1) {
          accounts[existingIdx] = accData;
        } else {
          accounts.push(accData);
        }
        localStorage.setItem('ideadrop_saved_accounts', JSON.stringify(accounts));
      } catch (_) {}
    }

    async function renderSidebarAccountPopover() {
      if (!currentUser) return;
      const email = currentUser.email || 'User';
      const displayName = currentUser.user_metadata?.display_name || email.split('@')[0];
      const initial = displayName.charAt(0).toUpperCase() || 'U';
      const avatarUrl = getEffectiveUserAvatar(currentUser);

      const activeName = document.getElementById('popActiveUserName');
      const activeEmail = document.getElementById('popActiveUserEmail');
      const activeAvatarBox = document.getElementById('popActiveAvatarBox');
      if (activeName) activeName.innerText = displayName;
      if (activeEmail) activeEmail.innerText = email;
      if (activeAvatarBox) {
        if (avatarUrl && avatarUrl !== 'initial' && avatarUrl !== 'cloud') {
          activeAvatarBox.className = 'w-8 h-8 rounded-lg border border-[#000A3A] bg-white flex items-center justify-center flex-shrink-0 overflow-hidden shadow-none';
          activeAvatarBox.innerHTML = `<img src="${avatarUrl}" class="w-full h-full object-contain p-0.5" onerror="this.onerror=null; this.parentElement.className='w-8 h-8 rounded-lg border border-[#000A3A] bg-[#FE8A5F] flex items-center justify-center flex-shrink-0 font-bold text-xs text-[#000A3A] overflow-hidden shadow-none'; this.parentElement.innerText='${initial}';" />`;
        } else {
          activeAvatarBox.className = 'w-8 h-8 rounded-lg border border-[#000A3A] bg-[#FE8A5F] flex items-center justify-center flex-shrink-0 font-bold text-xs text-[#000A3A] overflow-hidden shadow-none';
          activeAvatarBox.innerText = initial;
        }
      }

      // Fetch active backend sessions
      let activeSessionsList = [];
      try {
        if (window.electronAPI?.authListActiveSessions) {
          activeSessionsList = await window.electronAPI.authListActiveSessions() || [];
        }
      } catch (_) {}
      const activeIdSet = new Set(activeSessionsList.map(s => s.id));
      const activeEmailSet = new Set(activeSessionsList.map(s => (s.email || '').toLowerCase()));

      // Merge saved accounts from localStorage with active sessions from backend
      const accountMap = new Map();

      // 1. Add active sessions (except the current active user)
      activeSessionsList.forEach(item => {
        if (item.id !== currentUser.id && (item.email || '').toLowerCase() !== (currentUser.email || '').toLowerCase()) {
          accountMap.set(item.id, {
            id: item.id,
            email: item.email,
            displayName: item.displayName || item.email.split('@')[0],
            avatarUrl: item.avatarUrl || 'initial',
            cachedAvatar: item.cachedAvatar || null,
            isActive: true
          });
        }
      });

      // 2. Add / merge saved accounts from localStorage
      getSavedAccounts().forEach(acc => {
        if (acc.id !== currentUser.id && (acc.email || '').toLowerCase() !== (currentUser.email || '').toLowerCase()) {
          if (accountMap.has(acc.id)) {
            const existing = accountMap.get(acc.id);
            accountMap.set(acc.id, {
              ...acc,
              ...existing,
              isActive: true
            });
          } else {
            const isActive = activeIdSet.has(acc.id) || activeEmailSet.has((acc.email || '').toLowerCase());
            accountMap.set(acc.id, {
              ...acc,
              isActive: isActive
            });
          }
        }
      });

      const otherAccounts = Array.from(accountMap.values());
      const otherWrapper = document.getElementById('popOtherAccountsWrapper');
      const otherList = document.getElementById('popOtherAccountsList');

      if (otherAccounts.length > 0 && otherWrapper && otherList) {
        otherWrapper.classList.remove('hidden');
        otherList.innerHTML = otherAccounts.map(acc => {
          const isActive = acc.isActive;
          const userAvatar = getEffectiveUserAvatar(acc) || acc.cachedAvatar || (acc.avatarUrl && acc.avatarUrl !== 'initial' ? acc.avatarUrl : null);
          const initialChar = (acc.displayName || acc.email || 'U').charAt(0).toUpperCase();

          return `
            <div onclick="handleAccountAction('${acc.id}', ${isActive})" class="flex items-center gap-2 p-1.5 bg-white hover:bg-[#FAF7F5] rounded-xl border border-[#000A3A]/25 hover:border-[#000A3A] transition-colors cursor-pointer group">
              <div class="w-7 h-7 rounded-lg border border-[#000A3A] bg-[#FAF7F5] flex items-center justify-center text-[10px] font-bold text-[#000A3A] shrink-0 overflow-hidden shadow-none">
                ${userAvatar && userAvatar !== 'initial' ? `<img src="${userAvatar}" class="w-full h-full object-contain" onerror="this.onerror=null; this.parentElement.innerHTML='${initialChar}';" />` : initialChar}
              </div>
              <div class="flex-1 min-w-0 flex flex-col justify-center">
                <span class="text-xs font-bold text-[#000A3A] truncate leading-tight">${acc.displayName || acc.email.split('@')[0]}</span>
                <span class="text-[9px] text-[#6B696F] truncate leading-tight mt-0.5">${acc.email}${isActive ? '' : ' • <span class="text-zinc-400">Signed out</span>'}</span>
              </div>
              ${isActive ? `
                <button type="button" class="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-[#C9C9FD] hover:bg-[#b8b8fc] text-[#000A3A] border border-[#000A3A] shadow-none transition-colors shrink-0">Switch</button>
              ` : `
                <button type="button" class="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white hover:bg-[#FAF7F5] text-[#000A3A] border border-[#000A3A] shadow-none transition-colors shrink-0">Log In</button>
              `}
            </div>
          `;
        }).join('');
      } else if (otherWrapper) {
        otherWrapper.classList.add('hidden');
      }
    }

    function toggleAccountPopover() {
      const pop = document.getElementById('sidebarAccountPop');
      const card = document.getElementById('sidebarUserCard');
      if (!pop) return;
      if (pop.classList.contains('hidden')) {
        renderSidebarAccountPopover();
        pop.classList.remove('hidden');
        if (card) {
          card.classList.add('shadow-[2px_2px_0px_#000A3A]', 'translate-x-[-1px]', 'translate-y-[-1px]', 'bg-[#FAF7F5]');
          card.classList.remove('shadow-none');
        }
      } else {
        closeAccountPopover();
      }
    }

    function closeAccountPopover() {
      const pop = document.getElementById('sidebarAccountPop');
      const card = document.getElementById('sidebarUserCard');
      if (pop) pop.classList.add('hidden');
      if (card) {
        card.classList.remove('shadow-[2px_2px_0px_#000A3A]', 'translate-x-[-1px]', 'translate-y-[-1px]', 'bg-[#FAF7F5]');
        card.classList.add('shadow-none');
      }
    }

    function handleAccountButtonClick() {
      SoundEngine.playClick();
      if (currentUser) {
        toggleAccountPopover();
      } else {
        openAuthModal('signin');
      }
    }

    function handleAddAnotherAccount() {
      closeAccountPopover();
      openAuthModal('signin');
      const emailInput = document.getElementById('authInputEmail');
      const pwdInput = document.getElementById('authInputPassword');
      if (emailInput) emailInput.value = '';
      if (pwdInput) {
        pwdInput.value = '';
        pwdInput.type = 'password';
      }
    }

    async function handleSignOutFromPopover() {
      closeAccountPopover();
      await handleSignOut();
    }

    async function handleAccountAction(targetId, isActive) {
      closeAccountPopover();
      let accounts = getSavedAccounts();
      let target = accounts.find(a => a.id === targetId || a.userId === targetId);

      if (!target && window.electronAPI?.authListActiveSessions) {
        try {
          const list = await window.electronAPI.authListActiveSessions() || [];
          target = list.find(s => s.id === targetId || s.userId === targetId);
        } catch (_) {}
      }
      if (!target) return;

      if (isActive && window.electronAPI?.authSwitchSession) {
        try {
          showToast('Switching account...', ICONS.clock);
          const res = await window.electronAPI.authSwitchSession(targetId);
          if (res && res.success && res.user) {
            currentUser = res.user;
            saveAccountToHistory(res.user);
            updateAuthUI(res.user);
            populateProfileSettings();
            showToast(`Switched to ${res.user.user_metadata?.display_name || res.user.email}`, ICONS.check);
            return;
          }
        } catch (e) {
          console.warn('Switch session error, falling back to signin:', e);
        }
      }

      // If signed out or requires login: open Sign In modal with email prefilled, password EMPTY
      openAuthModal('signin');
      const emailInput = document.getElementById('authInputEmail');
      const pwdInput = document.getElementById('authInputPassword');
      if (emailInput) {
        emailInput.value = target.email || '';
      }
      if (pwdInput) {
        pwdInput.value = '';
        pwdInput.type = 'password';
        setTimeout(() => pwdInput.focus(), 100);
      }
    }

    // ========================================================