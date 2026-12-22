-- =====================================================================
--  VERSION 9 : Marilou devient Mariam dans les textes déjà enregistrés
--  (l'histoire « La journée de … » et les titres des enregistrements).
--  À coller dans Supabase → SQL Editor → Run. Sans risque, relançable.
-- =====================================================================
update public.audios
set titre = replace(titre, 'Marilou', 'Mariam'),
    texte = replace(texte, 'Marilou', 'Mariam')
where titre like '%Marilou%' or texte like '%Marilou%';
