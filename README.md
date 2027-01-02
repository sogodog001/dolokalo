# DOLOKALO — nouvelle architecture

Cette branche démarre une nouvelle architecture monorepo avec trois applications Next.js indépendantes :

- `apps/admin` — administration interne DOLOKALO
- `apps/partners` — site public professionnel et futur portail partenaires
- `apps/voyage` — site public voyageurs et futur espace client

Les anciennes routes et données ne sont pas supprimées. Cette branche est isolée pour construire et tester la nouvelle version avant toute bascule.

## Développement
Installer les dépendances à la racine avec `npm install`, puis utiliser `npm run dev:admin`, `npm run dev:partners` ou `npm run dev:voyage`.

## Déploiement
Chaque application doit être reliée à un projet Vercel distinct avec son Root Directory correspondant à `apps/admin`, `apps/partners` ou `apps/voyage`.
