import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Phone,
  Plus,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { Appointment, AppointmentStatus, Doctor, Profile } from '../types/health';
import { formatThaiDateTime } from '../utils/healthCalculations';
import { ConfirmDialog } from './ConfirmDialog';

interface DoctorsAppointmentsViewProps {
  profiles: Profile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  doctors: Doctor[];
  appointments: Appointment[];
  onSaveDoctor: (doctor: Doctor, isNew: boolean) => Promise<void>;
  onDeleteDoctor: (id: string, reason?: string) => Promise<void>;
  onSaveAppointment: (appointment: Appointment, isNew: boolean) => Promise<void>;
  onDeleteAppointment: (id: string, reason?: string) => Promise<void>;
  isGoogleMode: boolean;
}

export const DoctorsAppointmentsView: React.FC<DoctorsAppointmentsViewProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  doctors,
  appointments,
  onSaveDoctor,
  onDeleteDoctor,
  onSaveAppointment,
  onDeleteAppointment,
  isGoogleMode,
}) => {
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];

  // Doctor form
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);
  const [docName, setDocName] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('');
  const [docHospital, setDocHospital] = useState('');
  const [docPhone, setDocPhone] = useState('');

  // Appointment form
  const [editingAptId, setEditingAptId] = useState<string | null>(null);
  const [aptDateTime, setAptDateTime] = useState('');
  const [aptDoctorId, setAptDoctorId] = useState('');
  const [aptTopic, setAptTopic] = useState('');
  const [aptPrep, setAptPrep] = useState('');
  const [aptStatus, setAptStatus] = useState<AppointmentStatus>('รอนัด');

  const [actionReason, setActionReason] = useState('');
  const [pendingAction, setPendingAction] = useState<{
    title: string;
    description: string;
    tone: 'primary' | 'danger';
    confirmLabel: string;
    requiresReason?: boolean;
    run: (reason?: string) => Promise<void>;
  } | null>(null);

  const profileDoctors = useMemo(() => {
    if (!activeProfile) return [];
    return doctors.filter((d) => d.profileId === activeProfile.id);
  }, [doctors, activeProfile]);

  const profileAppointments = useMemo(() => {
    if (!activeProfile) return [];
    return appointments
      .filter((a) => a.profileId === activeProfile.id)
      .sort((a, b) => a.appointmentAt.localeCompare(b.appointmentAt));
  }, [appointments, activeProfile]);

  const resetDocForm = () => {
    setEditingDoctorId(null);
    setDocName('');
    setDocSpecialty('');
    setDocHospital('');
    setDocPhone('');
  };

  const resetAptForm = () => {
    setEditingAptId(null);
    setAptDateTime('');
    setAptDoctorId(profileDoctors[0]?.id || '');
    setAptTopic('');
    setAptPrep('');
    setAptStatus('รอนัด');
  };

  const handleDoctorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !docName.trim()) return;
    const item: Doctor = {
      id: editingDoctorId || `doc-${Date.now()}`,
      profileId: activeProfile.id,
      name: docName.trim(),
      specialty: docSpecialty.trim(),
      hospital: docHospital.trim(),
      phone: docPhone.trim(),
    };
    const isNew = !editingDoctorId;
    const run = async () => {
      await onSaveDoctor(item, isNew);
      resetDocForm();
    };
    if (isGoogleMode) {
      setPendingAction({
        title: 'ยืนยันการบันทึกข้อมูลแพทย์ลง Google Sheet?',
        description: `ระบบจะ${isNew ? 'เพิ่ม' : 'อัปเดต'}ข้อมูลแพทย์ "${item.name}" สำหรับ ${activeProfile.fullName}`,
        tone: 'primary',
        confirmLabel: 'บันทึกข้อมูล',
        run,
      });
    } else {
      run();
    }
  };

  const handleAppointmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !aptDateTime || !aptTopic.trim()) return;
    const item: Appointment = {
      id: editingAptId || `apt-${Date.now()}`,
      profileId: activeProfile.id,
      doctorId: aptDoctorId || profileDoctors[0]?.id || '',
      appointmentAt: aptDateTime,
      topic: aptTopic.trim(),
      preparation: aptPrep.trim(),
      status: aptStatus,
    };
    const isNew = !editingAptId;
    const run = async () => {
      await onSaveAppointment(item, isNew);
      resetAptForm();
    };
    if (isGoogleMode) {
      setPendingAction({
        title: 'ยืนยันการบันทึกนัดหมายแพทย์ลง Google Sheet?',
        description: `ระบบจะ${isNew ? 'เพิ่ม' : 'อัปเดต'}ตารางนัดหมายวันที่ ${formatThaiDateTime(item.appointmentAt)}`,
        tone: 'primary',
        confirmLabel: 'บันทึกนัดหมาย',
        run,
      });
    } else {
      run();
    }
  };

  const handleToggleStatus = (apt: Appointment) => {
    const nextStatus: AppointmentStatus = apt.status === 'รอนัด' ? 'เสร็จสิ้น' : 'รอนัด';
    const updated: Appointment = { ...apt, status: nextStatus };
    const run = async () => {
      await onSaveAppointment(updated, false);
    };
    if (isGoogleMode) {
      setPendingAction({
        title: 'เปลี่ยนสถานะนัดหมายแพทย์?',
        description: `เปลี่ยนสถานะนัดหมาย "${apt.topic}" เป็น "${nextStatus}" ใน Google Sheet`,
        tone: 'primary',
        confirmLabel: 'ยืนยัน',
        run,
      });
    } else {
      run();
    }
  };

  if (!activeProfile) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <Stethoscope className="mx-auto h-10 w-10 text-sky-500" />
        <h3 className="mt-3 text-lg font-semibold text-slate-900">ยังไม่มีข้อมูลบุคคล</h3>
        <p className="mt-1 text-sm text-slate-500">
          กรุณาเพิ่มข้อมูลบุคคลก่อนจัดการรายชื่อแพทย์และตารางนัดหมาย
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">แพทย์ผู้รักษาและตารางนัดหมาย</h2>
          <p className="text-sm text-slate-500">
            บันทึกแพทย์ประจำตัวได้หลายคนต่อบุคคล พร้อมวันเวลานัดและการเตรียมตัวก่อนพบแพทย์
          </p>
        </div>

        <div className="w-full sm:w-64">
          <select
            value={activeProfile.id}
            onChange={(e) => {
              onSelectProfile(e.target.value);
              resetDocForm();
              resetAptForm();
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.runNumber} - {p.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Doctors */}
        <section className="space-y-4 lg:col-span-5">
          <form
            onSubmit={handleDoctorSubmit}
            className="rounded-2xl border border-sky-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingDoctorId ? 'แก้ไขข้อมูลแพทย์' : 'เพิ่มแพทย์ผู้รักษา'}
              </h3>
              {editingDoctorId && (
                <button
                  type="button"
                  onClick={resetDocForm}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  ยกเลิก
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ชื่อแพทย์ *</label>
              <input
                type="text"
                required
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="เช่น นพ. กิตติพงษ์ รักษาดี"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ความเชี่ยวชาญ</label>
              <input
                type="text"
                value={docSpecialty}
                onChange={(e) => setDocSpecialty(e.target.value)}
                placeholder="เช่น อายุรกรรม, โรคหัวใจ, เบาหวาน"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  โรงพยาบาล / คลินิก
                </label>
                <input
                  type="text"
                  value={docHospital}
                  onChange={(e) => setDocHospital(e.target.value)}
                  placeholder="ชื่อสถานพยาบาล"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">เบอร์โทร</label>
                <input
                  type="tel"
                  value={docPhone}
                  onChange={(e) => setDocPhone(e.target.value)}
                  placeholder="02-XXX-XXXX"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              <Plus className="h-4 w-4" />
              <span>{editingDoctorId ? 'อัปเดตข้อมูลแพทย์' : 'เพิ่มแพทย์'}</span>
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-base font-semibold text-slate-900">
              รายชื่อแพทย์ของ {activeProfile.fullName} ({profileDoctors.length})
            </h3>
            {profileDoctors.length === 0 ? (
              <p className="text-sm text-slate-500">ยังไม่มีรายชื่อแพทย์ที่บันทึกไว้</p>
            ) : (
              <div className="space-y-2.5">
                {profileDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-semibold text-slate-900">{doc.name}</div>
                      <div className="text-xs text-sky-700">
                        {doc.specialty || 'ไม่ระบุสาขา'} &middot; {doc.hospital || 'ไม่ระบุสถานที่'}
                      </div>
                      {doc.phone && (
                        <a
                          href={`tel:${doc.phone}`}
                          className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-medium text-teal-700 hover:underline tabular-nums"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{doc.phone}</span>
                        </a>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDoctorId(doc.id);
                          setDocName(doc.name);
                          setDocSpecialty(doc.specialty);
                          setDocHospital(doc.hospital);
                          setDocPhone(doc.phone);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-sky-600"
                        title="แก้ไข"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActionReason('');
                          setPendingAction({
                            title: 'ลบข้อมูลแพทย์?',
                            description: `คุณต้องการลบ "${doc.name}" ออกจากรายชื่อแพทย์ของ ${activeProfile.fullName} ใช่หรือไม่`,
                            tone: 'danger',
                            confirmLabel: 'ลบข้อมูล',
                            requiresReason: true,
                            run: async (reason) => onDeleteDoctor(doc.id, reason),
                          });
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="ลบ"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: Appointments */}
        <section className="space-y-4 lg:col-span-7">
          <form
            onSubmit={handleAppointmentSubmit}
            className="rounded-2xl border border-teal-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingAptId ? 'แก้ไขตารางนัดหมาย' : 'เพิ่มตารางนัดหมายแพทย์'}
              </h3>
              {editingAptId && (
                <button
                  type="button"
                  onClick={resetAptForm}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  ยกเลิก
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  วัน - เวลานัดหมาย *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={aptDateTime}
                  onChange={(e) => setAptDateTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">เลือกแพทย์</label>
                <select
                  value={aptDoctorId}
                  onChange={(e) => setAptDoctorId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">-- ไม่ระบุ / เลือกภายหลัง --</option>
                  {profileDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.hospital || d.specialty || 'แพทย์'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                อาการ / หัวข้อที่นัด *
              </label>
              <input
                type="text"
                required
                value={aptTopic}
                onChange={(e) => setAptTopic(e.target.value)}
                placeholder="เช่น ตรวจติดตามความดัน ฟังผลเลือด"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  การเตรียมตัวก่อนพบแพทย์
                </label>
                <input
                  type="text"
                  value={aptPrep}
                  onChange={(e) => setAptPrep(e.target.value)}
                  placeholder="เช่น งดน้ำงดอาหาร 8 ชม., นำผลแล็บเดิมไปด้วย"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">สถานะ</label>
                <select
                  value={aptStatus}
                  onChange={(e) => setAptStatus(e.target.value as AppointmentStatus)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="รอนัด">รอนัด</option>
                  <option value="เสร็จสิ้น">เสร็จสิ้น</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <CalendarClock className="h-4 w-4" />
              <span>{editingAptId ? 'อัปเดตนัดหมาย' : 'เพิ่มนัดหมาย'}</span>
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-base font-semibold text-slate-900">
              ตารางนัดหมาย ({profileAppointments.length})
            </h3>
            {profileAppointments.length === 0 ? (
              <p className="text-sm text-slate-500">ยังไม่มีตารางนัดหมายแพทย์สำหรับบุคคลนี้</p>
            ) : (
              <div className="space-y-3">
                {profileAppointments.map((apt) => {
                  const doctor = profileDoctors.find((d) => d.id === apt.doctorId);
                  const isDone = apt.status === 'เสร็จสิ้น';
                  return (
                    <div
                      key={apt.id}
                      className={`rounded-xl border p-4 ${
                        isDone ? 'border-slate-200 bg-slate-50/70' : 'border-sky-200 bg-sky-50/30'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-sky-800 tabular-nums">
                              {formatThaiDateTime(apt.appointmentAt)}
                            </span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{doctor ? doctor.name : 'ไม่ระบุแพทย์'}</span>
                            {doctor?.hospital && (
                              <>
                                <span aria-hidden="true">&middot;</span>
                                <span>{doctor.hospital}</span>
                              </>
                            )}
                          </div>
                          <h4 className="text-sm font-semibold text-slate-900">{apt.topic}</h4>
                          {apt.preparation && (
                            <p className="text-xs text-slate-600">
                              <strong>การเตรียมตัว:</strong> {apt.preparation}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(apt)}
                            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              isDone
                                ? 'bg-teal-100 text-teal-800 hover:bg-teal-200'
                                : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                            <span>{apt.status}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAptId(apt.id);
                              setAptDateTime(apt.appointmentAt);
                              setAptDoctorId(apt.doctorId);
                              setAptTopic(apt.topic);
                              setAptPrep(apt.preparation);
                              setAptStatus(apt.status);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-sky-600"
                            title="แก้ไข"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionReason('');
                              setPendingAction({
                                title: 'ลบนัดหมายแพทย์?',
                                description: `คุณต้องการลบนัดหมาย "${apt.topic}" ใช่หรือไม่`,
                                tone: 'danger',
                                confirmLabel: 'ลบนัดหมาย',
                                requiresReason: true,
                                run: async (reason) => onDeleteAppointment(apt.id, reason),
                              });
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="ลบ"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={!!pendingAction}
        title={pendingAction?.title || ''}
        description={pendingAction?.description || ''}
        tone={pendingAction?.tone || 'primary'}
        confirmLabel={pendingAction?.confirmLabel || 'ยืนยัน'}
        showReasonInput={!!pendingAction?.requiresReason}
        reasonValue={actionReason}
        onReasonChange={setActionReason}
        onConfirm={async () => {
          const fn = pendingAction?.run;
          const reason = actionReason;
          setPendingAction(null);
          setActionReason('');
          if (fn) await fn(reason);
        }}
        onCancel={() => {
          setPendingAction(null);
          setActionReason('');
        }}
      />
    </div>
  );
};
