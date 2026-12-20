import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, questions, markdown, publicUrl, normalize, shuffle, LIMIT } from '../extension/core.js';
import { transferData, sendSet, appendInWorkspace } from '../extension/learnflow.js';
import { readFileSync } from 'node:fs';

const text =
  'Gravity is an attractive force between masses. Energy is the ability to do work. Speed is distance divided by time.';
test('turns each definition into a grounded card and a compact note', () => {
  const s = generate(text, 'Physics');
  assert.equal(s.cards.length, 3);
  assert.match(s.notes, /Gravity — an attractive force/);
  assert.equal(s.cards[0].answer, 'Gravity');
  assert.ok(s.cards.every((c) => text.includes(c.fact) && text.includes(c.answer)));
  assert.match(markdown(s), /## Revision notes[\s\S]+## Flashcards[\s\S]+Answer: Energy/);
});
test('deduplicates equivalent sentences, avoids inventing answer choices', () => {
  const s = generate(text + '  ENERGY is the ability to do work.');
  assert.equal(s.cards.length, 3);
  for (const q of questions(s.cards)) {
    assert.equal(q.choices.length, new Set(q.choices.map(normalize)).size);
    assert.ok(q.choices.includes(q.answer));
    assert.ok(q.choices.every((a) => text.includes(a)));
  }
  assert.deepEqual(questions([s.cards[0]])[0].choices, []);
});
test('works with a glossary and non-English text', () => {
  const s = generate(
    'Schwerkraft: Eine Kraft zwischen Massen.\nHüceyrə canlı orqanizmlərin əsas quruluş və funksional vahididir.'
  );
  assert.equal(s.cards[0].answer, 'Schwerkraft');
  assert.ok(s.cards[1].question.includes('_____'));
  assert.ok(s.notes.includes('Hüceyrə'));
});
test('guards empty, one-word and oversized input', () => {
  for (const t of ['', '  ', 'Gravity', '@'.repeat(10), 'x'.repeat(LIMIT + 1)])
    assert.throws(() => generate(t));
  const s = generate('Time: A measure of duration.');
  assert.equal(s.cards.length, 1);
});
test('bounds output, preserves valid source fragments, counts Unicode', () => {
  const facts = Array.from(
    { length: 34 },
    (_, i) => 'Example ' + i + ' describes a unit of time in course ' + i + '.'
  ).join('\n');
  const s = generate(facts);
  assert.equal(s.cards.length, 20);
  assert.equal(s.notes.split('\n').length, 8);
  assert.ok(s.cards.every((c) => facts.includes(c.fact)));
  assert.equal(
    generate('The year 1789 marked the start of the French Revolution.').cards[0].answer,
    '1789'
  );
  assert.equal(normalize('  TöRƏMƏ. '), 'törəmə');
});
test('strips URL secrets and rejects non-web sources', () => {
  assert.equal(
    publicUrl('https://student:secret@example.net/ch1?key=x#private'),
    'https://example.net/ch1'
  );
  for (const bad of [
    'data:text/html,test',
    'javascript:alert(0)',
    'chrome://settings/',
    'file:///folder',
    '',
  ])
    assert.equal(publicUrl(bad), '');
});
test('shuffle preserves elements and input', () => {
  const a = [0, 1, 2, 3],
    r = shuffle(a);
  assert.notEqual(a, r);
  assert.deepEqual(r.sort(), a);
});
test('manifest uses temporary capture and one optional site', () => {
  const man = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url)));
  assert.equal(man.manifest_version, 3);
  assert.deepEqual(man.optional_host_permissions, ['https://learnflow.lknzmzd.com/*']);
  assert.ok(!man.host_permissions && !man.content_scripts);
  assert.ok(!man.permissions.includes('tabs') && man.permissions.includes('activeTab'));
});
test('transfer excludes raw passage, quiz state, review dates and title metadata beyond specified fields', () => {
  const s = generate(text, 'Title');
  s.notes = 'A short summary.';
  const t = transferData(s, ' Science   class ', '    Unit 1 ');
  assert.equal(t.text, '• ' + s.notes);
  assert.equal(t.subject, 'Science class');
  assert.deepEqual(Object.keys(t.cards[0]), ['question', 'answer']);
  assert.ok(!JSON.stringify(t).includes(text));
});
test('denied permission or duplicate tabs do not invoke scripting', async () => {
  globalThis.chrome = { permissions: { request: async () => false } };
  await assert.rejects(sendSet({}), /declined/);
  chrome.permissions.request = async () => true;
  chrome.tabs = { query: async () => [{}, {}] };
  await assert.rejects(sendSet({}), /one LearnFlow/);
});
test('append-only protocol rejects foreign pages, legacy versions, bad fields, write races and quota errors', async () => {
  const input = transferData(generate(text, 'Physics'), 'Study', '');
  globalThis.location = new URL('https://invalid.test/study/');
  const page = {};
  globalThis.window = globalThis.top = page;
  globalThis.document = { querySelector: (q) => (q === 'dialog[open]' ? null : {}) };
  assert.ok((await appendInWorkspace(input)).error);
  globalThis.location = new URL('https://learnflow.lknzmzd.com/study/');
  let raw = '{"version":2}',
    writes = 0;
  globalThis.localStorage = {
    getItem: () => raw,
    setItem: (k, v) => {
      writes++;
      raw = v;
    },
  };
  assert.ok((await appendInWorkspace(input)).error);
  raw = null;
  assert.ok((await appendInWorkspace({ ...input, cards: [{ question: '', answer: 'a' }] })).error);
  let reads = 0;
  localStorage.getItem = () => (reads++ ? 'changed' : null);
  assert.match((await appendInWorkspace(input)).error, /changed/);
  assert.equal(writes, 0);
  localStorage.getItem = () => raw;
  assert.equal((await appendInWorkspace(input)).added, 3);
  assert.equal(JSON.parse(raw).cards.length, 3);
  assert.match((await appendInWorkspace(input)).error, /already/);
  assert.equal(writes, 1);
  raw = null;
  localStorage.setItem = () => {
    throw new DOMException('Full', 'QuotaExceededError');
  };
  assert.match((await appendInWorkspace(input)).error, /full/);
});
test('toolbar and context menu handlers use a per-window session inbox', async () => {
  const hooks = {},
    captured = {};
  const hook = (key) => ({ addListener: (f) => (hooks[key] = f) });
  globalThis.chrome = {
    runtime: { onInstalled: hook('install') },
    windows: { onRemoved: hook('remove') },
    action: { onClicked: hook('action') },
    contextMenus: { onClicked: hook('menu') },
    storage: {
      local: { setAccessLevel: async () => {} },
      session: { set: async (o) => Object.assign(captured, o) },
    },
    sidePanel: { open: async () => {} },
    scripting: { executeScript: async () => [{ result: text }] },
  };
  await import('../extension/worker.js');
  const tab = { windowId: 3, id: 4, title: 'Physics', url: 'https://example.net/lesson?debug=1' };
  hooks.action(tab);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(captured['capture:3'].url, 'https://example.net/lesson');
  assert.equal(captured['capture:3'].text, text);
  hooks.menu({ menuItemId: 'study', selectionText: 'sample text', editable: true }, tab);
  assert.ok(captured['capture:3'].error);
  hooks.menu({ menuItemId: 'study', selectionText: 'A different text' }, tab);
  assert.equal(captured['capture:3'].text, 'A different text');
});
