import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCheck2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { DeletionLog } from '../types/health';
import { formatThaiDateTime } from '../utils/healthCalculations';

interface DeletionEvidencePanelProps {
  deletionLogs: DeletionLog[];
  highlightId?: string | null;
}

const TARGET_TYPE_FILTERS: Array<'all' | DeletionLog['targetType']> = [
  'all',
  'ผู้ใช้งาน (Profile)',
  'บันทึกค่าสุขภาพ',
  'แพทย์ผู้รักษา',
  'นัดหมายแพทย์',
];

function escapeCsvCell(value: string): string {
  const safe = String(value || '').replace(/"/g, '""');
  return `"${safe}"`;
}

export function formatDeletionEvidenceReceipt(log: DeletionLog): string {
  return [
    '=== หลักฐานการดำเนินการลบข้อมูล (บันทึกสุขภาพประจำตัว) ===',
    `รหัสอ้างอิงหลักฐาน : ${log.evidenceCode}`,
    `วันเวลาที่ดำเนินการ : ${formatThaiDateTime(log.deletedAt)} (${log.deletedAt})`,
    `ผู้ดำเนินการ       : ${log.actor}`,
    `ประเภทข้อมูล       : ${log.targetType}`,
    `รหัสบุคคลอ้างอิง   : ${log.targetRunNumber || '-'}`,
    `ชื่อรายการที่ลบ     : ${log.targetName}`,
    `เหตุผลการลบข้อมูล  : ${log.reason}`,
    `รายละเอียดประกอบ  : ${log.snapshotSummary}`,
    `แหล่งจัดเก็บหลักฐาน : ${log.storageMode}`,
    '====================================================',
  ].join('\n');
}

export const DeletionEvidencePanel: React.FC<DeletionEvidencePanelProps> = ({
  deletionLogs,
  highlightId,
}) => {
  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DeletionLog['targetType']>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sortedAndFiltered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return deletionLogs
      .slice()
      .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
      .filter((item) => {
        if (typeFilter !== 'all' && item.targetType !== typeFilter) return false;
        if (!kw) return true;
        const searchable = [
          item.evidenceCode,
          item.targetName,
          item.targetRunNumber,
          item.actor,
          item.reason,
          item.snapshotSummary,
        ]
          .join(' ')
          .toLowerCase();
        return searchable.includes(kw);
      });
  }, [deletionLogs, keyword, typeFilter]);

  const handleCopyReceipt = async (log: DeletionLog) => {
    try {
      await navigator.clipboard.writeText(formatDeletionEvidenceReceipt(log));
      setCopiedId(log.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === log.id ? null : prev));
      }, 2200);
    } catch {
      // Clipboard fallback ignored if blocked by browser
    }
  };

  const handleExportCsv = () => {
    if (sortedAndFiltered.length === 0) return;
    const headers = [
      'รหัสหลักฐาน',
      'วันเวลาที่ลบ (ISO)',
      'ผู้ดำเนินการ',
      'ประเภทข้อมูล',
      'รหัสบุคคล',
      'ชื่อรายการที่ลบ',
      'เหตุผลการลบ',
      'โหมดจัดเก็บ',
      'รายละเอียดประกอบ',
    ];
    const rows = sortedAndFiltered.map((log) =>
      [
        escapeCsvCell(log.evidenceCode),
        escapeCsvCell(log.deletedAt),
        escapeCsvCell(log.actor),
        escapeCsvCell(log.targetType),
        escapeCsvCell(log.targetRunNumber),
        escapeCsvCell(log.targetName),
        escapeCsvCell(log.reason),
        escapeCsvCell(log.storageMode),
        escapeCsvCell(log.snapshotSummary),
      ].join(',')
    );

    // UTF-8 BOM ensures Thai text displays accurately in Excel
    const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.download = `หลักฐานการลบข้อมูล_${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="deletion-evidence-section"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              บันทึกหลักฐานการดำเนินการลบข้อมูล ({deletionLogs.length})
            </h3>
            <p className="text-xs text-slate-500">
              ทุกครั้งที่ลบผู้ใช้งานหรือข้อมูลสุขภาพ ระบบจะออกรหัสหลักฐานพร้อมวันเวลา ผู้ดำเนินการ
              และเหตุผลเก็บไว้ในแท็บ DeletionLogs (Google Sheet) หรือในเครื่องอัตโนมัติ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={sortedAndFiltered.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100 disabled:opacity-50 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>ส่งออกหลักฐาน (.CSV)</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="ค้นหารหัสหลักฐาน (DEL-...), ชื่อผู้ใช้งาน, รหัสบุคคล หรือเหตุผล..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div>
          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'all' | DeletionLog['targetType'])
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
          >
            {TARGET_TYPE_FILTERS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'all' ? 'ทุกประเภทข้อมูล' : opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {sortedAndFiltered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
          {deletionLogs.length === 0
            ? 'ยังไม่มีประวัติการลบข้อมูลในระบบ เมื่อมีการลบผู้ใช้งานหรือรายการข้อมูล ระบบจะบันทึกหลักฐานไว้ที่นี่'
            : 'ไม่พบหลักฐานการลบข้อมูลที่ตรงกับคำค้นหา'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {sortedAndFiltered.map((log) => {
            const isHighlighted = highlightId === log.id;
            const isCopied = copiedId === log.id;
            return (
              <div
                key={log.id}
                className={`rounded-xl border p-4 transition-colors ${
                  isHighlighted
                    ? 'border-teal-400 bg-teal-50/60'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-sky-800 tabular-nums">
                        <FileCheck2 className="h-3.5 w-3.5 text-sky-600" />
                        {log.evidenceCode}
                      </span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {formatThaiDateTime(log.deletedAt)}
                      </span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="font-medium text-slate-700">{log.targetType}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="text-slate-500">{log.storageMode}</span>
                    </div>

                    <div className="text-sm font-semibold text-slate-900">
                      {log.targetRunNumber ? `รหัส ${log.targetRunNumber} · ` : ''}
                      {log.targetName}
                    </div>

                    <div className="text-xs text-slate-700">
                      <strong>เหตุผลการลบ:</strong> {log.reason}
                    </div>
                    <div className="text-xs text-slate-500">
                      <strong>ผู้ดำเนินการ:</strong> {log.actor}
                    </div>
                    {log.snapshotSummary && (
                      <div className="text-xs text-slate-500">
                        <strong>รายละเอียด:</strong> {log.snapshotSummary}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyReceipt(log)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-teal-600" />
                        <span className="text-teal-700">คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                        <span>คัดลอกใบรับรอง</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
