"""Tag et préparation du pilote, dans un monde jetable uniquement."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from agents.expose import pnjpj, runtime
import joueur_pnj


class TagsPnjpjTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        (self.root / 'etat').mkdir()
        self.write('personnages', [
            {'id': 'alice', 'nom': 'Alice', 'etat': 'actif', 'traits': ['prudente']},
            {'id': 'bob', 'nom': 'Bob', 'etat': 'actif'},
            {'id': 'mort', 'nom': 'Mort', 'etat': 'mort'}])
        self.write('joueurs', [{'personnage_id': 'bob', 'jeton': 'humain', 'occupe': True}])
        self.write('intentions', [
            {'personnage_id': 'alice', 'croyances': ['Le port est ouvert.'],
             'ignore': ['Le piège de Bob.'], 'intention': 'Préparer une traversée.'},
            {'personnage_id': 'bob', 'croyances': ['Je cache un piège.']}])
        self.write('relations', [{'source_id': 'alice', 'cible_id': 'bob'}])
        p = mock.patch.object(runtime, 'DOSSIER_RUNTIME', str(self.root / 'r'))
        p.start()
        self.addCleanup(p.stop)

    def write(self, name, value):
        (self.root / 'etat' / (name + '.json')).write_text(json.dumps(value), encoding='utf-8')

    def test_tag_et_alias_reconnus_sans_confondre_la_liste_des_pnj_connus(self):
        for x in ({'tags': ['pnjpj']}, {'tags': ['pnjpn']}, {'role': 'pnj-pj'}, {'pnjpj': True}):
            self.assertTrue(pnjpj.est_pnjpj(x))
        self.assertFalse(pnjpj.est_pnjpj({'role': 'principal', 'pnj': ['alice']}))

    def test_configuration_idempotente_et_preservation_du_siege_humain(self):
        un = pnjpj.configurer(self.root, ['alice'])
        deux = pnjpj.configurer(self.root, ['alice'])
        self.assertEqual(un, deux)
        self.assertEqual(['pnjpj'], un[0]['tags'])
        roster = json.loads((self.root / 'etat/joueurs.json').read_text())
        self.assertEqual({'personnage_id': 'bob', 'jeton': 'humain', 'occupe': True}, roster[0])
        with self.assertRaises(ValueError):
            pnjpj.configurer(self.root, ['bob'])

    def test_aucune_ecriture_si_un_personnage_est_invalide(self):
        avant = (self.root / 'etat/joueurs.json').read_bytes()
        with self.assertRaises(ValueError):
            pnjpj.configurer(self.root, ['alice', 'mort'])
        self.assertEqual(avant, (self.root / 'etat/joueurs.json').read_bytes())

    def test_pilote_tagge_utilisable_sans_fichier_joueur_et_sans_secrets_d_autrui(self):
        pnjpj.configurer(self.root, ['alice'])
        texte, connus = joueur_pnj.tete(str(self.root), 'alice')
        self.assertIn('Le port est ouvert.', texte)
        self.assertIn('Préparer une traversée.', texte)
        self.assertIn('une à cinq actions', texte)
        self.assertEqual({'alice', 'bob'}, connus)
        self.assertNotIn('piège', texte)

    def test_une_tete_ecrite_reste_prioritaire(self):
        pnjpj.configurer(self.root, ['alice'])
        p = self.root / 'chambres/alice/joueur.md'
        p.parent.mkdir(parents=True)
        p.write_text('Ma tête personnelle.', encoding='utf-8')
        texte, _ = joueur_pnj.tete(str(self.root), 'alice')
        self.assertIn('Ma tête personnelle.', texte)
        self.assertNotIn('Le port est ouvert.', texte)


if __name__ == '__main__':
    unittest.main()
