# DOLOKALO

Plateforme internationale d'expériences, de découverte et de réservation.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth avec cookies SSR (`@supabase/ssr`)
- Tailwind CSS v4
- Déploiement Vercel

## Variables d'environnement
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Ne jamais exposer une clé `service_role` ou une clé secrète dans le navigateur.

## Routes
- `/` accueil
- `/inscription` création de compte
- `/connexion` connexion
- `/mot-de-passe-oublie` réinitialisation
- `/nouveau-mot-de-passe` nouveau mot de passe
- `/espace` espace authentifié
- `/auth/callback` confirmation et échange de session
