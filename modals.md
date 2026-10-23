# IdeaDrop - Modals & Overlays Checklist

سجل تتبع وتحديث جميع المودالز والنوافذ المنبثقة في التطبيق لتوحيد التصميم مع نظام الـ Neo-Brutalism الجديد.

---

## 1. المودالز المكتملة والمحدثة بالكامل (Completed) ✅

- [x] **Note Details Modal** (`src/renderer/components/modals/noteDetailModal.html`)
  - [x] استعراض وتعديل محتوى وعنوان الملاحظة (Inline Editable Title).
  - [x] شريط الإجراءات العلوي (Pin, Reminder, Archive, Delete).
  - [x] التاجز الخاصة بالملاحظة وزر الإضافة.
  - [x] لافتة التذكير النشط وزر مراجعته.
  - [x] التعامل مع التعديلات غير المحفوظة (Unsaved Changes Flow).
  - [x] توحيد العرض مع مودال التذكير (`max-w-[560px]`) مع حركة ترانزيشن أفقية سلسة (Swipe Transition).
  - [x] الحفاظ على مسودة التعديلات غير المحفوظة أثناء الانتقال لمودال التذكير والعودة منها دون فقدان أي حرف.

- [x] **Reminder Modal** (`src/renderer/components/modals/reminderModal.html`)
  - [x] تخطيط شبكي متوازن (Wide Balanced Selector: تقويم 254 : وقت 226).
  - [x] أزرار وتوكنز موحدة وألوان منسجمة.
  - [x] مدخلات الوقت (AM/PM) وأزرار الحفظ والإزالة.
  - [x] توحيد العرض والإطار (`max-w-[560px]` و `rounded-2xl`).
  - [x] ترانزيشن سلس ذهاباً وإياباً عند الفتح من داخل تفاصيل الملاحظة (Back, Save, Remove, Backdrop, Escape).

- [x] **Tags Management Modal** (`src/renderer/components/modals/tagsModal.html`)
  - [x] شاشة تعديل التاجز الحالية (`#tagViewEdit`).
  - [x] شاشة إنشاء تاغ جديد (`#tagViewNew`).
  - [x] شاشة تأكيد حذف التاغ (`#tagViewDelete`) بنفس تصميم المودال المعتمدة تماماً.
  - [x] الترانزيشن الداخلي السلس (In-frame Swipe & Fade) بين جميع الشاشات (تعديل / إنشاء / تأكيد حذف).
  - [x] توحيد أقل ارتفاع للنافذة (`min-height: 236px`) لمنع قفز الإطار نهائياً.
  - [x] توسيط حالة عدم وجود تاجز (Empty State) بدقة.
  - [x] ألوان الأزرار البيضاء مع تأثير الظل في الـ Hover.

- [x] **Confirmation Modals System** (`src/renderer/components/modals/confirmModal.html`)
  - [x] تأكيد حذف ملاحظة (Delete Note Confirm).
  - [x] تأكيد حذف تاغ (Delete Tag Confirm).
  - [x] نافذة التعديلات غير المحفوظة (Unsaved Changes Prompt: Discard / Save / Keep Editing).
  - [x] تأكيد استيراد النسخة الاحتياطية (Import Backup Prompt).
  - [x] تأكيد حذف الحساب والبيانات نهائياً (Delete Account & Data).

---

## 2. المودالز والنوافذ المتبقية للتعديل (Pending / In Progress) ⏳

### أ) مودالات التحديثات (`src/renderer/components/modals/updateModal.html`)
- [ ] **Update Available Modal** (`#updateAvailableModal`):
  - نافذة فحص التحديثات وتنزيلها مع شريط التقدم وزر التثبيت وإعادة التشغيل.
- [ ] **What's New Modal** (`#whatsNewModal`):
  - نافذة منبثقة مستقلة تعرض ملاحظات الإصدار الجديد (Release Notes & Highlights) بعد التثبيت (تحتاج تحديث الألوان القديمة والأزرار).

### ب) مودالات المصادقة وتسجيل الدخول (`src/renderer/components/modals/authModal.html`)
- [ ] **Sign In Screen**: تسجيل الدخول بالبريد أو Google.
- [ ] **Sign Up Screen**: إنشاء حساب جديد وحقول الاسم واليوزرنيم.
- [ ] **Forgot Password Screen**: استعادة كلمة المرور وإرسال الرابط.
- [ ] **Reset Link Sent / Verify Email**: شاشة تأكيد إرسال رابط التعيين.

### ج) مودال ترحيل البيانات السحابية (`src/renderer/components/modals/migrationModal.html`)
- [ ] **Cloud Migration Prompt**: نقل وحفظ الملاحظات المحلية إلى حساب السحابة عند تسجيل الدخول لأول مرة.

### د) مودال الإعدادات والبروفايل (`src/renderer/components/modals/settingsModal.html`)
- [x] **General Tab**: التشغيل مع بدء ويندوز (Tactile Switches)، النمط الافتراضي للعرض، مقاسات الخطوط المدمجة (Compact Chips)، التذكيرات، وألغيت البادجات غير المفيدة ومسميات Wisp المحدثة.
- [x] **Profile & Account Tab**:
  - [x] تعديل الاسم واليوزرنيم والأفاتار بأزرار Flat وHover Shadow بدون كابس.
  - [x] خطوات تغيير البريد الإلكتروني الثلاثية بعد إزالة البادجات غير الضرورية.
  - [x] تدفق تغيير كلمة المرور بتأكيد OTP عبر البريد الإلكتروني ثم إدخال كلمة المرور وتأكيدها.
  - [x] حذف كارت الخصوصية بالكامل وتنظيف كوده الميت.
  - [x] توحيد كروت وأزرار النسخ الاحتياطي والمزامنة السحابية.
  - [x] منطقة الخطر (Danger Zone) بحدود حمراء موحدة وأزرار منسجمة.
- [ ] **Appearance Tab**: الخطوط، وتكبير الواجهة، ونمط العرض.
- [ ] **Hotkeys Tab**: مسجل الاختصارات العالمية (Global Shortcut Recorder).
- [ ] **Storage & Backup Tab**: إدارة المساحة وتصدير واستيراد النسخ الاحتياطية.
- [ ] **About Tab**: معلومات الإصدار وروابط الدعم.

### هـ) القوائم والنوافذ المنبثقة التفاعلية (Popovers & Overlays)
- [ ] **Account Popover** (`src/renderer/js/auth/accountPopover.js`): كارت الحساب المنبثق من أسفل السايدبار.
- [x] **Tag Picker Dropdown** (`src/renderer/components/modals/noteDetailModal.html#tagPickerDropdown`): قائمة اختيار التاجز المنسدلة من زر `+` في الملاحظة (أزرار دائرية بيضاء، بدون شادو، عرض مدمج).
- [ ] **Tags More Popover** (`src/renderer/js/modals/noteDetailModal.js`): القائمة المنبثقة لكروت الملاحظات عند النقر على `+X more tags`.
- [x] **Quick Tag Autocomplete** (`src/index.html#quickTagAutocompletePopup`): أسطوانة الاقتراح التفاعلية (Drum Reel) عند كتابة `#` في شريط الإدخال، مستوية على خط الكتابة بدون بروز خارجي.
- [x] **Spotlight Quick Capture Window** (`src/spotlight.html`): نافذة الإدخال السريع المستقلة في الويندوز (`Ctrl+Shift+Space`)، محملة بجميع وسوم التطبيق وتدعم المحاذاة الدقيقة على السطر.
