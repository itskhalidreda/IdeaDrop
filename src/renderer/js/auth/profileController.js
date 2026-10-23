// IdeaDrop - Profile Controller & Security
    // PROFILE CONTROLLER (INTEGRATED IN SETTINGS)
    // ========================================================
    let selectedProfileAvatar = null;
    let originalProfileName = '';
    let originalProfileAvatar = 'initial';
    let pendingPwdOtp = null;

    function clearProfileInlineErrors() {
      const ids = [
        'avatarInlineError',
        'displayNameInlineError',
        'usernameInlineError',
        'emailStep1InlineError',
        'emailStep2InlineError',
        'emailStep3InlineError',
        'googleInlineError',
        'pwdInlineError'
      ];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.innerText = '';
          el.classList.add('hidden');
        }
      });
    }

    function clearProfileAlerts() {
      const ok = document.getElementById('profileAlertSuccess');
      const err = document.getElementById('profileAlertError');
      if (ok) ok.classList.add('hidden');
      if (err) err.classList.add('hidden');
      clearProfileInlineErrors();
    }

    function showProfileSuccess(msg) {
      const ok = document.getElementById('profileAlertSuccess');
      const okText = document.getElementById('profileAlertSuccessText');
      const err = document.getElementById('profileAlertError');
      if (err) err.classList.add('hidden');
      clearProfileInlineErrors();
      if (ok && okText) {
        okText.innerText = msg;
        ok.classList.remove('hidden');
      }
    }

    function showProfileError(msg, target = null) {
      if (!msg) return;
      if (typeof showToast === 'function') {
        showToast(msg, ICONS.error || ICONS.warning);
      }
      clearProfileInlineErrors();

      let targetEl = null;
      if (target === 'pwd') targetEl = document.getElementById('pwdInlineError');
      else if (target === 'displayName') targetEl = document.getElementById('displayNameInlineError');
      else if (target === 'username') targetEl = document.getElementById('usernameInlineError');
      else if (target === 'email1') targetEl = document.getElementById('emailStep1InlineError');
      else if (target === 'email2') targetEl = document.getElementById('emailStep2InlineError');
      else if (target === 'email3') targetEl = document.getElementById('emailStep3InlineError');
      else if (target === 'google') targetEl = document.getElementById('googleInlineError');
      else if (target === 'avatar') targetEl = document.getElementById('avatarInlineError');

      if (targetEl) {
        targetEl.innerText = msg;
        targetEl.classList.remove('hidden');
      } else {
        const err = document.getElementById('profileAlertError');
        const errText = document.getElementById('profileAlertErrorText');
        const ok = document.getElementById('profileAlertSuccess');
        if (ok) ok.classList.add('hidden');
        if (err && errText) {
          errText.innerText = msg;
          err.classList.remove('hidden');
        }
      }
    }

    function renderProfileAvatarPreview(avatarUrl, initial) {
      const preview = document.getElementById('profileAvatarPreview');
      if (!preview) return;

      const hasPhoto = avatarUrl && avatarUrl !== 'initial' && avatarUrl !== 'cloud';

      if (hasPhoto) {
        preview.className = 'w-16 h-16 rounded-2xl border-[1.5px] border-[#000A3A] bg-white shadow-none flex items-center justify-center overflow-hidden select-none shrink-0';
        preview.innerHTML = `<img src="${avatarUrl}" alt="Avatar" class="w-full h-full object-cover" onerror="this.onerror=null; this.parentElement.className='w-16 h-16 rounded-2xl border-[1.5px] border-[#000A3A] bg-[#FE8A5F] shadow-none flex items-center justify-center font-bold text-2xl text-[#000A3A] overflow-hidden select-none shrink-0'; this.parentElement.innerText='${initial || 'U'}';" />`;
      } else {
        preview.className = 'w-16 h-16 rounded-2xl border-[1.5px] border-[#000A3A] bg-[#FE8A5F] shadow-none flex items-center justify-center font-bold text-2xl text-[#000A3A] overflow-hidden select-none shrink-0';
        preview.innerText = initial || 'U';
      }

      // Show/hide Remove button and update Change label
      const removeBtn = document.getElementById('btnRemoveAvatarCard');
      const changeLabel = document.getElementById('btnChangeAvatarLabel');
      if (removeBtn) removeBtn.classList.toggle('hidden', !hasPhoto);
      if (changeLabel) changeLabel.textContent = hasPhoto ? 'Change photo' : 'Choose photo';
    }

    function populateProfileSettings() {
      clearProfileAlerts();
      const loggedInView = document.getElementById('settingsProfileLoggedInView');
      const guestView = document.getElementById('settingsProfileGuestView');

      if (currentUser) {
        if (loggedInView) loggedInView.classList.remove('hidden');
        if (guestView) guestView.classList.add('hidden');

        saveAccountToHistory(currentUser);

        const email = currentUser.email || '';
        const metadata = currentUser.user_metadata || {};
        const fullName = metadata.full_name || [metadata.first_name, metadata.last_name].filter(Boolean).join(' ') || '';
        const displayName = metadata.display_name || fullName || email.split('@')[0] || 'User';
        const username = metadata.username || '';
        const avatarUrl = getEffectiveUserAvatar(currentUser);
        const initial = (displayName || fullName || 'U').charAt(0).toUpperCase();

        selectedProfileAvatar = avatarUrl || 'initial';
        originalProfileName = displayName;
        originalProfileAvatar = selectedProfileAvatar;

        // 1. Avatar Preview & Hero Text
        renderProfileAvatarPreview(selectedProfileAvatar, initial);
        const heroName = document.getElementById('profileHeroName');
        const heroUsername = document.getElementById('profileHeroUsername');
        if (heroName) heroName.innerText = displayName || 'User';
        if (heroUsername) {
          if (username) {
            heroUsername.innerText = '@' + username;
            heroUsername.classList.remove('hidden');
          } else {
            heroUsername.innerText = email || '';
          }
        }

        // 2. Display Name
        const viewDisplayName = document.getElementById('profileViewDisplayName');
        const inputDisplayName = document.getElementById('profileInputDisplayName');
        if (viewDisplayName) {
          viewDisplayName.innerText = displayName;
        }
        if (inputDisplayName) inputDisplayName.value = displayName;

        // 3. Username (Graphik Arabic, Semi-bold, Orange)
        const viewUsername = document.getElementById('profileViewUsername');
        const usernameBox = document.getElementById('profileUsernameBox');
        const btnAddUsername = document.getElementById('btnAddUsernamePill');
        const btnEditUsername = document.getElementById('btnEditUsername');
        const inputUsername = document.getElementById('profileInputUsername');
        if (username) {
          if (viewUsername) viewUsername.innerText = '@' + username;
          if (usernameBox) usernameBox.classList.remove('hidden');
          if (btnAddUsername) btnAddUsername.classList.add('hidden');
          if (btnEditUsername) btnEditUsername.classList.remove('hidden');
          if (inputUsername) inputUsername.value = username;
        } else {
          if (usernameBox) usernameBox.classList.add('hidden');
          if (btnAddUsername) btnAddUsername.classList.remove('hidden');
          if (btnEditUsername) btnEditUsername.classList.add('hidden');
          if (inputUsername) inputUsername.value = '';
        }

        // 4. Account & Security (Provider-specific display)
        const googleIdentity = Array.isArray(currentUser.identities) ? currentUser.identities.find(i => i.provider === 'google') : null;
        const isGoogle = Boolean(
          googleIdentity ||
          (currentUser.app_metadata?.provider === 'google') ||
          (avatarUrl && avatarUrl.includes('googleusercontent.com'))
        );

        const emailRow = document.getElementById('profileEmailRow');
        const googleRow = document.getElementById('profileGoogleRow');
        const viewEmail = document.getElementById('profileViewEmail');
        const googleEmailText = document.getElementById('profileGoogleEmailText');

        if (isGoogle) {
          if (emailRow) emailRow.classList.add('hidden');
          if (googleRow) googleRow.classList.remove('hidden');
          if (googleEmailText) {
            const googleEmail = googleIdentity?.identity_data?.email || googleIdentity?.email || currentUser.email || 'Google Account Linked';
            googleEmailText.innerText = googleEmail;
          }
        } else {
          if (emailRow) emailRow.classList.remove('hidden');
          if (googleRow) googleRow.classList.add('hidden');
          if (viewEmail) {
            viewEmail.innerText = email || 'No email';
          }
        }

        // 7. Last Synced Time
        const syncTimeEl = document.getElementById('profileLastSyncedTime');
        if (syncTimeEl) {
          try {
            const lastSynced = localStorage.getItem('ideadrop_last_synced_at');
            if (lastSynced) {
              const diffMs = Date.now() - parseInt(lastSynced, 10);
              if (diffMs < 60000) {
                syncTimeEl.innerText = 'Last synced: Just now';
              } else if (diffMs < 3600000) {
                const mins = Math.floor(diffMs / 60000);
                syncTimeEl.innerText = `Last synced: ${mins}m ago`;
              } else {
                const d = new Date(parseInt(lastSynced, 10));
                syncTimeEl.innerText = `Last synced: ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
              }
            } else {
              syncTimeEl.innerText = 'All notes backed up automatically when online';
            }
          } catch (_) {
            syncTimeEl.innerText = 'All notes backed up automatically when online';
          }
        }

        // Reset inline edit states
        toggleProfileFieldEdit('displayName', false);
        toggleProfileFieldEdit('username', false);
      } else {
        if (loggedInView) loggedInView.classList.add('hidden');
        if (guestView) guestView.classList.remove('hidden');
        cancelPasswordRecoveryFlow();
      }
    }

    function toggleProfileFieldEdit(field, isEditing) {
      const containers = {
        displayName: document.getElementById('profileEditDisplayNameContainer'),
        username: document.getElementById('profileEditUsernameContainer')
      };
      const target = containers[field];
      if (!target) return;

      if (isEditing) {
        target.classList.remove('hidden');
        if (field === 'displayName') {
          const d = document.getElementById('profileInputDisplayName');
          if (d) d.value = currentUser?.user_metadata?.display_name || '';
          d?.focus();
        } else if (field === 'username') {
          const u = document.getElementById('profileInputUsername');
          if (u) u.value = currentUser?.user_metadata?.username || '';
          u?.focus();
        }
      } else {
        target.classList.add('hidden');
      }
    }

    async function saveProfileField(field) {
      clearProfileAlerts();
      if (!isElectron) return;

      const updates = {};
      if (field === 'displayName') {
        const d = document.getElementById('profileInputDisplayName')?.value?.trim();
        if (!d) {
          showProfileError('Display name cannot be empty.', 'displayName');
          return;
        }
        updates.displayName = d;
      } else if (field === 'username') {
        let u = document.getElementById('profileInputUsername')?.value?.trim().replace(/^@+/, '') || '';
        if (!u) {
          showProfileError('Username cannot be empty.', 'username');
          return;
        }
        if (!/^[a-zA-Z0-9_]{3,30}$/.test(u)) {
          showProfileError('Username must be 3-30 characters (letters, numbers, underscore only).', 'username');
          return;
        }
        updates.username = u;
      }

      // Optimistically update local state & disk storage immediately
      if (currentUser) {
        if (!currentUser.user_metadata) currentUser.user_metadata = {};
        if (updates.displayName) {
          currentUser.user_metadata.display_name = updates.displayName;
          originalProfileName = updates.displayName;
        }
        if (updates.username) {
          currentUser.user_metadata.username = updates.username;
        }
        saveAccountToHistory(currentUser);
        updateAuthUI(currentUser);
      }

      toggleProfileFieldEdit(field, false);
      populateProfileSettings();

      try {
        if (window.electronAPI && window.electronAPI.authUpdateProfile) {
          const res = await window.electronAPI.authUpdateProfile(updates);
          if (res && res.success && res.user) {
            currentUser = res.user;
            updateAuthUI(res.user);
            populateProfileSettings();
          }
        }
        SoundEngine.playSuccess();
        showToast('Profile updated successfully!', ICONS.check);
      } catch (err) {
        console.warn('[Profile] Remote update note:', err);
        SoundEngine.playSuccess();
        showToast('Profile updated locally on device', ICONS.check);
      }
    }

    // ========================================================
    // AVATAR FILE UPLOAD & REMOVAL
    // ========================================================
    async function handleProfileAvatarFileUpload(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        showProfileError('Please select a valid image file (PNG, JPG, SVG, WebP).', 'avatar');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showProfileError('Image size exceeds 5MB limit.', 'avatar');
        return;
      }

      const reader = new FileReader();
      reader.onload = async (e) => {
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          const maxDim = 160;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/png', 0.9);

          try {
            if (currentUser?.id) {
              try { localStorage.setItem('ideadrop_custom_avatar_' + currentUser.id, dataUrl); } catch (_) {}
            }
            const res = await window.electronAPI.authUpdateProfile({ avatarUrl: dataUrl });
            if (res && res.success) {
              SoundEngine.playSuccess();
              if (res.user) {
                currentUser = res.user;
                updateAuthUI(res.user);
              }
              populateProfileSettings();
              showToast('Profile picture updated!', ICONS.check);
            } else {
              showProfileError(res?.error || 'Failed to update picture.', 'avatar');
            }
          } catch (err) {
            showProfileError(err.message || 'Error uploading picture.', 'avatar');
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
      event.target.value = '';
    }

    async function handleRemoveProfileAvatar() {
      clearProfileAlerts();
      try {
        if (currentUser?.id) {
          try { localStorage.removeItem('ideadrop_custom_avatar_' + currentUser.id); } catch (_) {}
          try { localStorage.removeItem('ideadrop_cached_avatar_' + currentUser.id); } catch (_) {}
        }
        const res = await window.electronAPI.authUpdateProfile({ avatarUrl: 'initial' });
        if (res && res.success) {
          SoundEngine.playSuccess();
          if (res.user) {
            currentUser = res.user;
            updateAuthUI(res.user);
          }
          populateProfileSettings();
          showToast('Profile picture removed (using initials)', ICONS.check);
        } else {
          showProfileError(res?.error || 'Failed to remove picture.', 'avatar');
        }
      } catch (err) {
        showProfileError(err.message || 'Error removing picture.', 'avatar');
      }
    }

    // ========================================================
    // PASSWORD RECOVERY & RESET CONTROLLER (LINK-BASED)
    // ========================================================
    let pwdRecoverySecurityTimeout = null;

    function startPasswordSecurityTimeout() {
      clearPasswordSecurityTimeout();
      pwdRecoverySecurityTimeout = setTimeout(() => {
        const setNewState = document.getElementById('pwdSetNewState');
        if (setNewState && !setNewState.classList.contains('hidden')) {
          cancelPasswordRecoveryFlow();
          if (typeof showToast === 'function') {
            showToast('Password session expired for security.', ICONS?.warning);
          }
        }
      }, 3 * 60 * 1000);
    }

    function clearPasswordSecurityTimeout() {
      if (pwdRecoverySecurityTimeout) {
        clearTimeout(pwdRecoverySecurityTimeout);
        pwdRecoverySecurityTimeout = null;
      }
    }

    function cancelPasswordRecoveryFlow() {
      clearPasswordSecurityTimeout();
      const waitState = document.getElementById('pwdWaitingState');
      const setNewState = document.getElementById('pwdSetNewState');
      const btnStart = document.getElementById('btnStartChangePassword');
      const spinner = document.getElementById('pwdChangeSpinner');
      const icon = document.getElementById('btnStartChangePasswordIcon');
      const text = document.getElementById('btnStartChangePasswordText');

      if (waitState) waitState.classList.add('hidden');
      if (setNewState) setNewState.classList.add('hidden');
      if (btnStart) {
        btnStart.classList.remove('hidden');
        btnStart.disabled = false;
      }
      if (icon) icon.classList.remove('hidden');
      if (spinner) spinner.classList.add('hidden');
      if (text) text.innerText = 'Change';

      const p1 = document.getElementById('profileInputNewPassword');
      const p2 = document.getElementById('profileInputConfirmPassword');
      const pwdErr = document.getElementById('pwdInlineError');
      const codeInput = document.getElementById('profileInputRecoveryCode');
      const codeErr = document.getElementById('pwdCodeInlineError');
      const btnVerify = document.getElementById('btnVerifyRecoveryCode');
      const verifySpinner = document.getElementById('pwdVerifySpinner');
      const verifyText = document.getElementById('btnVerifyRecoveryCodeText');

      if (p1) p1.value = '';
      if (p2) p2.value = '';
      if (codeInput) codeInput.value = '';
      if (pwdErr) {
        pwdErr.innerText = '';
        pwdErr.classList.add('hidden');
      }
      if (codeErr) {
        codeErr.innerText = '';
        codeErr.classList.add('hidden');
      }
      if (btnVerify) btnVerify.disabled = false;
      if (verifySpinner) verifySpinner.classList.add('hidden');
      if (verifyText) verifyText.innerText = 'Verify';

      if (window.electronAPI?.authCancelPasswordRecovery) {
        window.electronAPI.authCancelPasswordRecovery().catch(() => {});
      }
    }

    function cancelPasswordFlow() {
      cancelPasswordRecoveryFlow();
    }

    async function handleStartChangePassword() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      clearProfileAlerts();

      const waitState = document.getElementById('pwdWaitingState');
      const setNewState = document.getElementById('pwdSetNewState');

      // If already in waiting or setNew state, toggle/cancel
      if ((waitState && !waitState.classList.contains('hidden')) || 
          (setNewState && !setNewState.classList.contains('hidden'))) {
        cancelPasswordRecoveryFlow();
        return;
      }

      const email = currentUser?.email || document.getElementById('profileViewEmail')?.innerText?.trim();
      if (!email || !email.includes('@')) {
        showProfileError('No account email found to send recovery code.', 'pwd');
        return;
      }

      const btnStart = document.getElementById('btnStartChangePassword');
      const spinner = document.getElementById('pwdChangeSpinner');
      const icon = document.getElementById('btnStartChangePasswordIcon');
      const text = document.getElementById('btnStartChangePasswordText');

      if (btnStart) btnStart.disabled = true;
      if (icon) icon.classList.add('hidden');
      if (spinner) spinner.classList.remove('hidden');
      if (text) text.innerText = 'Sending Code...';

      try {
        if (!window.electronAPI?.authRequestPasswordReset) {
          showProfileError('Password reset service is unavailable.', 'pwd');
          cancelPasswordRecoveryFlow();
          return;
        }

        const res = await window.electronAPI.authRequestPasswordReset(email);

        if (res && res.success) {
          if (btnStart) btnStart.classList.add('hidden');
          if (waitState) waitState.classList.remove('hidden');
          const emailDisplay = document.getElementById('pwdWaitingEmail');
          if (emailDisplay) emailDisplay.innerText = email;
          showToast('Recovery code sent! Check your email.', ICONS.check);
        } else {
          cancelPasswordRecoveryFlow();
          const errMsg = res?.error || 'Failed to send recovery code.';
          showProfileError(errMsg, 'pwd');
          showToast(errMsg, ICONS.warning);
        }
      } catch (err) {
        cancelPasswordRecoveryFlow();
        showProfileError(err.message || 'Error requesting reset link', 'pwd');
      }
    }

    async function handleVerifyRecoveryCode() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      const codeInput = document.getElementById('profileInputRecoveryCode');
      const errBox = document.getElementById('pwdCodeInlineError');
      const btn = document.getElementById('btnVerifyRecoveryCode');
      const spinner = document.getElementById('pwdVerifySpinner');
      const text = document.getElementById('btnVerifyRecoveryCodeText');

      if (errBox) {
        errBox.innerText = '';
        errBox.classList.add('hidden');
      }

      const code = (codeInput?.value || '').trim();
      if (!code) {
        if (errBox) {
          errBox.innerText = 'Please enter the code from your email.';
          errBox.classList.remove('hidden');
        }
        return;
      }

      const email = currentUser?.email || document.getElementById('profileViewEmail')?.innerText?.trim();
      if (!email) {
        if (errBox) {
          errBox.innerText = 'User email not found.';
          errBox.classList.remove('hidden');
        }
        return;
      }

      if (btn) btn.disabled = true;
      if (spinner) spinner.classList.remove('hidden');
      if (text) text.innerText = 'Verifying...';

      try {
        if (!window.electronAPI?.authVerifyOtp) {
          if (errBox) {
            errBox.innerText = 'Verification service is unavailable.';
            errBox.classList.remove('hidden');
          }
          return;
        }

        const res = await window.electronAPI.authVerifyOtp(email, code);
        if (res && res.success) {
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
            SoundEngine.playSuccess();
          }
          const waitState = document.getElementById('pwdWaitingState');
          const setNewState = document.getElementById('pwdSetNewState');
          if (waitState) waitState.classList.add('hidden');
          if (setNewState) setNewState.classList.remove('hidden');
          startPasswordSecurityTimeout();
          document.getElementById('profileInputNewPassword')?.focus();
          showToast('Code verified! Create your new password.', ICONS.check);
        } else {
          if (errBox) {
            errBox.innerText = res?.error || 'Invalid or expired code. Please try again.';
            errBox.classList.remove('hidden');
          }
        }
      } catch (err) {
        if (errBox) {
          errBox.innerText = err.message || 'Error verifying code';
          errBox.classList.remove('hidden');
        }
      } finally {
        if (btn) btn.disabled = false;
        if (spinner) spinner.classList.add('hidden');
        if (text) text.innerText = 'Verify';
      }
    }

    async function handleSaveNewPassword() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      clearProfileAlerts();

      const pwd1 = document.getElementById('profileInputNewPassword')?.value || '';
      const pwd2 = document.getElementById('profileInputConfirmPassword')?.value || '';

      if (!pwd1 || pwd1.length < 6) {
        showProfileError('New password must be at least 6 characters.', 'pwd');
        return;
      }
      if (pwd1 !== pwd2) {
        showProfileError('Passwords do not match.', 'pwd');
        return;
      }

      const btn = document.getElementById('btnSaveNewPassword');
      const spinner = document.getElementById('pwdSaveSpinner');
      const text = document.getElementById('btnSaveNewPasswordText');

      if (btn) btn.disabled = true;
      if (spinner) spinner.classList.remove('hidden');
      if (text) text.innerText = 'Saving...';

      try {
        if (!window.electronAPI?.authChangePassword) {
          showProfileError('Password service is unavailable.', 'pwd');
          return;
        }

        const res = await window.electronAPI.authChangePassword(null, pwd1);
        if (res && res.success) {
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
            SoundEngine.playSuccess();
          }
          cancelPasswordRecoveryFlow();
          showProfileSuccess('Password updated successfully!');
          showToast('Password updated successfully!', ICONS.check);
        } else {
          showProfileError(res?.error || 'Failed to update password.', 'pwd');
        }
      } catch (err) {
        showProfileError(err.message || 'Error updating password', 'pwd');
      } finally {
        if (btn) btn.disabled = false;
        if (spinner) spinner.classList.add('hidden');
        if (text) text.innerText = 'Save Password';
      }
    }

    // Eye toggle utility for Settings Modal
    window.toggleSettingsPasswordView = function(inputId, btn) {
      const input = document.getElementById(inputId);
      if (!input) return;
      const isPwd = input.type === 'password';
      input.type = isPwd ? 'text' : 'password';
      if (btn) {
        btn.innerHTML = isPwd
          ? '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>'
          : '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
      }
    };

    // Attach listener for recovery authorization from loopback server
    if (window.electronAPI?.onPasswordRecoveryAuthorized) {
      window.electronAPI.onPasswordRecoveryAuthorized(({ email, user }) => {
        const waitState = document.getElementById('pwdWaitingState');
        const setNewState = document.getElementById('pwdSetNewState');

        if (waitState && !waitState.classList.contains('hidden')) {
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
            SoundEngine.playSuccess();
          }
          waitState.classList.add('hidden');
          if (setNewState) setNewState.classList.remove('hidden');
          startPasswordSecurityTimeout();
          document.getElementById('profileInputNewPassword')?.focus();
          showToast('Identity verified! Create your new password.', ICONS.check);
        }
      });
    }

    window.cancelPasswordRecoveryFlow = cancelPasswordRecoveryFlow;
    window.cancelPasswordFlow = cancelPasswordFlow;
    window.handleStartChangePassword = handleStartChangePassword;
    window.handleSaveNewPassword = handleSaveNewPassword;
    window.handleVerifyRecoveryCode = handleVerifyRecoveryCode;

    // ========================================================
    // EXPORT & CLOUD SYNC & ACCOUNT DELETION
    // ========================================================
    async function handleProfileSyncNow() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }

      const syncTimeEl = document.getElementById('profileLastSyncedTime');

      // 1. Check network connection
      if (navigator.onLine === false) {
        if (typeof SoundEngine !== 'undefined' && SoundEngine.playTrash) {
          SoundEngine.playTrash();
        }
        showToast('Cannot sync while offline. Check internet connection.', ICONS.warning);
        return;
      }

      // 2. Check user authentication
      if (!currentUser) {
        if (typeof SoundEngine !== 'undefined' && SoundEngine.playTrash) {
          SoundEngine.playTrash();
        }
        showToast('Please sign in to sync your notes with the cloud.', ICONS.info || ICONS.check);
        if (typeof openAuthModal === 'function') {
          openAuthModal('signin');
        }
        return;
      }

      if (!isElectron || !window.electronAPI.syncNotes) {
        showToast('Cloud sync is not available in browser mode', ICONS.info);
        return;
      }

      const btn = document.getElementById('btnProfileSyncNow');
      const spinner = document.getElementById('profileSyncSpinner');
      const icon = document.getElementById('profileSyncIcon');

      if (spinner) spinner.classList.remove('hidden');
      if (icon) icon.classList.add('hidden');
      if (btn) btn.disabled = true;

      const startTime = Date.now();
      try {
        const res = await window.electronAPI.syncNotes();
        const elapsed = Date.now() - startTime;
        if (elapsed < 600) {
          await new Promise(r => setTimeout(r, 600 - elapsed));
        }

        if (res && res.success) {
          if (Array.isArray(res.notes)) {
            notes = res.notes;
            normalizeNoteTimestamps();
            if (typeof renderAllFilterChips === 'function') renderAllFilterChips();
            if (typeof renderNotes === 'function') renderNotes();
            if (typeof updateSidebarCounts === 'function') updateSidebarCounts();
          }

          const now = Date.now();
          try {
            localStorage.setItem('ideadrop_last_synced_at', now.toString());
          } catch (_) {}

          if (syncTimeEl) {
            syncTimeEl.innerText = 'Last synced: Just now';
          }
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
            SoundEngine.playSuccess();
          }
          showToast('All notes synced with cloud successfully!', ICONS.check);
        } else {
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playTrash) {
            SoundEngine.playTrash();
          }
          const errMsg = res?.error || 'Sync failed. Please try again.';
          showToast(errMsg, ICONS.error);
        }
      } catch (err) {
        if (typeof SoundEngine !== 'undefined' && SoundEngine.playTrash) {
          SoundEngine.playTrash();
        }
        showToast(err.message || 'Sync failed due to network error.', ICONS.error);
      } finally {
        if (spinner) spinner.classList.add('hidden');
        if (icon) icon.classList.remove('hidden');
        if (btn) btn.disabled = false;
      }
    }



    function exportNotesPDF() {
      try {
        if (!Array.isArray(notes) || notes.length === 0) {
          showToast("No notes to export", ICONS.info || ICONS.check);
          return;
        }
        const printWindow = window.open('', '_blank', 'width=800,height=900');
        if (!printWindow) {
          showToast("Pop-up blocked. Please allow pop-ups to print PDF.", ICONS.warning);
          return;
        }
        const dateStr = new Date().toLocaleDateString();
        const notesHtml = notes.map((n, i) => {
          const title = escapeHtml(n.title || 'Untitled Note');
          const body = escapeHtml(n.excerpt || n.body || n.content || '').replace(/\n/g, '<br/>');
          const tags = Array.isArray(n.tags) && n.tags.length ? n.tags.map(t => `<span style="background:#FAF7F5;border:1px solid #000A3A;padding:2px 8px;border-radius:6px;font-size:11px;margin-right:4px;">#${escapeHtml(t)}</span>`).join('') : '';
          const noteDate = n.createdAt ? new Date(Number(n.createdAt)).toLocaleString() : (n.time || '');
          return `
            <div style="border:1.5px solid #000A3A;border-radius:12px;padding:16px;margin-bottom:16px;page-break-inside:avoid;background:#ffffff;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <h2 style="margin:0;font-size:16px;color:#000A3A;">${i + 1}. ${title}</h2>
                <span style="font-size:11px;color:#6B696F;">${noteDate}</span>
              </div>
              ${tags ? `<div style="margin-bottom:10px;">${tags}</div>` : ''}
              <div style="font-size:13px;line-height:1.6;color:#333333;">${body}</div>
            </div>
          `;
        }).join('');

        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>IdeaDrop Notes - ${dateStr}</title>
              <style>
                @page { margin: 15mm; size: A4 portrait; }
                body { font-family: 'Graphik Arabic', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #000A3A; padding: 20px; max-width: 800px; margin: 0 auto; }
                h1 { margin-bottom: 4px; font-size: 22px; color: #000A3A; }
                .header-meta { font-size: 12px; color: #6B696F; margin-bottom: 24px; border-bottom: 1.5px solid #000A3A; padding-bottom: 12px; }
              </style>
            </head>
            <body>
              <h1>IdeaDrop Notes Archive</h1>
              <div class="header-meta">Exported on ${dateStr} &bull; Total Notes: ${notes.length}</div>
              ${notesHtml}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(function() {
          try {
            printWindow.print();
            printWindow.close();
          } catch (e) {}
        }, 500);
        showToast("Opening PDF print dialog...", ICONS.check);
      } catch (err) {
        console.error("PDF export error:", err);
        showToast("Failed to generate PDF", ICONS.error);
      }
    }

    function handleDeleteAccountPrompt() {
      SoundEngine.playClick();
      showCustomConfirm({
        title: "Delete Account?",
        message: "Your account will be scheduled for deletion in 14 days. Log in before then to restore your account and notes.",
        confirmText: "Delete My Account",
        confirmColor: "neo-btn-danger",
        iconType: "trash",
        onConfirm: async () => {
          try {
            if (window.electronAPI && window.electronAPI.authDeleteAccount) {
              const res = await window.electronAPI.authDeleteAccount();
              if (res && res.success) {
                closeSettingsModal();
                updateAuthUI(null);
                notes = [];
                persistNotes();
                renderAllFilterChips();
                renderNotes();
                updateSidebarCounts();
                showToast("Account deactivated. Log in within 14 days to restore.", ICONS.warning);
                SoundEngine.playDelete();
              } else {
                showToast(res?.error || "Failed to delete account", ICONS.warning);
              }
            }
          } catch (err) {
            showToast(err.message || "Failed to delete account", ICONS.warning);
          }
        }
      });
    }


    async function refreshProfileFromServer() {
      if (!isElectron || !window.electronAPI?.authGetUser) return;
      try {
        const res = await window.electronAPI.authGetUser();
        if (res && res.user) {
          currentUser = res.user;
          updateAuthUI(res.user);
          populateProfileSettings();
        }
      } catch (_) {}
    }

    // Refresh user state when returning to window from browser confirmation
    window.addEventListener('focus', () => {
      const modal = document.getElementById('settingsModal');
      if (modal && !modal.classList.contains('hidden')) {
        const waitState = document.getElementById('pwdWaitingState');
        const setNewState = document.getElementById('pwdSetNewState');
        const isPwdActive = (waitState && !waitState.classList.contains('hidden')) ||
                            (setNewState && !setNewState.classList.contains('hidden'));
        // Do NOT reload or reset profile if user is currently entering password or awaiting confirmation!
        if (!isPwdActive) {
          refreshProfileFromServer();
        }
      }
    });
