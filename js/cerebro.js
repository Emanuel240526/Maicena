/* Maicena · Cerebro: interpreta cada mensaje */
/* ---------- CEREBRO ---------- */
const SALUDOS = ['¡Hola, {n}! ¿Qué hacemos hoy?', 'Hola {n}, aquí estoy. ¿En qué te ayudo?', '¡Qué gusto verte, {n}! Dime.', 'Buenas, {n}. ¿Por dónde empezamos?'];
const pick = a => a[Math.floor(Math.random() * a.length)];

function limpiarNombre(m) {
  const t = m.replace(/^(hola|buenas|hey)[,!. ]*/i, '').replace(/^(me llamo|mi nombre es|yo soy|soy|puedes llamarme|ll[aá]mame)\s+/i, '').replace(/[.!]+$/, '').trim();
  if (!t || t.split(/\s+/).length > 3 || /[?\d]/.test(t)) return null;
  return t.split(/\s+/).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

async function responder(m) {
  const n = norm(m);
  const nom = S.nombre;

  /* Presentación inicial */
  if (!nom) {
    if (/^(hola|buenas|hey|holi|saludos|buen dia|buenos dias|buenas tardes|buenas noches)\W*$/.test(n)) return 'Hola 🌻 ¿cómo te llamas?';
    const nombre = limpiarNombre(m);
    if (!nombre) return 'Perdona, no estoy segura de haber captado tu nombre. ¿Cómo te llamas?';
    S.nombre = nombre; guardar(); encabezado();
    return `Hola, **${nombre}**, mucho gusto.\n\nMe presento: soy **Maicena**, un asistente diseñado por **${CREADOR}** para ayudarte a organizar tu día, recordar lo importante y buscar información.\n\nAprendo de ti: cuanto más me cuentes, mejor te conoceré. Cuando quieras, dime y comenzamos.`;
  }

  /* Enseñar */
  let x = m.match(/^(?:aprende|recuerda|ten en cuenta|sab[ií]as)\s+que\s+(.+)/i);
  if (x) return aprender(x[1]) || 'Dímelo con la forma "X es Y" y lo aprendo.';
  if (/^(que sabes de mi|que sabes sobre mi)/.test(n)) {
    const v = Object.values(S.hechos);
    return v.length ? `Esto es lo que sé:\n${v.map(h => `• ${h.k}: ${h.v}`).join('\n')}` : `Aún no sé mucho, ${nom}. Cuéntame algo: "recuerda que mi color favorito es el azul".`;
  }
  x = n.match(/^(?:cual es|como se llama|dime|cuales son)\s+(mi|mis|tu|el|la)\s+(.+?)\??$/);
  if (x) { const r = recordarHecho(x[1] + ' ' + x[2]); if (r) return r; }
  if (/^(como me llamo|cual es mi nombre|sabes mi nombre)/.test(n)) return `Te llamas **${nom}**.`;
  if (/^(olvida|olvidate de)\s+/.test(n)) {
    const q = n.replace(/^(olvida|olvidate de)\s+(que\s+)?/, '').replace(/^(mi|mis|el|la)\s+/, '');
    const k = Object.keys(S.hechos).find(k => k.includes(q));
    if (k) { const v = S.hechos[k].k; delete S.hechos[k]; guardar(); return `Listo, olvidé "${v}".`; }
    return 'No encontré eso en mi memoria.';
  }

  /* Temporizador y monedas */
  if (/^(?:(?:ponme|pon|inicia|activa|empieza|crea|cancela|quita|detener|deten|para|apaga)\s+)?(?:un\s+|el\s+|mi\s+)?(temporizador|cronometro|timer|pomodoro)\b/.test(n)) {
    if (/^(cancela|quita|detener|deten|para|apaga)/.test(n)) { tm = null; delete S.tm; guardar(); tickTemp(); return 'Temporizador cancelado.'; }
    const q = n.match(/(\d+(?:[.,]\d+)?)\s*(horas?|h|minutos?|min|segundos?|seg|s)\b/);
    const seg = q ? parseFloat(q[1].replace(',', '.')) * (/^h/.test(q[2]) ? 3600 : /^m/.test(q[2]) ? 60 : 1) : (/pomodoro/.test(n) ? 1500 : 0);
    if (!seg) return '¿De cuánto tiempo? Por ejemplo: "temporizador 10 minutos" o "pomodoro".';
    tm = {fin: Date.now() + seg * 1000}; S.tm = tm.fin; guardar(); tickTemp();
    return `Temporizador de **${durTxt(seg)}** en marcha. Lo ves arriba y te aviso al terminar.`;
  }
  x = n.match(/(\d+(?:[.,]\d+)?)\s*(dolares?|usd|soles?|pen|euros?|eur)\s+(?:a|en|to)\s+(dolares?|usd|soles?|pen|euros?|eur)\b/);
  if (x) return convertir(parseFloat(x[1].replace(',', '.')), MON(x[2]), MON(x[3]));
  if (/tipo de cambio|precio del dolar|cuanto esta el dolar/.test(n)) return convertir(1, 'USD', 'PEN');

  /* Agenda, clima y diccionario */
  x = n.match(/^(?:que tengo|mi agenda|mi calendario|mi cronograma|agenda de|agenda para|que hay)\s*(.*)$/);
  if (x) return verDia(parseAgenda(m.slice(m.length - x[1].length)).fecha);
  x = m.match(/^(?:ag[eé]ndame|agenda|agendar|programa)\s+(.+)/i);
  if (x) {
    const a = parseAgenda(x[1]);
    S.eventos.push({id: uid(), fecha: a.fecha, hora: a.hora, texto: a.texto}); guardar(); irADia(a.fecha);
    return `Agendado: **${a.texto}**\n${fechaLarga(a.fecha)}${a.hora ? ', ' + a.hora : ''}. Lo ves en la pestaña Agenda.`;
  }
  x = m.match(/^(?:qu[eé] significa|qu[eé] quiere decir|significado de|definici[oó]n de|define|definir)\s+(.+?)[?]*$/i);
  if (x) return definir(x[1]);
  x = m.match(/^(?:mi ciudad es|vivo en|cambia mi ciudad a|ciudad:)\s+(.+)/i);
  if (x) return cambiarCiudad(x[1].trim());
  if (/\b(clima|temperatura|llover|llueve)\b/.test(n)) {
    x = m.match(/\b(?:en|de)\s+([A-ZÁÉÍÓÚÑ][\wáéíóúñ ]+?)\s*\??$/);
    return climaDe(x ? x[1] : null);
  }

  /* Música */
  x = m.match(/^(?:reproduce|reproducir|ponme|pon|toca|play)\s+(?:la canci[oó]n\s+|el video\s+|m[uú]sica\s+(?:de\s+)?)?(.+)/i);
  if (x && !/^(un|una)?\s*recordatorio/i.test(x[1])) return reproducir(x[1].trim());
  if (/^(reproduce|reproducir|pon|ponme|toca)\s+(la\s+)?(musica|algo)\W*$/.test(n)) return '¿Qué quieres escuchar? Dime la canción o pega un enlace de YouTube.';
  if (/^(para|pausa|det[eé]n|detener|cierra|quita|apaga)\s+(la\s+|el\s+)?(musica|reproductor|video|cancion)/.test(n)) { cerrarMusica(); return 'Listo, cerré el reproductor.'; }
  x = m.match(/^configura youtube\s+(\S+)/i);
  if (x) { S.ytKey = x[1]; guardar(); return 'Clave guardada en este navegador. Ahora "reproduce <canción>" la busca y la reproduce aquí.'; }
  if (/^(quita|borra|elimina) (la )?clave (de )?youtube/.test(n)) { delete S.ytKey; guardar(); return 'Clave de YouTube eliminada.'; }

  /* Recordatorios */
  x = m.match(/^recu[eé]rdame\s+(.+)/i);
  if (x) {
    const r = agregarRec(x[1]);
    return `Anotado: **${r.texto}**${r.due ? `\nTe avisaré el ${fmt(r.due)}.` : ''}`;
  }
  if (/(mis )?(recordatorios|pendientes|tareas)/.test(n) && !/^(borra|elimina|ya)/.test(n)) {
    const p = S.recs.filter(r => !r.hecho);
    return p.length ? `Tus pendientes:\n${p.map(r => `• ${r.texto}${r.due ? ' · ' + fmt(r.due) : ''}`).join('\n')}` : 'No tienes pendientes. Todo en orden.';
  }
  x = m.match(/^(?:ya hice|termin[eé]|complet[eé]|listo)\s+(.+)/i);
  if (x) { const r = completar(x[1]); return r ? `Hecho: **${r.texto}**` : `No encontré un pendiente que coincida con "${x[1]}".`; }

  /* Notas */
  x = m.match(/^(?:nota|anota|apunta)\b\s*[:\-]?\s*(.+)/i);
  if (x) { S.notas.push({id: uid(), texto: x[1].trim(), t: Date.now()}); guardar(); return 'Nota guardada.'; }
  if (/^(mis notas|ver notas|muestra mis notas)/.test(n))
    return S.notas.length ? `Tus notas:\n${S.notas.map(o => '• ' + o.texto).join('\n')}` : 'Aún no tienes notas. Escribe "nota: …" para crear una.';

  /* Cálculo, hora y fecha */
  x = m.replace(/^(cuanto es|calcula|cuanto da)\s+/i, '').replace(/[=?]+$/, '');
  const c = calcular(x);
  if (c !== null && (/\d\s*[-+*/^x×÷%]\s*\d/i.test(x) || /^(cuanto|calcula)/.test(n))) return `${x.trim()} = **${c.toLocaleString('es')}**`;
  if (/(que hora es|la hora)/.test(n)) return `Son las **${new Date().toLocaleTimeString('es', {hour:'2-digit', minute:'2-digit'})}**.`;
  if (/(que dia es|la fecha|que fecha)/.test(n)) return `Hoy es **${new Date().toLocaleDateString('es', {weekday:'long', day:'numeric', month:'long', year:'numeric'})}**.`;

  /* Búsqueda */
  x = m.match(/^(?:busca|buscar|googlea|investiga|averigua|dime sobre|cu[eé]ntame sobre|informaci[oó]n sobre|qu[eé] es|qui[eé]n es|qu[ií]en fue)\s+(?:sobre\s+|de\s+)?(.+?)\??$/i);
  if (x) return informar(x[1].trim());

  /* Identidad y cortesía */
  if (/(quien eres|como te llamas|que eres)/.test(n)) return `Soy **Maicena**, tu asistente personal, diseñada por **${CREADOR}**.`;
  if (/(quien te (creo|hizo|diseno|programo))/.test(n)) return `Me diseñó **${CREADOR}**.`;
  if (/^(hola|buenas|hey|holi|que tal|saludos|buenos dias|buenas tardes|buenas noches)\b/.test(n)) return pick(SALUDOS).replace('{n}', nom);
  if (/gracias/.test(n)) return pick(['De nada, ' + nom + '.', 'Para eso estoy.', 'Con gusto.']);
  if (/^(chau|adios|hasta luego|nos vemos|bye)/.test(n)) return `Hasta luego, ${nom}. Aquí estaré.`;
  if (/(ayuda|que puedes hacer|comandos)/.test(n) || n === '?') return AYUDA;

  /* Último intento: si parece pregunta, consultar */
  if (m.trim().endsWith('?') || n.split(' ').length <= 3) {
    const h = recordarHecho(m.replace(/[¿?]/g, ''));
    if (h) return h;
    const l = local(m.replace(/[¿?]/g, ''));
    if (l) return l;
  }
  return pick([`No estoy segura de entender, ${nom}. Escribe "ayuda" para ver lo que sé hacer.`, 'Puedo buscar información, guardar recordatorios y notas, o aprender cosas sobre ti. ¿Qué prefieres?']);
}
const AYUDA = `**Qué puedo hacer**\n• "recuérdame llamar a mamá mañana a las 5pm" → recordatorio con aviso\n• "nota: idea para el proyecto" → guarda una nota\n• "recuerda que mi color favorito es el azul" → aprendo de ti\n• "cuál es mi color favorito" → lo recuerdo\n• "busca sobre la luz" → consulto Wikipedia y, si hay varios significados, te pregunto cuál\n• "cuánto es 15% de 240" → calculadora\n• "reproduce <canción o enlace de YouTube>" → reproduce en la página, con ondas
• "agenda dentista el 30 de octubre a las 4pm" → calendario (pestaña Agenda)
• "qué tengo mañana" → tu día
• "qué significa efímero" → diccionario
• "clima en Lima", "mi ciudad es Lima" → clima
• "temporizador 25 minutos" o "pomodoro" → cuenta regresiva arriba
• "100 dólares en soles", "tipo de cambio" → monedas
• "ya hice llamar" → marca como hecho\n• "mis pendientes", "mis notas", "qué sabes de mí"`;
