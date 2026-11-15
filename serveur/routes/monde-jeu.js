// GET /entites, /gens — les gens et les lieux, servis au décor.
const fs = require("fs");
const path = require("path");
const { DEPOT, ETAT } = require("../http");
const { envoyer } = require("../http");
const { portraitDefaut, portraitFrais } = require("../peinture").portraits; // LA PORTE serveur de peinture
const { qui } = require("../http");
const { manifeste } = require("../racines");
const { filtreConnus } = require("../monde/connus");

function traiter(req, res, url) {
  if (req.method === "GET") {
    if (url === "/entites") {
      try {
        const lire = (f) => JSON.parse(fs.readFileSync(path.join(ETAT, f), "utf-8"));
        const vus = new Set();
        const entites = [];
        const ajouter = (id, type, noms) => {
          const propres = noms.filter((n) => n && n.length > 2 && !vus.has(n.toLowerCase()));
          if (!propres.length) return;
          propres.forEach((n) => vus.add(n.toLowerCase()));
          entites.push({ id, type, noms: propres });
        };
        const siegeE = qui(req, url);
        const connuE = filtreConnus(manifeste(), siegeE && siegeE.personnage_id, lire) || (() => true);
        const persos = lire("personnages.json").filter(connuE);
        const prenoms = {};
        persos.forEach((p) => {
          const t = p.nom.split(/[ ,]/)[0];
          prenoms[t] = (prenoms[t] || 0) + 1;
        });
        persos.forEach((p) => {
          const noms = [p.nom.split(",")[0].trim()];
          const prenom = p.nom.split(/[ ,]/)[0];
          if (prenoms[prenom] === 1) noms.push(prenom);
          ajouter(p.id, "personnage", noms);
        });
        lire("lieux.json").forEach((l) => ajouter(l.id, "lieu", [l.nom]));
        lire("maisons.json").forEach((m) => ajouter(m.id, "maison", [m.nom]));
        // LES BÊTES VIENNENT DU MONDE, PLUS DE CETTE LIGNE (9.9). Ces neuf-là
        // étaient écrites ici, donc elles partaient avec N'IMPORTE quel monde :
        // le monde d'épreuve, qui n'a ni Westeros ni dragons, servait Caraxès et
        // Vhagar dès sa première requête. Une table absente ne rend rien, et
        // c'est la bonne réponse — un monde sans bêtes n'en a pas.
        (() => {
          let d;
          try { d = JSON.parse(fs.readFileSync(path.join(ETAT, "dragons.json"), "utf-8")); }
          catch (e) { return; }
          const l = Array.isArray(d) ? d
            : (Object.values(d).find((v) => Array.isArray(v)) || []);
          l.forEach((x) => {
            if (x && x.id && x.nom) ajouter(x.id, x.type || "dragon", [x.nom]);
          });
        })();
        return envoyer(res, 200, JSON.stringify({ entites }));
      } catch (e) {
        return envoyer(res, 200, JSON.stringify({ entites: [], erreur: String(e) }));
      }
    }
    // Les gens : qui est qui, et de quel côté. Une vue de mémoire, pas de
    // renseignement — on n'y donne NI position, NI intentions, NI allégeance
    // réelle : le nom, le rôle, la maison, et le camp affiché.
    if (url === "/gens") {
      try {
        const lire = (f) => JSON.parse(fs.readFileSync(path.join(ETAT, f), "utf-8"));
        const maisons = {};
        lire("maisons.json").forEach((m) => {
          maisons[m.id] = m;
          maisons[m.id.replace(/^maison-/, "")] = m;
        });
        // Qui porte la couronne du « joueur » sur CET ecran : celui qui
        // regarde, pas celui du journal. A deux, le journal designe Rhaenyra —
        // l'ecran d'Aurore marquait donc la reine comme le personnage joue.
        const siege = qui(req, url);
        let joueur_id = (siege && siege.personnage_id) || null;
        if (!joueur_id) {
          try { joueur_id = lire("journal.json").personnage_joueur_id || null; } catch (e) {}
        }
        const connu = filtreConnus(manifeste(), siege && siege.personnage_id, lire) || (() => true);
        const gens = lire("personnages.json")
          .filter((p) => p.etat !== "mort" && connu(p))
          .map((p) => {
            const m = maisons[p.maison_id] || null;
            // Tout le monde a un rond : faute de portrait dessiné, la
            // silhouette anonyme tient la place.
            let portrait_svg = "";
            const f = p.portrait && p.portrait.fichier;
            if (f) {
              try { portrait_svg = fs.readFileSync(path.join(DEPOT, f), "utf-8"); } catch (e) {}
            }
            // LE CHAMP `portrait.fichier` N'EST PAS UNE CONDITION D'EXISTENCE.
            // Il manquait à une bonne part des fiches, et ces gens-là gardaient
            // la silhouette anonyme alors que leur médaillon était peint et
            // posé sur le disque — un manque invisible, puisque rien n'échoue.
            // `medaillons.py` écrit toujours `ecrans/portraits/<id>.svg` : cet
            // id EST l'adresse. On la tente donc quand le champ ne dit rien,
            // et peindre un visage suffit désormais à le faire paraître.
            if (!portrait_svg) portrait_svg = portraitFrais(p.id) || "";
            if (!portrait_svg) portrait_svg = portraitDefaut(p.nom || p.id);
            return {
              id: p.id, nom: p.nom, titre: p.titre || "",
              maison_id: m ? m.id : null,
              // une maison sans fiche (les grands lointains : Stark, Arryn…)
              // garde tout de même son nom, tiré de son id
              maison: m ? m.nom : p.maison_id
                ? p.maison_id.replace(/^maison-/, "").replace(/-/g, " ")
                    .replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase())
                : "Sans maison",
              camp: m ? (m.allegeance_affichee || "neutre") : "neutre",
              joueur: p.id === joueur_id,
              portrait_svg,
            };
          });
        return envoyer(res, 200, JSON.stringify({ gens }));
      } catch (e) {
        return envoyer(res, 200, JSON.stringify({ gens: [], erreur: String(e) }));
      }
    }
  }
  return false;
}

module.exports = traiter;
