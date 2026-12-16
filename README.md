# Florian Gitton Studio

Portfolio photo + espace client (galeries privées, réservations, messages,
devis) et back-office admin.

## Stack

- **Next.js 16** (App Router, Server Components, Server Actions)
- **Supabase** : base **Postgres** (via `pg`) + **Storage** pour les photos
- **Vercel** pour l'hébergement, relié au dépôt **GitHub** (déploiement
  automatique à chaque `git push`)
- Authentification maison : mots de passe hachés (`bcryptjs`), session
  signée (JWT `jose`) dans un cookie httpOnly, vérifiée par `src/proxy.ts`
  pour toutes les routes `/client/*` et `/admin/*`
- **Tailwind CSS v4**

> GitHub Pages ne peut pas héberger cette appli : il ne sert que des
> fichiers statiques, sans serveur ni base de données. Le code vit sur
> GitHub, et Vercel l'exécute.

## 1. Créer le projet Supabase (une seule fois)

1. Sur <https://supabase.com>, créez un projet (région Europe, ex. Paris).
   Notez le mot de passe de la base.
2. **Project Settings → Database → Connection string → « Transaction
   pooler »** (port 6543) : c'est votre `DATABASE_URL` (remplacez
   `[YOUR-PASSWORD]`).
3. **Project Settings → API** : copiez l'URL du projet (`SUPABASE_URL`) et
   la clé secrète (`SUPABASE_SECRET_KEY`, ou l’ancienne clé service_role sous le nom `SUPABASE_SERVICE_ROLE_KEY`). Cette clé est
   secrète : ne la mettez jamais dans le code ni sur GitHub.

## 2. Lancer en local

```bash
npm install
cp .env.example .env.local     # puis remplissez les valeurs
npm run db:migrate             # crée les tables + le bucket "photos"
npm run db:seed                # crée le compte admin (ADMIN_EMAIL / ADMIN_PASSWORD)
npm run dev
```

- `npm run db:seed -- --demo` ajoute aussi des albums, rendez-vous,
  messages et devis d'exemple, ainsi qu'un client de démo
  (`client@demo.com` / `demo-client-2026`). **À ne pas faire sur la base
  de production.**
- `npm run db:migrate` peut être relancé sans risque après une mise à jour
  du schéma (`src/lib/schema.sql`).

## 3. Mettre en ligne avec Vercel

1. Poussez le code sur GitHub (`git push`).
2. Sur <https://vercel.com>, **Add New → Project**, importez le dépôt
   GitHub. Vercel détecte Next.js tout seul.
3. **Settings → Environment Variables** : ajoutez `SESSION_SECRET`,
   `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` et
   `SUPABASE_BUCKET` (mêmes valeurs qu'en local, sauf `SESSION_SECRET` : en
   production, générez-en un nouveau).
4. **Deploy**. Ensuite, chaque `git push` sur la branche principale
   redéploie le site automatiquement.

`db:migrate` et `db:seed` ne sont pas lancés par Vercel : exécutez-les
depuis votre ordinateur (avec le `.env.local` qui pointe vers la base
Supabase).

## Organisation du code

- `src/app/` — pages (site public, `/login`, `/register`, `/client/*`, `/admin/*`)
- `src/components/` — interface, par zone (`ui/`, `portfolio/`, `auth/`, `chat/`, `quotes/`, `admin/`)
- `src/lib/data/` — accès à la base (un fichier par table)
- `src/lib/actions/` — Server Actions (toutes vérifient le rôle côté serveur)
- `src/lib/auth/` — signature / vérification des sessions
- `src/lib/storage/supabase.ts` — envoi et suppression des photos
- `src/lib/schema.sql` — schéma Postgres
- `scripts/` — `migrate.ts`, `seed.ts`, `reset.ts`

## Ce que l'admin peut gérer

- **Albums** : titre, date affichée, catégorie, public/privé (partagé avec
  l'e-mail d'un client), import de photos, couverture, suppression.
- **Ordre des photos** : glisser-déposer sur ordinateur, flèches ◀ ▶ sur
  téléphone. **Légendes** modifiables directement sous chaque photo.
- **Contenu du site** (Admin → Contenu du site) : images des cases
  « À propos », « Services » et « Contact », photo de la fenêtre
  « À propos », texte « À propos », services et tarifs, types de séance
  proposés à la réservation, horaires de rendez-vous, jours de fermeture
  et dates fermées (vacances), e-mail, téléphone, liens Instagram/Facebook.
  Les cases Portraits, Mode, Mariage et Documentaire de l'accueil utilisent
  automatiquement les photos des albums publics de la catégorie.
- **Rendez-vous**, **messages** et **devis**.
- **Mot de passe** : chaque utilisateur (admin ou client) peut changer le
  sien dans « Mon compte ». Si Florian oublie le sien, on en redéfinit un
  dans Supabase > SQL Editor (voir la requête `update public.users …`).

## Sécurité et fonctionnement

- **Photos** : le navigateur de l'admin envoie chaque photo directement à
  Supabase Storage grâce à une URL signée à usage unique délivrée par le
  serveur. Formats acceptés : JPEG, PNG, WebP, AVIF, GIF, jusqu'à 20 Mo.
  Supprimer une photo ou un album supprime aussi les fichiers.
- Le bucket est **public en lecture** : chaque photo a une adresse
  aléatoire impossible à deviner, mais toute personne qui possède le lien
  peut la voir (comme un lien de partage).
- **Connexion** : 5 essais ratés par e-mail et par tranche de 15 minutes,
  mots de passe de 8 caractères minimum.
- **Réservations** : le serveur vérifie la date (pas passée, pas un
  dimanche), le créneau et la prestation ; un index unique empêche les
  doubles réservations.
- **Messages** : seul l'admin peut répondre au nom du studio ; les
  conversations se rafraîchissent toutes les 15 secondes.
- Les tables ont la **Row Level Security** activée sans aucune règle :
  l'API publique de Supabase ne peut pas y accéder, seul le serveur Next.js
  (connexion Postgres directe) le peut.
- Le service worker (PWA) ne met jamais en cache les pages privées, et son
  cache est vidé à la déconnexion.

## Pistes pour la suite

- E-mails de notification (réservation, devis, nouveau message) via un
  service comme Resend.
- Galeries privées avec des liens de photos signés et temporaires, si
  le bucket public ne suffit plus.
