#!/usr/bin/env python3
"""Génère src/styles/sombre.css : les équivalents sombres des couleurs écrites
en dur dans les feuilles de style (fonds blancs, textes foncés, bordures claires).

Le thème sombre s'active avec <html data-theme="sombre">. Rien n'est modifié dans
les feuilles existantes : ce fichier ne fait qu'ajouter des règles.
Relancer après avoir ajouté des couleurs en dur : python3 scripts/generer-theme-sombre.py
"""
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent / 'src' / 'styles'
SOURCES = ['base.css', 'components.css', 'layout.css', 'pages.css']
PREFIXE = ':root[data-theme="sombre"]'

def rgb(c):
    c = c.strip().lower()
    if c in ('white', '#fff', '#ffffff'):
        return (255, 255, 255, 1)
    m = re.fullmatch(r'#([0-9a-f]{3}|[0-9a-f]{6})', c)
    if m:
        h = m.group(1)
        if len(h) == 3:
            h = ''.join(x * 2 for x in h)
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 1)
    m = re.fullmatch(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)', c)
    if m:
        return (int(m.group(1)), int(m.group(2)), int(m.group(3)), float(m.group(4) or 1))
    return None

def clarte(r, g, b):
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255

def teinte_bleue(r, g, b):
    return b > r + 12 and b >= g

COULEUR = r'(#[0-9a-fA-F]{3,6}\b|rgba?\([^)]*\)|\bwhite\b)'

def sombre_fond(c):
    v = rgb(c)
    if not v:
        return None
    r, g, b, a = v
    L = clarte(r, g, b)
    if L > 0.97:
        if a < 0.5:   # voile blanc léger posé sur un fond foncé : on le garde
            return None
        return 'var(--c-surface)' if a == 1 else f'rgba(18, 26, 48, {a})'
    if L > 0.86:
        if r > g + 10 and r > b:      # fonds rosés / orangés (alertes)
            return 'var(--c-warn-bg)' if g > b else 'var(--c-danger-bg)'
        if g > r + 8 and g > b - 4:    # fonds verts
            return 'var(--c-success-bg)'
        return 'var(--c-tint)' if teinte_bleue(r, g, b) else 'var(--c-bg)'
    return None

def sombre_texte(c):
    v = rgb(c)
    if not v:
        return None
    r, g, b, a = v
    L = clarte(r, g, b)
    if L < 0.22:
        return 'var(--c-ink)'
    if L < 0.42 and teinte_bleue(r, g, b):
        return 'var(--c-ink-2)'
    return None

def sombre_bord(c):
    v = rgb(c)
    if not v:
        return None
    r, g, b, a = v
    L = clarte(r, g, b)
    return 'var(--c-line-2)' if 0.72 < L <= 0.97 else None   # bord blanc pur = posé sur fond foncé

def convertir(decls):
    sortie = []
    for d in decls.split(';'):
        if ':' not in d:
            continue
        prop, val = d.split(':', 1)
        prop = prop.strip().lower()
        val = val.strip()
        if 'var(' in val and not re.search(COULEUR, val):
            continue
        if prop in ('background', 'background-color'):
            if 'gradient' in val:
                continue
            m = re.fullmatch(COULEUR + r'(\s*!important)?', val)
            if m:
                n = sombre_fond(m.group(1))
                if n:
                    sortie.append(f'{prop}: {n}{m.group(2) or ""}')
        elif prop == 'color':
            m = re.fullmatch(COULEUR + r'(\s*!important)?', val)
            if m:
                n = sombre_texte(m.group(1))
                if n:
                    sortie.append(f'color: {n}{m.group(2) or ""}')
        elif prop.startswith('border') and 'radius' not in prop and 'width' not in prop and 'style' not in prop:
            m = re.search(COULEUR, val)
            if m:
                n = sombre_bord(m.group(1))
                if n:
                    sortie.append(f'{prop}: {val[:m.start()]}{n}{val[m.end():]}')
        elif prop in ('fill', 'stroke'):
            m = re.fullmatch(COULEUR, val)
            pass   # les tracés SVG blancs sont posés sur des fonds foncés
    return sortie

def regles(css):
    """Découpe une feuille en (sélecteur, déclarations) et en blocs @media."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    i, n, out = 0, len(css), []
    while i < n:
        j = css.find('{', i)
        if j < 0:
            break
        tete = css[i:j].strip()
        prof, k = 1, j + 1
        while k < n and prof:
            if css[k] == '{':
                prof += 1
            elif css[k] == '}':
                prof -= 1
            k += 1
        corps = css[j + 1:k - 1]
        if tete.startswith('@media') or tete.startswith('@supports'):
            out.append((tete, regles(corps)))
        elif not tete.startswith('@'):
            out.append((tete, corps))
        i = k
    return out

def prefixer(sel):
    morceaux = []
    for s in sel.split(','):
        s = s.strip()
        if not s:
            continue
        if s.startswith(':root'):
            continue
        if s.startswith('html'):
            s = s[4:].strip()
        morceaux.append(f'{PREFIXE} {s}'.strip())
    return ',\n'.join(morceaux)

def ecrire(liste, retrait=''):
    lignes = []
    for tete, corps in liste:
        if isinstance(corps, list):
            dedans = ecrire(corps, retrait + '  ')
            if dedans.strip():
                lignes.append(f'{retrait}{tete} {{\n{dedans}{retrait}}}')
            continue
        decl = convertir(corps)
        if re.search(r'on-dark|outline-light|cv-apercu|cv-page|vitrine', tete):
            continue
        sel = prefixer(tete)
        if decl and sel:
            lignes.append(f'{retrait}{sel} {{ {"; ".join(decl)}; }}')
    return '\n'.join(lignes) + '\n'

entete = '/* Fichier généré par scripts/generer-theme-sombre.py : ne pas modifier à la main. */\n'
contenu = entete
for f in SOURCES:
    texte = (RACINE / f).read_text()
    bloc = ecrire(regles(texte))
    if bloc.strip():
        contenu += f'\n/* ---- {f} ---- */\n' + bloc
(RACINE / 'sombre-auto.css').write_text(contenu)
print('règles générées :', contenu.count('{') - contenu.count('@media'))
