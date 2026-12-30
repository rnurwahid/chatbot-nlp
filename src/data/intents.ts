import type { IntentItem, IntentsDataset } from '../types/nlp';
import { UNIVERSITAS_A_INTENTS_PART_1 } from './universitasAIntents';
import { UNIVERSITAS_A_INTENTS_PART_2 } from './universitasAIntentsPart2';

export const DEFAULT_RESEARCH_INTENTS: IntentsDataset = {
  intents: [
    ...UNIVERSITAS_A_INTENTS_PART_1,
    ...UNIVERSITAS_A_INTENTS_PART_2,
  ],
};

export const SAMPLE_QUERIES: string[] = [
  'Apa saja skema penelitian yang dibuka di Universitas A?',
  'Bagaimana alur lengkap pengajuan proposal sampai kontrak?',
  'Apa saja aturan persentase RAB dan barang yang dilarang?',
  'Bagaimana aturan pencairan dana 70/30, materai, dan pajak SPJ?',
  'Berapa insentif publikasi jurnal Scopus Q1 sampai Sinta 3?',
  'Berapa batas Turnitin dan prosedur izin etik KEP-UA?',
];

export function formatIntentsJson(dataset: IntentsDataset): string {
  const cleanPayload = {
    intents: dataset.intents.map((item) => ({
      tag: item.tag.trim(),
      patterns: item.patterns.map((p) => p.trim()).filter(Boolean),
      responses: item.responses.map((r) => r.trim()).filter(Boolean),
    })),
  };
  return JSON.stringify(cleanPayload, null, 2);
}

export interface DatasetValidationResult {
  valid: boolean;
  error?: string;
  dataset?: IntentsDataset;
}

export function validateIntentsJson(rawJson: string): DatasetValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      valid: false,
      error: `Format JSON tidak valid: ${err instanceof Error ? err.message : 'kesalahan sintaks'}`,
    };
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as IntentsDataset).intents)) {
    return {
      valid: false,
      error: 'Struktur harus berupa objek JSON dengan properti array "intents".',
    };
  }

  const rawIntents = (parsed as { intents: unknown[] }).intents;
  if (rawIntents.length < 2) {
    return {
      valid: false,
      error: 'Minimal harus terdapat 2 intent agar model klasifikasi dapat dilatih.',
    };
  }

  const seenTags = new Set<string>();
  const normalized: IntentItem[] = [];

  for (let i = 0; i < rawIntents.length; i++) {
    const entry = rawIntents[i] as Partial<IntentItem>;
    if (!entry || typeof entry !== 'object') {
      return { valid: false, error: `Intent ke-${i + 1} bukan objek yang valid.` };
    }
    const tag = typeof entry.tag === 'string' ? entry.tag.trim() : '';
    if (!tag) {
      return { valid: false, error: `Intent ke-${i + 1} tidak memiliki properti "tag".` };
    }
    if (seenTags.has(tag)) {
      return { valid: false, error: `Ditemukan tag duplikat: "${tag}". Setiap tag harus unik.` };
    }
    seenTags.add(tag);

    if (!Array.isArray(entry.patterns) || entry.patterns.length === 0) {
      return { valid: false, error: `Intent "${tag}" harus memiliki minimal 1 pattern.` };
    }
    if (!Array.isArray(entry.responses) || entry.responses.length === 0) {
      return { valid: false, error: `Intent "${tag}" harus memiliki minimal 1 response.` };
    }

    const patterns = entry.patterns
      .filter((p): p is string => typeof p === 'string')
      .map((p) => p.trim())
      .filter(Boolean);
    const responses = entry.responses
      .filter((r): r is string => typeof r === 'string')
      .map((r) => r.trim())
      .filter(Boolean);

    if (patterns.length === 0) {
      return { valid: false, error: `Intent "${tag}" tidak memiliki pattern teks yang valid.` };
    }
    if (responses.length === 0) {
      return { valid: false, error: `Intent "${tag}" tidak memiliki response teks yang valid.` };
    }

    normalized.push({
      tag,
      category: entry.category,
      description: entry.description,
      patterns,
      responses,
    });
  }

  return { valid: true, dataset: { intents: normalized } };
}
