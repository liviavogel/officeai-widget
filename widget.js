(function () {
  const cfg = window.OFFICEAI_CONFIG || {};
  if (!cfg.config_id) return;

  const SUPABASE_FUNC_URL = 'https://zccpcatyyxmpagqjkfrz.supabase.co/functions/v1/chatbot-handler';
  const welcome = cfg.welcome || 'Hallo! Wie kann ich helfen?';

  let messages = [];
  let open = false;

  // Styles
  const style = document.createElement('style');
  style.textContent = `
    #oai-btn { position:fixed; bottom:24px; right:24px; width:56px; height:56px; border-radius:50%; background:#111; border:1px solid #333; cursor:pointer; display:flex; align-items:center; justify-content:center; z-index:9999; box-shadow:0 4px 24px rgba(0,0,0,0.4); }
    #oai-btn svg { width:24px; height:24px; }
    #oai-box { position:fixed; bottom:92px; right:24px; width:340px; max-height:520px; background:#0C0C0C; border:1px solid #1E1E1E; border-radius:16px; display:none; flex-direction:column; z-index:9999; overflow:hidden; font-family:-apple-system,sans-serif; }
    #oai-box.open { display:flex; }
    #oai-head { padding:16px 18px; border-bottom:1px solid #161616; }
    #oai-head-title { font-size:13px; font-weight:700; color:#E8E8E8; }
    #oai-head-sub { font-size:11px; color:#3A3A3A; margin-top:2px; }
    #oai-msgs { flex:1; overflow-y:auto; padding:16px; display:flex; flex-direction:column; gap:10px; }
    .oai-msg { max-width:82%; padding:10px 14px; border-radius:12px; font-size:13px; line-height:1.5; }
    .oai-bot { background:#161616; color:#C8C8C8; align-self:flex-start; border-bottom-left-radius:4px; }
    .oai-user { background:#E8E8E8; color:#0C0C0C; align-self:flex-end; border-bottom-right-radius:4px; }
    #oai-inp-row { display:flex; gap:8px; padding:12px 14px; border-top:1px solid #161616; }
    #oai-inp { flex:1; background:#111; border:1px solid #1E1E1E; border-radius:8px; padding:10px 12px; font-size:13px; color:#E8E8E8; outline:none; }
    #oai-inp::placeholder { color:#2E2E2E; }
    #oai-send { width:36px; height:36px; background:#E8E8E8; border:none; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .oai-typing { display:flex; gap:4px; align-items:center; padding:12px 14px; }
    .oai-dot { width:5px; height:5px; border-radius:50%; background:#3A3A3A; animation:oai-bounce 1.2s infinite; }
    .oai-dot:nth-child(2) { animation-delay:.2s; }
    .oai-dot:nth-child(3) { animation-delay:.4s; }
    @keyframes oai-bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }
  `;
  document.head.appendChild(style);

  // HTML aufbauen
  const btn = document.createElement('div');
  btn.id = 'oai-btn';
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#E8E8E8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16a1 1 0 011 1v10a1 1 0 01-1 1H7l-4 4V5a1 1 0 011-1z"/></svg>`;

  const box = document.createElement('div');
  box.id = 'oai-box';
  box.innerHTML = `
    <div id="oai-head">
      <div id="oai-head-title">KI-Assistent</div>
      <div id="oai-head-sub">Antwortet sofort · Powered by Office AI</div>
    </div>
    <div id="oai-msgs"></div>
    <div id="oai-inp-row">
      <input id="oai-inp" placeholder="Ihre Frage..." />
      <button id="oai-send">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 8h12M9 3l5 5-5 5" stroke="#0C0C0C" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>`;

  document.body.appendChild(btn);
  document.body.appendChild(box);

  const msgsEl = document.getElementById('oai-msgs');
  const inp = document.getElementById('oai-inp');

  function addMsg(text, role) {
    const el = document.createElement('div');
    el.className = 'oai-msg ' + (role === 'user' ? 'oai-user' : 'oai-bot');
    el.textContent = text;
    msgsEl.appendChild(el);
    msgsEl.scrollTop = msgsEl.scrollHeight;
    return el;
  }

  function showTyping() {
    const el = document.createElement('div');
    el.className = 'oai-bot oai-msg oai-typing';
    el.id = 'oai-typing';
    el.innerHTML = '<div class="oai-dot"></div><div class="oai-dot"></div><div class="oai-dot"></div>';
    msgsEl.appendChild(el);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function removeTyping() {
    const el = document.getElementById('oai-typing');
    if (el) el.remove();
  }

  async function send() {
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';

    addMsg(text, 'user');
    messages.push({ role: 'user', content: text });
    showTyping();

    try {
      const res = await fetch(SUPABASE_FUNC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config_id: cfg.config_id, messages })
      });
      const data = await res.json();
      removeTyping();
      const reply = data.response || 'Entschuldigung, ein Fehler ist aufgetreten.';
      addMsg(reply, 'bot');
      messages.push({ role: 'assistant', content: reply });
    } catch (e) {
      removeTyping();
      addMsg('Verbindungsfehler. Bitte versuchen Sie es später nochmal.', 'bot');
    }
  }

  btn.onclick = () => {
    open = !open;
    box.classList.toggle('open', open);
    if (open && messages.length === 0) addMsg(welcome, 'bot');
  };

  document.getElementById('oai-send').onclick = send;
  inp.onkeydown = (e) => { if (e.key === 'Enter') send(); };
})();
