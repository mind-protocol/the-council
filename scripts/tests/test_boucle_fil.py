"""Le fil commun n'écrit jamais dans l'état du jeu ni dans le prompt d'un PNJ."""
import importlib.util
import json
import os
import socket
import time
import urllib.request
import urllib.error
import http.cookiejar
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

MODULE = Path(__file__).resolve().parents[1] / 'agents' / 'boucle_fil.py'
spec = importlib.util.spec_from_file_location('boucle_fil_testee', MODULE)
fil = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fil)


class FilBoucleTest(unittest.TestCase):
    def test_lecture_absente_ne_cree_rien(self):
        with tempfile.TemporaryDirectory() as root:
            self.assertEqual(fil.lire(root)['items'], [])
            self.assertEqual(list(Path(root).iterdir()), [])

    def test_ordre_references_et_contenu_complet(self):
        with tempfile.TemporaryDirectory() as root:
            texte = '<script>alert(1)</script>\n' + 'é' * 15000
            fil.consigner(root, 'action', 'alice', 'mj-alice', texte, {'ref':'r1'}, cle='r1')
            fil.consigner(root, 'action', 'alice', 'mj-alice', texte, cle='r1')
            fil.consigner(root, 'coordination', 'mj-alice', 'mj-bob', 'accord')
            fil.consigner(root, 'retour', 'mj-alice', 'alice', 'fait', {'monde':[{'type':'replique','texte':'Bonsoir'}]})
            pages = fil.lire(root, apres=0, limite=2)
            self.assertEqual([m['genre'] for m in pages['items']], ['action','coordination'])
            self.assertEqual(pages['items'][0]['texte'], texte)
            self.assertEqual(pages['items'][0]['donnees']['ref'], 'r1')
            suite = fil.lire(root, apres=pages['curseur'])
            self.assertEqual([m['texte'] for m in suite['items']], ['fait'])
            ancien = fil.lire(root, avant=suite['debut'])
            self.assertEqual(len(ancien['items']), 2)
            self.assertEqual(len(fil.lire(root)['items']), 3)
            self.assertFalse((Path(root) / 'etat').exists())

    def test_mondes_separes(self):
        with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
            fil.consigner(a, 'action', 'alice', 'mj-alice', 'secret')
            self.assertEqual(fil.lire(b)['items'], [])

    def test_plusieurs_processus_meme_reference_une_seule_ligne(self):
        with tempfile.TemporaryDirectory() as root:
            code = "import importlib.util,sys; s=importlib.util.spec_from_file_location('f',sys.argv[1]); f=importlib.util.module_from_spec(s); s.loader.exec_module(f); assert f.consigner(sys.argv[2],'action','a','mj-a','lot',cle='meme-ref')"
            processus = [subprocess.Popen([sys.executable, '-c', code, str(MODULE), root]) for _ in range(6)]
            for p in processus:
                self.assertEqual(p.wait(timeout=30), 0)
            self.assertEqual(len(fil.lire(root)['items']), 1)

    def test_vrai_serveur_lecture_pagination_et_brouillard(self):
        depot = Path(__file__).resolve().parents[2]
        with tempfile.TemporaryDirectory() as root:
            etat = Path(root) / 'etat'
            etat.mkdir()
            (etat/'joueurs.json').write_text(json.dumps([{'jeton':'alice','personnage_id':'alice','nom':'Alice'}]),encoding='utf8')
            (etat/'flux.jsonl').write_text('',encoding='utf8')
            fil.consigner(root,'action','alice','mj-alice','Texte privé <script>test</script>',{'ref':'r1'})
            fil.consigner(root,'retour','mj-alice','alice','Verdict intégral',{'monde':[{'type':'recit','texte':'Conséquence'}]})
            with socket.socket() as sock:
                sock.bind(('127.0.0.1',0))
                port = sock.getsockname()[1]
            env = dict(os.environ, CONSEIL_RACINE=root, PORT=str(port), PYTHONDONTWRITEBYTECODE='1')
            proc = subprocess.Popen(['node',str(depot/'serveur'/'serveur.js')],cwd=depot,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
            try:
                base = 'http://127.0.0.1:%d' % port
                cookies = http.cookiejar.CookieJar()
                opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookies))
                def get(url):
                    with opener.open(base+url,timeout=20) as r:
                        return r.read().decode('utf8')
                for _ in range(60):
                    try:
                        page=get('/boucle')
                        break
                    except OSError:
                        if proc.poll() is not None:
                            self.fail(proc.stderr.read().decode('utf8','replace'))
                        time.sleep(.1)
                else:
                    self.fail('Serveur muet')
                self.assertIn('/modules/boucle-fil.js',page)
                self.assertIn('/modules/boucle-format.js',page)
                self.assertNotIn('/modules/carte.js',page)
                self.assertNotIn('/modules/actions.js',page)
                identite=json.loads(get('/moi'))
                self.assertTrue(identite['moi']['boucle'])
                self.assertIn({'personnage_id':'boucle-pnj-mj','nom':'Boucle PNJPJ ↔ MJ'},identite['observateurs'])
                with self.assertRaises(urllib.error.HTTPError) as refus:
                    opener.open(urllib.request.Request(base+'/action',data=b'{}',headers={'Content-Type':'application/json'}),timeout=10)
                self.assertEqual(refus.exception.code,403)
                with self.assertRaises(urllib.error.HTTPError) as prive:
                    get('/fil-homme')
                self.assertEqual(prive.exception.code,403)
                self.assertNotIn('Texte privé',page)
                self.assertNotIn('innerHTML',page)
                d=json.loads(get('/admin/boucle?apres=0'))
                self.assertEqual([m['genre'] for m in d['items']],['action','retour'])
                self.assertEqual(d['items'][1]['donnees']['monde'][0]['texte'],'Conséquence')
                self.assertEqual(json.loads(get('/admin/boucle?apres='+str(d['curseur'])))['items'],[])
                self.assertEqual(len(json.loads(get('/admin/boucle?avant='+str(d['curseur'])))['items']),1)
                with self.assertRaises(urllib.error.HTTPError) as erreur:
                    get('/admin/boucle?apres=../')
                self.assertEqual(erreur.exception.code,400)
                scene=json.loads(get('/scene?jeton=alice'))
                self.assertEqual(scene['items'],[])
            finally:
                proc.terminate()
                proc.wait(timeout=10)
                proc.stderr.close()

    def test_formatage_markdown_et_echappement(self):
        depot=Path(__file__).resolve().parents[2]
        code = r"""const fs=require('fs'),vm=require('vm'),assert=require('assert');const window={};vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),{window});const h=window.FormatBoucle.html('# Titre\n\n**gras** et *italique*\n- premier\n- second\n> cité\n```js\n<script>alert(1)</script>\n```\n| A | B |\n| --- | --- |\n| 1 | 2 |\n[site](https://example.com)\n[non](javascript:alert(1))');for(const tag of ['<h2>Titre</h2>','<strong>gras</strong>','<em>italique</em>','<li>premier</li>','<blockquote>','<pre><code>','<table>','href="https://example.com"'])assert.ok(h.includes(tag),tag);assert.ok(!h.includes('<script>'));assert.ok(!h.includes('href="javascript:'));"""
        r=subprocess.run(['node','-e',code,str(depot/'ecrans/modules/boucle-format.js')],capture_output=True,text=True)
        self.assertEqual(r.returncode,0,r.stderr)


if __name__ == '__main__':
    unittest.main()
