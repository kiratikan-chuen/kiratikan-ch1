import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  ExternalLink,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Stethoscope,
  Users,
} from 'lucide-react';
import { AuthLanding } from './components/AuthLanding';
import { DashboardView } from './components/DashboardView';
import { DoctorsAppointmentsView } from './components/DoctorsAppointmentsView';
import { EmergencyPanel } from './components/EmergencyPanel';
import { GoogleSetupGuide } from './components/GoogleSetupGuide';
import { HealthLogView } from './components/HealthLogView';
import { ProfileManager } from './components/ProfileManager';
import { ReportExportView } from './components/ReportExportView';
import { DEMO_SEED_DATABASE } from './data/demoSeed';
import {
  clearInMemoryAccessToken,
  findOrCreateHealthSpreadsheet,
  getInMemoryAccessToken,
  loadHealthDatabaseFromSheets,
  saveHealthDatabaseToSheets,
  signInWithGoogleGIS,
} from './services/googleDriveSheets';
import {
  AppTab,
  Appointment,
  AuthMode,
  DeletionLog,
  Doctor,
  GoogleUserInfo,
  HealthDatabase,
  HealthLog,
  LocalEmergencyUnit,
  Profile,
  SyncStatus,
} from './types/health';

const DEMO_STORAGE_KEY = 'phr_demo_data_v1';
const CUSTOM_EMERGENCY_STORAGE_KEY = 'phr_custom_emergency_units_v1';

const EMPTY_DB: HealthDatabase = {
  profiles: [],
  healthLogs: [],
  doctors: [],
  appointments: [],
  deletionLogs: [],
};

function loadDemoDatabase(): HealthDatabase {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HealthDatabase>;
      if (Array.isArray(parsed.profiles)) {
        return {
          profiles: parsed.profiles,
          healthLogs: Array.isArray(parsed.healthLogs) ? parsed.healthLogs : [],
          doctors: Array.isArray(parsed.doctors) ? parsed.doctors : [],
          appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
          deletionLogs: Array.isArray(parsed.deletionLogs) ? parsed.deletionLogs : [],
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEMO_SEED_DATABASE;
}

function loadCustomEmergencyUnits(): LocalEmergencyUnit[] {
  try {
    const raw = localStorage.getItem(CUSTOM_EMERGENCY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export default function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('signed_out');
  const [googleUser, setGoogleUser] = useState<GoogleUserInfo | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [db, setDb] = useState<HealthDatabase>(EMPTY_DB);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({ state: 'idle' });
  const [customEmergencyUnits, setCustomEmergencyUnits] = useState<LocalEmergencyUnit[]>(
    loadCustomEmergencyUnits
  );

  // Keep demo DB synced to localStorage only when in demo mode
  useEffect(() => {
    if (authMode === 'demo') {
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
      } catch {
        // ignore quota errors
      }
    }
  }, [authMode, db]);

  const activeProfile = useMemo(
    () => db.profiles.find((p) => p.id === activeProfileId) || db.profiles[0],
    [db.profiles, activeProfileId]
  );

  const handleSaveCustomEmergencyUnits = (units: LocalEmergencyUnit[]) => {
    setCustomEmergencyUnits(units);
    try {
      localStorage.setItem(CUSTOM_EMERGENCY_STORAGE_KEY, JSON.stringify(units));
    } catch {
      // ignore
    }
  };

  const handleGoogleSignIn = async (clientId: string) => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const { accessToken, user } = await signInWithGoogleGIS(clientId);
      setGoogleUser(user);
      setSyncStatus({ state: 'syncing', message: 'กำลังค้นหาหรือสร้าง Google Sheet...' });

      const { spreadsheetId, spreadsheetUrl } = await findOrCreateHealthSpreadsheet(accessToken);
      const loadedDb = await loadHealthDatabaseFromSheets(accessToken, spreadsheetId);

      setDb(loadedDb);
      setActiveProfileId(loadedDb.profiles[0]?.id || '');
      setAuthMode('google');
      setActiveTab('dashboard');
      setSyncStatus({
        state: 'synced',
        spreadsheetId,
        spreadsheetUrl,
        lastSyncedAt: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้';
      setAuthError(msg);
      clearInMemoryAccessToken();
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleStartDemo = () => {
    const demoDb = loadDemoDatabase();
    setDb(demoDb);
    setActiveProfileId(demoDb.profiles[0]?.id || '');
    setGoogleUser(null);
    setAuthMode('demo');
    setActiveTab('dashboard');
    setSyncStatus({ state: 'idle' });
  };

  const handleSignOut = () => {
    clearInMemoryAccessToken();
    setGoogleUser(null);
    setDb(EMPTY_DB);
    setActiveProfileId('');
    setAuthMode('signed_out');
    setSyncStatus({ state: 'idle' });
    setAuthError(null);
  };

  const persistDatabaseChange = async (nextDb: HealthDatabase) => {
    setDb(nextDb);
    if (authMode !== 'google') return;

    const token = getInMemoryAccessToken();
    const spreadsheetId = syncStatus.spreadsheetId;
    if (!token || !spreadsheetId) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        message: 'Token หมดอายุ กรุณาเข้าสู่ระบบ Google ใหม่อีกครั้ง',
      }));
      return;
    }

    setSyncStatus((prev) => ({ ...prev, state: 'syncing', message: 'กำลังซิงก์เข้า Google Sheet...' }));
    try {
      await saveHealthDatabaseToSheets(token, spreadsheetId, nextDb);
      setSyncStatus((prev) => ({
        ...prev,
        state: 'synced',
        lastSyncedAt: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        message: undefined,
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ซิงก์ข้อมูลไม่สำเร็จ';
      if (message === 'UNAUTHORIZED_401') {
        setAuthError('เซสชัน Google หมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
        setAuthMode('signed_out');
      } else {
        setSyncStatus((prev) => ({ ...prev, state: 'error', message }));
      }
    }
  };

  const handleRefreshFromSheets = async () => {
    if (authMode !== 'google' || !syncStatus.spreadsheetId) return;
    const token = getInMemoryAccessToken();
    if (!token) {
      setAuthError('เซสชัน Google หมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
      setAuthMode('signed_out');
      return;
    }

    setSyncStatus((prev) => ({ ...prev, state: 'syncing', message: 'กำลังโหลดข้อมูลล่าสุด...' }));
    try {
      const loaded = await loadHealthDatabaseFromSheets(token, syncStatus.spreadsheetId);
      setDb(loaded);
      if (!loaded.profiles.some((p) => p.id === activeProfileId)) {
        setActiveProfileId(loaded.profiles[0]?.id || '');
      }
      setSyncStatus((prev) => ({
        ...prev,
        state: 'synced',
        lastSyncedAt: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        message: undefined,
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ';
      if (msg === 'UNAUTHORIZED_401') {
        setAuthError('เซสชัน Google หมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
        setAuthMode('signed_out');
      } else {
        setSyncStatus((prev) => ({ ...prev, state: 'error', message: msg }));
      }
    }
  };

  // CRUD Handlers
  const handleSaveProfile = async (profile: Profile, isNew: boolean) => {
    const nextProfiles = isNew
      ? [...db.profiles, profile]
      : db.profiles.map((p) => (p.id === profile.id ? profile : p));
    const nextDb = { ...db, profiles: nextProfiles };
    setActiveProfileId(profile.id);
    await persistDatabaseChange(nextDb);
  };

  const createDeletionEvidence = (params: {
    targetType: DeletionLog['targetType'];
    targetId: string;
    targetRunNumber: string;
    targetName: string;
    reason?: string;
    snapshotSummary: string;
  }): DeletionLog => {
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return {
      id: `del-${Date.now()}-${rand}`,
      evidenceCode: `DEL-${ymd}-${rand}`,
      deletedAt: now.toISOString(),
      actor: googleUser
        ? `${googleUser.name} (${googleUser.email})`
        : 'ผู้ใช้งานโหมดทดลอง (Local Demo)',
      targetType: params.targetType,
      targetId: params.targetId,
      targetRunNumber: params.targetRunNumber,
      targetName: params.targetName,
      reason: params.reason?.trim() || 'ไม่ได้ระบุเหตุผลเพิ่มเติม',
      storageMode: authMode === 'google' ? 'Google Sheet' : 'Local Demo',
      snapshotSummary: params.snapshotSummary,
    };
  };

  const handleDeleteProfile = async (id: string, reason?: string): Promise<DeletionLog | null> => {
    const target = db.profiles.find((p) => p.id === id);
    if (!target) return null;

    const removedLogsCount = db.healthLogs.filter((l) => l.profileId === id).length;
    const removedDoctorsCount = db.doctors.filter((d) => d.profileId === id).length;
    const removedAppointmentsCount = db.appointments.filter((a) => a.profileId === id).length;

    const evidence = createDeletionEvidence({
      targetType: 'ผู้ใช้งาน (Profile)',
      targetId: target.id,
      targetRunNumber: target.runNumber,
      targetName: target.fullName,
      reason,
      snapshotSummary: `ลบโปรไฟล์ ${target.fullName} (รหัส ${target.runNumber}) พร้อมบันทึกสุขภาพ ${removedLogsCount} รายการ, แพทย์ ${removedDoctorsCount} ราย, นัดหมาย ${removedAppointmentsCount} รายการ`,
    });

    const nextProfiles = db.profiles.filter((p) => p.id !== id);
    const nextDb: HealthDatabase = {
      profiles: nextProfiles,
      healthLogs: db.healthLogs.filter((l) => l.profileId !== id),
      doctors: db.doctors.filter((d) => d.profileId !== id),
      appointments: db.appointments.filter((a) => a.profileId !== id),
      deletionLogs: [evidence, ...(db.deletionLogs || [])],
    };
    if (activeProfileId === id) {
      setActiveProfileId(nextProfiles[0]?.id || '');
    }
    await persistDatabaseChange(nextDb);
    return evidence;
  };

  const handleSaveLog = async (log: HealthLog, isNew: boolean) => {
    const nextLogs = isNew
      ? [log, ...db.healthLogs]
      : db.healthLogs.map((l) => (l.id === log.id ? log : l));
    await persistDatabaseChange({ ...db, healthLogs: nextLogs });
  };

  const handleDeleteLog = async (id: string, reason?: string) => {
    const target = db.healthLogs.find((l) => l.id === id);
    const prof = target ? db.profiles.find((p) => p.id === target.profileId) : undefined;
    const nextLogs = db.healthLogs.filter((l) => l.id !== id);
    const nextDeletionLogs = target
      ? [
          createDeletionEvidence({
            targetType: 'บันทึกค่าสุขภาพ',
            targetId: target.id,
            targetRunNumber: prof?.runNumber || '',
            targetName: `${prof?.fullName || 'ไม่ระบุบุคคล'} (${target.recordedAt})`,
            reason,
            snapshotSummary: `ความดัน ${target.systolic}/${target.diastolic} mmHg, ชีพจร ${target.heartRate} bpm`,
          }),
          ...(db.deletionLogs || []),
        ]
      : db.deletionLogs || [];
    await persistDatabaseChange({ ...db, healthLogs: nextLogs, deletionLogs: nextDeletionLogs });
  };

  const handleSaveDoctor = async (doctor: Doctor, isNew: boolean) => {
    const nextDoctors = isNew
      ? [...db.doctors, doctor]
      : db.doctors.map((d) => (d.id === doctor.id ? doctor : d));
    await persistDatabaseChange({ ...db, doctors: nextDoctors });
  };

  const handleDeleteDoctor = async (id: string, reason?: string) => {
    const target = db.doctors.find((d) => d.id === id);
    const prof = target ? db.profiles.find((p) => p.id === target.profileId) : undefined;
    const nextDoctors = db.doctors.filter((d) => d.id !== id);
    const nextDeletionLogs = target
      ? [
          createDeletionEvidence({
            targetType: 'แพทย์ผู้รักษา',
            targetId: target.id,
            targetRunNumber: prof?.runNumber || '',
            targetName: target.name,
            reason,
            snapshotSummary: `${target.specialty || 'ไม่ระบุสาขา'} · ${target.hospital || 'ไม่ระบุโรงพยาบาล'}`,
          }),
          ...(db.deletionLogs || []),
        ]
      : db.deletionLogs || [];
    await persistDatabaseChange({ ...db, doctors: nextDoctors, deletionLogs: nextDeletionLogs });
  };

  const handleSaveAppointment = async (appointment: Appointment, isNew: boolean) => {
    const nextApts = isNew
      ? [...db.appointments, appointment]
      : db.appointments.map((a) => (a.id === appointment.id ? appointment : a));
    await persistDatabaseChange({ ...db, appointments: nextApts });
  };

  const handleDeleteAppointment = async (id: string, reason?: string) => {
    const target = db.appointments.find((a) => a.id === id);
    const prof = target ? db.profiles.find((p) => p.id === target.profileId) : undefined;
    const nextApts = db.appointments.filter((a) => a.id !== id);
    const nextDeletionLogs = target
      ? [
          createDeletionEvidence({
            targetType: 'นัดหมายแพทย์',
            targetId: target.id,
            targetRunNumber: prof?.runNumber || '',
            targetName: target.topic,
            reason,
            snapshotSummary: `วันเวลานัด ${target.appointmentAt} (สถานะ: ${target.status})`,
          }),
          ...(db.deletionLogs || []),
        ]
      : db.deletionLogs || [];
    await persistDatabaseChange({
      ...db,
      appointments: nextApts,
      deletionLogs: nextDeletionLogs,
    });
  };

  if (authMode === 'signed_out') {
    return (
      <AuthLanding
        onGoogleSignIn={handleGoogleSignIn}
        onStartDemo={handleStartDemo}
        isSigningIn={isSigningIn}
        authError={authError}
      />
    );
  }

  const navItems: Array<{ id: AppTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'ภาพรวมสุขภาพ', shortLabel: 'ภาพรวม', icon: LayoutDashboard },
    { id: 'profiles', label: 'ข้อมูลบุคคล', shortLabel: 'บุคคล', icon: Users },
    { id: 'health_logs', label: 'บันทึกค่าสุขภาพ', shortLabel: 'ค่าสุขภาพ', icon: Activity },
    { id: 'doctors', label: 'แพทย์และนัดหมาย', shortLabel: 'นัดแพทย์', icon: Stethoscope },
    { id: 'report', label: 'รายงาน A4 / ส่งออก', shortLabel: 'รายงาน', icon: FileText },
    { id: 'emergency', label: 'สายด่วนฉุกเฉิน', shortLabel: 'ฉุกเฉิน', icon: ShieldAlert },
    { id: 'guide', label: 'คู่มือ Google Cloud', shortLabel: 'คู่มือ', icon: BookOpen },
  ];

  const mobileBottomItems = navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar (PC) */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-sky-100 lg:bg-white">
        <div className="p-5 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-base font-bold text-slate-900">บันทึกสุขภาพประจำตัว</div>
              <div className="truncate text-xs text-teal-700">
                {authMode === 'google' ? 'ซิงก์ Google Sheets' : 'โหมดทดลองใช้งาน'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('emergency')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-red-700"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>สายด่วนฉุกเฉิน 1669</span>
          </button>

          <nav className="space-y-1" aria-label="เมนูหลัก">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const isEmergency = item.id === 'emergency';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? isEmergency
                        ? 'bg-red-50 text-red-700 font-semibold'
                        : 'bg-sky-50 text-sky-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? isEmergency
                          ? 'text-red-600'
                          : 'text-sky-600'
                        : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Account & Footer */}
        <div className="border-t border-slate-100 p-4 space-y-3">
          {authMode === 'google' && googleUser ? (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-2.5">
                {googleUser.picture ? (
                  <img
                    src={googleUser.picture}
                    alt={googleUser.name}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">
                    {googleUser.name.slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900">
                    {googleUser.name}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">{googleUser.email}</div>
                </div>
              </div>
              {syncStatus.spreadsheetUrl && (
                <a
                  href={syncStatus.spreadsheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-sky-200 bg-white py-1.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-50"
                >
                  <span>เปิดไฟล์ Google Sheet</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              โหมดทดลอง (Local Demo) ข้อมูลเก็บเฉพาะในเครื่องนี้
            </div>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{authMode === 'google' ? 'ออกจากระบบ Google' : 'กลับหน้าเข้าสู่ระบบ'}</span>
          </button>

          <p className="text-center text-[11px] text-slate-400">
            Developed by Kiratikan Chuencham
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile Header (keeps sticky footprint minimal) */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-sky-100 bg-white/95 px-4 py-2.5 backdrop-blur-xs lg:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white">
              <HeartPulse className="h-4 w-4" />
            </div>
            <span className="truncate text-sm font-bold text-slate-900">บันทึกสุขภาพประจำตัว</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('emergency')}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>1669</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
              aria-label="ออกจากระบบ"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Demo Mode Warning Banner OR Google Sync Bar */}
        <div className="no-print border-b border-slate-200 bg-white px-4 py-2.5 sm:px-6">
          {authMode === 'demo' ? (
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-medium text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  โหมดทดลองใช้งาน (Local Demo) — ข้อมูลบันทึกเฉพาะในเบราว์เซอร์นี้ ยังไม่ซิงก์เข้า Google Sheet จนกว่าจะล็อกอิน
                </span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg bg-sky-600 px-3 py-1 font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
              >
                เข้าสู่ระบบ Google เพื่อซิงก์
              </button>
            </div>
          ) : (
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-teal-800">
                  Google Sheet: ฐานข้อมูล_บันทึกสุขภาพประจำตัว
                </span>
                {syncStatus.state === 'syncing' && (
                  <span className="text-sky-700">· {syncStatus.message || 'กำลังซิงก์...'}</span>
                )}
                {syncStatus.state === 'synced' && syncStatus.lastSyncedAt && (
                  <span className="text-slate-500">
                    · ซิงก์ล่าสุด {syncStatus.lastSyncedAt} น.
                  </span>
                )}
                {syncStatus.state === 'error' && (
                  <span className="font-semibold text-red-600">· {syncStatus.message}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRefreshFromSheets}
                  disabled={syncStatus.state === 'syncing'}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncStatus.state === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  <span>รีเฟรชข้อมูล</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('guide')}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
                >
                  คู่มือ
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              profiles={db.profiles}
              activeProfile={activeProfile}
              onSelectProfile={setActiveProfileId}
              healthLogs={db.healthLogs}
              doctors={db.doctors}
              appointments={db.appointments}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'profiles' && (
            <ProfileManager
              profiles={db.profiles}
              activeProfileId={activeProfile?.id || ''}
              onSelectProfile={setActiveProfileId}
              onSaveProfile={handleSaveProfile}
              onDeleteProfile={handleDeleteProfile}
              deletionLogs={db.deletionLogs || []}
              customEmergencyUnits={customEmergencyUnits}
              onGoToEmergency={() => setActiveTab('emergency')}
              isGoogleMode={authMode === 'google'}
            />
          )}

          {activeTab === 'health_logs' && (
            <HealthLogView
              profiles={db.profiles}
              activeProfileId={activeProfile?.id || ''}
              onSelectProfile={setActiveProfileId}
              healthLogs={db.healthLogs}
              onSaveLog={handleSaveLog}
              onDeleteLog={handleDeleteLog}
              isGoogleMode={authMode === 'google'}
            />
          )}

          {activeTab === 'doctors' && (
            <DoctorsAppointmentsView
              profiles={db.profiles}
              activeProfileId={activeProfile?.id || ''}
              onSelectProfile={setActiveProfileId}
              doctors={db.doctors}
              appointments={db.appointments}
              onSaveDoctor={handleSaveDoctor}
              onDeleteDoctor={handleDeleteDoctor}
              onSaveAppointment={handleSaveAppointment}
              onDeleteAppointment={handleDeleteAppointment}
              isGoogleMode={authMode === 'google'}
            />
          )}

          {activeTab === 'report' && (
            <ReportExportView
              profiles={db.profiles}
              activeProfileId={activeProfile?.id || ''}
              onSelectProfile={setActiveProfileId}
              healthLogs={db.healthLogs}
              doctors={db.doctors}
              appointments={db.appointments}
            />
          )}

          {activeTab === 'emergency' && (
            <EmergencyPanel
              activeProfile={activeProfile}
              customUnits={customEmergencyUnits}
              onSaveCustomUnits={handleSaveCustomEmergencyUnits}
            />
          )}

          {activeTab === 'guide' && <GoogleSetupGuide />}
        </main>

        {/* Footer Credit */}
        <footer className="no-print border-t border-slate-200 bg-white px-4 py-4 pb-20 text-center text-xs text-slate-500 lg:pb-4">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span>บันทึกสุขภาพประจำตัว · ข้อมูลเก็บเฉพาะบนอุปกรณ์และ Google Drive ของคุณเอง</span>
            <span className="font-medium text-slate-700">Developed by Kiratikan Chuencham</span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-sky-100 bg-white/95 backdrop-blur-xs lg:hidden"
        aria-label="เมนูด่วนมือถือ"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                isActive ? 'text-sky-600 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
