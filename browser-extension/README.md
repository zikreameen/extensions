# ZikriyonAI — Browser Extension (Manifest V3)

AI assistant in your browser: chat in the toolbar popup, summarize any page, and explain / summarize / translate any selected text from the right-click menu.

Works on **Chrome, Edge, Brave, Ulaa and Firefox**.

## Features

- **Toolbar popup chat** — compact dark/light UI, SSE streaming, **Stop**, **Copy reply**, **Clear chat**
- **Summarize this page** — reads the visible text of the active tab and summarizes it
- **Right-click context menu** (on any selected text):
  - `ZikriyonAI: Explain in Hinglish`
  - `ZikriyonAI: Summarize Selection`
  - `ZikriyonAI: Translate (Hindi ↔ English)`
- **Reply language selector** — Auto / Hinglish / Hindi / Urdu / English
- **Settings** (gear icon in the popup): API key, base URL, model — saved in `chrome.storage.local`
- Minimal permissions: `activeTab`, `contextMenus`, `storage`, `scripting` + host permission only for `https://api.zikriyonai.zeaipc.in/*`

## Setup

1. Get an API key at <https://zikriyonai.zeaipc.in/keys> (`sk-arc-…`).
2. Load the extension (see below).
3. Open the popup → gear icon → paste the key → **Save settings**.
4. Default API base URL: `https://api.zikriyonai.zeaipc.in/v1` · default model: `zikriyonai-7b`.

## Load unpacked (development)

### Chrome / Edge / Brave / Ulaa
1. Open the extensions page: `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`, **Ulaa: `ulaa://extensions`**).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select this `browser-extension/` folder.
4. Pin **ZikriyonAI** from the toolbar puzzle icon.

> **Ulaa** is Chromium-based (Zoho), so the same Chrome build works — use `zikriyonai-ulaa.zip` for a store-ready archive, or load unpacked directly. Ulaa can also install from the Chrome Web Store once the extension is published there.

### Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and pick `manifest.firefox.json`
   (for a permanent install, the Firefox zip uses this manifest as `manifest.json`).
3. If the API calls fail, open `about:addons` → ZikriyonAI → **Permissions** and allow access to `api.zikriyonai.zeaipc.in`.

## Store-ready packages

Two archives are included in this folder:

| File | Manifest | Store |
| --- | --- | --- |
| `zikriyonai-chrome-edge.zip` | `manifest.json` (service worker) | Chrome Web Store, Microsoft Edge Add-ons, Brave |
| `zikriyonai-ulaa.zip` | `manifest.json` (service worker — same build) | Ulaa (load unpacked / Chrome Web Store) |
| `zikriyonai-firefox.zip` | `manifest.json` (Firefox / gecko settings) | Firefox Add-ons (AMO) |

## Publish steps

### Microsoft Edge Add-ons (free)
1. Go to <https://partner.microsoft.com/dashboard/microsoftedge> → **New extension**.
2. Upload `zikriyonai-chrome-edge.zip`.
3. Fill in description, screenshots, privacy → Submit for review.

### Firefox Add-ons — AMO (free)
1. Go to <https://addons.mozilla.org/developers/> → **Submit a new add-on**.
2. Choose **On this site** (or "On your own") and upload `zikriyonai-firefox.zip`.
3. The manifest already carries `browser_specific_settings.gecko` (`zikriyonai@zeaipc.in`).

### Chrome Web Store (one-time $5 developer fee) — yehi Ulaa ke liye bhi publish hai
1. Go to <https://chrome.google.com/webstore/devconsole> → **New item**.
2. Upload `zikriyonai-chrome-edge.zip`.
3. Fill in store listing + privacy practices → Submit for review.

### Android par test karna ho (Chrome for Android extensions support nahi karta)
Chrome for Android extensions nahi chalata (`chrome://extensions` hi nahi hota). Phone par chalane ke liye:
1. **Lemur Browser** (Play Store) install karo — Chrome/Edge extensions support karta hai.
2. `zikriyonai.crx` ko phone me copy karo → Lemur → Extensions → **Import local extension (.crx)**.
3. Ya **Quetta / Yandex / Brave for Android** me (Chrome Web Store par publish hone ke baad) store se install karo.

PC/laptop par normal tarika: Chrome → `chrome://extensions` → Developer mode → **Load unpacked** → ye folder.

### Ulaa (Zoho, Chromium-based)
Ulaa ka apna koi extension store nahi hai — wo Chrome Web Store se hi extensions install karta hai.
Isliye **Chrome Web Store par publish hone ke baad Ulaa users bhi ek click me install kar sakte hain**:

1. Ulaa me <https://chromewebstore.google.com> kholo aur "ZikriyonAI" search karo (ya seedha store link kholo).
2. **Add to Ulaa** → **Add extension** dabao.
3. Toolbar ke puzzle icon → ZikriyonAI pin kar lo.

Testing ke liye (store par publish hone se pehle): `ulaa://extensions` → Developer mode ON → **Load unpacked** → `browser-extension/` folder.
`zikriyonai-ulaa.zip` wahi Chromium build hai — Chrome Web Store par upload ke liye `zikriyonai-chrome-edge.zip` use karo (dono same content).

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Chrome / Edge / Brave MV3 manifest |
| `manifest.firefox.json` | Firefox MV3 manifest (gecko settings) |
| `background.js` | Context menus + opening the popup |
| `popup.html` / `popup.css` / `popup.js` | Chat popup UI + streaming client |
| `icons/icon16.png`, `icon48.png`, `icon128.png` | Extension icons |

## Links

- Website: <https://zikriyonai.zeaipc.in>
- API keys: <https://zikriyonai.zeaipc.in/keys>
- Source: <https://github.com/zikreameen/extensions>

## License

MIT © Zikr-e-Ameen Innovations & Programming Corporation (ZEAIPC)
