import { useState } from 'react';
import type { EpochMetric } from '../types/nlp';

interface TrainingChartProps {
  metrics: EpochMetric[];
}

export function TrainingChart({ metrics }: TrainingChartProps) {
  const [mode, setMode] = useState<'accuracy' | 'loss'>('accuracy');

  if (metrics.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-400">
        Belum ada data pelatihan. Klik tombol Latih Ulang Model untuk memulai.
      </div>
    );
  }

  const width = 420;
  const height = 160;
  const pad = { top: 12, right: 14, bottom: 26, left: 38 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxEpoch = metrics[metrics.length - 1].epoch;
  const xFor = (epoch: number) =>
    pad.left + ((epoch - 1) / Math.max(1, maxEpoch - 1)) * plotW;

  const rawMaxLoss = Math.max(
    ...metrics.map((m) => Math.max(m.trainLoss, m.valLoss)),
    0.5
  );
  const yMax = mode === 'accuracy' ? 1 : Math.ceil(rawMaxLoss * 10) / 10;

  const yFor = (val: number) =>
    pad.top + plotH - (Math.max(0, Math.min(yMax, val)) / yMax) * plotH;

  const buildPath = (accessor: (m: EpochMetric) => number) =>
    metrics
      .map((m, idx) => `${idx === 0 ? 'M' : 'L'}${xFor(m.epoch).toFixed(1)},${yFor(accessor(m)).toFixed(1)}`)
      .join(' ');

  const trainPath = buildPath(mode === 'accuracy' ? (m) => m.trainAcc : (m) => m.trainLoss);
  const valPath = buildPath(mode === 'accuracy' ? (m) => m.valAcc : (m) => m.valLoss);

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const last = metrics[metrics.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div
          className="inline-flex items-center rounded-lg bg-slate-950/50 p-0.5 border border-white/10"
          role="tablist"
          aria-label="Pilih grafik pelatihan"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'accuracy'}
            onClick={() => setMode('accuracy')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'accuracy'
                ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/40'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Akurasi
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'loss'}
            onClick={() => setMode('loss')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'loss'
                ? 'bg-orange-500/25 text-orange-100 ring-1 ring-orange-400/40'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Loss
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-300 tabular-nums">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block h-0.5 w-3.5 bg-[#38BDF8]" aria-hidden="true" />
            Latih:{' '}
            <strong className="font-mono font-medium text-white">
              {mode === 'accuracy'
                ? `${(last.trainAcc * 100).toFixed(1)}%`
                : last.trainLoss.toFixed(3)}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="inline-block h-0 w-3.5 border-t-2 border-dashed"
              style={{ borderColor: mode === 'accuracy' ? '#34D399' : '#FB923C' }}
              aria-hidden="true"
            />
            Validasi:{' '}
            <strong className="font-mono font-medium text-white">
              {mode === 'accuracy'
                ? `${(last.valAcc * 100).toFixed(1)}%`
                : last.valLoss.toFixed(3)}
            </strong>
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/45 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={
            mode === 'accuracy'
              ? `Grafik akurasi model dari epoch 1 hingga ${maxEpoch}`
              : `Grafik loss cross-entropy model dari epoch 1 hingga ${maxEpoch}`
          }
        >
          {ticks.map((ratio) => {
            const val = yMax * ratio;
            const y = yFor(val);
            return (
              <g key={ratio}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="rgba(148,163,184,0.18)"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#94A3B8"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {mode === 'accuracy' ? `${Math.round(val * 100)}%` : val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {[1, Math.round(maxEpoch / 2), maxEpoch].map((ep) => (
            <text
              key={ep}
              x={xFor(ep)}
              y={height - 8}
              textAnchor={ep === 1 ? 'start' : ep === maxEpoch ? 'end' : 'middle'}
              fill="#94A3B8"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              Ep {ep}
            </text>
          ))}

          <path
            d={trainPath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={valPath}
            fill="none"
            stroke={mode === 'accuracy' ? '#34D399' : '#FB923C'}
            strokeWidth="2.4"
            strokeDasharray="5 3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
