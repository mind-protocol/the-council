// Le souverain tenu par l'IA dans un camp qui commande par cavaliers (livret, chapitre 13 bis).
//
// Un souverain humain a un chef des armées qui écrit ses lettres (outils/messages-commandants.mjs). Un souverain tenu
// par l'IA (Otto, tant que l'IA tient son siège) les écrit lui-même : sa feuille porte des LETTRES à ses commandants
// (mission, limite, imprévu, compte rendu) et des ordres directs pour ce qui n'est dans aucune bataille. Tout le reste
// est le système commun : la voix ou le cavalier (outils/cavaliers.mjs), les commandants joués par l'IA avec les
// verbes du catalogue (serveur.mjs, jouerCommandants), leurs rapports (outils/rapports.mjs), la vue par rapports
// (outils/vues.mjs).
//
// Trois choses ici, pour n'importe quel camp :
//   1. LE SIÈGE DES CAPITAINES. Un camp à cavaliers a besoin d'un siège tenu par l'IA pour jouer ses commandants : un
//      lieutenant (Daemon), ou un siège d'état-major (outils/sieges.mjs). Quand un camp inscrit dans
//      echelles/ville.json → « commandants.camps » n'en a aucun, la table pose « capitaines_<camp> » dans partie.json ;
//      elle l'ôte quand le camp n'est plus inscrit. C'est ce qui fait de « commandants.camps » le seul interrupteur.
//   2. LA CONSIGNE du souverain IA (prompts/souverain-cavaliers.md, plus ses batailles, ses cavaliers, ce qu'il
//      commande en personne), ajoutée à prompts/ia-adverse.md à la place des consignes de l'ancien commandement.
//   3. SA FEUILLE : les lettres deviennent des ordres de bataille qui portent « message », comme celles du chef des
//      armées ; ce qui ne peut pas partir est écarté et dit dans « avertissements », sans faire refuser la feuille.
//
// Aucune lecture de la vérité ni de l'autre camp : seulement la vue du camp, que le serveur prête.
import fs from 'node:fs';
import { reglages, actif, souverainsDe, lieutenantsDe } from './cavaliers.mjs';
import { tenuParIA } from './sieges.mjs';

export const siegeCapitaines = (camp) => `capitaines_${camp}`;
const POSE_PAR = 'commandants';
const NOM_CAMP = { noirs: 'Noirs', verts: 'Verts' };

/**
 * Ce qu'il faut changer aux sièges pour que chaque camp à cavaliers ait qui joue ses commandants. Fonction pure.
 * Rend { poser: [{ id, camp, chef }], oter: [id] }. On ne pose que dans une partie « contre l'IA » ; on n'ôte que les
 * sièges posés ici (« pose_par »), jamais ceux de l'installation.
 */
export function accordEtatMajor(partie, echelle, batailles) {
  const poser = [], oter = [], sieges = partie?.sieges || {};
  for (const camp of [...new Set(Object.values(sieges).map((s) => s.camp).filter(Boolean))]) {
    const poses = Object.keys(sieges).filter((s) => sieges[s].camp === camp && sieges[s].etat_major && sieges[s].pose_par === POSE_PAR);
    if (!actif(echelle, camp, batailles)) { oter.push(...poses); continue; }
    if (partie.mode !== 'ia' || lieutenantsDe(partie, echelle, camp).length) continue;      // un lieutenant ou des capitaines jouent déjà les commandants
    const souv = souverainsDe(partie, echelle, camp);
    if (souv.length && !sieges[siegeCapitaines(camp)]) poser.push({ id: siegeCapitaines(camp), camp, chef: souv[0] });
  }
  return { poser, oter };
}
export const siegeEtatMajor = ({ camp, chef }, tour) => ({
  nom: `Les capitaines des ${NOM_CAMP[camp] || camp}`, role: "Les commandants de bataille du camp, joués par l'IA : chacun ne sait que ce que sa bataille voit",
  camp, couleur: '#6b5a4a', tenu_par: 'ia', etat_major: chef, pose_par: POSE_PAR, pose_au_tour: tour,
});

const court = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
// Une partie de lettre trop longue n'est plus coupée au milieu d'un mot ni en silence : on garde les phrases entières
// qui tiennent (à défaut, les mots entiers), et on le DIT au souverain, qui relit ses avertissements au tour suivant.
// `dire` reçoit ce qui a été perdu : (longueur d'origine, derniers mots gardés).
export function tailler(v, n, dire = null) {
  const t = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  if (t.length <= n) return t;
  const tete = t.slice(0, n), phrase = Math.max(tete.lastIndexOf('. '), tete.lastIndexOf(' ; '), tete.lastIndexOf('! '), tete.lastIndexOf('? '));
  const garde = (phrase >= n * 0.5 ? tete.slice(0, phrase + 1) : tete.slice(0, Math.max(tete.lastIndexOf(' '), 1))).trim();
  if (dire) dire(t.length, garde.split(' ').slice(-5).join(' '));
  return garde;
}
const idDe = (x) => (x && typeof x === 'object' ? x.id : x);

/**
 * La feuille d'un souverain IA, mise au format commun. Fonction pure.
 * corps : { lettres: [{ bataille, mission, limite, imprevu, compte_rendu, lieu }], ordres: [ordres directs, réorganisations] }
 * ctx : { batailles: [{ id, nom, a_moi, chef: { pion }, membres: [{ id }] }], miennes: Map(id → pion de la vue), hors: Set(types hors bataille), limite }
 * Les lettres passent d'abord, dans l'ordre écrit : c'est l'ordre dans lequel les cavaliers sont servis.
 */
export function convertir(corps, ctx) {
  const av = [], ordres = [], servies = new Set();
  const bats = (ctx.batailles || []).filter((b) => b.a_moi), enBataille = new Map();
  for (const b of bats) for (const m of b.membres || []) enBataille.set(m.id, b);
  const lettre = (m) => {
    const dite = court(String(idDe(m?.bataille) ?? ''), 60) || '?', b = bats.find((x) => x.id === idDe(m?.bataille));
    const coupe = (partie, n) => (long, fin) => av.push(`lettre pour « ${b?.nom || dite} » : ta ${partie} faisait ${long} signes pour ${n} permis ; elle s'arrête à « … ${fin} » et le commandant n'a PAS lu la suite. Redis-lui l'essentiel, en plus court`);
    const mission = tailler(m?.mission, 900, b ? coupe('mission', 900) : null);
    if (!b) return av.push(`lettre écartée : « ${dite} » n'est pas une de tes batailles`);
    if (servies.has(b.id)) return av.push(`lettre écartée : une seconde lettre pour « ${b.nom} » sur la même feuille`);
    if (!mission) return av.push(`lettre écartée : la lettre pour « ${b.nom} » n'a pas de mission`);
    servies.add(b.id);
    const limite = tailler(m.limite, 600, coupe('limite', 600)), imprevu = tailler(m.imprevu, 900, coupe('conduite devant l’imprévu', 900)), compte_rendu = tailler(m.compte_rendu, 400, coupe('demande de compte rendu', 400));
    ordres.push({
      bataille: b.id, verbe: { libelle: 'Message au commandant', libre: true }, quand: 'immédiatement',
      lieu: m.lieu && Number.isFinite(m.lieu.x) && Number.isFinite(m.lieu.y) ? { x: m.lieu.x, y: m.lieu.y } : null,
      but: mission, arret: limite.slice(0, 400), condition: imprevu, message: { mission, limite, imprevu, compte_rendu },
    });
  };
  const brut = Array.isArray(corps) ? { ordres: corps } : corps && typeof corps === 'object' ? corps : {};
  for (const m of Array.isArray(brut.lettres) ? brut.lettres.slice(0, 24) : []) lettre(m);
  for (const o of Array.isArray(brut.ordres) ? brut.ordres : []) {
    if (!o || typeof o !== 'object') continue;
    if (o.reorganisation) {
      const tr = ctx.miennes.get(idDe(o.reorganisation.troupe)), action = o.reorganisation.action === 'detacher' ? 'detacher' : 'rattacher';
      const de = tr ? enBataille.get(tr.id) : null, vers = bats.find((x) => x.id === idDe(o.bataille));
      if (!tr || ctx.hors.has(tr.type)) { av.push(`réorganisation écartée : « ${court(String(idDe(o.reorganisation.troupe) ?? ''), 60)} » ne se range dans aucune bataille`); continue; }
      if (action === 'detacher' ? !de || de.chef?.pion === tr.id : !vers || de?.id === vers.id) { av.push(`réorganisation écartée : ${action} ${tr.nom} ne se peut pas (bataille inconnue, déjà faite, ou la troupe porte le chef)`); continue; }
      ordres.push({ ...o, reorganisation: { action, troupe: tr.id } });
      continue;
    }
    if (o.message?.mission && o.bataille) { lettre({ bataille: o.bataille, lieu: o.lieu, ...o.message }); continue; }      // une lettre écrite à l'ancienne place
    if (o.bataille) { av.push(`ordre de bataille écarté (« ${court(String(idDe(o.bataille)), 60)} ») : un souverain n'ordonne pas à une bataille, il écrit à son commandant (lettres)`); continue; }
    const f = ctx.miennes.get(idDe(o.unite));
    if (!f) { av.push(`ordre écarté : « ${court(String(idDe(o.unite) ?? ''), 60)} » n'est pas un de tes pions`); continue; }
    if (enBataille.has(f.id)) { av.push(`ordre direct écarté : ${f.nom} est dans « ${enBataille.get(f.id).nom} » — écris à son commandant`); continue; }
    if (!court(typeof o.verbe === 'string' ? o.verbe : o.verbe?.libelle || o.verbe?.id, 120) || !court(o.but, 4000)) { av.push(`ordre écarté : il manque le verbe ou le but pour ${f.nom}`); continue; }
    ordres.push(typeof o.verbe === 'object' && o.verbe && !o.verbe.libelle ? { ...o, verbe: { ...o.verbe, libelle: String(o.verbe.id) } } : o);
  }
  if (ordres.length > ctx.limite) { av.push(`${ordres.length - ctx.limite} lettre(s) ou ordre(s) en trop écarté(s) : ${ctx.limite} au plus par tour`); ordres.length = ctx.limite; }
  const { lettres, ...reste } = brut;
  return { ...reste, ordres, avertissements: [...(Array.isArray(brut.avertissements) ? brut.avertissements : []), ...av].slice(0, 10) };
}

/** Comment un souverain IA rend sa feuille (remplace {{rendre}} dans prompts/ia-adverse.md). */
export const RENDRE = "écris-la dans le fichier `feuille.json`, à la racine de ton dossier de travail : un objet JSON `{ \"lettres\": [ … ], \"ordres\": [ … ] }`, tel que le décrit la fin de ces consignes (« TU COMMANDES PAR CAVALIERS »). La table la vérifie et l'enregistre à ta place.";

/**
 * d : ce que le serveur prête — lirePartie, lireOuNul(...chemin), ecrireJson(rel, o), abs(...chemin), contexte(ech), lireVue(ech, camp),
 * bataillesPour(c, camp, forces, siege), commande(cfg, siege, pion), horsBataille (Set), limiteOrdres(cfg, phase, siege),
 * acheminement(c, ech, camp, siege, vue, bataille), cavaliersAuDepart(cfg, camp),
 * arbitreLance(ech, tour) : l'arbitre de ce tour est-il lancé ou en file ?  refaire(ech, tour, siege) : ce siège IA refait sa feuille du tour.
 */
export function creerSouverainIA(d) {
  const batailles = () => d.lireOuNul('etat', 'batailles.json');
  /** Ce siège est-il un souverain tenu par l'IA, dans un camp qui commande par cavaliers ? */
  function pourSiege(siege, ech) {
    try {
      if (ech !== 'ville') return false;
      const partie = d.lirePartie(), cfg = d.contexte(ech).cfg, camp = partie.sieges[siege]?.camp;
      return !!camp && !partie.sieges[siege].etat_major && tenuParIA(partie, siege) && actif(cfg, camp, batailles()) && souverainsDe(partie, cfg, camp).includes(siege);
    } catch { return false; }
  }
  /** Les capitaines d'un camp à cavaliers qui n'ont encore aucune vue de bataille (le tour de la bascule) : ils ne rendent rien. */
  function capitainesSansVue(siege, ech, vues) {
    try {
      if (ech !== 'ville' || vues) return false;
      const partie = d.lirePartie(), s = partie.sieges[siege];
      return !!s?.etat_major && actif(d.contexte(ech).cfg, s.camp, batailles());
    } catch { return false; }
  }

  function contexteDe(siege, ech) {
    const partie = d.lirePartie(), c = d.contexte(ech), camp = partie.sieges[siege].camp, vue = d.lireVue(ech, camp) || { forces: [] };
    const bs = d.bataillesPour(c, camp, vue.forces || [], siege);
    const miennes = new Map((vue.forces || []).filter((f) => d.commande(c.cfg, siege, f)).map((f) => [f.id, f]));
    return { partie, c, camp, vue, bs, miennes, limite: d.limiteOrdres(c.cfg, partie.echelles[ech].phase, siege) };
  }
  /** La feuille lue dans le bac, mise au format commun ; inchangée pour tout autre siège. */
  function feuille(siege, ech, corps) {
    if (!pourSiege(siege, ech)) return corps;
    const x = contexteDe(siege, ech);
    const rendu = convertir(corps, { batailles: x.bs, miennes: x.miennes, hors: d.horsBataille, limite: x.limite });
    if (rendu.avertissements.length) console.log(`  IA : feuille de ${siege} — ${rendu.avertissements.length} lettre(s) ou ordre(s) écarté(s) (dits dans ses avertissements)`);
    return rendu;
  }

  /** Ce que la table ajoute à prompts/ia-adverse.md pour un souverain IA : la règle, puis sa situation de commandement. */
  function consigne(siege, ech) {
    const x = contexteDe(siege, ech), tour = x.partie.echelles[ech].tour, R = reglages(x.c.cfg);
    let regle = '';
    try { regle = fs.readFileSync(d.abs('prompts', 'souverain-cavaliers.md'), 'utf8'); } catch { /* sans le fichier : la situation seule */ }
    regle = regle.replaceAll('{{nom}}', x.partie.sieges[siege].nom || siege).replaceAll('{{camp}}', x.camp).replaceAll('{{limite}}', String(x.limite));
    const miennes = x.bs.filter((b) => b.a_moi), dedans = new Set(miennes.flatMap((b) => b.membres.map((m) => m.id)));
    const su = new Map((x.vue.cavaliers?.batailles || []).map((b) => [b.id, b]));
    const lignes = miennes.map((b) => {
      const a = d.acheminement(x.c, ech, x.camp, siege, x.vue, b), k = su.get(b.id);
      const nouvelles = !k ? 'aucun rapport encore' : `dernier rapport au tour ${k.rapport_du_tour ?? '?'}${k.cavalier_en_route ? ', son cavalier est en route vers toi' : ''}`;
      // par cavalier : dire la distance, la portée de voix et ce que la lettre coûte, pour que le souverain pèse où il se tient.
      // Avec la réaction immédiate, une lettre d'un souverain IA qui arrive dans le tour joue à la minute où le cavalier
      // atteint le commandant (serveur.mjs, reagirAuxLettresIA) ; sinon elle joue au tour dit.
      let trajet = a?.texte || 'par un trajet inconnu';
      if (a?.moyen === 'cavalier' && a.voix_m) {
        const ou = a.distance_m != null ? `ton commandant est à ${a.distance_m} m de toi, hors de voix (${a.voix_m} m)` : `ton commandant est hors de voix (${a.voix_m} m)`;
        const dansLeTour = x.c.cfg.commandants?.reaction_immediate === true && a.minutes < a.duree_tour_min;
        trajet = `par cavalier : ${ou} ; ${dansLeTour ? `ta lettre l'atteint vers la minute ${a.minutes} de ce tour si la route est libre, et ses nouveaux ordres ne partent qu'à ce moment-là` : `ta lettre jouera au tour ${a.agit_au_tour}`}. ${a.route ? `Route du cavalier : ${a.route}. ` : ''}À moins de ${a.voix_m} m de lui, il refait ses ordres sans délai`;
      }
      return `- \`${b.id}\` — « ${b.nom} », commandant : ${b.chef.nom || '?'} ; troupes : ${b.membres.map((m) => m.nom).join(', ') || '?'}. Ta lettre lui parviendrait ${trajet}. Nouvelles : ${nouvelles}.`;
    });
    const directs = [...x.miennes.values()].filter((f) => !dedans.has(f.id));
    const cav = x.vue.cavaliers || d.cavaliersAuDepart(x.c.cfg, x.camp);
    const enCourse = (cav?.en_course || []).map((k) => `vers ${k.vers}, ${k.etat || 'de retour au tour ' + (k.retour_prevu ?? '?')}`).join(' ; ');
    return [
      '', '---', regle.trim(), '',
      `TA SITUATION DE COMMANDEMENT, AU TOUR ${tour}.`,
      miennes.length ? 'Tes batailles (désigne chacune par son identifiant exact) :' : "Tu n'as aucune bataille : tout se commande par ordre direct.", ...lignes,
      directs.length ? `Ce que tu commandes en personne, par un ordre direct (dans \`ordres\`) : ${directs.map((f) => `${f.nom} [${f.id}]`).join(' ; ')}.` : "Rien n'est hors bataille : tu n'as aucun ordre direct à donner.",
      cav ? `Tes cavaliers : ${cav.libres} libre(s) sur ${cav.total}${enCourse ? ` ; en course : ${enCourse}` : ''}. Une lettre ou un ordre qui ne passe pas à la voix prend un cavalier (${R.kmh.route} km/h sur route, ${R.kmh.ville} en ville, ${R.kmh.ruelle} en ruelle, ${R.trouver_min} minutes pour trouver le chef).` : '',
      `Ce tour : ${x.limite} lettres et ordres au plus, tout compris.`, '',
    ].filter((l) => l != null).join('\n');
  }

  /**
   * Met les sièges d'accord avec « commandants.camps » : pose ou ôte les capitaines d'un camp. Rien tant que
   * l'arbitre du tour est lancé (la bascule attend le tour suivant). Les souverains IA du camp refont leur feuille
   * du tour en cours, écrite selon l'autre règle. Rend ce qui a été fait, ou null.
   */
  function accorder(ech) {
    try {
      if (ech !== 'ville') return null;
      const partie = d.lirePartie();
      if (partie.echelle !== ech) return null;
      const tour = partie.echelles[ech].tour, { poser, oter } = accordEtatMajor(partie, d.lireOuNul('echelles', 'ville.json') || {}, batailles());
      if (!poser.length && !oter.length) return null;
      if (d.arbitreLance(ech, tour)) return null;
      const camps = new Set();
      for (const s of oter) { camps.add(partie.sieges[s].camp); delete partie.sieges[s]; }
      for (const p of poser) { camps.add(p.camp); partie.sieges[p.id] = siegeEtatMajor(p, tour); }
      d.ecrireJson('partie.json', partie);
      const refaits = Object.keys(partie.sieges).filter((s) => camps.has(partie.sieges[s].camp) && !partie.sieges[s].etat_major && tenuParIA(partie, s));
      for (const s of refaits) d.refaire(ech, tour, s);
      console.log(`  commandement par cavaliers : ${[...poser.map((p) => `siège « ${p.id} » posé`), ...oter.map((s) => `siège « ${s} » ôté`)].join(', ')} au tour ${tour}${refaits.length ? ` ; ${refaits.join(', ')} refait sa feuille du tour` : ''}`);
      return { poser: poser.map((p) => p.id), oter, refaits };
    } catch (e) { console.error(`  commandement par cavaliers : sièges non accordés : ${e.message}`); return null; }
  }

  /** Ce que ce souverain commande en personne : ses pions qui ne sont dans aucune de ses batailles. */
  function directs(siege, ech) {
    const x = contexteDe(siege, ech), dedans = new Set(x.bs.filter((b) => b.a_moi).flatMap((b) => b.membres.map((m) => m.id)));
    return [...x.miennes.values()].filter((f) => !dedans.has(f.id));
  }
  return { pourSiege, capitainesSansVue, feuille, consigne, directs, accorder, RENDRE };
}
