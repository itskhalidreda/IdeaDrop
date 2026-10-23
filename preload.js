const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Notes Data Management
  getNotes: () => ipcRenderer.invoke('notes:get'),
  saveAllNotes: (notes) => ipcRenderer.invoke('notes:saveAll', notes),
  addNote: (note) => ipcRenderer.invoke('notes:add', note),
  deleteNote: (id) => ipcRenderer.invoke('notes:delete', id),
  onNotesUpdated: (callback) => ipcRenderer.on('notes:updated', (_event, value) => callback(value)),

  // Window Controls & Snapping
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  onMaximizedChanged: (callback) => ipcRenderer.on('window:maximized-changed', (_event, value) => callback(value)),
  toggleFullScreen: () => ipcRenderer.send('window:toggleFullScreen'),
  isFullScreen: () => ipcRenderer.invoke('window:isFullScreen'),
  onFullScreenChanged: (callback) => ipcRenderer.on('window:fullscreen-changed', (_event, value) => callback(value)),

  // Global Spotlight
  toggleSpotlight: () => ipcRenderer.send('spotlight:toggle'),
  hideSpotlight: () => ipcRenderer.send('spotlight:hide'),
  onSpotlightFocused: (callback) => ipcRenderer.on('spotlight:focused', () => callback()),
  onSpotlightFadeOut: (callback) => ipcRenderer.on('spotlight:fade-out', () => callback()),

  // Settings & Shortcut Management
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  setShortcut: (shortcut) => ipcRenderer.invoke('settings:setShortcut', shortcut),
  importNotes: (notes) => ipcRenderer.invoke('notes:import', notes),

  // Startup & Desktop Reminders
  setStartupSetting: (enabled) => ipcRenderer.invoke('settings:setStartup', enabled),
  onOpenNoteDetail: (callback) => ipcRenderer.on('note:openDetail', (_event, noteId) => callback(noteId)),
  onReminderTriggered: (callback) => ipcRenderer.on('reminder:triggered', (_event, data) => callback(data)),

  // Auto-Updater
  getAppVersion: () => ipcRenderer.invoke('app:getVersion'),
  checkForUpdates: (options) => ipcRenderer.invoke('updater:check', options),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  restartAndInstallUpdate: () => ipcRenderer.invoke('updater:restartAndInstall'),
  onUpdateStatus: (callback) => ipcRenderer.on('updater:status', (_event, data) => callback(data)),
  getReleaseNotes: (tag) => ipcRenderer.invoke('updater:getReleaseNotes', tag),

  // External URLs, DevTools & Links
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  toggleDevTools: () => ipcRenderer.send('app:toggleDevTools'),

  // Auth & Cloud Sync (Supabase)
  authSignUp: (identifier, password, displayName, username) => ipcRenderer.invoke('auth:signUp', identifier, password, displayName, username),
  authSignIn: (identifier, password) => ipcRenderer.invoke('auth:signIn', identifier, password),
  authSignInWithOAuth: (provider) => ipcRenderer.invoke('auth:signInWithOAuth', provider),
  authSignOut: () => ipcRenderer.invoke('auth:signOut'),
  authGetUser: () => ipcRenderer.invoke('auth:getUser'),
  authResetPassword: (email) => ipcRenderer.invoke('auth:resetPassword', email),
  authRequestPasswordReset: (email) => ipcRenderer.invoke('auth:requestPasswordReset', email),
  authCancelPasswordRecovery: () => ipcRenderer.invoke('auth:cancelPasswordRecovery'),
  onPasswordRecoveryAuthorized: (callback) => ipcRenderer.on('auth:recovery-authorized', (_event, value) => callback(value)),
  authVerifyOtp: (email, token) => ipcRenderer.invoke('auth:verifyOtp', email, token),
  authVerifyEmailOtp: (email, token, type) => ipcRenderer.invoke('auth:verifyEmailOtp', email, token, type),
  authUpdateProfile: (updates) => ipcRenderer.invoke('auth:updateProfile', updates),
  authChangePassword: (currentPassword, newPassword) => ipcRenderer.invoke('auth:changePassword', currentPassword, newPassword),
  authDeleteAccount: () => ipcRenderer.invoke('auth:deleteAccount'),
  authSwitchSession: (userId) => ipcRenderer.invoke('auth:switchSession', userId),
  authListActiveSessions: () => ipcRenderer.invoke('auth:listActiveSessions'),
  authRemoveSession: (userId) => ipcRenderer.invoke('auth:removeSession', userId),
  syncNotes: () => ipcRenderer.invoke('notes:sync'),
  onAuthStateChanged: (callback) => ipcRenderer.on('auth:state-changed', (_event, value) => callback(value)),
  onEmailConfirmedNotification: (callback) => ipcRenderer.on('auth:emailConfirmedNotification', () => callback()),
  onSyncStatus: (callback) => ipcRenderer.on('sync:status', (_event, value) => callback(value)),
  onWindowHidden: (callback) => ipcRenderer.on('app:window-hidden', () => callback()),

  // Legacy Local Notes Migration to Cloud
  checkLegacyLocalNotes: () => ipcRenderer.invoke('notes:checkLegacyLocal'),
  migrateLocalNotesToCloud: () => ipcRenderer.invoke('notes:migrateLocalToCloud'),
  discardLegacyLocalNotes: () => ipcRenderer.invoke('notes:discardLegacyLocal'),

  // Modular Component Templates
  loadModalTemplates: () => ipcRenderer.invoke('templates:loadModals')
});
