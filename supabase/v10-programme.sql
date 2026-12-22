-- =====================================================================
--  VERSION 10 : compétences alignées sur le programme officiel de
--  l'école maternelle (BO n° 41 du 31 octobre 2024 et BO n° 19 du
--  7 mai 2026), objectifs « à partir de 4 ans » (moyenne section).
--  À coller dans Supabase → SQL Editor → Run. Sans risque, relançable :
--  - les intitulés sont reformulés ; une compétence déjà évaluée garde
--    son évaluation et son historique ;
--  - les compétences du programme qui manquaient sont ajoutées « à évaluer ».
-- =====================================================================

update public.competences set intitule = 'Faire des phrases avec « parce que », « d''abord », « après »' where intitule = 'Faire des phrases complètes (qui, fait quoi, où)';
update public.competences set intitule = 'Raconter ce qu''elle a fait, dans l''ordre (au début, ensuite, pour finir)' where intitule = 'Raconter ce qu''elle a fait, dans l''ordre';
update public.competences set intitule = 'Comprendre une histoire lue : dire qui sont les personnages et ce qu''ils ressentent' where intitule = 'Comprendre une histoire lue et répondre à des questions dessus';
update public.competences set intitule = 'Raconter une histoire entendue plusieurs fois, dans l''ordre' where intitule = 'Raconter une histoire connue avec ses mots';
update public.competences set intitule = 'Dire ou chanter au moins 8 comptines ou chansons par cœur' where intitule = 'Dire une dizaine de comptines par cœur';
update public.competences set intitule = 'Frapper et compter les syllabes d''un mot' where intitule = 'Frapper les syllabes d''un mot';
update public.competences set intitule = 'Jouer avec les syllabes : en ajouter, en enlever, les inverser' where intitule = 'Trouver des mots qui riment' and niveau is null;
update public.competences set intitule = 'Nommer les lettres de son prénom' where intitule = 'Réciter la comptine de l''alphabet' and niveau is null;
update public.competences set intitule = 'Savoir à quoi servent les écrits de tous les jours (lettre, étiquette, menu, livre)' where intitule = 'Savoir à quoi sert l''écrit (livre, liste, lettre, affiche)';
update public.competences set intitule = 'Reconnaître une lettre en capitale, en minuscule et en attaché' where intitule = 'Reconnaître les prénoms de la famille' and niveau is null;
update public.competences set intitule = 'Tenir correctement son crayon (bonne pince, bonne posture)' where intitule = 'Tenir correctement son crayon';
update public.competences set intitule = 'Copier son prénom en lettres capitales' where intitule = 'Copier un mot en capitales en suivant un modèle';
update public.competences set intitule = 'Tracer des boucles, spirales, ponts et vagues' where intitule = 'Tracer traits, ronds, ponts, vagues et spirales';
update public.competences set intitule = 'Dessiner un bonhomme ou un animal', domaine = 'Arts' where intitule = 'Dessiner un bonhomme avec tête, corps, bras et jambes';
update public.competences set intitule = 'Donner une quantité demandée (jusqu''à 6)' where intitule = 'Donner une quantité demandée (jusqu''à 5, puis 10)';
update public.competences set intitule = 'Reconnaître sans compter les points du dé et les doigts (jusqu''à 6)' where intitule = 'Reconnaître les points du dé sans compter';
update public.competences set intitule = 'Associer une quantité, le nom du nombre et le chiffre (jusqu''à 6)' where intitule = 'Reconnaître les chiffres écrits de 1 à 10';
update public.competences set intitule = 'Comparer deux collections : plus que, moins que, autant' where intitule = 'Comparer deux collections (plus, moins, autant)';
update public.competences set intitule = 'Savoir que le nombre suivant, c''est « un de plus »' where intitule = 'Savoir que le nombre suivant, c''est « un de plus »';
update public.competences set intitule = 'Décomposer les nombres jusqu''à 6 (5, c''est 2 et 3)' where intitule = 'Décomposer les nombres jusqu''à 5 (3, c''est 2 et 1)';
update public.competences set intitule = 'Résoudre un petit problème : ajouter, enlever, partager' where intitule = 'Ajouter ou enlever des objets dans un petit problème';
update public.competences set intitule = 'Reconnaître le carré, le triangle et le disque' where intitule = 'Nommer le rond, le carré, le triangle et le rectangle';
update public.competences set intitule = 'Ranger des objets du plus court au plus long, et le dire' where intitule = 'Ranger 4 ou 5 objets du plus petit au plus grand';
update public.competences set intitule = 'Continuer un motif qui se répète et dire la règle (rouge, bleu, bleu…)' where intitule = 'Continuer une suite de couleurs (rouge, bleu, rouge…)';
update public.competences set intitule = 'Reproduire un assemblage ou un puzzle de 5 pièces' where intitule = 'Faire un puzzle de 12 à 20 pièces' and niveau is null;
update public.competences set intitule = 'Courir vite, sauter plusieurs obstacles, sauter sur un pied' where intitule = 'Courir, sauter à pieds joints, sauter sur un pied';
update public.competences set intitule = 'Lancer loin, lancer et attraper un ballon' where intitule = 'Lancer et attraper un ballon';
update public.competences set intitule = 'Garder l''équilibre : marcher à reculons, sur une ligne, à vélo' where intitule = 'Garder l''équilibre en marchant sur une ligne';
update public.competences set intitule = 'Chanter en montrant une émotion (joie, tristesse)' where intitule = 'Chanter une chanson en entier';
update public.competences set intitule = 'Reproduire un rythme simple (mains, claves)' where intitule = 'Taper un rythme simple dans les mains';
update public.competences set intitule = 'Danser et mimer des émotions sur une musique' where intitule = 'Danser et mimer sur une musique';
update public.competences set intitule = 'Nommer les jours de la semaine (7 jours)' where intitule = 'Connaître les jours de la semaine dans l''ordre';
update public.competences set intitule = 'Nommer l''hiver et l''été et dire ce qui change' where intitule = 'Reconnaître les saisons et le temps qu''il fait';
update public.competences set intitule = 'Associer chaque sens à son organe (les yeux et la vue, le nez et l''odorat…)' where intitule = 'Connaître les 5 sens';
update public.competences set intitule = 'Dire ce dont une plante ou un animal a besoin pour vivre' where intitule = 'Savoir ce dont une plante a besoin pour pousser';
update public.competences set intitule = 'Se laver les mains et se moucher seule' where intitule = 'Se laver les mains seule';

insert into public.competences (domaine, intitule, niveau, source) select 'Langage', 'Jouer avec les syllabes : en ajouter, en enlever, les inverser', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Jouer avec les syllabes : en ajouter, en enlever, les inverser');
insert into public.competences (domaine, intitule, niveau, source) select 'Lettres françaises', 'Nommer les lettres de son prénom', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Nommer les lettres de son prénom');
insert into public.competences (domaine, intitule, niveau, source) select 'Lettres françaises', 'Reconnaître une lettre en capitale, en minuscule et en attaché', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Reconnaître une lettre en capitale, en minuscule et en attaché');
insert into public.competences (domaine, intitule, niveau, source) select 'Formes et grandeurs', 'Reproduire un assemblage ou un puzzle de 5 pièces', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Reproduire un assemblage ou un puzzle de 5 pièces');
insert into public.competences (domaine, intitule, niveau, source) select 'Langage', 'Parler du passé et du futur (« hier j''ai… », « demain je vais… »)', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Parler du passé et du futur (« hier j''ai… », « demain je vais… »)');
insert into public.competences (domaine, intitule, niveau, source) select 'Langage', 'Bien prononcer les sons proches (f/v, s/z, p/b, t/d, k/g)', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Bien prononcer les sons proches (f/v, s/z, p/b, t/d, k/g)');
insert into public.competences (domaine, intitule, niveau, source) select 'Langage', 'Dire ce qu''on va faire et comment on va le faire', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Dire ce qu''on va faire et comment on va le faire');
insert into public.competences (domaine, intitule, niveau, source) select 'Lettres françaises', 'Donner le son de quelques lettres (les voyelles a, e, i, o, u)', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Donner le son de quelques lettres (les voyelles a, e, i, o, u)');
insert into public.competences (domaine, intitule, niveau, source) select 'Lettres françaises', 'Savoir qu''on lit de gauche à droite et de haut en bas', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Savoir qu''on lit de gauche à droite et de haut en bas');
insert into public.competences (domaine, intitule, niveau, source) select 'Écriture', 'Dicter une phrase à l''adulte, qui l''écrit', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Dicter une phrase à l''adulte, qui l''écrit');
insert into public.competences (domaine, intitule, niveau, source) select 'Écriture', 'Essayer d''écrire un mot simple avec un modèle', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Essayer d''écrire un mot simple avec un modèle');
insert into public.competences (domaine, intitule, niveau, source) select 'Nombres', 'Réciter les nombres jusqu''à 12', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Réciter les nombres jusqu''à 12');
insert into public.competences (domaine, intitule, niveau, source) select 'Nombres', 'Écrire les chiffres de 1 à 6', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Écrire les chiffres de 1 à 6');
insert into public.competences (domaine, intitule, niveau, source) select 'Nombres', 'Montrer le 1er, le 2e… jusqu''au 6e d''une file', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Montrer le 1er, le 2e… jusqu''au 6e d''une file');
insert into public.competences (domaine, intitule, niveau, source) select 'Nombres', 'Avancer un pion sur un jeu de plateau (type jeu de l''oie)', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Avancer un pion sur un jeu de plateau (type jeu de l''oie)');
insert into public.competences (domaine, intitule, niveau, source) select 'Formes et grandeurs', 'Reconnaître le cube, la boule, la pyramide et le cylindre', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Reconnaître le cube, la boule, la pyramide et le cylindre');
insert into public.competences (domaine, intitule, niveau, source) select 'Formes et grandeurs', 'Comparer le poids de deux objets (plus lourd, plus léger)', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Comparer le poids de deux objets (plus lourd, plus léger)');
insert into public.competences (domaine, intitule, niveau, source) select 'Découverte du monde', 'Utiliser aujourd''hui, hier et demain', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Utiliser aujourd''hui, hier et demain');
insert into public.competences (domaine, intitule, niveau, source) select 'Découverte du monde', 'Comprendre une durée avec un sablier ou un minuteur', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Comprendre une durée avec un sablier ou un minuteur');
insert into public.competences (domaine, intitule, niveau, source) select 'Découverte du monde', 'Se repérer : à droite, à gauche, au milieu, entre', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Se repérer : à droite, à gauche, au milieu, entre');
insert into public.competences (domaine, intitule, niveau, source) select 'Découverte du monde', 'Dire comment se déplacent les animaux (vole, rampe, nage…)', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Dire comment se déplacent les animaux (vole, rampe, nage…)');
insert into public.competences (domaine, intitule, niveau, source) select 'Découverte du monde', 'Citer des animaux qui pondent des œufs', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Citer des animaux qui pondent des œufs');
insert into public.competences (domaine, intitule, niveau, source) select 'Découverte du monde', 'Trier des objets : attirés ou non par l''aimant', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Trier des objets : attirés ou non par l''aimant');
insert into public.competences (domaine, intitule, niveau, source) select 'Découverte du monde', 'Voir que le sel disparaît dans l''eau, mais pas le riz', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Voir que le sel disparaît dans l''eau, mais pas le riz');
insert into public.competences (domaine, intitule, niveau, source) select 'Découverte du monde', 'Trouver comment faire fondre un glaçon', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Trouver comment faire fondre un glaçon');
insert into public.competences (domaine, intitule, niveau, source) select 'Vivre ensemble', 'Jouer à un jeu à règles et accepter de perdre', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Jouer à un jeu à règles et accepter de perdre');
insert into public.competences (domaine, intitule, niveau, source) select 'Arts', 'Écouter une musique et dire ce qu''elle fait ressentir', null, 'fr' where not exists (select 1 from public.competences where intitule = 'Écouter une musique et dire ce qu''elle fait ressentir');
