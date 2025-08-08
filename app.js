// SW register
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(console.error));
}
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const panes = { chat: $('#chatPane'), image: $('#imagePane'), history: $('#historyPane') };
const engines = $$('.engine');

let currentEngine = 'perplexity';
engines.forEach(btn => btn.addEventListener('click', () => {
  engines.forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const v = btn.dataset.engine;
  currentEngine = v === 'image' ? 'perplexity' : v;
  if (v === 'image') { panes.image.classList.remove('hidden'); panes.chat.classList.add('hidden'); }
  else { panes.image.classList.add('hidden'); panes.chat.classList.remove('hidden'); }
}));

// Theme toggle
const themeBtn = $('#themeToggle'); let dark = true;
themeBtn.addEventListener('click', ()=>{
  dark = !dark;
  document.documentElement.style.filter = dark ? '' : 'invert(1) hue-rotate(180deg)';
  themeBtn.textContent = dark ? '🌙' : '☀️';
});

// Settings
const dlg = $('#settings');
$('#btnSettings').addEventListener('click', ()=> dlg.showModal());
$('#closeSettings').addEventListener('click', ()=> dlg.close());
$('#saveSettings').addEventListener('click', (e)=>{
  e.preventDefault();
  const cfg = {
    pxyModel: $('#pxyModel').value.trim() || 'sonar',
    webllmModel: $('#webllmModel').value.trim() || 'Llama-3.1-8B-Instruct-q4f32_1'
  };
  localStorage.setItem('jarvis.full.cfg', JSON.stringify(cfg));
  alert('Configurações salvas.');
  dlg.close();
});
(function restoreCfg(){
  const raw = localStorage.getItem('jarvis.full.cfg'); if (!raw) return;
  try { const c = JSON.parse(raw);
    $('#pxyModel').value = c.pxyModel || 'sonar';
    $('#webllmModel').value = c.webllmModel || 'Llama-3.1-8B-Instruct-q4f32_1';
  } catch {}
})();

// History
function pushHistory(item){
  const arr = JSON.parse(localStorage.getItem('jarvis.full.hist')||'[]');
  arr.unshift({...item, ts: Date.now()});
  localStorage.setItem('jarvis.full.hist', JSON.stringify(arr));
  renderHistory();
}
function renderHistory(){
  const ul = $('#historyList'); ul.innerHTML='';
  const arr = JSON.parse(localStorage.getItem('jarvis.full.hist')||'[]');
  arr.forEach(it=>{
    const li = document.createElement('li');
    li.innerHTML = `<b>${it.type.toUpperCase()}</b> – <small>${new Date(it.ts).toLocaleString()}</small><div>${it.preview}</div>`;
    ul.appendChild(li);
  });
}
renderHistory();
$('#clearHistory').addEventListener('click', ()=>{
  if (confirm('Limpar histórico?')){ localStorage.removeItem('jarvis.full.hist'); renderHistory(); }
});
$('#exportHistory').addEventListener('click', ()=>{
  const blob = new Blob([localStorage.getItem('jarvis.full.hist')||'[]'], {type:'application/json'});
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = 'jarvis_history.json'; a.click(); URL.revokeObjectURL(url);
});

// Chat UI
const messagesEl = $('#messages');
function addMsg(role, content){
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = `<pre>${content.replace(/[&<>]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[s]))}</pre>`;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
addMsg('assistant', 'Escolha o motor: Perplexity (via backend) | Local (WebLLM) | ↗️ ChatGPT (abre site).');

// Install PWA
let deferredPrompt; const installBtn = $('#btnInstall');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; installBtn.style.display='inline-block'; });
installBtn?.addEventListener('click', async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; installBtn.style.display='none'; });

// Handoff to ChatGPT
$('#handoffBtn').addEventListener('click', ()=>{
  const text = $('#userInput').value.trim();
  if (!text) return alert('Digite uma mensagem.');
  navigator.clipboard.writeText(text).then(()=>{
    addMsg('assistant', 'Prompt copiado. Abrindo ChatGPT...');
    window.open('https://chat.openai.com/', '_blank');
  });
});

// Send chat
$('#sendBtn').addEventListener('click', async ()=>{
  const text = $('#userInput').value.trim(); if (!text) return;
  addMsg('user', text); $('#userInput').value='';
  try{
    addMsg('assistant','Pensando…');
    let answer = '';
    if (currentEngine === 'perplexity') answer = await callPerplexity(text);
    else if (currentEngine === 'webllm') answer = await callWebLLM(text);
    else { addMsg('assistant','Use ↗️ ChatGPT para abrir e colar o prompt.'); return; }
    addMsg('assistant', answer);
    pushHistory({type:'chat', preview:`[${currentEngine}] ${text.slice(0,120)}`});
  }catch(err){ addMsg('assistant','Erro: '+ err.message); }
});

// ===== Perplexity via backend =====
async function callPerplexity(text){
  const cfg = JSON.parse(localStorage.getItem('jarvis.full.cfg')||'{}');
  const res = await fetch('/api/perplexity', {
    method:'POST',
    headers:{ 'Content-Type':'application/json' },
    body: JSON.stringify({
      model: cfg.pxyModel || 'sonar',
      messages: [
        { role:'system', content:'Você é o Jarvis Pessoal. Responda em PT-BR e cite as fontes quando usar a web.' },
        { role:'user', content: text }
      ]
    })
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || '(sem resposta)';
}

// ===== WebLLM local =====
let webllmEngine = null;
async function ensureWebLLM(){
  if (webllmEngine) return webllmEngine;
  addMsg('assistant','Carregando WebLLM…');
  const s = document.createElement('script');
  s.src = 'https://unpkg.com/@mlc-ai/web-llm@latest/dist/index.js';
  document.head.appendChild(s);
  await new Promise((res,rej)=>{ s.onload=res; s.onerror=()=>rej(new Error('Falha ao carregar WebLLM.')); });
  const cfg = JSON.parse(localStorage.getItem('jarvis.full.cfg')||'{}');
  const model = cfg.webllmModel || 'Llama-3.1-8B-Instruct-q4f32_1';
  const { CreateWebWorkerMLCEngine } = window.webllm;
  webllmEngine = await CreateWebWorkerMLCEngine(
    new Worker('https://unpkg.com/@mlc-ai/web-llm@latest/dist/worker.js', { type: 'module' }),
    { model, temperature: 0.7 }
  );
  addMsg('assistant','WebLLM pronto.');
  return webllmEngine;
}
async function callWebLLM(text){
  const engine = await ensureWebLLM();
  const reply = await engine.chat.completions.create({ messages:[{role:'user', content:text}], temperature:0.7 });
  return reply?.choices?.[0]?.message?.content || '(sem resposta)';
}

// ===== Imagem (placeholder SD Turbo via ONNX Web) =====
let ortLoaded = false;
async function ensureORT(){
  if (ortLoaded) return;
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.min.js';
  document.head.appendChild(s);
  await new Promise((res,rej)=>{ s.onload=res; s.onerror=()=>rej(new Error('Falha ao carregar ONNX Runtime Web.')); });
  ortLoaded = true;
}
async function generateImage(prompt, size){
  await ensureORT();
  if (!('gpu' in navigator)) throw new Error('WebGPU não disponível neste dispositivo. Veja o README.');
  const canvas = document.createElement('canvas');
  const [w,h] = size.split('x').map(Number);
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d0d0d'; ctx.fillRect(0,0,w,h);
  ctx.fillStyle = '#00e0ff'; ctx.font = '20px system-ui';
  ctx.fillText('Stable Diffusion Turbo (WebGPU)', 20, 40);
  ctx.fillStyle = '#f2f2f2';
  ctx.fillText('Configure URLs dos pesos no app.js (generateImage).', 20, 70);
  ctx.fillText('Prompt: ' + prompt.slice(0,70), 20, 100);
  return canvas.toDataURL('image/png');
}
$('#imageForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const prompt = $('#imagePrompt').value.trim();
  const size = $('#imageSize').value;
  if (!prompt) return;
  $('#imageResult').innerHTML = '<p>Preparando pipeline…</p>';
  try{
    const dataURL = await generateImage(prompt, size);
    const img = new Image(); img.src = dataURL; img.alt = prompt;
    const dl = document.createElement('a'); dl.textContent='Baixar PNG'; dl.download='imagem.png'; dl.href=dataURL;
    const wrap = document.createElement('div'); wrap.appendChild(img); wrap.appendChild(document.createElement('br')); wrap.appendChild(dl);
    $('#imageResult').innerHTML=''; $('#imageResult').appendChild(wrap);
    pushHistory({type:'image', preview: prompt.slice(0,120)});
  }catch(err){ $('#imageResult').innerHTML = '<p>Erro: '+err.message+'</p>'; }
});
