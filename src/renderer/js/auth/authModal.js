// IdeaDrop - Auth Modal & Localization
    // AUTH MODAL & BILINGUAL LOCALIZATION (ARABIC / ENGLISH)
    // ========================================================
    // ========================================================
    // SMART BIDIRECTIONAL TEXT ENGINE (WHATSAPP / TELEGRAM STYLE)
    // ========================================================
    function detectTextDirection(text) {
      if (!text) return null;
      // Match first strong character (Arabic, Hebrew, Persian vs Latin/Cyrillic)
      const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
      const ltrRegex = /[A-Za-z\u00C0-\u024F]/;
      for (let ch of text) {
        if (rtlRegex.test(ch)) return 'rtl';
        if (ltrRegex.test(ch)) return 'ltr';
      }
      return null;
    }

    function applySmartBiDi(el) {
      if (!el) return;
      const val = el.value !== undefined ? el.value : el.textContent;
      const dir = detectTextDirection(val);
      if (el.id === 'noteDetailTitleInput') {
        el.setAttribute('dir', dir || 'auto');
        el.style.textAlign = 'left';
        return;
      }
      if (dir) {
        el.setAttribute('dir', dir);
        el.style.textAlign = dir === 'rtl' ? 'right' : 'left';
      } else {
        el.setAttribute('dir', 'auto');
        el.style.textAlign = '';
      }
    }

    function bindSmartBiDi(el) {
      if (!el) return;
      el.setAttribute('dir', 'auto');
      const handler = () => applySmartBiDi(el);
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    }

    function initSmartBiDi() {
      const elementsToBind = [
        'bottomQuickInput',
        'noteDetailTitleInput',
        'noteDetailContentInput',
        'authInputFirstName',
        'authInputLastName',
        'searchInput',
        'newTagNameInput'
      ];
      elementsToBind.forEach(id => {
        const el = document.getElementById(id);
        if (el) bindSmartBiDi(el);
      });
    }

    // ========================================================
    // AUTH MODAL & BILINGUAL LOCALIZATION (ARABIC / ENGLISH)
    // ========================================================
    let authLang = localStorage.getItem('ideadrop_auth_lang_v2') || 'en'; // default 'en'
    const AUTH_I18N = {
      ar: {
        toggleLabel: 'English',
        cancelBtn: 'رجوع',
        signInTab: 'تسجيل الدخول',
        signUpTab: 'إنشاء حساب',
        signInTitle: 'تسجيل الدخول',
        signInSubtitle: 'ملاحظاتك مشفرة ومحفوظة في السحابة الخاصة بك',
        signUpTitle: 'إنشاء حساب',
        signUpSubtitle: 'ملاحظاتك مشفرة ومحفوظة في السحابة الخاصة بك',
        forgotTitle: 'استعادة كلمة المرور',
        forgotSubtitle: 'أدخل بريدك الإلكتروني لتلقي كود استعادة كلمة المرور',
        firstNameLabel: 'الاسم الأول',
        firstNamePlaceholder: 'أحمد',
        lastNameLabel: 'الاسم الأخير',
        lastNamePlaceholder: 'علي',
        usernameLabel: 'اسم المستخدم',
        usernamePlaceholder: 'username',
        emailLabel: 'البريد الإلكتروني',
        emailPlaceholder: 'name@example.com',
        dividerOr: 'أو',
        btnGoogle: 'المتابعة باستخدام Google',
        passwordLabel: 'كلمة المرور',
        forgotPasswordLink: 'نسيت كلمة المرور؟',
        chooserTitle: 'اختيار حساب',
        chooserSubtitle: 'اختر حساباً للمتابعة إلى IdeaDrop',
        useAnotherAccount: 'إضافة حساب',
        addAccount: 'إضافة حساب',
        backToChooser: 'اختيار حساب محفوظ',
        removeAccountTooltip: 'إزالة الحساب من هذا الجهاز',
        activeAccountBadge: 'نشط',
        signInAccountBadge: 'تسجيل الدخول',
        btnSignIn: 'تسجيل الدخول',
        btnSignUp: 'إنشاء حساب',
        btnForgot: 'إرسال كود الاستعادة',
        backToSignIn: 'العودة إلى تسجيل الدخول',
        reassuranceTitle: 'لا تقلق، بياناتك في أمان تام!',
        reassuranceDesc: 'يدعم التطبيق الآن المزامنة السحابية المشفرة لحفظ أفكارك والوصول إليها في أي وقت. أنشئ حسابك الآن لنقل جميع ملاحظاتك السابقة وحمايتها تلقائياً.',
        reassuranceBtnNext: 'التالي',
        reassuranceAlreadyAccount: 'لديك حساب بالفعل؟ تسجيل الدخول',
        migrationTitle: 'تم تسجيل الدخول بنجاح!',
        migrationTitleSignIn: 'تم تسجيل الدخول بنجاح!',
        migrationTitleSignUp: 'تم إنشاء الحساب بنجاح!',
        migrationPromptDesc: 'عثرنا على ملاحظاتك السابقة محفوظة على هذا الجهاز. هل ترغب في نقلها ومزامنتها مع حسابك السحابي الجديد؟',
        migrationYes: '✨ نعم، انقل ملاحظاتي',
        migrationNo: 'عدم نقل الملاحظات',
        migrationDiscardTitle: 'حذف الملاحظات السابقة نهائياً؟',
        migrationDiscardDesc: 'تحذير: في حال عدم نقل ملاحظاتك الآن، سيتم حذفها نهائياً من هذا الجهاز ولن تتمكن من استعادتها أبداً.<br/>هل أنت متأكد من رغبتك في المتابعة والبدء بحساب فارغ؟',
        migrationDiscardConfirmBtn: 'حذف نهائي والبدء بحساب فارغ',
        migrationDiscardCancelBtn: 'تراجع والعودة',
        migrationSuccessToast: 'تم نقل جميع الملاحظات ومزامنتها بنجاح!',
        migrationDiscardToast: 'تم بدء حساب جديد فارغ.',
        noteSingular: 'ملاحظة',
        notePlural: 'ملاحظات',
        signInSuccess: 'تم تسجيل الدخول بنجاح! جاري تحضير ملاحظاتك...',
        signInFailed: 'فشل تسجيل الدخول. يرجى التحقق من صحة البيانات وكلمة المرور.',
        signUpConfirmationSent: 'تم إنشاء الحساب بنجاح! أرسلنا رابط تأكيد إلى بريدك الإلكتروني. يرجى تأكيد حسابك ثم الضغط على تسجيل الدخول أدناه.',
        emailConfirmedSuccess: 'تم تأكيد بريدك الإلكتروني بنجاح! اضغط على تسجيل الدخول أدناه للمتابعة.',
        emailNotConfirmed: 'البريد الإلكتروني لم يتم تأكيده بعد. يرجى مراجعة صندوق الوارد وتأكيد حسابك أولاً ثم الضغط على تسجيل الدخول.',
        alreadyRegistered: 'هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول بدلاً من ذلك.',
        signUpSuccess: 'تم إنشاء الحساب بنجاح! جاري تحضير ملاحظاتك...',
        signUpFailed: 'فشل إنشاء الحساب.',
        resetSuccess: 'تم إرسال كود استعادة كلمة المرور إلى بريدك الإلكتروني!',
        resetFailed: 'فشل إرسال كود الاستعادة.',
        waitingRecoveryTitle: 'تم إرسال كود الاستعادة',
        waitingRecoveryNotice: 'أدخل كود التحقق المكون من 6 أرقام المرسل إلى بريدك الإلكتروني لتعيين كلمة المرور الجديدة.',
        waitingRecoveryBadge: 'بانتظار إدخال الكود...',
        recoveryCodeLabel: 'كود الاستعادة',
        recoveryCodePlaceholder: 'أدخل الكود المكون من 6 أرقام',
        btnVerifyRecovery: 'تحقق',
        newPwdHeader: 'تم تأكيد هويتك • تعيين كلمة المرور',
        newPwdLabel: 'كلمة المرور الجديدة',
        confirmPwdLabel: 'تأكيد كلمة المرور الجديدة',
        btnSaveNewPwd: 'حفظ كلمة المرور وتسجيل الدخول',
        pwdMismatch: 'كلمات المرور غير متطابقة.',
        pwdMinLength: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
        pwdUpdatedSuccess: 'تم تغيير كلمة المرور بنجاح!',
        signOutSuccess: 'تم تسجيل الخروج بنجاح.',
        unexpectedError: 'حدث خطأ غير متوقع.'
      },
      en: {
        toggleLabel: 'العربية',
        cancelBtn: 'Back',
        signInTab: 'Sign In',
        signUpTab: 'Create Account',
        signInTitle: 'Sign In',
        signInSubtitle: 'Your notes are encrypted & stored in your private cloud',
        signUpTitle: 'Create Account',
        signUpSubtitle: 'Your notes are encrypted & stored in your private cloud',
        forgotTitle: 'Reset Password',
        forgotSubtitle: 'Enter your email to receive a recovery code.',
        firstNameLabel: 'First Name',
        firstNamePlaceholder: 'John',
        lastNameLabel: 'Last Name',
        lastNamePlaceholder: 'Doe',
        usernameLabel: 'Username',
        usernamePlaceholder: 'username',
        emailLabel: 'Email Address',
        emailPlaceholder: 'name@example.com',
        dividerOr: 'or',
        btnGoogle: 'Continue with Google',
        passwordLabel: 'Password',
        forgotPasswordLink: 'Forgot password?',
        chooserTitle: 'Choose an Account',
        chooserSubtitle: 'Choose an account to continue to IdeaDrop',
        useAnotherAccount: 'Add Account',
        addAccount: 'Add Account',
        backToChooser: 'Choose saved account',
        removeAccountTooltip: 'Remove account from this device',
        activeAccountBadge: 'Active',
        signInAccountBadge: 'Sign In',
        btnSignIn: 'Sign In',
        btnSignUp: 'Create Account',
        btnForgot: 'Send Recovery Code',
        backToSignIn: 'Back to Sign In',
        reassuranceTitle: "Don't worry, your data is safe!",
        reassuranceDesc: 'IdeaDrop now uses cloud sync to keep your notes backed up and accessible everywhere. Please create an account to automatically transfer and protect your notes.',
        reassuranceBtnNext: 'Next',
        reassuranceAlreadyAccount: 'Already have an account? Sign In',
        migrationTitle: 'Signed In Successfully!',
        migrationTitleSignIn: 'Signed In Successfully!',
        migrationTitleSignUp: 'Account Created Successfully!',
        migrationPromptDesc: 'We found your existing notes on this device. Would you like to transfer and sync them to your new cloud account?',
        migrationYes: '✨ Transfer My Notes',
        migrationNo: "Don't Transfer Notes",
        migrationDiscardTitle: 'Permanently Delete Local Notes?',
        migrationDiscardDesc: 'Warning: If you choose not to transfer your notes now, they will be permanently deleted from this device and cannot be recovered.<br/>Are you sure you want to proceed and start with an empty account?',
        migrationDiscardConfirmBtn: 'Delete Permanently & Start Fresh',
        migrationDiscardCancelBtn: 'Cancel & Go Back',
        migrationSuccessToast: 'All notes transferred and synced successfully!',
        migrationDiscardToast: 'Started with a fresh clean account.',
        noteSingular: 'note',
        notePlural: 'notes',
        signInSuccess: 'Signed in successfully! Loading your notes...',
        signInFailed: 'Sign in failed. Please check your credentials and password.',
        signUpConfirmationSent: 'Account created! We sent a confirmation link to your email. Please verify your email, then click Sign In below.',
        emailConfirmedSuccess: 'Email confirmed successfully! Click Sign In below to continue.',
        emailNotConfirmed: 'Email is not confirmed yet. Please verify your email from your inbox, then click Sign In.',
        alreadyRegistered: 'This email is already registered. Please sign in instead.',
        signUpSuccess: 'Account created successfully! Loading your notes...',
        signUpFailed: 'Account creation failed.',
        resetSuccess: 'Recovery code sent to your email!',
        resetFailed: 'Failed to send recovery code.',
        waitingRecoveryTitle: 'Recovery Code Sent',
        waitingRecoveryNotice: 'Enter the 6-digit recovery code sent to your email to set a new password.',
        waitingRecoveryBadge: 'Waiting for recovery code...',
        recoveryCodeLabel: 'Recovery Code',
        recoveryCodePlaceholder: 'Enter 6-digit code',
        btnVerifyRecovery: 'Verify',
        newPwdHeader: 'Identity Verified • Set New Password',
        newPwdLabel: 'New Password',
        confirmPwdLabel: 'Confirm Password',
        btnSaveNewPwd: 'Save Password & Sign In',
        pwdMismatch: 'Passwords do not match.',
        pwdMinLength: 'New password must be at least 6 characters.',
        pwdUpdatedSuccess: 'Password updated successfully!',
        signOutSuccess: 'Signed out successfully.',
        unexpectedError: 'An unexpected error occurred.'
      }
    };

    function toggleAuthLanguage() {
      SoundEngine.playClick();
      authLang = authLang === 'ar' ? 'en' : 'ar';
      try { 
        localStorage.setItem('ideadrop_auth_lang_v2', authLang);
        localStorage.setItem('ideadrop_auth_lang', authLang); 
      } catch (_) {}
      applyAuthLanguage();
    }

    function applyAuthLanguage() {
      const t = AUTH_I18N[authLang] || AUTH_I18N.en;
      const isAr = authLang === 'ar';

      const toggleLabel = document.getElementById('authLangToggleLabel');
      if (toggleLabel) toggleLabel.innerText = t.toggleLabel;

      const cancelBtn = document.getElementById('authCancelBtnText');
      if (cancelBtn) cancelBtn.innerText = t.cancelBtn;

      const tabSignIn = document.getElementById('authTabSignIn');
      const tabSignUp = document.getElementById('authTabSignUp');
      if (tabSignIn) tabSignIn.innerText = t.signInTab;
      if (tabSignUp) tabSignUp.innerText = t.signUpTab;

      // Update tabs row direction so language button and tabs flip naturally
      const authTabsRow = document.getElementById('authTabsRow');
      if (authTabsRow) {
        authTabsRow.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      }

      // Update authForm direction so all labels and layout naturally align
      const authForm = document.getElementById('authForm');
      if (authForm) {
        authForm.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      }

      // Direction of Name Fields container:
      // In Arabic: dir="rtl" places column 1 (First Name) on the RIGHT, and column 2 (Last Name) on the LEFT.
      // In English: dir="ltr" places column 1 (First Name) on the LEFT, and column 2 (Last Name) on the RIGHT.
      const fieldDisplayName = document.getElementById('authFieldDisplayName');
      if (fieldDisplayName) {
        fieldDisplayName.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      }

      // First Name
      const lblFirstName = document.getElementById('authLabelFirstName');
      const inputFirstName = document.getElementById('authInputFirstName');
      const iconFirstName = document.getElementById('authIconFirstName');
      if (lblFirstName) lblFirstName.innerText = t.firstNameLabel;
      if (inputFirstName) {
        inputFirstName.placeholder = t.firstNamePlaceholder;
        inputFirstName.className = isAr ? "w-full pr-9 pl-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-right focus:outline-none focus:bg-white transition" : "w-full pl-9 pr-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-left focus:outline-none focus:bg-white transition";
        inputFirstName.style.textAlign = isAr ? 'right' : 'left';
      }
      if (iconFirstName) {
        iconFirstName.className = isAr ? "absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#6B696F]" : "absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#6B696F]";
      }

      // Last Name
      const lblLastName = document.getElementById('authLabelLastName');
      const inputLastName = document.getElementById('authInputLastName');
      const iconLastName = document.getElementById('authIconLastName');
      if (lblLastName) lblLastName.innerText = t.lastNameLabel;
      if (inputLastName) {
        inputLastName.placeholder = t.lastNamePlaceholder;
        inputLastName.className = isAr ? "w-full pr-9 pl-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-right focus:outline-none focus:bg-white transition" : "w-full pl-9 pr-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-left focus:outline-none focus:bg-white transition";
        inputLastName.style.textAlign = isAr ? 'right' : 'left';
      }
      if (iconLastName) {
        iconLastName.className = isAr ? "absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#6B696F]" : "absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#6B696F]";
      }

      // Username
      const lblUsername = document.getElementById('authLabelUsername');
      const inputUsername = document.getElementById('authInputUsername');
      const iconUsername = document.getElementById('authIconUsername');
      if (lblUsername) lblUsername.innerText = t.usernameLabel;
      if (inputUsername) {
        inputUsername.placeholder = t.usernamePlaceholder;
        inputUsername.className = isAr ? "w-full pr-9 pl-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-right focus:outline-none focus:bg-white transition" : "w-full pl-9 pr-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-left focus:outline-none focus:bg-white transition";
        inputUsername.style.textAlign = isAr ? 'right' : 'left';
      }
      if (iconUsername) {
        iconUsername.className = isAr ? "absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#6B696F]" : "absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#6B696F]";
      }

      // Email
      const lblEmail = document.getElementById('authLabelEmail');
      const inputEmail = document.getElementById('authInputEmail');
      const iconEmail = document.getElementById('authIconEmail');
      if (lblEmail) lblEmail.innerText = t.emailLabel;
      if (inputEmail) {
        inputEmail.placeholder = t.emailPlaceholder;
        inputEmail.className = isAr ? "w-full pr-9 pl-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-right focus:outline-none focus:bg-white transition" : "w-full pl-9 pr-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-left focus:outline-none focus:bg-white transition";
        inputEmail.style.textAlign = isAr ? 'right' : 'left';
      }
      if (iconEmail) {
        iconEmail.className = isAr ? "absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#6B696F]" : "absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#6B696F]";
      }

      // Password
      const lblPassword = document.getElementById('authLabelPassword');
      if (lblPassword) lblPassword.innerText = t.passwordLabel;

      const iconPassword = document.getElementById('authIconPassword');
      const inputPassword = document.getElementById('authInputPassword');
      const eyeBtn = document.getElementById('eyeIcon')?.parentElement;
      if (iconPassword) {
        iconPassword.className = isAr ? "absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#6B696F]" : "absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#6B696F]";
      }
      if (eyeBtn) {
        eyeBtn.className = isAr ? "absolute inset-y-0 left-0 pl-3 flex items-center text-[#6B696F] hover:text-[#000A3A] cursor-pointer" : "absolute inset-y-0 right-0 pr-3 flex items-center text-[#6B696F] hover:text-[#000A3A] cursor-pointer";
      }
      if (inputPassword) {
        inputPassword.className = isAr ? "w-full pr-9 pl-10 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-right focus:outline-none focus:bg-white transition" : "w-full pl-9 pr-10 py-2.5 bg-white hover:bg-[#FAF7F5] neo-border-card rounded-xl text-xs sm:text-[13px] font-semibold text-[#000A3A] text-left focus:outline-none focus:bg-white transition";
        inputPassword.style.textAlign = isAr ? 'right' : 'left';
      }

      const btnForgot = document.getElementById('btnForgotPwd');
      if (btnForgot) btnForgot.innerText = t.forgotPasswordLink;

      const dividerOrText = document.getElementById('authDividerOrText');
      if (dividerOrText) dividerOrText.innerText = t.dividerOr;

      // Google Button: Natural visual and reading flow in Arabic (RTL) vs English (LTR)
      const btnGoogle = document.getElementById('btnAuthGoogle');
      const btnGoogleText = document.getElementById('btnAuthGoogleText');
      if (btnGoogle) btnGoogle.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      if (btnGoogleText) {
        if (isAr) {
          btnGoogleText.innerHTML = '<span class="inline-flex items-center gap-1.5" dir="rtl"><span>المتابعة باستخدام</span> <span>Google</span></span>';
        } else {
          btnGoogleText.innerText = t.btnGoogle;
        }
      }

      // Back Button: Arrow points right in RTL, left in LTR
      const btnAuthCancel = document.getElementById('btnAuthCancel');
      if (btnAuthCancel) {
        btnAuthCancel.setAttribute('dir', isAr ? 'rtl' : 'ltr');
        const arrowSvg = btnAuthCancel.querySelector('svg');
        if (arrowSvg) {
          arrowSvg.innerHTML = isAr ? '<polyline points="9 18 15 12 9 6"></polyline>' : '<polyline points="15 18 9 12 15 6"></polyline>';
        }
      }

      const backToSignIn = document.getElementById('authBackToSignInBtn');
      if (backToSignIn) backToSignIn.innerText = t.backToSignIn;

      const waitTitle = document.getElementById('authWaitingRecoveryTitle');
      const waitNotice = document.getElementById('authWaitingRecoveryNotice');
      const waitBadge = document.getElementById('authWaitingRecoveryBadge');
      const newPwdHdr = document.getElementById('authNewPwdHeader');
      const lblNewPwd = document.getElementById('authLabelNewPwd');
      const lblConfirmNewPwd = document.getElementById('authLabelConfirmNewPwd');
      const btnSaveNewPwdTxt = document.getElementById('btnSaveAuthNewPwdText');

      if (waitTitle) waitTitle.innerText = t.waitingRecoveryTitle || 'Confirmation Link Sent';
      if (waitNotice) waitNotice.innerText = t.waitingRecoveryNotice || 'Click the link in your email to set a new password.';
      if (waitBadge) waitBadge.innerText = t.waitingRecoveryBadge || 'Waiting for confirmation...';
      if (newPwdHdr) newPwdHdr.innerText = t.newPwdHeader || 'Identity Verified • Set New Password';
      if (lblNewPwd) lblNewPwd.innerText = t.newPwdLabel || 'New Password';
      if (lblConfirmNewPwd) lblConfirmNewPwd.innerText = t.confirmPwdLabel || 'Confirm Password';
      if (btnSaveNewPwdTxt) btnSaveNewPwdTxt.innerText = t.btnSaveNewPwd || 'Save Password & Sign In';

      const btnUseAnother = document.getElementById('btnAuthUseAnotherText');
      const btnBackToChooser = document.getElementById('btnBackToAccountChooser');
      const chooserOrText = document.getElementById('authChooserOrText');
      if (btnUseAnother) btnUseAnother.innerText = t.addAccount || t.useAnotherAccount || 'Add Account';
      if (btnBackToChooser) btnBackToChooser.innerText = t.backToChooser || 'Choose saved account';
      if (chooserOrText) chooserOrText.innerText = t.dividerOr || 'or';

      // Direction attributes for views so text and punctuation flow naturally
      const reassurView = document.getElementById('authReassuranceView');
      if (reassurView) reassurView.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      const migPromptView = document.getElementById('migrationPromptView');
      if (migPromptView) migPromptView.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      const migDiscardView = document.getElementById('migrationDiscardConfirmView');
      if (migDiscardView) migDiscardView.setAttribute('dir', isAr ? 'rtl' : 'ltr');

      // Reassurance screen elements
      const reassurTitle = document.getElementById('reassuranceTitle');
      const reassurDesc = document.getElementById('reassuranceDesc');
      const reassurBtnNext = document.getElementById('reassuranceBtnNextText');
      const reassurLangLabel = document.getElementById('reassuranceLangToggleLabel');
      const reassurSignIn = document.getElementById('btnReassuranceSignIn');
      const reassurArrow = document.getElementById('reassuranceNextArrow');

      if (reassurTitle) reassurTitle.innerText = t.reassuranceTitle;
      if (reassurDesc) reassurDesc.innerText = t.reassuranceDesc;
      if (reassurBtnNext) reassurBtnNext.innerText = t.reassuranceBtnNext;
      if (reassurLangLabel) reassurLangLabel.innerText = t.toggleLabel;
      if (reassurSignIn) reassurSignIn.innerText = t.reassuranceAlreadyAccount;
      if (reassurArrow) {
        reassurArrow.style.transform = isAr ? 'scaleX(-1)' : 'none';
      }

      // Migration modal elements
      const migTitle = document.getElementById('migrationModalTitle');
      const migDesc = document.getElementById('migrationPromptDesc');
      const migYesText = document.getElementById('btnMigrateYesText');
      const migNoText = document.getElementById('btnMigrateNoText');
      const migDiscardTitle = document.getElementById('migrationDiscardTitle');
      const migDiscardDesc = document.getElementById('migrationDiscardDesc');
      const migConfirmText = document.getElementById('btnConfirmDiscardText');
      const migCancelText = document.getElementById('btnCancelDiscardText');

      if (migTitle) {
        migTitle.innerText = lastMigrationAction === 'signup'
          ? (t.migrationTitleSignUp || t.migrationTitle)
          : (t.migrationTitleSignIn || t.migrationTitle);
      }
      if (migDesc) migDesc.innerText = t.migrationPromptDesc;
      if (migYesText) migYesText.innerText = t.migrationYes;
      if (migNoText) migNoText.innerText = t.migrationNo;
      if (migDiscardTitle) migDiscardTitle.innerText = t.migrationDiscardTitle;
      if (migDiscardDesc) migDiscardDesc.innerHTML = t.migrationDiscardDesc;
      if (migConfirmText) migConfirmText.innerText = t.migrationDiscardConfirmBtn;
      if (migCancelText) migCancelText.innerText = t.migrationDiscardCancelBtn;

      // Update alert banners direction and text reactively
      const errBox = document.getElementById('authAlertError');
      const okBox = document.getElementById('authAlertSuccess');
      if (errBox) errBox.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      if (okBox) okBox.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      if (lastSuccessKey && t[lastSuccessKey]) {
        const okText = document.getElementById('authAlertSuccessText');
        if (okText) okText.innerText = t[lastSuccessKey];
      }

      // Update titles and submit button according to active mode, preserving entered inputs
      switchAuthMode(authModalMode, false, true);
      updateAuthCancelBtnVisibility();
    }

    function updateAuthCancelBtnVisibility() {
      const btnAuthCancel = document.getElementById('btnAuthCancel');
      if (!btnAuthCancel) return;
      // ONLY allow cancelling/closing AuthModal if currentUser is ALREADY logged in
      if (currentUser && authModalMode !== 'forgot' && authModalMode !== 'chooser' && authModalMode !== 'reassurance') {
        btnAuthCancel.classList.remove('hidden');
      } else {
        btnAuthCancel.classList.add('hidden');
      }
    }

    async function openAuthModal(initialMode = 'signin') {
      cancelAuthRecoveryFlow(false);
      let targetMode = initialMode;

      if (initialMode === 'signin' && !currentUser) {
        // Check if there are legacy notes on disk that need reassurance
        if (window.electronAPI?.checkLegacyLocalNotes) {
          try {
            const legacyRes = await window.electronAPI.checkLegacyLocalNotes();
            if (legacyRes && legacyRes.hasLegacy && legacyRes.count > 0) {
              targetMode = 'reassurance';
            }
          } catch (_) {}
        }

        if (targetMode !== 'reassurance') {
          const accounts = await getSavedAccountsList();
          if (accounts.length > 0) {
            targetMode = 'chooser';
          }
        }
      }

      authModalMode = targetMode;
      const modal = document.getElementById('authModal');
      if (modal) {
        modal.classList.remove('hidden');
        applyAuthLanguage();
      }
      // Always ensure password field is clean and masked
      const pwdInput = document.getElementById('authInputPassword');
      if (pwdInput) {
        pwdInput.value = '';
        pwdInput.type = 'password';
      }
      updateAuthCancelBtnVisibility();
    }


    async function getSavedAccountsList() {
      let activeSessionsList = [];
      try {
        if (window.electronAPI?.authListActiveSessions) {
          activeSessionsList = await window.electronAPI.authListActiveSessions() || [];
        }
      } catch (_) {}

      let savedAccounts = typeof getSavedAccounts === 'function' ? getSavedAccounts() : [];

      const accountMap = new Map();
      activeSessionsList.forEach(item => {
        const uid = item.id || item.userId;
        if (!uid) return;
        accountMap.set(uid, {
          id: uid,
          email: item.email,
          displayName: item.displayName || item.email.split('@')[0],
          avatarUrl: item.avatarUrl || 'initial',
          isActive: true
        });
      });

      savedAccounts.forEach(acc => {
        if (!accountMap.has(acc.id)) {
          accountMap.set(acc.id, {
            id: acc.id,
            email: acc.email,
            displayName: acc.displayName || acc.email.split('@')[0],
            avatarUrl: acc.avatarUrl || 'initial',
            isActive: false
          });
        }
      });

      return Array.from(accountMap.values());
    }

    async function renderAuthAccountChooser() {
      const listEl = document.getElementById('authSavedAccountsList');
      if (!listEl) return;

      const accounts = await getSavedAccountsList();
      if (accounts.length === 0) {
        switchAuthMode('signin');
        return;
      }

      const t = AUTH_I18N[authLang] || AUTH_I18N.en;

      listEl.innerHTML = accounts.map(acc => {
        const userAvatar = getEffectiveUserAvatar(acc) || (acc.avatarUrl && acc.avatarUrl !== 'initial' && acc.avatarUrl !== 'cloud' ? acc.avatarUrl : null);
        const initialChar = (acc.displayName || acc.email || 'U').charAt(0).toUpperCase();

        return `
          <div class="relative flex items-center justify-between p-3 bg-white hover:bg-[#FAF7F5] border border-[#000A3A] rounded-xl cursor-pointer transition-all duration-150 shadow-none hover:shadow-[2px_2px_0px_#000A3A] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 active:shadow-none select-none" onclick="handleChooseSavedAccount('${acc.id}', ${acc.isActive}, '${acc.email.replace(/'/g, "\\'")}')">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <div class="w-9 h-9 rounded-xl border border-[#000A3A] bg-[#FE8A5F] flex items-center justify-center font-bold text-xs text-[#000A3A] shrink-0 overflow-hidden select-none">
                ${userAvatar ? `<img src="${userAvatar}" class="w-full h-full object-cover" onerror="this.onerror=null; this.parentElement.innerHTML='<span>${initialChar}</span>';" />` : `<span>${initialChar}</span>`}
              </div>
              <div class="min-w-0 flex-1 flex flex-col justify-center">
                <span class="text-xs font-bold text-[#000A3A] truncate leading-tight">${acc.displayName}</span>
                <span class="text-[11px] font-semibold text-[#6B696F] truncate leading-tight mt-0.5">${acc.email}</span>
              </div>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-lg border border-[#000A3A] select-none ${acc.isActive ? 'bg-[#EEEDFE] text-[#000A3A]' : 'bg-[#FAF7F5] text-[#6B696F]'}">
                ${acc.isActive ? t.activeAccountBadge : t.signInAccountBadge}
              </span>
              <button type="button" title="${t.removeAccountTooltip}" onclick="event.stopPropagation(); handleRemoveSavedAccount('${acc.id}')" class="neo-icon-btn neo-icon-btn-close !w-7 !h-7 !rounded-lg shrink-0 cursor-pointer p-0" aria-label="Remove account">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    async function handleChooseSavedAccount(targetId, isActive, email) {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      if (isActive && window.electronAPI?.authSwitchSession) {
        try {
          showToast('Signing in...', ICONS.clock);
          const res = await window.electronAPI.authSwitchSession(targetId);
          if (res && res.success && res.user) {
            currentUser = res.user;
            saveAccountToHistory(res.user);
            updateAuthUI(res.user);
            closeAuthModal();
            await checkAndPromptLegacyMigration('signin');
            showToast(`Signed in as ${res.user.user_metadata?.display_name || res.user.email}`, ICONS.check);
            return;
          }
        } catch (e) {
          console.warn('Switch session error, falling back to signin:', e);
        }
      }

      switchAuthMode('signin');
      const emailInput = document.getElementById('authInputEmail');
      const pwdInput = document.getElementById('authInputPassword');
      if (emailInput) emailInput.value = email || '';
      if (pwdInput) {
        pwdInput.value = '';
        setTimeout(() => pwdInput.focus(), 100);
      }
    }

    async function handleRemoveSavedAccount(targetId) {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      if (window.electronAPI?.authRemoveSession) {
        await window.electronAPI.authRemoveSession(targetId).catch(() => {});
      }
      try {
        let accounts = getSavedAccounts();
        accounts = accounts.filter(a => a.id !== targetId);
        localStorage.setItem('ideadrop_saved_accounts', JSON.stringify(accounts));
      } catch (_) {}
      await renderAuthAccountChooser();
    }

    function cancelAuthRecoveryFlow(switchMode = true) {
      const waitCard = document.getElementById('authWaitingRecoveryCard');
      const newPwdCard = document.getElementById('authNewPasswordCard');
      const form = document.getElementById('authForm');
      const codeInput = document.getElementById('authInputRecoveryCode');
      const codeErr = document.getElementById('authCodeInlineError');
      const btnVerify = document.getElementById('btnVerifyAuthRecoveryCode');
      const spinner = document.getElementById('authVerifyCodeSpinner');
      const text = document.getElementById('btnVerifyAuthRecoveryCodeText');

      if (waitCard) waitCard.classList.add('hidden');
      if (newPwdCard) newPwdCard.classList.add('hidden');
      if (form) form.classList.remove('hidden');
      if (codeInput) codeInput.value = '';
      if (codeErr) {
        codeErr.innerText = '';
        codeErr.classList.add('hidden');
      }
      if (btnVerify) btnVerify.disabled = false;
      if (spinner) spinner.classList.add('hidden');
      if (text) text.innerText = 'Verify';

      if (window.electronAPI?.authCancelPasswordRecovery) {
        window.electronAPI.authCancelPasswordRecovery().catch(() => {});
      }
      if (switchMode) {
        switchAuthMode('signin');
      }
    }

    function closeAuthModal() {
      // Strictly prevent closing the modal if there is no authenticated user!
      if (!currentUser) {
        return;
      }
      SoundEngine.playClick();
      const modal = document.getElementById('authModal');
      if (modal) modal.classList.add('hidden');
      clearAuthAlerts();
      cancelAuthRecoveryFlow(false);
    }

    async function switchAuthMode(mode, playSound = true, preserveValues = false) {
      if (playSound && typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      authModalMode = mode;
      if (!preserveValues) {
        clearAuthAlerts();
      }

      // Clear password and reset recovery cards on mode switch unless explicitly preserved
      const pwdInput = document.getElementById('authInputPassword');
      if (pwdInput && !preserveValues) {
        pwdInput.value = '';
        pwdInput.type = 'password';
      }
      const formEl = document.getElementById('authForm');
      const waitCard = document.getElementById('authWaitingRecoveryCard');
      const newPwdCard = document.getElementById('authNewPasswordCard');
      if (formEl) formEl.classList.remove('hidden');
      if (waitCard) waitCard.classList.add('hidden');
      if (newPwdCard) newPwdCard.classList.add('hidden');

      const t = AUTH_I18N[authLang] || AUTH_I18N.en;
      const title = document.getElementById('authModalTitle');
      const subtitle = document.getElementById('authModalSubtitle');
      const tabSignIn = document.getElementById('authTabSignIn');
      const tabSignUp = document.getElementById('authTabSignUp');
      const fieldDisplayName = document.getElementById('authFieldDisplayName');
      const fieldUsername = document.getElementById('authFieldUsername');
      const fieldIdentifier = document.getElementById('authFieldIdentifier');
      const fieldPassword = document.getElementById('authFieldPassword');
      const submitText = document.getElementById('btnAuthSubmitText');
      const tabsRow = document.getElementById('authTabsRow');
      const forgotBtn = document.getElementById('btnForgotPwd');
      const backToSignIn = document.getElementById('authBackToSignInRow');
      const oauthDivider = document.getElementById('authOAuthDivider');
      const btnGoogle = document.getElementById('btnAuthGoogle');
      const chooserView = document.getElementById('authAccountChooserView');
      const backToChooserRow = document.getElementById('authBackToChooserRow');
      const modeTabs = document.getElementById('authModeTabs');
      const reassurView = document.getElementById('authReassuranceView');
      const authHeader = document.getElementById('authHeader');
      const cardWrapper = document.getElementById('authCardWrapper');

      if (cardWrapper) {
        if (mode === 'reassurance') {
          cardWrapper.classList.remove('max-w-[420px]');
          cardWrapper.classList.add('max-w-[580px]');
        } else {
          cardWrapper.classList.remove('max-w-[580px]');
          cardWrapper.classList.add('max-w-[420px]');
        }
      }

      if (mode === 'reassurance') {
        if (reassurView) reassurView.classList.remove('hidden');
        if (authHeader) authHeader.classList.add('hidden');
        if (formEl) formEl.classList.add('hidden');
        if (chooserView) chooserView.classList.add('hidden');
        if (tabsRow) tabsRow.classList.add('hidden');
        if (modeTabs) modeTabs.classList.add('hidden');
        if (backToChooserRow) backToChooserRow.classList.add('hidden');
        if (backToSignIn) backToSignIn.classList.add('hidden');
        return;
      }

      if (reassurView) reassurView.classList.add('hidden');
      if (authHeader) authHeader.classList.remove('hidden');

      if (mode === 'chooser') {
        if (formEl) formEl.classList.add('hidden');
        if (chooserView) chooserView.classList.remove('hidden');
        if (tabsRow) {
          tabsRow.classList.remove('hidden');
          tabsRow.classList.add('justify-end');
        }
        if (modeTabs) modeTabs.classList.add('hidden');
        if (backToChooserRow) backToChooserRow.classList.add('hidden');
        if (backToSignIn) backToSignIn.classList.add('hidden');
        if (title) title.innerText = t.chooserTitle || 'Choose an Account';
        if (subtitle) subtitle.innerText = t.chooserSubtitle || 'Choose an account to continue to IdeaDrop';
        await renderAuthAccountChooser();
      } else {
        if (chooserView) chooserView.classList.add('hidden');
        if (modeTabs) modeTabs.classList.remove('hidden');
        if (tabsRow) tabsRow.classList.remove('justify-end');

        if (mode === 'signin') {
          if (formEl) formEl.classList.remove('hidden');
          if (tabsRow) tabsRow.classList.remove('hidden');
          if (title) title.innerText = t.signInTitle;
          if (subtitle) subtitle.innerText = t.signInSubtitle;
          if (tabSignIn) {
            tabSignIn.className = 'flex-1 py-1.5 text-xs sm:text-[13px] font-bold rounded-lg transition-all bg-[#000A3A] text-white';
          }
          if (tabSignUp) {
            tabSignUp.className = 'flex-1 py-1.5 text-xs sm:text-[13px] font-bold rounded-lg transition-all text-[#3D3B43] hover:text-[#000A3A] hover:bg-[#FAF7F5]';
          }
          if (fieldDisplayName) fieldDisplayName.classList.add('hidden');
          if (fieldUsername) fieldUsername.classList.add('hidden');
          if (fieldIdentifier) fieldIdentifier.classList.remove('hidden');
          if (fieldPassword) fieldPassword.classList.remove('hidden');
          if (submitText) submitText.innerText = t.btnSignIn;
          if (forgotBtn) forgotBtn.classList.remove('hidden');
          if (backToSignIn) backToSignIn.classList.add('hidden');
          if (oauthDivider) oauthDivider.classList.remove('hidden');
          if (btnGoogle) btnGoogle.classList.remove('hidden');

          const accounts = await getSavedAccountsList();
          if (backToChooserRow) {
            backToChooserRow.classList.toggle('hidden', accounts.length === 0);
          }
        } else if (mode === 'signup') {
          if (formEl) formEl.classList.remove('hidden');
          if (tabsRow) tabsRow.classList.remove('hidden');
          if (title) title.innerText = t.signUpTitle;
          if (subtitle) subtitle.innerText = t.signUpSubtitle;
          if (tabSignIn) {
            tabSignIn.className = 'flex-1 py-1.5 text-xs sm:text-[13px] font-bold rounded-lg transition-all text-[#3D3B43] hover:text-[#000A3A] hover:bg-[#FAF7F5]';
          }
          if (tabSignUp) {
            tabSignUp.className = 'flex-1 py-1.5 text-xs sm:text-[13px] font-bold rounded-lg transition-all bg-[#000A3A] text-white';
          }
          if (fieldDisplayName) fieldDisplayName.classList.remove('hidden');
          if (fieldUsername) fieldUsername.classList.remove('hidden');
          if (fieldIdentifier) fieldIdentifier.classList.remove('hidden');
          if (fieldPassword) fieldPassword.classList.remove('hidden');
          if (submitText) submitText.innerText = t.btnSignUp;
          if (forgotBtn) forgotBtn.classList.add('hidden');
          if (backToSignIn) backToSignIn.classList.add('hidden');
          if (oauthDivider) oauthDivider.classList.remove('hidden');
          if (btnGoogle) btnGoogle.classList.remove('hidden');

          const accounts = await getSavedAccountsList();
          if (backToChooserRow) {
            backToChooserRow.classList.toggle('hidden', accounts.length === 0);
          }
        } else if (mode === 'forgot') {
          if (formEl) formEl.classList.remove('hidden');
          if (tabsRow) tabsRow.classList.add('hidden');
          if (title) title.innerText = t.forgotTitle;
          if (subtitle) subtitle.innerText = t.forgotSubtitle;
          if (fieldDisplayName) fieldDisplayName.classList.add('hidden');
          if (fieldUsername) fieldUsername.classList.add('hidden');
          if (fieldIdentifier) fieldIdentifier.classList.remove('hidden');
          if (fieldPassword) fieldPassword.classList.add('hidden');
          if (submitText) submitText.innerText = t.btnForgot;
          if (backToSignIn) backToSignIn.classList.remove('hidden');
          if (backToChooserRow) backToChooserRow.classList.add('hidden');
          if (pwdInput) {
            pwdInput.removeAttribute('required');
            pwdInput.value = '';
          }
          if (oauthDivider) oauthDivider.classList.add('hidden');
          if (btnGoogle) btnGoogle.classList.add('hidden');
        }
      }
      updateAuthCancelBtnVisibility();
    }

    async function handleGoogleSignIn() {
      SoundEngine.playClick();
      const btnGoogle = document.getElementById('btnAuthGoogle');
      const spinner = document.getElementById('authGoogleLoadingSpinner');
      const t = AUTH_I18N[authLang] || AUTH_I18N.en;

      if (!isElectron || !window.electronAPI.authSignInWithOAuth) {
        showAuthError('OAuth is only supported in the desktop app.');
        return;
      }

      if (spinner) spinner.classList.remove('hidden');
      if (btnGoogle) btnGoogle.disabled = true;
      clearAuthAlerts();

      try {
        const res = await window.electronAPI.authSignInWithOAuth('google');
        if (res.success && res.user) {
          SoundEngine.playSuccess();
          updateAuthUI(res.user);
          showAuthSuccess(t.signInSuccess);
          await checkAndPromptLegacyMigration('signin');
        } else if (res.error) {
          showAuthError(res.error);
        }
      } catch (err) {
        showAuthError(err.message || t.unexpectedError);
      } finally {
        if (spinner) spinner.classList.add('hidden');
        if (btnGoogle) btnGoogle.disabled = false;
      }
    }

    function clearAuthInlineErrors() {
      const e1 = document.getElementById('authEmailInlineError');
      const e2 = document.getElementById('authPasswordInlineError');
      if (e1) { e1.innerText = ''; e1.classList.add('hidden'); }
      if (e2) { e2.innerText = ''; e2.classList.add('hidden'); }
    }

    let lastSuccessKey = null;

    function clearAuthAlerts() {
      const errBox = document.getElementById('authAlertError');
      const okBox = document.getElementById('authAlertSuccess');
      if (errBox) errBox.classList.add('hidden');
      if (okBox) okBox.classList.add('hidden');
      lastSuccessKey = null;
      clearAuthInlineErrors();
    }

    function showAuthError(msg, field = null) {
      if (!msg) return;
      if (typeof showToast === 'function') {
        showToast(msg, ICONS.error);
      }
      const okBox = document.getElementById('authAlertSuccess');
      if (okBox) okBox.classList.add('hidden');
      lastSuccessKey = null;

      const errBox = document.getElementById('authAlertError');
      const errText = document.getElementById('authAlertErrorText');
      if (errBox && errText) {
        errText.innerText = msg;
        errBox.classList.remove('hidden');
      }

      clearAuthInlineErrors();
      let inlineEl = null;
      if (field === 'identifier' || field === 'email') {
        inlineEl = document.getElementById('authEmailInlineError');
      } else if (field === 'password') {
        inlineEl = document.getElementById('authPasswordInlineError');
      }
      if (inlineEl) {
        inlineEl.innerText = msg;
        inlineEl.classList.remove('hidden');
      }
    }

    function showAuthSuccess(msg, key = null) {
      lastSuccessKey = key;
      const errBox = document.getElementById('authAlertError');
      if (errBox) errBox.classList.add('hidden');
      clearAuthInlineErrors();

      const okBox = document.getElementById('authAlertSuccess');
      const okText = document.getElementById('authAlertSuccessText');
      if (okBox && okText) {
        okText.innerText = msg;
        okBox.classList.remove('hidden');
      }
    }

    function togglePasswordVisibility() {
      const input = document.getElementById('authInputPassword');
      if (!input) return;
      if (input.type === 'password') {
        input.type = 'text';
      } else {
        input.type = 'password';
      }
    }

    function handleReassuranceNext() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      switchAuthMode('signup');
    }

    function showMigrationDiscardConfirm() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      const promptView = document.getElementById('migrationPromptView');
      const confirmView = document.getElementById('migrationDiscardConfirmView');
      if (promptView) promptView.classList.add('hidden');
      if (confirmView) confirmView.classList.remove('hidden');
    }

    function cancelMigrationDiscardConfirm() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      const promptView = document.getElementById('migrationPromptView');
      const confirmView = document.getElementById('migrationDiscardConfirmView');
      if (promptView) promptView.classList.remove('hidden');
      if (confirmView) confirmView.classList.add('hidden');
    }

    let lastMigrationAction = 'signin';

    // Prompt user to migrate legacy local notes to cloud if any exist
    async function checkAndPromptLegacyMigration(action = null) {
      if (!isElectron || !window.electronAPI.checkLegacyLocalNotes) {
        closeAuthModal();
        return;
      }
      if (action) {
        lastMigrationAction = action;
      } else {
        lastMigrationAction = authModalMode === 'signup' ? 'signup' : 'signin';
      }
      try {
        const res = await window.electronAPI.checkLegacyLocalNotes();
        if (res && res.hasLegacy && res.count > 0) {
          const t = AUTH_I18N[authLang] || AUTH_I18N.en;
          const migrationModal = document.getElementById('migrationModal');
          const promptView = document.getElementById('migrationPromptView');
          const confirmView = document.getElementById('migrationDiscardConfirmView');

          if (promptView) promptView.classList.remove('hidden');
          if (confirmView) confirmView.classList.add('hidden');

          if (promptView) promptView.setAttribute('dir', authLang === 'ar' ? 'rtl' : 'ltr');
          if (confirmView) confirmView.setAttribute('dir', authLang === 'ar' ? 'rtl' : 'ltr');

          const titleEl = document.getElementById('migrationModalTitle');
          const descEl = document.getElementById('migrationPromptDesc');
          const btnYesText = document.getElementById('btnMigrateYesText');
          const btnNoText = document.getElementById('btnMigrateNoText');
          const discardTitle = document.getElementById('migrationDiscardTitle');
          const discardDesc = document.getElementById('migrationDiscardDesc');
          const confirmDiscardText = document.getElementById('btnConfirmDiscardText');
          const cancelDiscardText = document.getElementById('btnCancelDiscardText');

          if (titleEl) {
            titleEl.innerText = lastMigrationAction === 'signup'
              ? (t.migrationTitleSignUp || t.migrationTitle)
              : (t.migrationTitleSignIn || t.migrationTitle);
          }
          if (descEl) descEl.innerText = t.migrationPromptDesc;
          if (btnYesText) btnYesText.innerText = t.migrationYes;
          if (btnNoText) btnNoText.innerText = t.migrationNo;
          if (discardTitle) discardTitle.innerText = t.migrationDiscardTitle;
          if (discardDesc) discardDesc.innerHTML = t.migrationDiscardDesc;
          if (confirmDiscardText) confirmDiscardText.innerText = t.migrationDiscardConfirmBtn;
          if (cancelDiscardText) cancelDiscardText.innerText = t.migrationDiscardCancelBtn;

          if (migrationModal) {
            migrationModal.classList.remove('hidden');
          }
          return;
        }
      } catch (err) {
        console.warn('Error checking legacy notes:', err);
      }

      // No legacy notes to migrate: sync cloud notes and load them before closing auth gateway
      if (window.electronAPI.syncNotes) {
        try {
          const syncRes = await window.electronAPI.syncNotes();
          if (syncRes && syncRes.success && Array.isArray(syncRes.notes)) {
            notes = syncRes.notes;
            normalizeNoteTimestamps();
            currentFilterTag = 'All';
            renderAllFilterChips();
            renderNotes();
            updateSidebarCounts();
          }
        } catch (err) {
          console.warn('Sync error on login:', err);
        }
      }
      closeAuthModal();
    }

    async function handleMigrateLocalNotes(shouldMigrate) {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      const spinnerYes = document.getElementById('migrationLoadingSpinner');
      const spinnerDiscard = document.getElementById('migrationDiscardSpinner');
      const btnYes = document.getElementById('btnMigrateYes');
      const btnNo = document.getElementById('btnMigrateNo');
      const btnConfirmDiscard = document.getElementById('btnConfirmDiscardLegacy');
      const btnCancelDiscard = document.getElementById('btnCancelDiscardLegacy');
      const migrationModal = document.getElementById('migrationModal');
      const t = AUTH_I18N[authLang] || AUTH_I18N.en;

      if (shouldMigrate) {
        if (spinnerYes) spinnerYes.classList.remove('hidden');
        if (btnYes) btnYes.disabled = true;
        if (btnNo) btnNo.disabled = true;
      } else {
        if (spinnerDiscard) spinnerDiscard.classList.remove('hidden');
        if (btnConfirmDiscard) btnConfirmDiscard.disabled = true;
        if (btnCancelDiscard) btnCancelDiscard.disabled = true;
      }

      try {
        if (shouldMigrate) {
          if (window.electronAPI.migrateLocalNotesToCloud) {
            const res = await window.electronAPI.migrateLocalNotesToCloud();
            if (res.success) {
              if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
                SoundEngine.playSuccess();
              }
              showToast(t.migrationSuccessToast || 'All notes transferred and synced successfully!', ICONS.check);
              await loadInitialNotes();
              renderAllFilterChips();
              renderNotes();
              updateSidebarCounts();
            } else {
              showToast(res.error || (authLang === 'ar' ? 'حدث خطأ أثناء نقل الملاحظات' : 'Error importing notes to cloud'), ICONS.trash);
            }
          }
        } else {
          if (window.electronAPI.discardLegacyLocalNotes) {
            await window.electronAPI.discardLegacyLocalNotes();
            showToast(t.migrationDiscardToast || 'Started with a fresh clean account.', ICONS.check);
            await loadInitialNotes();
            renderAllFilterChips();
            renderNotes();
            updateSidebarCounts();
          }
        }
      } catch (err) {
        console.error('Migration error:', err);
        showToast(authLang === 'ar' ? 'خطأ أثناء إعداد الحساب' : 'Error setting up account', ICONS.trash);
      } finally {
        if (spinnerYes) spinnerYes.classList.add('hidden');
        if (spinnerDiscard) spinnerDiscard.classList.add('hidden');
        if (btnYes) btnYes.disabled = false;
        if (btnNo) btnNo.disabled = false;
        if (btnConfirmDiscard) btnConfirmDiscard.disabled = false;
        if (btnCancelDiscard) btnCancelDiscard.disabled = false;
        if (migrationModal) migrationModal.classList.add('hidden');
        closeAuthModal();
      }
    }

    async function handleAuthSubmit(e) {
      e.preventDefault();
      clearAuthAlerts();
      if (!isElectron) return;

      const identifier = document.getElementById('authInputEmail')?.value?.trim();
      const password = document.getElementById('authInputPassword')?.value;
      const firstName = document.getElementById('authInputFirstName')?.value?.trim() || '';
      const lastName = document.getElementById('authInputLastName')?.value?.trim() || '';
      const username = document.getElementById('authInputUsername')?.value?.trim() || '';
      const displayName = [firstName, lastName].filter(Boolean).join(' ') || username || identifier.split('@')[0];
      const spinner = document.getElementById('authLoadingSpinner');
      const submitBtn = document.getElementById('btnAuthSubmit');
      const t = AUTH_I18N[authLang] || AUTH_I18N.en;

      if (!identifier) return;

      if (spinner) spinner.classList.remove('hidden');
      if (submitBtn) submitBtn.disabled = true;

      try {
        if (authModalMode === 'signin') {
          const res = await window.electronAPI.authSignIn(identifier, password);
          if (res.success) {
            SoundEngine.playSuccess();
            updateAuthUI(res.user);
            if (res.reactivatedFromDeletion) {
              showToast('Welcome back! Account deletion cancelled.', ICONS.check);
            } else {
              showAuthSuccess(t.signInSuccess, 'signInSuccess');
            }
            await checkAndPromptLegacyMigration('signin');
          } else {
            let errorMsg = res.error || t.signInFailed;
            let field = 'password';
            if (res.error && res.error.toLowerCase().includes('email not confirmed')) {
              errorMsg = t.emailNotConfirmed || res.error;
              field = null; // Email level status, don't duplicate below password field
            }
            showAuthError(errorMsg, field);
          }
        } else if (authModalMode === 'signup') {
          const res = await window.electronAPI.authSignUp(identifier, password, displayName, username);
          if (res.success) {
            SoundEngine.playSuccess();
            if (res.requiresEmailConfirmation) {
              await switchAuthMode('signin', false, true);

              // Pre-fill email and password so user can sign in immediately with one click after confirming
              const emailInput = document.getElementById('authInputEmail');
              const pwdInput = document.getElementById('authInputPassword');
              if (emailInput) emailInput.value = identifier;
              if (pwdInput) pwdInput.value = password;

              showAuthSuccess(t.signUpConfirmationSent, 'signUpConfirmationSent');
              if (typeof showToast === 'function') {
                showToast(t.signUpConfirmationSent, ICONS.check);
              }
            } else {
              updateAuthUI(res.user);
              showAuthSuccess(t.signUpSuccess, 'signUpSuccess');
              await checkAndPromptLegacyMigration('signup');
            }
          } else {
            let errorMsg = res.error || t.signUpFailed;
            if (res.error && res.error.toLowerCase().includes('already registered')) {
              errorMsg = t.alreadyRegistered || res.error;
            }
            showAuthError(errorMsg, 'identifier');
          }
        } else if (authModalMode === 'forgot') {
          const res = await window.electronAPI.authRequestPasswordReset(identifier);
          if (res && res.success) {
            if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
              SoundEngine.playClick();
            }
            const form = document.getElementById('authForm');
            const waitCard = document.getElementById('authWaitingRecoveryCard');
            const backRow = document.getElementById('authBackToSignInRow');
            if (form) form.classList.add('hidden');
            if (backRow) backRow.classList.add('hidden');
            if (waitCard) waitCard.classList.remove('hidden');
            const emailSpan = document.getElementById('authWaitingRecoveryEmail');
            if (emailSpan) emailSpan.innerText = identifier;
            const codeInput = document.getElementById('authInputRecoveryCode');
            if (codeInput) {
              codeInput.value = '';
              setTimeout(() => codeInput.focus(), 100);
            }
            showToast(t.resetSuccess || 'Recovery code sent! Check your email.', ICONS.check);
          } else {
            let errMsg = res?.error || t.resetFailed;
            showAuthError(errMsg, 'identifier');
          }
        }
      } catch (err) {
        showAuthError(err.message || t.unexpectedError);
      } finally {
        if (spinner) spinner.classList.add('hidden');
        if (submitBtn) submitBtn.disabled = false;
      }
    }

    async function handleSignOut() {
      SoundEngine.playClick();
      if (!isElectron || !window.electronAPI.authSignOut) return;
      const t = AUTH_I18N[authLang] || AUTH_I18N.en;
      try {
        await window.electronAPI.authSignOut();
        notes = [];
        currentFilterTag = 'All';
        try {
          if (currentUser?.id) {
            localStorage.removeItem(getCustomTagsStorageKey(currentUser.id));
          }
          localStorage.removeItem('ideadrop_custom_tags');
          localStorage.removeItem('ideadrop_custom_tags_guest');
        } catch (_) {}
        updateAuthUI(null);
        renderAllFilterChips();
        renderNotes();
        updateSidebarCounts();
        closeSettingsModal();
        SoundEngine.playSuccess();
        const accounts = await getSavedAccountsList();
        if (accounts.length > 0) {
          openAuthModal('chooser');
        } else {
          openAuthModal('signin');
        }
        showToast(t.signOutSuccess, ICONS.check);
      } catch (err) {
        console.warn('Sign out error:', err);
      }
    }

    async function handleVerifyAuthRecoveryCode() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      const codeInput = document.getElementById('authInputRecoveryCode');
      const errBox = document.getElementById('authCodeInlineError');
      const btn = document.getElementById('btnVerifyAuthRecoveryCode');
      const spinner = document.getElementById('authVerifyCodeSpinner');
      const text = document.getElementById('btnVerifyAuthRecoveryCodeText');

      if (errBox) {
        errBox.innerText = '';
        errBox.classList.add('hidden');
      }

      const code = (codeInput?.value || '').trim();
      const email = document.getElementById('authWaitingRecoveryEmail')?.innerText?.trim();

      if (!code) {
        if (errBox) {
          errBox.innerText = 'Please enter the code from your email.';
          errBox.classList.remove('hidden');
        }
        return;
      }

      if (!email) {
        if (errBox) {
          errBox.innerText = 'Email not found.';
          errBox.classList.remove('hidden');
        }
        return;
      }

      if (btn) btn.disabled = true;
      if (spinner) spinner.classList.remove('hidden');
      if (text) text.innerText = 'Verifying...';

      try {
        const res = await window.electronAPI.authVerifyOtp(email, code);
        if (res && res.success) {
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
            SoundEngine.playSuccess();
          }
          const waitCard = document.getElementById('authWaitingRecoveryCard');
          const newPwdCard = document.getElementById('authNewPasswordCard');
          const sub = document.getElementById('authModalSubtitle');
          const t = AUTH_I18N[authLang] || AUTH_I18N.en;

          if (waitCard) waitCard.classList.add('hidden');
          if (newPwdCard) newPwdCard.classList.remove('hidden');
          if (sub) sub.innerText = t.newPwdSubtitle || 'Your identity has been verified. Enter your new password below.';
          document.getElementById('authInputNewPwd')?.focus();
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

    async function handleSaveAuthNewPassword() {
      if (typeof SoundEngine !== 'undefined' && SoundEngine.playClick) {
        SoundEngine.playClick();
      }
      const errBox = document.getElementById('authNewPwdError');
      if (errBox) {
        errBox.innerText = '';
        errBox.classList.add('hidden');
      }

      const p1 = document.getElementById('authInputNewPwd')?.value || '';
      const p2 = document.getElementById('authInputConfirmNewPwd')?.value || '';
      const t = AUTH_I18N[authLang] || AUTH_I18N.en;

      if (!p1 || p1.length < 6) {
        if (errBox) {
          errBox.innerText = t.pwdMinLength || 'New password must be at least 6 characters.';
          errBox.classList.remove('hidden');
        }
        return;
      }
      if (p1 !== p2) {
        if (errBox) {
          errBox.innerText = t.pwdMismatch || 'Passwords do not match.';
          errBox.classList.remove('hidden');
        }
        return;
      }

      const btn = document.getElementById('btnSaveAuthNewPwd');
      const spinner = document.getElementById('authSaveNewPwdSpinner');
      const text = document.getElementById('btnSaveAuthNewPwdText');

      if (btn) btn.disabled = true;
      if (spinner) spinner.classList.remove('hidden');
      if (text) text.innerText = 'Saving...';

      try {
        const res = await window.electronAPI.authChangePassword(null, p1);
        if (res && res.success) {
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
            SoundEngine.playSuccess();
          }
          showToast(t.pwdUpdatedSuccess || 'Password updated successfully!', ICONS.check);
          
          if (window.electronAPI.authGetUser) {
            const userRes = await window.electronAPI.authGetUser();
            if (userRes && userRes.user) {
              currentUser = userRes.user;
              updateAuthUI(userRes.user);
            }
          }
          closeAuthModal();
          await checkAndPromptLegacyMigration('signin');
          window.electronAPI.syncNotes?.();
        } else {
          if (errBox) {
            errBox.innerText = res?.error || 'Failed to update password.';
            errBox.classList.remove('hidden');
          }
        }
      } catch (err) {
        if (errBox) {
          errBox.innerText = err.message || 'Error updating password';
          errBox.classList.remove('hidden');
        }
      } finally {
        if (btn) btn.disabled = false;
        if (spinner) spinner.classList.add('hidden');
        if (text) text.innerText = t.btnSaveNewPwd || 'Save Password & Sign In';
      }
    }

    // Attach listener for recovery authorization from loopback server
    if (window.electronAPI?.onPasswordRecoveryAuthorized) {
      window.electronAPI.onPasswordRecoveryAuthorized(({ email, user }) => {
        const waitCard = document.getElementById('authWaitingRecoveryCard');
        const newPwdCard = document.getElementById('authNewPasswordCard');
        const modal = document.getElementById('authModal');

        if (modal && !modal.classList.contains('hidden') && waitCard && !waitCard.classList.contains('hidden')) {
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
            SoundEngine.playSuccess();
          }
          waitCard.classList.add('hidden');
          if (newPwdCard) newPwdCard.classList.remove('hidden');
          const sub = document.getElementById('authModalSubtitle');
          const t = AUTH_I18N[authLang] || AUTH_I18N.en;
          if (sub) sub.innerText = t.newPwdSubtitle || 'Your identity has been verified. Enter your new password below.';
          document.getElementById('authInputNewPwd')?.focus();
          showToast('Identity verified! Create your new password.', ICONS.check);
        }
      });
    }

    // Attach listener for email confirmation notification from local confirmation server
    if (window.electronAPI?.onEmailConfirmedNotification) {
      window.electronAPI.onEmailConfirmedNotification(() => {
        const modal = document.getElementById('authModal');
        if (modal && !modal.classList.contains('hidden')) {
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playSuccess) {
            SoundEngine.playSuccess();
          }
          const t = AUTH_I18N[authLang] || AUTH_I18N.en;
          showAuthSuccess(t.emailConfirmedSuccess, 'emailConfirmedSuccess');
          if (typeof showToast === 'function') {
            showToast(t.emailConfirmedSuccess, ICONS.check);
          }
        }
      });
    }

    window.cancelAuthRecoveryFlow = cancelAuthRecoveryFlow;
    window.handleSaveAuthNewPassword = handleSaveAuthNewPassword;
    window.handleVerifyAuthRecoveryCode = handleVerifyAuthRecoveryCode;

window.handleChooseSavedAccount = handleChooseSavedAccount;
window.handleRemoveSavedAccount = handleRemoveSavedAccount;
window.handleReassuranceNext = handleReassuranceNext;
window.showMigrationDiscardConfirm = showMigrationDiscardConfirm;
window.cancelMigrationDiscardConfirm = cancelMigrationDiscardConfirm;
window.handleMigrateLocalNotes = handleMigrateLocalNotes;
