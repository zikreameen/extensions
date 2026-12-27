/* ZikriyonAI — background service worker (Chrome / Edge / Brave / Firefox MV3) */
const api = globalThis.browser ?? globalThis.chrome;

const MENUS = [
  { id: 'zik-explain', title: 'ZikriyonAI: Explain in Hinglish', action: 'explain' },
  { id: 'zik-summarize', title: 'ZikriyonAI: Summarize Selection', action: 'summarize' },
  { id: 'zik-translate', title: 'ZikriyonAI: Translate (Hindi ↔ English)', action: 'translate' },
];

function createMenus() {
  try {
    api.contextMenus.removeAll(() => {
      for (const m of MENUS) {
        api.contextMenus.create({ id: m.id, title: m.title, contexts: ['selection'] });
      }
    });
  } catch (e) {
    console.warn('[ZikriyonAI] menu create failed', e);
  }
}

api.runtime.onInstalled.addListener(createMenus);
api.runtime.onStartup.addListener(createMenus);

api.contextMenus.onClicked.addListener(async (info) => {
  const menu = MENUS.find((m) => m.id === info.menuId);
  if (!menu) return;
  const text = (info.selectionText || '').trim();
  if (!text) return;
  try {
    await api.storage.local.set({ pendingAction: { action: menu.action, text, ts: Date.now() } });
  } catch (e) {
    console.warn('[ZikriyonAI] storage failed', e);
  }
  await openPopup();
});

async function openPopup() {
  try {
    if (api.action && typeof api.action.openPopup === 'function') {
      await api.action.openPopup();
      return;
    }
  } catch (e) {
    /* fall through to window */
  }
  try {
    await api.windows.create({
      url: api.runtime.getURL('popup.html?pending=1'),
      type: 'popup',
      width: 420,
      height: 640,
    });
  } catch (e) {
    console.warn('[ZikriyonAI] could not open popup', e);
  }
}
