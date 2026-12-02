/* Maicena · Memoria (aprende de ti) */
/* ---------- MEMORIA (aprende de ti) ---------- */
function aprender(frase) {
  let m = frase.match(/^(mi|mis|tu|el|la)\s+(.+?)\s+(?:es|son|era)\s+(.+)$/i);
  let clave, valor;
  if (m) { clave = (/^(mi|mis)$/i.test(m[1]) ? 'tu ' : m[1] + ' ') + m[2]; valor = m[3]; }
  else { m = frase.match(/^(.+?)\s+(?:es|son|significa)\s+(.+)$/i); if (!m) return null; clave = m[1]; valor = m[2]; }
  clave = clave.replace(/^(el|la)\s+/i, '').trim();
  S.hechos[norm(clave)] = {k: clave, v: valor.trim(), t: Date.now()};
  guardar();
  return `Entendido, lo tendré presente: **${clave}** → ${valor.trim()}.`;
}
function recordarHecho(consulta) {
  let q = norm(consulta).replace(/^(mi|mis|el|la|los|las)\s+/, '');
  q = q.replace(/^tu\s+/, 'tu ');
  const claves = Object.keys(S.hechos);
  const k = claves.find(k => k === q || k === 'tu ' + q || k.replace(/^(tu|el|la)\s+/, '') === q);
  return k ? `${S.hechos[k].k}: **${S.hechos[k].v}**` : null;
}
