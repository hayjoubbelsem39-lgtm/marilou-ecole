-- =====================================================================
--  MARILOU ÉCOLE : création de la base de données
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "New query" > coller > bouton "Run".
--  À exécuter UNE SEULE FOIS, sur un projet neuf.
-- =====================================================================


-- ---------- Thèmes (un toutes les 2 semaines environ) ----------
create table public.themes (
  id          uuid primary key default gen_random_uuid(),
  titre       text not null,
  couleur     text not null default '#f4a259',
  date_debut  date not null,
  date_fin    date not null,
  notes       text not null default '',
  created_at  timestamptz not null default now()
);

-- ---------- Calendrier : activités prévues et ateliers ----------
create table public.activites (
  id           uuid primary key default gen_random_uuid(),
  date         date not null,
  heure        text not null default '',          -- ex. "10:30", vide = pas d'heure
  titre        text not null,
  description  text not null default '',
  type         text not null default 'activite'
               check (type in ('activite', 'atelier')),
  theme_id     uuid references public.themes(id) on delete set null,
  fait         boolean not null default false,
  created_at   timestamptz not null default now()
);
create index activites_date_idx on public.activites (date);

-- ---------- Journal : ce que Marilou a fait, avec photos ----------
create table public.journal (
  id           uuid primary key default gen_random_uuid(),
  date         date not null,
  titre        text not null default '',
  texte        text not null default '',
  domaine      text not null default '',
  photos       text[] not null default '{}',     -- chemins des photos dans le stockage
  activite_id  uuid references public.activites(id) on delete set null,
  auteur       text not null default '',
  created_at   timestamptz not null default now()
);
create index journal_date_idx on public.journal (date);

-- ---------- Compétences ----------
create table public.competences (
  id          uuid primary key default gen_random_uuid(),
  domaine     text not null,
  intitule    text not null,
  niveau      text not null default 'en_cours'
              check (niveau in ('en_cours', 'a_confirmer', 'acquis')),
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

-- ---------- Historique des progrès (une ligne à chaque changement) ----------
create table public.competences_historique (
  id             uuid primary key default gen_random_uuid(),
  competence_id  uuid not null references public.competences(id) on delete cascade,
  niveau         text not null
                 check (niveau in ('en_cours', 'a_confirmer', 'acquis')),
  date           date not null default current_date,
  note           text not null default '',
  auteur         text not null default '',
  created_at     timestamptz not null default now()
);
create index historique_competence_idx on public.competences_historique (competence_id);


-- =====================================================================
--  SÉCURITÉ : seules les personnes connectées (vous deux) ont accès.
--  Les inscriptions libres sont désactivées dans les réglages Supabase
--  (voir le README) : personne d'autre ne peut se créer un compte.
-- =====================================================================
-- Les nouveaux projets Supabase n'ouvrent plus les tables automatiquement :
-- on autorise explicitement les personnes connectées (et elles seules).
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

alter table public.themes                 enable row level security;
alter table public.activites              enable row level security;
alter table public.journal                enable row level security;
alter table public.competences            enable row level security;
alter table public.competences_historique enable row level security;

create policy "famille" on public.themes
  for all to authenticated using (true) with check (true);
create policy "famille" on public.activites
  for all to authenticated using (true) with check (true);
create policy "famille" on public.journal
  for all to authenticated using (true) with check (true);
create policy "famille" on public.competences
  for all to authenticated using (true) with check (true);
create policy "famille" on public.competences_historique
  for all to authenticated using (true) with check (true);


-- =====================================================================
--  PHOTOS : un espace de stockage privé
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false);

create policy "famille lit les photos" on storage.objects
  for select to authenticated using (bucket_id = 'photos');
create policy "famille ajoute des photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos');
create policy "famille modifie les photos" on storage.objects
  for update to authenticated using (bucket_id = 'photos');
create policy "famille supprime des photos" on storage.objects
  for delete to authenticated using (bucket_id = 'photos');


-- =====================================================================
--  BILAN DE DÉPART : ce que Marilou sait déjà faire (décembre 2026)
-- =====================================================================
with nouvelles as (
  insert into public.competences (domaine, intitule, niveau) values
    ('Lettres arabes',     'Reconnaître les lettres',                        'acquis'),
    ('Lettres arabes',     'Associer chaque lettre à son son',               'a_confirmer'),
    ('Lettres françaises', 'Reconnaître les lettres',                        'acquis'),
    ('Lettres françaises', 'Associer chaque lettre à son son',               'a_confirmer'),
    ('Vocabulaire arabe',  'Retenir les mots vus en atelier',                'en_cours'),
    ('Nombres',            'Compter jusqu''à 10',                            'acquis'),
    ('Nombres',            'Compter jusqu''à 20',                            'a_confirmer'),
    ('Nombres',            'Reconnaître et dénombrer les petites quantités', 'acquis'),
    ('Écriture',           'Reconnaître son prénom',                         'acquis'),
    ('Écriture',           'Écrire son prénom en capitales',                 'acquis')
  returning id, niveau
)
insert into public.competences_historique (competence_id, niveau, note)
select id, niveau, 'Bilan de départ' from nouvelles;
