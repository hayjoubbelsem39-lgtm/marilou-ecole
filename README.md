# Marilou École

Appli de suivi de l'instruction en famille de Marilou, à installer sur l'écran d'accueil
(iPhone et Android).

- 📅 **Calendrier** : activités prévues, séances de l'emploi du temps et thèmes (environ un toutes les 2 semaines) ;
- 📓 **Journal** : ce qu'elle a fait au jour le jour, avec photos ;
- ✅ **Compétences** : 3 niveaux (En cours / À confirmer / Acquis), avec l'historique de ses progrès ;
- 📖 **Coran et duaa** : Al-Fatiha + Juz' 'Amma (récitations de Mishary Al-Afasy, lecture en boucle),
  duaa du quotidien, niveaux, enregistrements de Marilou ;
- 🗓️ **Emploi du temps** : la semaine type (ballet, ateliers…), affichée automatiquement dans le
  calendrier ; une séance peut être annulée pour un jour précis ;
- 💡 **Boîte à idées** : idées d'activités avec photos, à planifier dans le calendrier en un geste ;
- 🌙 **Arabe** : vocabulaire en images, 11 thèmes de 20 mots au départ (image, mot avec harakat,
  traduction, 🔊 voix du téléphone ou votre enregistrement, suivi *pas encore vu / vu / retenu*),
  mode révision en cartes, photos à la place des emoji, notes d'atelier, comptines ;
- 🎧 **Audio** : histoires et comptines enregistrées par vous, liens vers des contenus en ligne.

Quand on coche une activité comme faite, l'appli propose de l'écrire directement dans le journal.

Tant que Supabase n'est pas relié (fichier `config.js` vide), l'appli fonctionne en
**mode démo** : les données restent sur l'appareil.

---

## Mise en route (à faire une seule fois)

### 1. Créer le projet Supabase
1. Aller sur **supabase.com** → *Start your project* → se connecter (par exemple avec le compte GitHub).
2. *New project* : nom `marilou-ecole`, choisir un mot de passe de base de données (le noter
   quelque part), région **Europe (Paris ou Frankfurt)** → *Create new project*.
3. Attendre 1 à 2 minutes que le projet soit prêt.

### 2. Créer la base de données
1. Menu de gauche → **SQL Editor** → *New query*.
2. Copier-coller **tout** le contenu du fichier [`supabase/schema.sql`](supabase/schema.sql).
3. Cliquer sur **Run**. Le message *Success* doit apparaître.
4. Recommencer avec le fichier [`supabase/v2.sql`](supabase/v2.sql) (nouvelle page *New query*),
   puis avec [`supabase/v3.sql`](supabase/v3.sql) (vocabulaire en images)
   et [`supabase/v4.sql`](supabase/v4.sql) (idées, compétences de fin de MS, histoires et comptines),
   puis [`supabase/v5.sql`](supabase/v5.sql) (« validé par » pour le Coran et les duaa, idées faites)
   et [`supabase/v6.sql`](supabase/v6.sql) (langue des sons).

### 3. Créer vos deux comptes et fermer les inscriptions
1. Menu de gauche → **Authentication** → **Users** → *Add user* → *Create new user* :
   e-mail + mot de passe, cocher **Auto Confirm User**. Recommencer pour le second compte.
2. **Authentication** → **Sign In / Providers** : désactiver
   **Allow new users to sign up**, puis *Save*. Ainsi, personne d'autre ne peut se créer un compte.

### 4. Relier l'appli
1. Menu de gauche → **Project Settings** → **API Keys** (ou bouton *Connect* en haut).
2. Récupérer l'**adresse du projet** (`https://xxxx.supabase.co`) et la clé publique
   (**anon public** ou **publishable**). ⚠️ Jamais la clé *service_role* / *secret*.
3. Les écrire dans [`config.js`](config.js).

Cette clé publique peut se trouver dans le code sans risque : sans compte, elle ne donne
accès à rien.

### 5. Installer sur les téléphones
- **iPhone (Safari)** : ouvrir l'adresse de l'appli → bouton *Partager* → *Sur l'écran d'accueil*.
- **Android (Chrome)** : ouvrir l'adresse → menu ⋮ → *Ajouter à l'écran d'accueil* / *Installer l'appli*.

À la première connexion, l'appli demande votre prénom : il s'affiche à côté de ce que chacun note.

---

## Bon à savoir
- La version gratuite de Supabase se met en pause après **7 jours sans utilisation**.
  Il suffit alors de se connecter sur supabase.com et de cliquer sur *Restore project*.
- Les photos sont réduites (1600 px maximum) avant l'envoi : 1 Go gratuit permet d'en
  stocker plusieurs milliers.
- Quand on revient dans l'appli, elle récupère automatiquement ce que l'autre a noté.
  Onglet **Plus** → *Actualiser* pour forcer la mise à jour.

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | la page de l'appli |
| `app.js` | le socle, le calendrier, le journal, les compétences |
| `styles.css` | l'apparence |
| `config.js` | adresse et clé Supabase |
| `parties.js` | emploi du temps, idées, arabe, Coran et duaa, audio |
| `vocabulaire.js` | vocabulaire arabe en images, révision |
| `donnees.js` | données de départ : sourates, duaa, semaine type |
| `illustrations.js`, `images/vocab/` | illustrations 3D du vocabulaire (Fluent Emoji de Microsoft, licence MIT) |
| `donnees-vocab.js` | vocabulaire de départ : 11 thèmes de 20 mots |
| `donnees-contenu.js` | idées d'activités, compétences de fin de moyenne section, histoires et comptines |
| `supabase/schema.sql` | création de la base de données et bilan de départ |
| `supabase/v2.sql` | tables de la version 2 (fabriqué par `node outils/generer-v2.js`) |
| `supabase/v3.sql` | vocabulaire en images (fabriqué par `node outils/generer-v3.js`) |
| `supabase/v4.sql` | contenu de départ (fabriqué par `node outils/generer-v4.js`) |
| `supabase/v5.sql` | « validé par » et idées faites |
| `supabase/v6.sql` | langue des sons (onglets Français / Arabe de la page Audio) |
| `polices/` | police arabe Amiri (licence SIL OFL) |
| `sw.js`, `manifest.json`, `icones/` | installation sur l'écran d'accueil |
| `lib/supabase.js` | bibliothèque Supabase (version 2.120.1) |
