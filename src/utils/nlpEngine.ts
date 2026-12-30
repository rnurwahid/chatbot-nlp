import type {
  EpochMetric,
  IntentProbability,
  IntentsDataset,
  ModelConfig,
  PredictionResult,
  TrainedMlpModel,
} from '../types/nlp';

export const DEFAULT_MODEL_CONFIG: ModelConfig = {
  featureMode: 'bow',
  hiddenUnits1: 64,
  hiddenUnits2: 32,
  epochs: 140,
  learningRate: 0.01,
  dropoutRate: 0.3,
  confidenceThreshold: 0.32,
  seed: 7,
};

// Lightweight stopword list tailored for short Indonesian + English Penelitian Agentic Campus queries.
// Preserves intent-bearing words such as "apa", "siapa", "kamu", "cara", "berapa", "tidak", "belum", "tanpa".
const LIGHT_STOPWORDS = new Set([
  'yang',
  'yg',
  'dan',
  'di',
  'ke',
  'dari',
  'itu',
  'ini',
  'saya',
  'aku',
  'gue',
  'gw',
  'ya',
  'yah',
  'dong',
  'sih',
  'kah',
  'nya',
  'min',
  'kak',
  'aja',
  'saja',
  'the',
  'is',
  'a',
  'an',
  'to',
  'of',
  'in',
  'on',
  'with',
]);

const TOKEN_SYNONYMS: Record<string, string> = {
  // Greetings & closing
  p: 'halo',
  ping: 'halo',
  hey: 'halo',
  hei: 'halo',
  hy: 'halo',
  yo: 'halo',
  hai: 'halo',
  hi: 'halo',
  hello: 'halo',
  makasih: 'terimakasih',
  trims: 'terimakasih',
  thx: 'terimakasih',
  tks: 'terimakasih',
  thanks: 'terimakasih',
  thank: 'terimakasih',
  // Casual Indonesian phrasing
  gimana: 'bagaimana',
  gmn: 'bagaimana',
  bgmn: 'bagaimana',
  bikin: 'buat',
  bikinin: 'buat',
  gak: 'tidak',
  ga: 'tidak',
  nggak: 'tidak',
  engga: 'tidak',
  gk: 'tidak',
  kalo: 'kalau',
  klo: 'kalau',
  pake: 'pakai',
  dpt: 'dapat',
  mhs: 'mahasiswa',
  nanya: 'tanya',
  tny: 'tanya',
  bantuin: 'bantu',
  // Research domain synonyms (Universitas A — LPPM)
  riset: 'penelitian',
  research: 'penelitian',
  lpua: 'lppm',
  spj: 'anggaran',
  rab: 'anggaran',
  budget: 'anggaran',
  biaya: 'dana',
  pendanaan: 'dana',
  uang: 'dana',
  pagu: 'dana',
  pph: 'pajak',
  ppn: 'pajak',
  materai: 'meterai',
  deadline: 'tenggat',
  due: 'tenggat',
  timeline: 'linimasa',
  submit: 'unggah',
  upload: 'unggah',
  scopus: 'jurnal',
  sinta: 'jurnal',
  wos: 'jurnal',
  doaj: 'jurnal',
  publish: 'publikasi',
  paper: 'artikel',
  bonus: 'insentif',
  paten: 'hki',
  hakcipta: 'hki',
  ipr: 'hki',
  kepua: 'etik',
  kep: 'etik',
  turnitin: 'plagiat',
  plagiarisme: 'plagiat',
  plagiasi: 'plagiat',
  similarity: 'plagiat',
  kemiripan: 'plagiat',
  angket: 'kuesioner',
  survei: 'kuesioner',
  survey: 'kuesioner',
  asris: 'asisten',
  hpc: 'gpu',
  telat: 'terlambat',
  blacklist: 'sanksi',
  helpdesk: 'bantuan',
  error: 'kendala',
};

const RESPONSE_SCORE_IGNORE = new Set([
  'apa',
  'siapa',
  'kamu',
  'cara',
  'bagaimana',
  'berapa',
  'kapan',
  'dimana',
  'kenapa',
  'apakah',
  'bisa',
  'boleh',
  'untuk',
  'pada',
  'dengan',
  'atau',
  'tidak',
  'belum',
  'penelitian',
  'universitasa',
  'lppm',
  'kampus',
  'resmi',
  'aturan',
  'info',
]);

const CONVERSATIONAL_TAGS = new Set(['sapaan', 'terima_kasih_pamit', 'fallback']);

const TAG_LABELS: Record<string, string> = {
  profil_lppm_universitas_a: 'Profil LPPM Universitas A',
  skema_penelitian: 'Skema Hibah Penelitian',
  syarat_pengusul: 'Syarat Pengusul & Tim',
  alur_pengajuan_proposal: 'Alur Pengajuan Proposal',
  format_dokumen_proposal: 'Format & Template Dokumen',
  besaran_dana_hibah: 'Pagu & Sumber Dana Hibah',
  aturan_rab_komponen: 'Aturan Persentase RAB',
  pencairan_dan_spj: 'Pencairan 70/30, Pajak & SPJ',
  jadwal_kalender_seleksi: 'Kalender Seleksi 2025/2026',
  kriteria_penilaian_reviewer: 'Rubrik Penilaian Reviewer',
  kontrak_dan_revisi: 'Revisi & Kontrak Hibah',
  perbandingan_dan_tips_lolos: 'Tips Lolos & Kesalahan Fatal',
  etika_dan_clearance: 'Komisi Etik (KEP-UA)',
  plagiasi_turnitin: 'Batas Cek Turnitin',
  metodologi_dan_dataset: 'Metodologi & Dataset',
  fasilitas_lab_komputasi: 'Fasilitas Lab & GPU',
  asisten_peneliti_mahasiswa: 'Asisten Peneliti (Asris)',
  luaran_publikasi_jurnal: 'Publikasi & Insentif Jurnal',
  hki_dan_paten: 'HKI, Paten & Royalti',
  laporan_logbook_monev: 'Logbook, Monev & Laporan',
  sanksi_keterlambatan_perpanjangan: 'Perpanjangan & Sanksi',
  kontak_helpdesk_lppm: 'Kontak & Helpdesk LPPM',
};

function normalizeToken(token: string): string {
  let t = token;
  if (TOKEN_SYNONYMS[t]) return TOKEN_SYNONYMS[t];
  if (t.length > 5 && t.endsWith('nya')) {
    t = t.slice(0, -3);
  }
  if (t.length > 5 && t.endsWith('ing')) {
    t = t.slice(0, -3);
  }
  return TOKEN_SYNONYMS[t] ?? t;
}

export function tokenizeText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/informed\s+consent/g, 'consent')
    .replace(/ethical\s+clearance/g, 'etik')
    .replace(/kep[\s-]+ua/g, 'kepua')
    .replace(/force\s+majeure/g, 'perpanjangan')
    .replace(/passing\s+grade/g, 'bobot')
    .replace(/hak\s+cipta/g, 'hakcipta')
    .replace(/universitas\s+a\b/g, 'universitasa')
    .replace(/terima\s+kasih/g, 'terimakasih')
    .replace(/thank\s+you/g, 'terimakasih')
    .replace(/tanya\s+jawab/g, 'tanya')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const rawTokens = cleaned.split(' ');
  const isSingleGreeting = rawTokens.length === 1 && rawTokens[0] === 'p';
  const filtered = rawTokens
    .filter((tok) => (tok.length >= 2 || isSingleGreeting) && !LIGHT_STOPWORDS.has(tok))
    .map(normalizeToken);

  // Fallback to unfiltered tokens if all words were stopwords (e.g., short greetings)
  if (filtered.length === 0) {
    return rawTokens.filter((tok) => tok.length >= 2 || isSingleGreeting).map(normalizeToken);
  }
  return filtered;
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function softmax(logits: Float64Array): Float64Array {
  let maxVal = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    if (logits[i] > maxVal) maxVal = logits[i];
  }
  const exps = new Float64Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i] - maxVal);
    exps[i] = e;
    sum += e;
  }
  const inv = sum > 0 ? 1 / sum : 1 / logits.length;
  for (let i = 0; i < logits.length; i++) {
    exps[i] *= inv;
  }
  return exps;
}

export function vectorizeTokens(
  tokens: string[],
  vocabulary: string[],
  vocabIndex: Map<string, number>,
  mode: 'bow' | 'tfidf',
  idf: number[]
): Float64Array {
  const vec = new Float64Array(vocabulary.length);
  if (tokens.length === 0) return vec;

  if (mode === 'bow') {
    for (const tok of tokens) {
      const idx = vocabIndex.get(tok);
      if (idx !== undefined) {
        vec[idx] = 1;
      }
    }
    return vec;
  }

  // Sublinear TF-IDF with L2 normalization
  const counts = new Map<number, number>();
  for (const tok of tokens) {
    const idx = vocabIndex.get(tok);
    if (idx !== undefined) {
      counts.set(idx, (counts.get(idx) ?? 0) + 1);
    }
  }
  let normSq = 0;
  counts.forEach((count, idx) => {
    const tf = 1 + Math.log(count);
    const val = tf * idf[idx];
    vec[idx] = val;
    normSq += val * val;
  });
  if (normSq > 0) {
    const invNorm = 1 / Math.sqrt(normSq);
    for (let i = 0; i < vec.length; i++) {
      vec[i] *= invNorm;
    }
  }
  return vec;
}

function forwardPass(
  x: Float64Array,
  model: Pick<TrainedMlpModel, 'w1' | 'b1' | 'w2' | 'b2' | 'w3' | 'b3'>,
  inSize: number,
  h1Size: number,
  h2Size: number,
  outSize: number
): { a1: Float64Array; a2: Float64Array; probs: Float64Array } {
  const a1 = new Float64Array(h1Size);
  for (let j = 0; j < h1Size; j++) {
    let sum = model.b1[j];
    const row = j * inSize;
    for (let i = 0; i < inSize; i++) {
      const xv = x[i];
      if (xv !== 0) sum += model.w1[row + i] * xv;
    }
    a1[j] = sum > 0 ? sum : 0;
  }

  const a2 = new Float64Array(h2Size);
  for (let j = 0; j < h2Size; j++) {
    let sum = model.b2[j];
    const row = j * h1Size;
    for (let i = 0; i < h1Size; i++) {
      const av = a1[i];
      if (av !== 0) sum += model.w2[row + i] * av;
    }
    a2[j] = sum > 0 ? sum : 0;
  }

  const logits = new Float64Array(outSize);
  for (let j = 0; j < outSize; j++) {
    let sum = model.b3[j];
    const row = j * h2Size;
    for (let i = 0; i < h2Size; i++) {
      const av = a2[i];
      if (av !== 0) sum += model.w3[row + i] * av;
    }
    logits[j] = sum;
  }

  return { a1, a2, probs: softmax(logits) };
}

interface Sample {
  tokens: string[];
  classIdx: number;
}

export function trainMlpModel(
  dataset: IntentsDataset,
  config: ModelConfig = DEFAULT_MODEL_CONFIG
): TrainedMlpModel {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rng = createRng(config.seed);

  const classes: string[] = [];
  const responsesByTag: Record<string, string[]> = {};
  const trainSamples: Sample[] = [];
  const valSamples: Sample[] = [];

  for (const intent of dataset.intents) {
    const classIdx = classes.length;
    classes.push(intent.tag);
    responsesByTag[intent.tag] = [...intent.responses];

    const tokenized = intent.patterns
      .map((p) => tokenizeText(p))
      .filter((t) => t.length > 0);

    // Deterministic shuffle per class before stratified 80/20 split
    for (let i = tokenized.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [tokenized[i], tokenized[j]] = [tokenized[j], tokenized[i]];
    }

    const valCountForClass = tokenized.length >= 4 ? Math.max(1, Math.round(tokenized.length * 0.2)) : 0;
    for (let i = 0; i < tokenized.length; i++) {
      const sample: Sample = { tokens: tokenized[i], classIdx };
      if (i < valCountForClass) {
        valSamples.push(sample);
      } else {
        trainSamples.push(sample);
      }
    }
  }

  // Vocabulary built strictly from training samples to prevent validation leakage
  const vocabSet = new Set<string>();
  const docFreq = new Map<string, number>();
  for (const sample of trainSamples) {
    const uniqueInDoc = new Set(sample.tokens);
    uniqueInDoc.forEach((tok) => {
      vocabSet.add(tok);
      docFreq.set(tok, (docFreq.get(tok) ?? 0) + 1);
    });
  }

  const vocabulary = Array.from(vocabSet).sort();
  const vocabIndex = new Map<string, number>();
  vocabulary.forEach((word, idx) => vocabIndex.set(word, idx));

  const nDocs = trainSamples.length;
  const idf = vocabulary.map((word) => {
    const df = docFreq.get(word) ?? 0;
    return Math.log((nDocs + 1) / (df + 1)) + 1;
  });

  const trainX = trainSamples.map((s) =>
    vectorizeTokens(s.tokens, vocabulary, vocabIndex, config.featureMode, idf)
  );
  const valX = valSamples.map((s) =>
    vectorizeTokens(s.tokens, vocabulary, vocabIndex, config.featureMode, idf)
  );

  // Precompute sparse non-zero feature lists for fast forward/backward on BoW/TF-IDF vectors
  const toSparse = (vec: Float64Array) => {
    const indices: number[] = [];
    const values: number[] = [];
    for (let i = 0; i < vec.length; i++) {
      if (vec[i] !== 0) {
        indices.push(i);
        values.push(vec[i]);
      }
    }
    return { indices, values };
  };
  const trainSparse = trainX.map(toSparse);
  const valSparse = valX.map(toSparse);

  const inSize = vocabulary.length;
  const h1 = Math.max(8, Math.min(128, Math.round(config.hiddenUnits1)));
  const h2 = Math.max(8, Math.min(64, Math.round(config.hiddenUnits2)));
  const outSize = classes.length;

  // He initialization for ReLU layers, Xavier for Softmax layer
  const w1 = new Float64Array(h1 * inSize);
  const b1 = new Float64Array(h1);
  const std1 = Math.sqrt(2 / Math.max(1, inSize));
  for (let i = 0; i < w1.length; i++) w1[i] = randNormal(rng) * std1;

  const w2 = new Float64Array(h2 * h1);
  const b2 = new Float64Array(h2);
  const std2 = Math.sqrt(2 / Math.max(1, h1));
  for (let i = 0; i < w2.length; i++) w2[i] = randNormal(rng) * std2;

  const w3 = new Float64Array(outSize * h2);
  const b3 = new Float64Array(outSize);
  const std3 = Math.sqrt(1 / Math.max(1, h2));
  for (let i = 0; i < w3.length; i++) w3[i] = randNormal(rng) * std3;

  // Adam optimizer buffers
  const createBuf = (len: number) => new Float64Array(len);
  const mW1 = createBuf(w1.length), vW1 = createBuf(w1.length);
  const mB1 = createBuf(b1.length), vB1 = createBuf(b1.length);
  const mW2 = createBuf(w2.length), vW2 = createBuf(w2.length);
  const mB2 = createBuf(b2.length), vB2 = createBuf(b2.length);
  const mW3 = createBuf(w3.length), vW3 = createBuf(w3.length);
  const mB3 = createBuf(b3.length), vB3 = createBuf(b3.length);

  const gW1 = createBuf(w1.length);
  const gB1 = createBuf(b1.length);
  const gW2 = createBuf(w2.length);
  const gB2 = createBuf(b2.length);
  const gW3 = createBuf(w3.length);
  const gB3 = createBuf(b3.length);

  const beta1 = 0.9;
  const beta2 = 0.999;
  const eps = 1e-8;
  const weightDecay = 4e-3;
  const lr = config.learningRate;
  const keepProb = Math.max(0.4, Math.min(1, 1 - config.dropoutRate));
  const invKeep = 1 / keepProb;

  const updateAdam = (
    params: Float64Array,
    grads: Float64Array,
    m: Float64Array,
    v: Float64Array,
    step: number,
    applyDecay: boolean
  ) => {
    const b1Pow = 1 - Math.pow(beta1, step);
    const b2Pow = 1 - Math.pow(beta2, step);
    for (let i = 0; i < params.length; i++) {
      const g = grads[i] + (applyDecay ? weightDecay * params[i] : 0);
      m[i] = beta1 * m[i] + (1 - beta1) * g;
      v[i] = beta2 * v[i] + (1 - beta2) * g * g;
      const mHat = m[i] / b1Pow;
      const vHat = v[i] / b2Pow;
      params[i] -= (lr * mHat) / (Math.sqrt(vHat) + eps);
    }
  };

  const evaluateSet = (sparseList: { indices: number[]; values: number[] }[], samples: Sample[]) => {
    if (samples.length === 0) return { loss: 0, acc: 0 };
    let totalLoss = 0;
    let correct = 0;
    const evA1 = new Float64Array(h1);
    const evA2 = new Float64Array(h2);
    const evLogits = new Float64Array(outSize);
    for (let s = 0; s < samples.length; s++) {
      const { indices, values } = sparseList[s];
      for (let j = 0; j < h1; j++) {
        let sum = b1[j];
        const row = j * inSize;
        for (let k = 0; k < indices.length; k++) {
          sum += w1[row + indices[k]] * values[k];
        }
        evA1[j] = sum > 0 ? sum : 0;
      }
      for (let j = 0; j < h2; j++) {
        let sum = b2[j];
        const row = j * h1;
        for (let i = 0; i < h1; i++) {
          const av = evA1[i];
          if (av !== 0) sum += w2[row + i] * av;
        }
        evA2[j] = sum > 0 ? sum : 0;
      }
      for (let j = 0; j < outSize; j++) {
        let sum = b3[j];
        const row = j * h2;
        for (let i = 0; i < h2; i++) {
          const av = evA2[i];
          if (av !== 0) sum += w3[row + i] * av;
        }
        evLogits[j] = sum;
      }
      const probs = softmax(evLogits);
      const y = samples[s].classIdx;
      totalLoss -= Math.log(Math.max(1e-12, probs[y]));
      let bestIdx = 0;
      for (let c = 1; c < outSize; c++) {
        if (probs[c] > probs[bestIdx]) bestIdx = c;
      }
      if (bestIdx === y) correct++;
    }
    return { loss: totalLoss / samples.length, acc: correct / samples.length };
  };

  const metrics: EpochMetric[] = [];
  const dA1 = new Float64Array(h1);
  const dA2 = new Float64Array(h2);
  const dLogits = new Float64Array(outSize);
  const mask1 = new Uint8Array(h1);
  const mask2 = new Uint8Array(h2);
  const a1 = new Float64Array(h1);
  const a2 = new Float64Array(h2);
  const logits = new Float64Array(outSize);

  const epochs = Math.max(10, Math.min(300, Math.round(config.epochs)));
  const invN = 1 / Math.max(1, trainSamples.length);

  for (let epoch = 1; epoch <= epochs; epoch++) {
    gW1.fill(0);
    gB1.fill(0);
    gW2.fill(0);
    gB2.fill(0);
    gW3.fill(0);
    gB3.fill(0);

    // Full-batch gradient accumulation (fast & stable for compact intent datasets)
    for (let s = 0; s < trainSamples.length; s++) {
      const { indices, values } = trainSparse[s];
      const y = trainSamples[s].classIdx;

      for (let j = 0; j < h1; j++) {
        let sum = b1[j];
        const row = j * inSize;
        for (let k = 0; k < indices.length; k++) {
          sum += w1[row + indices[k]] * values[k];
        }
        if (sum > 0 && rng() < keepProb) {
          a1[j] = sum * invKeep;
          mask1[j] = 1;
        } else {
          a1[j] = 0;
          mask1[j] = 0;
        }
      }

      for (let j = 0; j < h2; j++) {
        let sum = b2[j];
        const row = j * h1;
        for (let i = 0; i < h1; i++) {
          const av = a1[i];
          if (av !== 0) sum += w2[row + i] * av;
        }
        if (sum > 0 && rng() < keepProb) {
          a2[j] = sum * invKeep;
          mask2[j] = 1;
        } else {
          a2[j] = 0;
          mask2[j] = 0;
        }
      }

      for (let j = 0; j < outSize; j++) {
        let sum = b3[j];
        const row = j * h2;
        for (let i = 0; i < h2; i++) {
          const av = a2[i];
          if (av !== 0) sum += w3[row + i] * av;
        }
        logits[j] = sum;
      }

      const probs = softmax(logits);
      for (let j = 0; j < outSize; j++) {
        dLogits[j] = (probs[j] - (j === y ? 1 : 0)) * invN;
        gB3[j] += dLogits[j];
      }

      dA2.fill(0);
      for (let j = 0; j < outSize; j++) {
        const dl = dLogits[j];
        const row = j * h2;
        for (let i = 0; i < h2; i++) {
          const av = a2[i];
          if (av !== 0) gW3[row + i] += dl * av;
          dA2[i] += w3[row + i] * dl;
        }
      }

      dA1.fill(0);
      for (let j = 0; j < h2; j++) {
        if (mask2[j] === 0) continue;
        const dz = dA2[j] * invKeep;
        gB2[j] += dz;
        const row = j * h1;
        for (let i = 0; i < h1; i++) {
          const av = a1[i];
          if (av !== 0) gW2[row + i] += dz * av;
          dA1[i] += w2[row + i] * dz;
        }
      }

      for (let j = 0; j < h1; j++) {
        if (mask1[j] === 0) continue;
        const dz = dA1[j] * invKeep;
        gB1[j] += dz;
        const row = j * inSize;
        for (let k = 0; k < indices.length; k++) {
          gW1[row + indices[k]] += dz * values[k];
        }
      }
    }

    updateAdam(w1, gW1, mW1, vW1, epoch, true);
    updateAdam(b1, gB1, mB1, vB1, epoch, false);
    updateAdam(w2, gW2, mW2, vW2, epoch, true);
    updateAdam(b2, gB2, mB2, vB2, epoch, false);
    updateAdam(w3, gW3, mW3, vW3, epoch, true);
    updateAdam(b3, gB3, mB3, vB3, epoch, false);

    // Record every epoch for smooth curves (capped cleanly by epoch <= 300)
    const trainEval = evaluateSet(trainSparse, trainSamples);
    const valEval = valSamples.length > 0 ? evaluateSet(valSparse, valSamples) : trainEval;
    metrics.push({
      epoch,
      trainLoss: Number(trainEval.loss.toFixed(4)),
      trainAcc: Number(trainEval.acc.toFixed(4)),
      valLoss: Number(valEval.loss.toFixed(4)),
      valAcc: Number(valEval.acc.toFixed(4)),
    });
  }

  const finalMetric = metrics[metrics.length - 1];
  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const totalParams = w1.length + b1.length + w2.length + b2.length + w3.length + b3.length;

  return {
    config: { ...config, hiddenUnits1: h1, hiddenUnits2: h2, epochs },
    vocabulary,
    idf,
    classes,
    w1,
    b1,
    w2,
    b2,
    w3,
    b3,
    metrics,
    summary: {
      vocabSize: inSize,
      classCount: outSize,
      patternCount: trainSamples.length + valSamples.length,
      trainCount: trainSamples.length,
      valCount: valSamples.length,
      totalParams,
      finalTrainAcc: finalMetric.trainAcc,
      finalValAcc: finalMetric.valAcc,
      finalTrainLoss: finalMetric.trainLoss,
      finalValLoss: finalMetric.valLoss,
      durationMs: Math.round(end - start),
    },
    responsesByTag,
  };
}

function pickContextualResponse(
  tag: string,
  responses: string[],
  queryTokens: string[],
  responseSeed?: number
): string {
  if (responses.length <= 1) return responses[0] ?? '';

  if (CONVERSATIONAL_TAGS.has(tag)) {
    const idx =
      responseSeed !== undefined
        ? Math.abs(responseSeed) % responses.length
        : Math.floor(Math.random() * responses.length);
    return responses[idx];
  }

  const focusTokens = Array.from(
    new Set(queryTokens.filter((t) => t.length >= 3 && !RESPONSE_SCORE_IGNORE.has(t)))
  );
  if (focusTokens.length === 0) {
    return responses[0];
  }

  let bestIdx = 0;
  let bestScore = -1;
  responses.forEach((resp, idx) => {
    const respTokenSet = new Set(tokenizeText(resp));
    const lowerResp = resp.toLowerCase();
    let score = 0;
    for (const tok of focusTokens) {
      if (respTokenSet.has(tok)) {
        score += 2;
      } else if (lowerResp.includes(tok)) {
        score += 1;
      }
    }
    // Slight preference for first comprehensive overview response on ties
    if (idx === 0) score += 0.25;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  return bestScore > 0.25 ? responses[bestIdx] : responses[0];
}

function resolveFollowUpOverride(
  queryTokens: string[],
  rawLower: string,
  previousTag: string | undefined,
  availableClasses: Set<string>
): string | null {
  if (!previousTag || CONVERSATIONAL_TAGS.has(previousTag) || !availableClasses.has(previousTag)) {
    return null;
  }

  const has = (...words: string[]) =>
    words.some((w) => queryTokens.includes(w) || rawLower.includes(w));

  if (has('syarat', 'kriteria', 'boleh')) {
    if (previousTag === 'skema_penelitian' || previousTag === 'besaran_dana_hibah') {
      return availableClasses.has('syarat_pengusul') ? 'syarat_pengusul' : null;
    }
  }
  if (has('dana', 'pagu', 'nominal')) {
    if (previousTag === 'skema_penelitian' || previousTag === 'syarat_pengusul') {
      return availableClasses.has('besaran_dana_hibah') ? 'besaran_dana_hibah' : null;
    }
  }
  if (has('format', 'template', 'font', 'margin', 'halaman')) {
    if (previousTag === 'alur_pengajuan_proposal' || previousTag === 'skema_penelitian') {
      return availableClasses.has('format_dokumen_proposal') ? 'format_dokumen_proposal' : null;
    }
  }
  if (has('pajak', 'meterai', 'cair', 'termin', 'kuitansi', 'nota')) {
    if (previousTag === 'aturan_rab_komponen' || previousTag === 'besaran_dana_hibah') {
      return availableClasses.has('pencairan_dan_spj') ? 'pencairan_dan_spj' : null;
    }
  }
  if (has('terlambat', 'sanksi', 'perpanjangan', 'addendum', 'mundur')) {
    if (previousTag === 'laporan_logbook_monev' || previousTag === 'kontrak_dan_revisi') {
      return availableClasses.has('sanksi_keterlambatan_perpanjangan')
        ? 'sanksi_keterlambatan_perpanjangan'
        : null;
    }
  }
  return null;
}

function extractConciseCrossRef(text: string): string {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b && !b.startsWith('|'));
  const picked: string[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (line.startsWith('|')) continue;
      picked.push(line);
      if (picked.length >= 3 || picked.join('\n').length >= 320) break;
    }
    if (picked.length >= 3 || picked.join('\n').length >= 320) break;
  }
  return picked.join('\n');
}

export function predictIntent(
  model: TrainedMlpModel,
  rawInput: string,
  responseSeed?: number,
  previousTag?: string
): PredictionResult {
  const tokens = tokenizeText(rawInput);
  const rawLower = rawInput.toLowerCase();
  const vocabIndex = new Map<string, number>();
  model.vocabulary.forEach((word, idx) => vocabIndex.set(word, idx));
  const availableClasses = new Set(model.classes);

  const matchedTokens = Array.from(new Set(tokens.filter((tok) => vocabIndex.has(tok))));
  const fallbackMessages = [
    'Hmm, saya belum sepenuhnya menangkap maksud pertanyaanmu untuk layanan **LPPM Universitas A**. Boleh pakai kata kunci yang lebih spesifik? Misalnya:\n• **Skema & Pengajuan**: *skema penelitian*, *syarat pengusul*, *alur proposal*, *format PDF*\n• **Pendanaan**: *pagu dana hibah*, *aturan persentase RAB*, *pencairan 70/30 & pajak SPJ*\n• **Pelaksanaan**: *jadwal seleksi*, *rubrik reviewer*, *KEP-UA*, *Turnitin*, *Lab GPU*, *Asisten Peneliti*\n• **Luaran & Aturan**: *insentif jurnal Scopus/Sinta*, *HKI/paten*, *monev & logbook*, *sanksi telat*, atau *kontak LPPM*.',
    'Maaf, pertanyaan itu belum tercakup jelas di basis pengetahuan **LPPM Universitas A**. Cek juga portal **`riset.universitas-a.ac.id`** atau coba tanyakan topik spesifik seperti *pagu dana skema terapan*, *barang yang dilarang di RAB*, *batas Turnitin*, atau *kontak helpdesk LPPM* ya!',
    'Saya belum cukup yakin untuk menjawab pertanyaan itu secara akurat. Silakan pilih topik spesifik riset **Universitas A**—misalnya **alur 7 tahap proposal**, **kalender Batch 1 & 2**, **etika KEP-UA**, **insentif publikasi**, atau **aturan perpanjangan kontrak**.',
  ];
  const fallbackMessage =
    responseSeed !== undefined
      ? fallbackMessages[Math.abs(responseSeed) % fallbackMessages.length]
      : fallbackMessages[0];

  const isShortFollowUp =
    tokens.length > 0 &&
    tokens.length <= 5 &&
    Boolean(previousTag && !CONVERSATIONAL_TAGS.has(previousTag) && availableClasses.has(previousTag));

  if (matchedTokens.length === 0) {
    if (isShortFollowUp && previousTag) {
      const followUpTarget = resolveFollowUpOverride(tokens, rawLower, previousTag, availableClasses);
      if (followUpTarget) {
        const resps = model.responsesByTag[followUpTarget] ?? [fallbackMessage];
        return {
          input: rawInput,
          tokens,
          matchedTokens: [],
          predictedTag: followUpTarget,
          confidence: model.config.confidenceThreshold,
          isFallback: false,
          topPredictions: [{ tag: followUpTarget, probability: model.config.confidenceThreshold }],
          response: pickContextualResponse(followUpTarget, resps, tokens, responseSeed),
        };
      }
    }
    return {
      input: rawInput,
      tokens,
      matchedTokens: [],
      predictedTag: 'fallback',
      confidence: 0,
      isFallback: true,
      topPredictions: model.classes.slice(0, 3).map((tag) => ({ tag, probability: 0 })),
      response: fallbackMessage,
    };
  }

  const GENERIC_ONLY_TOKENS = new Set([
    'apa', 'siapa', 'kapan', 'dimana', 'bagaimana', 'berapa', 'kenapa', 'apakah',
    'bisa', 'boleh', 'tidak', 'ada', 'mau', 'kalau', 'sama', 'dengan', 'untuk',
    'buat', 'pakai', 'cek', 'cara', 'hari', 'bulan', 'tahun', 'aja', 'saja', 'lagi',
    'indonesia',
  ]);
  const nonGenericMatched = matchedTokens.filter((tok) => !GENERIC_ONLY_TOKENS.has(tok));
  if (nonGenericMatched.length === 0 && !isShortFollowUp) {
    return {
      input: rawInput,
      tokens,
      matchedTokens,
      predictedTag: 'fallback',
      confidence: 0,
      isFallback: true,
      topPredictions: model.classes.slice(0, 3).map((tag) => ({ tag, probability: 0 })),
      response: fallbackMessage,
    };
  }

  const vec = vectorizeTokens(tokens, model.vocabulary, vocabIndex, model.config.featureMode, model.idf);
  const { probs } = forwardPass(
    vec,
    model,
    model.vocabulary.length,
    model.config.hiddenUnits1,
    model.config.hiddenUnits2,
    model.classes.length
  );

  const ranked: IntentProbability[] = model.classes
    .map((tag, idx) => ({ tag, probability: Number(probs[idx].toFixed(4)) }))
    .sort((a, b) => b.probability - a.probability);

  let top = ranked[0];
  let isFallback = top.probability < model.config.confidenceThreshold;
  let usedFollowUpContext = false;

  // Multi-turn follow-up resolution for short or ambiguous continuations
  const hasContinuationCue = /\b(kalau|kalo|lanjut|detail|contoh|tadi|itu|terus|lalu|gimana|bagaimana)\b/.test(
    rawLower
  );
  if (
    previousTag &&
    !CONVERSATIONAL_TAGS.has(previousTag) &&
    availableClasses.has(previousTag) &&
    tokens.length <= 5 &&
    (isFallback || top.probability < 0.55 || hasContinuationCue)
  ) {
    const overrideTag = resolveFollowUpOverride(tokens, rawLower, previousTag, availableClasses);
    if (overrideTag && overrideTag !== top.tag && top.probability < 0.72) {
      top = { tag: overrideTag, probability: Math.max(top.probability, model.config.confidenceThreshold) };
      isFallback = false;
      usedFollowUpContext = true;
    } else if (isFallback && hasContinuationCue) {
      top = { tag: previousTag, probability: Math.max(top.probability, model.config.confidenceThreshold) };
      isFallback = false;
      usedFollowUpContext = true;
    }
  }

  if (isFallback) {
    return {
      input: rawInput,
      tokens,
      matchedTokens,
      predictedTag: 'fallback',
      confidence: top.probability,
      isFallback: true,
      topPredictions: ranked.slice(0, 3),
      response: fallbackMessage,
    };
  }

  const responses = model.responsesByTag[top.tag] ?? [fallbackMessage];
  let reply = pickContextualResponse(top.tag, responses, tokens, responseSeed);

  if (usedFollowUpContext && previousTag) {
    const prevLabel = TAG_LABELS[previousTag] ?? previousTag;
    reply = `*Melanjutkan konteks **${prevLabel}***:\n\n${reply}`;
  }

  // Multi-topic blending: if user asks a compound query touching 2 strong distinct intents
  const second = ranked[1];
  if (
    !usedFollowUpContext &&
    tokens.length >= 6 &&
    !CONVERSATIONAL_TAGS.has(top.tag) &&
    second &&
    second.tag !== top.tag &&
    !CONVERSATIONAL_TAGS.has(second.tag) &&
    second.probability >= 0.18
  ) {
    const secondResps = model.responsesByTag[second.tag];
    if (secondResps && secondResps.length > 0) {
      const pickedSecond = pickContextualResponse(second.tag, secondResps, tokens, responseSeed);
      const snippet = extractConciseCrossRef(pickedSecond);
      if (snippet) {
        const secondLabel = TAG_LABELS[second.tag] ?? second.tag;
        reply = `${reply}\n\n---\n\n**Topik Terkait — ${secondLabel}:**\n${snippet}`;
      }
    }
  }

  return {
    input: rawInput,
    tokens,
    matchedTokens,
    predictedTag: top.tag,
    confidence: top.probability,
    isFallback: false,
    topPredictions: ranked.slice(0, 3),
    response: reply,
  };
}
