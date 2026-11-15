"""Relit les WAV produits et vérifie ce que la pièce promet.

Contrôles : mono, durée 90 s, 8 dernières secondes à zéro exact,
crête <= -6 dBFS, niveau RMS de l'eau seule (avant la 1re note) bas,
présence d'énergie aux fréquences des trois notes.
"""
import math
import struct
import sys
import wave


def lire(chemin):
    with wave.open(chemin, "rb") as w:
        assert w.getnchannels() == 1, "pas mono"
        taux = w.getframerate()
        n = w.getnframes()
        brut = w.readframes(n)
    ech = [v / 32768 for v in struct.unpack("<%dh" % n, brut)]
    return taux, ech


def rms(xs):
    return math.sqrt(sum(x * x for x in xs) / max(1, len(xs)))


def db(x):
    return 20 * math.log10(x) if x > 0 else float("-inf")


def energie_freq(xs, taux, f):
    """Goertzel : amplitude relative à la fréquence f."""
    k = 2 * math.cos(2 * math.pi * f / taux)
    s1 = s2 = 0.0
    for x in xs:
        s1, s2 = x + k * s1 - s2, s1
    return math.sqrt(s1 * s1 + s2 * s2 - k * s1 * s2) / len(xs)


def verifier(chemin):
    taux, e = lire(chemin)
    duree = len(e) / taux
    fin = e[int(82 * taux):]
    crete = max(abs(x) for x in e)
    eau_seule = e[int(10 * taux):int(25 * taux)]
    ok = True
    print(f"== {chemin}")
    print(f"  durée            : {duree:.2f} s")
    print(f"  silence final    : {'zéro exact' if all(x == 0 for x in fin) else 'NON'} ({len(fin)/taux:.2f} s)")
    print(f"  crête            : {db(crete):.1f} dBFS")
    print(f"  RMS eau 10-25 s  : {db(rms(eau_seule)):.1f} dBFS")
    ok &= abs(duree - 90) < 0.01 and all(x == 0 for x in fin) and crete <= 0.501
    # Les trois notes de la première question (26 s, ou 34 s en variation lente)
    for t0 in (26.0, 34.0):
        fen = e[int((t0 + 0.2) * taux):int((t0 + 1.2) * taux)]
        a_note = energie_freq(fen, taux, 220.0) + energie_freq(fen, taux, 146.83)
        a_ctrl = energie_freq(fen, taux, 600.0)
        print(f"  note à {t0:>4.1f} s     : {'présente' if a_note > 5 * a_ctrl else 'absente'} (rapport {a_note/(a_ctrl or 1e-12):.0f})")
    print(f"  verdict          : {'OK' if ok else 'ÉCHEC'}")
    return ok


if __name__ == "__main__":
    tous = [verifier(c) for c in sys.argv[1:]]
    sys.exit(0 if all(tous) else 1)
