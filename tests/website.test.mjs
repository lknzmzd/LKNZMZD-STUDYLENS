import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../extension/core.js';
import { openPage, takePage } from '../extension/bridge.js';
import { readFileSync } from 'node:fs';
const online = 'https://studylens.example/';
function fixture() {
  const data = {},
    tabs = [];
  const api = {
    runtime: { getURL: (page) => 'chrome-extension://studylens/' + page },
    storage: {
      session: {
        get: async (k) => (k === null ? { ...data } : { [k]: data[k] }),
        set: async (v) => Object.assign(data, v),
        remove: async (k) => [k].flat().forEach((i) => delete data[i]),
      },
    },
    tabs: { create: async ({ url }) => tabs.push(url) },
  };
  return { api, data, tabs };
}
test('Webpage opens only the configured site for empty state, with a bundled fallback', async () => {
  const { api, tabs } = fixture();
  await openPage(null, online, api);
  await openPage(null, '', api);
  assert.deepEqual(tabs, [online, 'chrome-extension://studylens/webpage.html']);
});
test('a set uses an opaque extension-only handoff, even with live hosting enabled', async () => {
  const { api, data, tabs } = fixture();
  const set = generate(
    'Gravity is an attractive force between masses.',
    'Private passage',
    'https://example.net/private'
  );
  await openPage(set, online, api);
  assert.match(tabs[0], /^chrome-extension:\/\/studylens\/webpage.html#handoff-[a-f0-9-]{36}$/);
  const key = tabs[0].split('#')[1];
  assert.deepEqual(await takePage(key, api), set);
  assert.equal(await takePage(key, api), undefined);
  assert.deepEqual(data, {});
});
test('expired, invalid and failed handoffs leave unrelated drafts alone', async () => {
  const { api, data, tabs } = fixture();
  data['draft:1'] = 'draft';
  assert.equal(await takePage('draft:1', api), undefined);
  const set = generate('A square is a quadrilateral with four equal sides and four right angles.');
  await openPage(set, online, api);
  const key = tabs[0].split('#')[1];
  data[key].at -= 150000;
  assert.equal(await takePage(key, api), undefined);
  api.tabs.create = async () => {
    throw Error('No tab');
  };
  await assert.rejects(openPage(set, '', api), /No tab/);
  assert.deepEqual(data, { 'draft:1': 'draft' });
});
test('panel has one gateway, no direct web links or remote scripts', () => {
  const sl = (path) => readFileSync(new URL('../extension/' + path, import.meta.url), 'utf8');
  assert.doesNotMatch(
    sl('panel.html') + sl('panel.js'),
    /https?:\/\/|chrome\.tabs\.create|sendSet\(|window\.open\(/
  );
  assert.match(sl('panel.js'), /openPage\(state\.set/);
  assert.match(sl('webpage.html'), /downloads\/StudyLens-Chrome.zip/);
  assert.match(sl('webpage.js'), /chrome-extension:/);
});
