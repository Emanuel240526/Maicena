/* Maicena · Atajos, avisos y arranque */
/* ---------- ATAJOS ---------- */
const SUG = [['Recordatorio', 'Recuérdame '], ['Nota', 'Nota: '], ['Buscar', 'Busca sobre '], ['Calcular', 'Cuánto es '], ['Música', 'Reproduce '], ['Ayuda', 'ayuda']];
SUG.forEach(([l, t]) => {
  const b = document.createElement('button'); b.className = 'chip'; b.textContent = l;
  b.onclick = () => { input.value = t; input.focus(); if (t === 'ayuda') enviar(); };
  $('#chips').appendChild(b);
});

/* ---------- AVISOS DE RECORDATORIOS ---------- */
function revisarAvisos() {
  S.recs.forEach(r => {
    if (!r.hecho && r.due && !r.avisado && r.due <= Date.now()) {
      r.avisado = true; guardar();
      msg(`Recordatorio: ${r.texto}`, 'alerta');
      try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Maicena', {body: r.texto}); } catch {}
      panel();
    }
  });
}
setInterval(revisarAvisos, 15000);

/* ---------- EVENTOS Y ARRANQUE ---------- */
$('#send').onclick = enviar;
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); } });
input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 130) + 'px'; });

encabezado();
S.chat.forEach(c => msg(c.txt, c.tipo, false, c.hora));
if (!S.nombre && !S.chat.length) {
  msg('Hola 🌻 Soy Maicena. Para empezar, ¿cómo te llamas?', 'bot');
} else if (S.nombre) {
  const p = S.recs.filter(r => !r.hecho).length;
  msg(`Bienvenido de nuevo, ${S.nombre}.${p ? ` Tienes ${p} pendiente${p > 1 ? 's' : ''}.` : ''}`, 'sys', false);
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch {}
}
$('#snd').onclick = () => { S.sonido = S.sonido === false; guardar(); iconoSonido(); pling(); };
$('#hw').onclick = hudClima;
panel(); revisarAvisos();
iconoSonido(); hudReloj(); hudClima();
setInterval(tickTemp, 1000); setInterval(hudReloj, 10000); setInterval(hudClima, 900000);
