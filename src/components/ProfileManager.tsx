import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  FileCheck2,
  Hospital,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  buildGoogleMapsHospitalSearchUrl,
  formatHospitalSearchQuery,
  getHospitalSuggestionsByAddress,
  HospitalSuggestion,
} from '../data/hospitalSuggestions';
import { BUILTIN_LOCAL_EMERGENCY_UNITS, THAI_PROVINCES } from '../data/thailandEmergency';
import { BloodGroup, DeletionLog, LocalEmergencyUnit, Profile } from '../types/health';
import {
  calculateAge,
  calculateBmi,
  formatThaiDateTime,
  generateNextRunNumber,
} from '../utils/healthCalculations';
import { ConfirmDialog } from './ConfirmDialog';
import {
  DeletionEvidencePanel,
  formatDeletionEvidenceReceipt,
} from './DeletionEvidencePanel';

interface ProfileManagerProps {
  profiles: Profile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: Profile, isNew: boolean) => Promise<void>;
  onDeleteProfile: (id: string, reason?: string) => Promise<DeletionLog | null>;
  deletionLogs: DeletionLog[];
  customEmergencyUnits: LocalEmergencyUnit[];
  onGoToEmergency: () => void;
  isGoogleMode: boolean;
}

const BLOOD_GROUPS: BloodGroup[] = [
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O',
  'A',
  'B',
  'AB',
  'ไม่ทราบ',
];

function createEmptyProfile(nextRunNumber: string): Profile {
  return {
    id: `prof-${Date.now()}`,
    runNumber: nextRunNumber,
    fullName: '',
    birthDate: '',
    phone: '',
    bloodGroup: 'ไม่ทราบ',
    heightCm: 0,
    weightKg: 0,
    chronicDiseases: '',
    regularMedications: '',
    drugAllergies: '',
    foodAllergies: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    address: {
      houseNo: '',
      moo: '',
      subdistrict: '',
      district: '',
      province: 'กรุงเทพมหานคร',
      postalCode: '',
    },
    primaryHospital: '',
    updatedAt: new Date().toISOString(),
  };
}

export const ProfileManager: React.FC<ProfileManagerProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onSaveProfile,
  onDeleteProfile,
  deletionLogs,
  customEmergencyUnits,
  onGoToEmergency,
  isGoogleMode,
}) => {
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const [formMode, setFormMode] = useState<'view' | 'create' | 'edit'>(
    profiles.length === 0 ? 'create' : 'view'
  );
  const [draft, setDraft] = useState<Profile>(() =>
    createEmptyProfile(generateNextRunNumber(profiles))
  );
  const [pendingConfirmSave, setPendingConfirmSave] = useState(false);
  const [pendingDeleteProfile, setPendingDeleteProfile] = useState<Profile | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [lastDeletionEvidence, setLastDeletionEvidence] = useState<DeletionLog | null>(null);
  const [copiedBannerReceipt, setCopiedBannerReceipt] = useState(false);
  const [customMapsKeyword, setCustomMapsKeyword] = useState('');
  const [pendingHospitalUpdate, setPendingHospitalUpdate] = useState<{
    targetMode: 'draft' | 'profile';
    suggestion: HospitalSuggestion;
  } | null>(null);
  const [showViewHospitalSuggestions, setShowViewHospitalSuggestions] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const liveAge = useMemo(() => calculateAge(draft.birthDate), [draft.birthDate]);
  const liveBmi = useMemo(
    () => calculateBmi(draft.heightCm, draft.weightKg),
    [draft.heightCm, draft.weightKg]
  );

  const activeAge = useMemo(
    () => (activeProfile ? calculateAge(activeProfile.birthDate) : null),
    [activeProfile]
  );
  const activeBmi = useMemo(
    () => (activeProfile ? calculateBmi(activeProfile.heightCm, activeProfile.weightKg) : null),
    [activeProfile]
  );

  const matchedEmergencyUnits = useMemo(() => {
    if (!activeProfile) return [];
    const merged = [...customEmergencyUnits, ...BUILTIN_LOCAL_EMERGENCY_UNITS];
    const prov = activeProfile.address.province;
    const dist = activeProfile.address.district.trim().toLowerCase();
    return merged
      .filter((u) => u.province === prov)
      .sort((a, b) => {
        const aMatch = dist && a.district.toLowerCase().includes(dist) ? 1 : 0;
        const bMatch = dist && b.district.toLowerCase().includes(dist) ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, 3);
  }, [activeProfile, customEmergencyUnits]);

  const draftHospitalMatches = useMemo(
    () =>
      getHospitalSuggestionsByAddress(
        draft.address.province,
        draft.address.district
      ),
    [draft.address.province, draft.address.district]
  );

  const activeHospitalMatches = useMemo(
    () =>
      activeProfile
        ? getHospitalSuggestionsByAddress(
            activeProfile.address.province,
            activeProfile.address.district
          )
        : { exactDistrictMatches: [], provinceMatches: [], allMatches: [] },
    [activeProfile]
  );

  const handleOpenCreate = () => {
    setDraft(createEmptyProfile(generateNextRunNumber(profiles)));
    setFormMode('create');
  };

  const handleOpenEdit = (prof: Profile) => {
    setDraft({
      ...prof,
      primaryHospital: prof.primaryHospital || '',
      address: { ...prof.address },
    });
    setFormMode('edit');
  };

  const handleSelectSuggestionInDraft = (suggestion: HospitalSuggestion) => {
    const existing = (draft.primaryHospital || '').trim();
    if (existing && existing !== suggestion.name) {
      setPendingHospitalUpdate({ targetMode: 'draft', suggestion });
      return;
    }
    setDraft((prev) => ({ ...prev, primaryHospital: suggestion.name }));
  };

  const handleApplySuggestionToActiveProfile = (suggestion: HospitalSuggestion) => {
    if (!activeProfile) return;
    setPendingHospitalUpdate({ targetMode: 'profile', suggestion });
  };

  const executeHospitalUpdate = async () => {
    if (!pendingHospitalUpdate) return;
    const { targetMode, suggestion } = pendingHospitalUpdate;
    setPendingHospitalUpdate(null);

    if (targetMode === 'draft') {
      setDraft((prev) => ({ ...prev, primaryHospital: suggestion.name }));
      return;
    }

    if (targetMode === 'profile' && activeProfile) {
      setIsSaving(true);
      try {
        await onSaveProfile(
          {
            ...activeProfile,
            primaryHospital: suggestion.name,
            updatedAt: new Date().toISOString(),
          },
          false
        );
        setShowViewHospitalSuggestions(false);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.fullName.trim()) return;
    if (isGoogleMode) {
      setPendingConfirmSave(true);
    } else {
      executeSave();
    }
  };

  const executeSave = async () => {
    setPendingConfirmSave(false);
    setIsSaving(true);
    try {
      const toSave: Profile = {
        ...draft,
        fullName: draft.fullName.trim(),
        updatedAt: new Date().toISOString(),
      };
      await onSaveProfile(toSave, formMode === 'create');
      setFormMode('view');
    } finally {
      setIsSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!pendingDeleteProfile) return;
    const id = pendingDeleteProfile.id;
    const reason = deleteReason;
    setPendingDeleteProfile(null);
    setDeleteReason('');
    const evidence = await onDeleteProfile(id, reason);
    if (evidence) {
      setLastDeletionEvidence(evidence);
    }
    if (profiles.length <= 1) {
      setDraft(createEmptyProfile(generateNextRunNumber([])));
      setFormMode('create');
    } else {
      setFormMode('view');
    }
  };

  const handleCopyBannerEvidence = async () => {
    if (!lastDeletionEvidence) return;
    try {
      await navigator.clipboard.writeText(formatDeletionEvidenceReceipt(lastDeletionEvidence));
      setCopiedBannerReceipt(true);
      setTimeout(() => setCopiedBannerReceipt(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Profile Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">ข้อมูลบุคคลประจำตัว</h2>
          <p className="text-sm text-slate-500">
            เพิ่มหรือลบผู้ใช้งาน จัดการรหัสบุคคล 6 หลัก ประวัติแพ้ยา ที่อยู่ และหลักฐานการลบข้อมูล
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('deletion-evidence-section')
                ?.scrollIntoView({ behavior: 'smooth' })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <FileCheck2 className="h-4 w-4 text-sky-600" />
            <span className="tabular-nums">หลักฐานการลบ ({deletionLogs.length})</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4" />
            <span>เพิ่มผู้ใช้งานใหม่</span>
          </button>
        </div>
      </div>

      {/* Recorded Deletion Evidence Confirmation Banner */}
      {lastDeletionEvidence && (
        <div className="rounded-2xl border border-teal-300 bg-teal-50/80 p-4 text-sm text-teal-950">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-teal-900">
                <FileCheck2 className="h-4 w-4 text-teal-700" />
                <span>บันทึกหลักฐานการลบข้อมูลเรียบร้อยแล้ว</span>
              </div>
              <p className="text-xs text-slate-700">
                รหัสหลักฐาน:{' '}
                <span className="font-mono font-bold text-sky-800 tabular-nums">
                  {lastDeletionEvidence.evidenceCode}
                </span>{' '}
                &middot; ผู้ที่ถูกลบ: <strong>{lastDeletionEvidence.targetName}</strong> (รหัส{' '}
                {lastDeletionEvidence.targetRunNumber}) &middot; เวลา{' '}
                <span className="font-mono tabular-nums">
                  {formatThaiDateTime(lastDeletionEvidence.deletedAt)}
                </span>
              </p>
              <p className="text-xs text-slate-600">
                เหตุผล: {lastDeletionEvidence.reason} &middot; {lastDeletionEvidence.snapshotSummary}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyBannerEvidence}
                className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                {copiedBannerReceipt ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>คัดลอกแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>คัดลอกใบรับรอง</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLastDeletionEvidence(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-white"
                aria-label="ปิดแถบแจ้งเตือน"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profiles Horizontal Cards */}
      {profiles.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((p) => {
            const isSelected = p.id === activeProfile?.id && formMode === 'view';
            const age = calculateAge(p.birthDate);
            return (
              <div
                key={p.id}
                className={`flex items-start justify-between gap-2 rounded-2xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/70'
                    : 'border-slate-200 bg-white hover:border-sky-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectProfile(p.id);
                    setFormMode('view');
                  }}
                  className="min-w-0 flex-1 text-left space-y-1"
                >
                  <div className="flex items-center gap-2 font-mono text-xs font-semibold text-sky-700 tabular-nums">
                    <span>รหัส {p.runNumber}</span>
                    {isSelected && <CheckCircle2 className="h-4 w-4 text-sky-600" />}
                  </div>
                  <div className="truncate text-base font-semibold text-slate-900">
                    {p.fullName}
                  </div>
                  <div className="text-xs text-slate-500">
                    {age ? age.label : 'ยังไม่ระบุวันเกิด'} &middot; กรุ๊ปเลือด {p.bloodGroup}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteReason('');
                    setPendingDeleteProfile(p);
                  }}
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  title={`ลบผู้ใช้งาน ${p.fullName}`}
                  aria-label={`ลบผู้ใช้งาน ${p.fullName}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Form */}
      {(formMode === 'create' || formMode === 'edit') && (
        <form
          onSubmit={handleFormSubmit}
          className="rounded-2xl border border-sky-200 bg-white p-5 sm:p-6 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                {formMode === 'create' ? 'ลงทะเบียนบุคคลใหม่' : `แก้ไขข้อมูล: ${draft.fullName}`}
              </h3>
              <p className="text-xs text-slate-500">
                รหัสบุคคลอัตโนมัติ:{' '}
                <span className="font-mono font-semibold text-sky-700 tabular-nums">
                  {draft.runNumber}
                </span>
              </p>
            </div>
            {profiles.length > 0 && (
              <button
                type="button"
                onClick={() => setFormMode('view')}
                className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
            )}
          </div>

          {/* Basic Info */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                รหัสบุคคล (6 หลัก)
              </label>
              <input
                type="text"
                readOnly
                value={draft.runNumber}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-semibold text-slate-700 tabular-nums"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                ชื่อ - นามสกุล *
              </label>
              <input
                type="text"
                required
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                placeholder="เช่น กิรติกานต์ ชื่นแช่ม"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">กรุ๊ปเลือด</label>
              <select
                value={draft.bloodGroup}
                onChange={(e) => setDraft({ ...draft, bloodGroup: e.target.value as BloodGroup })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                วัน/เดือน/ปีเกิด
              </label>
              <input
                type="date"
                value={draft.birthDate}
                onChange={(e) => setDraft({ ...draft, birthDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
              {liveAge && (
                <p className="mt-1 text-xs font-medium text-teal-700">อายุ: {liveAge.label}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                เบอร์โทรศัพท์ส่วนตัว
              </label>
              <input
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                placeholder="08X-XXX-XXXX"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ส่วนสูง (ซม.)</label>
              <input
                type="number"
                min={0}
                max={250}
                step="0.1"
                value={draft.heightCm || ''}
                onChange={(e) => setDraft({ ...draft, heightCm: Number(e.target.value) || 0 })}
                placeholder="170"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">น้ำหนัก (กก.)</label>
              <input
                type="number"
                min={0}
                max={300}
                step="0.1"
                value={draft.weightKg || ''}
                onChange={(e) => setDraft({ ...draft, weightKg: Number(e.target.value) || 0 })}
                placeholder="65"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          {liveBmi && (
            <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-3.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-900">
                  ดัชนีมวลกาย (BMI):{' '}
                  <span className="font-mono text-teal-800 tabular-nums">{liveBmi.bmi}</span>
                </span>
                <span aria-hidden="true">&middot;</span>
                <span className="font-semibold text-teal-900">{liveBmi.category}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{liveBmi.advice}</p>
            </div>
          )}

          {/* Medical Background */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">โรคประจำตัว</label>
              <textarea
                rows={2}
                value={draft.chronicDiseases}
                onChange={(e) => setDraft({ ...draft, chronicDiseases: e.target.value })}
                placeholder="ระบุโรคประจำตัว (หากไม่มีใส่ -)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                ยาที่รับประทานประจำ
              </label>
              <textarea
                rows={2}
                value={draft.regularMedications}
                onChange={(e) => setDraft({ ...draft, regularMedications: e.target.value })}
                placeholder="ระบุชื่อยาและขนาดรับประทาน"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-red-700">
                ประวัติการแพ้ยา
              </label>
              <input
                type="text"
                value={draft.drugAllergies}
                onChange={(e) => setDraft({ ...draft, drugAllergies: e.target.value })}
                placeholder="เช่น Penicillin, Aspirin หรือ ไม่มี"
                className="w-full rounded-xl border border-red-200 bg-white px-3 py-2 text-sm focus:border-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-amber-800">
                ประวัติการแพ้อาหาร
              </label>
              <input
                type="text"
                value={draft.foodAllergies}
                onChange={(e) => setDraft({ ...draft, foodAllergies: e.target.value })}
                placeholder="เช่น อาหารทะเล, ถั่วลิสง หรือ ไม่มี"
                className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <h4 className="text-sm font-semibold text-slate-900">ผู้ติดต่อฉุกเฉิน</h4>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  ชื่อญาติ / ผู้ติดต่อ
                </label>
                <input
                  type="text"
                  value={draft.emergencyContactName}
                  onChange={(e) => setDraft({ ...draft, emergencyContactName: e.target.value })}
                  placeholder="ชื่อ-นามสกุล"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">ความสัมพันธ์</label>
                <input
                  type="text"
                  value={draft.emergencyContactRelation}
                  onChange={(e) =>
                    setDraft({ ...draft, emergencyContactRelation: e.target.value })
                  }
                  placeholder="เช่น คู่สมรส, บุตร, มารดา"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  เบอร์โทรฉุกเฉิน
                </label>
                <input
                  type="tel"
                  value={draft.emergencyContactPhone}
                  onChange={(e) => setDraft({ ...draft, emergencyContactPhone: e.target.value })}
                  placeholder="08X-XXX-XXXX"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>
          </div>

          {/* Thai Address */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <h4 className="text-sm font-semibold text-slate-900">
              ที่อยู่ตามทะเบียน / ที่พักปัจจุบัน (ใช้เชื่อมโยงสายด่วนฉุกเฉินในพื้นที่)
            </h4>
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">บ้านเลขที่</label>
                <input
                  type="text"
                  value={draft.address.houseNo}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      address: { ...draft.address, houseNo: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">หมู่ที่</label>
                <input
                  type="text"
                  value={draft.address.moo}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      address: { ...draft.address, moo: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">แขวง / ตำบล</label>
                <input
                  type="text"
                  value={draft.address.subdistrict}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      address: { ...draft.address, subdistrict: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">เขต / อำเภอ</label>
                <input
                  type="text"
                  value={draft.address.district}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      address: { ...draft.address, district: e.target.value },
                    })
                  }
                  placeholder="เช่น บางกอกน้อย"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">จังหวัด</label>
                <select
                  value={draft.address.province}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      address: { ...draft.address, province: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {THAI_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  รหัสไปรษณีย์
                </label>
                <input
                  type="text"
                  maxLength={5}
                  value={draft.address.postalCode}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      address: { ...draft.address, postalCode: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Primary Hospital / Caregiver + Address-Based Suggestions (never auto-overwrites) */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="primary-hospital-input"
                className="text-sm font-semibold text-slate-900"
              >
                โรงพยาบาลประจำตัว / แพทย์ผู้ดูแล
              </label>
              <span className="text-xs text-slate-500">
                พิมพ์ระบุเองได้อย่างอิสระ หรือเลือกจากคำแนะนำตามที่อยู่ด้านล่าง (ระบบจะไม่ทับข้อมูลเดิมอัตโนมัติ)
              </span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                id="primary-hospital-input"
                type="text"
                value={draft.primaryHospital || ''}
                onChange={(e) => setDraft({ ...draft, primaryHospital: e.target.value })}
                placeholder="เช่น โรงพยาบาลศิริราช (นพ. กิตติพงษ์) หรือระบุชื่อโรงพยาบาล/คลินิกเอง"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
              />
              <a
                href={buildGoogleMapsHospitalSearchUrl(draft.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 whitespace-nowrap"
              >
                <MapPin className="h-4 w-4" />
                <span>ค้นหาโรงพยาบาลใกล้บ้าน (Google Maps)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <p className="text-[11px] text-slate-500">
              คำค้นหา Google Maps ตามที่อยู่:{' '}
              <span className="font-medium text-teal-800">
                {formatHospitalSearchQuery(draft.address)}
              </span>
            </p>

            <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-900">
                  <Hospital className="h-4 w-4 text-sky-600" />
                  <span>
                    คำแนะนำโรงพยาบาลตามที่อยู่ ({draft.address.district ? `${draft.address.district}, ` : ''}
                    {draft.address.province})
                  </span>
                </div>
                {draft.primaryHospital?.trim() && (
                  <span className="text-[11px] font-medium text-teal-800">
                    คงข้อมูลเดิมไว้: {draft.primaryHospital}
                  </span>
                )}
              </div>

              {draftHospitalMatches.allMatches.length === 0 ? (
                <p className="text-xs text-slate-600">
                  ยังไม่พบข้อมูลโรงพยาบาลแนะนำเฉพาะสำหรับพื้นที่นี้ในฐานข้อมูลอ้างอิง คุณสามารถพิมพ์ระบุชื่อโรงพยาบาลประจำตัวหรือแพทย์ผู้ดูแลเองในช่องด้านบนได้โดยตรง
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {draftHospitalMatches.allMatches.slice(0, 6).map((h) => {
                    const isExactDistrict = draftHospitalMatches.exactDistrictMatches.some(
                      (m) => m.id === h.id
                    );
                    return (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-sky-100 bg-white px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-slate-900">{h.name}</div>
                          <div className="truncate text-[11px] text-slate-500">
                            {h.type} &middot; {isExactDistrict ? `เขต/อ. ${h.district}` : h.province}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectSuggestionInDraft(h)}
                          className="shrink-0 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 whitespace-nowrap"
                        >
                          {draft.primaryHospital?.trim() ? 'ใช้ค่านี้' : 'เลือก'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            {profiles.length > 0 && (
              <button
                type="button"
                onClick={() => setFormMode('view')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลบุคคล'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Active Profile Detail View */}
      {formMode === 'view' && activeProfile && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="font-mono text-xs font-semibold text-sky-700 tabular-nums">
                  รหัสประจำตัว {activeProfile.runNumber}
                </div>
                <h3 className="mt-1 text-2xl font-bold text-slate-900">
                  {activeProfile.fullName}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  อายุ {activeAge ? activeAge.label : '-'} &middot; กรุ๊ปเลือด{' '}
                  {activeProfile.bloodGroup} &middot; โทร{' '}
                  <span className="font-mono tabular-nums">{activeProfile.phone || '-'}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(activeProfile)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>แก้ไขข้อมูล</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteReason('');
                    setPendingDeleteProfile(activeProfile);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>ลบผู้ใช้งาน</span>
                </button>
              </div>
            </div>

            {/* Body metrics & BMI */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">ส่วนสูง / น้ำหนัก</div>
                <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {activeProfile.heightCm || '-'} ซม. / {activeProfile.weightKg || '-'} กก.
                </div>
              </div>
              <div className="rounded-xl bg-teal-50/70 p-3.5 sm:col-span-2">
                <div className="text-xs text-teal-800">ดัชนีมวลกาย (BMI)</div>
                {activeBmi ? (
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-lg font-bold text-teal-900 tabular-nums">
                      {activeBmi.bmi}
                    </span>
                    <span className="text-sm font-semibold text-teal-800">
                      ({activeBmi.category})
                    </span>
                  </div>
                ) : (
                  <div className="mt-1 text-sm text-slate-400">กรุณาระบุส่วนสูงและน้ำหนักเพื่อคำนวณ</div>
                )}
              </div>
            </div>

            {/* Allergies & Conditions */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-red-100 bg-red-50/40 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-red-800">
                  <AlertCircle className="h-4 w-4" />
                  <span>ประวัติการแพ้ยา</span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-slate-900">
                  {activeProfile.drugAllergies || 'ไม่มีข้อมูลการแพ้ยา'}
                </p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <AlertCircle className="h-4 w-4" />
                  <span>ประวัติการแพ้อาหาร</span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-slate-900">
                  {activeProfile.foodAllergies || 'ไม่มีข้อมูลการแพ้อาหาร'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="text-xs font-semibold text-slate-600">โรคประจำตัว</div>
                <p className="mt-1.5 text-sm text-slate-900">
                  {activeProfile.chronicDiseases || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="text-xs font-semibold text-slate-600">ยาที่รับประทานประจำ</div>
                <p className="mt-1.5 text-sm text-slate-900">
                  {activeProfile.regularMedications || '-'}
                </p>
              </div>
            </div>

            {/* Registered Address & Primary Hospital */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-sky-600" />
                  <span>ที่อยู่ที่ลงทะเบียน</span>
                </div>
                <p className="mt-1 text-slate-800">
                  เลขที่ {activeProfile.address.houseNo || '-'}{' '}
                  {activeProfile.address.moo ? `หมู่ ${activeProfile.address.moo}` : ''}{' '}
                  แขวง/ตำบล {activeProfile.address.subdistrict || '-'}{' '}
                  เขต/อำเภอ {activeProfile.address.district || '-'}{' '}
                  จังหวัด {activeProfile.address.province || '-'}{' '}
                  {activeProfile.address.postalCode}
                </p>
              </div>

              <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4 text-sm space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-900">
                    <Building2 className="h-3.5 w-3.5 text-sky-600" />
                    <span>โรงพยาบาลประจำตัว / แพทย์ผู้ดูแล</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowViewHospitalSuggestions((s) => !s)}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 whitespace-nowrap"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>
                      {activeProfile.primaryHospital?.trim()
                        ? 'อัปเดตคำแนะนำตามที่อยู่'
                        : 'ดูคำแนะนำตามที่อยู่'}
                    </span>
                  </button>
                </div>
                <p className="font-medium text-slate-900">
                  {activeProfile.primaryHospital?.trim() || 'ยังไม่ได้ระบุ (กดแก้ไขเพื่อกรอกเอง หรือดูคำแนะนำตามที่อยู่)'}
                </p>
                <div className="space-y-2 border-t border-sky-100 pt-2.5">
                  <label
                    htmlFor="maps-hospital-search-box"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    ช่องค้นหาโรงพยาบาลบน Google Maps (ปรับคำค้นหาเองได้)
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="maps-hospital-search-box"
                        type="text"
                        value={customMapsKeyword}
                        onChange={(e) => setCustomMapsKeyword(e.target.value)}
                        placeholder={formatHospitalSearchQuery(activeProfile.address)}
                        className="w-full rounded-xl border border-sky-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                    <a
                      href={
                        customMapsKeyword.trim()
                          ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              customMapsKeyword.trim()
                            )}`
                          : buildGoogleMapsHospitalSearchUrl(activeProfile.address)
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-700 whitespace-nowrap"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>ค้นหาโรงพยาบาลใกล้บ้าน (Google Maps)</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Separate Non-Destructive Hospital Recommendation Banner */}
            {(showViewHospitalSuggestions || !activeProfile.primaryHospital?.trim()) && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-teal-950">
                      คำแนะนำโรงพยาบาลและหน่วยบริการตามที่อยู่ ({activeProfile.address.district ? `${activeProfile.address.district}, ` : ''}
                      {activeProfile.address.province})
                    </h4>
                    <p className="text-xs text-slate-600">
                      {activeProfile.primaryHospital?.trim()
                        ? 'ข้อมูลโรงพยาบาลเดิมของคุณยังคงปลอดภัย — หากต้องการเปลี่ยน ระบบจะให้กดยืนยันก่อนอัปเดตทุกครั้ง'
                        : 'เลือกจากโรงพยาบาลรัฐ/ศูนย์บริการสาธารณสุขในพื้นที่ หรือกดแก้ไขข้อมูลเพื่อพิมพ์ระบุชื่อเอง'}
                    </p>
                  </div>
                  {showViewHospitalSuggestions && (
                    <button
                      type="button"
                      onClick={() => setShowViewHospitalSuggestions(false)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      ซ่อนคำแนะนำ
                    </button>
                  )}
                </div>

                {activeHospitalMatches.allMatches.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-teal-200 bg-white p-3.5 text-xs text-slate-600">
                    ยังไม่พบข้อมูลโรงพยาบาลแนะนำเฉพาะสำหรับพื้นที่{' '}
                    <strong>
                      {activeProfile.address.district ? `${activeProfile.address.district}, ` : ''}
                      {activeProfile.address.province}
                    </strong>{' '}
                    ในตารางอ้างอิง คุณสามารถกดปุ่ม &ldquo;แก้ไขข้อมูล&rdquo; เพื่อกรอกชื่อโรงพยาบาลหรือแพทย์ผู้ดูแลเองได้โดยอิสระ
                  </div>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {activeHospitalMatches.allMatches.slice(0, 6).map((h) => {
                      const isExact = activeHospitalMatches.exactDistrictMatches.some(
                        (m) => m.id === h.id
                      );
                      return (
                        <div
                          key={h.id}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-teal-100 bg-white p-3"
                        >
                          <div className="space-y-0.5">
                            <div className="text-xs font-semibold text-slate-900">{h.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {h.type} &middot; {isExact ? `เขต/อ. ${h.district} (ตรงพื้นที่)` : `จ.${h.province}`}
                            </div>
                            {h.note && <div className="text-[11px] text-slate-400">{h.note}</div>}
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <a
                              href={`tel:${h.phone}`}
                              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-sky-700 hover:underline tabular-nums"
                            >
                              <Phone className="h-3 w-3" />
                              <span>{h.phone}</span>
                            </a>
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleApplySuggestionToActiveProfile(h)}
                              className="rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap"
                            >
                              {activeProfile.primaryHospital?.trim()
                                ? 'อัปเดตคำแนะนำตามที่อยู่'
                                : 'เลือกใช้โรงพยาบาลนี้'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Emergency Card matched to Address */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 space-y-4">
              <div className="flex items-center gap-2 text-red-900">
                <ShieldAlert className="h-5 w-5 text-red-600" />
                <h4 className="text-base font-bold">สายด่วนฉุกเฉินในพื้นที่</h4>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {['1669', '191', '1666'].map((num) => (
                  <a
                    key={num}
                    href={`tel:${num}`}
                    className="flex flex-col items-center justify-center rounded-xl bg-red-600 py-2.5 text-white hover:bg-red-700"
                  >
                    <span className="font-mono text-base font-bold tabular-nums">{num}</span>
                    <span className="text-[11px] text-red-100">
                      {num === '1669' ? 'กู้ชีพ' : num === '191' ? 'ตำรวจ' : 'ฉุกเฉิน'}
                    </span>
                  </a>
                ))}
              </div>

              {activeProfile.emergencyContactPhone && (
                <div className="rounded-xl border border-red-200 bg-white p-3">
                  <div className="text-xs text-slate-500">
                    ผู้ติดต่อฉุกเฉิน ({activeProfile.emergencyContactRelation || 'ญาติ'})
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">
                    {activeProfile.emergencyContactName}
                  </div>
                  <a
                    href={`tel:${activeProfile.emergencyContactPhone}`}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 py-1.5 font-mono text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{activeProfile.emergencyContactPhone}</span>
                  </a>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-xs font-semibold text-red-900">
                  หน่วยงานในจังหวัด {activeProfile.address.province}
                </div>
                {matchedEmergencyUnits.length === 0 ? (
                  <p className="text-xs text-red-800">
                    สามารถเพิ่มเบอร์โรงพยาบาลใกล้บ้านได้ในหน้าสายด่วนฉุกเฉิน
                  </p>
                ) : (
                  matchedEmergencyUnits.map((u) => (
                    <a
                      key={u.id}
                      href={`tel:${u.phone}`}
                      className="flex items-center justify-between rounded-xl border border-red-100 bg-white px-3 py-2 text-xs hover:border-red-300"
                    >
                      <span className="truncate pr-2 font-medium text-slate-800">{u.name}</span>
                      <span className="shrink-0 font-mono font-bold text-red-600 tabular-nums">
                        {u.phone}
                      </span>
                    </a>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={onGoToEmergency}
                className="w-full rounded-xl border border-red-200 bg-white py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                ดู/แก้ไขเบอร์ฉุกเฉินทั้งหมด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deletion Evidence Log Section */}
      <DeletionEvidencePanel
        deletionLogs={deletionLogs}
        highlightId={lastDeletionEvidence?.id}
      />

      <ConfirmDialog
        open={pendingConfirmSave}
        title="ยืนยันการบันทึกข้อมูลบุคคลลง Google Sheet?"
        description={`ระบบจะอัปเดตแท็บ Profiles ในไฟล์ "ฐานข้อมูล_บันทึกสุขภาพประจำตัว" สำหรับรหัส ${draft.runNumber} (${draft.fullName})`}
        confirmLabel="บันทึกและซิงก์"
        onConfirm={executeSave}
        onCancel={() => setPendingConfirmSave(false)}
      />

      <ConfirmDialog
        open={!!pendingDeleteProfile}
        title="ยืนยันการลบข้อมูลผู้ใช้งาน?"
        description={`คุณต้องการลบข้อมูลของ "${pendingDeleteProfile?.fullName || ''}" (รหัส ${pendingDeleteProfile?.runNumber || ''}) รวมถึงประวัติค่าสุขภาพ แพทย์ และนัดหมายที่เกี่ยวข้องทั้งหมดใช่หรือไม่`}
        confirmLabel="ยืนยันลบผู้ใช้งาน"
        tone="danger"
        showReasonInput
        reasonValue={deleteReason}
        onReasonChange={setDeleteReason}
        onConfirm={executeDelete}
        onCancel={() => {
          setPendingDeleteProfile(null);
          setDeleteReason('');
        }}
      />

      <ConfirmDialog
        open={!!pendingHospitalUpdate}
        title="ยืนยันการอัปเดตโรงพยาบาลประจำตัว?"
        description={
          pendingHospitalUpdate?.targetMode === 'draft'
            ? `ช่องโรงพยาบาลประจำตัวมีข้อมูลเดิมอยู่แล้ว ("${draft.primaryHospital || ''}") คุณต้องการเปลี่ยนเป็น "${pendingHospitalUpdate.suggestion.name}" ใช่หรือไม่`
            : activeProfile?.primaryHospital?.trim()
              ? `โปรไฟล์ "${activeProfile.fullName}" มีโรงพยาบาลประจำตัวเดิมอยู่แล้ว ("${activeProfile.primaryHospital}") คุณต้องการอัปเดตเป็น "${pendingHospitalUpdate?.suggestion.name || ''}"${isGoogleMode ? ' และซิงก์ลง Google Sheet' : ''} ใช่หรือไม่`
              : `ยืนยันเลือก "${pendingHospitalUpdate?.suggestion.name || ''}" เป็นโรงพยาบาลประจำตัวของ "${activeProfile?.fullName || ''}"${isGoogleMode ? ' และบันทึกลง Google Sheet' : ''} ใช่หรือไม่`
        }
        confirmLabel="ยืนยันอัปเดต"
        onConfirm={executeHospitalUpdate}
        onCancel={() => setPendingHospitalUpdate(null)}
      />
    </div>
  );
};
