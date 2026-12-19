-- =====================================================================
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
-- Semaine type : ateliers Montessori et ballet
insert into public.creneaux (titre, type, jour, heure_debut, heure_fin) values
  ('Atelier Montessori', 'atelier', 1, '10:00', '12:00'),
  ('Ballet', 'loisir', 3, '17:00', '18:00'),
  ('Atelier Montessori', 'atelier', 4, '10:00', '12:00'),
  ('Ballet', 'loisir', 5, '17:00', '18:00');

-- Al-Fatiha + Juz' 'Amma (Al-Fatiha, Al-Ikhlas, Al-Falaq, An-Nas : à confirmer)
insert into public.sourates (id, nom, nom_ar, versets, niveau, date_niveau) values
  (1, 'Al-Fatiha', 'الفاتحة', 7, 'a_confirmer', current_date),
  (78, 'An-Naba''', 'النبأ', 40, null, null),
  (79, 'An-Nazi''at', 'النازعات', 46, null, null),
  (80, '''Abasa', 'عبس', 42, null, null),
  (81, 'At-Takwir', 'التكوير', 29, null, null),
  (82, 'Al-Infitar', 'الانفطار', 19, null, null),
  (83, 'Al-Mutaffifin', 'المطففين', 36, null, null),
  (84, 'Al-Inshiqaq', 'الانشقاق', 25, null, null),
  (85, 'Al-Buruj', 'البروج', 22, null, null),
  (86, 'At-Tariq', 'الطارق', 17, null, null),
  (87, 'Al-A''la', 'الأعلى', 19, null, null),
  (88, 'Al-Ghashiya', 'الغاشية', 26, null, null),
  (89, 'Al-Fajr', 'الفجر', 30, null, null),
  (90, 'Al-Balad', 'البلد', 20, null, null),
  (91, 'Ash-Shams', 'الشمس', 15, null, null),
  (92, 'Al-Layl', 'الليل', 21, null, null),
  (93, 'Ad-Duha', 'الضحى', 11, null, null),
  (94, 'Ash-Sharh', 'الشرح', 8, null, null),
  (95, 'At-Tin', 'التين', 8, null, null),
  (96, 'Al-''Alaq', 'العلق', 19, null, null),
  (97, 'Al-Qadr', 'القدر', 5, null, null),
  (98, 'Al-Bayyina', 'البينة', 8, null, null),
  (99, 'Az-Zalzala', 'الزلزلة', 8, null, null),
  (100, 'Al-''Adiyat', 'العاديات', 11, null, null),
  (101, 'Al-Qari''a', 'القارعة', 11, null, null),
  (102, 'At-Takathur', 'التكاثر', 8, null, null),
  (103, 'Al-''Asr', 'العصر', 3, null, null),
  (104, 'Al-Humaza', 'الهمزة', 9, null, null),
  (105, 'Al-Fil', 'الفيل', 5, null, null),
  (106, 'Quraych', 'قريش', 4, null, null),
  (107, 'Al-Ma''un', 'الماعون', 7, null, null),
  (108, 'Al-Kawthar', 'الكوثر', 3, null, null),
  (109, 'Al-Kafirun', 'الكافرون', 6, null, null),
  (110, 'An-Nasr', 'النصر', 3, null, null),
  (111, 'Al-Masad', 'المسد', 5, null, null),
  (112, 'Al-Ikhlas', 'الإخلاص', 4, 'a_confirmer', current_date),
  (113, 'Al-Falaq', 'الفلق', 5, 'a_confirmer', current_date),
  (114, 'An-Nas', 'الناس', 6, 'a_confirmer', current_date);

-- Duaa du quotidien (avant de manger et au réveil : à confirmer)
insert into public.duaa (titre, texte_ar, traduction, niveau, date_niveau, ordre) values
  ('Avant de manger', 'بِسْمِ اللَّهِ', 'Au nom d''Allah.', 'a_confirmer', current_date, 1),
  ('Après avoir mangé', 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', 'Louange à Allah qui m''a nourri de ceci et me l''a accordé, sans force ni puissance de ma part.', null, null, 2),
  ('Avant de dormir', 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', 'C''est en Ton nom, ô Allah, que je meurs et que je vis.', null, null, 3),
  ('Au réveil', 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', 'Louange à Allah qui nous a rendu la vie après nous avoir fait mourir, et c''est vers Lui que sera la résurrection.', 'a_confirmer', current_date, 4),
  ('En entrant aux toilettes', 'بِسْمِ اللَّهِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ', 'Au nom d''Allah. Ô Allah, je cherche refuge auprès de Toi contre les démons mâles et femelles.', null, null, 5),
  ('En sortant des toilettes', 'غُفْرَانَكَ', '(J''implore) Ton pardon.', null, null, 6),
  ('En sortant de la maison', 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'Au nom d''Allah, je place ma confiance en Allah, il n''y a de force ni de puissance qu''en Allah.', null, null, 7),
  ('En entrant à la maison', 'بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا', 'Au nom d''Allah nous entrons, au nom d''Allah nous sortons, et en Allah notre Seigneur nous plaçons notre confiance.', null, null, 8),
  ('En éternuant', 'الْحَمْدُ لِلَّهِ', 'Louange à Allah.', null, null, 9),
  ('En montant en voiture', 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ', 'Gloire à Celui qui a mis ceci à notre service alors que nous n''étions pas capables de le dominer, et c''est vers notre Seigneur que nous retournerons.', null, null, 10);
