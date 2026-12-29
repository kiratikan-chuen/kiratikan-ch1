import React, { useMemo, useState } from 'react';
import {
  Activity,
  BrainCircuit,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { HealthLog, Profile } from '../types/health';
import {
  analyzeHealthLogsRuleBased,
  analyzeWithUserGeminiKey,
  formatThaiDateTime,
} from '../utils/healthCalculations';
import { ConfirmDialog } from './ConfirmDialog';
import { HealthTrendChart } from './HealthTrendChart';

interface HealthLogViewProps {
  profiles: Profile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  healthLogs: HealthLog[];
  onSaveLog: (log: HealthLog, isNew: boolean) => Promise<void>;
  onDeleteLog: (id: string, reason?: string) => Promise<void>;
  isGoogleMode: boolean;
}

const GEMINI_KEY_STORAGE = 'phr_user_gemini_api_key';

function getCurrentLocalDateTimeInput(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export const HealthLogView: React.FC<HealthLogViewProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  healthLogs,
  onSaveLog,
  onDeleteLog,
  isGoogleMode,
}) => {
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];

  const [filterProfileId, setFilterProfileId] = useState<string>(activeProfile?.id || 'all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [recordedAt, setRecordedAt] = useState<string>(getCurrentLocalDateTimeInput);
  const [systolic, setSystolic] = useState<string>('120');
  const [diastolic, setDiastolic] = useState<string>('80');
  const [heartRate, setHeartRate] = useState<string>('72');
  const [bloodSugar, setBloodSugar] = useState<string>('');
  const [spo2, setSpo2] = useState<string>('98');
  const [notes, setNotes] = useState<string>('');
  const [formProfileId, setFormProfileId] = useState<string>(activeProfile?.id || '');

  const [pendingSaveLog, setPendingSaveLog] = useState<{ log: HealthLog; isNew: boolean } | null>(
    null
  );
  const [pendingDeleteLog, setPendingDeleteLog] = useState<HealthLog | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Optional user Gemini key (stored strictly in browser localStorage)
  const [userGeminiKey, setUserGeminiKey] = useState<string>(
    () => localStorage.getItem(GEMINI_KEY_STORAGE) || ''
  );
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const effectiveProfileFilter =
    filterProfileId === 'all' ? 'all' : activeProfile?.id || filterProfileId;

  const filteredLogs = useMemo(() => {
    return healthLogs
      .filter((l) => {
        if (effectiveProfileFilter !== 'all' && l.profileId !== effectiveProfileFilter) return false;
        const dayStr = l.recordedAt.slice(0, 10);
        if (dateFrom && dayStr < dateFrom) return false;
        if (dateTo && dayStr > dateTo) return false;
        if (keyword.trim()) {
          const kw = keyword.trim().toLowerCase();
          const matchText = `${l.notes} ${l.systolic}/${l.diastolic} ${l.bloodSugar ?? ''} ${l.spo2 ?? ''}`.toLowerCase();
          if (!matchText.includes(kw)) return false;
        }
        return true;
      })
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }, [healthLogs, effectiveProfileFilter, dateFrom, dateTo, keyword]);

  const analysis = useMemo(() => analyzeHealthLogsRuleBased(filteredLogs), [filteredLogs]);

  const resetForm = () => {
    setEditingId(null);
    setRecordedAt(getCurrentLocalDateTimeInput());
    setSystolic('120');
    setDiastolic('80');
    setHeartRate('72');
    setBloodSugar('');
    setSpo2('98');
    setNotes('');
    setFormProfileId(activeProfile?.id || profiles[0]?.id || '');
  };

  const handleEditClick = (log: HealthLog) => {
    setEditingId(log.id);
    setFormProfileId(log.profileId);
    setRecordedAt(log.recordedAt);
    setSystolic(String(log.systolic));
    setDiastolic(String(log.diastolic));
    setHeartRate(String(log.heartRate));
    setBloodSugar(log.bloodSugar !== null ? String(log.bloodSugar) : '');
    setSpo2(log.spo2 !== null ? String(log.spo2) : '');
    setNotes(log.notes);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProfileId = formProfileId || activeProfile?.id || profiles[0]?.id;
    if (!targetProfileId) return;

    const logItem: HealthLog = {
      id: editingId || `log-${Date.now()}`,
      profileId: targetProfileId,
      recordedAt,
      systolic: Number(systolic) || 0,
      diastolic: Number(diastolic) || 0,
      heartRate: Number(heartRate) || 0,
      bloodSugar: bloodSugar.trim() ? Number(bloodSugar) : null,
      spo2: spo2.trim() ? Number(spo2) : null,
      notes: notes.trim(),
    };

    if (isGoogleMode) {
      setPendingSaveLog({ log: logItem, isNew: !editingId });
    } else {
      executeSave(logItem, !editingId);
    }
  };

  const executeSave = async (logItem: HealthLog, isNew: boolean) => {
    setPendingSaveLog(null);
    setIsSaving(true);
    try {
      await onSaveLog(logItem, isNew);
      resetForm();
    } finally {
      setIsSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!pendingDeleteLog) return;
    const id = pendingDeleteLog.id;
    const reason = deleteReason;
    setPendingDeleteLog(null);
    setDeleteReason('');
    await onDeleteLog(id, reason);
  };

  const handleSaveGeminiKey = (val: string) => {
    setUserGeminiKey(val);
    if (val.trim()) {
      localStorage.setItem(GEMINI_KEY_STORAGE, val.trim());
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  };

  const handleRunGeminiAnalysis = async () => {
    setAiError(null);
    setAiLoading(true);
    try {
      const text = await analyzeWithUserGeminiKey(userGeminiKey, activeProfile, filteredLogs);
      setAiSummary(text);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'ไม่สามารถเรียกใช้ Gemini API ได้');
    } finally {
      setAiLoading(false);
    }
  };

  if (profiles.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <Activity className="mx-auto h-10 w-10 text-sky-500" />
        <h3 className="mt-3 text-lg font-semibold text-slate-900">ยังไม่มีข้อมูลบุคคล</h3>
        <p className="mt-1 text-sm text-slate-500">
          กรุณาเพิ่มข้อมูลบุคคลอย่างน้อย 1 คนในเมนู &ldquo;ข้อมูลบุคคล&rdquo; ก่อนเริ่มบันทึกค่าสุขภาพ
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">บันทึกค่าสุขภาพประจำวัน</h2>
          <p className="text-sm text-slate-500">
            บันทึกความดัน ชีพจร น้ำตาลในเลือด และออกซิเจน พร้อมกราฟและผลวิเคราะห์เบื้องต้น
          </p>
        </div>
      </div>

      {/* Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-sky-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            {editingId ? 'แก้ไขรายการบันทึกค่าสุขภาพ' : 'เพิ่มบันทึกค่าสุขภาพใหม่'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              ยกเลิกการแก้ไข
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">บุคคล</label>
            <select
              value={formProfileId || activeProfile?.id || ''}
              onChange={(e) => {
                setFormProfileId(e.target.value);
                onSelectProfile(e.target.value);
                setFilterProfileId(e.target.value);
              }}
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
            <label className="mb-1 block text-xs font-medium text-slate-700">วันที่ / เวลา *</label>
            <input
              type="datetime-local"
              required
              value={recordedAt}
              onChange={(e) => setRecordedAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              ความดันตัวบน (mmHg) *
            </label>
            <input
              type="number"
              required
              min={40}
              max={280}
              value={systolic}
              onChange={(e) => setSystolic(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              ความดันตัวล่าง (mmHg) *
            </label>
            <input
              type="number"
              required
              min={30}
              max={200}
              value={diastolic}
              onChange={(e) => setDiastolic(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              ชีพจร / หัวใจ (bpm) *
            </label>
            <input
              type="number"
              required
              min={30}
              max={240}
              value={heartRate}
              onChange={(e) => setHeartRate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              น้ำตาลในเลือด (mg/dL)
            </label>
            <input
              type="number"
              min={20}
              max={800}
              value={bloodSugar}
              onChange={(e) => setBloodSugar(e.target.value)}
              placeholder="ไม่บังคับ"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              ออกซิเจนในเลือด SpO2 (%)
            </label>
            <input
              type="number"
              min={50}
              max={100}
              value={spo2}
              onChange={(e) => setSpo2(e.target.value)}
              placeholder="เช่น 98"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">หมายเหตุ</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="อาการ / เวลาหลังอาหาร / การพักผ่อน"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>
              {isSaving
                ? 'กำลังบันทึก...'
                : editingId
                  ? 'อัปเดตบันทึก'
                  : 'บันทึกค่าสุขภาพ'}
            </span>
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">กรองตามบุคคล</label>
            <select
              value={effectiveProfileFilter}
              onChange={(e) => {
                setFilterProfileId(e.target.value);
                if (e.target.value !== 'all') onSelectProfile(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="all">ทุกบุคคลในฐานข้อมูล</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.runNumber} - {p.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">ตั้งแต่วันที่</label>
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

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">ค้นหาคำสำคัญ</label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="หมายเหตุ หรือตัวเลข..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Trend Chart & Rule-based Analysis */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h3 className="mb-3 text-base font-semibold text-slate-900">กราฟแนวโน้มค่าสุขภาพ</h3>
          <HealthTrendChart logs={filteredLogs} />
        </div>

        <div className="space-y-4 rounded-2xl border border-teal-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              วิเคราะห์ผลเบื้องต้น (ประมวลผลในเครื่อง)
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {analysis ? `${analysis.count} รายการ` : '0 รายการ'}
            </span>
          </div>

          {!analysis ? (
            <p className="text-sm text-slate-500">
              ยังไม่มีข้อมูลในช่วงที่เลือก เมื่อเพิ่มบันทึกค่าสุขภาพระบบจะสรุปค่าเฉลี่ยและแปลผลเบื้องต้นให้อัตโนมัติ
            </p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">ความดันเฉลี่ย</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {analysis.avgSystolic}/{analysis.avgDiastolic}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-sky-700">
                    {analysis.bpCategory.label}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">ชีพจรเฉลี่ย</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {analysis.avgHeartRate} bpm
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-teal-700">
                    {analysis.hrCategory.label}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">น้ำตาลเฉลี่ย</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {analysis.avgBloodSugar !== null ? `${analysis.avgBloodSugar} mg/dL` : '-'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {analysis.sugarCategory.label}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">SpO2 เฉลี่ย</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {analysis.avgSpo2 !== null ? `${analysis.avgSpo2}%` : '-'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {analysis.spo2Category.label}
                  </div>
                </div>
              </div>

              {analysis.alerts.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-1">
                  <div className="font-semibold">ข้อสังเกตที่ควรติดตามใกล้ชิด:</div>
                  {analysis.alerts.map((a, idx) => (
                    <p key={idx}>&bull; {a}</p>
                  ))}
                </div>
              )}

              <div className="rounded-xl bg-teal-50/70 p-3 text-xs text-teal-950 space-y-1">
                <div className="font-semibold">คำแนะนำเบื้องต้น:</div>
                {analysis.recommendations.map((rec, idx) => (
                  <p key={idx}>&bull; {rec}</p>
                ))}
                <p className="pt-1 text-[11px] text-slate-500">
                  * เป็นการประเมินเบื้องต้นตามเกณฑ์ทั่วไป ไม่ใช่การวินิจฉัยทางการแพทย์
                </p>
              </div>
            </div>
          )}

          {/* Optional User-Provided Gemini API Key */}
          <div className="border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <BrainCircuit className="h-4 w-4 text-sky-600" />
              <span>สรุปภาษาเพิ่มเติมด้วย Gemini AI (ไม่บังคับ)</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              ใส่ Gemini API Key ของคุณเอง (เก็บเฉพาะในเบราว์เซอร์นี้) หากต้องการให้ช่วยสรุปคำแนะนำภาษาธรรมชาติเพิ่มเติม
            </p>
            <div className="mt-2 flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showGeminiKey ? 'text' : 'password'}
                  value={userGeminiKey}
                  onChange={(e) => handleSaveGeminiKey(e.target.value)}
                  placeholder="วาง Gemini API Key ของคุณ (ถ้ามี)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey((s) => !s)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="แสดงหรือซ่อน Key"
                >
                  {showGeminiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <button
                type="button"
                disabled={aiLoading || !userGeminiKey.trim() || filteredLogs.length === 0}
                onClick={handleRunGeminiAnalysis}
                className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{aiLoading ? 'กำลังสรุป...' : 'สรุปด้วย Gemini'}</span>
              </button>
            </div>
            {aiError && <p className="mt-2 text-xs text-red-600">{aiError}</p>}
            {aiSummary && (
              <div className="mt-3 rounded-xl border border-sky-100 bg-sky-50/60 p-3 text-xs leading-relaxed whitespace-pre-wrap text-slate-800">
                {aiSummary}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-base font-semibold text-slate-900">ประวัติการบันทึกค่าสุขภาพ</h3>
          <span className="text-xs text-slate-500 tabular-nums">
            แสดง {filteredLogs.length} รายการ
          </span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            ไม่พบประวัติการบันทึกค่าสุขภาพตามเงื่อนไขที่เลือก
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">วัน/เวลา</th>
                  {effectiveProfileFilter === 'all' && <th className="px-4 py-3">บุคคล</th>}
                  <th className="px-4 py-3 text-right">ความดัน (mmHg)</th>
                  <th className="px-4 py-3 text-right">ชีพจร (bpm)</th>
                  <th className="px-4 py-3 text-right">น้ำตาล (mg/dL)</th>
                  <th className="px-4 py-3 text-right">SpO2 (%)</th>
                  <th className="px-4 py-3">หมายเหตุ</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => {
                  const prof = profiles.find((p) => p.id === log.profileId);
                  const isHighBp = log.systolic >= 140 || log.diastolic >= 90;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatThaiDateTime(log.recordedAt)}
                      </td>
                      {effectiveProfileFilter === 'all' && (
                        <td className="px-4 py-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                          {prof ? `${prof.runNumber} ${prof.fullName}` : '-'}
                        </td>
                      )}
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isHighBp ? 'text-red-600' : 'text-slate-900'
                        }`}
                      >
                        {log.systolic}/{log.diastolic}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                        {log.heartRate}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                        {log.bloodSugar ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                        {log.spo2 !== null ? `${log.spo2}%` : '-'}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-600">
                        {log.notes || '-'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleEditClick(log)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-sky-600"
                          title="แก้ไข"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteReason('');
                            setPendingDeleteLog(log);
                          }}
                          className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="ลบ"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!pendingSaveLog}
        title="ยืนยันการบันทึกค่าสุขภาพลง Google Sheet?"
        description={`ระบบจะ${pendingSaveLog?.isNew ? 'เพิ่ม' : 'อัปเดต'}ข้อมูลลงในแท็บ HealthLogs ของไฟล์ Google Sheet ใน Drive ของคุณ`}
        confirmLabel="บันทึกและซิงก์"
        onConfirm={() =>
          pendingSaveLog && executeSave(pendingSaveLog.log, pendingSaveLog.isNew)
        }
        onCancel={() => setPendingSaveLog(null)}
      />

      <ConfirmDialog
        open={!!pendingDeleteLog}
        title="ยืนยันการลบบันทึกค่าสุขภาพ?"
        description={`คุณต้องการลบรายการบันทึกวันที่ ${pendingDeleteLog ? formatThaiDateTime(pendingDeleteLog.recordedAt) : ''} ใช่หรือไม่`}
        confirmLabel="ลบรายการ"
        tone="danger"
        showReasonInput
        reasonValue={deleteReason}
        onReasonChange={setDeleteReason}
        onConfirm={executeDelete}
        onCancel={() => {
          setPendingDeleteLog(null);
          setDeleteReason('');
        }}
      />
    </div>
  );
};
