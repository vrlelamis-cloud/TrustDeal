"""Prépare les deux polices du site : caractères français et anglais seulement, noms internes changés (licence OFL).
Le site n'en dépend pas : le résultat est déjà dans src/fonts. À relancer seulement pour changer de graisse ou de caractères.
Besoin : pip install fonttools brotli ; npm pack @fontsource-variable/archivo @fontsource-variable/ibm-plex-sans
Usage : python3 scripts/build-fonts.py <archivo-latin-standard-normal.woff2> <ibm-plex-sans-latin-wght-normal.woff2>"""
import io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

TEXT = "".join(chr(c) for c in range(0x20, 0x7F)) + "".join(chr(c) for c in range(0xA0, 0x100)) + "ŒœŸ“”‘’‚„–—…•€\u202f\u2011"
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "fonts")

def make(src, limits, family, out, flavor):
    o = subset.Options(); o.layout_features = ["kern", "tnum", "lnum", "ccmp", "locl", "mark", "mkmk"]; o.notdef_outline = True; o.name_IDs = ["*"]
    f = TTFont(src); s = subset.Subsetter(o); s.populate(text=TEXT); s.subset(f)
    f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0)
    g = instancer.instantiateVariableFont(TTFont(b), limits)
    for r in g["name"].names:
        if r.nameID in (1, 3, 4, 6, 16, 25): g["name"].setName(family.replace(" ", "") if r.nameID in (6, 25) else family, r.nameID, r.platformID, r.platEncID, r.langID)
    g.flavor = flavor; path = os.path.join(OUT, out); g.save(path); print(out, os.path.getsize(path), "octets")

archivo, plex = sys.argv[1:3]
make(archivo, {"wght": (700, 800), "wdth": (100, 112)}, "TrustDeal Titre", "titre.woff2", "woff2")
make(plex, {"wght": (400, 700)}, "TrustDeal Texte", "texte.woff2", "woff2")
make(archivo, {"wght": 800, "wdth": 110}, "TrustDeal Titre", "titre-apercu.ttf", None)
make(plex, {"wght": 500}, "TrustDeal Texte", "texte-apercu.ttf", None)
