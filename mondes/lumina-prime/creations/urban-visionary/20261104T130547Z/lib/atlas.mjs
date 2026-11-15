export function analyse(data) {
  const offres = new Map();
  const demandes = new Map();
  for (const flux of data.flux) {
    const table = flux.type === 'offre' ? offres : demandes;
    if (!table.has(flux.ressource)) table.set(flux.ressource, new Set());
    table.get(flux.ressource).add(flux.citoyen);
  }
  const goulets = [...demandes].filter(([ressource, citoyens]) =>
    citoyens.size >= 2 && !(offres.get(ressource)?.size)
  ).map(([ressource, citoyens]) => ({ ressource, demandes: citoyens.size }));
  const alliances = [];
  for (const [ressource, fournisseurs] of offres) {
    for (const fournisseur of fournisseurs) {
      for (const demandeur of demandes.get(ressource) || []) {
        if (fournisseur !== demandeur) alliances.push({ ressource, fournisseur, demandeur });
      }
    }
  }
  const circulationProuvee = data.echanges.filter(e =>
    e.statut === 'regle' && e.preuve?.reseau && e.preuve?.identifiant
  );
  return { goulets, alliances, circulationProuvee };
}

export function validate(data) {
  const errors = [];
  for (const key of ['citoyens', 'projets', 'flux', 'echanges']) {
    if (!Array.isArray(data[key])) errors.push(`${key} doit être un tableau`);
  }
  if (errors.length) return errors;
  const citoyens = new Set(data.citoyens.map(x => x.id));
  const projets = new Set(data.projets.map(x => x.id));
  const ids = new Set();
  for (const flux of data.flux) {
    if (ids.has(flux.id)) errors.push(`flux dupliqué: ${flux.id}`); else ids.add(flux.id);
    if (!['offre', 'besoin'].includes(flux.type)) errors.push(`type de flux invalide: ${flux.id}`);
    if (!citoyens.has(flux.citoyen)) errors.push(`citoyen inconnu: ${flux.id}`);
    if (flux.projet && !projets.has(flux.projet)) errors.push(`projet inconnu: ${flux.id}`);
    if (!flux.source) errors.push(`source absente: ${flux.id}`);
  }
  for (const e of data.echanges) {
    if (e.statut === 'regle' && (!e.preuve?.reseau || !e.preuve?.identifiant)) {
      errors.push(`preuve de règlement incomplète: ${e.id}`);
    }
  }
  return errors;
}
