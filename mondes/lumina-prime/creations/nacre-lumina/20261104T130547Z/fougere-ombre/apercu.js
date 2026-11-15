// Fige une fougère en SVG pour examen sans navigateur : node apercu.js [graine] [heure]
const F = require('./fougere.js');
const g = Number(process.argv[2] || 7), h = Number(process.argv[3] || 19);
const W = 800, H = 600;
const r = F.segments(g, h, { allumee: true, retiree: false, croissance: 1, secondesSansPresence: 0 }, W, H);
const t = r.teinte;
const lignes = r.segments.map(s => `<line x1="${s.x1.toFixed(1)}" y1="${s.y1.toFixed(1)}" x2="${s.x2.toFixed(1)}" y2="${s.y2.toFixed(1)}" stroke-width="${s.largeur.toFixed(2)}" stroke-opacity="${s.alpha.toFixed(3)}"/>`).join('\n');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="100%" height="100%" fill="#0b0d0f"/>
<g stroke="hsl(${t.h},${t.s}%,${t.l}%)" stroke-linecap="round">
${lignes}
</g></svg>\n`;
require('fs').writeFileSync(`apercu-graine${g}-${h}h.svg`, svg);
console.log(`apercu-graine${g}-${h}h.svg : ${r.segments.length} segments, teinte ${t.nom}`);
