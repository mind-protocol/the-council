// Le fil commun est une vue locale de régie, jamais une scène de personnage.
const { envoyer, qui } = require('../http');
const { boucle } = require('../agents');
module.exports = function traiter(req, res, url) {
  if ((qui(req, url) || {}).boucle && !['GET','HEAD'].includes(req.method)) {
    req.resume(); // consommer le corps avant le refus, sans jouer l'action
    return envoyer(res, 403, JSON.stringify({erreur:'Ce siège observe la boucle en lecture seule'}));
  }
  if (req.method !== 'GET'  || !['/boucle', '/admin/boucle'].includes(url)) return false;
  const ip = req.socket && req.socket.remoteAddress;
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip))
    return envoyer(res, 403, JSON.stringify({erreur:'Vue de régie locale uniquement'}));
  if (url === '/boucle') {
    res.writeHead(302, {Location:'/bascule?vers=boucle-pnj-mj', 'Cache-Control':'no-store'});
    return res.end();
  }
  const query = new URL(req.url, 'http://localhost').searchParams;
  const entier = key => query.has(key) ? (/^\d{1,15}$/.test(query.get(key)) ? Number(query.get(key)) : NaN) : null;
  const apres = entier('apres'), avant = entier('avant');
  if (Number.isNaN(apres) || Number.isNaN(avant) || (apres !== null && avant !== null))
    return envoyer(res, 400, JSON.stringify({erreur:'Curseur invalide'}));
  boucle.lire(apres, avant).then(d => envoyer(res, 200, JSON.stringify(d)))
    .catch(e => envoyer(res, 503, JSON.stringify({erreur:'Fil de boucle indisponible : ' + e.message})));
};
