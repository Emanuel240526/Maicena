/* Maicena · Extras: tema, unidades, azar, importar, historial, limpiar chat */
(function () {
  /* ---------- Temporizador: sobrevive a recargar la página ---------- */
  if (S.tm) tm = {fin: S.tm};

  /* ---------- Tema claro/oscuro manual ---------- */
  const root = document.documentElement;
  const aplicarTema = () => { if (S.tema) root.dataset.tema = S.tema; else delete root.dataset.tema; };
  aplicarTema();
  $('#tema').onclick = () => {
    const oscuro = S.tema ? S.tema === 'dark' : !matchMedia('(prefers-color-scheme:light)').matches;
    S.tema = oscuro ? 'light' : 'dark'; guardar(); aplicarTema();
  };

  /* ---------- Conversión de unidades ---------- */
  const U = {km:['l',1000], kilometro:['l',1000], metro:['l',1], m:['l',1], milla:['l',1609.344], mi:['l',1609.344],
    pie:['l',0.3048], ft:['l',0.3048], kg:['m',1], kilo:['m',1], libra:['m',0.45359237], lb:['m',0.45359237],
    gramo:['m',0.001], g:['m',0.001], c:['t'], celsius:['t'], f:['t'], fahrenheit:['t']};
  const uni = t => { t = norm(t).replace(/^grados?\s+/, ''); if (!U[t]) t = t.replace(/s$/, ''); return U[t] ? t : null; };
  const num = n => n.toLocaleString('es', {maximumFractionDigits: 2});
  function unidades(n) {
    const x = n.match(/^(?:(?:convierte|convertir|pasa|pasar|cuanto es|cuantos?)\s+)?(-?\d+(?:[.,]\d+)?)\s*((?:grados?\s+)?[a-z]+)\s+(?:a|en)\s+((?:grados?\s+)?[a-z]+)\s*\??$/);
    if (!x) return null;
    const v = parseFloat(x[1].replace(',', '.')), A = uni(x[2]), B = uni(x[3]);
    if (!A || !B || U[A][0] !== U[B][0]) return null;
    let r;
    if (U[A][0] === 't') { const ca = A[0] === 'c', cb = B[0] === 'c'; r = ca === cb ? v : ca ? v * 9 / 5 + 32 : (v - 32) * 5 / 9; }
    else r = v * U[A][1] / U[B][1];
    return `${num(v)} ${x[2]} = **${num(r)} ${x[3]}**`;
  }

  /* ---------- Azar ---------- */
  function azar(n) {
    if (/^(tira|lanza|echa)\s+(un\s+)?dado/.test(n)) return `🎲 Salió **${1 + Math.floor(Math.random() * 6)}**.`;
    if (/(cara o cruz|cara o sello|(lanza|tira)r?\s+(una\s+)?moneda)/.test(n)) return `🪙 Salió **${Math.random() < 0.5 ? 'cara' : 'cruz'}**.`;
    const x = n.match(/numero (?:aleatorio|al azar)(?:\s+entre\s+(\d+)\s+y\s+(\d+))?/);
    if (x) {
      let a = +(x[1] ?? 1), b = +(x[2] ?? 100); if (a > b) [a, b] = [b, a];
      return `🎯 Tu número: **${a + Math.floor(Math.random() * (b - a + 1))}** (entre ${a} y ${b}).`;
    }
    return null;
  }

  const EXTRA_AYUDA = '\n\n**Novedades**\n• "10 km a millas", "30 c a f", "5 kg a libras" → unidades\n• "tira un dado", "cara o cruz", "número aleatorio entre 1 y 50"\n• "limpia el chat" → vacía la conversación\n• Flecha ↑ en el cuadro de texto → repite tus mensajes anteriores\n• Botones 🌓 (tema) e Importar/Exportar en el panel';

  /* ---------- Intercepta antes del cerebro original ---------- */
  const base = responder;
  responder = async function (m) {
    if (S.nombre) {
      const n = norm(m);
      if (/^(ayuda|comandos|que puedes hacer)\W*$|^\?$/.test(n)) return AYUDA + EXTRA_AYUDA;
      if (/^(limpia|borra|vacia)r?\s+(el\s+)?chat\W*$/.test(n)) { S.chat = []; chat.innerHTML = ''; guardar(); return 'Chat limpio. Tus notas, pendientes y memoria siguen intactos.'; }
      const r = azar(n) || unidades(n);
      if (r) return r;
    }
    return base(m);
  };

  /* ---------- Historial con flechas ↑ ↓ ---------- */
  let hi = -1;
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { hi = -1; return; }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    const h = S.chat.filter(c => c.tipo === 'user').map(c => c.txt);
    if (!h.length || (input.value && hi < 0)) return;
    e.preventDefault();
    hi = e.key === 'ArrowUp' ? Math.min(hi + 1, h.length - 1) : Math.max(hi - 1, -1);
    input.value = hi < 0 ? '' : h[h.length - 1 - hi];
  });

  /* ---------- Importar copia de seguridad ---------- */
  $('#import').onclick = () => $('#ifile').click();
  $('#ifile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d || typeof d !== 'object' || [d.notas, d.recs, d.eventos, d.chat].some(a => a !== undefined && !Array.isArray(a))) throw 0;
      const ytKey = S.ytKey;
      S = Object.assign({nombre: '', hechos: {}, notas: [], recs: [], chat: [], eventos: []}, d);
      if (ytKey) S.ytKey = ytKey; else delete S.ytKey;
      guardar(); location.reload();
    } catch { msg('Ese archivo no es una copia válida de Maicena.', 'alerta', false); }
  };
})();
