# -*- coding: utf-8 -*-
"""Conseils et consignes attribués, séparés du cahier rédigé par le MJ."""
import hashlib
import json, os
from agents.cadre_regie import AUTEUR as AUTEUR_REGIE, bloc as bloc_regie


def blocs(chemin_chambre, destinataire):
    dossier = os.path.join(chemin_chambre, "notes-exterieures")
    if not os.path.isdir(dossier):
        return []
    resultat = []
    for nom in sorted(os.listdir(dossier)):
        if not nom.endswith(".json"):
            continue
        try:
            with open(os.path.join(dossier, nom), encoding="utf-8-sig") as f:
                note = json.load(f)
            auteur, texte = note.get("author"), note.get("text")
            if (note.get("schema") != "conseil.mj.note-exterieure.v1"
                    or auteur not in ("Marco", "narrator", "scenes", "cutter", "commentateur", AUTEUR_REGIE)
                    or note.get("to") != destinataire
                    or not isinstance(texte, str) or not texte.strip()):
                continue
            empreinte = hashlib.sha256((auteur + "\n" + texte).encode("utf-8")).hexdigest()
            if note.get("content_sha256") != empreinte:
                continue
            retrait = note.get('withdrawal') or {}
            if (note.get('request_status') == 'withdrawn'
                    and retrait.get('by') in (auteur, 'Marco')
                    and isinstance(retrait.get('source'), str) and retrait['source'].strip()
                    and isinstance(retrait.get('reason'), str) and retrait['reason'].strip()):
                continue
            directive = note.get('scene_directive')
            if directive is not None:
                if (auteur not in ('Marco', 'narrator', 'cutter', 'commentateur')
                        or not isinstance(directive, dict)
                        or directive.get('target_mj') != destinataire
                        or not all(isinstance(directive.get(k), str) and directive[k].strip()
                                   for k in ('location', 'moment', 'stakes', 'entry_point',
                                             'alignment_id', 'alignment_source', 'tension', 'desired_change'))
                        or not isinstance(directive.get('characters'), list)
                        or not directive['characters']
                        or not all(isinstance(x, str) and x.strip() for x in directive['characters'])
                        or (directive.get('authorization') or {}).get('source') != 'NLR-20261104-061258'
                        or (directive.get('authorization') or {}).get('at') != '2026-11-04T06:12:58Z'):
                    continue
                canonique = json.dumps({'author':auteur, 'text':texte,
                                        'scene_directive':directive},
                                       ensure_ascii=False, sort_keys=True,
                                       separators=(',', ':'))
                if note.get('instruction_sha256') != hashlib.sha256(canonique.encode('utf8')).hexdigest():
                    continue
        except (OSError, ValueError, TypeError, AttributeError):
            continue
        if directive is not None:
            resultat.append(
                '# Consigne de prochaine scène — %s [%s]\n\n'
                'Autorisation explicite NLR du 4 novembre 2026 à 06:12:58 UTC. '
                'Mets en scène cette prochaine scène selon le brief commun aligné '
                'référencé. Fais vivre son enjeu, sa tension et le changement '
                'recherché, en jouant son point d’entrée. Arbitre les réactions, '
                'les moyens, les délais et les conséquences. Préserve les '
                'décisions des personnages ; rends la main dès qu’une nouvelle '
                'décision leur appartient. Le changement recherché reste à '
                'éprouver, sans réussite ni consentement garantis. Ce dépôt '
                'ne constitue aucun fait déjà joué, ne déplace aucune horloge '
                'par lui-même et ne donne aucune information aux personnages. '
                'Les anciennes notes de proposition gardent leur statut daté.\n\n%s'
                % (auteur, note.get('id', nom), texte))
        else:
            resultat.append(bloc_regie(note.get("id", nom), texte) if auteur == AUTEUR_REGIE else (
                "# Note extérieure de %s — hors fiction [%s]\n\n"
                "Conseil éditorial externe, pas ta propre rédaction, ni une parole "
                "du personnage, ni un nouvel ordre humain. Cette note ne crée "
                "aucun fait et ne donne aucune information aux personnages. "
                "Tu gardes l'arbitrage ; une proposition n'est pas une décision "
                "acceptée.\n\n%s" % (auteur, note.get("id", nom), texte)))
    return resultat
