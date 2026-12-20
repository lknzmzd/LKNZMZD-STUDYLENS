// Extension-only handoff. Only a random, short-lived handle goes in the URL.
const lifetime = 120000;
const prefix = 'handoff-';
export async function openPage(set, online, api = chrome) {
  const local = api.runtime.getURL('webpage.html');
  if (!set) return api.tabs.create({ url: online || local });
  const { session } = api.storage;
  const now = Date.now();
  const prior = await session.get(null);
  const old = Object.keys(prior).filter((k) => k.startsWith(prefix) && now - prior[k].at >= lifetime);
  if (old.length) await session.remove(old);
  const key = prefix + crypto.randomUUID();
  await session.set({ [key]: { set, at: now } });
  try {
    await api.tabs.create({ url: local + '#' + key });
  } catch (err) {
    await session.remove(key);
    throw err;
  }
}

export async function takePage(key, api = chrome) {
  if (!/^handoff-[a-f0-9-]{36}$/.test(key)) return;
  const { session } = api.storage;
  const entry = (await session.get(key))[key];
  await session.remove(key);
  if (entry?.set?.cards?.length && Date.now() - entry.at < lifetime) return entry.set;
}
