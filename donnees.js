// =====================================================================
//  DONNÉES DE DÉPART
//  Utilisées en mode démo, et pour fabriquer supabase/v2.sql
//  (outils/generer-v2.js). En ligne, elles sont dans la base.
// =====================================================================

// Sourates : Al-Fatiha + Juz' 'Amma. [numéro, nom, nom arabe, nombre de versets]
window.SOURATES = [
  [1, "Al-Fatiha", "الفاتحة", 7],
  [78, "An-Naba'", "النبأ", 40],
  [79, "An-Nazi'at", "النازعات", 46],
  [80, "'Abasa", "عبس", 42],
  [81, "At-Takwir", "التكوير", 29],
  [82, "Al-Infitar", "الانفطار", 19],
  [83, "Al-Mutaffifin", "المطففين", 36],
  [84, "Al-Inshiqaq", "الانشقاق", 25],
  [85, "Al-Buruj", "البروج", 22],
  [86, "At-Tariq", "الطارق", 17],
  [87, "Al-A'la", "الأعلى", 19],
  [88, "Al-Ghashiya", "الغاشية", 26],
  [89, "Al-Fajr", "الفجر", 30],
  [90, "Al-Balad", "البلد", 20],
  [91, "Ash-Shams", "الشمس", 15],
  [92, "Al-Layl", "الليل", 21],
  [93, "Ad-Duha", "الضحى", 11],
  [94, "Ash-Sharh", "الشرح", 8],
  [95, "At-Tin", "التين", 8],
  [96, "Al-'Alaq", "العلق", 19],
  [97, "Al-Qadr", "القدر", 5],
  [98, "Al-Bayyina", "البينة", 8],
  [99, "Az-Zalzala", "الزلزلة", 8],
  [100, "Al-'Adiyat", "العاديات", 11],
  [101, "Al-Qari'a", "القارعة", 11],
  [102, "At-Takathur", "التكاثر", 8],
  [103, "Al-'Asr", "العصر", 3],
  [104, "Al-Humaza", "الهمزة", 9],
  [105, "Al-Fil", "الفيل", 5],
  [106, "Quraych", "قريش", 4],
  [107, "Al-Ma'un", "الماعون", 7],
  [108, "Al-Kawthar", "الكوثر", 3],
  [109, "Al-Kafirun", "الكافرون", 6],
  [110, "An-Nasr", "النصر", 3],
  [111, "Al-Masad", "المسد", 5],
  [112, "Al-Ikhlas", "الإخلاص", 4],
  [113, "Al-Falaq", "الفلق", 5],
  [114, "An-Nas", "الناس", 6],
];
// Sourates qu'elle connaît déjà (pas encore à 100 %)
window.SOURATES_CONNUES = [1, 112, 113, 114];

// Duaa du quotidien : [titre, texte arabe, traduction, niveau de départ]
window.DUAA = [
  ["Avant de manger", "بِسْمِ اللَّهِ", "Au nom d'Allah.", "a_confirmer"],
  ["Après avoir mangé", "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ", "Louange à Allah qui m'a nourri de ceci et me l'a accordé, sans force ni puissance de ma part.", null],
  ["Avant de dormir", "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", "C'est en Ton nom, ô Allah, que je meurs et que je vis.", null],
  ["Au réveil", "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", "Louange à Allah qui nous a rendu la vie après nous avoir fait mourir, et c'est vers Lui que sera la résurrection.", "a_confirmer"],
  ["En entrant aux toilettes", "بِسْمِ اللَّهِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ", "Au nom d'Allah. Ô Allah, je cherche refuge auprès de Toi contre les démons mâles et femelles.", null],
  ["En sortant des toilettes", "غُفْرَانَكَ", "(J'implore) Ton pardon.", null],
  ["En sortant de la maison", "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", "Au nom d'Allah, je place ma confiance en Allah, il n'y a de force ni de puissance qu'en Allah.", null],
  ["En entrant à la maison", "بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا", "Au nom d'Allah nous entrons, au nom d'Allah nous sortons, et en Allah notre Seigneur nous plaçons notre confiance.", null],
  ["En éternuant", "الْحَمْدُ لِلَّهِ", "Louange à Allah.", null],
  ["En montant en voiture", "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ", "Gloire à Celui qui a mis ceci à notre service alors que nous n'étions pas capables de le dominer, et c'est vers notre Seigneur que nous retournerons.", null],
];

// Semaine type : [titre, type, jour (1 = lundi … 7 = dimanche), début, fin]
window.CRENEAUX_DEPART = [
  ["Atelier Montessori", "atelier", 1, "10:00", "12:00"],
  ["Ballet", "loisir", 3, "17:00", "18:00"],
  ["Atelier Montessori", "atelier", 4, "10:00", "12:00"],
  ["Ballet", "loisir", 5, "17:00", "18:00"],
];
