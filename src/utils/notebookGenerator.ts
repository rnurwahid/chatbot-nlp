import { formatIntentsJson } from '../data/intents';
import type { IntentsDataset, JupyterNotebook, ModelConfig, NotebookCell } from '../types/nlp';

function toSourceLines(text: string): string[] {
  const lines = text.split('\n');
  return lines.map((line, index) => (index < lines.length - 1 ? `${line}\n` : line));
}

function mdCell(text: string): NotebookCell {
  return {
    cell_type: 'markdown',
    metadata: {},
    source: toSourceLines(text.trim()),
  };
}

function codeCell(code: string): NotebookCell {
  return {
    cell_type: 'code',
    metadata: {},
    execution_count: null,
    outputs: [],
    source: toSourceLines(code.trim()),
  };
}

export function generateColabNotebook(
  dataset: IntentsDataset,
  config: ModelConfig
): JupyterNotebook {
  const intentsJson = formatIntentsJson(dataset);
  const patternTotal = dataset.intents.reduce((sum, item) => sum + item.patterns.length, 0);
  const useTfidf = config.featureMode === 'tfidf';

  const cells: NotebookCell[] = [
    mdCell(`# AI Agen NLP Bidang Penelitian — LPPM Universitas A (Agentic Campus)

Notebook ini berfokus secara tunggal pada topik **Layanan Penelitian (Riset Kampus) Universitas A** di dalam ekosistem **Agentic Campus**. Siap dijalankan langsung di **Google Colab** (**Runtime → Run all**). Seluruh dataset \`intents.json\` (${dataset.intents.length} intent, ${patternTotal} pattern) sudah tertanam di dalam sel 3 sehingga tidak perlu unggah file terpisah.

### Arsitektur & Metodologi Deep Learning
1. **Preprocessing NLP**: normalisasi istilah penelitian Universitas A dan bahasa percakapan (\`riset -> penelitian\`, \`rab/spj -> anggaran\`, \`biaya/pagu -> dana\`, \`pph/ppn -> pajak\`, \`kep-ua -> etik\`, \`turnitin/plagiasi -> plagiat\`, \`asris -> asisten\`, \`hpc -> gpu\`, \`scopus/sinta -> jurnal\`, \`telat -> terlambat\`), pembersihan tanda baca, filter stopword ringan, dan tokenisasi.
2. **Ekstraksi Fitur**: ${useTfidf ? 'TF-IDF Sublinear (scikit-learn `TfidfVectorizer`)' : 'Bag-of-Words Biner (vektor kosakata berbasis daftar token)'}.
3. **Model Deep Learning (Keras / TensorFlow)**: \`Dense(${config.hiddenUnits1}, ReLU) -> Dropout(${config.dropoutRate}) -> Dense(${config.hiddenUnits2}, ReLU) -> Dropout(${Math.max(0.1, Number((config.dropoutRate * 0.7).toFixed(2)))}) -> Dense(${dataset.intents.length}, Softmax)\`.
4. **Pemilihan Respons Kontekstual & Fallback**: respons dipilih berdasarkan skor irisan token pertanyaan pengguna terhadap setiap variasi jawaban (*contextual sub-topic scoring*), serta *confidence threshold* (\`${config.confidenceThreshold}\`) untuk mengalihkan pertanyaan di luar cakupan ke pesan panduan LPPM Universitas A.`),

    codeCell(`# 1. Instalasi library pendukung (opsional di Colab terbaru)
!pip install -q nltk scikit-learn matplotlib seaborn

import json
import pickle
import random
import re
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import nltk
import tensorflow as tf
from tensorflow.keras import Sequential
from tensorflow.keras.layers import Dense, Dropout, Input
from tensorflow.keras.optimizers import Adam
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import classification_report, confusion_matrix
${useTfidf ? 'from sklearn.feature_extraction.text import TfidfVectorizer\n' : ''}
nltk.download('punkt', quiet=True)
nltk.download('punkt_tab', quiet=True)

SEED = ${config.seed}
random.seed(SEED)
np.random.seed(SEED)
tf.random.set_seed(SEED)

print("TensorFlow version:", tf.__version__)`),

    codeCell(`%%writefile intents.json
${intentsJson}`),

    codeCell(`# 2. Memuat dataset intents.json & eksplorasi distribusi data
with open('intents.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

intents = data['intents']
tag_names = [item['tag'] for item in intents]
pattern_counts = [len(item['patterns']) for item in intents]

print(f"Total intent  : {len(intents)}")
print(f"Total pattern : {sum(pattern_counts)}")

plt.figure(figsize=(10, 5))
sns.barplot(x=pattern_counts, y=tag_names, color='#0369A1')
plt.title('Distribusi Jumlah Pattern per Intent — Agen Penelitian Kampus')
plt.xlabel('Jumlah Pattern')
plt.ylabel('Intent Tag')
plt.tight_layout()
plt.show()`),

    mdCell(`## 3. Preprocessing NLP & Ekstraksi Fitur

Tahap ini menyeragamkan istilah dan singkatan umum pada layanan **Penelitian Kampus** seperti \`riset\`, \`rab\`, \`spj\`, \`deadline\`, \`submit\`, \`sinta\`, dan \`scopus\`, lalu membuang stopword ringan agar vektor fitur fokus pada kata kunci maksud pertanyaan.`),

    codeCell(`STOPWORDS = {
    'yang', 'yg', 'dan', 'di', 'ke', 'dari', 'itu', 'ini', 'saya', 'aku',
    'gue', 'gw', 'ya', 'yah', 'dong', 'sih', 'kah', 'nya', 'min', 'kak',
    'aja', 'saja', 'the', 'is', 'a', 'an', 'to', 'of', 'in', 'on', 'with'
}

TOKEN_SYNONYMS = {
    'p': 'halo', 'ping': 'halo', 'hey': 'halo', 'hei': 'halo', 'hy': 'halo',
    'yo': 'halo', 'hai': 'halo', 'hi': 'halo', 'hello': 'halo',
    'makasih': 'terimakasih', 'trims': 'terimakasih', 'thx': 'terimakasih',
    'tks': 'terimakasih', 'thanks': 'terimakasih', 'thank': 'terimakasih',
    'gimana': 'bagaimana', 'gmn': 'bagaimana', 'bgmn': 'bagaimana',
    'bikin': 'buat', 'bikinin': 'buat', 'gak': 'tidak', 'ga': 'tidak',
    'nggak': 'tidak', 'engga': 'tidak', 'gk': 'tidak', 'kalo': 'kalau',
    'klo': 'kalau', 'pake': 'pakai', 'dpt': 'dapat', 'mhs': 'mahasiswa',
    'nanya': 'tanya', 'tny': 'tanya', 'bantuin': 'bantu',
    'riset': 'penelitian', 'research': 'penelitian', 'lpua': 'lppm',
    'spj': 'anggaran', 'rab': 'anggaran', 'budget': 'anggaran',
    'biaya': 'dana', 'pendanaan': 'dana', 'uang': 'dana', 'pagu': 'dana',
    'pph': 'pajak', 'ppn': 'pajak', 'materai': 'meterai',
    'deadline': 'tenggat', 'due': 'tenggat', 'timeline': 'linimasa',
    'submit': 'unggah', 'upload': 'unggah', 'scopus': 'jurnal',
    'sinta': 'jurnal', 'wos': 'jurnal', 'doaj': 'jurnal',
    'publish': 'publikasi', 'paper': 'artikel', 'bonus': 'insentif',
    'paten': 'hki', 'hakcipta': 'hki', 'ipr': 'hki',
    'kepua': 'etik', 'kep': 'etik',
    'turnitin': 'plagiat', 'plagiarisme': 'plagiat', 'plagiasi': 'plagiat',
    'similarity': 'plagiat', 'kemiripan': 'plagiat',
    'angket': 'kuesioner', 'survei': 'kuesioner', 'survey': 'kuesioner',
    'asris': 'asisten', 'hpc': 'gpu', 'telat': 'terlambat',
    'blacklist': 'sanksi', 'helpdesk': 'bantuan', 'error': 'kendala',
}

def normalize_token(token: str) -> str:
    if token in TOKEN_SYNONYMS:
        return TOKEN_SYNONYMS[token]
    if len(token) > 5 and token.endswith(('nya', 'ing')):
        token = token[:-3]
    return TOKEN_SYNONYMS.get(token, token)

def preprocess_text(text: str) -> list[str]:
    text = text.lower()
    text = re.sub(r'informed\\s+consent', 'consent', text)
    text = re.sub(r'ethical\\s+clearance', 'etik', text)
    text = re.sub(r'kep[\\s-]+ua', 'kepua', text)
    text = re.sub(r'force\\s+majeure', 'perpanjangan', text)
    text = re.sub(r'passing\\s+grade', 'bobot', text)
    text = re.sub(r'hak\\s+cipta', 'hakcipta', text)
    text = re.sub(r'universitas\\s+a\\b', 'universitasa', text)
    text = re.sub(r'terima\\s+kasih', 'terimakasih', text)
    text = re.sub(r'thank\\s+you', 'terimakasih', text)
    text = re.sub(r'tanya\\s+jawab', 'tanya', text)
    text = re.sub(r'[^a-z0-9\\s]', ' ', text)
    tokens = nltk.word_tokenize(text)
    is_single_greeting = len(tokens) == 1 and tokens[0] == 'p'
    cleaned = [normalize_token(t) for t in tokens if (len(t) >= 2 or is_single_greeting) and t not in STOPWORDS]
    return cleaned if cleaned else [normalize_token(t) for t in tokens if len(t) >= 2 or is_single_greeting]

corpus = []
labels = []
responses_map = {}

for intent in intents:
    tag = intent['tag']
    responses_map[tag] = intent['responses']
    for pattern in intent['patterns']:
        corpus.append(pattern)
        labels.append(tag)

label_encoder = LabelEncoder()
y_encoded = label_encoder.fit_transform(labels)
num_classes = len(label_encoder.classes_)
y_onehot = tf.keras.utils.to_categorical(y_encoded, num_classes=num_classes)

# Split stratified 80% data latih / 20% data validasi
X_train_raw, X_val_raw, y_train, y_val, y_train_idx, y_val_idx = train_test_split(
    corpus, y_onehot, y_encoded, test_size=0.2, random_state=SEED, stratify=y_encoded
)

${
  useTfidf
    ? `vectorizer = TfidfVectorizer(tokenizer=preprocess_text, token_pattern=None, sublinear_tf=True)
X_train = vectorizer.fit_transform(X_train_raw).toarray().astype('float32')
X_val = vectorizer.transform(X_val_raw).toarray().astype('float32')
words = list(vectorizer.get_feature_names_out())`
    : `words_set = set()
for text in X_train_raw:
    words_set.update(preprocess_text(text))
words = sorted(words_set)
word_to_idx = {w: i for i, w in enumerate(words)}

def to_bow(text: str) -> np.ndarray:
    vec = np.zeros(len(words), dtype='float32')
    for tok in preprocess_text(text):
        if tok in word_to_idx:
            vec[word_to_idx[tok]] = 1.0
    return vec

X_train = np.array([to_bow(t) for t in X_train_raw], dtype='float32')
X_val = np.array([to_bow(t) for t in X_val_raw], dtype='float32')`
}

print(f"Ukuran kosakata (fitur) : {len(words)}")
print(f"Jumlah kelas (intent)   : {num_classes}")
print(f"Data latih / validasi   : {len(X_train)} / {len(X_val)}")`),

    mdCell(`## 4. Membangun & Melatih Model Deep Learning

Model menggunakan **Multi-Layer Perceptron (MLP)** dengan aktivasi **ReLU**, lapisan **Dropout** untuk mengurangi *overfitting*, dan lapisan keluaran **Softmax** untuk menghasilkan probabilitas setiap intent layanan penelitian kampus.`),

    codeCell(`model = Sequential([
    Input(shape=(X_train.shape[1],)),
    Dense(${config.hiddenUnits1}, activation='relu'),
    Dropout(${config.dropoutRate}),
    Dense(${config.hiddenUnits2}, activation='relu'),
    Dropout(${Math.max(0.1, Number((config.dropoutRate * 0.7).toFixed(2)))}),
    Dense(num_classes, activation='softmax')
])

model.compile(
    optimizer=Adam(learning_rate=${config.learningRate}),
    loss='categorical_crossentropy',
    metrics=['accuracy']
)

model.summary()

history = model.fit(
    X_train, y_train,
    validation_data=(X_val, y_val),
    epochs=${config.epochs},
    batch_size=16,
    verbose=0
)

print(f"Akurasi latih akhir    : {history.history['accuracy'][-1]*100:.2f}%")
print(f"Akurasi validasi akhir : {history.history['val_accuracy'][-1]*100:.2f}%")
print(f"Loss validasi akhir    : {history.history['val_loss'][-1]:.4f}")`),

    codeCell(`# 5. Visualisasi kurva Akurasi & Loss
fig, axes = plt.subplots(1, 2, figsize=(12, 4.5))

axes[0].plot(history.history['accuracy'], label='Train Accuracy', color='#0369A1', linewidth=2)
axes[0].plot(history.history['val_accuracy'], label='Val Accuracy', color='#047857', linewidth=2, linestyle='--')
axes[0].set_title('Kurva Akurasi Model')
axes[0].set_xlabel('Epoch')
axes[0].set_ylabel('Accuracy')
axes[0].legend()
axes[0].grid(alpha=0.25)

axes[1].plot(history.history['loss'], label='Train Loss', color='#0369A1', linewidth=2)
axes[1].plot(history.history['val_loss'], label='Val Loss', color='#B45309', linewidth=2, linestyle='--')
axes[1].set_title('Kurva Loss (Cross-Entropy)')
axes[1].set_xlabel('Epoch')
axes[1].set_ylabel('Loss')
axes[1].legend()
axes[1].grid(alpha=0.25)

plt.tight_layout()
plt.show()`),

    codeCell(`# 6. Evaluasi model: Classification Report & Confusion Matrix
y_pred_probs = model.predict(X_val, verbose=0)
y_pred_idx = np.argmax(y_pred_probs, axis=1)

present_labels = sorted(set(y_val_idx) | set(y_pred_idx))
target_names = [label_encoder.classes_[i] for i in present_labels]

print(classification_report(y_val_idx, y_pred_idx, labels=present_labels, target_names=target_names, zero_division=0))

cm = confusion_matrix(y_val_idx, y_pred_idx, labels=present_labels)
plt.figure(figsize=(10, 8))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', xticklabels=target_names, yticklabels=target_names)
plt.title('Confusion Matrix — Agen NLP Penelitian (Agentic Campus)')
plt.xlabel('Prediksi')
plt.ylabel('Aktual')
plt.xticks(rotation=45, ha='right')
plt.tight_layout()
plt.show()`),

    codeCell(`# 7. Simpan model & artefak NLP untuk dipakai kembali
model.save('agentic_campus_penelitian_model.keras')
with open('agentic_campus_penelitian_artifacts.pkl', 'wb') as f:
    pickle.dump({
        'words': words,
        'classes': list(label_encoder.classes_),
        'responses_map': responses_map,
        'feature_mode': '${config.featureMode}',
        ${useTfidf ? "'vectorizer': vectorizer," : "'word_to_idx': word_to_idx,"}
    }, f)

print("Artefak berhasil disimpan: agentic_campus_penelitian_model.keras & agentic_campus_penelitian_artifacts.pkl")`),

    mdCell(`## 8. Uji Coba Agen NLP Penelitian

Fungsi \`predict_intent()\` menampilkan **intent teratas**, **nilai keyakinan (confidence)**, serta **3 kandidat probabilitas tertinggi**. Jika tidak ada kata yang dikenali atau probabilitas berada di bawah \`${config.confidenceThreshold}\`, agen mengembalikan respons *fallback*.`),

    codeCell(`CONFIDENCE_THRESHOLD = ${config.confidenceThreshold}
RESPONSE_IGNORE = {
    'apa', 'siapa', 'kamu', 'cara', 'bagaimana', 'berapa', 'kapan', 'dimana',
    'bisa', 'boleh', 'untuk', 'pada', 'dengan', 'atau', 'tidak', 'penelitian',
    'universitasa', 'lppm', 'kampus', 'resmi', 'aturan', 'info'
}
FALLBACK_RESPONSE = (
    "Hmm, saya belum sepenuhnya menangkap maksud pertanyaanmu untuk layanan LPPM Universitas A. "
    "Coba tanyakan topik spesifik seperti skema penelitian, syarat pengusul, alur proposal 7 tahap, "
    "pagu dana, aturan persentase RAB, pencairan 70/30 & pajak SPJ, kalender seleksi, KEP-UA, "
    "Turnitin, fasilitas GPU, Asisten Peneliti, insentif jurnal Scopus/Sinta, HKI, monev, atau sanksi telat."
)

def pick_contextual_response(tag: str, query_tokens: list[str]) -> str:
    candidates = responses_map[tag]
    if len(candidates) <= 1 or tag in ('sapaan', 'terima_kasih_pamit'):
        return random.choice(candidates)
    focus = {t for t in query_tokens if len(t) >= 3 and t not in RESPONSE_IGNORE}
    if not focus:
        return candidates[0]
    best_idx, best_score = 0, -1.0
    for idx, resp in enumerate(candidates):
        resp_tokens = set(preprocess_text(resp))
        lower_resp = resp.lower()
        score = sum(2.0 if tok in resp_tokens else (1.0 if tok in lower_resp else 0.0) for tok in focus)
        if idx == 0:
            score += 0.25
        if score > best_score:
            best_score, best_idx = score, idx
    return candidates[best_idx] if best_score > 0.25 else candidates[0]

def predict_intent(user_text: str, top_k: int = 3):
    tokens = preprocess_text(user_text)
    vocab_set = set(words)
    matched = [t for t in tokens if t in vocab_set]
    if not matched:
        return 'fallback', 0.0, [], FALLBACK_RESPONSE

    ${
      useTfidf
        ? 'vec = vectorizer.transform([user_text]).toarray().astype("float32")'
        : 'vec = np.array([to_bow(user_text)], dtype="float32")'
    }
    probs = model.predict(vec, verbose=0)[0]
    ranked_idx = np.argsort(probs)[::-1][:top_k]
    top_preds = [(label_encoder.classes_[i], float(probs[i])) for i in ranked_idx]

    best_tag, best_conf = top_preds[0]
    if best_conf < CONFIDENCE_THRESHOLD:
        return 'fallback', best_conf, top_preds, FALLBACK_RESPONSE

    reply = pick_contextual_response(best_tag, tokens)
    return best_tag, best_conf, top_preds, reply

# Contoh pengujian otomatis layanan Penelitian LPPM Universitas A
sample_queries = [
    "halo agen riset universitas a",
    "apa saja skema penelitian yang dibuka?",
    "bagaimana aturan persentase rab dan barang yang dilarang?",
    "pencairan dana 70/30 materai dan pajak spj bagaimana?",
    "berapa batas turnitin dan prosedur kep-ua?",
    "berapa insentif publikasi jurnal scopus q1?",
    "apa sanksi keterlambatan laporan akhir?",
    "xyzqqq 12345"
]

for q in sample_queries:
    tag, conf, top_preds, reply = predict_intent(q)
    print(f"User : {q}")
    print(f"Bot  : {reply}")
    print(f"Meta : intent={tag} | confidence={conf*100:.1f}% | top3={[(t, f'{p*100:.1f}%') for t, p in top_preds]}")
    print("-" * 70)`),

    codeCell(`# 9. Mode chat interaktif di Google Colab (ketik 'keluar' untuk berhenti)
def run_chat():
    print("Agen NLP Penelitian Agentic Campus aktif. Ketik 'keluar' untuk mengakhiri sesi.")
    while True:
        user_input = input("Anda: ").strip()
        if not user_input:
            continue
        if user_input.lower() in ('keluar', 'exit', 'quit'):
            print("Bot : Sampai jumpa, sukses selalu untuk penelitian Anda!")
            break
        tag, conf, _, reply = predict_intent(user_input)
        print(f"Bot : {reply}")
        print(f"      [intent: {tag} | confidence: {conf*100:.1f}%]")

# Hapus tanda komentar di bawah untuk memulai chat interaktif:
# run_chat()`),
  ];

  return {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      colab: {
        name: 'agentic_campus_penelitian_dl.ipynb',
        provenance: [],
        toc_visible: true,
      },
      kernelspec: {
        name: 'python3',
        display_name: 'Python 3',
      },
      language_info: {
        name: 'python',
        version: '3.10',
      },
    },
    cells,
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
