-- =====================================================================
--  MARIAM ÉCOLE : un « thème » pour chaque entrée du journal
--  (pour réunir les photos d'un même sujet, ex. le cycle de la plante)
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  Sans danger si on le lance deux fois.
-- =====================================================================

alter table public.journal add column if not exists theme text not null default '';

-- Les entrées déjà écrites sur le cycle de la plante sont rangées dans ce thème
update public.journal set theme = 'Le cycle de la plante'
where theme = '' and (titre ilike '%cycle de la plante%' or titre ilike '%lentille%' or titre ilike '%germination%');

-- Recharge la liste des colonnes pour l'appli
notify pgrst, 'reload schema';
