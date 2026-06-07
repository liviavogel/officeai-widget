// widget.js — auf liviavogel.github.io/officeai-widget/widget.js hosten
(function () {
  const cfg = window.OFFICEAI_CONFIG || {};
  const configId = cfg.config_id;
  const welcome = cfg.welcome || 'Hallo! Wie kann ich Ihnen helfen?';
  const bottom = cfg.bottom || 24;
  const right = cfg.right || 16;

  if (!configId || configId === 'DEINE_CONFIG_ID') return;

  // Supabase Edge Function URL — deine URL einsetzen
  const API_URL = 'https://zccpcatyyxmpagqjkfrz.supabase.co/functions/v1/chatbot-handler';

  let history = [];
  let open = false;

  // ── STYLES ──
  const style = document.createElement('style');
  style.textContent = `
    #oai-btn {
      position: fixed;
      bottom: ${bottom}px;
      right: ${right}px;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: #111;
      border: 1px solid #2a2a2a;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      box-shadow: 0 4px 24px rgba(0,0,0,.35);
      transition: transform .2s ease;
    }
    #oai-btn:hover { transform: scale(1.08); }
    #oai-btn svg { width: 22px; height: 22px; }

    #oai-box {
      position: fixed;
      bottom: ${bottom + 64}px;
      right: ${right}px;
      width: 340px;
      max-width: calc(100vw - 32px);
      background: #0f0f0f;
      border: 1px solid #1e1e1e;
      border-radius: 16px;
      display: none;
      flex-direction: column;
      z-index: 9998;
      box-shadow: 0 8px 40px rgba(0,0,0,.5);
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif;
    }
    #oai-box.open { display: flex; }

    #oai-head {
      padding: 14px 16px;
      border-bottom: 1px solid #1a1a1a;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    #oai-head-title { font-size: 13px; font-weight: 700; color: #e8e8e8; }
    #oai-head-sub { font-size: 10px; color: #3a3a3a; margin-top: 1px; }
    #oai-close { background: none; border: none; color: #3a3a3a; cursor: pointer; font-size: 18px; line-height: 1; padding: 2px 4px; }
    #oai-close:hover { color: #e8e8e8; }

    #oai-msgs {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: 320px;
      min-height: 180px;
    }
    #oai-msgs::-webkit-scrollbar { width: 4px; }
    #oai-msgs::-webkit-scrollbar-track { background: transparent; }
    #oai-msgs::-webkit-scrollbar-thumb { background: #1e1e1e; border-radius: 2px; }

    .oai-msg {
      max-width: 80%;
      padding: 9px 13px;
      border-radius: 12px;
      font-size: 13px;
      line-height: 1.5;
    }
    .oai-msg.bot {
      background: #161616;
      border: 1px solid #1e1e1e;
      color: #c8c8c6;
      align-self: flex-start;
    }
    .oai-msg.user {
      background: #e8e8e8;
      color: #0c0c0c;
      align-self: flex-end;
    }
    .oai-typing span {
      display: inline-block;
      width: 5px; height: 5px;
      border-radius: 50%;
      background: #3a3a3a;
      animation: oai-blink 1.2s infinite;
      margin: 0 2px;
    }
    .oai-typing span:nth-child(2) { animation-delay: .2s; }
    .oai-typing span:nth-child(3) { animation-delay: .4s; }
    @keyframes oai-blink { 0%,80%,100% { opacity:.2 } 40% { opacity:1 } }

    #oai-foot {
      padding: 10px 12px;
      border-top: 1px solid #1a1a1a;
      display: flex;
      gap: 8px;
      align-items: center;
    }
    #oai-input {
      flex: 1;
      background: #161616;
      border: 1px solid #1e1e1e;
      border-radius: 10px;
      padding: 9px 12px;
      font-size: 13px;
      color: #e8e8e8;
      outline: none;
      font-family: inherit;
    }
    #oai-input::placeholder { color: #2e2e2e; }
    #oai-input:focus { border-color: #2e2e2e; }
    #oai-send {
      width: 36px; height: 36px;
      background: #e8e8e8;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      transition: opacity .15s;
    }
    #oai-send:hover { opacity: .85; }
    #oai-send:disabled { opacity: .3; cursor: default; }
    #oai-send svg { width: 16px; height: 16px; }
  `;
  document.head.appendChild(style);

  // ── HTML ──
  document.body.insertAdjacentHTML('beforeend', `
    <div id="oai-btn" title="Chat öffnen">
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 4h16a1 1 0 011 1v10a1 1 0 01-1 1H8l-4 4V5a1 1 0 011-1z"
          stroke="#e8e8e8" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>
    </div>
    <div id="oai-box">
      <div id="oai-head">
        <div>
          <div id="oai-head-title">KI-Assistent</div>
          <div id="oai-head-sub">Antwortet sofort · Powered by Office AI</div>
        </div>
        <button id="oai-close">✕</button>
      </div>
      <div id="oai-msgs"></div>
      <div id="oai-foot">
        <input id="oai-input" type="text" placeholder="Ihre Frage..." autocomplete="off"/>
        <button id="oai-send">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M5 12h14M13 6l6 6-6 6" stroke="#0c0c0c" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  `);

  const btn   = document.getElementById('oai-btn');
  const box   = document.getElementById('oai-box');
  const msgs  = document.getElementById('oai-msgs');
  const input = document.getElementById('oai-input');
  const send  = document.getElementById('oai-send');
  const close = document.getElementById('oai-close');

  // Willkommensnachricht
  addMsg(welcome, 'bot');

  // ── EVENTS ──
  btn.addEventListener('click', () => { open = !open; box.classList.toggle('open', open); if (open) input.focus(); });
  close.addEventListener('click', () => { open = false; box.classList.remove('open'); });
  send.addEventListener('click', submit);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } });

  function addMsg(text, role) {
    const el = document.createElement('div');
    el.className = `oai-msg ${role}`;
    el.textContent = text;
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }

  function addTyping() {
    const el = document.createElement('div');
    el.className = 'oai-msg bot oai-typing';
    el.innerHTML = '<span></span><span></span><span></span>';
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }

  async function submit() {
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    send.disabled = true;
    addMsg(text, 'user');
    history.push({ role: 'user', content: text });

    const typing = addTyping();

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config_id: configId, message: text, history }),
      });
      const data = await res.json();
      typing.remove();

      const reply = data.reply || 'Entschuldigung, ein Fehler ist aufgetreten.';
      addMsg(reply, 'bot');
      history.push({ role: 'assistant', content: reply });

      // Max. 20 Nachrichten im Verlauf behalten
      if (history.length > 20) history = history.slice(-20);

    } catch {
      typing.remove();
      addMsg('Entschuldigung, ein Fehler ist aufgetreten.', 'bot');
    }

    send.disabled = false;
    input.focus();
  }
})();
