-- =====================================================================
--  MARILOU ÉCOLE : vocabulaire « Le cycle de la plante »
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  Sans danger si on le lance deux fois : rien n'est ajouté en double.
-- =====================================================================

-- Le thème, en premier dans la liste
insert into public.vocab_themes (id, nom, emoji, ordre)
values ('cycle-plante', 'Le cycle de la plante', '🌱', 0)
on conflict (id) do nothing;

-- Les mots (seulement si le thème n'a encore aucun mot)
insert into public.mots (theme_id, image, ar, fr, ordre)
select 'cycle-plante', image, ar, fr, ordre from (values
  ('🌰', 'بِذْرَة', 'graine', 1),
  ('🫘', 'عَدَس', 'lentilles', 2),
  ('🌱', 'نَبْتَة', 'petite plante, pousse', 3),
  ('🫚', 'جِذْر', 'racine', 4),
  ('🎋', 'سَاق', 'tige', 5),
  ('🍃', 'وَرَقَة', 'feuille', 6),
  ('🌸', 'زَهْرَة', 'fleur', 7),
  ('🍎', 'ثَمَرَة', 'fruit', 8),
  ('🟫', 'تُرْبَة', 'terre', 9),
  ('🪴', 'أَصِيص', 'pot de fleurs', 10),
  ('💧', 'مَاء', 'eau', 11),
  ('☀️', 'شَمْس', 'soleil', 12),
  ('💡', 'ضَوْء', 'lumière', 13),
  ('🌬️', 'هَوَاء', 'air', 14),
  ('🚿', 'مِرَشَّة', 'arrosoir', 15),
  ('🏡', 'حَدِيقَة', 'jardin', 16),
  ('🧑‍🌾', 'بُسْتَانِيّ', 'jardinier', 17),
  ('⛏️', 'يَحْفِر', 'il creuse (creuser)', 18),
  ('🤲', 'يَزْرَع', 'il plante, il sème (planter)', 19),
  ('💦', 'يَسْقِي', 'il arrose (arroser)', 20),
  ('🐣', 'تَنْبُت', 'elle germe (germer)', 21),
  ('📏', 'تَنْمُو', 'elle pousse, elle grandit (pousser)', 22),
  ('🥀', 'تَذْبُل', 'elle fane (faner)', 23)
) as m(image, ar, fr, ordre)
where not exists (select 1 from public.mots where theme_id = 'cycle-plante');
