# Plan d'implémentation v2 : Compétitions qatariennes (Coupes & D2)

Ce document sert de cahier des charges complet pour démarrer l'implémentation des autres compétitions qatariennes (saison 2026-2027) dans une nouvelle session de développement, sans régression sur la Qatar Stars League (QSL).

---

## 1. Contraintes et règles impératives à respecter

Toute modification liée à cette v2 doit respecter strictement les règles suivantes :

### 1.1 Architecture et budget
- **100 % statique à 0 €/mois** : Python (ETL + stats) -> JSON statiques -> Next.js (`output: 'export'`) -> Cloudflare Pages.
- Aucun backend, aucune base de données, aucune API payante.
- L'automatisation passe uniquement par [`.github/workflows/update-qsl.yml`](../.github/workflows/update-qsl.yml) (cron GitHub Actions -> auto-commit -> déploiement Cloudflare Pages).

### 1.2 Intégrité des données (règle zéro invention)
- Interdiction absolue d'inventer, d'estimer ou de hardcoder des statistiques fictives pour remplir l'interface ou faire passer un test.
- Si une statistique manque dans les flux publics (fréquent sur les matchs de 2e division ou premiers tours d'Amir Cup), stocker `null` en JSON et afficher `N/A` (`غير متاح` en arabe).
- Ne jamais créer de modèle xG maison : conserver la règle existante (`xg_source: "provider"` prioritaire si fourni, sinon `sqxG` uniquement quand les zones de tir réelles sont présentes, sinon `null`).
- **Isolation stricte des données QSL** : les matchs de coupe ne doivent jamais modifier le classement QSL (`standings.json`), les `xPTS` du championnat, les simulations Monte Carlo, le FDR, ni les percentiles QSL (`players.json`).

### 1.3 Multilingue et RTL
- Trois langues obligatoires sur chaque nouveau composant, texte, nom de compétition, nom de tour et nom de club D2 :
  - **Arabe** (`dir="rtl"` strict, police `IBM Plex Sans Arabic`, chiffres isolés via `<BidiNum>`).
  - **Anglais** (`dir="ltr"`).
  - **Français** (`dir="ltr"`).
- Les tableaux à élimination directe (brackets) doivent fonctionner proprement en `RTL` comme en `LTR` (utiliser les propriétés logiques CSS `border-e`, `ps-*`, `pe-*`, `ms-*`, `me-*`).

### 1.4 Design System ("Al Adaam & Paper")
Respect strict de [`.agents/rules/design-system.md`](../.agents/rules/design-system.md) :
- **Mode clair uniquement** (pas de dark mode).
- **Palette verrouillée** :
  - Fond principal : `#FAF8F5`
  - Surface : `#FFFFFF`
  - Bordures et filets : `#E6E0D8` (`1px solid`)
  - Couleur Qatar (Al Adaam) : `#8A1538` (hover `#6E102C`)
  - Accent secondaire (Sable / Or mat) : `#B8935A`
  - Texte principal : `#181414` | Texte secondaire : `#5E5552`
  - Sémantique data uniquement : positif `#1E6B45`, négatif `#B42318` (jamais en fond saturé).
- **Typographie** : `Newsreader` (titres EN/FR), `Plus Jakarta Sans` (UI EN/FR), `JetBrains Mono` avec `tabular-nums` (scores, stats, minutes), `IBM Plex Sans Arabic` (Arabe).
- **Géométrie** : rayons `rounded-[2px]` ou `rounded-[4px]` maximum, layouts asymétriques 12 colonnes séparés par des filets `border-e`.
- **Interdictions** : pas de police `Inter`, pas de dégradés décoratifs, pas de `backdrop-blur`, pas de `shadow-lg`/`shadow-xl`, pas de `rounded-xl`/`rounded-2xl`, pas de grilles symétriques de 3 ou 4 cartes KPI identiques, pas d'emojis ni d'icônes décoratives, pas d'animations au scroll.

### 1.5 Règles de rédaction (code, docs, UI)
- Style factuel, direct et sobre.
- Interdiction des tirets cadratins (`—`), des demi-cadratins (`–`) et des doubles tirets (`--`) dans les phrases rédigées.
- Pas de phrases surchargées de virgules.
- Aucun adjectif promotionnel ou inutile à la compréhension.

### 1.6 Vérifications obligatoires avant de conclure
Avant toute fin de tâche (conformément à [`AGENTS.md`](../AGENTS.md) et [`.agents/rules/walkthrough-evidence.md`](../.agents/rules/walkthrough-evidence.md)) :
- Python : `pytest`
- Frontend : `cd web && npm run lint && npm test && npm run build`
- Preuves UI dans `walkthrough.md` : captures desktop et mobile (`390px`) en Arabe (`RTL`) et en Anglais (`LTR`), résultats exacts de `pytest` et `npm run build`, et au moins un test de cas limite (match de coupe avec stats manquantes / club D2 ou match aux tirs au but).

---

## 2. Ordre de déploiement recommandé

1. **Lot 1 : Qatar Cup** (4 clubs QSL, demi-finales et finale). Permet de valider tout le pipeline coupe avec des clubs déjà présents dans `CANONICAL_CLUBS` et une couverture statistiques complète.
2. **Lot 2 : Amir Cup** (clubs QSL et 2e division, élimination directe). Ajoute les clubs D2 et les tours préliminaires.
3. **Lot 3 : QSL Cup / Ooredoo Cup** (phase de groupes puis élimination directe). Combine classement de groupes et bracket final.
4. **Lot 4 (optionnel) : Qatar Second Division**. Même format ligue que la QSL, avec gestion `N/A` pour les stats absentes.

---

## 3. Plan technique détaillé (5 phases)

### Phase 1 : Registre des compétitions et des clubs D2
1. Mettre à jour [`AGENTS.md`](../AGENTS.md) pour autoriser les compétitions officielles qatariennes 2026-2027 (QSL + Coupes QFA) tout en conservant toutes les autres contraintes.
2. Créer `pipeline/ingestion/competition_registry.py` définissant chaque compétition :
   - `id` (`qsl`, `qatar-cup`, `amir-cup`, `qsl-cup`, `qatar-second-division`)
   - `name` (`LocalizedText` : `ar`, `en`, `fr`)
   - `short_name` (`LocalizedText`)
   - `format` (`"league" | "knockout" | "group_and_knockout"`)
   - `scores365_query` / `scores365_id` et `sofascore_tournament_id`
   - `raw_subdir` (`data/raw/` conservé pour `qsl` par rétrocompatibilité, `data/raw/cups/<competition_id>/` pour les coupes)
3. Étendre [`pipeline/ingestion/club_registry.py`](../pipeline/ingestion/club_registry.py) :
   - Garder `CANONICAL_CLUBS` (12 clubs QSL) intact pour ne casser aucun test ni logique QSL.
   - Ajouter `SECOND_DIVISION_CLUBS` (Al-Khor, Al-Markhiya, Muaither, Al-Kharaitiyat, Mesaimeer, Al-Bidda, Al-Waab, Lusail/promus selon la saison 2026-2027) avec `name_ar`, `name_en`, `name_fr`, `short_ar`, `short_en`, `short_fr`, couleurs hex et alias.
   - Faire résoudre `resolve_club()` sur l'union `CANONICAL_CLUBS | SECOND_DIVISION_CLUBS`.
4. Étendre [`pipeline/fetch_logos.py`](../pipeline/fetch_logos.py) pour télécharger aussi les logos des clubs D2 rencontrés dans les matchs de coupe vers `web/public/logos/<club_id>.png`.

### Phase 2 : Schémas Pydantic et stockage séparé
1. Étendre [`pipeline/schemas.py`](../pipeline/schemas.py) de façon rétrocompatible (tous les nouveaux champs ont des valeurs par défaut correspondant à la QSL) :
   - Sur `RoundFile` et `MatchInput` :
     - `competition_id: str = "qsl"`
     - `competition_format: Literal["league", "knockout", "group_and_knockout"] = "league"`
   - Sur `MatchInput` :
     - `stage_code: Optional[str] = None` (ex. `PRELIM`, `R16`, `QF`, `SF`, `F`, `GROUP_A`)
     - `stage_name: Optional[LocalizedText] = None`
     - `group_name: Optional[str] = None` (pour QSL Cup)
     - `went_to_extra_time: bool = False`
     - `penalties_home: Optional[int] = Field(default=None, ge=0)`
     - `penalties_away: Optional[int] = Field(default=None, ge=0)`
     - `qualified_team_id: Optional[str] = None`
   - Sur `GoalEvent` :
     - Autoriser `half: Optional[Literal[1, 2, 3, 4]] = None` (mi-temps 3 et 4 pour les prolongations, `minute` jusqu'à 120 et `extra_minute` jusqu'à 30).
2. Ajouter les schémas de sortie coupe dans [`pipeline/schemas.py`](../pipeline/schemas.py) :
   - `CompetitionsIndexOutput` (`web/public/data/competitions.json`)
   - `CupOutput` (`web/public/data/cups/<competition_id>.json`) contenant : métadonnées de la coupe, tours/bracket ordonnés, classements de groupes si `group_and_knockout`, matchs complets, et classements individuels (buteurs, passeurs, notes moyennes).

### Phase 3 : Collecteurs, synchronisation et moteur analytique
1. Généraliser [`pipeline/ingestion/base.py`](../pipeline/ingestion/base.py) :
   - Ajouter `competition_id` et `competition_format` sur `SeasonContext`.
   - Autoriser `discover_season(season_label, competition_id="qsl")`.
2. Adapter [`pipeline/ingestion/qsl_collector.py`](../pipeline/ingestion/qsl_collector.py) (`Scores365QSLCollector` et `SofascoreQSLCollector`) :
   - Supprimer le filtre codé en dur `"cup" not in name` au profit du matching piloté par `competition_registry.py`.
   - Extraire le nom du tour (`roundName` / `stageName`), les prolongations et le score aux tirs au but (`penalties_home` / `penalties_away`) sans inclure les tirs au but dans `goals`.
   - Construire des `match_id` uniques préfixés par la compétition (ex. `amir-cup-2026-27-qf-al-sadd-al-duhail`).
   - Conserver les mêmes garde-fous de cache (`is_finished_match_complete`, `--refresh-recent-hours`, non-régression des matchs complets, protection contre fichiers vides).
3. Étendre [`pipeline/sync_season.py`](../pipeline/sync_season.py) :
   - Ajouter l'option `--competition qsl|qatar-cup|amir-cup|qsl-cup|all` (défaut `qsl` pour rétrocompatibilité).
   - Continuer à écrire la QSL dans `data/raw/round_XX.json` et écrire les coupes dans `data/raw/cups/<competition_id>/stage_XX.json`.
4. Créer `pipeline/cup_analytics.py` et l'intégrer dans [`pipeline/build_analytics.py`](../pipeline/build_analytics.py) :
   - Construire `web/public/data/competitions.json` et `web/public/data/cups/<competition_id>.json`.
   - Garantir par construction et par test que `standings.json`, `clubs.json`, `matches.json` et `players.json` restent 100 % isolés sur la QSL.
   - Optionnel en phase finale : exposer un bloc séparé `cup_appearances` sur les profils joueurs/clubs sans toucher aux agrégats QSL.

### Phase 4 : Interface Next.js statique (`web/`)
1. Ajouter les types TypeScript correspondants dans [`web/src/lib/types.ts`](../web/src/lib/types.ts) et les chargeurs dans [`web/src/lib/load-data.ts`](../web/src/lib/load-data.ts).
2. Ajouter les dictionnaires AR, EN, FR dans [`web/src/lib/i18n.ts`](../web/src/lib/i18n.ts) (noms des coupes, tours, libellés `AET`, `PEN`, qualifié, groupes).
3. Ajouter l'entrée de navigation `Cups` / `Coupes` / `الكؤوس` dans [`web/src/components/SiteHeader.tsx`](../web/src/components/SiteHeader.tsx) (en restant sur une seule ligne sobre).
4. Créer les pages statiques (`output: 'export'`) :
   - `web/src/app/cups/page.tsx` : vue d'ensemble des coupes qatariennes 2026-2027 (statut, prochain tour, tenant / vainqueur).
   - `web/src/app/cups/[slug]/page.tsx` : page dédiée par coupe (`qatar-cup`, `amir-cup`, `qsl-cup`).
   - Étendre `web/src/app/match/[id]/page.tsx` pour générer aussi les pages des matchs de coupe (réutilisation de la vue 11v11, avec badge de compétition, mention prolongations et score aux tirs au but).
5. Créer les composants UI (respect strict de "Al Adaam & Paper") :
   - `CupBracket.tsx` : arbre d'élimination directe responsive, compatible `RTL` et `LTR`, filets `1px solid #E6E0D8`, club qualifié mis en valeur sobrement (`#8A1538`).
   - `CupGroupTables.tsx` : tableaux de groupes pour la QSL Cup.
   - `CupTopStats.tsx` : meilleurs buteurs, passeurs et notes de la coupe (affichage `N/A` si donnée absente).
6. Mettre à jour `web/src/app/search-index.json/route.ts` et `web/src/app/sitemap.ts` pour inclure les pages coupes et matchs de coupe.

### Phase 5 : Automatisation CI et tests
1. Mettre à jour [`.github/workflows/update-qsl.yml`](../.github/workflows/update-qsl.yml) :
   - Lancer `python pipeline/sync_season.py --competition all --all --include-upcoming --refresh-recent-hours 48 --no-build`.
   - Étendre la validation Pydantic et la détection de diff à `data/raw/cups/`, `web/public/data/competitions.json` et `web/public/data/cups/*.json`.
   - Étendre le `git add` à `data/raw/`, `web/public/logos/`, `web/public/players/` et `web/public/data/`.
2. Ajouter les tests unitaires Python dans `tests/` :
   - Parsing d'un match avec prolongations (`120'`) et tirs au but (`PEN`).
   - Résolution d'un club de 2e division en Amir Cup.
   - Match de coupe sans stats détaillées (tous les champs absents restent `None`).
   - Test strict de non-contamination : présence de matchs dans `data/raw/cups/` ne change ni `standings.json`, ni `xPTS`, ni les percentiles QSL.
3. Ajouter les tests Vitest dans `web/src/__tests__/` :
   - Rendu de `CupBracket` en EN (`LTR`) et AR (`RTL`), y compris `AET` / `PEN` et match programmé.
   - Rendu d'un match de coupe avec stats `null` (`N/A` / `غير متاح`).

---

## 4. Prompt prêt à l'emploi pour la prochaine discussion

```text
Lis docs/PLAN_CUPS_V2.md, AGENTS.md, .agents/rules/design-system.md et .agents/rules/walkthrough-evidence.md.
Implémente le Lot 1 (Qatar Cup) puis le Lot 2 (Amir Cup) en suivant exactement le plan et toutes les restrictions indiquées.
```
