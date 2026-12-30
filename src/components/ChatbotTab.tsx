import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  FileText,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type { ChatMessage, TrainedMlpModel } from '../types/nlp';

interface ChatbotTabProps {
  model: TrainedMlpModel;
  messages: ChatMessage[];
  isTraining: boolean;
  datasetDirty: boolean;
  onRetrain: () => void;
  onSendMessage: (text: string) => void;
}

const STARTER_CARDS = [
  {
    title: 'Skema & Pagu Hibah',
    prompt: 'Apa saja skema penelitian yang dibuka di Universitas A?',
    icon: BookOpen,
    accent: 'text-sky-300 bg-sky-500/20 ring-1 ring-sky-400/25',
    hoverBorder: 'hover:border-sky-400/45 hover:bg-sky-500/12',
  },
  {
    title: 'Alur Proposal 7 Tahap',
    prompt: 'Bagaimana alur lengkap pengajuan proposal sampai kontrak?',
    icon: FileText,
    accent: 'text-orange-300 bg-orange-500/20 ring-1 ring-orange-400/25',
    hoverBorder: 'hover:border-orange-400/45 hover:bg-orange-500/12',
  },
  {
    title: 'Aturan RAB & Pajak SPJ',
    prompt: 'Apa saja aturan persentase RAB dan barang yang dilarang?',
    icon: Wallet,
    accent: 'text-emerald-300 bg-emerald-500/20 ring-1 ring-emerald-400/25',
    hoverBorder: 'hover:border-emerald-400/45 hover:bg-emerald-500/12',
  },
  {
    title: 'Etika, Turnitin & Insentif',
    prompt: 'Berapa insentif publikasi jurnal Scopus Q1 sampai Sinta 3?',
    icon: ShieldCheck,
    accent: 'text-teal-300 bg-teal-500/20 ring-1 ring-teal-400/25',
    hoverBorder: 'hover:border-teal-400/45 hover:bg-teal-500/12',
  },
];

const FOLLOW_UPS_BY_TAG: Record<string, string[]> = {
  sapaan: [
    'Apa saja skema penelitian yang dibuka di Universitas A?',
    'Bagaimana alur lengkap pengajuan proposal sampai kontrak?',
  ],
  profil_lppm_universitas_a: [
    'Apa saja skema penelitian yang dibuka di Universitas A?',
    'Dimana kontak resmi dan klinik proposal LPPM Universitas A?',
  ],
  skema_penelitian: [
    'Kalau syarat pengusulnya apa saja?',
    'Berapa pagu dana masing-masing skema?',
  ],
  syarat_pengusul: [
    'Bagaimana alur lengkap pengajuan proposal sampai kontrak?',
    'Apa saja format font, margin, dan jumlah halaman proposal?',
  ],
  alur_pengajuan_proposal: [
    'Apa saja format font, margin, dan jumlah halaman proposal?',
    'Kapan jadwal kalender seleksi Batch 1 dan Batch 2?',
  ],
  format_dokumen_proposal: [
    'Apa saja aturan persentase RAB dan barang yang dilarang?',
    'Bagaimana kriteria penilaian dan passing grade reviewer?',
  ],
  besaran_dana_hibah: [
    'Apa saja aturan persentase RAB dan barang yang dilarang?',
    'Bagaimana aturan pencairan dana 70/30 dan pajak SPJ?',
  ],
  aturan_rab_komponen: [
    'Bagaimana aturan pencairan dana 70/30 dan pajak SPJ?',
    'Apa saja kesalahan fatal agar proposal lolos seleksi?',
  ],
  pencairan_dan_spj: [
    'Apa saja syarat logbook, monev tengah, dan laporan akhir?',
    'Apa sanksi kalau terlambat mengumpulkan laporan atau SPJ?',
  ],
  jadwal_kalender_seleksi: [
    'Bagaimana kriteria penilaian dan passing grade reviewer?',
    'Bagaimana proses revisi dan tanda tangan kontrak setelah lolos?',
  ],
  kriteria_penilaian_reviewer: [
    'Apa saja kesalahan fatal agar proposal lolos seleksi?',
    'Bagaimana proses revisi dan tanda tangan kontrak setelah lolos?',
  ],
  kontrak_dan_revisi: [
    'Bagaimana aturan pencairan dana 70/30 dan pajak SPJ?',
    'Apa saja syarat logbook, monev tengah, dan laporan akhir?',
  ],
  perbandingan_dan_tips_lolos: [
    'Apa saja skema penelitian yang dibuka di Universitas A?',
    'Bagaimana alur lengkap pengajuan proposal sampai kontrak?',
  ],
  etika_dan_clearance: [
    'Berapa batas maksimal skor Turnitin di Universitas A?',
    'Bagaimana aturan metodologi, validasi kuesioner, dan dataset?',
  ],
  plagiasi_turnitin: [
    'Kapan riset wajib mengurus izin etik KEP-UA?',
    'Apa saja format font, margin, dan jumlah halaman proposal?',
  ],
  metodologi_dan_dataset: [
    'Fasilitas lab dan GPU A100 Universitas A apa saja?',
    'Bagaimana cara daftar jadi asisten peneliti dan konversi SKS?',
  ],
  fasilitas_lab_komputasi: [
    'Bagaimana cara daftar jadi asisten peneliti dan konversi SKS?',
    'Berapa insentif publikasi jurnal Scopus Q1 sampai Sinta 3?',
  ],
  asisten_peneliti_mahasiswa: [
    'Apa saja skema penelitian yang dibuka di Universitas A?',
    'Fasilitas lab dan GPU A100 Universitas A apa saja?',
  ],
  luaran_publikasi_jurnal: [
    'Bagaimana biaya daftar HKI, paten, dan pembagian royaltinya?',
    'Apa saja syarat logbook, monev tengah, dan laporan akhir?',
  ],
  hki_dan_paten: [
    'Berapa insentif publikasi jurnal Scopus Q1 sampai Sinta 3?',
    'Apa saja syarat logbook, monev tengah, dan laporan akhir?',
  ],
  laporan_logbook_monev: [
    'Apa sanksi kalau terlambat mengumpulkan laporan atau SPJ?',
    'Bagaimana aturan pencairan dana 70/30 dan pajak SPJ?',
  ],
  sanksi_keterlambatan_perpanjangan: [
    'Dimana kontak resmi dan klinik proposal LPPM Universitas A?',
    'Apa saja syarat logbook, monev tengah, dan laporan akhir?',
  ],
  kontak_helpdesk_lppm: [
    'Bagaimana alur lengkap pengajuan proposal sampai kontrak?',
    'Kapan jadwal kalender seleksi Batch 1 dan Batch 2?',
  ],
  terima_kasih_pamit: [
    'Apa saja skema penelitian yang dibuka di Universitas A?',
    'Dimana kontak resmi dan klinik proposal LPPM Universitas A?',
  ],
  fallback: [
    'Apa saja skema penelitian yang dibuka di Universitas A?',
    'Apa saja aturan persentase RAB dan barang yang dilarang?',
    'Berapa insentif publikasi jurnal Scopus Q1 sampai Sinta 3?',
  ],
};

function renderInlineFormatting(text: string, prefix: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    const key = `${prefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded-md bg-white/10 border border-white/10 px-1.5 py-0.5 font-mono text-[12.5px] text-sky-200 break-words"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic text-slate-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  return splitTableRow(trimmed).every((cell) => /^:?-{2,}:?$/.test(cell));
}

function renderMarkdownTable(tableLines: string[], key: string): ReactNode {
  if (tableLines.length < 2) return null;
  const headers = splitTableRow(tableLines[0]);
  const hasSep = isTableSeparator(tableLines[1]);
  const bodyLines = hasSep ? tableLines.slice(2) : tableLines.slice(1);

  return (
    <div
      key={key}
      className="my-1 overflow-x-auto rounded-xl border border-white/12 bg-slate-950/45 backdrop-blur-sm"
    >
      <table className="min-w-full border-collapse text-left text-[13px] leading-snug">
        <thead>
          <tr className="bg-white/8 border-b border-white/12">
            {headers.map((header, hIdx) => (
              <th
                key={hIdx}
                className="px-2.5 sm:px-3 py-2 font-semibold text-sky-200 whitespace-nowrap"
              >
                {renderInlineFormatting(header, `${key}-th-${hIdx}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/8">
          {bodyLines.map((rowLine, rIdx) => {
            const cells = splitTableRow(rowLine);
            return (
              <tr key={rIdx} className="hover:bg-white/4 transition-colors">
                {cells.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-2.5 sm:px-3 py-2 text-slate-200 align-top ${
                      cIdx === 0 ? 'min-w-[125px]' : 'whitespace-nowrap sm:whitespace-normal'
                    }`}
                  >
                    {renderInlineFormatting(cell, `${key}-td-${rIdx}-${cIdx}`)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function renderBotMessage(text: string): ReactNode {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-[15px] leading-7 text-slate-100">
      {blocks.map((block, bIdx) => {
        const trimmedBlock = block.trim();
        if (trimmedBlock === '---') {
          return <hr key={bIdx} className="border-white/12 my-2" />;
        }

        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        if (lines.length === 0) return null;

        // Parse sequential segments inside a block (supports paragraph + table + bullets mixed)
        const nodes: ReactNode[] = [];
        let i = 0;
        while (i < lines.length) {
          const line = lines[i];

          if (
            line.startsWith('|') &&
            i + 1 < lines.length &&
            isTableSeparator(lines[i + 1])
          ) {
            const tableLines: string[] = [];
            while (i < lines.length && lines[i].startsWith('|')) {
              tableLines.push(lines[i]);
              i++;
            }
            nodes.push(renderMarkdownTable(tableLines, `tbl-${bIdx}-${i}`));
            continue;
          }

          if (line.startsWith('• ')) {
            const bulletLines: string[] = [];
            while (i < lines.length && lines[i].startsWith('• ')) {
              bulletLines.push(lines[i]);
              i++;
            }
            nodes.push(
              <ul key={`ul-${bIdx}-${i}`} className="space-y-1.5 pl-4 list-disc marker:text-sky-400">
                {bulletLines.map((bl, lIdx) => (
                  <li key={lIdx} className="pl-1">
                    {renderInlineFormatting(bl.slice(2), `b-${bIdx}-${i}-${lIdx}`)}
                  </li>
                ))}
              </ul>
            );
            continue;
          }

          if (/^\d+\.\s/.test(line)) {
            const orderedLines: string[] = [];
            while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
              orderedLines.push(lines[i]);
              i++;
            }
            nodes.push(
              <ol
                key={`ol-${bIdx}-${i}`}
                className="space-y-1.5 pl-5 list-decimal marker:text-emerald-300 marker:font-medium"
              >
                {orderedLines.map((ol, lIdx) => (
                  <li key={lIdx} className="pl-1">
                    {renderInlineFormatting(ol.replace(/^\d+\.\s/, ''), `o-${bIdx}-${i}-${lIdx}`)}
                  </li>
                ))}
              </ol>
            );
            continue;
          }

          nodes.push(
            <p key={`p-${bIdx}-${i}`}>
              {renderInlineFormatting(line, `p-${bIdx}-${i}`)}
            </p>
          );
          i++;
        }

        return (
          <div key={bIdx} className="space-y-1.5">
            {nodes}
          </div>
        );
      })}
    </div>
  );
}

export function ChatbotTab({
  model,
  messages,
  isTraining,
  datasetDirty,
  onRetrain,
  onSendMessage,
}: ChatbotTabProps) {
  const [input, setInput] = useState('');
  const [expandedMsgId, setExpandedMsgId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setInput('');
  };

  const isEmpty = messages.length === 0;
  const lastBotMsgId = [...messages].reverse().find((m) => m.role === 'bot')?.id;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {datasetDirty && (
        <div className="mx-auto w-full max-w-[840px] px-4 pt-3">
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-400/35 bg-orange-500/15 backdrop-blur-md px-4 py-2.5 text-xs text-orange-100"
          >
            <span>
              Dataset <code className="font-mono font-semibold text-orange-200">intents.json</code> diperbarui. Latih ulang model agar jawaban memakai bobot terbaru.
            </span>
            <button
              type="button"
              onClick={onRetrain}
              disabled={isTraining}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-500 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Latih Ulang
            </button>
          </div>
        </div>
      )}

      {/* Scrollable ChatGPT / Gemini style conversation stream */}
      <div
        data-testid="chat-messages"
        className="flex-1 overflow-y-auto px-4 sm:px-6"
      >
        <div className="mx-auto w-full max-w-[840px] py-4 sm:py-10 min-h-full flex flex-col">
          {isEmpty ? (
            <div className="my-auto space-y-5 sm:space-y-8 pb-3 sm:pb-6">
              <div className="text-center space-y-2.5">
                <div
                  aria-hidden="true"
                  className="mx-auto h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-br from-orange-500 via-sky-500 to-emerald-500 shadow-lg shadow-sky-500/30 ring-1 ring-white/25 flex items-center justify-center"
                >
                  <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
                <h1 className="text-[22px] leading-tight sm:text-[32px] font-bold tracking-tight text-white [text-wrap:balance]">
                  Ada yang bisa dibantu soal riset Universitas A?
                </h1>
                <p className="text-[13px] sm:text-[15px] text-slate-300 max-w-xl mx-auto">
                  Asisten NLP resmi <strong className="font-semibold text-slate-100">LPPM Universitas A</strong> (Agentic Campus) dengan aturan lengkap skema, proposal, RAB/SPJ, etika, publikasi, hingga sanksi dari{' '}
                  <code className="font-mono text-xs text-sky-300">intents.json</code>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                {STARTER_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => onSendMessage(card.prompt)}
                      className={`group glass-panel rounded-2xl p-3 sm:p-4 text-left transition-all cursor-pointer flex sm:block items-start gap-3 sm:space-y-2 ${card.hoverBorder}`}
                    >
                      <div className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.accent}`}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-50 group-hover:text-white transition-colors">
                          {card.title}
                        </p>
                        <p className="text-xs text-slate-300 mt-0.5 leading-snug sm:leading-relaxed">
                          {card.prompt}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-7 pb-6">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const pred = msg.prediction;
                const isExpanded = expandedMsgId === msg.id;
                const followUps =
                  msg.id === lastBotMsgId && pred ? FOLLOW_UPS_BY_TAG[pred.predictedTag] : undefined;

                if (isUser) {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="glass-user-bubble max-w-[82%] rounded-2xl rounded-br-md px-4 py-3 text-[15px] leading-relaxed text-white">
                        <p className="whitespace-pre-line">{msg.text}</p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3.5">
                    <div
                      aria-hidden="true"
                      className="mt-0.5 h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-orange-500 via-sky-500 to-emerald-500 ring-1 ring-white/25 flex items-center justify-center shadow-md shadow-sky-900/40"
                    >
                      <BookOpen className="h-4 w-4 text-white" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-2.5">
                      {renderBotMessage(msg.text)}

                      {followUps && followUps.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {followUps.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => onSendMessage(q)}
                              className="rounded-xl border border-white/15 bg-white/6 px-3 py-1.5 text-left text-xs text-slate-200 hover:bg-sky-500/18 hover:border-sky-400/40 hover:text-white transition-colors cursor-pointer"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}

                      {pred && (
                        <div className="space-y-2.5 pt-0.5">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 tabular-nums">
                            <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap">
                              {pred.isFallback ? (
                                <AlertTriangle className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                              )}
                              <span className={pred.isFallback ? 'text-orange-300' : 'text-emerald-300'}>
                                {pred.isFallback ? 'Fallback (ragu)' : pred.predictedTag}
                              </span>
                            </span>
                            <span className="whitespace-nowrap">
                              Keyakinan:{' '}
                              <strong className="font-mono font-medium text-slate-100">
                                {(pred.confidence * 100).toFixed(1)}%
                              </strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => setExpandedMsgId(isExpanded ? null : msg.id)}
                              className="text-sky-300 hover:text-sky-200 hover:underline font-medium cursor-pointer whitespace-nowrap"
                            >
                              {isExpanded ? 'Sembunyikan analisis' : 'Lihat probabilitas'}
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="glass-panel rounded-xl px-4 py-3 space-y-2.5 text-xs">
                              <div>
                                <span className="text-slate-400">Token dikenali: </span>
                                <span className="font-mono text-sky-200">
                                  {pred.matchedTokens.length > 0
                                    ? pred.matchedTokens.join(', ')
                                    : 'tidak ada kata di kosakata pelatihan'}
                                </span>
                              </div>
                              <div className="space-y-1.5">
                                <p className="font-medium text-slate-200">Top-3 Probabilitas Softmax</p>
                                {pred.topPredictions.map((item, rank) => {
                                  const pct = Math.max(0, Math.min(100, item.probability * 100));
                                  const barColor =
                                    rank === 0 && !pred.isFallback
                                      ? '#38BDF8'
                                      : rank === 1
                                        ? '#34D399'
                                        : '#FB923C';
                                  return (
                                    <div
                                      key={item.tag}
                                      className="grid grid-cols-[135px_1fr_46px] items-center gap-2"
                                    >
                                      <span className="font-mono text-slate-300 truncate">
                                        {item.tag}
                                      </span>
                                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                                        <div
                                          className="h-full rounded-full transition-transform origin-left"
                                          style={{ width: `${pct}%`, backgroundColor: barColor }}
                                        />
                                      </div>
                                      <span className="font-mono text-right text-white tabular-nums">
                                        {pct.toFixed(1)}%
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Signature Floating Bottom Glass Composer (ChatGPT / Gemini style) */}
      <div className="px-4 sm:px-6 pb-4 pt-2">
        <div className="mx-auto w-full max-w-[840px] space-y-2">
          <form
            onSubmit={handleSubmit}
            className="glass-composer rounded-2xl p-2 pl-4 flex items-center gap-2.5 transition-shadow focus-within:ring-2 focus-within:ring-sky-400/40"
          >
            <label htmlFor="chat-input" className="sr-only">
              Kirim pesan ke agen penelitian
            </label>
            <input
              id="chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanyakan skema riset, proposal, RAB, etika, publikasi, atau HKI..."
              className="flex-1 min-w-0 bg-transparent py-2 text-[15px] text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Kirim pesan"
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-sky-500 to-emerald-500 text-white shadow-md shadow-sky-900/40 hover:opacity-95 transition-opacity shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>

          <p className="text-center text-[11px] text-slate-400 tabular-nums">
            Model {model.config.featureMode === 'tfidf' ? 'TF-IDF' : 'Bag-of-Words'} + MLP · {model.summary.classCount} intent penelitian · Akurasi validasi {(model.summary.finalValAcc * 100).toFixed(1)}% · Ekspor siap pakai untuk Google Colab
          </p>
        </div>
      </div>
    </div>
  );
}
