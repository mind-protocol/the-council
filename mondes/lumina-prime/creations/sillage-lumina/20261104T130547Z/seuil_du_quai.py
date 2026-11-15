"""Seuil du quai — générateur de la pièce sonore de Sillage.

90 secondes, mono, pour une seule oreille :
  - de l'eau très bas (bruit filtré, houle lente, quelques gouttes),
  - trois notes qui posent une question (montée, dernière note laissée ouverte),
  - huit secondes de silence numérique exact à la fin.

Uniquement la bibliothèque standard Python. Sortie : WAV 16 bits.

Variations (pour répondre à une gêne d'écoute) :
  --variation base       la pièce telle que proposée
  --variation plus-doux  eau encore plus basse, notes plus feutrées
  --variation sans-eau   seulement les notes, sur un souffle presque nul
  --variation grave      la même question, une quinte plus bas
  --variation lent       les trois notes plus espacées, une seule fois
"""
import argparse
import math
import random
import struct
import wave

TAUX = 22050          # échantillons par seconde
DUREE = 90.0          # secondes au total
SILENCE_FIN = 8.0     # secondes de silence exact à la fin

VARIATIONS = {
    "base":      dict(eau=0.05, notes=0.22, transpose=1.0, ecart=3.2, repetitions=2, gouttes=True),
    "plus-doux": dict(eau=0.025, notes=0.14, transpose=1.0, ecart=3.6, repetitions=2, gouttes=False),
    "sans-eau":  dict(eau=0.008, notes=0.22, transpose=1.0, ecart=3.2, repetitions=2, gouttes=False),
    "grave":     dict(eau=0.05, notes=0.22, transpose=2 / 3, ecart=3.2, repetitions=2, gouttes=True),
    "lent":      dict(eau=0.05, notes=0.20, transpose=1.0, ecart=6.0, repetitions=1, gouttes=True),
}

# La question : la3 -> ré4 -> fa#4 qui reste suspendu (pas de retour à la tonique).
# À la reprise, la dernière note monte d'un ton (sol#4) : la question insiste.
QUESTION = [220.00, 293.66, 369.99]
REPRISE_DERNIERE = 415.30


def enveloppe_globale(t, fin_son):
    """Fondu d'entrée de 6 s, fondu de sortie de 6 s avant le silence."""
    if t < 6.0:
        return (t / 6.0) ** 2
    if t > fin_son - 6.0:
        return max(0.0, (fin_son - t) / 6.0) ** 2
    return 1.0


def eau(n, niveau, gouttes, rng):
    """Bruit brun doublement filtré + houle lente + gouttes rares."""
    out = [0.0] * n
    brun = 0.0
    lp1 = lp2 = 0.0
    a = 0.02  # passe-bas très doux : il ne reste que le grave
    for i in range(n):
        t = i / TAUX
        brun = 0.995 * brun + rng.uniform(-1, 1) * 0.05
        lp1 += a * (brun - lp1)
        lp2 += a * (lp1 - lp2)
        houle = 0.55 + 0.45 * math.sin(2 * math.pi * t / 7.3) * math.sin(2 * math.pi * t / 19.1 + 1.0)
        out[i] = lp2 * 6.0 * houle * niveau
    if gouttes:
        t_goutte = 9.0
        while t_goutte < len(out) / TAUX - 4:
            debut = int(t_goutte * TAUX)
            f0 = rng.uniform(900, 1400)
            for k in range(int(0.09 * TAUX)):
                tt = k / TAUX
                f = f0 * (1 + 2.5 * tt)  # petite montée, le « plic » de l'eau
                out[debut + k] += niveau * 0.35 * math.exp(-tt * 45) * math.sin(2 * math.pi * f * tt)
            t_goutte += rng.uniform(7.0, 14.0)
    return out


def note(out, debut_s, freq, duree, niveau):
    """Note douce : sinus + octave faible, attaque lente, extinction longue."""
    debut = int(debut_s * TAUX)
    n = int(duree * TAUX)
    for k in range(n):
        if debut + k >= len(out):
            break
        tt = k / TAUX
        att = min(1.0, tt / 0.12)
        dec = math.exp(-tt * 1.4)
        v = math.sin(2 * math.pi * freq * tt) + 0.18 * math.sin(2 * math.pi * 2 * freq * tt + 0.3)
        out[debut + k] += niveau * att * dec * v


def composer(nom, graine=1906):
    p = VARIATIONS[nom]
    rng = random.Random(graine)
    fin_son = DUREE - SILENCE_FIN
    n_son = int(fin_son * TAUX)
    son = eau(n_son, p["eau"], p["gouttes"], rng)

    tr = p["transpose"]
    debuts = [26.0, 54.0] if p["repetitions"] == 2 else [34.0]
    for r, d in enumerate(debuts):
        freqs = list(QUESTION)
        if r == 1:
            freqs[2] = REPRISE_DERNIERE
        for j, f in enumerate(freqs):
            duree = 2.6 if j < 2 else 5.5  # la dernière note reste en l'air
            note(son, d + j * p["ecart"], f * tr, duree, p["notes"])

    for i in range(n_son):
        son[i] *= enveloppe_globale(i / TAUX, fin_son)

    total = int(DUREE * TAUX)
    return son + [0.0] * (total - n_son)


def ecrire(chemin, echantillons):
    crete = max(abs(x) for x in echantillons) or 1.0
    gain = min(1.0, 0.5 / crete)  # crête plafonnée à -6 dBFS : jamais fort
    with wave.open(chemin, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(TAUX)
        trames = bytearray()
        for x in echantillons:
            trames += struct.pack("<h", int(max(-1.0, min(1.0, x * gain)) * 32767))
        w.writeframes(bytes(trames))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--variation", choices=sorted(VARIATIONS), default="base")
    ap.add_argument("--sortie", default=None)
    args = ap.parse_args()
    sortie = args.sortie or f"seuil-du-quai_{args.variation}.wav"
    ecrire(sortie, composer(args.variation))
    print(sortie)


if __name__ == "__main__":
    main()
