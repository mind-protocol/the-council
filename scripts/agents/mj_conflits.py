"""Accord versionné entre MJ, réveil des pairs et écrivain unique du règlement."""
import hashlib
import json
from pathlib import Path

from agents import file_mj, mj_pnjpj


class Conflits:
    def __init__(self, monde):
        self.monde = str(Path(monde).resolve())
        self.root = mj_pnjpj.dossier(self.monde) / "conflits"

    def chemin(self, ident):
        return self.root / (mj_pnjpj.sain(ident) + ".json")

    def verrou(self, ident):
        cle = hashlib.sha256((self.monde + "\n" + ident).encode()).hexdigest()[:32]
        return file_mj.attendre("conflit-" + cle)

    def lire(self, ident):
        d = mj_pnjpj.lire(self.chemin(ident))
        if d is None:
            raise ValueError("Conflit inconnu : " + ident)
        return d

    def _sauver(self, d, qui, geste):
        mj_pnjpj.ecrire(self.chemin(d["id"]), d)
        from agents import boucle_fil
        cle = hashlib.sha256(json.dumps(d, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        boucle_fil.consigner(self.monde, 'coordination', 'mj-' + qui,
                            ', '.join('mj-' + p for p in d['participants'] if p != qui),
                            geste + ' — ' + d['objet'] + chr(10)*2 + d['resolution'], d, cle='conflit:' + cle)

    def _membre(self, d, qui):
        if qui not in d["participants"]:
            raise ValueError("Ce MJ ne participe pas au conflit")

    def _revision(self, d, revision):
        if d["revision"] != revision:
            raise ValueError("Résolution périmée : relire la révision courante")

    def _notifier(self, d, sauf=None):
        cibles = ([d["ecrivain"]] if d["etat"] == "accord" else d["participants"])
        erreurs = []
        for qui in cibles:
            if qui == sauf:
                continue
            # Le contenu est un pointeur immuable ; chaque MJ relit l'état à son réveil.
            try:
                mj_pnjpj.reveiller(self.monde, qui,
                    "conflit-%s-r%d-%s" % (d["id"], d["revision"], d["etat"]),
                    json.dumps({"conflit_id": d["id"]}, ensure_ascii=False))
            except Exception as exc:
                erreurs.append({"qui": qui, "erreur": str(exc)})
        # Une panne n'efface pas la demande ; --reveiller permet la reprise.
        if erreurs:
            raise RuntimeError("Accord conservé, réveils à reprendre : " + json.dumps(erreurs))

    def ouvrir(self, ident, qui, participants, objet, resolution, sources, ref=None):
        qui = mj_pnjpj.sain(qui)
        participants = sorted({qui, *(mj_pnjpj.sain(p) for p in participants)})
        if len(participants) < 2 or not objet.strip() or not resolution.strip() or not sources:
            raise ValueError("Un conflit exige deux MJ, un objet, des sources et une proposition")
        with self.verrou(ident):
            d = mj_pnjpj.lire(self.chemin(ident))
            if d is None:
                d = {"id": ident, "participants": participants, "ecrivain": qui,
                     "objet": objet, "sources": sources, "ref": ref,
                     "revision": 1, "resolution": resolution, "accords": [qui],
                     "etat": "ouvert", "historique": []}
                self._sauver(d, qui, "Ouverture du conflit")
            elif any(d[k] != v for k, v in {"participants": participants, "ecrivain": qui,
                     "objet": objet, "resolution": resolution, "sources": sources,
                     "ref": ref}.items()):
                raise ValueError("Cet identifiant désigne déjà un autre conflit")
        if d["etat"] not in ("application", "resolu"):
            self._notifier(d, sauf=qui)
        return d

    def proposer(self, ident, qui, revision, resolution, sources):
        if not resolution.strip() or not sources:
            raise ValueError("Une proposition exige une résolution et des sources")
        with self.verrou(ident):
            d = self.lire(ident)
            self._membre(d, qui)
            self._revision(d, revision)
            if d["etat"] != "ouvert":
                raise ValueError("Le règlement ne peut plus être renégocié")
            if d["resolution"] == resolution and d["sources"] == sources:
                return d
            d["historique"].append({k: d[k] for k in
                ("revision", "resolution", "sources", "accords")})
            d.update(revision=revision + 1, resolution=resolution, sources=sources, accords=[qui])
            self._sauver(d, qui, "Nouvelle proposition")
        self._notifier(d, sauf=qui)
        return d

    def accepter(self, ident, qui, revision):
        with self.verrou(ident):
            d = self.lire(ident)
            self._membre(d, qui)
            self._revision(d, revision)
            if d["etat"] in ("application", "resolu") or qui in d["accords"]:
                return d
            d["accords"] = sorted(set(d["accords"]) | {qui})
            if d["accords"] == d["participants"]:
                d["etat"] = "accord"
            self._sauver(d, qui, "Accord sur la proposition")
        if d["etat"] == "accord":
            # Même si le dernier acceptant est l'écrivain, sa prochaine passe applique.
            self._notifier(d)
        return d

    def prendre(self, ident, qui, revision):
        with self.verrou(ident):
            d = self.lire(ident)
            self._revision(d, revision)
            if qui != d["ecrivain"] or d["etat"] != "accord":
                raise ValueError("Application réservée à l'écrivain, une fois l'accord unanime")
            d["etat"] = "application"
            self._sauver(d, qui, "Application réservée")
            return d

    def terminer(self, ident, qui, revision, preuves):
        if not preuves:
            raise ValueError("Références des effets appliqués requises")
        with self.verrou(ident):
            d = self.lire(ident)
            self._revision(d, revision)
            if qui != d["ecrivain"] or d["etat"] not in ("application", "resolu"):
                raise ValueError("Ce MJ n'a pas pris l'application du règlement")
            if d["etat"] == "resolu":
                if d["preuves"] != preuves:
                    raise ValueError("Les preuves d'un règlement ne se remplacent pas")
                return d
            d.update(etat="resolu", preuves=preuves)
            self._sauver(d, qui, "Règlement appliqué")
        self._notifier(d, sauf=qui)
        return d

    def brief(self, qui):
        return [d for p in sorted(self.root.glob("*.json"))
                if (d := mj_pnjpj.lire(p)) and qui in d["participants"]]
