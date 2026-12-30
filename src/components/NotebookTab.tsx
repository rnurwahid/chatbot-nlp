import { useMemo, useState, type ReactNode } from 'react';
import { Check, Copy, Download, FileJson } from 'lucide-react';
import { formatIntentsJson } from '../data/intents';
import type { IntentsDataset, ModelConfig } from '../types/nlp';
import { generateColabNotebook, triggerFileDownload } from '../utils/notebookGenerator';

interface NotebookTabProps {
  dataset: IntentsDataset;
  config: ModelConfig;
}

export function NotebookTab({ dataset, config }: NotebookTabProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const notebook = useMemo(() => generateColabNotebook(dataset, config), [dataset, config]);
  const patternCount = dataset.intents.reduce((s, i) => s + i.patterns.length, 0);

  const handleCopyCell = async (idx: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      setCopiedIdx(null);
    }
  };

  const handleDownloadIpynb = () => {
    const serialized = JSON.stringify(notebook, null, 2);
    triggerFileDownload(
      'agentic_campus_penelitian_dl.ipynb',
      serialized,
      'application/x-ipynb+json;charset=utf-8'
    );
    setDownloadMsg('File agentic_campus_penelitian_dl.ipynb berhasil diunduh.');
    setTimeout(() => setDownloadMsg(null), 3200);
  };

  const handleDownloadIntents = () => {
    triggerFileDownload(
      'intents.json',
      formatIntentsJson(dataset),
      'application/json;charset=utf-8'
    );
    setDownloadMsg('File intents.json berhasil diunduh.');
    setTimeout(() => setDownloadMsg(null), 3200);
  };

  return (
    <div className="space-y-5">
      {/* Header Summary Strip */}
      <div className="glass-panel flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl p-5">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-semibold text-white font-mono">
            agentic_campus_penelitian_dl.ipynb
          </h2>
          <p className="text-xs text-slate-300 tabular-nums">
            Format Jupyter nbformat 4.5 · {notebook.cells.length} sel · {dataset.intents.length} intent · {patternCount} pattern · Mode {config.featureMode === 'tfidf' ? 'TF-IDF' : 'Bag-of-Words'} · {config.epochs} epoch
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadIntents}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer whitespace-nowrap"
          >
            <FileJson className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            Unduh intents.json
          </button>
          <button
            type="button"
            onClick={handleDownloadIpynb}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 via-sky-600 to-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm ring-1 ring-white/15 hover:opacity-95 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Unduh .ipynb untuk Colab
          </button>
        </div>
      </div>

      {downloadMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-emerald-100"
        >
          {downloadMsg}
        </div>
      )}

      {/* Sequential Cells Preview */}
      <div className="space-y-4">
        {notebook.cells.map((cell, index) => {
          const text = cell.source.join('');
          const isCode = cell.cell_type === 'code';
          const isWritefile = isCode && text.startsWith('%%writefile intents.json');

          return (
            <section
              key={index}
              aria-label={`Sel notebook nomor ${index + 1}`}
              className="glass-panel rounded-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-950/45 px-4 py-2">
                <span className="text-xs font-medium text-slate-300 tabular-nums">
                  Sel {String(index + 1).padStart(2, '0')} · {isCode ? 'Python' : 'Markdown'}
                  {isWritefile ? ' · dataset intents.json tertanam' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyCell(index, text)}
                  aria-label={`Salin isi sel ${index + 1}`}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {copiedIdx === index ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>

              {isCode ? (
                <pre
                  className={`overflow-x-auto p-4 text-[12.5px] leading-relaxed font-mono text-sky-100 bg-slate-950/55 ${
                    isWritefile ? 'max-h-[300px] overflow-y-auto' : ''
                  }`}
                >
                  <code>{text}</code>
                </pre>
              ) : (
                <div className="p-4 sm:p-5 space-y-2 text-sm leading-relaxed text-slate-200">
                  {renderMarkdownLines(text)}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function renderInlineMarkdown(line: string, keyPrefix: string): ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    const key = `${keyPrefix}-${i}`;
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={key} className="font-semibold text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={key}
          className="rounded-md bg-sky-500/15 border border-sky-400/25 px-1.5 py-0.5 font-mono text-[12px] text-sky-200"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={key} className="italic text-slate-100">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return <span key={key}>{tok}</span>;
  });
}

function renderMarkdownLines(source: string): ReactNode[] {
  const lines = source.split('\n');
  const nodes: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue;
    if (raw.startsWith('# ')) {
      nodes.push(
        <h3 key={i} className="text-lg font-bold text-white">
          {renderInlineMarkdown(raw.slice(2), `h1-${i}`)}
        </h3>
      );
    } else if (raw.startsWith('## ')) {
      nodes.push(
        <h3 key={i} className="text-base font-semibold text-white pt-1">
          {renderInlineMarkdown(raw.slice(3), `h2-${i}`)}
        </h3>
      );
    } else if (raw.startsWith('### ')) {
      nodes.push(
        <h4 key={i} className="text-sm font-semibold text-orange-200 pt-1.5">
          {renderInlineMarkdown(raw.slice(4), `h3-${i}`)}
        </h4>
      );
    } else if (/^\d+\.\s/.test(raw)) {
      nodes.push(
        <p key={i} className="pl-3 text-[13.5px] leading-relaxed">
          {renderInlineMarkdown(raw, `ol-${i}`)}
        </p>
      );
    } else {
      nodes.push(
        <p key={i} className="text-[13.5px] leading-relaxed">
          {renderInlineMarkdown(raw, `p-${i}`)}
        </p>
      );
    }
  }
  return nodes;
}
