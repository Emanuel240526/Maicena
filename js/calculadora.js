/* Maicena · Calculadora segura */
/* ---------- CALCULADORA SEGURA ---------- */
function calcular(expr) {
  let e = expr.replace(/[x×]/gi, '*').replace(/÷/g, '/').replace(/\^/g, '**').replace(/(\d),(\d)/g, '$1.$2');
  e = e.replace(/(\d+(?:\.\d+)?)\s*%\s*de\s*(\d+(?:\.\d+)?)/gi, '($1/100*$2)');
  if (!/^[\d\s+\-*/().%]+$/.test(e) || !/\d/.test(e)) return null;
  try {
    const r = Function(`"use strict";return (${e})`)();
    return Number.isFinite(r) ? +r.toFixed(10) : null;
  } catch { return null; }
}
