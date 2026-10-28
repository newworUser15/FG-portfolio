-- =====================================================================
--  Florian Gitton Studio — installation complète sur Supabase
-- =====================================================================
--  Où le lancer : Supabase > SQL Editor > New query > collez TOUT ce
--  fichier > Run.
--
--  Ce que fait le script :
--    1. crée les tables de l'appli (et les sécurise avec la RLS) ;
--    2. crée le bucket de stockage public "photos" ;
--    3. crée le compte admin (seulement si vous remplissez la partie 3).
--
--  Le script est ré-exécutable sans risque : il ne supprime rien et ne
--  recrée pas ce qui existe déjà.
-- =====================================================================


-- ---------------------------------------------------------------------
--  1. TABLES
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','client')),
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS albums (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  date_label TEXT NOT NULL,
  category TEXT NOT NULL,
  visibility TEXT NOT NULL CHECK (visibility IN ('public','private')),
  client_email TEXT NOT NULL DEFAULT '',
  cover_photo_id TEXT,
  sort_order BIGINT NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  src TEXT,
  width INTEGER NOT NULL DEFAULT 4,
  height INTEGER NOT NULL DEFAULT 5,
  tone TEXT NOT NULL DEFAULT '#2E3230',
  caption TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  photo_id TEXT NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, photo_id)
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  client_email TEXT NOT NULL,
  client_name TEXT NOT NULL,
  service TEXT NOT NULL,
  date TEXT NOT NULL,
  slot TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','confirmed','declined')) DEFAULT 'pending',
  note TEXT NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS message_threads (
  id TEXT PRIMARY KEY,
  client_email TEXT NOT NULL UNIQUE,
  client_name TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES message_threads(id) ON DELETE CASCADE,
  from_role TEXT NOT NULL CHECK (from_role IN ('client','admin')),
  text TEXT NOT NULL,
  ts BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  client_email TEXT NOT NULL,
  client_name TEXT NOT NULL,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent','accepted','declined')) DEFAULT 'sent',
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS quote_items (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  qty REAL NOT NULL DEFAULT 1,
  price REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS login_attempts (
  email TEXT NOT NULL,
  ts BIGINT NOT NULL
);

-- Contenu modifiable du site (textes, tarifs, coordonnées, images fixes),
-- géré depuis Admin > Contenu du site.
CREATE TABLE IF NOT EXISTS site_content (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_photos_album ON photos(album_id);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_email);
CREATE INDEX IF NOT EXISTS idx_appointments_date_slot ON appointments(date, slot);
CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_quotes_client ON quotes(client_email);
CREATE INDEX IF NOT EXISTS idx_quote_items_quote ON quote_items(quote_id);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email_ts ON login_attempts(email, ts);

-- Empêche deux réservations actives sur le même créneau (même si deux
-- clients valident exactement au même moment).
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_appointment_slot
  ON appointments(date, slot) WHERE status <> 'declined';

-- Les tables ne sont lues que par le serveur Next.js (connexion Postgres
-- directe). On active RLS sans aucune règle pour que l'API publique de
-- Supabase (clé "anon") ne puisse ni lire ni écrire ces tables.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_content ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------
--  2. STOCKAGE DES PHOTOS
-- ---------------------------------------------------------------------
--  Bucket public en lecture (chaque photo a une adresse aléatoire).
--  Les envois et suppressions passent uniquement par le serveur Next.js
--  (clé service_role) : aucune règle d'écriture publique n'est créée.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'photos', 'photos', true, 20971520,
  ARRAY['image/jpeg','image/png','image/webp','image/avif','image/gif']
)
ON CONFLICT (id) DO NOTHING;


-- ---------------------------------------------------------------------
--  3. COMPTE ADMIN
-- ---------------------------------------------------------------------
--  Remplacez les deux valeurs ci-dessous AVANT de lancer le script.
--  Mot de passe : 10 caractères minimum.
--  Si vous laissez 'CHANGEZ-MOI', cette étape est simplement ignorée
--  (vous pourrez créer l'admin plus tard avec `npm run db:seed`).
--
--  Après exécution, effacez le mot de passe de l'éditeur SQL : Supabase
--  garde l'historique des requêtes.
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

DO $$
DECLARE
  admin_email    text := 'florian.gitton21@gmail.com';
  admin_password text := 'CHANGEZ-MOI';
  admin_name     text := 'Florian Gitton';
BEGIN
  admin_email := lower(trim(admin_email));

  IF admin_password = 'CHANGEZ-MOI' OR length(admin_password) < 10 THEN
    RAISE NOTICE 'Compte admin NON créé : renseignez admin_password (10 caractères minimum).';
  ELSIF EXISTS (SELECT 1 FROM public.users WHERE lower(email) = admin_email) THEN
    RAISE NOTICE 'Un compte existe déjà pour %, rien n''a été modifié.', admin_email;
  ELSE
    INSERT INTO public.users (id, email, password_hash, name, role, created_at)
    VALUES (
      'u_' || replace(gen_random_uuid()::text, '-', ''),
      admin_email,
      -- même format bcrypt que l'appli (bcryptjs)
      extensions.crypt(admin_password, extensions.gen_salt('bf', 10)),
      admin_name,
      'admin',
      (extract(epoch FROM now()) * 1000)::bigint
    );
    RAISE NOTICE 'Compte admin créé pour %.', admin_email;
  END IF;
END $$;
