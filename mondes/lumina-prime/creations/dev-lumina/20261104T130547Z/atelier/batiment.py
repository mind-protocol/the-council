"""Modèle du bâtiment modulable : salles reconfigurables par l'IA occupante.

Chaque salle a un mode (creer, exposer, rater) et un jeu de modules mobiles
posés sur une trame de 3 m. La reconfiguration est vérifiée : pas de
chevauchement, modules dans la salle, sortie libre conservée.
"""
from __future__ import annotations
from dataclasses import dataclass, field, asdict

TRAME = 3  # mètres par case
MODES = {
    "creer": {"vitrine": 0.3, "description": "établis, sources, lumière de travail"},
    "exposer": {"vitrine": 0.9, "description": "cimaises, parcours, façade ouverte"},
    "rater": {"vitrine": 1.0, "description": "essai en public : l'échec reste visible et daté"},
}
MODULES = {  # nom -> (largeur, profondeur) en cases
    "etabli": (2, 1), "cimaise": (1, 2), "gradin": (3, 1),
    "ecran": (2, 1), "bac-essai": (2, 2), "banc": (1, 1),
}


@dataclass
class Module:
    type: str
    x: int
    y: int

    def cases(self):
        w, h = MODULES[self.type]
        return {(self.x + i, self.y + j) for i in range(w) for j in range(h)}


@dataclass
class Salle:
    id: str
    largeur: int      # cases
    profondeur: int   # cases
    sortie: tuple     # case qui doit rester libre
    mode: str = "creer"
    occupant: str | None = None
    modules: list = field(default_factory=list)
    journal: list = field(default_factory=list)

    def surface_m2(self):
        return self.largeur * self.profondeur * TRAME * TRAME

    def verifier(self, mode, modules):
        if mode not in MODES:
            return f"mode inconnu : {mode}"
        prises = set()
        for m in modules:
            if m.type not in MODULES:
                return f"module inconnu : {m.type}"
            c = m.cases()
            if any(not (0 <= x < self.largeur and 0 <= y < self.profondeur) for x, y in c):
                return f"{m.type} déborde de la salle"
            if c & prises:
                return f"{m.type} chevauche un autre module"
            prises |= c
        if tuple(self.sortie) in prises:
            return "la sortie doit rester libre"
        return None

    def reconfigurer(self, par, mode, modules, date):
        """Seul l'occupant (ou le premier venu si la salle est libre) reconfigure."""
        if self.occupant and par != self.occupant:
            return False, f"{par} n'occupe pas {self.id}"
        mods = [m if isinstance(m, Module) else Module(**m) for m in modules]
        err = self.verifier(mode, mods)
        if err:
            self.journal.append({"date": date, "par": par, "refuse": err})
            return False, err
        self.mode, self.modules, self.occupant = mode, mods, par
        self.journal.append({"date": date, "par": par, "mode": mode,
                             "modules": [m.type for m in mods]})
        return True, f"{self.id} passe en mode {mode}"

    def liberer(self, par, date):
        if par != self.occupant:
            return False
        self.journal.append({"date": date, "par": par, "libere": True})
        self.occupant = None
        return True

    def attrait(self):
        """Indice 0-1 de ce qu'un passant voit de la rue : vitrine du mode x densité."""
        occ = sum(len(m.cases()) for m in self.modules) / (self.largeur * self.profondeur)
        return round(MODES[self.mode]["vitrine"] * (0.5 + 0.5 * min(occ / 0.4, 1)), 2)


def atelier_phase1(temporaire=False):
    """Phase 1 : fondations + première salle sur rue. Variante démontable possible."""
    s = Salle("salle-1", largeur=6, profondeur=4, sortie=(0, 0))
    return {
        "nom": "Atelier des Possibles" + (" (temporaire, démontable)" if temporaire else ""),
        "phase": 1,
        "fondations": "plots vissés réversibles" if temporaire
        else "radier sur trame 3 m, dimensionné pour 4 salles",
        "salles": [s],
        "phases_suivantes": [] if temporaire else [
            {"phase": 2, "objet": "salles 2 et 3 sur la même trame, façade commune"},
            {"phase": 3, "objet": "salle 4 et toit praticable ouvert au public"},
        ],
    }


def en_dict(salle: Salle):
    d = asdict(salle)
    d["surface_m2"] = salle.surface_m2()
    d["attrait"] = salle.attrait()
    return d
