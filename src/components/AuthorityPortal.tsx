import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  Building2,
  CheckCircle2,
  ClipboardList,
  Droplets,
  Lock,
  LogOut,
  MessageSquareText,
  PlusCircle,
  Search,
  ShieldCheck,
  Star,
  UserX,
  XCircle,
} from 'lucide-react';
import type {
  AuthorityOverviewResponse,
  AuthoritySessionInfo,
  FeedbackEntry,
  FeedbackSection,
} from '../types/authority';

interface AuthorityPortalProps {
  session: AuthoritySessionInfo | null;
  onSessionChange: (session: AuthoritySessionInfo | null) => void;
  onCatalogMutated: () => void;
}

type AdminTab = 'hospitals' | 'ambulances' | 'donors' | 'feedback' | 'audit';

const INSURANCE_OPTIONS = [
  'Ayushman Bharat PM-JAY',
  'ESIC',
  'CGHS',
  'State Scheme',
  'Star Health',
  'HDFC Ergo',
  'Uninsured',
];

const EMERGENCY_SUPPORT_OPTIONS = [
  'Cardiac / Chest Pain',
  'Accident / Trauma',
  'Maternity Emergency',
  'General Medical',
];

export default function AuthorityPortal({
  session,
  onSessionChange,
  onCatalogMutated,
}: AuthorityPortalProps) {
  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    configured: boolean;
    source: 'env' | 'claimed' | 'unclaimed';
  }>({ loaded: false, configured: false, source: 'unclaimed' });

  // Login / First-run Setup form state
  const [officerName, setOfficerName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('hospitals');
  const [overview, setOverview] = useState<AuthorityOverviewResponse | null>(null);
  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackSection | 'all'>('all');
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);
  const [dashboardBanner, setDashboardBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Add Hospital form state
  const [hospName, setHospName] = useState('');
  const [hospCity, setHospCity] = useState('Bengaluru');
  const [hospArea, setHospArea] = useState('');
  const [hospPin, setHospPin] = useState('');
  const [hospSpecialty, setHospSpecialty] = useState('General Medicine');
  const [hospDoctor, setHospDoctor] = useState('');
  const [hospFee, setHospFee] = useState('0');
  const [hospSlotsText, setHospSlotsText] = useState('10:00 AM, 11:30 AM, 03:00 PM, 05:00 PM');
  const [hospInsurance, setHospInsurance] = useState<string[]>([
    'Ayushman Bharat PM-JAY',
    'ESIC',
  ]);

  // Add Ambulance form state
  const [ambUnitCode, setAmbUnitCode] = useState('');
  const [ambType, setAmbType] = useState<'BLS' | 'ALS' | 'ICU'>('ALS');
  const [ambDriverName, setAmbDriverName] = useState('');
  const [ambDriverPhone, setAmbDriverPhone] = useState('');
  const [ambBaseArea, setAmbBaseArea] = useState('');
  const [ambStatus, setAmbStatus] = useState<'available' | 'en_route' | 'dispatched'>('available');
  const [ambEta, setAmbEta] = useState('6');
  const [ambEmergencies, setAmbEmergencies] = useState<string[]>([
    'Cardiac / Chest Pain',
    'Accident / Trauma',
  ]);

  // Donor Search state
  const [donorSearch, setDonorSearch] = useState('');

  // Mandatory Reason Modal / Inline Confirmation state
  const [reasonAction, setReasonAction] = useState<{
    kind: 'hospital' | 'ambulance' | 'donor';
    targetId: string;
    targetLabel: string;
    donorAction?: 'suspended' | 'removed';
  } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [reasonError, setReasonError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/authority/status')
      .then((r) => r.json())
      .then((data: { configured: boolean; source: 'env' | 'claimed' | 'unclaimed' }) => {
        if (active) {
          setAuthStatus({ loaded: true, configured: data.configured, source: data.source });
        }
      })
      .catch(() => {
        if (active) {
          setAuthStatus({ loaded: true, configured: false, source: 'unclaimed' });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: session ? `Bearer ${session.token}` : '',
    }),
    [session]
  );

  const loadOverview = useCallback(async () => {
    if (!session) return;
    try {
      const res = await fetch('/api/authority/overview', {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (res.status === 401 || res.status === 403) {
        onSessionChange(null);
        return;
      }
      const data = (await res.json()) as AuthorityOverviewResponse;
      setOverview(data);
    } catch {
      setDashboardBanner({ type: 'error', text: 'Unable to load authority console data.' });
    }
  }, [session, onSessionChange]);

  const loadFeedback = useCallback(
    async (section: FeedbackSection | 'all') => {
      if (!session) return;
      try {
        const res = await fetch(`/api/authority/feedback?section=${section}`, {
          headers: { Authorization: `Bearer ${session.token}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as { entries: FeedbackEntry[] };
        setFeedbackList(data.entries);
      } catch {
        // ignore transient errors
      }
    },
    [session]
  );

  useEffect(() => {
    if (session) {
      void loadOverview();
      void loadFeedback(feedbackFilter);
    }
  }, [session, feedbackFilter, loadOverview, loadFeedback]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    const endpoint =
      authStatus.source === 'unclaimed' ? '/api/authority/setup' : '/api/authority/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ officerName, passcode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        session?: AuthoritySessionInfo;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.session) {
        setAuthError(data.message || 'Authentication failed.');
        return;
      }
      setPasscode('');
      onSessionChange(data.session);
      setAuthStatus({ loaded: true, configured: true, source: authStatus.source === 'env' ? 'env' : 'claimed' });
    } catch {
      setAuthError('Could not connect to server for verification.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (session) {
      await fetch('/api/authority/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
      }).catch(() => {});
    }
    onSessionChange(null);
    setOverview(null);
    setFeedbackList([]);
  };

  const toggleMultiItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    if (list.includes(value)) {
      setter(list.filter((i) => i !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleAddHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setDashboardBanner(null);

    const parsedSlots = hospSlotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/authority/hospitals', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          hospitalName: hospName,
          city: hospCity,
          area: hospArea,
          pinCode: hospPin,
          specialty: hospSpecialty,
          doctorName: hospDoctor,
          insuranceAccepted: hospInsurance,
          estimatedFeeInr: Number(hospFee),
          slots: parsedSlots,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setDashboardBanner({ type: 'error', text: data.message || 'Could not add hospital.' });
        return;
      }

      setHospName('');
      setHospArea('');
      setHospPin('');
      setHospDoctor('');
      setHospFee('0');
      setDashboardBanner({
        type: 'success',
        text: 'Hospital added and immediately synced with live search and ApnaCare AI Assistant.',
      });
      await loadOverview();
      onCatalogMutated();
    } catch {
      setDashboardBanner({ type: 'error', text: 'Network error while adding hospital.' });
    }
  };

  const handleAddAmbulance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setDashboardBanner(null);

    try {
      const res = await fetch('/api/authority/ambulances', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          unitCode: ambUnitCode,
          vehicleType: ambType,
          driverName: ambDriverName,
          driverPhone: ambDriverPhone,
          baseArea: ambBaseArea,
          supportedEmergencies: ambEmergencies,
          status: ambStatus,
          etaMinutes: Number(ambEta),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setDashboardBanner({ type: 'error', text: data.message || 'Could not add ambulance.' });
        return;
      }

      setAmbUnitCode('');
      setAmbDriverName('');
      setAmbDriverPhone('');
      setAmbBaseArea('');
      setDashboardBanner({
        type: 'success',
        text: 'Ambulance unit added and immediately available for dispatch.',
      });
      await loadOverview();
      onCatalogMutated();
    } catch {
      setDashboardBanner({ type: 'error', text: 'Network error while adding ambulance.' });
    }
  };

  const handleConfirmReasonAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !reasonAction) return;
    const trimmed = reasonText.trim();
    if (trimmed.length < 4) {
      setReasonError('Please enter a mandatory reason (at least 4 characters).');
      return;
    }

    setReasonError('');
    setDashboardBanner(null);

    let url = '';
    const bodyPayload: Record<string, unknown> = { reason: trimmed };
    if (reasonAction.kind === 'hospital') {
      url = `/api/authority/hospitals/${reasonAction.targetId}/deactivate`;
    } else if (reasonAction.kind === 'ambulance') {
      url = `/api/authority/ambulances/${reasonAction.targetId}/remove`;
    } else {
      url = `/api/authority/donors/${reasonAction.targetId}/flag`;
      bodyPayload.status = reasonAction.donorAction || 'suspended';
    }

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(bodyPayload),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setReasonError(data.message || 'Action failed.');
        return;
      }

      const doneLabel = reasonAction.targetLabel;
      setReasonAction(null);
      setReasonText('');
      setDashboardBanner({
        type: 'success',
        text: `Updated "${doneLabel}" and recorded entry in the Authority Audit Log.`,
      });
      await loadOverview();
      onCatalogMutated();
    } catch {
      setReasonError('Network error while recording action.');
    }
  };

  // -------------------------------------------------------------------------
  // Unauthenticated View: First-Run Authority Setup or Verified Officer Sign-In
  // -------------------------------------------------------------------------
  if (!session) {
    const isFirstRun = authStatus.loaded && authStatus.source === 'unclaimed';

    return (
      <section aria-labelledby="authority-auth-heading" className="max-w-lg mx-auto py-4">
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="bg-slate-900 dark:bg-[#020617] text-white px-6 py-5 flex items-center gap-3 border-b border-slate-800">
            <div className="w-10 h-10 rounded-lg bg-[#0D9488] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 id="authority-auth-heading" className="text-lg font-bold">
                Verified Authority Portal
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                {isFirstRun
                  ? 'First-run setup: claim verified authority access'
                  : 'Authorized health officers & administrators only'}
              </p>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="p-6 space-y-4">
            {isFirstRun && (
              <div className="bg-[#CCFBF1]/60 dark:bg-[#0D9488]/20 border border-[#0D9488]/30 dark:border-[#0D9488]/40 rounded-lg p-3.5 text-xs sm:text-sm text-[#0F172A] dark:text-slate-200 leading-relaxed">
                No server passcode is configured yet. Enter your officer name and set an initial
                passcode (8+ characters) to initialize authority access for this instance. You can
                also configure <code className="font-mono font-semibold">AUTHORITY_PASSCODE</code>{' '}
                in Settings &gt; Secrets at any time.
              </div>
            )}

            <div>
              <label
                htmlFor="auth-officer-name"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Verified Officer Name <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
              </label>
              <input
                id="auth-officer-name"
                type="text"
                required
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                placeholder="e.g., Dr. Kavita Rao (District Nodal Officer)"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-passcode"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                {isFirstRun ? 'Create Authority Passcode (min 8 chars)' : 'Authority Passcode'}{' '}
                <span className="text-[#E11D48] dark:text-[#FB7185]">*</span>
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-passcode"
                  type="password"
                  required
                  minLength={isFirstRun ? 8 : 1}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={isFirstRun ? 'Choose a strong passcode' : 'Enter verified passcode'}
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none"
                />
              </div>
            </div>

            {authError && (
              <p className="text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]" role="alert">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy || !authStatus.loaded}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#0D9488] text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#0F766E] disabled:opacity-50 transition-colors"
            >
              {authBusy
                ? 'Verifying...'
                : isFirstRun
                  ? 'Initialize & Enter Authority Console'
                  : 'Verify & Sign In'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // Authenticated Authority Console
  // -------------------------------------------------------------------------
  const filteredDonors = (overview?.donors ?? []).filter((d) => {
    const q = donorSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      d.fullName.toLowerCase().includes(q) ||
      d.bloodGroup.toLowerCase().includes(q) ||
      d.city.toLowerCase().includes(q) ||
      d.area.toLowerCase().includes(q) ||
      d.phone.toLowerCase().includes(q)
    );
  });

  const tabs: { id: AdminTab; label: string; count?: number; icon: typeof Building2 }[] = [
    {
      id: 'hospitals',
      label: 'Hospitals',
      count: overview?.hospitals.filter((h) => h.active).length,
      icon: Building2,
    },
    {
      id: 'ambulances',
      label: 'Ambulances',
      count: overview?.ambulances.filter((a) => a.active).length,
      icon: Ambulance,
    },
    {
      id: 'donors',
      label: 'Blood Donors',
      count: overview?.donors.filter((d) => d.status === 'active').length,
      icon: Droplets,
    },
    {
      id: 'feedback',
      label: 'Section Feedback',
      count: overview?.feedbackCounts.total,
      icon: MessageSquareText,
    },
    {
      id: 'audit',
      label: 'Audit Log',
      count: overview?.auditLogs.length,
      icon: ClipboardList,
    },
  ];

  return (
    <section aria-labelledby="authority-console-heading" className="space-y-6">
      {/* Authority Header */}
      <div className="bg-slate-900 dark:bg-[#020617] border border-slate-800 text-white rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#0D9488] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <h1 id="authority-console-heading" className="text-xl sm:text-2xl font-bold">
              ApnaCare Verified Authority Console
            </h1>
            <p className="text-sm text-slate-300 mt-0.5">
              Signed in as <strong className="text-white">{session.officerName}</strong> · Role:{' '}
              Verified Authority · All mutations are audit-logged
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {dashboardBanner && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3.5 border flex items-center justify-between gap-3 text-sm font-semibold ${
            dashboardBanner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {dashboardBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185] shrink-0" aria-hidden="true" />
            )}
            <span>{dashboardBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setDashboardBanner(null)}
            className="text-xs underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Console Tabs */}
      <div
        role="tablist"
        aria-label="Authority management sections"
        className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#0F172A] dark:bg-[#0D9488] text-white'
                  : 'bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-slate-300 dark:text-white/80' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  ({tab.count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HOSPITALS */}
      {activeTab === 'hospitals' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Hospital Form */}
          <form
            onSubmit={handleAddHospital}
            className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <PlusCircle className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
              <span>Add Verified Hospital</span>
            </h2>

            <div>
              <label htmlFor="add-hosp-name" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Hospital Name *
              </label>
              <input
                id="add-hosp-name"
                type="text"
                required
                value={hospName}
                onChange={(e) => setHospName(e.target.value)}
                placeholder="e.g., Jan Aushadhi District Hospital"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="add-hosp-city" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  City *
                </label>
                <input
                  id="add-hosp-city"
                  type="text"
                  required
                  value={hospCity}
                  onChange={(e) => setHospCity(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="add-hosp-area" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Area *
                </label>
                <input
                  id="add-hosp-area"
                  type="text"
                  required
                  value={hospArea}
                  onChange={(e) => setHospArea(e.target.value)}
                  placeholder="Yelahanka"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div>
                <label htmlFor="add-hosp-pin" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Pin Code
                </label>
                <input
                  id="add-hosp-pin"
                  type="text"
                  value={hospPin}
                  onChange={(e) => setHospPin(e.target.value)}
                  placeholder="560064"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="add-hosp-spec" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Specialty *
                </label>
                <select
                  id="add-hosp-spec"
                  value={hospSpecialty}
                  onChange={(e) => setHospSpecialty(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-100"
                >
                  <option value="General Medicine">General Medicine</option>
                  <option value="Cardiology">Cardiology</option>
                  <option value="Orthopedics">Orthopedics</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Maternity">Maternity</option>
                  <option value="Neurology">Neurology</option>
                </select>
              </div>
              <div>
                <label htmlFor="add-hosp-fee" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Fee in ₹ (0 = Free/Govt) *
                </label>
                <input
                  id="add-hosp-fee"
                  type="number"
                  min={0}
                  max={50000}
                  required
                  value={hospFee}
                  onChange={(e) => setHospFee(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono text-[#0F172A] dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="add-hosp-doc" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Primary Doctor Name
              </label>
              <input
                id="add-hosp-doc"
                type="text"
                value={hospDoctor}
                onChange={(e) => setHospDoctor(e.target.value)}
                placeholder="e.g., Dr. Sudha Murthy"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Accepted Insurance / Schemes
              </span>
              <div className="flex flex-wrap gap-1.5">
                {INSURANCE_OPTIONS.map((ins) => {
                  const checked = hospInsurance.includes(ins);
                  return (
                    <button
                      key={ins}
                      type="button"
                      onClick={() => toggleMultiItem(hospInsurance, ins, setHospInsurance)}
                      className={`px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                        checked
                          ? 'bg-[#0D9488] text-white border-[#0D9488]'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {ins}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="add-hosp-slots" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Doctor Slots (comma-separated)
              </label>
              <input
                id="add-hosp-slots"
                type="text"
                value={hospSlotsText}
                onChange={(e) => setHospSlotsText(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono text-[#0F172A] dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] transition-colors"
            >
              Add Hospital to Live Directory
            </button>
          </form>

          {/* Existing Hospitals Directory */}
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100">
              Registered Hospitals ({overview?.hospitals.length ?? 0})
            </h2>
            {(overview?.hospitals ?? []).map((hosp) => (
              <article
                key={hosp.hospitalId}
                className={`bg-white dark:bg-[#0F172A] border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  hosp.active
                    ? 'border-slate-200 dark:border-slate-800'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 opacity-80'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-[#0F172A] dark:text-slate-100 text-sm sm:text-base">
                      {hosp.hospitalName}
                    </h3>
                    <span
                      className={`text-xs font-bold ${
                        hosp.active ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#E11D48] dark:text-[#FB7185]'
                      }`}
                    >
                      · {hosp.active ? 'Active' : 'Inactive / Removed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {hosp.area}, {hosp.city} ({hosp.pinCode}) ·{' '}
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {hosp.estimatedFeeInr === 0 ? '₹0 / Free' : `₹${hosp.estimatedFeeInr}`}
                    </span>{' '}
                    · {hosp.specialties.join(', ')}
                  </p>
                  <p className="text-xs text-[#0F766E] dark:text-[#5EEAD4] font-medium">{hosp.insuranceBadge}</p>
                  {!hosp.active && hosp.deactivatedReason && (
                    <p className="text-xs text-[#E11D48] dark:text-[#FB7185] font-medium">
                      Reason: {hosp.deactivatedReason}
                    </p>
                  )}
                </div>

                {hosp.active && (
                  <button
                    type="button"
                    onClick={() => {
                      setReasonAction({
                        kind: 'hospital',
                        targetId: hosp.hospitalId,
                        targetLabel: hosp.hospitalName,
                      });
                      setReasonText('');
                      setReasonError('');
                    }}
                    className="px-3.5 py-2 min-h-[40px] rounded-lg border border-red-200 dark:border-[#E11D48]/40 text-[#E11D48] dark:text-[#FB7185] hover:bg-red-50 dark:hover:bg-[#E11D48]/15 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Deactivate</span>
                  </button>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: AMBULANCES */}
      {activeTab === 'ambulances' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Ambulance Form */}
          <form
            onSubmit={handleAddAmbulance}
            className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <PlusCircle className="w-4 h-4 text-[#E11D48] shrink-0" aria-hidden="true" />
              <span>Add Ambulance Unit</span>
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="add-amb-code" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Vehicle / Unit ID *
                </label>
                <input
                  id="add-amb-code"
                  type="text"
                  required
                  value={ambUnitCode}
                  onChange={(e) => setAmbUnitCode(e.target.value)}
                  placeholder="AMB-205"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div>
                <label htmlFor="add-amb-type" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Vehicle Type *
                </label>
                <select
                  id="add-amb-type"
                  value={ambType}
                  onChange={(e) => setAmbType(e.target.value as 'BLS' | 'ALS' | 'ICU')}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-100"
                >
                  <option value="BLS">BLS (Basic Life Support)</option>
                  <option value="ALS">ALS (Advanced Life Support)</option>
                  <option value="ICU">ICU (Mobile ICU)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="add-amb-driver" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Driver Name *
                </label>
                <input
                  id="add-amb-driver"
                  type="text"
                  required
                  value={ambDriverName}
                  onChange={(e) => setAmbDriverName(e.target.value)}
                  placeholder="Kiran Kumar"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div>
                <label htmlFor="add-amb-phone" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Driver Phone *
                </label>
                <input
                  id="add-amb-phone"
                  type="tel"
                  required
                  value={ambDriverPhone}
                  onChange={(e) => setAmbDriverPhone(e.target.value)}
                  placeholder="+91 98450 55108"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label htmlFor="add-amb-area" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Base Location / Area *
                </label>
                <input
                  id="add-amb-area"
                  type="text"
                  required
                  value={ambBaseArea}
                  onChange={(e) => setAmbBaseArea(e.target.value)}
                  placeholder="Whitefield"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div>
                <label htmlFor="add-amb-eta" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ETA (min)
                </label>
                <input
                  id="add-amb-eta"
                  type="number"
                  min={2}
                  max={45}
                  value={ambEta}
                  onChange={(e) => setAmbEta(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono text-[#0F172A] dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="add-amb-status" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Availability Status
              </label>
              <select
                id="add-amb-status"
                value={ambStatus}
                onChange={(e) =>
                  setAmbStatus(e.target.value as 'available' | 'en_route' | 'dispatched')
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-100"
              >
                <option value="available">Available</option>
                <option value="en_route">En Route</option>
                <option value="dispatched">Dispatched</option>
              </select>
            </div>

            <div>
              <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Emergency Type Support
              </span>
              <div className="flex flex-wrap gap-1.5">
                {EMERGENCY_SUPPORT_OPTIONS.map((em) => {
                  const checked = ambEmergencies.includes(em);
                  return (
                    <button
                      key={em}
                      type="button"
                      onClick={() => toggleMultiItem(ambEmergencies, em, setAmbEmergencies)}
                      className={`px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                        checked
                          ? 'bg-[#E11D48] text-white border-[#E11D48]'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {em}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm font-semibold hover:bg-[#BE123C] transition-colors"
            >
              Add Ambulance Unit
            </button>
          </form>

          {/* Existing Ambulances */}
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100">
              Fleet Units ({overview?.ambulances.length ?? 0})
            </h2>
            {(overview?.ambulances ?? []).map((unit) => (
              <article
                key={unit.id}
                className={`bg-white dark:bg-[#0F172A] border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  unit.active
                    ? 'border-slate-200 dark:border-slate-800'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 opacity-80'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-mono font-bold text-[#0F172A] dark:text-slate-100 text-base">
                      {unit.unitCode} · {unit.vehicleType}
                    </h3>
                    <span
                      className={`text-xs font-bold ${
                        unit.active ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#E11D48] dark:text-[#FB7185]'
                      }`}
                    >
                      · {unit.active ? unit.status : 'Offline / Removed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Driver: <strong>{unit.driverName}</strong> ·{' '}
                    <span className="font-mono">{unit.driverPhone}</span> · Base: {unit.baseArea}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Supports: {unit.supportedEmergencies.join(', ')}
                  </p>
                  {!unit.active && unit.deactivatedReason && (
                    <p className="text-xs text-[#E11D48] dark:text-[#FB7185] font-medium">
                      Reason: {unit.deactivatedReason}
                    </p>
                  )}
                </div>

                {unit.active && (
                  <button
                    type="button"
                    onClick={() => {
                      setReasonAction({
                        kind: 'ambulance',
                        targetId: unit.id,
                        targetLabel: `${unit.unitCode} (${unit.driverName})`,
                      });
                      setReasonText('');
                      setReasonError('');
                    }}
                    className="px-3.5 py-2 min-h-[40px] rounded-lg border border-red-200 dark:border-[#E11D48]/40 text-[#E11D48] dark:text-[#FB7185] hover:bg-red-50 dark:hover:bg-[#E11D48]/15 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Take Offline</span>
                  </button>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BLOOD DONORS */}
      {activeTab === 'donors' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100">
              Registered Blood Donors ({filteredDonors.length})
            </h2>
            <div className="relative w-full sm:w-80">
              <Search
                className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={donorSearch}
                onChange={(e) => setDonorSearch(e.target.value)}
                placeholder="Search donor name, blood group, city..."
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDonors.map((donor) => (
              <article
                key={donor.donorId}
                className={`bg-white dark:bg-[#0F172A] border rounded-xl p-4 flex items-start justify-between gap-4 ${
                  donor.status === 'active'
                    ? 'border-slate-200 dark:border-slate-800'
                    : 'border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/30'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-[#F43F5E] text-white font-mono font-bold text-base flex items-center justify-center shrink-0">
                    {donor.bloodGroup}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-bold text-[#0F172A] dark:text-slate-100 text-sm sm:text-base">
                      {donor.fullName}
                    </h3>
                    <p className="text-xs font-mono text-slate-700 dark:text-slate-300">{donor.phone}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {donor.area}, {donor.city} · Last donated: {donor.lastDonationDate}
                    </p>
                    <p
                      className={`text-xs font-bold pt-0.5 ${
                        donor.status === 'active' ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#E11D48] dark:text-[#FB7185]'
                      }`}
                    >
                      Status: {donor.status.toUpperCase()}
                    </p>
                    {donor.flaggedReason && (
                      <p className="text-xs text-[#E11D48] dark:text-[#FB7185] font-medium">
                        Reason: {donor.flaggedReason}
                      </p>
                    )}
                  </div>
                </div>

                {donor.status === 'active' && (
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReasonAction({
                          kind: 'donor',
                          targetId: donor.donorId,
                          targetLabel: `${donor.fullName} (${donor.bloodGroup})`,
                          donorAction: 'suspended',
                        });
                        setReasonText('');
                        setReasonError('');
                      }}
                      className="px-3 py-2 min-h-[38px] rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <UserX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Suspend</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReasonAction({
                          kind: 'donor',
                          targetId: donor.donorId,
                          targetLabel: `${donor.fullName} (${donor.bloodGroup})`,
                          donorAction: 'removed',
                        });
                        setReasonText('');
                        setReasonError('');
                      }}
                      className="px-3 py-2 min-h-[38px] rounded-lg border border-red-200 dark:border-[#E11D48]/40 text-[#E11D48] dark:text-[#FB7185] hover:bg-red-50 dark:hover:bg-[#E11D48]/15 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SECTION-WISE FEEDBACK REVIEW */}
      {activeTab === 'feedback' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100">
              Review Patient Feedback by Section
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${overview?.feedbackCounts.total ?? 0})` },
                  {
                    id: 'hospital',
                    label: `Hospital & Booking (${overview?.feedbackCounts.hospital ?? 0})`,
                  },
                  { id: 'blood', label: `Blood (${overview?.feedbackCounts.blood ?? 0})` },
                  {
                    id: 'ambulance',
                    label: `Ambulance (${overview?.feedbackCounts.ambulance ?? 0})`,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFeedbackFilter(item.id)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                    feedbackFilter === item.id
                      ? 'bg-[#0D9488] text-white'
                      : 'bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {feedbackList.length === 0 ? (
            <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-600 dark:text-slate-400">
              No feedback entries recorded for this section yet.
            </div>
          ) : (
            <div className="space-y-3">
              {feedbackList.map((entry) => (
                <article
                  key={entry.id}
                  className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span
                        className={
                          entry.section === 'ambulance'
                            ? 'text-[#E11D48] dark:text-[#FB7185]'
                            : entry.section === 'blood'
                              ? 'text-[#F43F5E] dark:text-[#FDA4AF]'
                              : 'text-[#0F766E] dark:text-[#5EEAD4]'
                        }
                      >
                        {entry.section === 'ambulance'
                          ? 'Ambulance Service'
                          : entry.section === 'blood'
                            ? 'Blood Donation & Stock'
                            : 'Hospital & Booking'}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{entry.category}</span>
                      {entry.referenceLabel && (
                        <>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <span className="font-mono text-slate-600 dark:text-slate-400">{entry.referenceLabel}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 font-mono text-xs font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                      <span>{entry.rating}/5</span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">{entry.comment}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Reported by: {entry.reporterName || 'Anonymous Patient'} ·{' '}
                      {new Date(entry.createdAt).toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab(
                          entry.section === 'ambulance'
                            ? 'ambulances'
                            : entry.section === 'blood'
                              ? 'donors'
                              : 'hospitals'
                        )
                      }
                      className="font-semibold text-[#0F766E] dark:text-[#5EEAD4] hover:underline"
                    >
                      Inspect in{' '}
                      {entry.section === 'ambulance'
                        ? 'Ambulances'
                        : entry.section === 'blood'
                          ? 'Blood Donors'
                          : 'Hospitals'}{' '}
                      →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: AUDIT LOG */}
      {activeTab === 'audit' && (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100">
              Authority Action Audit Trail ({overview?.auditLogs.length ?? 0})
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(overview?.auditLogs ?? []).map((log) => (
              <div key={log.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#0F172A] dark:text-slate-100">
                    <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#5EEAD4] mr-2">
                      {log.action}
                    </span>
                    {log.target_label}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Reason: <strong className="font-medium text-slate-800 dark:text-slate-200">{log.reason}</strong>
                  </p>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 sm:text-right shrink-0">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">By: {log.created_by}</p>
                  <p className="font-mono tabular-nums">
                    {new Date(log.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mandatory Reason Modal for Deactivate / Remove / Suspend */}
      {reasonAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reason-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReasonAction(null);
          }}
        >
          <form
            onSubmit={handleConfirmReasonAction}
            className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl w-full max-w-md p-6 space-y-4"
          >
            <h2 id="reason-modal-title" className="text-lg font-bold text-[#0F172A] dark:text-slate-100">
              Confirm{' '}
              {reasonAction.kind === 'hospital'
                ? 'Hospital Deactivation'
                : reasonAction.kind === 'ambulance'
                  ? 'Ambulance Removal'
                  : `Donor ${reasonAction.donorAction === 'removed' ? 'Removal' : 'Suspension'}`}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Target: <strong className="text-[#0F172A] dark:text-slate-100">{reasonAction.targetLabel}</strong>
            </p>

            <div>
              <label
                htmlFor="authority-reason-input"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Mandatory Reason (recorded in Audit Log) *
              </label>
              <textarea
                id="authority-reason-input"
                rows={3}
                required
                value={reasonText}
                onChange={(e) => {
                  setReasonText(e.target.value);
                  if (reasonError) setReasonError('');
                }}
                placeholder={
                  reasonAction.kind === 'hospital'
                    ? 'e.g., Facility closed, incorrect fee info, non-compliance'
                    : reasonAction.kind === 'ambulance'
                      ? 'e.g., Vehicle breakdown, wrong contact number, reassigned'
                      : 'e.g., Fake/unresponsive contact, ineligible/health issue, policy violation'
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#E11D48] focus:outline-none"
              />
              {reasonError && (
                <p className="mt-1 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]" role="alert">
                  {reasonError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReasonAction(null)}
                className="px-4 py-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 min-h-[42px] rounded-lg bg-[#E11D48] text-white text-sm font-semibold hover:bg-[#BE123C]"
              >
                Confirm & Log Action
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
