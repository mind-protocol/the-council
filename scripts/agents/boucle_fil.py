"""Fil d'observation commun de la boucle, hors fiction et sans appel de modèle."""
import argparse
from contextlib import closing
import datetime
import json
from pathlib import Path
import sqlite3
import sys
import uuid


def chemin(monde):
    return Path(monde) / '.agents-runtime' / 'mj-pnjpj' / 'boucle.sqlite'


def consigner(monde, genre, de, vers, texte, donnees=None, cle=None):
    """Append atomique, ordre global SQLite ; une même clé ne se rejoue pas."""
    try:
        fichier = chemin(monde)
        fichier.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(str(fichier), timeout=15)) as db, db:
            db.execute('''CREATE TABLE IF NOT EXISTS messages (
                seq INTEGER PRIMARY KEY AUTOINCREMENT, cle TEXT UNIQUE NOT NULL,
                at TEXT NOT NULL, genre TEXT NOT NULL, de TEXT NOT NULL,
                vers TEXT NOT NULL, texte TEXT NOT NULL, donnees TEXT NOT NULL)''')
            db.execute('INSERT OR IGNORE INTO messages (cle,at,genre,de,vers,texte,donnees) VALUES (?,?,?,?,?,?,?)',
                       (cle or str(uuid.uuid4()), datetime.datetime.now(datetime.timezone.utc).isoformat(),
                        genre, str(de), str(vers), str(texte or ''),
                        json.dumps(donnees or {}, ensure_ascii=False)))
        return True
    except (OSError, sqlite3.Error) as exc:
        # Un problème d'observation ne doit pas rejouer ou perdre une action du jeu.
        print('Fil de boucle indisponible : %s' % exc, file=sys.stderr)
        return False


def lire(monde, apres=None, avant=None, limite=200):
    fichier = chemin(monde)
    if not fichier.exists():
        return {'items': [], 'debut': 0, 'curseur': 0, 'total': 0}
    limite = max(1, min(200, int(limite)))
    # Une simple consultation ne crée ni base, ni table, ni événement.
    db = sqlite3.connect(fichier.resolve().as_uri() + '?mode=ro', uri=True, timeout=5)
    db.row_factory = sqlite3.Row
    try:
        total = db.execute('SELECT COALESCE(MAX(seq),0) FROM messages').fetchone()[0]
        if apres is not None:
            rows = db.execute('SELECT * FROM messages WHERE seq>? ORDER BY seq LIMIT ?', (int(apres), limite)).fetchall()
        else:
            rows = db.execute('SELECT * FROM messages WHERE seq<? ORDER BY seq DESC LIMIT ?', (int(avant) if avant is not None else total+1, limite)).fetchall()[::-1]
        items = [{**dict(row), 'donnees': json.loads(row['donnees'])} for row in rows]
        return {'items': items, 'debut': items[0]['seq'] if items else 0,
                'curseur': items[-1]['seq'] if items else int(apres or 0), 'total': total}
    finally:
        db.close()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--racine', required=True)
    ap.add_argument('--apres', type=int)
    ap.add_argument('--avant', type=int)
    a = ap.parse_args()
    print(json.dumps(lire(a.racine, a.apres, a.avant), ensure_ascii=False))
