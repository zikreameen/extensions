# ZikriyonAI — AI Coding Assistant (VS Code Extension)

**ZikriyonAI** by [ZEAIPC](https://zikriyonai.zeaipc.in) brings an AI coding assistant right into VS Code: chat in the sidebar, explain/fix/optimize/document any selection from the right-click menu.

## Features

- **Sidebar chat panel** — streaming answers (SSE), Stop button, markdown + code blocks with **Copy** and **Insert at Cursor**, Clear Chat.
- **Editor right-click menu** (when code is selected):
  - `ZikriyonAI: Explain Selection`
  - `ZikriyonAI: Fix / Debug Selection`
  - `ZikriyonAI: Optimize & Clean Code`
  - `ZikriyonAI: Add Comments / Docstrings`
- **Secure API key storage** — key is saved in VS Code's SecretStorage (`ZikriyonAI: Set API Key`), never written to settings files.
- **Language-aware answers** — English, Hindi, Hinglish or auto.

## Setup

1. Install the extension (`.vsix` → **Extensions → … → Install from VSIX…**).
2. Get an API key at <https://zikriyonai.zeaipc.in/keys>.
3. Run **`ZikriyonAI: Set API Key`** from the Command Palette (or click **Set API Key** in the chat panel banner).
4. Open the **ZikriyonAI** icon in the activity bar and start chatting.

![ZikriyonAI chat panel](media/icon.png)

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `zikriyonai.baseUrl` | `https://api.zikriyonai.zeaipc.in/v1` | API base URL (OpenAI-compatible `/chat/completions`) |
| `zikriyonai.model` | `zikriyonai-7b` | Model name |
| `zikriyonai.temperature` | `0.4` | Sampling temperature |
| `zikriyonai.maxTokens` | `2048` | Max tokens per reply |
| `zikriyonai.replyLanguage` | `auto` | `auto` · `english` · `hinglish` · `hindi` |

## Commands

| Command | What it does |
| --- | --- |
| `ZikriyonAI: Set API Key` | Save your `sk-arc-…` key securely |
| `ZikriyonAI: Clear API Key` | Remove the saved key |
| `ZikriyonAI: Open Chat` | Focus the chat panel |
| `ZikriyonAI: Explain Selection` | Explain the selected code |
| `ZikriyonAI: Fix / Debug Selection` | Find and fix bugs in the selection |
| `ZikriyonAI: Optimize & Clean Code` | Refactor for readability & performance |
| `ZikriyonAI: Add Comments / Docstrings` | Document the selection |

## Build from source

```bash
npm install
npm run compile
npx @vscode/vsce package
```

This produces `zikriyonai-0.1.0.vsix`.

## Links

- Website: <https://zikriyonai.zeaipc.in>
- API keys: <https://zikriyonai.zeaipc.in/keys>
- Source: <https://github.com/zikreameen/extensions>

## License

MIT © Zikr-e-Ameen Innovations & Programming Corporation (ZEAIPC)
