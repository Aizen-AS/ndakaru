# Ndakaru

Discussion écrite anonyme entre inconnus : Dakar et tout le Sénégal. Sans compte, messages non conservés. Garder contact (échange mutuel), 3 jeux à deux, installable sur téléphone.

## Technique
- Interface : React + Vite
- Mise en relation, signalements, exclusions : fonctions Supabase (`supabase/schema.sql`)
- Messages : Supabase Realtime (broadcast), jamais stockés
- Hébergement : Vercel

## Mise en route
1. Créer un projet Supabase, exécuter `supabase/schema.sql`.
2. Dans Vercel, définir `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (ou les écrire dans `src/lib/api.js`).
3. Modération : ajouter l'e-mail du modérateur dans la table `moderateurs`, créer son compte Supabase, puis ouvrir `/#/moderation`.
