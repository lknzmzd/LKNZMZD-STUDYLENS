import { notesText } from './core.js';

export const STUDY = 'https://learnflow.lknzmzd.com/study/';
export const ACCESS = { origins: ['https://learnflow.lknzmzd.com/*'] };

export function transferData(set, subject, topic) {
  const cleanTag = (s) => s.trim().replace(/\s+/gu, ' ').normalize('NFC');
  return {
    id: 'studylens-' + set.id,
    title: set.title.trim(),
    text: notesText(set),
    subject: cleanTag(subject),
    topic: cleanTag(topic),
    cards: set.cards.map((c) => ({ question: c.question.trim(), answer: c.answer.trim() })),
  };
}

// Standalone function serialized by chrome.scripting. Run in the isolated world
// of the destination tab. No source, card or history data is returned to the panel.
export function appendInWorkspace(item) {
  const fail = (error) => ({ error });
  const key = 'lknzmzd.learnflow.v1';
  const write = () => {
    const bad =
      'This workspace is not compatible or is still loading. Open LearnFlow and check it, or use Markdown import.';
    if (
      location.origin !== 'https://learnflow.lknzmzd.com' ||
      location.pathname !== '/study/' ||
      top !== window ||
      !document.querySelector('#warning[hidden]') ||
      !document.querySelector('#backup:enabled') ||
      !document.querySelector('#import-document') ||
      !document.querySelector('#library') ||
      !document.querySelector('#modal')
    )
      return fail(bad);
    if (document.querySelector('dialog[open]') || !document.querySelector('#library:not([hidden])')) {
      return fail('Finish your edits or review and return to the LearnFlow library before sending.');
    }
    const nonempty = (s, n) => typeof s === 'string' && !!s.trim() && s.length <= n;
    const tag = (s) =>
      typeof s === 'string' && s.length <= 80 && s === s.trim().replace(/\s+/gu, ' ').normalize('NFC');
    if (
      !/^studylens-[a-f0-9-]{36}$/.test(item.id) ||
      !nonempty(item.title, 150) ||
      !nonempty(item.text, 50000) ||
      !tag(item.subject) ||
      !tag(item.topic) ||
      !item.cards.length ||
      item.cards.length > 20 ||
      !item.cards.every((c) => nonempty(c.question, 1000) && nonempty(c.answer, 4000))
    )
      return fail('Check the title, notes and cards before sending.');
    try {
      const raw = localStorage.getItem(key);
      // LearnFlow's own boot validation must have succeeded (#backup, #warning).
      // Only its current schema can be extended. Never migrate, restore or clear a workspace.
      const db =
        raw === null
          ? { version: 3, sources: [], cards: [], documents: [], history: [], references: [] }
          : JSON.parse(raw);
      if (
        db?.version !== 3 ||
        Object.keys(db).length !== 6 ||
        !['sources', 'cards', 'history', 'documents', 'references'].every((k) => Array.isArray(db[k]))
      )
        return fail(bad);
      if (db.sources.some((s) => s.id === item.id || (s.title === item.title && s.text === item.text))) {
        return fail('This set is already in LearnFlow. Its saved cards and review dates are unchanged.');
      }
      const names = (list, prop, v) =>
        list.find((s) => s[prop].toLowerCase() === v.toLowerCase())?.[prop] ?? v;
      const subject = names(db.sources, 'subject', item.subject);
      const topic = names(
        db.sources.filter((s) => s.subject === subject),
        'topic',
        item.topic
      );
      const source = { id: item.id, title: item.title, text: item.text, subject, topic };
      const cards = item.cards.map((c, i) => ({
        id: item.id + '-' + String(i + 1).padStart(2, '0'),
        sourceId: item.id,
        question: c.question,
        answer: c.answer,
        due: Date.now(),
        interval: 0,
        reviews: 0,
        lastRating: null,
      }));
      if (db.cards.some((c) => cards.some((add) => add.id === c.id)))
        return fail('A transferred card already exists. No changes were made.');
      db.sources.push(source);
      db.cards.push(...cards);
      const next = JSON.stringify(db);
      if (new TextEncoder().encode(next).length > 16 * 1024 * 1024 - 256)
        return fail('This set would exceed the LearnFlow backup size limit.');
      if (localStorage.getItem(key) !== raw || !document.querySelector('#warning[hidden]'))
        return fail('The workspace changed. Reload LearnFlow and try again.');
      localStorage.setItem(key, next);
      return { added: cards.length };
    } catch (e) {
      return fail(
        e.name === 'QuotaExceededError' ? 'LearnFlow storage is full. Download Markdown instead.' : bad
      );
    }
  };
  // Match LearnFlow's write lock. Refuse a busy workspace rather than queueing a stale request.
  if (globalThis.navigator?.locks && location.origin === 'https://learnflow.lknzmzd.com') {
    return navigator.locks.request(key, { ifAvailable: true }, (lock) =>
      lock ? write() : fail('LearnFlow is busy. Try again when saving finishes.')
    );
  }
  return write();
}

export async function sendSet(item) {
  if (!(await chrome.permissions.request(ACCESS)))
    throw Error('Site permission was declined. You can still import the Markdown file.');
  const tabs = await chrome.tabs.query({ url: STUDY + '*' });
  if (tabs.length > 1)
    throw Error('Keep one LearnFlow study tab open so other copies cannot become outdated.');
  const tab = tabs[0] || (await chrome.tabs.create({ url: STUDY, active: false }));
  const end = Date.now() + 14000;
  let ready = false;
  while (Date.now() < end) {
    const state = await chrome.tabs.get(tab.id);
    if (state.status === 'complete' && state.url?.startsWith(STUDY)) {
      ready = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (!ready) throw Error('LearnFlow did not load. Check the site or download Markdown for later.');
  const [injected] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: appendInWorkspace,
    args: [item],
  });
  const result = injected?.result;
  if (!result?.added)
    throw Error(result?.error || 'Could not verify the transfer. Check your LearnFlow library.');
  // Refresh only the matching destination. Do not retry a successful write.
  try {
    const current = await chrome.tabs.get(tab.id);
    if (current.url?.startsWith(STUDY)) await chrome.tabs.reload(tab.id);
  } catch {
    /* User closed the destination after storage succeeded. */
  }
  return { count: result.added, tabId: tab.id };
}
