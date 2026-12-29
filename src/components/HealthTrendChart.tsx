import React, { useMemo, useState } from 'react';
import { HealthLog } from '../types/health';
import { formatThaiDate } from '../utils/healthCalculations';

interface HealthTrendChartProps {
  logs: HealthLog[];
  compact?: boolean;
  forcedMode?: 'bp' | 'sugar' | 'spo2';
}

export const HealthTrendChart: React.FC<HealthTrendChartProps> = ({
  logs,
  compact = false,
  forcedMode,
}) => {
  const [metricMode, setMetricMode] = useState<'bp' | 'sugar' | 'spo2'>(forcedMode || 'bp');
  const activeMode = forcedMode || metricMode;

  const sorted = useMemo(() => {
    return logs
      .slice()
      .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
      .slice(-18);
  }, [logs]);

  if (sorted.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
        ยังไม่มีข้อมูลสำหรับแสดงกราฟแนวโน้ม
      </div>
    );
  }

  const width = 680;
  const height = compact ? 180 : 230;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const getPoints = () => {
    if (activeMode === 'bp') {
      const vals = sorted.flatMap((l) => [l.systolic, l.diastolic, l.heartRate]);
      const minV = Math.max(40, Math.min(...vals) - 10);
      const maxV = Math.max(160, Math.max(...vals) + 10);
      return {
        minV,
        maxV,
        series: [
          {
            label: 'ความดันตัวบน (mmHg)',
            color: '#0284c7',
            points: sorted.map((l, i) => ({
              x: padL + (sorted.length === 1 ? innerW / 2 : (i / (sorted.length - 1)) * innerW),
              y: padT + innerH - ((l.systolic - minV) / (maxV - minV || 1)) * innerH,
              val: l.systolic,
              date: l.recordedAt,
            })),
          },
          {
            label: 'ความดันตัวล่าง (mmHg)',
            color: '#0d9488',
            points: sorted.map((l, i) => ({
              x: padL + (sorted.length === 1 ? innerW / 2 : (i / (sorted.length - 1)) * innerW),
              y: padT + innerH - ((l.diastolic - minV) / (maxV - minV || 1)) * innerH,
              val: l.diastolic,
              date: l.recordedAt,
            })),
          },
          {
            label: 'ชีพจร (bpm)',
            color: '#f59e0b',
            points: sorted.map((l, i) => ({
              x: padL + (sorted.length === 1 ? innerW / 2 : (i / (sorted.length - 1)) * innerW),
              y: padT + innerH - ((l.heartRate - minV) / (maxV - minV || 1)) * innerH,
              val: l.heartRate,
              date: l.recordedAt,
            })),
          },
        ],
      };
    }

    if (activeMode === 'sugar') {
      const valid = sorted.filter((l) => l.bloodSugar !== null && l.bloodSugar > 0);
      const source = valid.length > 0 ? valid : sorted;
      const vals = source.map((l) => l.bloodSugar ?? 100);
      const minV = Math.max(40, Math.min(...vals) - 15);
      const maxV = Math.max(150, Math.max(...vals) + 15);
      return {
        minV,
        maxV,
        series: [
          {
            label: 'น้ำตาลในเลือด (mg/dL)',
            color: '#0284c7',
            points: valid.map((l, i) => ({
              x: padL + (valid.length === 1 ? innerW / 2 : (i / (valid.length - 1)) * innerW),
              y: padT + innerH - (((l.bloodSugar ?? 0) - minV) / (maxV - minV || 1)) * innerH,
              val: l.bloodSugar ?? 0,
              date: l.recordedAt,
            })),
          },
        ],
      };
    }

    // spo2
    const valid = sorted.filter((l) => l.spo2 !== null && l.spo2 > 0);
    const minV = 85;
    const maxV = 100;
    return {
      minV,
      maxV,
      series: [
        {
          label: 'ออกซิเจนในเลือด SpO2 (%)',
          color: '#0d9488',
          points: valid.map((l, i) => ({
            x: padL + (valid.length === 1 ? innerW / 2 : (i / (valid.length - 1)) * innerW),
            y: padT + innerH - (((l.spo2 ?? 95) - minV) / (maxV - minV || 1)) * innerH,
            val: l.spo2 ?? 0,
            date: l.recordedAt,
          })),
        },
      ],
    };
  };

  const chartData = getPoints();
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
    y: padT + innerH - r * innerH,
    label: Math.round(chartData.minV + r * (chartData.maxV - chartData.minV)),
  }));

  return (
    <div className="space-y-3">
      {!forcedMode && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMetricMode('bp')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeMode === 'bp' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              ความดันและชีพจร
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('sugar')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeMode === 'sugar' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              น้ำตาลในเลือด
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('spo2')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeMode === 'spo2' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              ออกซิเจน (SpO2)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            {chartData.series.map((s) => (
              <span key={s.label} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[460px]"
          role="img"
          aria-label="กราฟแนวโน้มค่าสุขภาพ"
        >
          {/* Gridlines */}
          {yTicks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={padL}
                y1={t.y}
                x2={width - padR}
                y2={t.y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={t.y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#64748b"
                className="font-mono"
              >
                {t.label}
              </text>
            </g>
          ))}

          {/* Lines & Points */}
          {chartData.series.map((s) => {
            if (s.points.length === 0) return null;
            const pathD = s.points
              .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
              .join(' ');
            return (
              <g key={s.label}>
                {s.points.length > 1 && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {s.points.map((pt, idx) => (
                  <g key={idx}>
                    <circle cx={pt.x} cy={pt.y} r="4" fill="#ffffff" stroke={s.color} strokeWidth="2.5">
                      <title>{`${formatThaiDate(pt.date)}: ${pt.val}`}</title>
                    </circle>
                    {(s.points.length <= 8 || idx === s.points.length - 1 || idx === 0) && (
                      <text
                        x={pt.x}
                        y={pt.y - 9}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill={s.color}
                        className="font-mono"
                      >
                        {pt.val}
                      </text>
                    )}
                  </g>
                ))}
              </g>
            );
          })}

          {/* X Axis Date labels */}
          {sorted.map((l, i) => {
            const showLabel =
              sorted.length <= 6 ||
              i === 0 ||
              i === sorted.length - 1 ||
              i === Math.floor(sorted.length / 2);
            if (!showLabel) return null;
            const x = padL + (sorted.length === 1 ? innerW / 2 : (i / (sorted.length - 1)) * innerW);
            return (
              <text
                key={l.id}
                x={x}
                y={height - 10}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
              >
                {formatThaiDate(l.recordedAt)}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
