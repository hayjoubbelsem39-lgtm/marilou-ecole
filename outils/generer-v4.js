// Fabrique supabase/v4.sql à partir de donnees-contenu.js
//   node outils/generer-v4.js
const fs = require("fs");
const path = require("path");
global.window = {};
require(path.join(__dirname, "..", "donnees-contenu.js"));
const { IDEES_DEPART, COMPETENCES_MS, TEXTES_DEPART } = global.window;

const q = (v) => (v === null || v === undefined ? "null" : "'" + String(v).replace(/'/g, "''") + "'");

const debut = `-- =====================================================================
--  MARILOU ÉCOLE : version 4
--  Idées d'activités, compétences de fin de moyenne section,
--  histoires et comptines à lire.
-- =====================================================================
--  À copier-coller en entier dans Supabase :
--  menu "SQL Editor" > "+" (nouvelle page) > coller > bouton "Run".
--  À exécuter UNE SEULE FOIS, après supabase/v3.sql.
--  (Fichier fabriqué par outils/generer-v4.js : ne pas modifier à la main.)
-- =====================================================================

-- Une compétence peut être « à évaluer » (niveau vide)
alter table public.competences alter column niveau drop not null;
alter table public.competences alter column niveau drop default;
-- D'où vient la compétence : 'fr' programme français, 'ma' préscolaire marocain
alter table public.competences add column source text not null default '';

-- Les histoires et comptines peuvent avoir un texte à lire
alter table public.audios add column texte text not null default '';


`;

const idees = "-- Boîte à idées\ninsert into public.idees (domaine, titre, description) values\n" +
  IDEES_DEPART.map(([d, t, desc]) => `  (${q(d)}, ${q(t)}, ${q(desc)})`).join(",\n") + ";\n\n";

const comps = "-- Compétences de fin de moyenne section (à évaluer)\ninsert into public.competences (domaine, intitule, niveau, source) values\n" +
  COMPETENCES_MS.map(([d, i, s]) => `  (${q(d)}, ${q(i)}, null, ${q(s)})`).join(",\n") + ";\n\n";

const textes = "-- Histoires et comptines à lire\ninsert into public.audios (categorie, titre, texte) values\n" +
  TEXTES_DEPART.map(([c, t, x]) => `  (${q(c)}, ${q(t)}, ${q(x)})`).join(",\n") + ";\n";

fs.writeFileSync(path.join(__dirname, "..", "supabase", "v4.sql"), debut + idees + comps + textes);
console.log("supabase/v4.sql écrit");
