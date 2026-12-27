export type ChatRole = 'system' | 'user' | 'assistant';

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type StreamOptions = {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
};

export class ZikriyonApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ZikriyonApiError';
  }
}

export function normalizeBaseUrl(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

/** Streams /chat/completions (SSE) and calls onDelta for every text chunk. */
export async function streamChat(opts: StreamOptions, onDelta: (text: string) => void): Promise<void> {
  const url = `${normalizeBaseUrl(opts.baseUrl)}/chat/completions`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${opts.apiKey}`,
      },
      body: JSON.stringify({
        model: opts.model,
        messages: opts.messages,
        stream: true,
        ...(typeof opts.temperature === 'number' ? { temperature: opts.temperature } : {}),
        ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
      }),
      signal: opts.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err;
    throw new Error(`ZikriyonAI server se connect nahi ho paya — internet/API URL check karein. (${String(err)})`);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const text = await res.text();
      try {
        const j = JSON.parse(text) as { error?: string | { message?: string }; message?: string };
        const m = typeof j.error === 'string' ? j.error : j.error?.message ?? j.message;
        if (m) message = m;
      } catch {
        if (text) message = text.slice(0, 300);
      }
    } catch {
      /* ignore */
    }
    if (res.status === 401) message = `Invalid API key — "ZikriyonAI: Set API Key" se sahi key daalein. (${message})`;
    throw new ZikriyonApiError(res.status, message);
  }

  if (!res.body) throw new Error('Empty response from ZikriyonAI');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';
    for (const part of parts) {
      for (const line of part.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const chunk = JSON.parse(payload) as {
            choices?: { delta?: { content?: string }; message?: { content?: string } }[];
          };
          const delta = chunk.choices?.[0]?.delta?.content ?? chunk.choices?.[0]?.message?.content ?? '';
          if (delta) onDelta(delta);
        } catch {
          /* keep-alive / partial frame */
        }
      }
    }
  }
}
