import { RefreshCw, X } from 'lucide-react';
import type { ModelConfig, TrainedMlpModel } from '../types/nlp';
import { TrainingChart } from './TrainingChart';

interface ModelDrawerProps {
  open: boolean;
  model: TrainedMlpModel;
  config: ModelConfig;
  isTraining: boolean;
  datasetDirty: boolean;
  onClose: () => void;
  onConfigChange: (next: ModelConfig) => void;
  onRetrain: () => void;
}

export function ModelDrawer({
  open,
  model,
  config,
  isTraining,
  datasetDirty,
  onClose,
  onConfigChange,
  onRetrain,
}: ModelDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan dan evaluasi model Deep Learning"
    >
      <button
        type="button"
        aria-label="Tutup panel model"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[3px] cursor-pointer"
      />

      <aside className="relative z-10 w-full max-w-[390px] h-full overflow-y-auto glass-panel border-l border-white/15 flex flex-col divide-y divide-white/10">
        <div className="flex items-center justify-between gap-3 px-5 py-3 sticky top-0 bg-slate-950/65 backdrop-blur-xl z-10 border-b border-white/10">
          <div>
            <h2 className="text-base font-semibold text-white">Pengaturan Model ML</h2>
            <p className="text-xs text-slate-400 tabular-nums">
              {model.summary.classCount} intent · {model.summary.patternCount} pattern
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan model"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          {datasetDirty && (
            <div className="rounded-lg border border-orange-400/35 bg-orange-500/15 px-3 py-2 text-xs text-orange-100">
              Dataset berubah. Klik <strong>Latih Ulang Model</strong> untuk memperbarui bobot.
            </div>
          )}

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-sky-500/12 border border-sky-400/20 p-3">
              <dt className="text-xs text-slate-300">Akurasi latih</dt>
              <dd className="font-mono text-lg font-semibold text-sky-300 tabular-nums">
                {(model.summary.finalTrainAcc * 100).toFixed(1)}%
              </dd>
            </div>
            <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/20 p-3">
              <dt className="text-xs text-slate-300">Akurasi validasi</dt>
              <dd className="font-mono text-lg font-semibold text-emerald-300 tabular-nums">
                {(model.summary.finalValAcc * 100).toFixed(1)}%
              </dd>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/12 p-3">
              <dt className="text-xs text-slate-400">Kosakata fitur</dt>
              <dd className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                {model.summary.vocabSize} kata
              </dd>
            </div>
            <div className="rounded-xl bg-orange-500/12 border border-orange-400/20 p-3">
              <dt className="text-xs text-slate-300">Total parameter</dt>
              <dd className="font-mono text-base font-semibold text-orange-300 tabular-nums">
                {model.summary.totalParams.toLocaleString('id-ID')}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-slate-400 tabular-nums">
            {model.summary.trainCount} latih · {model.summary.valCount} validasi · Selesai dalam {model.summary.durationMs} ms
          </p>
        </div>

        <div className="p-4">
          <TrainingChart metrics={model.metrics} />
        </div>

        <div className="p-4 pb-5 space-y-3">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-200">Representasi Teks</span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-950/50 p-1 border border-white/10">
              <button
                type="button"
                onClick={() => onConfigChange({ ...config, featureMode: 'bow' })}
                className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  config.featureMode === 'bow'
                    ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Bag-of-Words
              </button>
              <button
                type="button"
                onClick={() => onConfigChange({ ...config, featureMode: 'tfidf' })}
                className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  config.featureMode === 'tfidf'
                    ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                TF-IDF
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="param-epochs" className="font-medium text-slate-200">
                Epoch pelatihan
              </label>
              <span className="font-mono text-sky-300 tabular-nums">{config.epochs} epoch</span>
            </div>
            <input
              id="param-epochs"
              type="range"
              min={30}
              max={240}
              step={10}
              value={config.epochs}
              onChange={(e) => onConfigChange({ ...config, epochs: Number(e.target.value) })}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="param-h1" className="font-medium text-slate-200">
                Neuron Hidden Layer 1
              </label>
              <span className="font-mono text-emerald-300 tabular-nums">{config.hiddenUnits1} unit</span>
            </div>
            <input
              id="param-h1"
              type="range"
              min={16}
              max={96}
              step={8}
              value={config.hiddenUnits1}
              onChange={(e) => onConfigChange({ ...config, hiddenUnits1: Number(e.target.value) })}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="param-lr" className="font-medium text-slate-200">
                Learning Rate (Adam)
              </label>
              <span className="font-mono text-orange-300 tabular-nums">{config.learningRate.toFixed(3)}</span>
            </div>
            <input
              id="param-lr"
              type="range"
              min={0.003}
              max={0.04}
              step={0.001}
              value={config.learningRate}
              onChange={(e) => onConfigChange({ ...config, learningRate: Number(e.target.value) })}
              className="w-full accent-orange-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="param-threshold" className="font-medium text-slate-200">
                Ambang batas Fallback
              </label>
              <span className="font-mono text-orange-300 tabular-nums">
                {Math.round(config.confidenceThreshold * 100)}%
              </span>
            </div>
            <input
              id="param-threshold"
              type="range"
              min={0.2}
              max={0.85}
              step={0.05}
              value={config.confidenceThreshold}
              onChange={(e) =>
                onConfigChange({ ...config, confidenceThreshold: Number(e.target.value) })
              }
              className="w-full accent-orange-400 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={onRetrain}
            disabled={isTraining}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 via-emerald-600 to-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/40 ring-1 ring-white/15 hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${isTraining ? 'animate-spin' : ''}`} aria-hidden="true" />
            {isTraining ? 'Melatih model...' : 'Latih Ulang Model'}
          </button>
        </div>
      </aside>
    </div>
  );
}
