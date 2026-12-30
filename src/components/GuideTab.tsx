import { Download } from 'lucide-react';
import type { IntentsDataset, ModelConfig } from '../types/nlp';
import { generateColabNotebook, triggerFileDownload } from '../utils/notebookGenerator';

interface GuideTabProps {
  dataset: IntentsDataset;
  config: ModelConfig;
}

export function GuideTab({ dataset, config }: GuideTabProps) {
  const handleQuickDownload = () => {
    const nb = generateColabNotebook(dataset, config);
    triggerFileDownload(
      'agentic_campus_penelitian_dl.ipynb',
      JSON.stringify(nb, null, 2),
      'application/x-ipynb+json;charset=utf-8'
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-white">
            Cara Membuka &amp; Menjalankan di Google Colab
          </h2>
          <p className="text-sm text-slate-300">
            Notebook sudah menyertakan dataset <code className="font-mono text-xs text-sky-300">intents.json</code> di dalamnya sehingga bisa langsung dijalankan dalam satu unggahan.
          </p>
        </div>

        <ol className="space-y-4 text-sm text-slate-200">
          <li className="border-b border-white/10 pb-4">
            <p className="font-semibold text-white">1. Unduh file notebook (.ipynb)</p>
            <p className="mt-1 leading-relaxed">
              Klik tombol <strong className="font-medium text-orange-200">Unduh .ipynb</strong> di pojok kanan atas atau bilah samping. File <code className="font-mono text-xs text-sky-300">agentic_campus_penelitian_dl.ipynb</code> otomatis memuat seluruh {dataset.intents.length} intent Penelitian Agentic Campus dan hyperparameter terbaru.
            </p>
          </li>
          <li className="border-b border-white/10 pb-4">
            <p className="font-semibold text-white">2. Buka Google Colab &amp; Upload Notebook</p>
            <p className="mt-1 leading-relaxed">
              Buka <strong className="text-sky-200">colab.research.google.com</strong> → pilih tab <strong className="text-white">Upload</strong> → unggah file <code className="font-mono text-xs text-sky-300">agentic_campus_penelitian_dl.ipynb</code>.
            </p>
          </li>
          <li className="border-b border-white/10 pb-4">
            <p className="font-semibold text-white">3. Jalankan seluruh sel (Runtime → Run all)</p>
            <p className="mt-1 leading-relaxed">
              Colab akan memasang pustaka, membuat file <code className="font-mono text-xs text-sky-300">intents.json</code> melalui <code className="font-mono text-xs text-emerald-300">%%writefile</code>, memproses teks NLP, melatih jaringan saraf Keras, lalu menampilkan grafik akurasi/loss serta confusion matrix.
            </p>
          </li>
          <li>
            <p className="font-semibold text-white">4. Uji mode percakapan interaktif</p>
            <p className="mt-1 leading-relaxed">
              Pada sel terakhir, hapus tanda <code className="font-mono text-xs text-orange-300">#</code> di depan <code className="font-mono text-xs text-emerald-300">run_chat()</code> untuk mengobrol langsung dengan agen Penelitian Agentic Campus di terminal Colab. Ketik <code className="font-mono text-xs text-sky-300">keluar</code> untuk berhenti.
            </p>
          </li>
        </ol>

        <div>
          <button
            type="button"
            onClick={handleQuickDownload}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 via-sky-600 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/40 ring-1 ring-white/15 hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Unduh agentic_campus_penelitian_dl.ipynb
          </button>
        </div>
      </section>

      <aside className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-white">Arsitektur Deep Learning</h3>
          <p className="text-xs text-slate-300">
            Sinkron antara simulasi browser dan kode TensorFlow / Keras di notebook.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/12 text-slate-400">
                <th className="py-2 pr-3 font-medium">Lapisan</th>
                <th className="py-2 pr-3 font-medium">Aktivasi</th>
                <th className="py-2 text-right font-medium">Konfigurasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-slate-100">
              <tr>
                <td className="py-2.5 pr-3 font-mono">Input</td>
                <td className="py-2.5 pr-3 text-slate-400">—</td>
                <td className="py-2.5 text-right font-mono tabular-nums text-orange-300">
                  {config.featureMode === 'tfidf' ? 'TF-IDF' : 'BoW'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">Dense 1</td>
                <td className="py-2.5 pr-3 text-slate-300">ReLU</td>
                <td className="py-2.5 text-right font-mono tabular-nums text-sky-300">{config.hiddenUnits1} unit</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">Dropout 1</td>
                <td className="py-2.5 pr-3 text-slate-400">—</td>
                <td className="py-2.5 text-right font-mono tabular-nums">{config.dropoutRate}</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">Dense 2</td>
                <td className="py-2.5 pr-3 text-slate-300">ReLU</td>
                <td className="py-2.5 text-right font-mono tabular-nums text-sky-300">{config.hiddenUnits2} unit</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-mono">Output</td>
                <td className="py-2.5 pr-3 text-slate-300">Softmax</td>
                <td className="py-2.5 text-right font-mono tabular-nums text-emerald-300">{dataset.intents.length} kelas</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="border-t border-white/10 pt-4 space-y-2 text-xs text-slate-300 leading-relaxed">
          <p className="font-semibold text-white">Catatan Adaptasi Tema AI Agen NLP</p>
          <p>
            Jika ingin menambah atau menyesuaikan informasi riset kampus, cukup ubah tab <strong className="text-sky-200">Intents JSON</strong> lalu unduh ulang file <code className="font-mono text-sky-300">.ipynb</code>. Seluruh label kelas, dimensi input, dan evaluasi akan menyesuaikan otomatis.
          </p>
        </div>
      </aside>
    </div>
  );
}
