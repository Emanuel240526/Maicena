/* Maicena · Música (YouTube, iTunes, Deezer) */
/* ---------- MÚSICA (YouTube) ---------- */
const ytId = u => { const m = u.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : null; };
const au = new Audio(); au.preload = 'auto';
let actual = null;
const barras = $('#bars');
for (let i = 0; i < 30; i++) { const e = document.createElement('i'); e.style.setProperty('--h', (25 + Math.random() * 75) + '%'); e.style.setProperty('--d', (-Math.random() * 0.8).toFixed(2) + 's'); e.style.animationDuration = (0.45 + Math.random() * 0.6).toFixed(2) + 's'; barras.appendChild(e); }
function estado(on) { barras.classList.toggle('off', !on); $('#mplay').textContent = on ? 'Pausar' : 'Reproducir'; }
au.onended = () => { estado(false); $('#mprog').style.width = '100%'; };
au.ontimeupdate = () => { if (au.duration) $('#mprog').style.width = (au.currentTime / au.duration * 100) + '%'; };
$('#mplay').onclick = () => { if (au.paused) { au.play().then(() => estado(true)).catch(() => {}); } else { au.pause(); estado(false); } };
$('#mclose').onclick = () => cerrarMusica();
$('#mfull').onclick = async () => {
  if (!actual) return;
  const q = `${actual.artistName} ${actual.trackName}`;
  if (S.ytKey) { const r = await ytBuscar(q); if (r) { msg(`Reproduciendo la versión completa: **${r}**.`, 'bot'); return; } }
  window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, '_blank', 'noopener');
};
function tocar(r) {
  actual = r;
  $('#pframe').src = 'about:blank'; $('#player').classList.remove('on');
  $('#mimg').src = (r.artworkUrl100 || '').replace('100x100', '200x200');
  $('#mtit').textContent = r.trackName; $('#mart').textContent = r.artistName + ' · vista previa de 30 s';
  $('#mprog').style.width = '0'; $('#mp').classList.add('on');
  au.src = r.previewUrl; estado(false);
  au.play().then(() => estado(true)).catch(() => {});
}
function sonar(id, titulo) {
  au.pause(); $('#mp').classList.remove('on');
  $('#pframe').src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
  $('#ptitle').textContent = '♪ ' + (titulo || 'Reproduciendo');
  $('#pyt').href = `https://www.youtube.com/watch?v=${id}`;
  $('#player').classList.add('on');
}
function cerrarMusica() { au.pause(); $('#mp').classList.remove('on'); $('#pframe').src = 'about:blank'; $('#player').classList.remove('on'); }
async function ytBuscar(q) {
  try {
    const d = await wj(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=1&q=${encodeURIComponent(q)}&key=${encodeURIComponent(S.ytKey)}`);
    const v = d.items && d.items[0];
    if (!v) return null;
    const t = new DOMParser().parseFromString(v.snippet.title, 'text/html').body.textContent;
    sonar(v.id.videoId, t); return t;
  } catch { return null; }
}
let jid = 0;
function jsonp(url, param = 'callback') {
  return new Promise((ok, no) => {
    const cb = '_mj' + (++jid) + Date.now();
    const sc = document.createElement('script');
    const fin = () => { delete window[cb]; sc.remove(); clearTimeout(t); };
    const t = setTimeout(() => { fin(); no(new Error('tiempo')); }, 8000);
    window[cb] = d => { fin(); ok(d); };
    sc.onerror = () => { fin(); no(new Error('red')); };
    sc.src = `${url}${url.includes('?') ? '&' : '?'}${param}=${cb}`;
    document.head.appendChild(sc);
  });
}
async function buscarMusica(q) {
  const e = encodeURIComponent(q);
  try {
    const d = await jsonp(`https://itunes.apple.com/search?term=${e}&media=music&entity=song&limit=6`);
    const r = (d.results || []).filter(x => x.previewUrl);
    if (r.length) return r;
  } catch {}
  try {
    const d = await jsonp(`https://api.deezer.com/search?q=${e}&limit=6&output=jsonp`, 'callback');
    const r = (d.data || []).filter(x => x.preview).map(x => ({trackName: x.title, artistName: x.artist.name, artworkUrl100: x.album.cover_medium, previewUrl: x.preview}));
    if (r.length) return r;
  } catch {}
  return [];
}
async function reproducir(q) {
  const id = ytId(q);
  if (id) { sonar(id); return 'Reproduciendo ahora. Si el video no carga aquí, usa el botón "YouTube" del reproductor.'; }
  if (S.ytKey) { const t = await ytBuscar(q); if (t) return `Reproduciendo **${t}**.`; }
  const rs = await buscarMusica(q);
  if (rs.length) {
    tocar(rs[0]);
    return {
      txt: `Reproduciendo **${rs[0].trackName}** de ${rs[0].artistName}.\nEs una vista previa de 30 segundos; el botón "Completa" la abre en YouTube.${rs.length > 1 ? '\n\nOtras coincidencias:' : ''}`,
      opts: rs.slice(1, 4).map(r => ({label: `${r.trackName} · ${r.artistName}`, track: r}))
    };
  }
  return `No encontré "${q}" para reproducirlo aquí. Búscalo en YouTube:\nhttps://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}
