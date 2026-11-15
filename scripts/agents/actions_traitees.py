# -*- coding: utf-8 -*-
"""Les reçus du routeur sont techniques : ils ne changent pas le monde."""
import io
import json
import os
import re


def terminee(racine, personnage, chemin):
    try:
        with io.open(chemin, encoding='utf-8-sig') as f:
            action = json.load(f)
        ref = action.get('ref')
        if not isinstance(ref, str) or not re.fullmatch(r'[a-zA-Z0-9_.-]+', ref):
            return False
        fichier = os.path.join(racine, '.agents-runtime', 'routages', personnage, ref + '.json')
        with io.open(fichier, encoding='utf-8-sig') as f:
            recu = json.load(f)
        mj = (recu.get('routage') or {}).get('mj') or {}
        return (recu.get('version') == 'routage-presence/1'
                and recu.get('joueur_id') == personnage and recu.get('ref') == ref
                and not recu.get('erreur')
                and os.path.normcase(os.path.abspath(recu.get('action', '')))
                    == os.path.normcase(os.path.abspath(chemin))
                and mj.get('appele') is True
                and bool(str(mj.get('resultat') or '').strip()))
    except (OSError, ValueError, TypeError, AttributeError):
        return False
