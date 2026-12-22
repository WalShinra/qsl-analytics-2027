---
trigger: always_on
---
# Design System — QSL Editorial Light ("Al Adaam & Paper")

## Identité & Interdictions strictes (Anti-AI Slop)
- Mode CLAIR uniquement (pas de dark mode).
- INTERDIT : police `Inter`, dégradés décoratifs, glassmorphism (`backdrop-blur`), ombres portées floues (`shadow-lg`/`shadow-xl`), coins très arrondis (`rounded-xl`/`rounded-2xl`), grilles symétriques de 3 ou 4 cartes KPI identiques, icônes décoratives (sparkles, emojis, flèches sur chaque bouton), points verts clignotants, animations au scroll.
- Remplacer les conteneurs de cartes inutiles par de l'espace blanc généreux et des bordures fines `1px solid #E6E0D8`.

## Palette verrouillée (5 couleurs maximum)
- Background principal : `#FAF8F5` (papier chaud / sable très pâle)
- Surface (tableaux, panneaux actifs) : `#FFFFFF`
- Bordures & filets : `#E6E0D8`
- Couleur signature Qatar (Al Adaam) : `#8A1538` (hover `#6E102C`)
- Accent secondaire (Sable / Or mat) : `#B8935A`
- Texte principal : `#181414` | Texte secondaire : `#5E5552`
- Sémantique data uniquement : positif `#1E6B45`, négatif `#B42318` (jamais en fond saturé, uniquement texte ou fine barre de 3px).

## Typographie (Google Fonts via `next/font/google`)
- Titres éditoriaux (EN/FR) : `Newsreader` (serif éditorial, poids 500/600, tracking serré `-0.02em`)
- Interface & corps (EN/FR) : `Plus Jakarta Sans` (400/500/600)
- Chiffres, scores, xG, classements : `JetBrains Mono` avec `tabular-nums` obligatoire
- Arabe (`dir="rtl"`) : `IBM Plex Sans Arabic` (400/500/600/700) pour toute l'interface et les titres.

## Géométrie & Layout
- Rayons de bordure nets : `rounded-[2px]` ou `rounded-[4px]` maximum (style presse suisse / Opta Analyst).
- Layouts asymétriques : utiliser des grilles `12 colonnes` (ex. `8/4` ou `7/5`) séparées par des filets verticaux `border-e` (compatibles RTL/LTR), plutôt que des grilles symétriques.
- Navigation sobre sur une seule ligne avec un filet inférieur `#8A1538` (2px) ou un motif SVG discret de 4px inspiré des pointes du drapeau du Qatar.
- Titres et libellés factuels et éditoriaux (zéro slogan marketing creux).