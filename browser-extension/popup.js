/* ZikriyonAI — popup chat (Chrome / Edge / Brave / Firefox MV3) */
const api = globalThis.browser ?? globalThis.chrome;

const DEFAULTS = {
  baseUrl: 'https://api.zikriyonai.zeaipc.in/v1',
  model: 'zikriyonai-7b',
  language: 'auto',
  apiKey: '',
};

const el = (id) => document.getElementById(id);
const messagesEl = el('messages');
const input = el('input');
const sendBtn = el('sendBtn');
const stopBtn = el('stopBtn');
const clearBtn = el('clearBtn');
const settingsBtn = el('settingsBtn');
const settingsPanel = el('settingsPanel');
const apiKeyInput = el('apiKeyInput');
const baseUrlInput = el('baseUrlInput');
const modelInput = el('modelInput');
const saveSettings = el('saveSettings');
const saveNote = el('saveNote');
const langSelect = el('langSelect');
const themeBtn = el('themeBtn');
const summarizePageBtn = el('summarizePage');
const statusEl = el('status');
const modelName = el('modelName');
const getKeyLink = el('getKeyLink');

let settings = { ...DEFAULTS };
let history = [];
let abortCtl = null;
let streaming = false;

/* ---------------- storage ---------------- */
async function loadSettings() {
  const raw = await api.storage.local.get(['zikriyonai']);
  settings = { ...DEFAULTS, ...(raw.zikriyonai || {}) };
  apiKeyInput.value = settings.apiKey || '';
  baseUrlInput.value = settings.baseUrl || DEFAULTS.baseUrl;
  modelInput.value = settings.model || DEFAULTS.model;
  langSelect.value = settings.language || 'auto';
  modelName.textContent = settings.model || DEFAULTS.model;
  if (!settings.apiKey) {
    settingsPanel.classList.remove('hidden');
    statusEl.textContent = 'API key set karein';
  }
}

async function persistSettings() {
  await api.storage.local.set({ zikriyonai: settings });
}

/* ---------------- markdown ---------------- */
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function inlineMd(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code class="inline">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
}

function renderMarkdown(text) {
  const parts = String(text || '').split(/```/);
  let html = '';
  for (let i = 0; i < parts.length; i++) {
    const chunk = parts[i];
    if (i % 2 === 1) {
      const nl = chunk.indexOf('\n');
      const lang = nl >= 0 ? chunk.slice(0, nl).trim() : '';
      const code = nl >= 0 ? chunk.slice(nl + 1) : chunk;
      const id = 'c' + Math.random().toString(36).slice(2);
      html +=
        '<div class="code-block"><div class="code-head"><span>' +
        esc(lang || 'code') +
        '</span><button class="code-btn" data-copy="' + id + '">Copy</button></div><pre><code id="' +
        id + '">' + esc(code) + '</code></pre></div>';
    } else {
      const lines = chunk.split('\n');
      let listOpen = false;
      for (const raw of lines) {
        const line = raw.trimEnd();
        if (/^\s*[-*]\s+/.test(line)) {
          if (!listOpen) { html += '<ul>'; listOpen = true; }
          html += '<li>' + inlineMd(line.replace(/^\s*[-*]\s+/, '')) + '</li>';
          continue;
        }
        if (listOpen) { html += '</ul>'; listOpen = false; }
        if (!line.trim()) continue;
        if (/^#{1,4}\s+/.test(line)) {
          html += '<h3>' + inlineMd(line.replace(/^#{1,4}\s+/, '')) + '</h3>';
          continue;
        }
        html += '<p>' + inlineMd(line) + '</p>';
      }
      if (listOpen) html += '</ul>';
    }
  }
  return html;
}

/* ---------------- messages ---------------- */
function showEmpty() {
  if (messagesEl.children.length === 0) {
    messagesEl.innerHTML =
      '<div class="empty">ZikriyonAI se kuch bhi poocho — ya page/selection ko summarize, explain aur translate karwao.</div>';
  }
}

function clearEmpty() {
  const empty = messagesEl.querySelector('.empty');
  if (empty) empty.remove();
}

function addMessage(role, content) {
  clearEmpty();
  const wrap = document.createElement('div');
  wrap.className = 'msg ' + role;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  if (role === 'user') bubble.textContent = content;
  else bubble.innerHTML = renderMarkdown(content);
  wrap.appendChild(bubble);
  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return { wrap, bubble };
}

function setStreaming(on) {
  streaming = on;
  sendBtn.disabled = on;
  stopBtn.classList.toggle('hidden', !on);
  statusEl.textContent = on ? 'ZikriyonAI soch raha hai…' : 'Ready';
}

/* ---------------- API ---------------- */
function systemPrompt() {
  const map = {
    auto: 'Answer in the same language the user writes in.',
    hinglish: 'Always answer in Hinglish (Hindi written in Latin letters).',
    hindi: 'Always answer in Hindi (Devanagari script).',
    urdu: 'Always answer in Urdu (Nastaliq/Urdu script).',
    english: 'Always answer in English.',
  };
  return 'You are ZikriyonAI, a helpful, concise AI assistant. ' + (map[settings.language] || map.auto);
}

function normalizeBase(url) {
  return (url || DEFAULTS.baseUrl).trim().replace(/\/+$/, '');
}

async function ask(messages, { onDelta, signal }) {
  const res = await fetch(normalizeBase(settings.baseUrl) + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      Authorization: 'Bearer ' + settings.apiKey,
    },
    body: JSON.stringify({ model: settings.model || DEFAULTS.model, messages, stream: true }),
    signal,
  });

  if (!res.ok) {
    let msg = 'Request failed (' + res.status + ')';
    try {
      const text = await res.text();
      try {
        const j = JSON.parse(text);
        const m = typeof j.error === 'string' ? j.error : (j.error && j.error.message) || j.message;
        if (m) msg = m;
      } catch (e) {
        if (text) msg = text.slice(0, 300);
      }
    } catch (e) { /* ignore */ }
    if (res.status === 401) msg = 'Invalid API key — Settings me sahi key daalein. (' + msg + ')';
    throw new Error(msg);
  }
  if (!res.body) throw new Error('Empty response');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';
    for (const part of parts) {
      for (const line of part.split('\n')) {
        const t = line.trim();
        if (!t.startsWith('data:')) continue;
        const payload = t.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const j = JSON.parse(payload);
          const delta = (j.choices && j.choices[0] && ((j.choices[0].delta && j.choices[0].delta.content) || (j.choices[0].message && j.choices[0].message.content))) || '';
          if (delta) onDelta(delta);
        } catch (e) { /* ignore */ }
      }
    }
  }
}

/* ---------------- send flow ---------------- */
async function send(text) {
  const content = (text != null ? text : input.value).trim();
  if (!content || streaming) return;
  if (!settings.apiKey) {
    settingsPanel.classList.remove('hidden');
    statusEl.textContent = 'Pehle API key set karein';
    return;
  }
  if (text == null) input.value = '';

  addMessage('user', content);
  history.push({ role: 'user', content });

  const { wrap, bubble } = addMessage('assistant', '');
  const copyBtn = document.createElement('button');
  copyBtn.className = 'copy-reply';
  copyBtn.textContent = 'Copy reply';
  wrap.appendChild(copyBtn);

  const assistantMsg = { role: 'assistant', content: '' };
  history.push(assistantMsg);

  let acc = '';
  abortCtl = new AbortController();
  setStreaming(true);
  statusEl.textContent = 'ZikriyonAI soch raha hai…';

  try {
    await ask(
      [{ role: 'system', content: systemPrompt() }, ...history.slice(0, -1)],
      {
        signal: abortCtl.signal,
        onDelta: (t) => {
          acc += t;
          assistantMsg.content = acc;
          bubble.innerHTML = renderMarkdown(acc);
          messagesEl.scrollTop = messagesEl.scrollHeight;
        },
      },
    );
    setStreaming(false);
  } catch (err) {
    setStreaming(false);
    if (err && err.name === 'AbortError') {
      statusEl.textContent = 'Stopped';
    } else {
      bubble.innerHTML += '<p class="err">' + esc((err && err.message) || String(err)) + '</p>';
      statusEl.textContent = 'Error';
    }
  } finally {
    abortCtl = null;
  }

  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(assistantMsg.content || '');
    copyBtn.textContent = 'Copied';
    setTimeout(() => (copyBtn.textContent = 'Copy reply'), 1200);
  });
}

/* ---------------- page text (summarize this page) ---------------- */
async function getPageText() {
  const tabs = await api.tabs.query({ active: true, currentWindow: true });
  const tab = tabs && tabs[0];
  if (!tab || tab.id == null) return '';
  try {
    const results = await api.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const body = document.body ? document.body.innerText : '';
        return String(body).replace(/\s+/g, ' ').trim().slice(0, 6000);
      },
    });
    const first = Array.isArray(results) ? results[0] : results;
    return (first && first.result) || '';
  } catch (e) {
    return '';
  }
}

/* ---------------- context menu pending action ---------------- */
async function handlePending() {
  const raw = await api.storage.local.get(['pendingAction']);
  const pending = raw.pendingAction;
  if (!pending) return;
  await api.storage.local.remove('pendingAction');
  const text = String(pending.text || '').trim();
  if (!text) return;

  let prompt;
  if (pending.action === 'explain') {
    prompt = 'Explain the following text in simple Hinglish (Hindi written in Latin letters):\n\n' + text;
  } else if (pending.action === 'summarize') {
    prompt = 'Summarize the following text in 3-5 short bullet points:\n\n' + text;
  } else if (pending.action === 'translate') {
    prompt = 'Translate the following text. If it is Hindi, translate it to English; if it is English, translate it to Hindi. Keep the tone natural and return only the translation:\n\n' + text;
  } else {
    prompt = text;
  }
  await send(prompt);
}

/* ---------------- events ---------------- */
sendBtn.addEventListener('click', () => { void send(); });

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    void send();
  }
});

stopBtn.addEventListener('click', () => {
  if (abortCtl) abortCtl.abort();
});

clearBtn.addEventListener('click', () => {
  if (abortCtl) abortCtl.abort();
  history = [];
  messagesEl.innerHTML = '';
  showEmpty();
  setStreaming(false);
});

settingsBtn.addEventListener('click', () => settingsPanel.classList.toggle('hidden'));

themeBtn.addEventListener('click', () => {
  const cur = document.body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  document.body.setAttribute('data-theme', cur);
  void api.storage.local.set({ zikriyonaiTheme: cur });
});

langSelect.addEventListener('change', () => {
  settings.language = langSelect.value;
  void persistSettings();
});

saveSettings.addEventListener('click', async () => {
  settings.apiKey = apiKeyInput.value.trim();
  settings.baseUrl = baseUrlInput.value.trim() || DEFAULTS.baseUrl;
  settings.model = modelInput.value.trim() || DEFAULTS.model;
  settings.language = langSelect.value;
  await persistSettings();
  modelName.textContent = settings.model;
  saveNote.textContent = 'Saved ✔';
  setTimeout(() => (saveNote.textContent = ''), 1500);
  if (settings.apiKey) settingsPanel.classList.add('hidden');
});

getKeyLink.addEventListener('click', (e) => {
  e.preventDefault();
  void api.tabs.create({ url: 'https://zikriyonai.zeaipc.in/keys' });
});

summarizePageBtn.addEventListener('click', async () => {
  statusEl.textContent = 'Page padh raha hoon…';
  const pageText = await getPageText();
  if (!pageText) {
    statusEl.textContent = 'Is page ka text nahi mila';
    return;
  }
  await send('Summarize this page in 5 short bullet points:\n\n' + pageText);
});

messagesEl.addEventListener('click', (e) => {
  const t = e.target;
  if (!t || !t.getAttribute) return;
  const copyId = t.getAttribute('data-copy');
  if (copyId) {
    const codeEl = document.getElementById(copyId);
    if (codeEl) navigator.clipboard.writeText(codeEl.textContent || '');
    t.textContent = 'Copied';
    setTimeout(() => (t.textContent = 'Copy'), 1200);
  }
});

/* ---------------- init ---------------- */
(async function init() {
  const theme = await api.storage.local.get(['zikriyonaiTheme']);
  if (theme.zikriyonaiTheme) document.body.setAttribute('data-theme', theme.zikriyonaiTheme);
  await loadSettings();
  showEmpty();
  await handlePending();
})();
