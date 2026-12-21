-- =====================================================================
--  MARILOU ÉCOLE : version 7
--  Langue des sons (onglets Français / Arabe de la page Audio).
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  À exécuter UNE SEULE FOIS, après supabase/v5.sql.
--  Sans ce fichier, l'appli devine la langue de chaque son toute seule.
-- =====================================================================

alter table public.audios add column langue text not null default ''
  check (langue in ('', 'fr', 'ar'));
