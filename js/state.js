/* Maicena · Estado y persistencia */
/* ---------- ESTADO ---------- */
function cargar() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return Object.assign({nombre:'',hechos:{},notas:[],recs:[],chat:[],eventos:[]}, d); } catch {}
  let viejos = [];
  try { viejos = JSON.parse(localStorage.getItem('recordatorios_maicena')) || []; } catch {}
  return {nombre:'', hechos:{}, notas:[], chat:[], eventos:[],
    recs: viejos.map(r => ({id:r.id, texto:r.texto, hecho:r.hecho, due:null, avisado:true}))};
}
let S = cargar();
const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const uid = () => Date.now() + Math.floor(Math.random() * 1000);
const fmt = d => new Date(d).toLocaleString('es', {weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
