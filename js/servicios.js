/* Maicena · Reloj, clima, sonido, agenda, diccionario, temporizador, monedas */
/* ---------- RELOJ, CLIMA, SONIDO, AGENDA, DICCIONARIO ---------- */
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS = ['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const sumaDias = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
const fechaLarga = k => new Date(k + 'T00:00').toLocaleDateString('es', {weekday:'long', day:'numeric', month:'long'});
const ciudad = () => S.ciudad || {nombre:'Piura', lat:-5.1945, lon:-80.6328};
const WC = {0:['☀️','despejado'],1:['🌤️','mayormente despejado'],2:['⛅','parcialmente nublado'],3:['☁️','nublado'],45:['🌫️','con neblina'],51:['🌦️','con llovizna'],61:['🌧️','con lluvia ligera'],65:['🌧️','con lluvia fuerte'],80:['🌦️','con chubascos'],95:['⛈️','con tormenta']};
const wcod = c => WC[c] || (c >= 95 ? WC[95] : c >= 80 ? WC[80] : c >= 66 ? WC[65] : c >= 61 ? WC[61] : c >= 51 ? WC[51] : c >= 45 ? WC[45] : ['🌡️','variable']);
let clima0 = null;
async function leerClima(lat, lon) {
  const d = await wj(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code&timezone=auto`);
  const c = d.current;
  return {t: Math.round(c.temperature_2m), s: Math.round(c.apparent_temperature), h: c.relative_humidity_2m, w: wcod(c.weather_code)};
}
async function geo(n) {
  const d = await wj(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(n)}&count=1&language=es`);
  const r = d.results && d.results[0];
  return r ? {nombre: r.name, lat: r.latitude, lon: r.longitude} : null;
}
async function hudClima() {
  const c = ciudad();
  try { clima0 = await leerClima(c.lat, c.lon); $('#hw').innerHTML = `${clima0.w[0]} <b>${clima0.t}°</b> <span class="cn">${esc(c.nombre)}</span>`; }
  catch { $('#hw').textContent = 'clima no disponible'; }
}
function hudReloj() {
  const d = new Date();
  $('#hf').textContent = d.toLocaleDateString('es', {weekday:'short', day:'numeric', month:'short'}).replace(/\./g, '');
  $('#hh').textContent = d.toLocaleTimeString('es', {hour:'2-digit', minute:'2-digit'});
}
async function climaDe(nombre) {
  let c = ciudad(), act = clima0;
  try {
    if (nombre) { const g = await geo(nombre); if (!g) return `No encontré la ciudad "${nombre}".`; c = g; act = await leerClima(g.lat, g.lon); }
    else if (!act) act = await leerClima(c.lat, c.lon);
  } catch { return 'No pude consultar el clima ahora. Revisa tu conexión.'; }
  return `En **${c.nombre}**: ${act.w[0]} ${act.w[1]}, **${act.t}°C** (sensación ${act.s}°C), humedad ${act.h}%.`;
}
async function cambiarCiudad(nombre) {
  try {
    const g = await geo(nombre);
    if (!g) return `No encontré la ciudad "${nombre}".`;
    S.ciudad = g; guardar(); await hudClima();
    return `Listo, ahora te muestro el clima de **${g.nombre}**.`;
  } catch { return 'No pude buscar esa ciudad ahora. Revisa tu conexión.'; }
}

let ac = null;
function pling() {
  if (S.sonido === false) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime;
    [[880, 0], [1320, 0.09]].forEach(([f, d]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.16, t + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.35);
      o.connect(g); g.connect(ac.destination); o.start(t + d); o.stop(t + d + 0.4);
    });
  } catch {}
}
const iconoSonido = () => { $('#snd').textContent = S.sonido === false ? '🔕' : '🔔'; };

function parseAgenda(t) {
  let x = t, fecha = null, hora = null;
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  let m = x.match(/\ba\s+las?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm|de la ma[ñn]ana|de la tarde|de la noche)?/i);
  if (m) {
    let h = +m[1]; const s = norm(m[3] || '');
    if ((s === 'pm' || s.includes('tarde') || s.includes('noche')) && h < 12) h += 12;
    if (s === 'am' && h === 12) h = 0;
    hora = String(h).padStart(2, '0') + ':' + (m[2] || '00'); x = x.replace(m[0], '');
  }
  if ((m = x.match(/\bel\s+(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+(?:de|del)\s+(\d{4}))?/i))) {
    const i = norm(m[2]) === 'setiembre' ? 8 : MESES.indexOf(norm(m[2]));
    const d = new Date(m[3] ? +m[3] : hoy.getFullYear(), i, +m[1]);
    if (!m[3] && d < hoy) d.setFullYear(d.getFullYear() + 1);
    fecha = ymd(d);
  } else if ((m = x.match(/\bpasado ma[ñn]ana\b/i))) fecha = ymd(sumaDias(hoy, 2));
  else if ((m = x.match(/\bma[ñn]ana\b/i))) fecha = ymd(sumaDias(hoy, 1));
  else if ((m = x.match(/\bhoy\b/i))) fecha = ymd(hoy);
  else if ((m = x.match(/\b(?:el\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i))) {
    fecha = ymd(sumaDias(hoy, (DIAS.indexOf(norm(m[1])) - hoy.getDay() + 7) % 7 || 7));
  }
  if (m) x = x.replace(m[0], '');
  x = x.replace(/\s+/g, ' ').replace(/^(que|para|el|la)\s+/i, '').replace(/\s+(para|el|a|de|en|,)$/i, '').trim();
  return {texto: x || t, fecha: fecha || ymd(hoy), hora};
}
function itemsDia(k) {
  const ev = S.eventos.filter(e => e.fecha === k).map(e => ({tipo:'evento', id:e.id, texto:e.texto, hora:e.hora || ''}));
  const rc = S.recs.filter(r => !r.hecho && r.due && ymd(new Date(r.due)) === k)
    .map(r => ({tipo:'rec', id:r.id, texto:r.texto, hora:new Date(r.due).toLocaleTimeString('es', {hour:'2-digit', minute:'2-digit', hour12:false})}));
  return [...ev, ...rc].sort((a, b) => a.hora.localeCompare(b.hora));
}
function irADia(k) { tab = 'cal'; calSel = k; calMes = new Date(k + 'T00:00'); calMes.setDate(1); }
function verDia(k) {
  irADia(k);
  const it = itemsDia(k);
  return it.length ? `**${fechaLarga(k)}**\n${it.map(i => `• ${i.hora ? i.hora + ' · ' : ''}${i.texto}`).join('\n')}` : `No tienes nada agendado para ${fechaLarga(k)}.`;
}
async function definir(pal) {
  const p = pal.trim().replace(/^la palabra\s+/i, '');
  try {
    const d = await wj(`https://es.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(p.toLowerCase())}`);
    const bloques = (d.es || []).slice(0, 2);
    if (!bloques.length) return `No encontré "${p}" en el diccionario.`;
    const limpia = h => new DOMParser().parseFromString(h, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
    const out = bloques.map(b => `**${p}** · ${(b.partOfSpeech || '').toLowerCase()}\n` + b.definitions.filter(x => x.definition).slice(0, 3).map((x, i) => `${i + 1}. ${limpia(x.definition)}`).join('\n'));
    return out.join('\n\n') + '\n\nFuente: Wikcionario';
  } catch (e) {
    return e.message === 'http' ? `No encontré "${p}" en el diccionario. Revisa cómo se escribe.` : 'No pude consultar el diccionario ahora. Revisa tu conexión.';
  }
}

let tm = null;
const durTxt = s => s % 3600 === 0 ? `${s / 3600} h` : s % 60 === 0 ? `${s / 60} min` : `${Math.round(s)} s`;
function tickTemp() {
  const el = $('#ht');
  if (!tm) { el.textContent = ''; return; }
  const r = Math.max(0, Math.round((tm.fin - Date.now()) / 1000));
  if (r === 0) {
    tm = null; el.textContent = '';
    delete S.tm; guardar(); msg('Terminó el temporizador.', 'alerta');
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Maicena', {body: 'Terminó el temporizador'}); } catch {}
    return;
  }
  el.textContent = '⏱ ' + (r >= 3600 ? Math.floor(r / 3600) + ':' + String(Math.floor(r % 3600 / 60)).padStart(2, '0') : Math.floor(r / 60)) + ':' + String(r % 60).padStart(2, '0');
}
const MON = t => { t = norm(t); return /^(dolar|usd)/.test(t) ? 'USD' : /^(sol|pen)/.test(t) ? 'PEN' : 'EUR'; };
async function convertir(cant, de, a) {
  try {
    const d = await wj('https://open.er-api.com/v6/latest/USD');
    const v = cant * d.rates[a] / d.rates[de];
    const f = n => n.toLocaleString('es', {maximumFractionDigits: 2});
    return `${f(cant)} ${de} = **${f(v)} ${a}**\nTipo de cambio de referencia; los bancos y casas de cambio pueden variar.`;
  } catch { return 'No pude consultar el tipo de cambio ahora. Revisa tu conexión.'; }
}
