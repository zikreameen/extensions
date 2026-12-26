import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { streamChat, type ChatMessage } from './api';

export const VIEW_ID = 'zikriyonai.chat';
export const SECRET_KEY = 'zikriyonai.apiKey';

type WebviewMessage =
  | { type: 'ready' }
  | { type: 'ask'; messages: ChatMessage[] }
  | { type: 'stop' }
  | { type: 'setKey' }
  | { type: 'openExternal'; url: string }
  | { type: 'insert'; text: string }
  | { type: 'insertReplace'; text: string };

export class ChatViewProvider implements vscode.WebviewViewProvider {
  private view?: vscode.WebviewView;
  private abort?: AbortController;
  private pending: ChatMessage[][] = [];

  constructor(private readonly context: vscode.ExtensionContext) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    view.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.context.extensionUri],
    };
    view.webview.html = this.getHtml(view.webview);
    view.webview.onDidReceiveMessage((msg: WebviewMessage) => {
      void this.onMessage(msg);
    });
  }

  private getHtml(webview: vscode.Webview): string {
    const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    const htmlPath = path.join(media.fsPath, 'chat.html');
    const nonce = randomNonce();
    const chatCss = webview.asWebviewUri(vscode.Uri.joinPath(media, 'chat.css')).toString();
    const chatJs = webview.asWebviewUri(vscode.Uri.joinPath(media, 'chat.js')).toString();
    const logo = webview.asWebviewUri(vscode.Uri.joinPath(media, 'icon.png')).toString();
    return fs
      .readFileSync(htmlPath, 'utf8')
      .replace(/{{nonce}}/g, nonce)
      .replace(/{{cspSource}}/g, webview.cspSource)
      .replace(/{{chatCss}}/g, chatCss)
      .replace(/{{chatJs}}/g, chatJs)
      .replace(/{{logo}}/g, logo);
  }

  private async post(msg: unknown) {
    await this.view?.webview.postMessage(msg);
  }

  private async onMessage(msg: WebviewMessage) {
    switch (msg.type) {
      case 'ready': {
        const hasKey = Boolean(await this.context.secrets.get(SECRET_KEY));
        await this.post({
          type: 'state',
          hasKey,
          model: vscode.workspace.getConfiguration('zikriyonai').get<string>('model') ?? 'zikriyonai-7b',
        });
        // pending prompts (from editor context-menu commands) ab bhejo
        while (this.pending.length) {
          const messages = this.pending.shift();
          if (messages) await this.post({ type: 'ask', messages });
        }
        return;
      }
      case 'setKey': {
        await vscode.commands.executeCommand('zikriyonai.setApiKey');
        return;
      }
      case 'openExternal': {
        if (msg.url) await vscode.env.openExternal(vscode.Uri.parse(msg.url));
        return;
      }
      case 'insert':
      case 'insertReplace': {
        await insertAtCursor(msg.text, msg.type === 'insertReplace');
        return;
      }
      case 'stop': {
        this.abort?.abort();
        return;
      }
      case 'ask': {
        await this.runAsk(msg.messages);
        return;
      }
    }
  }

  private async runAsk(messages: ChatMessage[]) {
    const apiKey = await this.context.secrets.get(SECRET_KEY);
    if (!apiKey) {
      await this.post({ type: 'error', message: 'API key set nahi hai — "Set API Key" dabayein ya ZikriyonAI: Set API Key command chalayein.' });
      return;
    }
    const cfg = vscode.workspace.getConfiguration('zikriyonai');
    const baseUrl = cfg.get<string>('baseUrl') ?? 'https://api.zikriyonai.zeaipc.in/v1';
    const model = cfg.get<string>('model') ?? 'zikriyonai-7b';
    const temperature = cfg.get<number>('temperature');
    const maxTokens = cfg.get<number>('maxTokens');

    this.abort?.abort();
    this.abort = new AbortController();
    await this.post({ type: 'started' });

    try {
      await streamChat(
        { baseUrl, apiKey, model, messages, temperature, maxTokens, signal: this.abort.signal },
        (delta) => {
          void this.post({ type: 'delta', text: delta });
        },
      );
      await this.post({ type: 'done' });
    } catch (err) {
      const e = err as Error;
      if (e && e.name === 'AbortError') {
        await this.post({ type: 'done', stopped: true });
      } else {
        await this.post({ type: 'error', message: e?.message ?? String(err) });
      }
    } finally {
      this.abort = undefined;
    }
  }

  /** Editor context menu se aayi request: view kholo aur prompt bhejo. */
  async askFromCommand(messages: ChatMessage[]) {
    if (this.view) {
      await vscode.commands.executeCommand(`${VIEW_ID}.focus`);
      await this.post({ type: 'ask', messages });
    } else {
      this.pending.push(messages);
      await vscode.commands.executeCommand(`${VIEW_ID}.focus`);
    }
  }
}

async function insertAtCursor(text: string, replaceSelection: boolean) {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    const doc = await vscode.workspace.openTextDocument({ content: text, language: 'markdown' });
    await vscode.window.showTextDocument(doc, { preview: false });
    return;
  }
  await editor.edit((builder) => {
    if (replaceSelection) {
      builder.replace(editor.selection, text);
    } else {
      builder.insert(editor.selection.active, text);
    }
  });
}

function randomNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 32; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}
