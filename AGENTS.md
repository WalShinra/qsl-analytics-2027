# QSL Tactical & Scouting Hub (Season 2026-2027)

## Stack & Contraintes strictes
- Architecture 100 % statique et gratuite (0 €/mois) : Python (ETL + stats) -> JSON statiques -> Next.js (`output: 'export'`) sur Cloudflare Pages.
- Données : UNIQUEMENT la Qatar Stars League (Doha Bank Stars League) 2026-2027 fournie dans `data/raw/`. Les xG (`xg_home`, `xg_away`) proviennent directement des données brutes : ne pas créer de modèle xG maison.
- Règle d'intégrité : interdiction absolue d'inventer ou de hardcoder des statistiques fictives pour faire passer un test ou remplir une interface. Si une donnée manque, afficher `N/A`.
- Multilingue obligatoire : Arabe (RTL strict, police lisible type Cairo/IBM Plex Sans Arabic), Anglais (LTR), Français (LTR).

## Commandes de vérification obligatoires avant de conclure une tâche
- Python : `pytest`
- Frontend : `npm run lint && npm run build`