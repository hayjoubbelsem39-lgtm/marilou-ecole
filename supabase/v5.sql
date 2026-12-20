-- =====================================================================
--  MARILOU ÉCOLE : version 5
--  « Validé par » pour le Coran et les duaa, idées faites.
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  À exécuter UNE SEULE FOIS, après supabase/v4.sql.
--  (Pour les compétences, « validé par » est déjà gardé dans l'historique.)
-- =====================================================================

alter table public.sourates add column valide_par text not null default '';
alter table public.duaa     add column valide_par text not null default '';

alter table public.idees add column fait boolean not null default false;
alter table public.idees add column date_fait date;
