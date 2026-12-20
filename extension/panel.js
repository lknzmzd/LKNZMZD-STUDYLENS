import { openPage } from './bridge.js';
import {
  generate,
  normalize,
  LIMIT,
  MAX_CARDS,
  shuffle,
  questions,
  notesText,
  markdown,
  publicUrl,
} from './core.js';
import { icon } from './icons.js';
import { online } from './links.js';

const $ = (s) => document.querySelector(s);
const view = $('#view'),
  modal = $('#dialog'),
  demo = !!$('#article');
const esc = (s) =>
  String(s ?? '').replace(
    /[<>"'&]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const button = (key, name, hint, extra = '') =>
  '<button class="icon ' +
  extra +
  '" type="button" title="' +
  hint +
  '" aria-label="' +
  hint +
  '" data-do="' +
  key +
  '">' +
  icon(name, 19) +
  '</button>';
const action = (key, name, label, cls = 'secondary') =>
  '<button type="button" class="' +
  cls +
  '" data-do="' +
  key +
  '">' +
  icon(name) +
  '<span>' +
  label +
  '</span></button>';
const row = (key, name, label) => action(key, name, label, 'row');
const count = (n, label) => n + ' ' + label + (n === 1 ? '' : 's');
const sample =
  'Jupiter is the largest planet in the Solar System. Saturn is best known for its rings of ice and rock. Uranus rotates on its side. Neptune is the farthest planet from the Sun.';
const sampleSet = () => generate(sample, 'The outer planets');
const empty = () => ({ set: null, mode: 'cards', pos: 0, back: false, order: [], quiz: null });
let state = empty(),
  saved = {},
  activeKey = '',
  captureKey = '',
  toastTimer,
  lastCapture = '';
let pendingCapture,
  pendingSelection = '',
  busy = false;
const cacheName = 'studylens.saved.v1';
document.querySelectorAll('[data-icon]').forEach((node) => (node.outerHTML = icon(node.dataset.icon, 18)));
function toast(message) {
  clearTimeout(toastTimer);
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3900);
}
function report(err) {
  if (modal.open && $('#error')) $('#error').textContent = err.message;
  else toast(err.message);
}
function persist() {
  if (!demo && activeKey)
    chrome.storage.session
      .set({ [activeKey]: state })
      .catch(() => toast('Cannot keep this draft for the session. Save it to your library.'));
}
async function loadLibrary() {
  if (demo) {
    try {
      const entries = Object.entries(JSON.parse(localStorage.getItem(cacheName) || '{}'));
      saved = Object.fromEntries(
        entries.filter(
          ([k, v]) => /^[a-f0-9-]{36}$/.test(k) && v?.data?.id === k && Array.isArray(v.data.cards)
        )
      );
    } catch {
      toast('Local saving is unavailable here. Download your set to keep it.');
    }
  } else {
    const all = await chrome.storage.local.get(null);
    saved = Object.fromEntries(
      Object.entries(all)
        .filter(([k]) => k.startsWith('set:'))
        .map(([k, v]) => [k.slice(4), v])
    );
  }
}
async function saveSet(removeId) {
  const copy = { ...saved };
  const id = removeId || state.set.id;
  if (removeId) delete copy[id];
  else copy[id] = { date: Date.now(), data: structuredClone(state.set) };
  try {
    if (demo) localStorage.setItem(cacheName, JSON.stringify(copy));
    else if (removeId) await chrome.storage.local.remove('set:' + id);
    else await chrome.storage.local.set({ ['set:' + id]: copy[id] });
    saved = copy;
  } catch {
    throw Error('Storage unavailable or full. Download your set as Markdown to keep it.');
  }
}
function isSaved() {
  return state.set && JSON.stringify(saved[state.set.id]?.data) === JSON.stringify(state.set);
}
function start(set) {
  state = { ...empty(), set: structuredClone(set), order: set.cards.map((_, i) => i) };
  state.set.url = publicUrl(set.url);
  if (demo) $('#sample').classList.toggle('inactive', set.text !== sample);
  render();
}
function resetCards() {
  state.order = state.set.cards.map((_, i) => i);
  state.pos = Math.min(state.pos, state.order.length - 1);
  state.back = false;
  state.quiz = null;
  state.mode = 'cards';
  render();
}
function show(title, html, form = '') {
  modal.innerHTML =
    '<header><h2 id="modal-heading">' +
    esc(title) +
    '</h2>' +
    button('close', 'X', 'Close') +
    '</header>' +
    '<form id="modalForm" data-form="' +
    form +
    '">' +
    html +
    '<p class="error" id="error" role="alert"></p></form>';
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  (modal.querySelector('[autofocus]') || modal.querySelector('button'))?.focus();
}
function field(name, label, value, max, lines = 0, required = true) {
  const attrs =
    'name="' + name + '" maxlength="' + max + '" ' + (required ? 'required ' : '') + 'dir="auto"';
  return (
    '<label>' +
    label +
    (lines
      ? '<textarea ' + attrs + ' rows="' + lines + '">' + esc(value) + '</textarea>'
      : '<input ' + attrs + ' value="' + esc(value) + '">') +
    '</label>'
  );
}
const submit = (label, kind = 'primary') =>
  '<button class="' + kind + ' full" type="submit">' + label + '</button>';
function editor(edit) {
  const current = edit ? state.set : null;
  show(
    edit ? 'Edit selection' : 'New study set',
    field('title', 'Set title (optional)', current?.title, 150, 0, false) +
      field('text', 'Source text', current?.text, LIMIT, 8) +
      '<p class="muted">' +
      (edit
        ? 'Changing the text creates a fresh set. Save any edits to the current set first.'
        : 'Paste a passage of up to 12,000 characters.') +
      '</p>' +
      submit(edit ? 'Apply changes' : 'Create study set'),
    edit ? 'edit-source' : 'new'
  );
  if (!edit) modal.querySelector('textarea').focus();
}
function cardEditor(index) {
  const card = state.set.cards[index];
  show(
    card ? 'Edit flashcard' : 'New flashcard',
    field('q', 'Question', card?.question, 1000, 3) +
      field('a', 'Answer', card?.answer, 4000, 3) +
      '<p class="muted">Editing cards starts a fresh quiz.</p>' +
      submit(card ? 'Apply changes' : 'Add card') +
      (card && state.set.cards.length > 1
        ? action('delete-' + index, 'Trash2', 'Remove card', 'text danger full')
        : ''),
    'card-' + index
  );
}
function listCards() {
  show(
    'Flashcards',
    state.set.cards
      .map(
        (card, i) =>
          '<div class="list-card"><button type="button" data-do="jump-' +
          i +
          '"><strong>' +
          esc(card.question) +
          '</strong><span>' +
          esc(card.answer) +
          '</span></button>' +
          button('modify-' + i, 'Pencil', 'Edit card ' + (i + 1)) +
          '</div>'
      )
      .join('') +
      (state.set.cards.length < MAX_CARDS
        ? action('modify-' + state.set.cards.length, 'Plus', 'Add card', 'secondary full')
        : '')
  );
}
function library() {
  const sets = Object.values(saved).sort((a, b) => b.date - a.date);
  show(
    'Library',
    action('new', 'Plus', 'New set', 'secondary full') +
      (sets.length
        ? sets
            .map(
              ({ data: s }) =>
                '<div class="list-card"><button type="button" data-do="open-' +
                s.id +
                '"><strong>' +
                esc(s.title) +
                '</strong><span>' +
                count(s.cards.length, 'card') +
                '</span></button>' +
                button('forget-' + s.id, 'Trash2', 'Remove saved set') +
                '</div>'
            )
            .join('')
        : '<p class="muted">Save a set to revisit its cards and notes on this device.</p>')
  );
}
async function openWebpage() {
  if (demo) {
    location.assign(location.protocol === 'chrome-extension:' ? 'webpage.html' : 'index.html');
    return;
  }
  await openPage(state.set, online);
}
function emptyView() {
  return (
    '<section class="empty"><div class="empty-art">' +
    icon('TextSelect', 45) +
    '</div><h1>Study as you read</h1><p>Highlight a passage on a web page, then click the StudyLens icon or right-click and choose <b>Study selection with StudyLens</b>.</p>' +
    action('new', 'ClipboardPaste', 'Paste text', 'primary full') +
    action('sample', 'Layers', 'Try example cards', 'secondary full') +
    '</section>'
  );
}
function selection(s) {
  const n = s.text.split(/\s+/u).length;
  return (
    '<section class="source"><div class="source-top">' +
    icon('TextQuote', 18) +
    '<strong>Selected text</strong><span>' +
    count(n, 'word') +
    '</span>' +
    button('edit', 'Pencil', 'Edit selection') +
    '</div>' +
    '<button class="snippet" data-do="edit" title="View or edit the selection" dir="auto">' +
    esc(s.text) +
    '</button></section>'
  );
}
function tabs() {
  return (
    '<nav class="tabs" aria-label="Study modes">' +
    [
      ['cards', 'Layers', 'Flashcards'],
      ['quiz', 'ListChecks', 'Quiz'],
      ['notes', 'NotebookPen', 'Notes'],
    ]
      .map(
        ([key, img, label]) =>
          '<button data-do="' +
          key +
          '" aria-pressed="' +
          (state.mode === key) +
          '">' +
          icon(img) +
          '<span>' +
          label +
          '</span></button>'
      )
      .join('') +
    '</nav>'
  );
}
function cardPage() {
  const s = state.set,
    back = state.back,
    card = s.cards[state.order[state.pos]],
    txt = back ? card.answer : card.question;
  const space =
    /\b(planet|solar system|jupiter|venus|asteroid|saturn|neptune|uranus|mercury|asteroids)\b/i.test(
      s.text
    );
  const diagram = space
    ? '<svg aria-hidden="true" width="72" height="57" viewBox="0 0 76 60" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><g transform="translate(38 30) rotate(-30)"><circle r="19" fill="#ddd3ff"/><path d="M-18 -6C-46 -5 -40 8 0 8S46 -5 18 -6M-15 -1q15 4 30 0M-8 13q8 2 17 0"/><path d="M-10 -10q3 -4 9 -5" stroke="white" stroke-width="3"/></g><path d="M12 12v8m-4-4h8m46 24v10m-5-5h10M56 3v5m-2.5-2.5h5"/><circle cx="23" cy="51" r="1" fill="currentColor"/></svg>'
    : icon('Lightbulb', 41);
  return (
    '<section class="cards"><div class="stack"><div class="card ' +
    (back ? 'reverse' : '') +
    '">' +
    '<div class="card-head"><b>' +
    (back ? 'Answer' : 'Question') +
    '</b>' +
    button('modify-' + state.order[state.pos], 'Pencil', 'Edit flashcard') +
    '</div>' +
    '<button data-do="flip" class="flip" aria-label="' +
    (back ? 'Show question' : 'Flip card') +
    '"><span class="card-center">' +
    (txt.length < 115
      ? '<span class="art">' + (back ? icon('CircleCheck', 43) : diagram) + '</span>'
      : '') +
    '<strong class="' +
    (txt.length > 190 ? 'very-long' : txt.length > 90 ? 'long' : '') +
    '" dir="auto">' +
    esc(txt) +
    '</strong></span><span class="hint">' +
    icon('RotateCw', 15) +
    'Click to flip</span></button></div></div>' +
    '<div class="controls">' +
    button('shuffle', 'Shuffle', 'Shuffle cards') +
    '<div>' +
    button('prev', 'ChevronLeft', 'Previous card', 'round') +
    '<span class="counter"><b>' +
    (state.pos + 1) +
    '</b> / ' +
    s.cards.length +
    '</span>' +
    button('next', 'ChevronRight', 'Next card', 'round') +
    '</div>' +
    button('list', 'List', 'View all cards') +
    '</div></section>'
  );
}
function quizPage() {
  const q = state.quiz,
    cur = q.items[q.index],
    n = q.items.length;
  const score = q.results.filter((o) => o.ok).length;
  if (!cur) {
    const missed = q.results.filter((o) => !o.ok);
    return (
      '<section class="quiz results"><div class="result">' +
      icon('GraduationCap', 38) +
      '<h2>' +
      score +
      ' of ' +
      n +
      ' correct</h2></div>' +
      (missed.length
        ? '<h3>Review missed questions</h3>' +
          missed
            .map((o) => '<p>' + esc(o.card.question) + '<br><b>' + esc(o.card.answer) + '</b></p>')
            .join('') +
          action('retry', 'RotateCcw', 'Retry missed questions', 'secondary full')
        : '') +
      action('restart', 'RotateCw', 'Take another quiz', 'primary full') +
      '</section>'
    );
  }
  const done = q.results[q.index];
  return (
    '<section class="quiz"><div class="quiz-meta">Question ' +
    (q.index + 1) +
    ' of ' +
    n +
    '<span>' +
    score +
    ' correct</span></div><progress max="' +
    n +
    '" value="' +
    q.results.length +
    '"></progress>' +
    '<h2 dir="auto">' +
    esc(cur.question) +
    '</h2>' +
    (cur.choices.length
      ? cur.choices
          .map(
            (a, i) =>
              '<button data-do="answer-' +
              i +
              '" class="choice ' +
              (done ? (a === cur.answer ? 'good' : done.input === a ? 'bad' : '') : '') +
              '" ' +
              (done ? 'disabled' : '') +
              '><span>' +
              String.fromCharCode(i + 65) +
              '</span>' +
              esc(a) +
              '</button>'
          )
          .join('')
      : done
        ? '<p>Your answer · ' + esc(done.input) + '</p>'
        : '<form id="typed"><label>Your answer<input required name="typed" autocomplete="off" maxlength="4000"></label>' +
          submit('Check answer') +
          '</form>') +
    (done
      ? '<div role="status" class="explain"><b>' +
        (done.ok ? 'Correct' : 'Answer · ' + esc(cur.answer)) +
        '</b>' +
        (cur.fact ? '<p>' + esc(cur.fact) + '</p>' : '') +
        '</div>' +
        action('continue', 'ArrowRight', q.index === n - 1 ? 'See score' : 'Next question', 'primary full')
      : '') +
    '</section>'
  );
}
function notesPage(s) {
  return (
    '<section class="notes"><div class="note-head"><h2>Revision notes</h2>' +
    button('copy', 'Copy', 'Copy notes') +
    button('write', 'Pencil', 'Edit notes') +
    '</div>' +
    '<ul>' +
    s.notes
      .split('\n')
      .filter(Boolean)
      .map((n) => '<li dir="auto">' + esc(n).replace(/^(.{1,68}?) — /u, '<b>$1</b> — ') + '</li>')
      .join('') +
    '</ul>' +
    (s.url ? '<p class="muted">Source · ' + esc(new URL(s.url).hostname) + '</p>' : '') +
    '</section>'
  );
}
function render() {
  const s = state.set;
  if (!s) {
    view.innerHTML = emptyView();
    return;
  }
  if (state.mode === 'quiz' && !state.quiz) beginQuiz(s.cards);
  const savedSet = isSaved();
  const next = state.mode === 'cards' ? cardPage() : state.mode === 'quiz' ? quizPage() : notesPage(s);
  view.innerHTML =
    selection(s) +
    tabs() +
    next +
    '<div class="actions">' +
    action(
      'save',
      savedSet ? 'BookmarkCheck' : 'Bookmark',
      savedSet ? 'Saved' : 'Save set',
      savedSet ? 'secondary saved' : 'secondary'
    ) +
    (demo
      ? action('download', 'FileDown', 'Markdown', 'primary')
      : action('webpage', 'Globe', 'Webpage', 'primary')) +
    '</div>';
  persist();
}
function beginQuiz(cards) {
  state.quiz = { index: 0, items: questions(cards), results: [] };
}
function answer(input) {
  const q = state.quiz,
    card = q.items[q.index];
  if (!card || q.results[q.index]) return;
  q.results.push({ input, ok: normalize(input) === normalize(card.answer), card });
  render();
}
function move(delta) {
  const n = state.order.length;
  state.pos = (state.pos + delta + n) % n;
  state.back = false;
  render();
}
function download() {
  const url = URL.createObjectURL(new Blob([markdown(state.set)], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = (state.set.title.replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 72) || 'StudyLens') + '.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function optionsMenu() {
  show(
    'StudyLens',
    row('new', 'Plus', 'New set') +
      row('library', 'Library', 'Library') +
      (state.set
        ? row('edit', 'TextQuote', 'Edit selection or title') +
          row('list', 'Layers', 'Manage flashcards') +
          row('download', 'FileDown', 'Download Markdown') +
          row('clear', 'Trash2', 'Close current set')
        : '') +
      row('webpage', 'Globe', demo ? 'Back to StudyLens' : 'Webpage and LearnFlow') +
      row('about', 'Info', 'Help and privacy')
  );
}
function about() {
  show(
    'StudyLens 1.1',
    '<p><b>LKNZMZD · LearnFlow companion</b></p><p>' +
      (demo
        ? 'Select text in the article and choose <b>Study selection</b>. To try another source, use <b>New set</b> and paste your text.'
        : 'Select text on a web page. Click the extension icon or right-click and choose <b>Study selection with StudyLens</b>. For restricted pages, paste text into New set.') +
      '</p><p>Use the arrow keys to browse cards and Space to flip. A quiz uses other answers in the set or asks you to type the missing words.</p>' +
      '<p>Local rules extract up to 20 cards and 8 key sentences. They work best with clear definitions. Check prompts against the text before studying.</p>' +
      '<p>Saved sets stay in this browser. ' +
      (demo
        ? 'The demo and extension use separate libraries.'
        : 'Sending a set adds a copy to the LearnFlow site on this device. Saved sources include the page title and address without query or fragment. Use Webpage to review a copy, send it to LearnFlow or revoke access in Privacy.') +
      '</p>' +
      action('new', 'Plus', 'New set', 'primary full')
  );
}
function studySelection() {
  if (!pendingSelection) {
    editor(false);
    return;
  }
  const set = generate(pendingSelection, 'The Solar System');
  start(set);
  pendingSelection = '';
  window.getSelection()?.removeAllRanges();
  $('#panel').scrollIntoView({ block: 'start' });
  toast(count(set.cards.length, 'flashcard') + ' created');
}
async function handle(key) {
  const s = state.set,
    [cmd, ...args] = key.split('-'),
    id = args.join('-'),
    i = Number(id);
  switch (cmd) {
    case 'scale':
      $('#article').classList.toggle('larger');
      return;
    case 'study':
      studySelection();
      return;
    case 'close':
      modal.close();
      return;
    case 'menu':
      optionsMenu();
      return;
    case 'library':
      await loadLibrary();
      library();
      return;
    case 'about':
      about();
      return;
    case 'new':
      editor(false);
      return;
    case 'sample':
      modal.close();
      start(sampleSet());
      return;
    case 'edit':
      editor(true);
      return;
    case 'clear':
      show(
        'Close this set?',
        '<p>Unsaved changes will be lost. Saved sets stay in your library.</p>' +
          action('discard', 'X', 'Close set', 'secondary full')
      );
      return;
    case 'discard':
      modal.close();
      state = empty();
      persist();
      render();
      if (demo) $('#sample').classList.add('inactive');
      return;
    case 'save':
      if (!isSaved()) await saveSet();
      render();
      toast('Saved to your library');
      return;
    case 'open':
      modal.close();
      start(saved[id].data);
      return;
    case 'forget':
      show(
        'Remove saved set?',
        '<p>' +
          esc(saved[id].data.title) +
          ' will be removed from this library. A copy in LearnFlow is separate.</p>' +
          action('remove-' + id, 'Trash2', 'Remove from library', 'secondary danger full')
      );
      return;
    case 'remove':
      await saveSet(id);
      render();
      library();
      return;
    case 'cards':
    case 'notes':
    case 'quiz':
      state.mode = cmd;
      render();
      return;
    case 'flip':
      state.back = !state.back;
      render();
      return;
    case 'next':
      move(1);
      return;
    case 'prev':
      move(-1);
      return;
    case 'shuffle': {
      const before = state.order[state.pos];
      state.order = shuffle(state.order);
      if (state.order[0] === before) state.order.push(state.order.shift());
      state.pos = 0;
      state.back = false;
      render();
      toast(s.cards.length > 1 ? 'Cards shuffled' : 'This set has one card');
      return;
    }
    case 'list':
      listCards();
      return;
    case 'jump':
      state.mode = 'cards';
      state.pos = state.order.indexOf(i);
      state.back = false;
      modal.close();
      render();
      return;
    case 'modify':
      cardEditor(i);
      return;
    case 'delete':
      s.cards.splice(i, 1);
      state.edited = true;
      modal.close();
      resetCards();
      return;
    case 'answer':
      answer(state.quiz.items[state.quiz.index].choices[i]);
      return;
    case 'continue':
      state.quiz.index++;
      render();
      return;
    case 'restart':
      beginQuiz(s.cards);
      render();
      return;
    case 'retry':
      beginQuiz(state.quiz.results.filter((o) => !o.ok).map((o) => o.card));
      render();
      return;
    case 'write':
      show(
        'Edit notes',
        field('notes', 'One key point per line', s.notes, 12000, 10) + submit('Apply changes'),
        'notes'
      );
      return;
    case 'copy': {
      const value = notesText(s);
      try {
        await navigator.clipboard.writeText(value);
        toast('Notes copied');
      } catch {
        show('Copy notes', field('content', 'Select and copy the notes', value, 50000, 9));
        modal.querySelector('textarea').select();
      }
      return;
    }
    case 'download':
      download();
      return;
    case 'webpage':
      modal.close();
      await openWebpage();
      return;
    case 'pending': {
      const item = pendingCapture;
      pendingCapture = null;
      modal.close();
      accept(item);
      return;
    }
  }
}

async function submitForm(form) {
  const type = form.dataset.form,
    data = Object.fromEntries(new FormData(form));
  if (form.id === 'typed') {
    if (data.typed.trim()) answer(data.typed.trim());
    return;
  }
  for (const field of form.querySelectorAll('[required]'))
    if (!field.value.trim()) throw Error('Fill in the required fields.');
  const s = state.set;
  if (type === 'edit-source' && data.text.trim() === s.text) {
    s.title = data.title.trim() || s.title;
    state.edited = true;
    render();
  } else if (type === 'new' || type === 'edit-source') {
    start(generate(data.text, data.title, type === 'edit-source' ? s.url : ''));
  } else if (type === 'notes') {
    state.edited = true;
    s.notes = data.notes
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .join('\n');
    render();
  } else if (type.startsWith('card-')) {
    state.edited = true;
    const i = Number(type.slice(5));
    s.cards[i] = { question: data.q.trim(), answer: data.a.trim(), fact: s.cards[i]?.fact || '' };
    state.pos = i;
    resetCards();
  }
  modal.close();
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-do]');
  if (!btn || busy) return;
  handle(btn.dataset.do)
    .then(() => {
      if (e.detail === 0 && !btn.isConnected && !modal.open) {
        const target =
          [...view.querySelectorAll('button')].find((el) => el.dataset.do === btn.dataset.do) ||
          view.querySelector('.quiz button:not(:disabled)');
        target?.focus({ preventScroll: true });
      }
    })
    .catch(report);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!busy) submitForm(e.target).catch(report);
});
document.addEventListener('keydown', (e) => {
  if (
    modal.open ||
    !state.set ||
    state.mode !== 'cards' ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target.matches('input,textarea')
  )
    return;
  if (e.key === 'ArrowRight') move(1);
  else if (e.key === 'ArrowLeft') move(-1);
  else if (e.code === 'Space' && !e.target.closest('button')) {
    state.back = !state.back;
    render();
  } else return;
  e.preventDefault();
});
modal.addEventListener('cancel', (e) => {
  if (busy) e.preventDefault();
});
modal.addEventListener('click', (e) => {
  if (e.target !== modal || busy) return;
  const r = modal.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
});
function askCapture() {
  show(
    'New selection',
    '<p>Replace the current set with the new selection? Any unsaved edits will be lost.</p>' +
      action('pending', 'Plus', 'Use new selection', 'primary full') +
      action('stay', 'X', 'Keep current set', 'secondary full'),
    'pending'
  );
}
modal.addEventListener('close', () => {
  if (modal.open) return;
  if (modal.querySelector('[data-form="pending"]')) pendingCapture = null;
  else if (pendingCapture) askCapture();
});
modal.addEventListener('click', (e) => {
  if (e.target.closest('[data-do="stay"]') && !busy) {
    pendingCapture = null;
    modal.close();
  }
});
function accept(item) {
  if (item.error) {
    toast(item.error);
    return;
  }
  if (!item.text) {
    if (state.set) toast('Highlight text first or choose New set to paste.');
    return;
  }
  try {
    start(generate(item.text, item.title, item.url));
  } catch (err) {
    report(err);
  }
}
function receive(item) {
  if (!item || item.nonce === lastCapture) return;
  lastCapture = item.nonce;
  chrome.storage.session.remove(captureKey);
  if (item.text && (modal.open || (state.edited && !isSaved()))) {
    pendingCapture = item;
    if (!modal.open) askCapture();
  } else accept(item);
}
async function init() {
  await loadLibrary();
  if (demo) {
    start(sampleSet());
    if (location.hash === '#quiz' || location.hash === '#notes') {
      state.mode = location.hash.slice(1);
      render();
    }
    if (location.hash === '#new') editor(false);
    document.addEventListener('selectionchange', () => {
      const sel = window.getSelection();
      if (
        sel &&
        !sel.isCollapsed &&
        $('#article').contains(sel.anchorNode) &&
        $('#article').contains(sel.focusNode)
      ) {
        pendingSelection = sel.toString().trim();
        $('#sample').classList.add('inactive');
      }
    });
    return;
  }
  const { id } = await chrome.windows.getCurrent();
  activeKey = 'draft:' + id;
  captureKey = 'capture:' + id;
  let initialized = false,
    buffered;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'session' && changes[captureKey]?.newValue) {
      if (initialized) receive(changes[captureKey].newValue);
      else buffered = changes[captureKey].newValue;
    }
    if (area === 'local') loadLibrary().catch(report);
  });
  const result = await chrome.storage.session.get([activeKey, captureKey]);
  state = result[activeKey] || empty();
  render();
  initialized = true;
  receive(buffered || result[captureKey]);
}
init().catch((err) => {
  render();
  report(err);
});
