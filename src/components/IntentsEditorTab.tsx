import { useRef, useState } from 'react';
import { Download, Plus, RotateCcw, Search, Trash2, Upload, X } from 'lucide-react';
import { formatIntentsJson, validateIntentsJson } from '../data/intents';
import type { IntentCategory, IntentItem, IntentsDataset } from '../types/nlp';
import { triggerFileDownload } from '../utils/notebookGenerator';

interface IntentsEditorTabProps {
  dataset: IntentsDataset;
  onUpdateDataset: (next: IntentsDataset) => void;
  onResetDataset: () => void;
}

const CATEGORIES: Array<'Semua' | IntentCategory> = [
  'Semua',
  'Skema & Proposal',
  'Pendanaan & RAB',
  'Pelaksanaan & Etika',
  'Luaran & Evaluasi',
  'Layanan Kampus',
  'Percakapan',
];

export function IntentsEditorTab({
  dataset,
  onUpdateDataset,
  onResetDataset,
}: IntentsEditorTabProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'json'>('cards');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | IntentCategory>('Semua');
  const [rawJson, setRawJson] = useState(() => formatIntentsJson(dataset));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [patternDrafts, setPatternDrafts] = useState<Record<string, string>>({});
  const [responseDrafts, setResponseDrafts] = useState<Record<string, string>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [newCategory, setNewCategory] = useState<IntentCategory>('Skema & Proposal');
  const [newPattern, setNewPattern] = useState('');
  const [newResponse, setNewResponse] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3200);
  };

  const switchView = (mode: 'cards' | 'json') => {
    if (mode === 'json') {
      setRawJson(formatIntentsJson(dataset));
      setJsonError(null);
    }
    setViewMode(mode);
  };

  const totalPatterns = dataset.intents.reduce((s, i) => s + i.patterns.length, 0);
  const totalResponses = dataset.intents.reduce((s, i) => s + i.responses.length, 0);

  const filteredIntents = dataset.intents.filter((item) => {
    const matchCategory =
      categoryFilter === 'Semua' || (item.category ?? 'Skema & Proposal') === categoryFilter;
    const q = search.trim().toLowerCase();
    if (!q) return matchCategory;
    return (
      matchCategory &&
      (item.tag.toLowerCase().includes(q) ||
        item.patterns.some((p) => p.toLowerCase().includes(q)) ||
        item.responses.some((r) => r.toLowerCase().includes(q)))
    );
  });

  const handleAddPattern = (tag: string) => {
    const text = (patternDrafts[tag] ?? '').trim();
    if (!text) return;
    const next: IntentsDataset = {
      intents: dataset.intents.map((item) =>
        item.tag === tag && !item.patterns.includes(text)
          ? { ...item, patterns: [...item.patterns, text] }
          : item
      ),
    };
    onUpdateDataset(next);
    setPatternDrafts((prev) => ({ ...prev, [tag]: '' }));
    showNotice(`Pattern baru ditambahkan ke "${tag}".`);
  };

  const handleRemovePattern = (tag: string, patternIdx: number) => {
    const target = dataset.intents.find((i) => i.tag === tag);
    if (!target || target.patterns.length <= 1) return;
    const next: IntentsDataset = {
      intents: dataset.intents.map((item) =>
        item.tag === tag
          ? { ...item, patterns: item.patterns.filter((_, i) => i !== patternIdx) }
          : item
      ),
    };
    onUpdateDataset(next);
  };

  const handleAddResponse = (tag: string) => {
    const text = (responseDrafts[tag] ?? '').trim();
    if (!text) return;
    const next: IntentsDataset = {
      intents: dataset.intents.map((item) =>
        item.tag === tag ? { ...item, responses: [...item.responses, text] } : item
      ),
    };
    onUpdateDataset(next);
    setResponseDrafts((prev) => ({ ...prev, [tag]: '' }));
    showNotice(`Response baru ditambahkan ke "${tag}".`);
  };

  const handleDeleteIntent = (tag: string) => {
    if (dataset.intents.length <= 2) {
      showNotice('Minimal 2 intent harus dipertahankan agar model tetap bisa dilatih.');
      return;
    }
    onUpdateDataset({ intents: dataset.intents.filter((i) => i.tag !== tag) });
    showNotice(`Intent "${tag}" dihapus.`);
  };

  const handleCreateIntent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTag = newTag
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '');
    if (!cleanedTag) {
      setAddError('Nama tag intent wajib diisi (gunakan huruf/angka/underscore).');
      return;
    }
    if (dataset.intents.some((i) => i.tag === cleanedTag)) {
      setAddError(`Tag "${cleanedTag}" sudah ada. Pilih nama tag lain.`);
      return;
    }
    const patterns = newPattern
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);
    const responses = newResponse
      .split('\n')
      .map((r) => r.trim())
      .filter(Boolean);
    if (patterns.length === 0 || responses.length === 0) {
      setAddError('Isi minimal satu baris pattern dan satu baris response.');
      return;
    }

    const item: IntentItem = {
      tag: cleanedTag,
      category: newCategory,
      patterns,
      responses,
    };
    onUpdateDataset({ intents: [...dataset.intents, item] });
    setNewTag('');
    setNewPattern('');
    setNewResponse('');
    setAddError(null);
    setShowAddForm(false);
    showNotice(`Intent baru "${cleanedTag}" berhasil dibuat.`);
  };

  const handleApplyRawJson = () => {
    const result = validateIntentsJson(rawJson);
    if (!result.valid || !result.dataset) {
      setJsonError(result.error ?? 'Format JSON tidak valid.');
      return;
    }
    setJsonError(null);
    onUpdateDataset(result.dataset);
    setRawJson(formatIntentsJson(result.dataset));
    showNotice('Perubahan JSON berhasil disimpan dan tervalidasi.');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = validateIntentsJson(content);
      if (!result.valid || !result.dataset) {
        setJsonError(result.error ?? 'File JSON gagal divalidasi.');
        setViewMode('json');
        setRawJson(content);
        return;
      }
      setJsonError(null);
      onUpdateDataset(result.dataset);
      setRawJson(formatIntentsJson(result.dataset));
      showNotice(`Berhasil mengimpor ${result.dataset.intents.length} intent dari "${file.name}".`);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleDownloadJson = () => {
    triggerFileDownload(
      'intents.json',
      formatIntentsJson(dataset),
      'application/json;charset=utf-8'
    );
    showNotice('File intents.json berhasil diunduh.');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-white">Dataset intents.json</h2>
          <p className="text-xs text-slate-300 tabular-nums">
            {dataset.intents.length} intent · {totalPatterns} pattern · {totalResponses} response
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl bg-slate-950/50 border border-white/10 p-0.5">
            <button
              type="button"
              onClick={() => switchView('cards')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'cards' ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/35' : 'text-slate-400 hover:text-white'
              }`}
            >
              Editor Tabel
            </button>
            <button
              type="button"
              onClick={() => switchView('json')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'json' ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/35' : 'text-slate-400 hover:text-white'
              }`}
            >
              Raw JSON
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/14 cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            Impor
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Unduh intents.json
          </button>
          <button
            type="button"
            onClick={() => {
              onResetDataset();
              setRawJson(formatIntentsJson(dataset));
              showNotice('Dataset dikembalikan ke bawaan Agentic Campus.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/14 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 backdrop-blur-sm px-4 py-2.5 text-xs font-medium text-emerald-100"
        >
          {feedback}
        </div>
      )}

      {viewMode === 'json' ? (
        <div className="space-y-3">
          {jsonError && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-200"
            >
              {jsonError}
            </div>
          )}
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 bg-slate-950/45">
              <span className="font-mono text-xs text-slate-300">intents.json</span>
              <button
                type="button"
                onClick={handleApplyRawJson}
                className="rounded-xl bg-gradient-to-r from-orange-600 via-sky-600 to-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 cursor-pointer whitespace-nowrap"
              >
                Validasi & Terapkan
              </button>
            </div>
            <label htmlFor="raw-intents-editor" className="sr-only">
              Editor JSON intents
            </label>
            <textarea
              id="raw-intents-editor"
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              spellCheck={false}
              className="w-full min-h-[520px] p-4 font-mono text-[13px] leading-relaxed text-slate-100 bg-slate-950/50 focus:outline-none resize-y"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Search, Category Filter & Add Intent */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor="intent-search" className="sr-only">
                  Cari intent atau pattern
                </label>
                <input
                  id="intent-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari tag, pattern, atau respons..."
                  className="w-full rounded-xl border border-white/15 bg-slate-950/50 backdrop-blur-sm pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/25"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 cursor-pointer whitespace-nowrap shadow-sm shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Intent Baru
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/40'
                      : 'bg-white/6 border border-white/12 text-slate-300 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateIntent}
              className="glass-panel rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Tambah Intent Kustom</h3>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  aria-label="Tutup form tambah intent"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {addError && (
                <p role="alert" className="text-xs font-medium text-red-300">
                  {addError}
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="new-tag" className="block text-xs font-medium text-slate-200">
                    Tag Intent
                  </label>
                  <input
                    id="new-tag"
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="contoh: riset_kolaborasi_internasional"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/55 px-3 py-2 text-sm font-mono text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="new-category" className="block text-xs font-medium text-slate-200">
                    Kategori
                  </label>
                  <select
                    id="new-category"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as IntentCategory)}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/55 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
                  >
                    {CATEGORIES.slice(1).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="new-patterns" className="block text-xs font-medium text-slate-200">
                    Patterns (1 kalimat per baris)
                  </label>
                  <textarea
                    id="new-patterns"
                    rows={3}
                    value={newPattern}
                    onChange={(e) => setNewPattern(e.target.value)}
                    placeholder={'syarat hibah kolaborasi luar negeri\nskema riset internasional kampus'}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/55 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="new-responses" className="block text-xs font-medium text-slate-200">
                    Responses (1 jawaban per baris)
                  </label>
                  <textarea
                    id="new-responses"
                    rows={3}
                    value={newResponse}
                    onChange={(e) => setNewResponse(e.target.value)}
                    placeholder="Skema kolaborasi internasional mensyaratkan surat kesepakatan mitra riset luar negeri..."
                    className="w-full rounded-xl border border-white/15 bg-slate-950/55 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/14 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer"
                >
                  Simpan Intent
                </button>
              </div>
            </form>
          )}

          {/* Intents List */}
          {filteredIntents.length === 0 ? (
            <div className="glass-panel rounded-2xl py-12 text-center text-sm text-slate-300">
              Tidak ada intent yang cocok dengan filter pencarian.
            </div>
          ) : (
            <div className="glass-panel rounded-2xl divide-y divide-white/10 overflow-hidden">
              {filteredIntents.map((intent) => (
                <article key={intent.tag} className="p-5 space-y-4 hover:bg-white/[0.03] transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-mono text-sm font-semibold text-sky-200">
                        {intent.tag}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                        {intent.category ?? 'Kustom'} · {intent.patterns.length} pattern · {intent.responses.length} response
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteIntent(intent.tag)}
                      aria-label={`Hapus intent ${intent.tag}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 hover:text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Patterns */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-emerald-300">Contoh Input (Patterns)</h4>
                      <ul className="divide-y divide-white/8 text-[13px] text-slate-200">
                        {intent.patterns.map((pat, idx) => (
                          <li key={`${intent.tag}-p-${idx}`} className="flex items-center justify-between gap-2 py-1.5">
                            <span>{pat}</span>
                            {intent.patterns.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemovePattern(intent.tag, idx)}
                                aria-label={`Hapus pattern "${pat}" dari ${intent.tag}`}
                                className="text-slate-500 hover:text-red-300 shrink-0 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={patternDrafts[intent.tag] ?? ''}
                          onChange={(e) =>
                            setPatternDrafts((prev) => ({ ...prev, [intent.tag]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddPattern(intent.tag);
                            }
                          }}
                          placeholder="Tambah contoh pertanyaan..."
                          aria-label={`Tambah pattern untuk ${intent.tag}`}
                          className="flex-1 min-w-0 rounded-xl border border-white/15 bg-slate-950/50 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddPattern(intent.tag)}
                          className="rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-white/15 cursor-pointer whitespace-nowrap"
                        >
                          Tambah
                        </button>
                      </div>
                    </div>

                    {/* Responses */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-orange-300">Jawaban Chatbot (Responses)</h4>
                      <ul className="space-y-2.5 text-[12.5px] text-slate-200 leading-relaxed max-h-[380px] overflow-y-auto pr-1">
                        {intent.responses.map((res, idx) => (
                          <li
                            key={`${intent.tag}-r-${idx}`}
                            className="whitespace-pre-line rounded-xl border border-white/10 bg-slate-950/35 p-3"
                          >
                            {res}
                          </li>
                        ))}
                      </ul>
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={responseDrafts[intent.tag] ?? ''}
                          onChange={(e) =>
                            setResponseDrafts((prev) => ({ ...prev, [intent.tag]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddResponse(intent.tag);
                            }
                          }}
                          placeholder="Tambah jawaban baru..."
                          aria-label={`Tambah response untuk ${intent.tag}`}
                          className="flex-1 min-w-0 rounded-xl border border-white/15 bg-slate-950/50 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-orange-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddResponse(intent.tag)}
                          className="rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-white/15 cursor-pointer whitespace-nowrap"
                        >
                          Tambah
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
