/**
 * IdeaDrop - Supabase Service Unified Facade
 * Provides unified interface delegating to modular auth, sync, and storage submodules.
 * Adheres strictly to Single Responsibility & Zero Redundancy principles.
 */

const client = require('./supabase/client');
const sessionStorage = require('./supabase/sessionStorage');
const authService = require('./supabase/authService');
const syncService = require('./supabase/syncService');
const pendingDeletions = require('./storage/pendingDeletions');

module.exports = {
  // Client lifecycle
  init: client.init,
  ensureClient: client.ensureClient,
  getSupabase: client.getSupabase,
  isNetworkError: client.isNetworkError,

  // Authentication & Profile operations
  signUp: authService.signUp,
  signIn: authService.signIn,
  signInWithOAuth: authService.signInWithOAuth,
  signOut: authService.signOut,
  getCurrentUser: authService.getCurrentUser,
  resetPassword: authService.resetPassword,
  requestPasswordReset: authService.requestPasswordReset,
  stopRecoveryServer: authService.stopRecoveryServer,
  verifyOtp: authService.verifyOtp,
  verifyEmailOtp: authService.verifyEmailOtp,
  updateProfile: authService.updateProfile,
  changePassword: authService.changePassword,
  unlinkIdentity: authService.unlinkIdentity,
  deleteAccount: authService.deleteAccount,
  switchSession: authService.switchSession,
  getActiveSessionsList: authService.getActiveSessionsList,

  // Session & Multi-session storage
  recordActiveSession: sessionStorage.recordActiveSession,
  removeActiveSession: sessionStorage.removeActiveSession,

  // Cloud Synchronization
  syncNotes: syncService.syncNotes,
  upsertNoteToCloud: syncService.upsertNoteToCloud,
  deleteNoteFromCloud: syncService.deleteNoteFromCloud,

  // Offline Pending Deletions
  recordPendingDeletion: pendingDeletions.recordPendingDeletion,
  loadPendingDeletions: pendingDeletions.loadPendingDeletions
};
