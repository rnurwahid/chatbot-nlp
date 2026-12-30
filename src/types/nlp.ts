export type IntentCategory =
  | 'Skema & Proposal'
  | 'Pendanaan & RAB'
  | 'Pelaksanaan & Etika'
  | 'Luaran & Evaluasi'
  | 'Layanan Kampus'
  | 'Percakapan';

export interface IntentItem {
  tag: string;
  category?: IntentCategory;
  description?: string;
  patterns: string[];
  responses: string[];
}

export interface IntentsDataset {
  intents: IntentItem[];
}

export type FeatureMode = 'bow' | 'tfidf';

export interface ModelConfig {
  featureMode: FeatureMode;
  hiddenUnits1: number;
  hiddenUnits2: number;
  epochs: number;
  learningRate: number;
  dropoutRate: number;
  confidenceThreshold: number;
  seed: number;
}

export interface EpochMetric {
  epoch: number;
  trainLoss: number;
  trainAcc: number;
  valLoss: number;
  valAcc: number;
}

export interface IntentProbability {
  tag: string;
  probability: number;
}

export interface PredictionResult {
  input: string;
  tokens: string[];
  matchedTokens: string[];
  predictedTag: string;
  confidence: number;
  isFallback: boolean;
  topPredictions: IntentProbability[];
  response: string;
}

export interface TrainedMlpModel {
  config: ModelConfig;
  vocabulary: string[];
  idf: number[];
  classes: string[];
  w1: Float64Array;
  b1: Float64Array;
  w2: Float64Array;
  b2: Float64Array;
  w3: Float64Array;
  b3: Float64Array;
  metrics: EpochMetric[];
  summary: {
    vocabSize: number;
    classCount: number;
    patternCount: number;
    trainCount: number;
    valCount: number;
    totalParams: number;
    finalTrainAcc: number;
    finalValAcc: number;
    finalTrainLoss: number;
    finalValLoss: number;
    durationMs: number;
  };
  responsesByTag: Record<string, string[]>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: string;
  prediction?: PredictionResult;
}

export interface NotebookCell {
  cell_type: 'markdown' | 'code';
  metadata: Record<string, unknown>;
  source: string[];
  execution_count?: number | null;
  outputs?: unknown[];
}

export interface JupyterNotebook {
  nbformat: number;
  nbformat_minor: number;
  metadata: {
    colab: {
      name: string;
      provenance: unknown[];
      toc_visible: boolean;
    };
    kernelspec: {
      name: string;
      display_name: string;
    };
    language_info: {
      name: string;
      version: string;
    };
  };
  cells: NotebookCell[];
}
