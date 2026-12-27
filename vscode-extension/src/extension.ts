import * as vscode from 'vscode';
import { ChatViewProvider, SECRET_KEY, VIEW_ID } from './chatView';
import type { ChatMessage } from './api';

const GET_KEY_URL = 'https://zikriyonai.zeaipc.in/keys';

export function activate(context: vscode.ExtensionContext) {
  const provider = new ChatViewProvider(context);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(VIEW_ID, provider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('zikriyonai.setApiKey', async () => {
      const value = await vscode.window.showInputBox({
        title: 'ZikriyonAI API key',
        prompt: 'Apni ZikriyonAI API key daalein (sk-arc-...)',
        password: true,
        ignoreFocusOut: true,
        placeHolder: 'sk-arc-...',
        validateInput: (v) => (v && v.trim().length >= 8 ? undefined : 'Key thodi chhoti lag rahi hai'),
      });
      if (!value) return;
      await context.secrets.store(SECRET_KEY, value.trim());
      vscode.window.showInformationMessage('ZikriyonAI API key save ho gayi.');
      await refreshState(provider, context);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('zikriyonai.clearApiKey', async () => {
      await context.secrets.delete(SECRET_KEY);
      vscode.window.showInformationMessage('ZikriyonAI API key hata di gayi.');
      await refreshState(provider, context);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('zikriyonai.openChat', async () => {
      await vscode.commands.executeCommand(`${VIEW_ID}.focus`);
    }),
  );

  // -------- right-click editor commands --------
  const selectionCommands: { id: string; prompt: (code: string, lang: string) => string; title: string }[] = [
    {
      id: 'zikriyonai.explainSelection',
      title: 'Explain selection',
      prompt: (code, lang) => `Explain the following ${lang} code clearly. Keep it concise and point-wise.\n\n\`\`\`${lang}\n${code}\n\`\`\``,
    },
    {
      id: 'zikriyonai.fixSelection',
      title: 'Fix / Debug selection',
      prompt: (code, lang) =>
        `Find bugs, errors and edge cases in the following ${lang} code. Give the corrected code and a short list of what was wrong.\n\n\`\`\`${lang}\n${code}\n\`\`\``,
    },
    {
      id: 'zikriyonai.optimizeSelection',
      title: 'Optimize & clean code',
      prompt: (code, lang) =>
        `Optimize and clean up the following ${lang} code (readability, performance, best practices). Return the improved code and a short summary.\n\n\`\`\`${lang}\n${code}\n\`\`\``,
    },
    {
      id: 'zikriyonai.commentSelection',
      title: 'Add comments / docstrings',
      prompt: (code, lang) =>
        `Add helpful comments and docstrings to the following ${lang} code. Return the commented code only.\n\n\`\`\`${lang}\n${code}\n\`\`\``,
    },
  ];

  for (const cmd of selectionCommands) {
    context.subscriptions.push(
      vscode.commands.registerCommand(cmd.id, async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.selection.isEmpty) {
          vscode.window.showInformationMessage('Pehle code select karein.');
          return;
        }
        const code = editor.document.getText(editor.selection);
        const lang = editor.document.languageId || 'text';
        const messages: ChatMessage[] = [
          { role: 'system', content: systemPrompt() },
          { role: 'user', content: cmd.prompt(code, lang) },
        ];
        await provider.askFromCommand(messages);
      }),
    );
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('zikriyonai.getApiKey', async () => {
      await vscode.env.openExternal(vscode.Uri.parse(GET_KEY_URL));
    }),
  );
}

async function refreshState(provider: ChatViewProvider, context: vscode.ExtensionContext) {
  void provider;
  void context;
}

function systemPrompt(): string {
  const lang = vscode.workspace.getConfiguration('zikriyonai').get<string>('replyLanguage') ?? 'auto';
  const langLine =
    lang === 'hindi'
      ? 'Always answer in Hindi (Devanagari script).'
      : lang === 'hinglish'
        ? 'Always answer in Hinglish (Hindi written in Latin letters).'
        : lang === 'english'
          ? 'Always answer in English.'
          : 'Answer in the same language the user writes in.';
  return `You are ZikriyonAI, an expert coding assistant. Be precise and practical. ${langLine} Prefer clean, runnable code examples in fenced code blocks.`;
}

export function deactivate() {
  /* nothing to clean up */
}
