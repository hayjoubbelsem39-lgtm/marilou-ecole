// Fabrique supabase/v3.sql à partir de donnees-vocab.js
//   node outils/generer-v3.js
const fs = require("fs");
const path = require("path");
global.window = {};
require(path.join(__dirname, "..", "donnees-vocab.js"));
const { VOCAB_DEPART } = global.window;

const q = (v) => (v === null || v === undefined ? "null" : "'" + String(v).replace(/'/g, "''") + "'");

const tables = `-- =====================================================================
--  MARILOU ÉCOLE : version 3
--  Vocabulaire arabe en images, par thème.
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  À exécuter UNE SEULE FOIS, après supabase/v2.sql.
--  (Fichier fabriqué par outils/generer-v3.js : ne pas modifier à la main.)
-- =====================================================================


-- ---------- Les thèmes de vocabulaire ----------
create table public.vocab_themes (
  id          text primary key,
  nom         text not null,
  emoji       text not null default '',
  ordre       integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------- Les mots ----------
create table public.mots (
  id           uuid primary key default gen_random_uuid(),
  theme_id     text not null references public.vocab_themes(id) on delete cascade,
  ar           text not null,                       -- le mot avec les harakat
  fr           text not null default '',            -- la traduction
  image        text not null default '',            -- un emoji
  photo        text,                                -- ou une photo (espace "photos")
  statut       text not null default 'nouveau'
               check (statut in ('nouveau', 'vu', 'retenu')),
  date_statut  date,
  ordre        integer not null default 0,
  created_at   timestamptz not null default now()
);
create index mots_theme on public.mots (theme_id);

-- ---------- Droits : réservés aux comptes connectés ----------
grant select, insert, update, delete on public.vocab_themes, public.mots to authenticated;
alter table public.vocab_themes enable row level security;
alter table public.mots         enable row level security;
create policy "famille" on public.vocab_themes for all to authenticated using (true) with check (true);
create policy "famille" on public.mots         for all to authenticated using (true) with check (true);


`;

const themes = "-- Les thèmes de départ\ninsert into public.vocab_themes (id, nom, emoji, ordre) values\n" +
  VOCAB_DEPART.map(([id, nom, emoji], i) => `  (${q(id)}, ${q(nom)}, ${q(emoji)}, ${i + 1})`).join(",\n") + ";\n\n";

const mots = "-- Les mots de départ (20 par thème)\ninsert into public.mots (theme_id, image, ar, fr, ordre) values\n" +
  VOCAB_DEPART.flatMap(([id, , , liste]) =>
    liste.map(([image, ar, fr], i) => `  (${q(id)}, ${q(image)}, ${q(ar)}, ${q(fr)}, ${i + 1})`)).join(",\n") + ";\n";

fs.writeFileSync(path.join(__dirname, "..", "supabase", "v3.sql"), tables + themes + mots);
console.log("supabase/v3.sql écrit");
