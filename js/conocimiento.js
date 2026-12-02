/* Maicena · Conocimiento local y Wikipedia */
/* ---------- CONOCIMIENTO LOCAL ---------- */
const BASE = {
  luna: 'La Luna es el único satélite natural de la Tierra: 3.474 km de diámetro, a unos 384.400 km. No tiene atmósfera significativa, por lo que sus temperaturas van de -173 °C a 127 °C.',
  sol: 'El Sol es una estrella de tipo G2V de 1,39 millones de km de diámetro. Su superficie está a unos 5.500 °C y su núcleo a unos 15 millones de °C. Es principalmente hidrógeno y helio.',
  marte: 'Marte es el cuarto planeta del sistema solar, el "planeta rojo". Tiene el monte Olimpo, el volcán más grande conocido, y una atmósfera delgada de CO₂.',
  jupiter: 'Júpiter es el planeta más grande del sistema solar (139.820 km de diámetro), un gigante gaseoso con la Gran Mancha Roja, una tormenta persistente.',
  'inteligencia artificial': 'La inteligencia artificial es la capacidad de las máquinas de realizar tareas que normalmente requieren inteligencia humana: aprender, razonar, entender lenguaje o reconocer imágenes.',
  programacion: 'Programar es diseñar, escribir, probar y mantener código fuente para crear software, aplicaciones web, móviles y sistemas embebidos.',
  python: 'Python es un lenguaje de alto nivel, legible y versátil, muy usado en ciencia de datos, IA, automatización y desarrollo web.',
  javascript: 'JavaScript es el lenguaje de la web interactiva. Corre en el navegador y también en servidores con Node.js.'
};
function local(tema) {
  const t = norm(tema).replace(/^(el|la|los|las|un|una)\s+/, '');
  const k = Object.keys(BASE).find(k => t === k || t.includes(k) || (t.length > 3 && k.includes(t)));
  return k ? BASE[k] : null;
}
/* Búsqueda filtrada: distingue significados y pide aclaración si hace falta */
const ART = /^(el|la|los|las|un|una|de|del|sobre|acerca de)\s+/;
const limpiaQ = q => { let t = norm(q).replace(/[¿?]/g, ''); t = t.replace(ART, '').replace(ART, ''); return t; };
const sinParen = t => norm(t.replace(/\s*\(.*?\)\s*/g, ' '));
async function wj(u) { const r = await fetch(u); if (!r.ok) throw new Error('http'); return r.json(); }
async function resumen(key, detalle) {
  const r = await wj(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(key)}`);
  if (r.type === 'disambiguation') return null;
  let ext = r.extract || '';
  if (detalle) {
    try {
      const d = await wj(`https://es.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&format=json&origin=*&titles=${encodeURIComponent(key)}`);
      const p = Object.values(d.query.pages)[0]; if (p.extract) ext = p.extract;
    } catch {}
  }
  const frases = ext.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/);
  const corto = frases.slice(0, detalle ? 8 : 3).join(' ');
  if (!corto) return null;
  const url = r.content_urls && r.content_urls.desktop ? r.content_urls.desktop.page : '';
  return {title: r.title, key, txt: `**${r.title}**${r.description ? ' · ' + r.description : ''}\n${corto}\n\nFuente: ${url}`};
}
async function wiki(tema) {
  try {
    const q = limpiaQ(tema), palabras = q.split(/\s+/).filter(w => w.length > 2);
    const d = await wj(`https://es.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(tema)}&limit=8`);
    const pags = (d.pages || []).filter(p => !/desambiguaci/i.test(p.title + ' ' + (p.description || '')));
    if (!pags.length) return null;
    const rel = pags.filter(p => { const t = norm(p.title + ' ' + (p.description || '')); return palabras.every(w => t.includes(w)); });
    const exacta = pags.find(p => sinParen(p.title) === q && !/\(/.test(p.title));
    const elegido = exacta || (rel.length === 1 ? rel[0] : null);
    const op = p => ({label: p.title + (p.description ? ' · ' + p.description : ''), key: p.key});
    if (elegido) {
      const r = await resumen(elegido.key);
      if (r) {
        const otros = rel.filter(p => p.key !== elegido.key).slice(0, 3);
        return {
          txt: r.txt + (otros.length ? '\n\nTambién podría referirse a:' : ''),
          opts: [...otros.map(op), {label: 'Más detalle sobre ' + r.title, key: r.key, detalle: true, mas: true}]
        };
      }
    }
    const cand = (rel.length ? rel : pags).slice(0, 5);
    return {txt: rel.length > 1 ? `"${tema}" puede referirse a varias cosas. ¿Cuál te interesa?` : `No encontré una coincidencia clara con "${tema}". ¿Alguna de estas?`, opts: cand.map(op)};
  } catch { return 'offline'; }
}
async function informar(tema) {
  const h = recordarHecho(tema);
  if (h) return h;
  const l = local(tema);
  if (l) return `**${tema}**\n${l}`;
  const w = await wiki(tema);
  if (w === 'offline') return 'No pude consultar fuentes externas ahora mismo. Revisa tu conexión y vuelve a intentarlo.';
  return w || `No encontré información sobre "${tema}". Prueba con otras palabras, o enséñame tú: "aprende que ${tema} es …".`;
}
