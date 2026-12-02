/* Maicena · Utilidades */
const $ = s => document.querySelector(s);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CREADOR = 'Emanuel Alexander Crisostomo Calle';
const KEY = 'maicena_v2';
