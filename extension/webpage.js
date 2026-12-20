import { takePage } from './bridge.js';
import { icon } from './icons.js';
import { markdown, publicUrl } from './core.js';
import { ACCESS, STUDY, sendSet, transferData } from './learnflow.js';
import { online } from './links.js';

const $ = (s) => document.querySelector(s);
const bundled = location.protocol === 'chrome-extension:';
const examples = [
  ['Which planet is famous for its rings?', 'Saturn'],
  ['Which planet is the largest in the Solar System?', 'Jupiter'],
  ['Which planet rotates on its side?', 'Uranus'],
  ['Which planet is farthest from the Sun?', 'Neptune'],
].map(([question, answer]) => ({ question, answer }));
let set,
  cards = examples,
  index = 0,
  back = false,
  destination,
  sending = false;
for (const el of document.querySelectorAll('[data-icon]')) el.outerHTML = icon(el.dataset.icon, 18);
for (const el of document.querySelectorAll('[data-tool]')) el.innerHTML = icon(el.dataset.tool, 27);
const nav = $('#nav');
function menu(on) {
  nav.classList.toggle('open', on);
  $('#hamburger').setAttribute('aria-expanded', String(on));
}
$('#hamburger').onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu(false);
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#hamburger')) menu(false);
  const el = e.target.closest('[data-open]');
  if (el) document.getElementById(el.dataset.open).showModal();
  if (e.target.closest('[data-close]') && !sending) e.target.closest('dialog').close();
});
function render() {
  const card = cards[index];
  const text = back ? card.answer : card.question;
  $('#prompt').textContent = text;
  $('#index').textContent = index + 1 + ' / ' + cards.length;
  $('#subject').textContent = back ? 'Answer' : set ? 'Your set' : 'Astronomy';
  $('#sample-card').classList.toggle('answer', back);
  $('#sample-card').classList.toggle('long', text.length > 72);
  $('#sample-card').setAttribute('aria-label', (back ? 'Show question. ' : 'Flip card. ') + text);
  $('#saturn').hidden = !!set || back || index !== 0;
  $('#flip-label').textContent = back ? 'Show question' : 'Click to flip';
  $('#dots')
    .querySelectorAll('button')
    .forEach((el, n) => el.setAttribute('aria-pressed', String(n === index)));
}
function displayDeck() {
  $('#dots').replaceChildren(
    ...cards.map((_, n) => {
      const dot = document.createElement('button');
      dot.setAttribute('aria-label', 'Card ' + (n + 1));
      dot.onclick = () => {
        index = n;
        back = false;
        render();
      };
      return dot;
    })
  );
  render();
}
$('#sample-card').onclick = () => {
  back = !back;
  render();
};
document.addEventListener('keydown', (e) => {
  if ($('dialog[open]') || e.altKey || e.ctrlKey || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  index = (index + (e.key === 'ArrowRight' ? 1 : -1) + cards.length) % cards.length;
  back = false;
  render();
});
function showCurrent(draft) {
  set = draft;
  cards = set.cards;
  document.body.classList.add('personal');
  $('#start').hidden = true;
  $('#set-actions').hidden = false;
  $('#eyetext').textContent = 'StudyLens / Your current set';
  $('#headline').textContent = set.title;
  $('#subtitle').textContent =
    cards.length +
    ' flashcard' +
    (cards.length === 1 ? '' : 's') +
    ' and revision notes. Review the cards here or download a copy for later.';
  $('#footnote').textContent = 'A private copy in this tab';
  if (set.url && publicUrl(set.url)) {
    $('#source').href = publicUrl(set.url);
    $('#source').hidden = false;
    $('#source-path').textContent = publicUrl(set.url);
  } else $('#include').hidden = true;
  $('#form').elements.topic.value = set.title.slice(0, 80);
  $('#summary').textContent = set.title + ' · ' + cards.length + ' cards and revision notes';
  $('#export').onclick = () => {
    const blob = URL.createObjectURL(new Blob([markdown(set)], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = blob;
    a.download = 'StudyLens-' + set.title.slice(0, 60).replace(/[^\p{L}\d]+/gu, '-') + '.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(blob), 2000);
  };
  $('#send').onclick = () => $('#transfer').showModal();
}
$('#transfer').oncancel = (e) => {
  if (sending) e.preventDefault();
};
$('#form').onsubmit = async (e) => {
  e.preventDefault();
  if (!bundled || !set || sending) return;
  const values = Object.fromEntries(new FormData(e.target));
  const status = $('#transfer .status');
  status.textContent = '';
  sending = true;
  $('#submit').disabled = true;
  $('#submit').textContent = 'Connecting…';
  try {
    const item = transferData(
      { ...set, url: values.include ? publicUrl(set.url) : '' },
      values.subject,
      values.topic
    );
    const result = await sendSet(item);
    destination = result.tabId;
    $('#form').hidden = true;
    $('#send-heading').textContent = 'Added to LearnFlow';
    status.textContent = 'The cards are ready for review in LearnFlow.';
    $('#view').hidden = false;
  } catch (err) {
    status.textContent = err.message;
  } finally {
    sending = false;
    $('#submit').disabled = false;
    $('#submit').textContent = 'Add to LearnFlow';
  }
};
$('#view').onclick = async () => {
  try {
    const tab = await chrome.tabs.get(destination);
    if (!tab.url?.startsWith(STUDY)) throw Error();
    await chrome.windows.update(tab.windowId, { focused: true });
    await chrome.tabs.update(destination, { active: true });
  } catch {
    await chrome.tabs.create({ url: STUDY });
  }
};
async function init() {
  if (bundled) {
    $('#install-top').textContent = 'Privacy';
    $('#install-top').dataset.open = 'privacy';
    $('#start .solid').hidden = true;
    $('#package').hidden = true;
    const cta = $('[data-open="install"]');
    if (cta) cta.hidden = true;
    $('#revoke').hidden = false;
    $('#revoke').onclick = async () => {
      await chrome.permissions.remove(ACCESS);
      $('#privacy .status').textContent = 'LearnFlow access removed.';
    };
    if (online) {
      $('#live').href = online;
      $('#live').hidden = false;
      $('#live').target = '_blank';
    }
    const key = location.hash.slice(1);
    if (/^handoff-[a-f0-9-]{36}$/.test(key)) {
      history.replaceState(null, '', location.pathname);
      const current = await takePage(key);
      if (current) showCurrent(current);
      else $('#footnote').textContent = 'Reopen Webpage in StudyLens to see your current set.';
    }
  }
  displayDeck();
}
init().catch(() => {
  $('#footnote').textContent = 'Reopen this page from the extension to load your cards.';
  displayDeck();
});
