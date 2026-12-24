# Architecture & déploiement

## Vue d'ensemble

Application **sans backend** : un front Vue statique qui parle directement à
**Supabase** (Postgres pour le contenu, Storage pour les médias, Auth pour le
login). Aucun serveur à maintenir, pas de base à héberger, pas de disque.

```
NovaGraphik/
├── app/                    # Frontend Vue 3 + Vite + Tailwind v4
│   ├── src/
│   │   ├── lib/api.ts      # data layer Supabase (Postgres, RLS)
│   │   ├── lib/supabase.ts # client Supabase (auth + data + storage)
│   │   ├── composables/useUpload.ts  # upload → Supabase Storage
│   │   └── …
│   ├── nixpacks.toml
│   └── .env.example
├── supabase/
│   └── schema.sql          # tables + RLS + bucket Storage (à exécuter 1x)
├── scripts/
│   └── migrate-to-supabase.mjs   # migration one-shot des anciennes données
├── vercel.json             # déploiement Vercel (production)
├── nixpacks.toml           # déploiement Railway (ancien hébergement)
├── .mcp.json               # MCP Supabase (accès assisté au projet)
├── MIGRATION.md            # guide de migration depuis l'ancien backend
└── package.json            # workspace unique: app
```

## Quickstart local

```bash
npm install
cp app/.env.example app/.env   # renseigner VITE_SUPABASE_URL / ANON_KEY / BUCKET
npm run dev                    # front sur http://localhost:5173
```

| Commande | Effet |
|---|---|
| `npm run dev` | front (Vite) |
| `npm run build` | build prod → `app/dist/` |
| `npm start` | sert `app/dist` en statique (vite preview) |
| `npm run migrate:supabase` | migration des anciennes données → Supabase |

## Supabase (une fois)

1. **SQL Editor** → exécuter `supabase/schema.sql` (tables + RLS + bucket `media`).
2. (Si migration depuis l'ancien backend) suivre `MIGRATION.md`.
3. Récupérer `Project URL` et `anon key` (**Settings → API**).

Règles d'accès (RLS, identiques à l'ancien `requireAdmin`) : lecture publique
du contenu visible, écriture réservée aux utilisateurs Supabase connectés.

## Déploiement Vercel (production)

Projet Vercel `novagraphik`, relié au dépôt GitHub : un push sur `develop` déploie
en production, les autres branches en preview. Tout le build est décrit dans
`vercel.json` :

- install `npm ci`, build `npm run build`, sortie `app/dist` ;
- les pages pré-rendues sont servies telles quelles ; le dashboard (`/espace-nova`) et
  les contenus publiés depuis le dernier build passent par `spa.html`, l’app vide ;
- toute autre URL reçoit `404.html`, avec un statut 404, et l'app y affiche la page 404 de Nova ;
- cache immuable d'un an sur `/assets/*` (fichiers hashés par Vite).

Le Chrome de Puppeteer ne démarre pas sur l'image de build Vercel (bibliothèques
système absentes). `scripts/prerender.mjs` y utilise donc `@sparticuz/chromium`, dont
la version majeure doit rester celle du Chrome visé par `puppeteer`.

**Variables** (Settings → Environment Variables) :

| Clé | Valeur |
|---|---|
| `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | (anon key) |
| `VITE_SUPABASE_BUCKET` | `media` |
| `VITE_POSTHOG_KEY` / `VITE_POSTHOG_HOST` | token et hôte PostHog (statistiques) |

Elles servent au build, sitemap et pré-rendu compris. Cocher aussi **Preview** pour
que les previews affichent le contenu.

**Statistiques du tableau de bord** (bloc « Audience » de `/admin`) : la fonction
Supabase `site-stats` lit cinq endpoints PostHog (`nova_audience_totals`,
`nova_audience_daily`, `nova_audience_hourly`, `nova_audience_top_pages`,
`nova_audience_countries`,
projet 724817). Elle a besoin
d'une clé personnelle PostHog (Settings → Personal API keys, scopes `endpoint:read`
et `query:read`), gardée dans ses secrets et jamais dans le navigateur :

```
supabase functions deploy site-stats --project-ref <ref> --no-verify-jwt
supabase secrets set POSTHOG_PERSONAL_API_KEY=phx_xxx --project-ref <ref>
```

**Domaine** (DNS chez Hostinger, le reste de la zone, dont les e-mails, ne change pas) :

| Nom | Type | Valeur |
|---|---|---|
| `@` | A | `216.198.79.1` et `64.29.17.1` |
| `www` | CNAME | `ae260c17095f70c3.vercel-dns-017.com.` (redirigé vers l'apex) |

## Déploiement Railway (ancien hébergement, un seul service statique)

1. **New Project → Deploy from GitHub** → repo, branche voulue.
2. **Settings → General** : Root Directory = racine du repo (utilise
   `nixpacks.toml` : build du front + `npm start` qui sert `app/dist`).
3. **Settings → Variables** :

   | Clé | Valeur |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | (anon key) |
   | `VITE_SUPABASE_BUCKET` | `media` |

4. **Networking → Generate Domain**.

Plus de service backend, plus de volume, plus de `DB_PATH`/`UPLOADS_DIR`.

## Vérifs post-déploiement

- `/` charge la page d'accueil (contenu depuis Supabase).
- `/admin` → login Supabase, puis édition (écrit dans Postgres + Storage).
- Les médias s'affichent depuis `https://<ref>.supabase.co/storage/v1/object/public/media/…`.
