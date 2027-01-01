import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import type { User } from '@supabase/supabase-js';
import { AlertCircle, CloudOff, Database, Wallet } from 'lucide-react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Shell } from './components/Shell';
import { ToastProvider } from './components/Toast';
import { PreferencesProvider } from './components/PreferencesProvider';
import { SecurityProvider } from './components/SecurityProvider';
import { useSecurity } from './components/SecurityContext';
import { AppLockGuard } from './components/AppLockGuard';
import { LockScreen } from './components/security/LockScreen';
import { Auth } from './pages/Auth';
import { Home } from './pages/Home';
import { Friends } from './pages/Friends';

// Route-level code splitting: Auth, the lock path and the two main tabs stay
// eager (the guard must decide before any private route renders, and a chunk
// failure must never flash unlocked UI). Everything else — onboarding,
// contact import, statements, the whole settings/security subtree with
// pdf-lib and qrcode — loads on demand. The service worker precaches the
// chunks, so offline navigation still works after install.
function lazyNamed<P extends object>(load: () => Promise<Record<string, ComponentType<P>>>, name: string) {
  return lazy(async () => ({ default: (await load())[name] }));
}
const Onboarding = lazyNamed(() => import('./pages/Onboarding'), 'Onboarding');
const ContactImport = lazyNamed(() => import('./pages/ContactImport'), 'ContactImport');
const FriendDetail = lazyNamed(() => import('./pages/FriendDetail'), 'FriendDetail');
const ManageFriend = lazyNamed(() => import('./pages/ManageFriend'), 'ManageFriend');
const AddExpense = lazyNamed(() => import('./pages/AddExpense'), 'AddExpense');
const RecordRepayment = lazyNamed(() => import('./pages/RecordRepayment'), 'RecordRepayment');
const ExpenseDetail = lazyNamed(() => import('./pages/ExpenseDetail'), 'ExpenseDetail');
const Activity = lazyNamed(() => import('./pages/Activity'), 'Activity');
const SpendingOverview = lazyNamed(() => import('./pages/SpendingOverview'), 'SpendingOverview');
const Statement = lazyNamed(() => import('./pages/Statement'), 'Statement');
const Groups = lazyNamed(() => import('./pages/Groups'), 'Groups');
const Profile = lazyNamed(() => import('./pages/Profile'), 'Profile');
const EditProfile = lazyNamed(() => import('./pages/settings/EditProfile'), 'EditProfile');
const AppearanceSettings = lazyNamed(() => import('./pages/settings/PreferencePages'), 'AppearanceSettings');
const CurrencySettings = lazyNamed(() => import('./pages/settings/PreferencePages'), 'CurrencySettings');
const DateTimeSettings = lazyNamed(() => import('./pages/settings/PreferencePages'), 'DateTimeSettings');
const LanguageSettings = lazyNamed(() => import('./pages/settings/PreferencePages'), 'LanguageSettings');
const DataStorageSettings = lazyNamed(() => import('./pages/settings/AccountSettingsPages'), 'DataStorageSettings');
const ExportDataSettings = lazyNamed(() => import('./pages/settings/AccountSettingsPages'), 'ExportDataSettings');
const InstallAppSettings = lazyNamed(() => import('./pages/settings/AccountSettingsPages'), 'InstallAppSettings');
const NotificationSettings = lazyNamed(() => import('./pages/settings/AccountSettingsPages'), 'NotificationSettings');
const PaymentReminderSettings = lazyNamed(() => import('./pages/settings/AccountSettingsPages'), 'PaymentReminderSettings');
const PrivacySettings = lazyNamed(() => import('./pages/settings/AccountSettingsPages'), 'PrivacySettings');
const DataSyncSettings = lazyNamed(() => import('./pages/settings/DataSyncSettings'), 'DataSyncSettings');
const AccountRecoveryPage = lazyNamed(() => import('./pages/settings/SecurityPages'), 'AccountRecoveryPage');
const AppLockSettings = lazyNamed(() => import('./pages/settings/SecurityPages'), 'AppLockSettings');
const ChangePinPage = lazyNamed(() => import('./pages/settings/SecurityPages'), 'ChangePinPage');
const SecurityActivityPage = lazyNamed(() => import('./pages/settings/SecurityPages'), 'SecurityActivityPage');
const SecurityDevices = lazyNamed(() => import('./pages/settings/SecurityPages'), 'SecurityDevices');
const SecuritySettings = lazyNamed(() => import('./pages/settings/SecurityPages'), 'SecuritySettings');
const AboutSettings = lazyNamed(() => import('./pages/settings/SupportPages'), 'AboutSettings');
const HelpSupport = lazyNamed(() => import('./pages/settings/SupportPages'), 'HelpSupport');
const BugReportPage = lazyNamed(() => import('./pages/settings/BugReportPage'), 'BugReportPage');
const ShareAppSettings = lazyNamed(() => import('./pages/settings/ShareAppPage'), 'ShareAppSettings');
import { clearCloudRuntimeState, initializeCloudData, LegacyDataChoiceRequired, stopCloudData, type LegacyMigrationDecision } from './lib/cloudData';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { clearSensitiveLocalData, getProfile, listAllRepayments, listExpenses, listFriends, updateProfile } from './lib/db';
import { clearUnlockGrant } from './lib/securityService';
import { clearSyncQueue } from './services/sync/syncQueue';
import { clearContactImportDraft } from './lib/contactImport';
import { privateDataErrorMessage } from './lib/safeErrors';
import { AppUpdatePrompt } from './components/AppUpdatePrompt';
import { AppSplash } from './components/AppSplash';

const ONBOARDED_KEY_PREFIX = 'tab_onboarded_v2_';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [startupError, setStartupError] = useState('');

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let mounted = true;
    let currentUserId: string | null = null;
    async function activate(nextUser: User | null) {
      if (!nextUser) {
        clearCloudRuntimeState();
        if (currentUserId) {
          clearUnlockGrant(currentUserId);
          // Sign-out must not leave the previous user's plaintext financial
          // dataset on a shared device. (Initial load has no current user,
          // so legacy-data migration is unaffected.)
          clearSensitiveLocalData();
          clearSyncQueue();
        }
        void clearContactImportDraft();
        currentUserId = null;
        if (mounted) {
          setUser(null);
          setStartupError('');
          setLoading(false);
        }
        return;
      }
      if (currentUserId && currentUserId !== nextUser.id) {
        clearUnlockGrant(currentUserId);
        clearSensitiveLocalData();
        clearSyncQueue();
        await clearContactImportDraft();
      }
      currentUserId = nextUser.id;
      if (mounted) { setUser(nextUser); setStartupError(''); setLoading(false); }
    }

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        if (mounted) {
          setStartupError('Your session has expired. Please sign in again.');
          setLoading(false);
        }
        return;
      }
      void activate(data.session?.user || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void activate(session?.user || null);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
      stopCloudData();
    };
  }, []);

  if (!isSupabaseConfigured) return <ConfigurationRequired />;
  if (loading) return <LoadingScreen />;
  if (startupError) return <StartupError message={startupError} />;
  if (!user) return <Auth />;
  return <AuthenticatedApp user={user} />;
}

function AuthenticatedApp({ user }: { user: User }) {
  return (
    <ToastProvider>
      <SecurityProvider userId={user.id}>
        <HashRouter>
          <Routes>
            <Route path="/unlock" element={<UnlockRoute />} />
            <Route path="/account-recovery" element={<Suspense fallback={<LoadingScreen />}><AccountRecoveryPage /></Suspense>} />
            <Route path="*" element={<AppLockGuard><PrivateDataApp user={user} /></AppLockGuard>} />
          </Routes>
        </HashRouter>
      </SecurityProvider>
    </ToastProvider>
  );
}

function PrivateDataApp({ user }: { user: User }) {
  const userId = user.id;
  const onboardingKey = ONBOARDED_KEY_PREFIX + userId;
  const [onboarded, setOnboarded] = useState(() => localStorage.getItem(onboardingKey) === '1' || getProfile().onboarding_completed === true);
  const [syncError, setSyncError] = useState('');
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [legacyPending, setLegacyPending] = useState(false);

  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; });

  useEffect(() => {
    let active = true;
    void initializeCloudData(userRef.current)
      .then(() => {
        if (!active) return;
        // Existing accounts must never be sent back through the new-user tour.
        // Trust the completion flag, but also treat an account that already
        // holds real data as onboarded and repair a missing flag so the cloud
        // copy heals and future logins (even on fresh devices) skip the tour.
        const profile = getProfile();
        const accountHasData = listFriends().length > 0 || listExpenses().length > 0 || listAllRepayments().length > 0;
        if (profile.onboarding_completed === true || accountHasData) {
          if (profile.onboarding_completed !== true) updateProfile({ onboarding_completed: true });
          localStorage.setItem(ONBOARDED_KEY_PREFIX + userId, '1');
          setOnboarded(true);
        }
      })
      .catch((caught) => {
        if (!active) return;
        if (caught instanceof LegacyDataChoiceRequired) setLegacyPending(true);
        else setDataError(privateDataErrorMessage(caught));
      })
      .finally(() => { if (active) setDataLoading(false); });
    return () => { active = false; stopCloudData(); };
  }, [userId]);

  async function resolveLegacyData(decision: LegacyMigrationDecision) {
    setDataLoading(true);
    setDataError('');
    try {
      await initializeCloudData(user, decision);
      setLegacyPending(false);
    } catch (caught) {
      setDataError(privateDataErrorMessage(caught));
    } finally {
      setDataLoading(false);
    }
  }

  useEffect(() => {
    const failed = (event: Event) => setSyncError((event as CustomEvent<string>).detail || 'Cloud sync failed.');
    const synced = () => setSyncError('');
    window.addEventListener('tab-cloud-sync-error', failed);
    window.addEventListener('tab-cloud-synced', synced);
    return () => {
      window.removeEventListener('tab-cloud-sync-error', failed);
      window.removeEventListener('tab-cloud-synced', synced);
    };
  }, []);

  if (dataLoading) return <LoadingScreen />;
  if (dataError) return <StartupError message={dataError} />;
  if (legacyPending) {
    return (
      <main className="min-h-screen flex items-center justify-center px-5 bg-[var(--color-bg)]">
        <section className="w-full max-w-md rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <Database className="text-[var(--color-primary)]" size={30} />
          <h1 className="text-xl font-bold mt-4">Older data found on this device</h1>
          <p className="text-sm leading-6 text-[var(--color-text-secondary)] mt-2">Import it only if it belongs to the account you just signed into. It will never be attached automatically.</p>
          <div className="rounded-2xl bg-[var(--color-surface-secondary)] p-4 text-xs leading-5 text-[var(--color-text-secondary)] mt-4">Choosing “Start Fresh” removes the unassigned local copy from this browser after a new private account record is created.</div>
          <button type="button" onClick={() => void resolveLegacyData('import')} className="w-full min-h-12 rounded-xl bg-[var(--color-action-primary)] text-white font-semibold mt-5">This Is My Data — Import</button>
          <button type="button" onClick={() => void resolveLegacyData('discard')} className="w-full min-h-12 rounded-xl border border-[var(--color-border)] font-semibold mt-3">Start Fresh</button>
        </section>
      </main>
    );
  }
  if (!onboarded) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <Onboarding onDone={() => {
          localStorage.setItem(onboardingKey, '1');
          setOnboarded(true);
        }} />
      </Suspense>
    );
  }

  return (
    <>
      {syncError && (
        <div role="alert" className="fixed top-0 inset-x-0 z-50 bg-[var(--color-error)] text-white text-xs px-4 py-2 flex items-center justify-center gap-2">
          <CloudOff size={14} /> Changes are saved on this device but cloud sync failed.
        </div>
      )}
      <PreferencesProvider>
            <Shell>
            <Suspense fallback={<div className="min-h-[50vh] grid place-items-center text-sm text-[var(--color-text-muted)]" role="status">Loading…</div>}>
            <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/friends/import" element={<ContactImport />} />
            <Route path="/friends/:id" element={<FriendDetail />} />
            <Route path="/friends/:id/manage" element={<ManageFriend />} />
            <Route path="/add-expense" element={<AddExpense />} />
            <Route path="/record-repayment" element={<RecordRepayment />} />
            <Route path="/expense/:id" element={<ExpenseDetail />} />
            <Route path="/activity" element={<Activity />} />
            <Route path="/spending-overview" element={<SpendingOverview />} />
            <Route path="/statement/:friendId" element={<Statement />} />
            <Route path="/groups" element={<Groups />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/profile/currency" element={<CurrencySettings />} />
            <Route path="/profile/date-time" element={<DateTimeSettings />} />
            <Route path="/profile/appearance" element={<AppearanceSettings />} />
            <Route path="/profile/language" element={<LanguageSettings />} />
            <Route path="/profile/notifications" element={<NotificationSettings />} />
            <Route path="/profile/payment-reminders" element={<PaymentReminderSettings />} />
            <Route path="/profile/security" element={<SecuritySettings />} />
            <Route path="/profile/app-lock" element={<AppLockSettings />} />
            <Route path="/profile/security/devices" element={<SecurityDevices />} />
            <Route path="/profile/security/activity" element={<SecurityActivityPage />} />
            <Route path="/profile/security/change-pin" element={<ChangePinPage />} />
            <Route path="/profile/privacy" element={<PrivacySettings />} />
            <Route path="/profile/data-storage" element={<DataStorageSettings />} />
            <Route path="/profile/data-sync" element={<DataSyncSettings />} />
            <Route path="/profile/export" element={<ExportDataSettings />} />
            <Route path="/profile/install" element={<InstallAppSettings />} />
            <Route path="/profile/help" element={<HelpSupport />} />
            <Route path="/profile/bug" element={<BugReportPage />} />
            <Route path="/profile/about" element={<AboutSettings />} />
            <Route path="/profile/share" element={<ShareAppSettings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
            </Shell>
            <AppUpdatePrompt />
      </PreferencesProvider>
    </>
  );
}

function UnlockRoute() {
  const { loading, isLocked } = useSecurity();
  if (loading) return <LoadingScreen />;
  if (!isLocked) return <Navigate to="/" replace />;
  return <LockScreen />;
}

function LoadingScreen() {
  let status = 'Loading your account…';
  try {
    if (sessionStorage.getItem('tab_boot_mode') === 'updating') status = 'Applying update…';
  } catch { /* storage may be unavailable */ }
  return <AppSplash status={status} />;
}

function ConfigurationRequired() {
  return (
    <main className="min-h-screen flex items-center justify-center px-5">
      <div className="max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded-3xl p-6 text-center">
        <Wallet size={32} className="text-[var(--color-primary)] mx-auto mb-3" />
        <h1 className="text-xl font-bold mb-2">Supabase setup required</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your environment. See DEPLOYMENT.md for the complete setup.</p>
      </div>
    </main>
  );
}

function StartupError({ message }: { message: string }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-5">
      <div className="max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded-3xl p-6 text-center">
        <AlertCircle size={32} className="text-[var(--color-error)] mx-auto mb-3" />
        <h1 className="text-xl font-bold mb-2">Could not open your data</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mb-4">{message}</p>
        <button type="button" onClick={() => window.location.reload()} className="w-full min-h-12 rounded-xl bg-[var(--color-action-primary)] text-white font-semibold">Try Again</button>
      </div>
    </main>
  );
}
