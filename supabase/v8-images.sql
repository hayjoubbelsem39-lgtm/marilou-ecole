-- =====================================================================
--  MARILOU ÉCOLE : version 8
--  Quatre images du vocabulaire remplacées par des illustrations
--  plus claires (famille, rectangle, gris, rose).
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  Sans danger : seules les images jamais modifiées sont changées.
-- =====================================================================

update public.vocab_themes set emoji = '🫂' where id = 'famille' and emoji = '👨‍👩‍👧';
update public.mots set image = '🫂' where theme_id = 'famille'         and ar = 'عَائِلَة'  and image = '👨‍👩‍👧';
update public.mots set image = '🧱' where theme_id = 'couleurs-formes' and ar = 'مُسْتَطِيل' and image = '▬';
update public.mots set image = '🩶' where theme_id = 'couleurs-formes' and ar = 'رَمَادِيّ'  and image = '🐘';
update public.mots set image = '🩷' where theme_id = 'couleurs-formes' and ar = 'وَرْدِيّ'   and image = '🎀';
