import React, { useMemo } from 'react';
import {
  Activity,
  CalendarClock,
  ExternalLink,
  FileText,
  HeartPulse,
  MapPin,
  Phone,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { buildGoogleMapsHospitalSearchUrl } from '../data/hospitalSuggestions';
import { AppTab, Appointment, Doctor, HealthLog, Profile } from '../types/health';
import {
  analyzeHealthLogsRuleBased,
  calculateAge,
  calculateBmi,
  formatThaiDateTime,
} from '../utils/healthCalculations';
import { HealthTrendChart } from './HealthTrendChart';

interface DashboardViewProps {
  profiles: Profile[];
  activeProfile: Profile | undefined;
  onSelectProfile: (id: string) => void;
  healthLogs: HealthLog[];
  doctors: Doctor[];
  appointments: Appointment[];
  onNavigate: (tab: AppTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profiles,
  activeProfile,
  onSelectProfile,
  healthLogs,
  doctors,
  appointments,
  onNavigate,
}) => {
  const profileLogs = useMemo(() => {
    if (!activeProfile) return [];
    return healthLogs
      .filter((l) => l.profileId === activeProfile.id)
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }, [healthLogs, activeProfile]);

  const latestLog = profileLogs[0];
  const analysis = useMemo(() => analyzeHealthLogsRuleBased(profileLogs), [profileLogs]);
  const age = activeProfile ? calculateAge(activeProfile.birthDate) : null;
  const bmi = activeProfile ? calculateBmi(activeProfile.heightCm, activeProfile.weightKg) : null;

  const nextAppointment = useMemo(() => {
    if (!activeProfile) return undefined;
    return appointments
      .filter((a) => a.profileId === activeProfile.id && a.status === 'รอนัด')
      .sort((a, b) => a.appointmentAt.localeCompare(b.appointmentAt))[0];
  }, [appointments, activeProfile]);

  const nextDoctor = nextAppointment
    ? doctors.find((d) => d.id === nextAppointment.doctorId)
    : undefined;

  if (profiles.length === 0 || !activeProfile) {
    return (
      <div className="rounded-2xl border border-sky-200 bg-white p-8 text-center">
        <HeartPulse className="mx-auto h-12 w-12 text-sky-600" />
        <h2 className="mt-3 text-xl font-bold text-slate-900">
          ยินดีต้อนรับสู่ &ldquo;บันทึกสุขภาพประจำตัว&rdquo;
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
          เริ่มต้นด้วยการสร้างข้อมูลบุคคลคนแรก ระบบจะสร้างรหัสประจำตัว 6 หลัก (000001) ให้อัตโนมัติ
          เพื่อใช้บันทึกค่าสุขภาพ นัดหมายแพทย์ และออกรายงาน A4
        </p>
        <button
          type="button"
          onClick={() => onNavigate('profiles')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
        >
          <UserPlus className="h-4 w-4" />
          <span>สร้างข้อมูลบุคคลคนแรก</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar Summary & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-100 bg-white p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-semibold text-sky-700 tabular-nums">
              รหัส {activeProfile.runNumber}
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>อายุ {age ? age.label : '-'}</span>
            <span aria-hidden="true">&middot;</span>
            <span>กรุ๊ปเลือด {activeProfile.bloodGroup}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-900">{activeProfile.fullName}</h2>
            {profiles.length > 1 && (
              <select
                value={activeProfile.id}
                onChange={(e) => onSelectProfile(e.target.value)}
                aria-label="สลับบุคคล"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    สลับบุคคล: {p.runNumber} {p.fullName}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('health_logs')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 whitespace-nowrap"
          >
            <Activity className="h-4 w-4" />
            <span>บันทึกค่าสุขภาพ</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap"
          >
            <FileText className="h-4 w-4" />
            <span>ออกรายงาน A4</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-red-700 whitespace-nowrap"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>ฉุกเฉิน 1669</span>
          </button>
        </div>
      </div>

      {/* 4 Key KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">ความดันโลหิตล่าสุด</div>
          <div className="mt-1 font-mono text-2xl font-bold text-sky-700 tabular-nums">
            {latestLog ? `${latestLog.systolic}/${latestLog.diastolic}` : '-'}
            <span className="ml-1 text-xs font-normal text-slate-400">mmHg</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {latestLog ? formatThaiDateTime(latestLog.recordedAt) : 'ยังไม่มีบันทึก'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">ชีพจร / น้ำตาล / SpO2 ล่าสุด</div>
          <div className="mt-1 font-mono text-xl font-bold text-teal-700 tabular-nums">
            {latestLog ? `${latestLog.heartRate} bpm` : '-'}
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            น้ำตาล: {latestLog?.bloodSugar ?? '-'} mg/dL &middot; SpO2:{' '}
            {latestLog?.spo2 !== null && latestLog?.spo2 !== undefined ? `${latestLog.spo2}%` : '-'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">ดัชนีมวลกาย (BMI)</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {bmi ? bmi.bmi : '-'}
          </div>
          <div className="mt-1 text-xs font-medium text-teal-700">
            {bmi ? bmi.category : 'กรุณากรอกส่วนสูงและน้ำหนัก'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">นัดหมายแพทย์ถัดไป</div>
          {nextAppointment ? (
            <>
              <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                {formatThaiDateTime(nextAppointment.appointmentAt)}
              </div>
              <div className="mt-1 truncate text-xs text-sky-700">
                {nextAppointment.topic} {nextDoctor ? `(${nextDoctor.name})` : ''}
              </div>
            </>
          ) : (
            <div className="mt-2 text-sm text-slate-400">ไม่มีนัดหมายที่รอดำเนินการ</div>
          )}
        </div>
      </div>

      {/* Chart + Medical Alert Sidebar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">แนวโน้มสุขภาพล่าสุด</h3>
            <button
              type="button"
              onClick={() => onNavigate('health_logs')}
              className="text-xs font-semibold text-sky-600 hover:underline"
            >
              ดูประวัติทั้งหมด &rarr;
            </button>
          </div>
          <HealthTrendChart logs={profileLogs} />
        </div>

        <div className="space-y-4 lg:col-span-5">
          {/* Allergies & Meds Summary */}
          <div className="rounded-2xl border border-red-100 bg-red-50/40 p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-red-900">ข้อมูลเตือนภัยทางการแพทย์</h3>
            <div className="text-xs text-slate-800 space-y-1.5">
              <p>
                <strong className="text-red-700">แพ้ยา:</strong>{' '}
                {activeProfile.drugAllergies || 'ไม่มีข้อมูล'}
              </p>
              <p>
                <strong className="text-amber-800">แพ้อาหาร:</strong>{' '}
                {activeProfile.foodAllergies || 'ไม่มีข้อมูล'}
              </p>
              <p>
                <strong>โรคประจำตัว:</strong> {activeProfile.chronicDiseases || '-'}
              </p>
              <p>
                <strong>ยาที่ทานประจำ:</strong> {activeProfile.regularMedications || '-'}
              </p>
              {activeProfile.primaryHospital?.trim() && (
                <p>
                  <strong>โรงพยาบาลประจำตัว:</strong> {activeProfile.primaryHospital}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={buildGoogleMapsHospitalSearchUrl(activeProfile.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 whitespace-nowrap"
              >
                <MapPin className="h-3.5 w-3.5 text-teal-700" />
                <span>ค้นหาโรงพยาบาลใกล้บ้าน (Google Maps)</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            {activeProfile.emergencyContactPhone && (
              <div className="pt-1">
                <a
                  href={`tel:${activeProfile.emergencyContactPhone}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>
                    โทรญาติฉุกเฉิน: {activeProfile.emergencyContactName} ({activeProfile.emergencyContactPhone})
                  </span>
                </a>
              </div>
            )}
          </div>

          {/* Local Rule-Based Quick Summary */}
          <div className="rounded-2xl border border-teal-100 bg-white p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">สรุปภาพรวมจากระบบวิเคราะห์</h3>
              <button
                type="button"
                onClick={() => onNavigate('doctors')}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
              >
                <CalendarClock className="h-3.5 w-3.5" />
                <span>จัดการนัดแพทย์</span>
              </button>
            </div>
            {analysis ? (
              <div className="space-y-1.5 text-xs text-slate-600">
                <p>
                  &bull; <strong>ความดัน:</strong> {analysis.bpCategory.label} (เฉลี่ย{' '}
                  {analysis.avgSystolic}/{analysis.avgDiastolic} mmHg)
                </p>
                <p>
                  &bull; <strong>ชีพจร:</strong> {analysis.hrCategory.label}
                </p>
                <p>
                  &bull; <strong>คำแนะนำ:</strong> {analysis.recommendations[0]}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                บันทึกค่าสุขภาพอย่างน้อย 1 ครั้งเพื่อดูการวิเคราะห์แนวโน้ม
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
