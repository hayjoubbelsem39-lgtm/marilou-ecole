-- =====================================================================
--  MARIAM ÉCOLE : thème « Mots appris avec Maîtresse Hafida »
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  Sans danger si on le lance deux fois : rien n'est ajouté en double.
-- =====================================================================

-- Le thème, en tout premier dans la liste
insert into public.vocab_themes (id, nom, emoji, ordre)
values ('hafida', 'Mots appris avec Maîtresse Hafida', '👩‍🏫', -1)
on conflict (id) do nothing;

-- Les mots du cahier (déjà vus avec la maîtresse)
insert into public.mots (theme_id, image, ar, fr, ordre, statut, date_statut)
select 'hafida', image, ar, fr, ordre, 'vu', current_date from (values
  ('🦁', 'أَسَد', 'lion', 1),
  ('🐘', 'فِيل', 'éléphant', 2),
  ('🐄', 'بَقَرَة', 'vache', 3),
  ('🐴', 'حِصَان', 'cheval', 4),
  ('🐱', 'قِطّ', 'chat', 5)
) as m(image, ar, fr, ordre)
where not exists (select 1 from public.mots where theme_id = 'hafida');
