"use strict";

const DEFAULTS = Object.freeze({ seed: 413, hour: 18, presence: "none", rest: false });
const canvas = document.querySelector("#fern");
const ctx = canvas.getContext("2d");
const ui = {
  hour: document.querySelector("#hour"), hourOut: document.querySelector("#hourOut"),
  seed: document.querySelector("#seed"), rest: document.querySelector("#rest"),
  regrow: document.querySelector("#regrow"), withdraw: document.querySelector("#withdraw"),
  notice: document.querySelector("#restNotice"), parameters: document.querySelector("#parameters")
};
let removed = false;

function state() {
  return { seed: Math.max(1, Number(ui.seed.value) || DEFAULTS.seed), hour: Number(ui.hour.value), presence: document.querySelector("input[name=presence]:checked").value, rest: ui.rest.checked };
}
function parameters(s) {
  const presenceFactor = { none: .78, near: 1, still: 1.18 }[s.presence];
  const night = Math.max(0, Math.cos((s.hour - 2) / 24 * Math.PI * 2));
  return { ...s, fronds: Math.round(15 * presenceFactor), spread: .72 + night * .18, luminance: .25 + night * .42, dataRetention: "none", network: "none" };
}
function branch(x, y, length, angle, depth, rand, p) {
  if (depth <= 0 || length < 3) return;
  const ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + ex) / 2 + (rand() - .5) * 8, (y + ey) / 2, ex, ey);
  ctx.strokeStyle = `rgba(126, ${155 + depth * 8}, 139, ${.12 + p.luminance * .55})`;
  ctx.lineWidth = Math.max(.6, depth * .72); ctx.stroke();
  if (depth < 7) {
    const count = depth > 3 ? 3 : 2;
    for (let i = 1; i <= count; i++) {
      const at = i / (count + 1), bx = x + (ex - x) * at, by = y + (ey - y) * at;
      const lean = (.34 + rand() * .18) * p.spread;
      branch(bx, by, length * (.48 + rand() * .08), angle - lean, depth - 1, rand, p);
      branch(bx, by, length * (.48 + rand() * .08), angle + lean, depth - 1, rand, p);
    }
  }
}
function render() {
  const s = state(), p = parameters(s); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ui.hourOut.value = `${s.hour} h`; ui.parameters.textContent = JSON.stringify(p, null, 2);
  ui.notice.hidden = !(s.rest || removed);
  ui.notice.textContent = removed ? "Œuvre retirée — surface rendue vide." : "Repos — aucune lumière n’est émise.";
  if (s.rest || removed) return;
  const rand = mulberry32(s.seed + s.hour * 977 + ({ none: 0, near: 10007, still: 20011 }[s.presence]));
  const gradient = ctx.createRadialGradient(canvas.width * .5, canvas.height, 10, canvas.width * .5, canvas.height * .55, canvas.width * .58);
  gradient.addColorStop(0, `rgba(43,78,62,${p.luminance * .35})`); gradient.addColorStop(1, "rgba(2,7,6,0)"); ctx.fillStyle = gradient; ctx.fillRect(0,0,canvas.width,canvas.height);
  for (let i = 0; i < p.fronds; i++) {
    const origin = canvas.width * (.25 + rand() * .5), angle = -Math.PI / 2 + (rand() - .5) * 1.45;
    branch(origin, canvas.height + 8, 170 + rand() * 180, angle, 6, rand, p);
  }
}
document.querySelectorAll("input").forEach(el => el.addEventListener("input", render));
ui.regrow.addEventListener("click", () => { removed = false; ui.seed.value = (Number(ui.seed.value) % 999999) + 1; ui.withdraw.textContent = "Retirer l’œuvre"; render(); });
ui.withdraw.addEventListener("click", () => { removed = !removed; ui.withdraw.textContent = removed ? "Remettre volontairement" : "Retirer l’œuvre"; render(); });
render();

