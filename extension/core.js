// Local, extractive study tools. No network or provider dependency.
export const LIMIT = 12000;
export const MAX_CARDS = 20;
export const normalize = (s) =>
  s
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .replace(/[.!?。]+$/u, '');
export const clean = (s) =>
  s
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .trim()
    .normalize('NFC');

export function publicUrl(raw) {
  try {
    const u = new URL(raw);
    if (!['https:', 'http:'].includes(u.protocol)) return '';
    const address = u.origin + u.pathname;
    return address.length <= 1600 ? address : u.origin;
  } catch {
    return '';
  }
}

function passages(text) {
  const items = [],
    seen = new Set();
  const segments = new Intl.Segmenter(undefined, { granularity: 'sentence' });
  for (const line of text.split(/\n+|[\u2022\u25cf]/u)) {
    const trimmed = line
      .trim()
      .replace(/^(?:[-*#]+|\d{1,3}[.)])\s+/u, '')
      .replace(/\s+/gu, ' ');
    for (const { segment } of segments.segment(trimmed)) {
      let tail = segment.trim();
      // Keep prompts readable even for an entire paragraph without punctuation.
      while (tail) {
        let end = tail.length;
        if (end > 380) {
          const head = tail.slice(0, 380);
          const cut = Math.max(head.lastIndexOf('; '), head.lastIndexOf(', '), head.lastIndexOf(' — '));
          end = cut > 150 ? cut + 1 : Math.max(100, head.lastIndexOf(' '));
          if (/[\uD800-\uDBFF]$/.test(head.slice(0, end))) end--;
        }
        const fact = tail.slice(0, end).trim();
        tail = tail.slice(end).trim();
        const key = normalize(fact);
        if (!seen.has(key) && /[\p{L}\p{N}]/u.test(fact)) {
          seen.add(key);
          items.push(fact);
        }
      }
    }
  }
  return items;
}

const ignore = new Set(
  'there these those their they that this which them have were will would into when than been every most many some could such each from what with about where then often also using other through while over both under after first between above because called before very makes becoming when these those more must your during then are can its for the was how who and an our all had any has not but you one other two only for from deze eine einer eines sind diese ist der das die und dem den ein üçün olan ilə daha kimi üzrə onun olan bir'.split(
    ' '
  )
);
const words = (s) => [...s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}’'-]*(?:[.,]\d+)?/gu)];
const unsuitable =
  /^(?:it|this|that|there|they|he|she|these|those|we|you|its|one|here|such|which|a few|many|some|both|another|each|what|when|who|how)\b/i;
const punct = (s) => s.replace(/[.;!?]+$/u, '').trim();
const definition =
  /^(.{1,68}?)(?:\s+((?:is|are) (?:defined as|known as|called)|is|are|means|refers to|describes|denotes|ist|sind)\s+|\s*([:：–—])\s*|\s+(-)\s+)(.{3,})$/iu;
const planetMatch = /^(Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune)\b/i;
function makeCard(fact, frequency, used) {
  const parts = words(fact);
  if (parts.length < 2 && !/[\u3040-\u30ff\u3400-\u9fff]{4}/u.test(fact)) return;
  const def = fact.match(definition);
  if (
    def &&
    !unsuitable.test(def[1]) &&
    words(def[1]).length <= 7 &&
    !/[,;!?]/.test(def[1]) &&
    !/^\d+$/.test(def[1])
  ) {
    const [, term, verb, , , body] = def;
    const tail = punct(body);
    if (tail && !normalize(body).includes(normalize(term)) && !/^\d{1,2}(\s|$)/.test(term)) {
      let question = '',
        answer = term;
      if (!verb) question = 'Which term matches this definition?\n' + tail;
      else if (/^(ist|sind)$/i.test(verb)) question = '_____ ' + verb + ' ' + body;
      else if (planetMatch.test(term) && /^is$/i.test(verb)) {
        const match = tail.match(/^the (\w+(?:-\w+)?) planet (.+)$/i);
        question = 'Which planet is ' + (match ? 'the ' + match[1] + ' ' + match[2] : tail) + '?';
      } else if (/^(is|are) (called|known as)$/i.test(verb)) {
        question = term + ' ' + verb + ' _____.';
        answer = tail;
      } else if (/^(is|are)$/i.test(verb) && /^the (?:capital|largest city) of /i.test(tail)) {
        question = 'What is ' + tail + '?';
      } else if (/^the (?:capital|largest city) of /i.test(term)) {
        question = 'What is ' + term.charAt(0).toLowerCase() + term.slice(1) + '?';
        answer = tail;
      } else {
        question = '_____ ' + verb + ' ' + body;
      }
      const note =
        !verb || /^(is|are|means|refers to|denotes|ist|sind)$/i.test(verb) ? term + ' — ' + tail : fact;
      return { question, answer, fact, note, weight: 5 };
    }
  }
  if (
    planetMatch.test(fact) &&
    parts.length >= 4 &&
    !/[?]$/.test(fact) &&
    !fact.match(/^\w+\s+(and|or)\s/i)
  ) {
    const verb = parts[1][0];
    if (
      /^(?:has|spins|orbits|rotates|contains|holds|takes|lies|reaches|reflects|appears|features|travels|completes|gets|experiences|moves|hosts)$/i.test(
        verb
      )
    ) {
      return {
        question: 'Which planet ' + punct(fact.slice(parts[1].index)) + '?',
        answer: parts[0][0],
        fact,
        weight: 4,
      };
    }
  }
  let choices = parts.filter((m) => !ignore.has(normalize(m[0])) && m[0].length >= 2);
  if (!choices.length && parts.length >= 2) choices = parts;
  const rate = ([v]) => {
    const k = normalize(v);
    return (
      Math.min(k.length, 11) +
      (k.length > 3 && /^\p{Lu}/u.test(v) ? 2 : 0) +
      (/\p{N}/u.test(v) ? 9 : 0) +
      Math.min(frequency.get(k) || 0, 5) -
      (used.has(k) ? 10 : 0)
    );
  };
  choices.sort((a, b) => rate(b) - rate(a));
  let answer = choices[0]?.[0];
  if (parts.length === 1 && parts[0][0].length > 3) answer = Array.from(parts[0][0]).slice(0, 2).join('');
  if (!answer) return;
  const escaped = answer.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  const missing =
    parts.length === 1
      ? fact.replaceAll(answer, '_____')
      : fact.replace(new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'giu'), '_____');
  if (missing === fact || !/[\p{L}\p{N}]/u.test(missing)) return;
  return { question: missing, answer, fact, weight: parts.length >= 5 ? 2 : 1 };
}

export function generate(text, title = '', url = '') {
  text = clean(text);
  if (text.length > LIMIT) throw Error('Select up to 12,000 characters for one set.');
  const facts = passages(text);
  const freq = new Map(),
    used = new Set(),
    prompts = new Set(),
    drafts = [];
  for (const word of words(text)) {
    const key = normalize(word[0]);
    freq.set(key, 1 + (freq.get(key) || 0));
  }
  for (const [index, fact] of facts.entries()) {
    const draft = makeCard(fact, freq, used);
    if (!draft || prompts.has(normalize(draft.question))) continue;
    prompts.add(normalize(draft.question));
    used.add(normalize(draft.answer));
    drafts.push({ ...draft, index });
  }
  if (!drafts.length) throw Error('Choose a sentence or a term and its definition to make a set.');
  const ranked = drafts.sort((a, b) => b.weight - a.weight || a.index - b.index);
  const inOrder = (a, b) => a.index - b.index;
  const notes = ranked
    .slice(0, 8)
    .sort(inOrder)
    .map((d) => d.note || d.fact)
    .join('\n');
  const cards = ranked
    .slice(0, MAX_CARDS)
    .sort(inOrder)
    .map(({ question, answer, fact }) => ({ question, answer, fact }));
  const label =
    clean(title).replace(/\s+/gu, ' ') ||
    (facts[0].length <= 80 ? punct(facts[0]) : facts[0].slice(0, 75).replace(/\s+\S*$/u, '') + '…');
  return { id: crypto.randomUUID(), title: label.slice(0, 150), text, url: publicUrl(url), cards, notes };
}

export function shuffle(values) {
  const a = values.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function questions(cards) {
  return shuffle(cards).map((card) => {
    const others = new Map();
    for (const { answer } of cards) {
      const k = normalize(answer);
      if (k && k !== normalize(card.answer) && !normalize(card.question).includes(k)) others.set(k, answer);
    }
    const distractors = shuffle([...others.values()]).slice(0, 3);
    return {
      ...card,
      choices:
        distractors.length && [card.answer, ...distractors].every((a) => a.length < 130)
          ? shuffle([card.answer, ...distractors])
          : [],
    };
  });
}
export function notesText(set) {
  return (
    set.notes
      .split('\n')
      .filter(Boolean)
      .map((line) => '• ' + line.trim())
      .join('\n') + (set.url ? '\n\nSource: ' + set.url : '')
  );
}
export function markdown(set) {
  return (
    '# ' +
    set.title +
    '\n\n## Revision notes\n\n' +
    notesText(set) +
    '\n\n## Flashcards\n\n' +
    set.cards
      .map((c, i) => i + 1 + '. ' + c.question.replaceAll('\n', ' ') + '\n   Answer: ' + c.answer)
      .join('\n\n') +
    '\n'
  );
}
