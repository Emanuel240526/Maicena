/* Maicena · Interfaz: chat y panel lateral */
/* ---------- INTERFAZ ---------- */
const chat = $('#chat'), input = $('#input');
function render(txt) {
  return esc(txt).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
}
function msg(txt, tipo = 'bot', persistir = true, hora = Date.now(), opts = null) {
  const d = document.createElement('div');
  d.className = 'msg ' + tipo;
  d.innerHTML = (tipo === 'bot' ? '<svg class="av"><use href="#gs"/></svg>' : '') + render(txt) + (tipo === 'user' || tipo === 'bot' ? `<time>${new Date(hora).toLocaleTimeString('es', {hour:'2-digit', minute:'2-digit'})}</time>` : '');
  if (opts && opts.length) {
    const c = document.createElement('div'); c.className = 'opts';
    opts.forEach(o => {
      const b = document.createElement('button'); b.textContent = o.label; if (o.mas) b.className = 'mas';
      b.onclick = () => { c.remove(); elegir(o); };
      c.appendChild(b);
    });
    d.appendChild(c);
  }
  chat.appendChild(d); chat.scrollTop = chat.scrollHeight;
  if (persistir && (tipo === 'bot' || tipo === 'alerta')) pling();
  if (persistir) { S.chat.push({txt, tipo, hora}); S.chat = S.chat.slice(-80); guardar(); }
}
function escribiendo(on) {
  const t = $('#typing');
  if (on && !t) { const d = document.createElement('div'); d.id = 'typing'; d.className = 'msg bot typing'; d.innerHTML = '<i></i><i></i><i></i>'; chat.appendChild(d); chat.scrollTop = chat.scrollHeight; }
  if (!on && t) t.remove();
}
function encabezado() { $('#sub').textContent = S.nombre ? '· ' + S.nombre : ''; }

async function elegir(o) {
  if (o.track) { msg(o.label.split(' · ')[0], 'user'); tocar(o.track); return; }
  msg(o.detalle ? 'Más detalle' : o.label.split(' · ')[0], 'user');
  escribiendo(true);
  let r;
  try { r = await resumen(o.key, o.detalle); } catch { r = null; }
  escribiendo(false);
  msg(r ? r.txt : 'No pude traer esa información. Intenta de nuevo.', 'bot');
}
async function enviar() {
  const t = input.value.trim();
  if (!t) return;
  input.value = ''; input.style.height = 'auto';
  msg(t, 'user');
  escribiendo(true);
  let r;
  try { const [res] = await Promise.all([responder(t), new Promise(ok => setTimeout(ok, 350 + Math.random() * 350))]); r = res; }
  catch { r = 'Algo salió mal al procesar eso. ¿Lo intentamos de nuevo?'; }
  escribiendo(false);
  if (typeof r === 'string' || !r) r = {txt: r || 'No pude procesar eso.'};
  msg(r.txt, 'bot', true, Date.now(), r.opts);
  panel();
}

/* ---------- PANEL LATERAL ---------- */
let tab = 'recs';
let calMes = new Date(); calMes.setDate(1);
let calSel = ymd(new Date());
function panelCal(b) {
  const y = calMes.getFullYear(), mo = calMes.getMonth();
  const h = document.createElement('div'); h.className = 'calh';
  h.innerHTML = `<button class="x" id="cprev">‹</button><b>${MESES[mo]} ${y}</b><button class="x" id="cnext">›</button>`;
  b.appendChild(h);
  $('#cprev').onclick = () => { calMes = new Date(y, mo - 1, 1); panel(); };
  $('#cnext').onclick = () => { calMes = new Date(y, mo + 1, 1); panel(); };
  const g = document.createElement('div'); g.className = 'cal';
  ['L','M','X','J','V','S','D'].forEach(l => g.insertAdjacentHTML('beforeend', `<span class="dw">${l}</span>`));
  for (let i = 0; i < (new Date(y, mo, 1).getDay() + 6) % 7; i++) g.appendChild(document.createElement('span'));
  const hoy = ymd(new Date());
  const marca = new Set([...S.eventos.map(e => e.fecha), ...S.recs.filter(r => !r.hecho && r.due).map(r => ymd(new Date(r.due)))]);
  for (let d = 1; d <= new Date(y, mo + 1, 0).getDate(); d++) {
    const k = ymd(new Date(y, mo, d)), bt = document.createElement('button');
    bt.className = 'd' + (k === hoy ? ' hoy' : '') + (k === calSel ? ' sel' : '') + (marca.has(k) ? ' tiene' : '');
    bt.textContent = d; bt.onclick = () => { calSel = k; panel(); };
    g.appendChild(bt);
  }
  b.appendChild(g);
  const t = document.createElement('div'); t.className = 'dayh'; t.textContent = fechaLarga(calSel); b.appendChild(t);
  const it = itemsDia(calSel);
  if (!it.length) b.insertAdjacentHTML('beforeend', '<div class="vacio" style="padding:12px 0">Nada programado este día.</div>');
  it.forEach(i => {
    const d = document.createElement('div'); d.className = 'item';
    d.innerHTML = `<div>${esc(i.texto)}<small>${i.hora || 'Todo el día'}${i.tipo === 'rec' ? ' · recordatorio' : ''}</small></div>`;
    const x = document.createElement('button'); x.className = 'x'; x.textContent = i.tipo === 'rec' ? 'Hecho' : '✕';
    x.onclick = () => { if (i.tipo === 'rec') S.recs.find(r => r.id === i.id).hecho = true; else S.eventos = S.eventos.filter(e => e.id !== i.id); guardar(); panel(); };
    d.appendChild(x); b.appendChild(d);
  });
  const f = document.createElement('div'); f.className = 'addrow';
  f.innerHTML = '<input type="text" id="etxt" placeholder="Agregar a este día…"><input type="time" id="ehora"><button id="eadd">+</button>';
  b.appendChild(f);
  const add = () => { const v = $('#etxt').value.trim(); if (!v) return; S.eventos.push({id: uid(), fecha: calSel, hora: $('#ehora').value || null, texto: v}); guardar(); panel(); };
  $('#eadd').onclick = add;
  $('#etxt').onkeydown = e => { if (e.key === 'Enter') add(); };
}

function panel() {
  const pend = S.recs.filter(r => !r.hecho).sort((a, b) => (a.due || 9e15) - (b.due || 9e15));
  $('#c-recs').textContent = pend.length || '';
  $('#c-notas').textContent = S.notas.length || '';
  $('#c-mem').textContent = Object.keys(S.hechos).length || '';
  $('#c-cal').textContent = itemsDia(ymd(new Date())).length || '';
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  const b = $('#body'); b.innerHTML = '';
  const vacio = t => { b.innerHTML = `<div class="vacio">${t}</div>`; };
  const fila = (html, cls, label, fn) => {
    const d = document.createElement('div'); d.className = 'item ' + cls;
    d.innerHTML = `<div>${html}</div>`;
    const x = document.createElement('button'); x.className = 'x'; x.textContent = label; x.onclick = fn;
    d.appendChild(x); b.appendChild(d);
  };
  if (tab === 'recs') {
    if (!pend.length) return vacio('Sin pendientes.<br>Prueba: "recuérdame pagar la luz mañana a las 9am".');
    pend.forEach(r => fila(`${esc(r.texto)}${r.due ? `<small>${fmt(r.due)}${r.due < Date.now() ? ' · vencido' : ''}</small>` : ''}`,
      r.due && r.due < Date.now() ? 'vencido' : '', 'Hecho', () => { r.hecho = true; guardar(); panel(); }));
  } else if (tab === 'notas') {
    if (!S.notas.length) return vacio('Sin notas.<br>Escribe "nota: …" para guardar una.');
    S.notas.slice().reverse().forEach(o => fila(`${esc(o.texto)}<small>${fmt(o.t)}</small>`, '', '✕', () => { S.notas = S.notas.filter(z => z.id !== o.id); guardar(); panel(); }));
  } else if (tab === 'cal') { panelCal(b);
  } else {
    const h = Object.entries(S.hechos);
    if (!h.length) return vacio('Aún no sé nada de ti.<br>Prueba: "recuerda que mi comida favorita es el ceviche".');
    h.forEach(([k, v]) => fila(`${esc(v.k)}<small>${esc(v.v)}</small>`, '', '✕', () => { delete S.hechos[k]; guardar(); panel(); }));
  }
}
$('#tabs').onclick = e => { const b = e.target.closest('.tab'); if (b) { tab = b.dataset.t; panel(); } };
$('#pclose').onclick = cerrarMusica;
$('#toggle').onclick = () => $('#aside').classList.toggle('open');
document.addEventListener('click', e => { if (!e.composedPath().some(el => el.id === 'aside' || el.id === 'toggle')) $('#aside').classList.remove('open'); });

$('#export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({...S, ytKey: undefined}, null, 2)], {type: 'application/json'}));
  a.download = 'maicena-datos.json'; a.click(); URL.revokeObjectURL(a.href);
};
$('#reset').onclick = () => {
  if (confirm('¿Borrar todos tus datos (nombre, recordatorios, notas y memoria)?')) {
    try { localStorage.removeItem(KEY); } catch {}
    location.reload();
  }
};
