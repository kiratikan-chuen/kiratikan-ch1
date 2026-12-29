import React, { useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import {
  CheckCircle2,
  FolderOpen,
  ImageDown,
  Info,
  Printer,
} from 'lucide-react';
import { Appointment, Doctor, HealthLog, Profile } from '../types/health';
import {
  analyzeHealthLogsRuleBased,
  calculateAge,
  calculateBmi,
  formatThaiDate,
  formatThaiDateTime,
  sanitizeFilename,
} from '../utils/healthCalculations';
import { HealthTrendChart } from './HealthTrendChart';

interface ReportExportViewProps {
  profiles: Profile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  healthLogs: HealthLog[];
  doctors: Doctor[];
  appointments: Appointment[];
}

interface DirectoryHandleLike {
  name: string;
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<{
    createWritable: () => Promise<{
      write: (data: Blob) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

export const ReportExportView: React.FC<ReportExportViewProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  healthLogs,
  doctors,
  appointments,
}) => {
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [dirHandle, setDirHandle] = useState<DirectoryHandleLike | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const reportRef = useRef<HTMLDivElement | null>(null);

  const supportsDirectoryPicker =
    typeof window !== 'undefined' &&
    'showDirectoryPicker' in window &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker ===
      'function';

  const filteredLogs = useMemo(() => {
    if (!activeProfile) return [];
    return healthLogs
      .filter((l) => {
        if (l.profileId !== activeProfile.id) return false;
        const day = l.recordedAt.slice(0, 10);
        if (dateFrom && day < dateFrom) return false;
        if (dateTo && day > dateTo) return false;
        return true;
      })
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }, [healthLogs, activeProfile, dateFrom, dateTo]);

  const profileDoctors = useMemo(
    () => (activeProfile ? doctors.filter((d) => d.profileId === activeProfile.id) : []),
    [doctors, activeProfile]
  );

  const upcomingAppointments = useMemo(
    () =>
      activeProfile
        ? appointments
            .filter((a) => a.profileId === activeProfile.id)
            .sort((a, b) => a.appointmentAt.localeCompare(b.appointmentAt))
            .slice(0, 6)
        : [],
    [appointments, activeProfile]
  );

  const analysis = useMemo(() => analyzeHealthLogsRuleBased(filteredLogs), [filteredLogs]);
  const age = activeProfile ? calculateAge(activeProfile.birthDate) : null;
  const bmi = activeProfile ? calculateBmi(activeProfile.heightCm, activeProfile.weightKg) : null;

  const suggestedFilename = activeProfile
    ? `${activeProfile.runNumber}_${sanitizeFilename(activeProfile.fullName)}.jpeg`
    : '000001_รายงานสุขภาพ.jpeg';

  const handleChooseFolder = async () => {
    setExportMessage(null);
    if (!supportsDirectoryPicker) {
      setExportMessage({
        type: 'info',
        text: 'เบราว์เซอร์นี้ไม่รองรับการเลือกโฟลเดอร์โดยตรง ระบบจะดาวน์โหลดไฟล์ลงโฟลเดอร์ Download ให้แทน (แนะนำให้ย้ายเข้า C:\\บันทึกข้อมูลสุขภาพ)',
      });
      return;
    }

    try {
      const picker = (
        window as unknown as {
          showDirectoryPicker: (opts?: { mode?: string }) => Promise<DirectoryHandleLike>;
        }
      ).showDirectoryPicker;
      const handle = await picker({ mode: 'readwrite' });
      setDirHandle(handle);
      setExportMessage({
        type: 'success',
        text: `เชื่อมต่อโฟลเดอร์ "${handle.name}" เรียบร้อยแล้ว ไฟล์ .jpeg จะถูกบันทึกลงโฟลเดอร์นี้โดยตรงตลอดเซสชัน`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('aborted') || msg.includes('cancel')) return;
      setExportMessage({
        type: 'info',
        text: 'ไม่สามารถเปิดหน้าต่างเลือกโฟลเดอร์ได้ (อาจเกิดจากข้อจำกัด iFrame) ระบบจะดาวน์โหลดไฟล์เข้าเครื่องให้อัตโนมัติแทน',
      });
    }
  };

  const handleExportJpeg = async () => {
    if (!reportRef.current || !activeProfile) return;
    setIsExporting(true);
    setExportMessage(null);

    try {
      // Render at scale 3 for high-DPI A4 JPEG (~2382 x 3369 px, 300 DPI equivalent)
      const canvas = await html2canvas(reportRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.95)
      );

      if (!blob) {
        throw new Error('ไม่สามารถสร้างไฟล์ภาพ JPEG ได้');
      }

      if (dirHandle) {
        try {
          const fileHandle = await dirHandle.getFileHandle(suggestedFilename, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(blob);
          await writable.close();
          setExportMessage({
            type: 'success',
            text: `บันทึกไฟล์ "${suggestedFilename}" ลงในโฟลเดอร์ "${dirHandle.name}" สำเร็จ`,
          });
          return;
        } catch {
          // Fallback to standard download if directory permission fails
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = suggestedFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportMessage({
        type: 'info',
        text: `ดาวน์โหลดไฟล์ "${suggestedFilename}" เรียบร้อยแล้ว — แนะนำให้จัดเก็บไว้ในโฟลเดอร์ C:\\บันทึกข้อมูลสุขภาพ`,
      });
    } catch (err) {
      setExportMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสร้างไฟล์ JPEG',
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (!activeProfile) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        กรุณาเพิ่มข้อมูลบุคคลก่อนสร้างรายงานสุขภาพ A4
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls Bar (hidden when printing) */}
      <div className="no-print space-y-4 rounded-2xl border border-sky-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">พิมพ์รายงานและส่งออก A4 (.JPEG)</h2>
            <p className="text-sm text-slate-500">
              ชื่อไฟล์อัตโนมัติ: <span className="font-mono font-semibold text-sky-700">{suggestedFilename}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {supportsDirectoryPicker && (
              <button
                type="button"
                onClick={handleChooseFolder}
                className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap"
              >
                <FolderOpen className="h-4 w-4" />
                <span>
                  {dirHandle
                    ? `โฟลเดอร์: ${dirHandle.name}`
                    : 'เลือกโฟลเดอร์บันทึกข้อมูลสุขภาพ'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span>พิมพ์รายงาน (A4)</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportJpeg}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 whitespace-nowrap"
            >
              <ImageDown className="h-4 w-4" />
              <span>{isExporting ? 'กำลังสร้างภาพ A4...' : 'บันทึกเป็น .JPEG ขนาด A4'}</span>
            </button>
          </div>
        </div>

        <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">บุคคล</label>
            <select
              value={activeProfile.id}
              onChange={(e) => onSelectProfile(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.runNumber} - {p.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              รายงานตั้งแต่วันที่
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">ถึงวันที่</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>

        {supportsDirectoryPicker && !dirHandle && (
          <p className="text-xs text-slate-500">
            คำแนะนำสำหรับ Windows (Chrome/Edge): กดปุ่ม &ldquo;เลือกโฟลเดอร์บันทึกข้อมูลสุขภาพ&rdquo;
            แล้วเลือกโฟลเดอร์ <code className="font-mono text-slate-700">C:\บันทึกข้อมูลสุขภาพ</code>{' '}
            ครั้งแรก เพื่อให้บันทึกไฟล์เข้าโฟลเดอร์อัตโนมัติ
          </p>
        )}

        {exportMessage && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
              exportMessage.type === 'success'
                ? 'border-teal-200 bg-teal-50 text-teal-900'
                : exportMessage.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-sky-200 bg-sky-50 text-sky-900'
            }`}
          >
            {exportMessage.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            )}
            <span>{exportMessage.text}</span>
          </div>
        )}
      </div>

      {/* A4 Sheet Preview & Export Surface (uses explicit hex colors so html2canvas never fails on oklch) */}
      <div className="print-only-container overflow-x-auto pb-4">
        <div
          ref={reportRef}
          className="a4-sheet mx-auto shadow-md"
          style={{
            width: '794px',
            minHeight: '1123px',
            backgroundColor: '#ffffff',
            color: '#0f172a',
            padding: '34px 38px',
            border: '1px solid #e2e8f0',
            boxSizing: 'border-box',
          }}
        >
          {/* Report Header */}
          <div
            style={{
              borderBottom: '2px solid #0284c7',
              paddingBottom: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: '#0d9488', fontWeight: 700 }}>
                รายงานสรุปข้อมูลสุขภาพประจำตัว (PERSONAL HEALTH REPORT)
              </div>
              <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '2px 0 0 0', color: '#0f172a' }}>
                {activeProfile.fullName}
              </h1>
              <div style={{ fontSize: '12px', color: '#475569', marginTop: '3px' }}>
                รหัสประจำตัว: <strong style={{ fontFamily: 'monospace' }}>{activeProfile.runNumber}</strong>{' '}
                &middot; อายุ {age ? age.label : '-'} &middot; กรุ๊ปเลือด {activeProfile.bloodGroup}{' '}
                &middot; โทร {activeProfile.phone || '-'}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '11px', color: '#475569' }}>
              <div>วันที่ออกรายงาน: {formatThaiDate(new Date().toISOString())}</div>
              <div>
                ช่วงข้อมูล: {dateFrom ? formatThaiDate(dateFrom) : 'ทั้งหมด'}{' '}
                {dateTo ? `ถึง ${formatThaiDate(dateTo)}` : ''}
              </div>
            </div>
          </div>

          {/* Profile & Medical Overview */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              marginTop: '14px',
            }}
          >
            <div
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '10px 12px',
                backgroundColor: '#f8fafc',
                fontSize: '11.5px',
                lineHeight: 1.55,
              }}
            >
              <div style={{ fontWeight: 700, color: '#0369a1', marginBottom: '4px' }}>
                ข้อมูลพื้นฐานและกายภาพ
              </div>
              <div>
                ส่วนสูง: <strong>{activeProfile.heightCm || '-'} ซม.</strong> &middot; น้ำหนัก:{' '}
                <strong>{activeProfile.weightKg || '-'} กก.</strong>
              </div>
              <div>
                BMI:{' '}
                <strong>{bmi ? `${bmi.bmi} (${bmi.category})` : '-'}</strong>
              </div>
              <div>โรคประจำตัว: {activeProfile.chronicDiseases || '-'}</div>
              <div>ยาประจำ: {activeProfile.regularMedications || '-'}</div>
              <div>
                โรงพยาบาลประจำตัว / แพทย์ผู้ดูแล: {activeProfile.primaryHospital?.trim() || '-'}
              </div>
            </div>

            <div
              style={{
                border: '1px solid #fecaca',
                borderRadius: '8px',
                padding: '10px 12px',
                backgroundColor: '#fef2f2',
                fontSize: '11.5px',
                lineHeight: 1.55,
              }}
            >
              <div style={{ fontWeight: 700, color: '#b91c1c', marginBottom: '4px' }}>
                ข้อมูลสำคัญและผู้ติดต่อฉุกเฉิน
              </div>
              <div>
                <strong>แพ้ยา:</strong> {activeProfile.drugAllergies || 'ไม่มี'}
              </div>
              <div>
                <strong>แพ้อาหาร:</strong> {activeProfile.foodAllergies || 'ไม่มี'}
              </div>
              <div>
                <strong>ติดต่อฉุกเฉิน:</strong> {activeProfile.emergencyContactName || '-'}{' '}
                ({activeProfile.emergencyContactRelation || '-'}) โทร{' '}
                {activeProfile.emergencyContactPhone || '-'}
              </div>
              <div>
                <strong>ที่อยู่:</strong> {activeProfile.address.houseNo}{' '}
                {activeProfile.address.subdistrict} {activeProfile.address.district}{' '}
                {activeProfile.address.province} {activeProfile.address.postalCode}
              </div>
            </div>
          </div>

          {/* Averages Summary */}
          <div style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
              สรุปค่าเฉลี่ยสุขภาพ ({filteredLogs.length} ครั้ง)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px' }}>
                <div style={{ fontSize: '10.5px', color: '#64748b' }}>ความดันโลหิตเฉลี่ย</div>
                <div style={{ fontSize: '16px', fontWeight: 700, color: '#0284c7', fontFamily: 'monospace' }}>
                  {analysis ? `${analysis.avgSystolic}/${analysis.avgDiastolic}` : '-'}
                </div>
                <div style={{ fontSize: '10px', color: '#334155' }}>
                  {analysis ? analysis.bpCategory.label : '-'}
                </div>
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px' }}>
                <div style={{ fontSize: '10.5px', color: '#64748b' }}>ชีพจรเฉลี่ย</div>
                <div style={{ fontSize: '16px', fontWeight: 700, color: '#0d9488', fontFamily: 'monospace' }}>
                  {analysis ? `${analysis.avgHeartRate} bpm` : '-'}
                </div>
                <div style={{ fontSize: '10px', color: '#334155' }}>
                  {analysis ? analysis.hrCategory.label : '-'}
                </div>
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px' }}>
                <div style={{ fontSize: '10.5px', color: '#64748b' }}>น้ำตาลในเลือดเฉลี่ย</div>
                <div style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                  {analysis?.avgBloodSugar !== null && analysis?.avgBloodSugar !== undefined
                    ? `${analysis.avgBloodSugar} mg/dL`
                    : '-'}
                </div>
                <div style={{ fontSize: '10px', color: '#334155' }}>
                  {analysis ? analysis.sugarCategory.label : '-'}
                </div>
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px' }}>
                <div style={{ fontSize: '10.5px', color: '#64748b' }}>ออกซิเจน SpO2 เฉลี่ย</div>
                <div style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                  {analysis?.avgSpo2 !== null && analysis?.avgSpo2 !== undefined
                    ? `${analysis.avgSpo2}%`
                    : '-'}
                </div>
                <div style={{ fontSize: '10px', color: '#334155' }}>
                  {analysis ? analysis.spo2Category.label : '-'}
                </div>
              </div>
            </div>
          </div>

          {/* Trend Chart inside Report */}
          <div
            style={{
              marginTop: '14px',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '10px 12px',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
              กราฟแนวโน้มความดันโลหิตและชีพจร
            </div>
            <HealthTrendChart logs={filteredLogs} compact forcedMode="bp" />
          </div>

          {/* Vital Logs Table (latest 14 rows for clean A4 fit) */}
          <div style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
              ตารางบันทึกค่าสุขภาพ (แสดงล่าสุดไม่เกิน 14 รายการ)
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '11px',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', color: '#334155' }}>
                  <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'left' }}>
                    วัน/เวลา
                  </th>
                  <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'right' }}>
                    ความดัน (mmHg)
                  </th>
                  <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'right' }}>
                    ชีพจร
                  </th>
                  <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'right' }}>
                    น้ำตาล
                  </th>
                  <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'right' }}>
                    SpO2
                  </th>
                  <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'left' }}>
                    หมายเหตุ
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        border: '1px solid #cbd5e1',
                        padding: '10px',
                        textAlign: 'center',
                        color: '#64748b',
                      }}
                    >
                      ไม่มีข้อมูลค่าสุขภาพในช่วงวันที่เลือก
                    </td>
                  </tr>
                ) : (
                  filteredLogs.slice(0, 14).map((l) => (
                    <tr key={l.id}>
                      <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px', fontFamily: 'monospace' }}>
                        {formatThaiDateTime(l.recordedAt)}
                      </td>
                      <td
                        style={{
                          border: '1px solid #cbd5e1',
                          padding: '4px 6px',
                          textAlign: 'right',
                          fontFamily: 'monospace',
                          fontWeight: 600,
                        }}
                      >
                        {l.systolic}/{l.diastolic}
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px', textAlign: 'right', fontFamily: 'monospace' }}>
                        {l.heartRate}
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px', textAlign: 'right', fontFamily: 'monospace' }}>
                        {l.bloodSugar ?? '-'}
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px', textAlign: 'right', fontFamily: 'monospace' }}>
                        {l.spo2 !== null ? `${l.spo2}%` : '-'}
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px' }}>
                        {l.notes || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Appointments Summary */}
          {upcomingAppointments.length > 0 && (
            <div style={{ marginTop: '14px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                ตารางนัดหมายแพทย์
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', color: '#334155' }}>
                    <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'left' }}>
                      วัน-เวลานัด
                    </th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'left' }}>
                      แพทย์ / สถานที่
                    </th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'left' }}>
                      หัวข้อที่นัดและการเตรียมตัว
                    </th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'center' }}>
                      สถานะ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingAppointments.map((apt) => {
                    const doc = profileDoctors.find((d) => d.id === apt.doctorId);
                    return (
                      <tr key={apt.id}>
                        <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px', fontFamily: 'monospace' }}>
                          {formatThaiDateTime(apt.appointmentAt)}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px' }}>
                          {doc ? `${doc.name}${doc.hospital ? ` (${doc.hospital})` : ''}` : '-'}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px' }}>
                          {apt.topic}
                          {apt.preparation ? ` (เตรียมตัว: ${apt.preparation})` : ''}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px', textAlign: 'center' }}>
                          {apt.status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Report Footer */}
          <div
            style={{
              marginTop: '18px',
              borderTop: '1px solid #e2e8f0',
              paddingTop: '8px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '10.5px',
              color: '#64748b',
            }}
          >
            <span>บันทึกสุขภาพประจำตัว · เอกสารสรุปข้อมูลส่วนบุคคล</span>
            <span>Developed by Kiratikan Chuencham</span>
          </div>
        </div>
      </div>
    </div>
  );
};
