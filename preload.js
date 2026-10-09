const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Notes Data Management
  getNotes: () => ipcRenderer.invoke('notes:get'),
  saveAllNotes: (notes) => ipcRenderer.invoke('notes:saveAll', notes),
  addNote: (note) => ipcRenderer.invoke('notes:add', note),
  deleteNote: (id) => ipcRenderer.invoke('notes:delete', id),
  onNotesUpdated: (callback) => ipcRenderer.on('notes:updated', (_event, value) => callback(value)),

  // Window Controls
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

  // Startup, System Metrics & Desktop Reminders
  setStartupSetting: (enabled) => ipcRenderer.invoke('settings:setStartup', enabled),
  getSystemMetrics: () => ipcRenderer.invoke('system:getMetrics'),
  showTestNotification: () => ipcRenderer.invoke('reminder:testNotification'),
  onOpenNoteDetail: (callback) => ipcRenderer.on('note:openDetail', (_event, noteId) => callback(noteId)),

  // Auto-Updater
  getAppVersion: () => ipcRenderer.invoke('app:getVersion'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  restartAndInstallUpdate: () => ipcRenderer.invoke('updater:restartAndInstall'),
  onUpdateStatus: (callback) => ipcRenderer.on('updater:status', (_event, data) => callback(data)),
  getReleaseNotes: (tag) => ipcRenderer.invoke('updater:getReleaseNotes', tag),

  // External URLs, DevTools & Links
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  toggleDevTools: () => ipcRenderer.send('app:toggleDevTools'),

  // Auth & Cloud Sync (Supabase)
  authSignUp: (identifier, password, displayName, username, isPhone) => ipcRenderer.invoke('auth:signUp', identifier, password, displayName, username, isPhone),
  authSignIn: (identifier, password, isPhone) => ipcRenderer.invoke('auth:signIn', identifier, password, isPhone),
  authSignInWithOAuth: (provider) => ipcRenderer.invoke('auth:signInWithOAuth', provider),
  authSignOut: () => ipcRenderer.invoke('auth:signOut'),
  authGetUser: () => ipcRenderer.invoke('auth:getUser'),
  authResetPassword: (email) => ipcRenderer.invoke('auth:resetPassword', email),
  authVerifyOtp: (email, token) => ipcRenderer.invoke('auth:verifyOtp', email, token),
  authSendPhoneOtp: (phone, channel) => ipcRenderer.invoke('auth:sendPhoneOtp', phone, channel),
  authVerifyPhoneOtp: (phone, token) => ipcRenderer.invoke('auth:verifyPhoneOtp', phone, token),
  authVerifyEmailOtp: (email, token, type) => ipcRenderer.invoke('auth:verifyEmailOtp', email, token, type),
  authUpdateProfile: (updates) => ipcRenderer.invoke('auth:updateProfile', updates),
  authUnlinkIdentity: (provider) => ipcRenderer.invoke('auth:unlinkIdentity', provider),
  authDeleteAccount: () => ipcRenderer.invoke('auth:deleteAccount'),
  authSwitchSession: (userId) => ipcRenderer.invoke('auth:switchSession', userId),
  authListActiveSessions: () => ipcRenderer.invoke('auth:listActiveSessions'),
  syncNotes: () => ipcRenderer.invoke('notes:sync'),
  onAuthStateChanged: (callback) => ipcRenderer.on('auth:state-changed', (_event, value) => callback(value)),
  onSyncStatus: (callback) => ipcRenderer.on('sync:status', (_event, value) => callback(value)),

  // Legacy Local Notes Migration to Cloud
  checkLegacyLocalNotes: () => ipcRenderer.invoke('notes:checkLegacyLocal'),
  migrateLocalNotesToCloud: () => ipcRenderer.invoke('notes:migrateLocalToCloud'),
  discardLegacyLocalNotes: () => ipcRenderer.invoke('notes:discardLegacyLocal')
});


