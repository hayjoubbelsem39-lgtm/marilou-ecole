// Fabrique supabase/v2.sql à partir de donnees.js
//   node outils/generer-v2.js
const fs = require("fs");
const path = require("path");
global.window = {};
require(path.join(__dirname, "..", "donnees.js"));
const { SOURATES, SOURATES_CONNUES, DUAA, CRENEAUX_DEPART } = global.window;

const q = (v) => (v === null || v === undefined ? "null" : "'" + String(v).replace(/'/g, "''") + "'");

const tables = `-- =====================================================================
--  MARILOU ÉCOLE : version 2
--  Emploi du temps, boîte à idées, arabe, Coran et duaa, audio.
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  À exécuter UNE SEULE FOIS, après supabase/schema.sql.
--  (Fichier fabriqué par outils/generer-v2.js : ne pas modifier à la main.)
-- =====================================================================


-- ---------- Emploi du temps : la semaine type ----------
create table public.creneaux (
  id           uuid primary key default gen_random_uuid(),
  titre        text not null,
  type         text not null default 'atelier'
               check (type in ('atelier', 'loisir', 'activite')),
  jour         smallint not null check (jour between 1 and 7),   -- 1 = lundi … 7 = dimanche
  heure_debut  text not null default '',
  heure_fin    text not null default '',
  date_debut   date not null default current_date,
  date_fin     date,                                             -- vide = sans fin
  notes        text not null default '',
  created_at   timestamptz not null default now()
);

-- Séances annulées (un jour précis)
create table public.creneaux_annules (
  id          uuid primary key default gen_random_uuid(),
  creneau_id  uuid not null references public.creneaux(id) on delete cascade,
  date        date not null,
  created_at  timestamptz not null default now(),
  unique (creneau_id, date)
);

-- ---------- Boîte à idées ----------
create table public.idees (
  id           uuid primary key default gen_random_uuid(),
  titre        text not null,
  description  text not null default '',
  domaine      text not null default '',
  theme_id     uuid references public.themes(id) on delete set null,
  lien         text not null default '',
  photos       text[] not null default '{}',
  auteur       text not null default '',
  created_at   timestamptz not null default now()
);

-- ---------- Arabe : carnet de vocabulaire par thème ----------
create table public.vocabulaire (
  id          uuid primary key default gen_random_uuid(),
  titre       text not null,
  date        date not null default current_date,
  mots        text not null default '',          -- un mot par ligne : "أَحْمَر — rouge"
  statut      text not null default 'vu' check (statut in ('vu', 'retenu')),
  photos      text[] not null default '{}',
  auteur      text not null default '',
  created_at  timestamptz not null default now()
);

-- ---------- Coran : sourates ----------
create table public.sourates (
  id           smallint primary key,             -- numéro de la sourate
  nom          text not null,
  nom_ar       text not null,
  versets      smallint not null,
  niveau       text check (niveau in ('en_cours', 'a_confirmer', 'acquis')),
  date_niveau  date,
  created_at   timestamptz not null default now()
);

-- ---------- Duaa ----------
create table public.duaa (
  id           uuid primary key default gen_random_uuid(),
  titre        text not null,
  texte_ar     text not null default '',
  traduction   text not null default '',
  niveau       text check (niveau in ('en_cours', 'a_confirmer', 'acquis')),
  date_niveau  date,
  ordre        smallint not null default 0,
  created_at   timestamptz not null default now()
);

-- ---------- Audio : enregistrements et liens ----------
create table public.audios (
  id          uuid primary key default gen_random_uuid(),
  titre       text not null default '',
  categorie   text not null default 'autre'
              check (categorie in ('histoire', 'comptine', 'recitation', 'prononciation', 'autre')),
  chemin      text not null default '',          -- fichier enregistré (stockage "audios")
  lien        text not null default '',          -- ou lien vers un contenu en ligne
  ref_type    text not null default '',          -- 'sourate', 'duaa', 'mot' ou vide
  ref_id      text not null default '',
  theme_id    uuid references public.themes(id) on delete set null,
  date        date not null default current_date,
  auteur      text not null default '',
  created_at  timestamptz not null default now()
);


-- =====================================================================
--  SÉCURITÉ : seules les personnes connectées (vous deux) ont accès
-- =====================================================================
grant select, insert, update, delete on
  public.creneaux, public.creneaux_annules, public.idees, public.vocabulaire,
  public.sourates, public.duaa, public.audios
  to authenticated;

alter table public.creneaux         enable row level security;
alter table public.creneaux_annules enable row level security;
alter table public.idees            enable row level security;
alter table public.vocabulaire      enable row level security;
alter table public.sourates         enable row level security;
alter table public.duaa             enable row level security;
alter table public.audios           enable row level security;

create policy "famille" on public.creneaux         for all to authenticated using (true) with check (true);
create policy "famille" on public.creneaux_annules for all to authenticated using (true) with check (true);
create policy "famille" on public.idees            for all to authenticated using (true) with check (true);
create policy "famille" on public.vocabulaire      for all to authenticated using (true) with check (true);
create policy "famille" on public.sourates         for all to authenticated using (true) with check (true);
create policy "famille" on public.duaa             for all to authenticated using (true) with check (true);
create policy "famille" on public.audios           for all to authenticated using (true) with check (true);

-- Espace de stockage privé pour les enregistrements audio
insert into storage.buckets (id, name, public) values ('audios', 'audios', false);

create policy "famille lit les audios" on storage.objects
  for select to authenticated using (bucket_id = 'audios');
create policy "famille ajoute des audios" on storage.objects
  for insert to authenticated with check (bucket_id = 'audios');
create policy "famille modifie les audios" on storage.objects
  for update to authenticated using (bucket_id = 'audios');
create policy "famille supprime des audios" on storage.objects
  for delete to authenticated using (bucket_id = 'audios');


-- =====================================================================
--  DONNÉES DE DÉPART
-- =====================================================================
`;

const creneaux = "-- Semaine type : ateliers Montessori et ballet\ninsert into public.creneaux (titre, type, jour, heure_debut, heure_fin) values\n" +
  CRENEAUX_DEPART.map(([t, ty, j, d, f]) => `  (${q(t)}, ${q(ty)}, ${j}, ${q(d)}, ${q(f)})`).join(",\n") + ";\n\n";

const sourates = "-- Al-Fatiha + Juz' 'Amma (Al-Fatiha, Al-Ikhlas, Al-Falaq, An-Nas : à confirmer)\ninsert into public.sourates (id, nom, nom_ar, versets, niveau, date_niveau) values\n" +
  SOURATES.map(([n, nom, ar, v]) => {
    const connue = SOURATES_CONNUES.includes(n);
    return `  (${n}, ${q(nom)}, ${q(ar)}, ${v}, ${connue ? "'a_confirmer'" : "null"}, ${connue ? "current_date" : "null"})`;
  }).join(",\n") + ";\n\n";

const duaa = "-- Duaa du quotidien (avant de manger et au réveil : à confirmer)\ninsert into public.duaa (titre, texte_ar, traduction, niveau, date_niveau, ordre) values\n" +
  DUAA.map(([t, ar, tr, niv], i) => `  (${q(t)}, ${q(ar)}, ${q(tr)}, ${q(niv)}, ${niv ? "current_date" : "null"}, ${i + 1})`).join(",\n") + ";\n";

fs.writeFileSync(path.join(__dirname, "..", "supabase", "v2.sql"), tables + creneaux + sourates + duaa);
console.log("supabase/v2.sql écrit");
