import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RESEARCH_INTENTS, validateIntentsJson, formatIntentsJson } from '../data/intents';
import { DEFAULT_MODEL_CONFIG, tokenizeText, trainMlpModel, predictIntent } from './nlpEngine';

test('tokenizeText normalizes academic research terms for Universitas A LPPM', () => {
  const tokens = tokenizeText('Bagaimana cara submit RAB dan SPJ riset jurnal Sinta?');
  assert.ok(tokens.includes('unggah'));
  assert.ok(tokens.includes('anggaran'));
  assert.ok(tokens.includes('penelitian'));
  assert.ok(tokens.includes('jurnal'));

  const uaTokens = tokenizeText('Prosedur izin KEP-UA, batas Turnitin, dan daftar Asris GPU');
  assert.ok(uaTokens.includes('etik'));
  assert.ok(uaTokens.includes('plagiat'));
  assert.ok(uaTokens.includes('asisten'));
  assert.ok(uaTokens.includes('gpu'));
});

test('validateIntentsJson accepts 24-intent Universitas A dataset and rejects malformed or duplicate tags', () => {
  const validJson = formatIntentsJson(DEFAULT_RESEARCH_INTENTS);
  const ok = validateIntentsJson(validJson);
  assert.equal(ok.valid, true);
  assert.equal(ok.dataset?.intents.length, 24);

  const badJson = validateIntentsJson('{broken json');
  assert.equal(badJson.valid, false);

  const dupJson = validateIntentsJson(
    JSON.stringify({
      intents: [
        { tag: 'a', patterns: ['hi'], responses: ['hello'] },
        { tag: 'a', patterns: ['hey'], responses: ['yo'] },
      ],
    })
  );
  assert.equal(dupJson.valid, false);
});

test('trainMlpModel reduces loss and reaches strong accuracy on 24 Universitas A intents (BoW & TF-IDF)', () => {
  const bowModel = trainMlpModel(DEFAULT_RESEARCH_INTENTS, {
    ...DEFAULT_MODEL_CONFIG,
    featureMode: 'bow',
  });

  assert.equal(bowModel.summary.classCount, 24);
  assert.equal(bowModel.metrics.length, DEFAULT_MODEL_CONFIG.epochs);
  assert.ok(
    bowModel.metrics[bowModel.metrics.length - 1].trainLoss < bowModel.metrics[0].trainLoss,
    'Training loss must decrease over epochs'
  );
  assert.ok(
    bowModel.summary.finalTrainAcc >= 0.9,
    `Expected BoW train acc >= 0.9, got ${bowModel.summary.finalTrainAcc}`
  );

  const tfidfModel = trainMlpModel(DEFAULT_RESEARCH_INTENTS, {
    ...DEFAULT_MODEL_CONFIG,
    featureMode: 'tfidf',
  });
  assert.ok(
    tfidfModel.summary.finalTrainAcc >= 0.9,
    `Expected TF-IDF train acc >= 0.9, got ${tfidfModel.summary.finalTrainAcc}`
  );
});

test('predictIntent classifies core Universitas A regulations accurately and includes concrete dummy rules', () => {
  const model = trainMlpModel(DEFAULT_RESEARCH_INTENTS, DEFAULT_MODEL_CONFIG);

  const cases: Array<{ query: string; expectedTag: string; mustContain: RegExp }> = [
    {
      query: 'apa saja skema penelitian di universitas a?',
      expectedTag: 'skema_penelitian',
      mustContain: /Rp 150 jt|PRU-UA/i,
    },
    {
      query: 'bagaimana alur lengkap pengajuan proposal sampai kontrak?',
      expectedTag: 'alur_pengajuan_proposal',
      mustContain: /riset\.universitas-a\.ac\.id|tahap/i,
    },
    {
      query: 'apa saja format font, margin, dan jumlah halaman proposal?',
      expectedTag: 'format_dokumen_proposal',
      mustContain: /margin|halaman|PDF/i,
    },
    {
      query: 'apa saja aturan persentase rab dan barang yang dilarang?',
      expectedTag: 'aturan_rab_komponen',
      mustContain: /%|dilarang|tidak boleh/i,
    },
    {
      query: 'bagaimana pencairan dana 70/30, materai, dan pajak spj?',
      expectedTag: 'pencairan_dan_spj',
      mustContain: /70%|PPN|PPh|materai/i,
    },
    {
      query: 'kapan jadwal kalender seleksi batch 1 dan batch 2?',
      expectedTag: 'jadwal_kalender_seleksi',
      mustContain: /Batch 1|Batch 2|2025/i,
    },
    {
      query: 'bagaimana kriteria bobot penilaian dan passing grade reviewer?',
      expectedTag: 'kriteria_penilaian_reviewer',
      mustContain: /70|bobot|rubrik|nilai/i,
    },
    {
      query: 'kapan riset wajib mengurus izin etik KEP-UA?',
      expectedTag: 'etika_dan_clearance',
      mustContain: /KEP-UA|informed consent/i,
    },
    {
      query: 'berapa batas maksimal turnitin di universitas a?',
      expectedTag: 'plagiasi_turnitin',
      mustContain: /20%|15%/i,
    },
    {
      query: 'fasilitas lab dan gpu a100 apa saja?',
      expectedTag: 'fasilitas_lab_komputasi',
      mustContain: /A100|GPU|100 jam/i,
    },
    {
      query: 'berapa insentif publikasi jurnal scopus q1 sampai sinta 3?',
      expectedTag: 'luaran_publikasi_jurnal',
      mustContain: /Rp 25\.000\.000|Q1/i,
    },
    {
      query: 'bagaimana biaya daftar hki paten dan pembagian royalti?',
      expectedTag: 'hki_dan_paten',
      mustContain: /50%|30%|20%|Sentra KI/i,
    },
    {
      query: 'apa sanksi keterlambatan laporan akhir dan cara perpanjangan?',
      expectedTag: 'sanksi_keterlambatan_perpanjangan',
      mustContain: /H-14|blacklist|pembekuan|100%/i,
    },
    {
      query: 'dimana alamat kantor dan kontak helpdesk lppm universitas a?',
      expectedTag: 'kontak_helpdesk_lppm',
      mustContain: /Gedung Rektorat|0812-3456-7890|lppm@universitas-a\.ac\.id/i,
    },
  ];

  for (const tc of cases) {
    const res = predictIntent(model, tc.query, 0);
    assert.equal(res.predictedTag, tc.expectedTag, `Query "${tc.query}" predicted "${res.predictedTag}" (top3: ${JSON.stringify(res.topPredictions)})`);
    assert.match(res.response, tc.mustContain, `Response for "${tc.query}" missing expected regulation detail`);
  }

  const gibberish = predictIntent(model, 'xyzqqq 12345 blabla', 0);
  assert.equal(gibberish.predictedTag, 'fallback');
  assert.equal(gibberish.isFallback, true);
  assert.equal(gibberish.confidence, 0);
});

test('predictIntent supports contextual multi-turn follow-up resolution via previousTag', () => {
  const model = trainMlpModel(DEFAULT_RESEARCH_INTENTS, DEFAULT_MODEL_CONFIG);

  const followUpSyarat = predictIntent(model, 'kalau syaratnya apa?', 1, 'skema_penelitian');
  assert.equal(followUpSyarat.predictedTag, 'syarat_pengusul');
  assert.equal(followUpSyarat.isFallback, false);

  const followUpPagu = predictIntent(model, 'kalau pagu dananya?', 1, 'skema_penelitian');
  assert.equal(followUpPagu.predictedTag, 'besaran_dana_hibah');
  assert.equal(followUpPagu.isFallback, false);
});
