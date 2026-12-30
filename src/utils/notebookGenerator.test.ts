import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RESEARCH_INTENTS, validateIntentsJson } from '../data/intents';
import { DEFAULT_MODEL_CONFIG } from './nlpEngine';
import { generateColabNotebook } from './notebookGenerator';

test('generateColabNotebook emits valid Universitas A Penelitian Agentic Campus Google Colab nbformat 4.5 JSON', () => {
  const notebook = generateColabNotebook(DEFAULT_RESEARCH_INTENTS, DEFAULT_MODEL_CONFIG);

  assert.equal(notebook.nbformat, 4);
  assert.equal(notebook.nbformat_minor, 5);
  assert.equal(notebook.metadata.colab.name, 'agentic_campus_penelitian_dl.ipynb');
  assert.ok(notebook.cells.length >= 10);

  const writefileCell = notebook.cells.find(
    (cell) => cell.cell_type === 'code' && cell.source.join('').startsWith('%%writefile intents.json')
  );
  assert.ok(writefileCell, 'Notebook must contain %%writefile intents.json cell');

  const rawJson = writefileCell.source.join('').replace(/^%%writefile intents\.json\n/, '');
  const validation = validateIntentsJson(rawJson);
  assert.equal(validation.valid, true, 'Embedded intents.json inside notebook must be valid');
  assert.equal(validation.dataset?.intents.length, 24);
});

test('generateColabNotebook contains pure Penelitian Universitas A context with zero calisthenics or pengabdian mentions', () => {
  const notebook = generateColabNotebook(DEFAULT_RESEARCH_INTENTS, {
    ...DEFAULT_MODEL_CONFIG,
    featureMode: 'tfidf',
    epochs: 150,
    hiddenUnits1: 64,
  });

  const allText = notebook.cells.map((c) => c.source.join('')).join('\n');
  assert.ok(allText.includes('Agentic Campus'));
  assert.ok(allText.includes('Universitas A'));
  assert.ok(allText.includes('Penelitian'));
  assert.ok(!allText.toLowerCase().includes('calisthenic'));
  assert.ok(!allText.toLowerCase().includes('pengabdian'));
  assert.ok(!allText.toLowerCase().includes('pkm'));
  assert.ok(allText.includes('TfidfVectorizer'));
  assert.ok(allText.includes('epochs=150'));
  assert.ok(allText.includes("Dense(64, activation='relu')"));
  assert.ok(allText.includes('pick_contextual_response'));
});
