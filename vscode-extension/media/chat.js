/* ZikriyonAI chat webview */
// @ts-nocheck
(function () {
  const vscode = acquireVsCodeApi();
  const messagesEl = document.getElementById('messages');
  const input = document.getElementById('input');
  const sendBtn = document.getElementById('sendBtn');
  const stopBtn = document.getElementById('stopBtn');
  const clearBtn = document.getElementById('clearBtn');
  const statusEl = document.getElementById('status');
  const keyBanner = document.getElementById('keyBanner');
  const setKeyBtn = document.getElementById('setKeyBtn');
  const getKeyLink = document.getElementById('getKeyLink');
  const modelName = document.getElementById('modelName');

  /** @type {{role:'user'|'assistant', content:string}[]} */
  let history = [];
  let streaming = false;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function inlineMd(s) {
    return esc(s)
      .replace(/`([^`]+)`/g, '<code class="inline">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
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
          '</span><div class="code-actions">' +
          '<button class="code-btn" data-copy="' + id + '">Copy</button>' +
          '<button class="code-btn" data-insert="' + id + '">Insert at Cursor</button>' +
          '</div></div><pre><code id="' + id + '">' + esc(code) + '</code></pre></div>';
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
          if (!line.trim()) { continue; }
          html += '<p>' + inlineMd(line) + '</p>';
        }
        if (listOpen) html += '</ul>';
      }
    }
    return html;
  }

  function addMessage(role, content) {
    const wrap = document.createElement('div');
    wrap.className = 'msg ' + role;
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    if (role === 'user') bubble.textContent = content;
    else bubble.innerHTML = renderMarkdown(content);
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return bubble;
  }

  function setStreaming(on) {
    streaming = on;
    sendBtn.disabled = on;
    stopBtn.classList.toggle('hidden', !on);
    statusEl.textContent = on ? 'ZikriyonAI soch raha hai…' : 'Ready';
  }

  function send() {
    const text = input.value.trim();
    if (!text || streaming) return;
    input.value = '';
    history.push({ role: 'user', content: text });
    addMessage('user', text);
    const bubble = addMessage('assistant', '');
    let acc = '';
    const assistantIndex = history.length;
    history.push({ role: 'assistant', content: '' });

    const onDelta = (t) => {
      acc += t;
      history[assistantIndex].content = acc;
      bubble.innerHTML = renderMarkdown(acc);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    };
    window.__zikOnDelta = onDelta;
    setStreaming(true);
    vscode.postMessage({ type: 'ask', messages: history.slice() });
  }

  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });
  stopBtn.addEventListener('click', () => vscode.postMessage({ type: 'stop' }));
  clearBtn.addEventListener('click', () => {
    history = [];
    messagesEl.innerHTML = '';
    showEmpty();
    statusEl.textContent = 'Ready';
  });
  setKeyBtn.addEventListener('click', () => vscode.postMessage({ type: 'setKey' }));
  getKeyLink.addEventListener('click', (e) => {
    e.preventDefault();
    vscode.postMessage({ type: 'openExternal', url: 'https://zikriyonai.zeaipc.in/keys' });
  });

  messagesEl.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.getAttribute) return;
    const copyId = t.getAttribute('data-copy');
    if (copyId) {
      const el = document.getElementById(copyId);
      if (el) navigator.clipboard.writeText(el.textContent || '');
      t.textContent = 'Copied';
      setTimeout(() => (t.textContent = 'Copy'), 1200);
      return;
    }
    const insertId = t.getAttribute('data-insert');
    if (insertId) {
      const el = document.getElementById(insertId);
      if (el) vscode.postMessage({ type: 'insert', text: el.textContent || '' });
    }
  });

  function showEmpty() {
    if (messagesEl.children.length === 0) {
      messagesEl.innerHTML =
        '<div class="empty">ZikriyonAI se kuch bhi poocho — code explain, fix, optimize ya naya code likhwao.</div>';
    }
  }

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || !msg.type) return;
    if (msg.type === 'state') {
      keyBanner.classList.toggle('hidden', Boolean(msg.hasKey));
      if (msg.model) modelName.textContent = msg.model;
      return;
    }
    if (msg.type === 'started') {
      setStreaming(true);
      return;
    }
    if (msg.type === 'delta') {
      if (typeof window.__zikOnDelta === 'function') window.__zikOnDelta(msg.text || '');
      return;
    }
    if (msg.type === 'done') {
      setStreaming(false);
      return;
    }
    if (msg.type === 'error') {
      setStreaming(false);
      const bubble = messagesEl.querySelector('.msg.assistant:last-child .bubble');
      if (bubble) bubble.innerHTML += '<p class="err">' + esc(msg.message || 'Error') + '</p>';
      else addMessage('assistant', '').innerHTML = '<p class="err">' + esc(msg.message || 'Error') + '</p>';
      statusEl.textContent = 'Error';
      return;
    }
  });

  showEmpty();
  vscode.postMessage({ type: 'ready' });
})();
