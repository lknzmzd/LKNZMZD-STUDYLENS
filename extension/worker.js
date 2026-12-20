import { LIMIT, publicUrl } from './core.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() =>
    chrome.contextMenus.create({
      id: 'study',
      title: 'Study selection with StudyLens',
      contexts: ['selection'],
      documentUrlPatterns: ['https://*/*', 'http://*/*'],
    })
  );
});
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' }).catch(() => {});

async function capture(tab, selection) {
  const key = 'capture:' + tab.windowId;
  const item = { nonce: crypto.randomUUID() };
  try {
    let text = selection?.selectionText;
    if (selection?.editable) throw Error('Copy the text and use New set to paste it here.');
    if (text === undefined) {
      const [injection] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (max) => {
          const el = document.activeElement;
          if (
            !['https:', 'http:'].includes(location.protocol) ||
            el?.matches('input,textarea') ||
            el?.isContentEditable
          )
            return '';
          return (
            getSelection()
              ?.toString()
              .slice(0, max + 1) || ''
          );
        },
        args: [LIMIT],
      });
      text = injection.result;
    }
    text = (text || '').trim();
    if (text.length > LIMIT) throw Error('Choose a shorter selection, up to 12,000 characters.');
    if (text)
      Object.assign(item, {
        text,
        title: (tab.title || '').slice(0, 150),
        url: publicUrl(selection?.frameUrl || selection?.pageUrl || tab.url),
      });
  } catch (e) {
    item.error = /^(Choose a shorter|Copy the text)/.test(e.message)
      ? e.message
      : 'Select text on a regular web page, or paste it into New set.';
  }
  await chrome.storage.session.set({ [key]: item });
}
function showPanel(tab, info) {
  // Opening the panel must remain in the gesture handler.
  chrome.sidePanel.open({ windowId: tab.windowId }).catch(console.warn);
  capture(tab, info).catch(console.warn);
}
chrome.action.onClicked.addListener((tab) => showPanel(tab));
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'study') showPanel(tab, info);
});
chrome.windows.onRemoved.addListener((id) =>
  chrome.storage.session.remove(['capture:' + id, 'draft:' + id])
);
