# ZikriyonAI — Extensions

Official extensions for [ZikriyonAI](https://zikriyonai.zeaipc.in) by ZEAIPC.

| Folder | What it is |
| --- | --- |
| [`vscode-extension/`](vscode-extension) | **VS Code extension** — sidebar chat, right-click Explain / Fix / Optimize / Comment |
| [`browser-extension/`](browser-extension) | **Browser extension (Manifest V3)** — popup chat, page summarize, selection actions (Chrome, Edge, Brave, Ulaa, Firefox) |

## Quick start

### VS Code extension
1. Get an API key: <https://zikriyonai.zeaipc.in/keys>
2. Install `vscode-extension/zikriyonai.vsix` (**Extensions → … → Install from VSIX…**) or build it:
   ```bash
   cd vscode-extension
   npm install && npm run compile && npx @vscode/vsce package
   ```
3. Command Palette → **ZikriyonAI: Set API Key**.

### Browser extension
1. Get an API key: <https://zikriyonai.zeaipc.in/keys>
2. Chrome / Edge / Brave / Ulaa → `chrome://extensions` (Ulaa: `ulaa://extensions`) → **Developer mode** → **Load unpacked** → `browser-extension/`
   Firefox → `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** → `browser-extension/manifest.firefox.json`
3. Open the popup → gear icon → paste the key → **Save settings**.

Store-ready zips live in `browser-extension/`: `zikriyonai-chrome-edge.zip`, `zikriyonai-ulaa.zip`, `zikriyonai-firefox.zip`.

## Links

- Website: <https://zikriyonai.zeaipc.in>
- API keys: <https://zikriyonai.zeaipc.in/keys>
- API: `https://api.zikriyonai.zeaipc.in/v1` · default model `zikriyonai-7b`

## License

MIT © Zikr-e-Ameen Innovations & Programming Corporation (ZEAIPC)
