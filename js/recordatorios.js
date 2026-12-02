/* Maicena · Recordatorios con fecha */
/* ---------- RECORDATORIOS CON FECHA ---------- */
function parseCuando(t) {
  const ahora = new Date(); let due = null, txt = t;
  let m = txt.match(/\ben\s+(\d+)\s*(minutos?|min|horas?|h|d[ií]as?)\b/i);
  if (m) {
    const u = norm(m[2])[0], n = +m[1];
    due = new Date(ahora.getTime() + n * (u === 'm' ? 6e4 : u === 'h' ? 36e5 : 864e5));
    txt = txt.replace(m[0], '');
  } else {
    const dia = txt.match(/\b(ma[ñn]ana|hoy)\b/i);
    const hr = txt.match(/\ba\s+las?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm|de la ma[ñn]ana|de la tarde|de la noche)?/i);
    if (hr || (dia && /ma[ñn]ana/i.test(dia[1]))) {
      due = new Date(ahora); due.setSeconds(0, 0);
      let h = 9, mi = 0;
      if (hr) {
        h = +hr[1]; mi = +(hr[2] || 0);
        const s = norm(hr[3] || '');
        if ((s === 'pm' || s.includes('tarde') || s.includes('noche')) && h < 12) h += 12;
        if (s.includes('am') && h === 12) h = 0;
      }
      due.setHours(h, mi);
      if (dia && /ma[ñn]ana/i.test(dia[1])) due.setDate(due.getDate() + 1);
      else if (due <= ahora && !dia) due.setDate(due.getDate() + 1);
      txt = txt.replace(hr ? hr[0] : '', '');
    }
    if (dia) txt = txt.replace(dia[0], '');
  }
  txt = txt.replace(/\s+/g, ' ').replace(/\s+(para|a|de|el|,)$/i, '').trim();
  return {texto: txt || t, due: due ? due.getTime() : null};
}
function agregarRec(t) {
  const {texto, due} = parseCuando(t);
  const r = {id: uid(), texto, due, hecho: false, avisado: false};
  S.recs.push(r); guardar(); return r;
}
function completar(texto) {
  const q = norm(texto);
  const r = S.recs.find(r => !r.hecho && norm(r.texto).includes(q));
  if (r) { r.hecho = true; guardar(); }
  return r;
}
