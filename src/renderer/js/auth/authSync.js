// IdeaDrop - Auth & Realtime Sync
    // SUPABASE AUTH & REALTIME CLOUD SYNC ENGINE
    // ========================================================
    let currentUser = null;
    let authModalMode = 'signin'; // 'signin' | 'signup' | 'forgot'
    let isSyncing = false;

    async function initAuth() {
      if (!isElectron) return;
      try {
        let user = null;
        if (window.electronAPI.authGetUser) {
          const res = await window.electronAPI.authGetUser();
          user = res?.user || null;
          updateAuthUI(user);
        }

        // If authenticated and online, trigger background cloud sync
        if (user && navigator.onLine !== false) {
          if (window.electronAPI.syncNotes) {
            window.electronAPI.syncNotes().then(syncRes => {
              if (syncRes && syncRes.success && Array.isArray(syncRes.notes)) {
                notes = syncRes.notes;
                normalizeNoteTimestamps();
                currentFilterTag = 'All';
                renderAllFilterChips();
                renderNotes();
                updateSidebarCounts();
              }
            }).catch(() => {});
          }
        } else if (!user) {
          updateSyncStatusUI('idle', 'Not signed in');
          if (typeof openAuthModal === 'function') {
            openAuthModal('signin');
          }
        } else if (navigator.onLine === false) {
          updateSyncStatusUI('offline', 'Offline (Working locally)');
        }

        if (window.electronAPI.onAuthStateChanged) {
          window.electronAPI.onAuthStateChanged((payload) => {
            const user = (payload && typeof payload === 'object' && 'user' in payload) ? payload.user : payload;
            updateAuthUI(user);
          });
        }

        if (window.electronAPI.onWindowHidden) {
          window.electronAPI.onWindowHidden(() => {
            if (typeof window.cancelPasswordRecoveryFlow === 'function') {
              window.cancelPasswordRecoveryFlow();
            }
            if (typeof closeSettingsModal === 'function') {
              closeSettingsModal();
            }
          });
        }

        if (window.electronAPI.onSyncStatus) {
          window.electronAPI.onSyncStatus(({ status, details }) => {
            updateSyncStatusUI(status, details);
          });
        }

        // Dynamic Network Transitions (Local-First Offline/Online Engine)
        window.addEventListener('online', () => {
          updateSyncStatusUI('idle', 'Back online');
          if (currentUser) {
            const remoteUrl = currentUser.user_metadata?.avatar_url || currentUser.user_metadata?.picture;
            if (remoteUrl && remoteUrl.startsWith('http') && currentUser.id) {
              cacheRemoteAvatar(currentUser.id, remoteUrl);
            }
          }
          if (currentUser && window.electronAPI.syncNotes) {
            window.electronAPI.syncNotes().then(syncRes => {
              if (syncRes && syncRes.success && Array.isArray(syncRes.notes)) {
                notes = syncRes.notes;
                normalizeNoteTimestamps();
                renderNotes();
                updateSidebarCounts();
              }
            }).catch(() => {});
          }
        });

        window.addEventListener('offline', () => {
          updateSyncStatusUI('offline', 'Offline (Working locally)');
        });

      } catch (err) {
        console.warn('[Auth] Init auth error:', err);
      }
    }

    function getEffectiveUserAvatar(user) {
      if (!user) return null;
      const uid = user.id || 'default';
      try {
        const local = localStorage.getItem('ideadrop_custom_avatar_' + uid);
        if (local) return local;
      } catch (_) {}
      try {
        const cached = localStorage.getItem('ideadrop_cached_avatar_' + uid);
        if (cached) return cached;
      } catch (_) {}
      if (user.cachedAvatar) {
        try { localStorage.setItem('ideadrop_cached_avatar_' + uid, user.cachedAvatar); } catch (_) {}
        return user.cachedAvatar;
      }
      if (user.user_metadata?.cached_avatar) {
        try { localStorage.setItem('ideadrop_cached_avatar_' + uid, user.user_metadata.cached_avatar); } catch (_) {}
        return user.user_metadata.cached_avatar;
      }
      const remote = user.user_metadata?.avatar_url || user.user_metadata?.picture;
      if (remote && remote !== 'initial' && remote !== 'custom' && remote !== 'cloud') {
        return remote;
      }
      return null;
    }

    async function cacheRemoteAvatar(userId, remoteUrl) {
      if (!userId || !remoteUrl || !remoteUrl.startsWith('http')) return;
      try {
        const cached = localStorage.getItem('ideadrop_cached_avatar_' + userId);
        if (cached) return;
        const res = await fetch(remoteUrl);
        if (!res.ok) return;
        const blob = await res.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result;
          if (base64 && typeof base64 === 'string') {
            try {
              localStorage.setItem('ideadrop_cached_avatar_' + userId, base64);
              if (currentUser && currentUser.id === userId) {
                updateAuthUI(currentUser);
              }
            } catch (_) {}
          }
        };
        reader.readAsDataURL(blob);
      } catch (_) {}
    }

    function updateAuthUI(user) {
      currentUser = user;
      if (!user) {
        if (typeof window.cancelPasswordRecoveryFlow === 'function') {
          window.cancelPasswordRecoveryFlow();
        }
        if (typeof cancelAuthRecoveryFlow === 'function') {
          cancelAuthRecoveryFlow(false);
        }
      }
      const userCard = document.getElementById('sidebarUserCard');
      const userNameEl = document.getElementById('sidebarUserName');
      const userEmailEl = document.getElementById('sidebarUserEmail');
      const userAvatarBox = document.getElementById('sidebarUserAvatarBox');
      const syncDot = document.getElementById('sidebarSyncDot');

      // Settings modal elements
      const statusBadge = document.getElementById('settingsAccountStatusBadge');
      const loggedInView = document.getElementById('settingsAccountLoggedInView');
      const guestView = document.getElementById('settingsAccountGuestView');
      const userAvatar = document.getElementById('accountUserAvatar');
      const userEmail = document.getElementById('accountUserEmail');

      if (user) {
        const email = user.email || 'User';
        const displayName = user.user_metadata?.display_name || email.split('@')[0];
        const initial = displayName.charAt(0).toUpperCase();
        const avatarUrl = getEffectiveUserAvatar(user);

        // Pre-cache remote avatar for offline usage if not cached yet
        const remoteUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture;
        if (remoteUrl && remoteUrl.startsWith('http') && user.id) {
          cacheRemoteAvatar(user.id, remoteUrl);
        }

        if (userNameEl) userNameEl.innerText = displayName;
        if (userEmailEl) userEmailEl.innerText = email;
        if (syncDot) {
          syncDot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0';
          syncDot.title = `Logged in as ${email} (Synced)`;
        }
        if (userAvatarBox) {
          userAvatarBox.className = 'w-8 h-8 rounded-lg border border-[#000A3A] bg-[#FE8A5F] flex items-center justify-center flex-shrink-0 font-bold text-xs text-[#000A3A] shadow-none overflow-hidden select-none';
          if (avatarUrl) {
            userAvatarBox.innerHTML = `<img src="${avatarUrl}" alt="${displayName}" class="w-full h-full object-cover" onerror="this.onerror=null; this.parentElement.innerHTML='<span>${initial}</span>';" />`;
          } else {
            userAvatarBox.innerHTML = `<span>${initial}</span>`;
          }
        }
        if (userCard) {
          userCard.title = `Profile: ${displayName} (${email}) - Click to manage`;
        }

        if (statusBadge) {
          statusBadge.innerText = 'Connected & Synced';
          statusBadge.className = 'text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
        }
        if (loggedInView) loggedInView.classList.remove('hidden');
        if (guestView) guestView.classList.add('hidden');
        if (userAvatar) {
          if (avatarUrl) {
            userAvatar.innerHTML = `<img src="${avatarUrl}" alt="${displayName}" class="w-full h-full object-cover rounded-xl" onerror="this.onerror=null; this.parentElement.innerText='${initial}';" />`;
          } else {
            userAvatar.innerText = initial;
          }
        }
        if (userEmail) userEmail.innerText = email;
      } else {
        if (userNameEl) userNameEl.innerText = 'Sign In';
        if (userEmailEl) userEmailEl.innerText = 'Click to sign in';
        if (syncDot) {
          syncDot.className = 'w-1.5 h-1.5 rounded-full bg-zinc-300 flex-shrink-0';
          syncDot.title = 'Not signed in';
        }
        if (userAvatarBox) {
          userAvatarBox.className = 'w-8 h-8 rounded-lg border border-[#000A3A] bg-[#FAF7F5] flex items-center justify-center flex-shrink-0 font-bold text-xs text-[#6B696F] shadow-none overflow-hidden select-none';
          userAvatarBox.innerHTML = `<svg class="w-4 h-4 text-[#6B696F]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`;
        }
        if (userCard) {
          userCard.title = 'Click to Sign In';
        }

        if (statusBadge) {
          statusBadge.innerText = 'Not Signed In';
          statusBadge.className = 'text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-zinc-200 text-[#6B696F] border border-[#000A3A]/20';
        }
        if (loggedInView) loggedInView.classList.add('hidden');
        if (guestView) guestView.classList.remove('hidden');
      }
      if (typeof populateProfileSettings === 'function') {
        populateProfileSettings();
      }
      if (typeof updateAuthCancelBtnVisibility === 'function') {
        updateAuthCancelBtnVisibility();
      }
      renderAllFilterChips();
    }

    function updateSyncStatusUI(status, details) {
      if (status === 'syncing') {
        isSyncing = true;
      } else {
        isSyncing = false;
      }
    }

    // ========================================================