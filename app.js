// =====================================================================
//  MARIAM ÉCOLE
//  Suivi de l'instruction de Mariam.
//  Ce fichier : le socle (stockage, navigation), le calendrier, le journal
//  et les compétences. Les autres parties sont dans parties.js.
// =====================================================================
"use strict";

// ---------------------------------------------------------------------
//  RÉGLAGES ET LISTES
// ---------------------------------------------------------------------
const CFG = window.MARILOU_CONFIG || {};
const MODE_DEMO = !CFG.supabaseUrl || !CFG.supabaseAnonKey;

const NIVEAUX = {
  en_cours:    { label: "En cours",    couleur: "var(--cours)" },
  a_confirmer: { label: "À confirmer", couleur: "var(--confirmer)" },
  acquis:      { label: "Acquis",      couleur: "var(--acquis)" },
};
const ORDRE_NIVEAUX = ["en_cours", "a_confirmer", "acquis"];

// Domaines proposés (on peut en créer d'autres librement)
const DOMAINES = [
  "Lettres arabes", "Lettres françaises", "Vocabulaire arabe", "Langage",
  "Nombres", "Formes et grandeurs", "Écriture", "Motricité", "Autonomie", "Découverte du monde", "Arts",
  "Vivre ensemble", "Éducation islamique",
];

// Qui a validé un niveau (compétences, sourates, duaa)
const VALIDEURS = ["Papa", "Maman", "Maîtresse Hafida"];
function dernierValideur() {
  // le dernier choix fait sur ce téléphone, sinon la personne connectée (ex. prénom « Hafida »)
  const p = (S.prenom || "").toLowerCase().trim();
  return localStorage.getItem("marilou-valide-par")
    || (p && VALIDEURS.find((v) => v.toLowerCase() === p || v.toLowerCase().endsWith(" " + p))) || "";
}
function htmlValidePar(valeur) {
  const v = valeur || dernierValideur();
  return `<label class="champ valide-par"><span>Validé par</span><select name="valide_par" data-role="valide-par">
    <option value="">Choisir…</option>
    ${VALIDEURS.map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}
  </select></label>`;
}
function retenirValideur(v) { if (v) localStorage.setItem("marilou-valide-par", v); }

// Compétences côté arabe (langue arabe et éducation islamique) / côté français (tout le reste)
function competenceArabe(c) {
  return ["Lettres arabes", "Vocabulaire arabe", "Éducation islamique"].includes(c.domaine)
    || /arabe|islam/i.test(c.domaine) || /en arabe/i.test(c.intitule);
}

// D'où vient une compétence (programmes de fin de moyenne section)
const SOURCES = { fr: "Programme français (maternelle, 2026)", ma: "Préscolaire marocain", "fr+ma": "Programmes français et marocain" };

// Pastille de niveau d'une compétence (vide = pas encore évaluée)
function pastilleNiveau(niveau) {
  return niveau && NIVEAUX[niveau]
    ? `<span class="niv ${niveau}">${NIVEAUX[niveau].label}</span>`
    : `<span class="niv vide">À évaluer</span>`;
}

const COULEURS_THEME = ["#f4a259", "#7fb7be", "#b693e6", "#8cc084", "#f28f8f", "#e9c46a"];

// Bilan de départ, utilisé seulement en mode démo
// (en ligne, il est créé par le fichier supabase/schema.sql)
const BILAN_DEPART = [
  ["Lettres arabes", "Reconnaître les lettres", "acquis"],
  ["Lettres arabes", "Associer chaque lettre à son son", "a_confirmer"],
  ["Lettres françaises", "Reconnaître les lettres", "acquis"],
  ["Lettres françaises", "Associer chaque lettre à son son", "a_confirmer"],
  ["Vocabulaire arabe", "Retenir les mots vus en atelier", "en_cours"],
  ["Nombres", "Compter jusqu'à 10", "acquis"],
  ["Nombres", "Compter jusqu'à 20", "a_confirmer"],
  ["Nombres", "Reconnaître et dénombrer les petites quantités", "acquis"],
  ["Écriture", "Reconnaître son prénom", "acquis"],
  ["Écriture", "Écrire son prénom en capitales", "acquis"],
];

// ---------------------------------------------------------------------
//  PETITS OUTILS
// ---------------------------------------------------------------------
const $ = (sel, racine = document) => racine.querySelector(sel);
const $$ = (sel, racine = document) => [...racine.querySelectorAll(sel)];

// Protège le texte saisi avant de l'afficher dans la page
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function nouvelId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// Dates sous forme "AAAA-MM-JJ" (heure locale du téléphone)
function cleJour(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function aujourdhui() { return cleJour(new Date()); }
function versDate(cle) {
  const [a, m, j] = cle.split("-").map(Number);
  return new Date(a, m - 1, j);
}
function plusJours(cle, n) {
  const d = versDate(cle);
  d.setDate(d.getDate() + n);
  return cleJour(d);
}
function dateLongue(cle) {
  return versDate(cle).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}
function dateCourte(cle) {
  return versDate(cle).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
function periode(debut, fin) {
  return "du " + dateCourte(debut) + " au " + dateCourte(fin);
}
function premierDuMois(cle) { return cle.slice(0, 8) + "01"; }

function ajouterMois(cle, n) {
  const d = versDate(cle);
  return cleJour(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

function messageErreur(err) {
  const m = (err && (err.message || err.error_description)) || String(err);
  if (/fetch|network|Load failed/i.test(m)) return "Pas de connexion internet ?";
  if (/Invalid login/i.test(m)) return "E-mail ou mot de passe incorrect.";
  if (/JWT|token/i.test(m)) return "Session expirée, reconnecte-toi.";
  return m;
}

// ---------------------------------------------------------------------
//  STOCKAGE DES DONNÉES
//  Deux versions avec les mêmes fonctions :
//   - Supabase : en ligne, partagé entre vous deux
//   - Démo : sur l'appareil uniquement, pour essayer
// ---------------------------------------------------------------------
function stockageSupabase(sb) {
  async function verifier({ data, error }) {
    if (error) throw error;
    return data;
  }
  return {
    async lister(table) {
      // Supabase renvoie 1000 lignes maximum par demande : on lit par paquets
      const tout = [];
      for (let debut = 0; ; debut += 1000) {
        const lot = await verifier(await sb.from(table).select("*").range(debut, debut + 999));
        tout.push(...lot);
        if (lot.length < 1000) return tout;
      }
    },
    async ajouter(table, lignes) {
      return verifier(await sb.from(table).insert(lignes).select());
    },
    async modifier(table, id, changements) {
      return verifier(await sb.from(table).update(changements).eq("id", id).select().single());
    },
    async supprimer(table, id) {
      await verifier(await sb.from(table).delete().eq("id", id));
    },
    // Fichiers : "photos" (images) ou "audios" (enregistrements)
    async envoyerFichier(espace, blob, extension, type) {
      const chemin = new Date().getFullYear() + "/" + nouvelId() + "." + extension;
      await verifier(await sb.storage.from(espace).upload(chemin, blob, { contentType: type }));
      return chemin;
    },
    async adresses(espace, chemins) {
      if (!chemins.length) return {};
      const liste = await verifier(await sb.storage.from(espace).createSignedUrls(chemins, 60 * 60 * 12));
      const res = {};
      liste.forEach((x) => { if (x.signedUrl) res[x.path] = x.signedUrl; });
      return res;
    },
    async supprimerFichiers(espace, chemins) {
      if (chemins.length) await sb.storage.from(espace).remove(chemins);
    },
  };
}

function stockageDemo() {
  const CLE = "marilou-demo";
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } };
  const ecrire = (d) => localStorage.setItem(CLE, JSON.stringify(d));
  // Imite les liens entre tables de la vraie base
  const LIENS = {
    themes: [["activites", "theme_id", "vider"]],
    activites: [["journal", "activite_id", "vider"]],
    competences: [["competences_historique", "competence_id", "supprimer"]],
    creneaux: [["creneaux_annules", "creneau_id", "supprimer"]],
    vocab_themes: [["mots", "theme_id", "supprimer"]],
  };
  return {
    async lister(table) { return (lire()[table] || []).slice(); },
    async ajouter(table, lignes) {
      const d = lire();
      const maintenant = new Date().toISOString();
      const ajout = (Array.isArray(lignes) ? lignes : [lignes]).map((l) => ({ id: nouvelId(), created_at: maintenant, ...l }));
      d[table] = (d[table] || []).concat(ajout);
      ecrire(d);
      return ajout;
    },
    async modifier(table, id, changements) {
      const d = lire();
      const ligne = (d[table] || []).find((x) => x.id === id);
      Object.assign(ligne, changements);
      ecrire(d);
      return ligne;
    },
    async supprimer(table, id) {
      const d = lire();
      d[table] = (d[table] || []).filter((x) => x.id !== id);
      (LIENS[table] || []).forEach(([t, col, action]) => {
        if (action === "supprimer") d[t] = (d[t] || []).filter((x) => x[col] !== id);
        else (d[t] || []).forEach((x) => { if (x[col] === id) x[col] = null; });
      });
      ecrire(d);
    },
    async envoyerFichier(espace, blob, extension) {
      const chemin = "demo/" + nouvelId() + "." + extension;
      const url = await new Promise((ok, ko) => {
        const r = new FileReader();
        r.onload = () => ok(r.result);
        r.onerror = ko;
        r.readAsDataURL(blob);
      });
      try { localStorage.setItem("marilou-demo-fichier:" + espace + "/" + chemin, url); }
      catch (e) { throw new Error("Mémoire pleine : le mode démo ne peut pas garder plus de fichiers."); }
      return chemin;
    },
    async adresses(espace, chemins) {
      const res = {};
      chemins.forEach((c) => { const u = localStorage.getItem("marilou-demo-fichier:" + espace + "/" + c); if (u) res[c] = u; });
      return res;
    },
    async supprimerFichiers(espace, chemins) {
      chemins.forEach((c) => localStorage.removeItem("marilou-demo-fichier:" + espace + "/" + c));
    },
  };
}

// ---------------------------------------------------------------------
//  ÉTAT DE L'APPLI
// ---------------------------------------------------------------------
let sb = null;       // client Supabase
let db = null;       // stockage (Supabase ou démo)
const S = {
  vue: "calendrier",
  mois: premierDuMois(aujourdhui()),
  jour: aujourdhui(),
  filtre: "tous",            // filtre des compétences
  prenom: "",
  themes: [], activites: [], journal: [], competences: [], historique: [],
  creneaux: [], annules: [], idees: [], vocabulaire: [], sourates: [], duaa: [], audios: [],
  vocabThemes: [], mots: [],
  v2Manquante: false,        // la base n'a pas encore les tables de la version 2
  v3Manquante: false,        // … ni celles de la version 3 (vocabulaire en images)
  photos: {},                // chemin -> adresse affichable
  sons: {},                  // chemin -> adresse des enregistrements audio
  photosLues: 0,             // moment de la dernière lecture des adresses
  chargeLe: 0,
};

const TABLES = {
  themes: "themes",
  activites: "activites",
  journal: "journal",
  competences: "competences",
  historique: "competences_historique",
  // version 2
  creneaux: "creneaux",
  annules: "creneaux_annules",
  idees: "idees",
  vocabulaire: "vocabulaire",
  sourates: "sourates",
  duaa: "duaa",
  audios: "audios",
  // version 3
  vocabThemes: "vocab_themes",
  mots: "mots",
};
const TABLES_V2 = ["creneaux", "annules", "idees", "vocabulaire", "sourates", "duaa", "audios"];
const TABLES_V3 = ["vocabThemes", "mots"];

async function recharger(...noms) {
  const liste = noms.length ? noms : Object.keys(TABLES);
  let v2Absente = false, v3Absente = false;
  const res = await Promise.all(liste.map(async (n) => {
    try {
      return await db.lister(TABLES[n]);
    } catch (e) {
      // Tables de la version 2 pas encore créées dans Supabase : l'appli continue sans elles
      if (TABLES_V2.includes(n)) { v2Absente = true; return []; }
      if (TABLES_V3.includes(n)) { v3Absente = true; return []; }
      throw e;
    }
  }));
  liste.forEach((n, i) => { S[n] = res[i]; });
  if (liste.some((n) => TABLES_V2.includes(n))) S.v2Manquante = v2Absente;
  if (liste.some((n) => TABLES_V3.includes(n))) S.v3Manquante = v3Absente;
  S.chargeLe = Date.now();
  if (liste.some((n) => ["journal", "idees", "vocabulaire", "mots"].includes(n))) await chargerPhotos();
  if (liste.includes("audios")) await chargerSons();
}

async function chargerPhotos() {
  // Les adresses des photos privées sont valables 12 h : on les renouvelle après 6 h
  if (Date.now() - S.photosLues > 6 * 3600 * 1000) {
    S.photos = {};
    S.photosLues = Date.now();
  }
  const toutes = [...S.journal, ...S.idees, ...S.vocabulaire].flatMap((e) => e.photos || [])
    .concat(S.mots.map((m) => m.photo).filter(Boolean));
  const manquantes = [...new Set(toutes)].filter((c) => !S.photos[c]);
  if (!manquantes.length) return;
  try {
    Object.assign(S.photos, await db.adresses("photos", manquantes));
  } catch (e) {
    console.error(e);
  }
}

async function chargerSons() {
  const manquants = [...new Set(S.audios.map((a) => a.chemin).filter(Boolean))].filter((c) => !S.sons[c]);
  if (!manquants.length) return;
  try {
    Object.assign(S.sons, await db.adresses("audios", manquants));
  } catch (e) {
    console.error(e);
  }
}

// Petites recherches dans les données
function themeDuJour(cle) {
  return S.themes
    .filter((t) => t.date_debut <= cle && cle <= t.date_fin)
    .sort((a, b) => b.date_debut.localeCompare(a.date_debut))[0] || null;
}
function activitesDuJour(cle) {
  return S.activites
    .filter((a) => a.date === cle)
    .sort((a, b) => (a.heure || "99").localeCompare(b.heure || "99") || a.titre.localeCompare(b.titre));
}
function tousLesDomaines() {
  const set = new Set(DOMAINES);
  S.competences.forEach((c) => set.add(c.domaine));
  S.journal.forEach((e) => e.domaine && set.add(e.domaine));
  return [...set];
}
function listeDomaines() {
  return `<datalist id="liste-domaines">${tousLesDomaines().map((d) => `<option value="${esc(d)}">`).join("")}</datalist>`;
}

// ---------------------------------------------------------------------
//  AFFICHAGE GÉNÉRAL
// ---------------------------------------------------------------------
// Icônes de la barre du bas (dessins simples)
const svg = (contenu) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenu}</svg>`;
const ICONES = {
  calendrier: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  journal: svg('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>'),
  competences: svg('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'),
  vocab: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
  coran: svg('<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>'),
  plus: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
};

// Les vues : les 5 onglets du bas, et les parties rangées dans "Plus"
const TITRES = {
  calendrier: "Calendrier", journal: "Journal", competences: "Compétences",
  vocab: "Vocabulaire", coran: "Coran et duaa", plus: "Plus",
  emploi: "Emploi du temps", idees: "Boîte à idées", arabe: "Arabe", audio: "Audio",
  mots: () => ((S.vocabThemes.find((t) => t.id === S.themeVocab) || {}).nom || "Vocabulaire"),
};
const SOUS_VUES = ["emploi", "idees", "arabe", "audio", "mots", "coran"]; // avec un bouton retour
const PARENTS = { mots: "vocab" };                              // sinon on revient à "Plus"
const VUES = {};  // nom -> fonction qui renvoie le HTML (remplie plus bas et dans parties.js)

function afficherAppli() {
  $("#app").innerHTML = `
    <header class="entete">
      <button type="button" class="btn-icone retour" data-action="vue" data-vue="plus" aria-label="Retour" hidden>‹</button>
      <div class="entete-titres">
        <div class="marque">Mariam École</div>
        <h1 id="titre-vue"></h1>
      </div>
      <button type="button" class="btn-espace" data-action="espace-mariam">🧸 Mariam</button>
    </header>
    ${MODE_DEMO ? `<div class="bandeau-demo">Mode démo : les données restent sur cet appareil.</div>` : ""}
    <div id="bandeau-v2"></div>
    <main id="contenu"></main>
    <div id="lecteur" hidden></div>
    <nav class="onglets">
      <button type="button" class="onglet" data-action="vue" data-vue="calendrier">${ICONES.calendrier}Calendrier</button>
      <button type="button" class="onglet" data-action="vue" data-vue="journal">${ICONES.journal}Journal</button>
      <button type="button" class="onglet" data-action="vue" data-vue="competences">${ICONES.competences}Compétences</button>
      <button type="button" class="onglet" data-action="vue" data-vue="vocab">${ICONES.vocab}Vocabulaire</button>
      <button type="button" class="onglet" data-action="vue" data-vue="plus">${ICONES.plus}Plus</button>
    </nav>`;
  afficher();
}

function afficher() {
  const contenu = $("#contenu");
  if (!contenu) return;
  const sousVue = SOUS_VUES.includes(S.vue);
  const titre = TITRES[S.vue];
  $("#titre-vue").textContent = typeof titre === "function" ? titre() : titre;
  $(".entete .retour").hidden = !sousVue;
  $(".entete .retour").dataset.vue = PARENTS[S.vue] || "plus";
  const ongletActif = sousVue ? (PARENTS[S.vue] || "plus") : S.vue;
  $$(".onglet").forEach((b) => b.classList.toggle("actif", b.dataset.vue === ongletActif));
  // Rappel tant que la base n'a pas été mise à jour pour la version 2
  $("#bandeau-v2").innerHTML = S.v2Manquante && !MODE_DEMO
    ? `<div class="bandeau-demo">⚠️ Base de données à mettre à jour (fichier supabase/v2.sql) : emploi du temps, idées, arabe, Coran et audio ne peuvent pas encore enregistrer.</div>`
    : S.v3Manquante && !MODE_DEMO
    ? `<div class="bandeau-demo">⚠️ Base de données à mettre à jour (fichier supabase/v3.sql) pour le vocabulaire en images.</div>`
    : "";
  contenu.innerHTML = VUES[S.vue]();
  if (typeof majLecteur === "function") majLecteur();
}

// ---------------------------------------------------------------------
//  VUE CALENDRIER
// ---------------------------------------------------------------------
function vueCalendrier() {
  const auj = aujourdhui();
  const theme = themeDuJour(S.jour) || themeDuJour(auj);
  const prochain = S.themes.filter((t) => t.date_debut > auj).sort((a, b) => a.date_debut.localeCompare(b.date_debut))[0];

  let bandeau;
  if (theme) {
    bandeau = `<button type="button" class="theme-actuel" style="--couleur:${esc(theme.couleur)}" data-action="themes">
      <div><div class="etiquette">Thème</div><div class="nom">${esc(theme.titre)}</div>
      <div class="dates">${periode(theme.date_debut, theme.date_fin)}</div></div><span class="fleche">›</span></button>`;
  } else if (prochain) {
    bandeau = `<button type="button" class="theme-actuel" style="--couleur:${esc(prochain.couleur)}" data-action="themes">
      <div><div class="etiquette">Prochain thème</div><div class="nom">${esc(prochain.titre)}</div>
      <div class="dates">${periode(prochain.date_debut, prochain.date_fin)}</div></div><span class="fleche">›</span></button>`;
  } else {
    bandeau = `<button type="button" class="theme-actuel" data-action="themes">
      <div><div class="etiquette">Thème</div><div class="nom">Choisir un thème 🎨</div>
      <div class="dates">Un fil conducteur pour les 2 prochaines semaines</div></div><span class="fleche">›</span></button>`;
  }

  // Grille du mois (semaine du lundi au dimanche)
  const premier = versDate(S.mois);
  const decalage = (premier.getDay() + 6) % 7;
  const nbJours = new Date(premier.getFullYear(), premier.getMonth() + 1, 0).getDate();
  let cases = ["L", "M", "M", "J", "V", "S", "D"].map((j) => `<div class="jsem">${j}</div>`).join("");
  cases += "<div></div>".repeat(decalage);
  for (let n = 1; n <= nbJours; n++) {
    const cle = S.mois.slice(0, 8) + String(n).padStart(2, "0");
    const t = themeDuJour(cle);
    const points = [
      ...seancesDuJour(cle).filter((x) => !x.annulee).map((x) => `<i class="pt ${x.creneau.type}"></i>`),
      ...activitesDuJour(cle).map((a) => `<i class="pt ${a.type === "atelier" ? "atelier" : ""} ${a.fait ? "fait" : ""}"></i>`),
    ].slice(0, 4).join("");
    const classes = ["case", cle === auj && "aujourdhui", cle === S.jour && "choisi", cle < auj && "passe"].filter(Boolean).join(" ");
    cases += `<button type="button" class="${classes}" data-action="jour" data-jour="${cle}"
      ${t ? `style="--fond-theme:${esc(t.couleur)}30"` : ""} aria-label="${dateLongue(cle)}">
      <span class="num">${n}</span><span class="points">${points}</span></button>`;
  }
  const nomMois = premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  // Liste du jour choisi : séances de l'emploi du temps + activités, par heure
  const elements = [
    ...seancesDuJour(S.jour).map((x) => ({ heure: x.creneau.heure_debut, html: htmlSeance(x) })),
    ...activitesDuJour(S.jour).map((a) => ({ heure: a.heure, html: htmlActivite(a) })),
  ].sort((a, b) => (a.heure || "99").localeCompare(b.heure || "99"));
  const liste = elements.length
    ? elements.map((x) => x.html).join("")
    : `<div class="vide" style="padding:14px">Rien de prévu ce jour-là.</div>`;

  return `
    ${bandeau}
    <section class="carte">
      <div class="mois-tete">
        <button type="button" class="btn-icone" data-action="mois" data-sens="-1" aria-label="Mois précédent">‹</button>
        <h2>${nomMois}</h2>
        <button type="button" class="btn-icone" data-action="mois" data-sens="1" aria-label="Mois suivant">›</button>
      </div>
      <div class="grille">${cases}</div>
      <div class="legende">
        <span><i style="background:var(--principal)"></i>Activité</span>
        <span><i style="background:var(--atelier)"></i>Atelier</span>
        <span><i style="background:var(--loisir)"></i>Loisir</span>
        ${S.mois !== premierDuMois(auj) || S.jour !== auj ? `<button type="button" class="aujourdhui-btn" data-action="aujourdhui" style="margin-left:auto;color:var(--principal);font-weight:600">Aujourd'hui</button>` : ""}
      </div>
    </section>
    <div class="jour-titre">${dateLongue(S.jour)}</div>
    ${liste}
    <button type="button" class="btn-principal" data-action="nouvelle-activite">＋ Ajouter une activité</button>`;
}

function htmlActivite(a) {
  const theme = S.themes.find((t) => t.id === a.theme_id);
  const meta = [
    a.heure ? `🕐 ${esc(a.heure)}` : "",
    a.type === "atelier" ? `<span class="chip atelier">Atelier Montessori</span>` : "",
    theme ? `<span>🎨 ${esc(theme.titre)}</span>` : "",
  ].filter(Boolean).join("");
  return `<div class="item ${a.type === "atelier" ? "atelier" : ""} ${a.fait ? "fait" : ""}">
    <button type="button" class="coche" data-action="fait" data-id="${a.id}" aria-label="${a.fait ? "Marquer comme non fait" : "Marquer comme fait"}">✓</button>
    <div class="item-corps" data-action="modifier-activite" data-id="${a.id}">
      <div class="item-titre">${esc(a.titre)}</div>
      ${meta ? `<div class="item-meta">${meta}</div>` : ""}
      ${a.description ? `<div class="item-desc">${esc(a.description)}</div>` : ""}
    </div>
  </div>`;
}

VUES.calendrier = () => vueCalendrier();

// ---------------------------------------------------------------------
//  VUE JOURNAL
// ---------------------------------------------------------------------
// Thème d'une entrée du journal (pour regrouper les photos)
function themeEntree(e) { return (e.theme || "").trim(); }
function cleTheme(t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); }
// Le thème du calendrier qui couvre une date (pour pré-remplir)
function themeCalendrierDuJour(date) {
  const t = S.themes.find((x) => x.date_debut <= date && date <= x.date_fin);
  return t ? t.titre : "";
}
function suggestionsThemes() {
  const set = new Map();
  const ajouter = (t) => { t = (t || "").trim(); if (t && !set.has(cleTheme(t))) set.set(cleTheme(t), t); };
  S.journal.forEach((e) => ajouter(themeEntree(e)));
  S.themes.slice().sort((a, b) => b.date_debut.localeCompare(a.date_debut)).forEach((t) => ajouter(t.titre));
  (S.vocabThemes || []).forEach((t) => ajouter(t.nom));
  return [...set.values()];
}
// Regroupe les entrées par thème (même nom, sans tenir compte des accents/majuscules)
function groupesThemesJournal() {
  const groupes = new Map();
  S.journal.forEach((e) => {
    const t = themeEntree(e);
    const k = t ? cleTheme(t) : "";
    if (!groupes.has(k)) groupes.set(k, { cle: k, nom: t || "Sans thème", entrees: [] });
    groupes.get(k).entrees.push(e);
  });
  const liste = [...groupes.values()];
  liste.forEach((g) => g.entrees.sort((a, b) => a.date.localeCompare(b.date) || String(a.created_at || "").localeCompare(String(b.created_at || ""))));
  const derniere = (g) => g.entrees[g.entrees.length - 1].date;
  return liste.sort((a, b) => (a.cle === "") - (b.cle === "") || derniere(b).localeCompare(derniere(a)));
}

function htmlPhotosEntree(e, liste) {
  return (e.photos || []).map((c) =>
    `<button type="button" class="ph" data-action="voir-photo" data-chemin="${esc(c)}" ${liste ? `data-liste="${esc(liste)}"` : ""}>${S.photos[c] ? `<img src="${esc(S.photos[c])}" alt="" loading="lazy">` : ""}</button>`).join("");
}

function vueJournal() {
  const mode = S.modeJournal || "date";
  const bascule = `<div class="segments onglets-internes">
    <label><input type="radio" name="mode-journal" value="date" data-action="mode-journal" ${mode === "date" ? "checked" : ""}><span>📅 Par date</span></label>
    <label><input type="radio" name="mode-journal" value="theme" data-action="mode-journal" ${mode === "theme" ? "checked" : ""}><span>🗂️ Par thème</span></label>
  </div>`;
  let html = `<button type="button" class="btn-principal" data-action="nouvelle-entree">＋ Nouvelle entrée</button>`;
  if (!S.journal.length) {
    return html + `<div class="vide"><div class="grand">📓</div>Le journal est vide.<br>Notez ici ce que Mariam a fait, avec des photos.</div>`;
  }
  if (mode === "theme") return bascule + (S.themeJournal != null ? vueAlbumTheme(S.themeJournal) : vueThemesJournal());

  const entrees = S.journal.slice().sort((a, b) =>
    b.date.localeCompare(a.date) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
  html = bascule + html;
  let dateCourante = "";
  entrees.forEach((e) => {
    if (e.date !== dateCourante) {
      dateCourante = e.date;
      html += `<div class="date-groupe">${dateLongue(e.date)}</div>`;
    }
    const photos = htmlPhotosEntree(e, "entree:" + e.id);
    const t = themeEntree(e);
    html += `<article class="carte entree">
      <div class="entree-tete">
        ${t ? `<button type="button" class="chip chip-theme" data-action="ouvrir-theme-journal" data-cle="${esc(cleTheme(t))}">🗂️ ${esc(t)}</button>` : ""}
        ${e.domaine ? `<span class="chip">${esc(e.domaine)}</span>` : ""}
        <button type="button" class="btn-icone" data-action="modifier-entree" data-id="${e.id}" aria-label="Modifier">✏️</button>
      </div>
      ${e.titre ? `<h3>${esc(e.titre)}</h3>` : ""}
      ${e.texte ? `<p>${esc(e.texte)}</p>` : ""}
      ${photos ? `<div class="photos">${photos}</div>` : ""}
      ${e.auteur ? `<div class="auteur">Noté par ${esc(e.auteur)}</div>` : ""}
    </article>`;
  });
  return html;
}

// Liste des thèmes, avec un aperçu des photos
function vueThemesJournal() {
  const groupes = groupesThemesJournal();
  const sansTheme = groupes.length === 1 && groupes[0].cle === "";
  return `<button type="button" class="btn-principal" data-action="nouvelle-entree">＋ Nouvelle entrée</button>
    ${sansTheme ? `<div class="carte aide">Aucune entrée n'a encore de thème. Ouvrez une entrée (✏️) et remplissez « Thème » : par exemple « Le cycle de la plante ». Toutes les entrées du même thème seront réunies ici, dans l'ordre, comme un album.</div>` : ""}
    <div class="themes-journal">${groupes.map((g) => {
      const photos = g.entrees.flatMap((e) => e.photos || []);
      const apercu = photos.slice(-4).map((c) => S.photos[c] ? `<img src="${esc(S.photos[c])}" alt="" loading="lazy">` : "<i></i>").join("");
      const d1 = g.entrees[0].date, d2 = g.entrees[g.entrees.length - 1].date;
      return `<button type="button" class="carte theme-journal ${g.cle ? "" : "sans"}" data-action="ouvrir-theme-journal" data-cle="${esc(g.cle)}">
        ${apercu ? `<div class="apercu n${Math.min(photos.length, 4)}">${apercu}</div>` : `<div class="apercu vide-ap">🗂️</div>`}
        <div class="tj-nom">${esc(g.nom)}</div>
        <div class="tj-meta">${g.entrees.length} étape${g.entrees.length > 1 ? "s" : ""} · ${photos.length} photo${photos.length > 1 ? "s" : ""}<br>${d1 === d2 ? dateCourte(d1) : dateCourte(d1) + " → " + dateCourte(d2)}</div>
      </button>`;
    }).join("")}</div>`;
}

// Un thème : toutes ses entrées, de la plus ancienne à la plus récente
function vueAlbumTheme(cle) {
  const g = groupesThemesJournal().find((x) => x.cle === cle);
  if (!g) { S.themeJournal = null; return vueThemesJournal(); }
  const debut = new Date(g.entrees[0].date + "T12:00");
  const nbPhotos = g.entrees.reduce((n, e) => n + (e.photos || []).length, 0);
  const etapes = g.entrees.map((e, i) => {
    const jours = Math.round((new Date(e.date + "T12:00") - debut) / 86400000);
    return `<article class="etape">
      <div class="etape-pastille">${i + 1}</div>
      <div class="carte etape-corps">
        <div class="entree-tete">
          <span class="etape-date">${dateLongue(e.date)}${i ? ` · <b>J+${jours}</b>` : ""}</span>
          <button type="button" class="btn-icone" data-action="modifier-entree" data-id="${e.id}" aria-label="Modifier">✏️</button>
        </div>
        ${e.titre && cleTheme(e.titre) !== g.cle ? `<h3>${esc(e.titre)}</h3>` : ""}
        ${e.texte ? `<p>${esc(e.texte)}</p>` : ""}
        ${(e.photos || []).length ? `<div class="photos grandes">${htmlPhotosEntree(e, "theme:" + g.cle)}</div>` : ""}
      </div>
    </article>`;
  }).join("");
  return `<button type="button" class="lien-retour" data-action="ouvrir-theme-journal" data-cle="__liste">‹ Tous les thèmes</button>
    <h2 class="album-titre">${esc(g.nom)}</h2>
    <div class="deux-boutons" style="margin-bottom:14px">
      ${nbPhotos ? `<button type="button" class="btn-principal" data-action="diaporama-theme" data-cle="${esc(g.cle)}">▶ Voir l'enchaînement</button>` : ""}
      <button type="button" class="btn-secondaire" data-action="nouvelle-etape" data-theme="${esc(g.cle ? g.nom : "")}">＋ Une étape</button>
    </div>
    <div class="frise">${etapes}</div>`;
}

// Toutes les photos d'une liste ("entree:<id>" ou "theme:<clé>"), avec leur date
function photosDeListe(liste) {
  if (!liste) return [];
  const [type, id] = [liste.slice(0, liste.indexOf(":")), liste.slice(liste.indexOf(":") + 1)];
  let entrees = [];
  if (type === "entree") entrees = S.journal.filter((e) => e.id === id);
  if (type === "theme") { const g = groupesThemesJournal().find((x) => x.cle === id); entrees = g ? g.entrees : []; }
  return entrees.flatMap((e) => (e.photos || []).map((c) => ({ chemin: c, legende: dateLongue(e.date) + (e.titre ? " · " + e.titre : "") })));
}

VUES.journal = () => vueJournal();

// ---------------------------------------------------------------------
//  VUE COMPÉTENCES
// ---------------------------------------------------------------------
function vueCompetences() {
  const langue = S.langueComp || "fr";
  const dansOnglet = S.competences.filter((c) => (langue === "ar") === competenceArabe(c));
  const compte = { a_evaluer: 0, en_cours: 0, a_confirmer: 0, acquis: 0 };
  dansOnglet.forEach((c) => { compte[c.niveau || "a_evaluer"]++; });
  const blocs = ORDRE_NIVEAUX.map((n) => [n, NIVEAUX[n].label, NIVEAUX[n].couleur]);
  if (compte.a_evaluer) blocs.unshift(["a_evaluer", "À évaluer", "var(--pale)"]);

  const resume = `<div class="resume">${blocs.map(([n, label, couleur]) => `
    <button type="button" class="bloc ${S.filtre === n ? "actif" : ""}" style="--c:${couleur}" data-action="filtre" data-niveau="${n}">
      <div class="nb">${compte[n]}</div><div class="lib">${label}</div>
    </button>`).join("")}</div>`;

  // Derniers progrès
  const derniers = S.historique
    .filter((h) => h.note !== "Bilan de départ")
    .filter((h) => dansOnglet.some((c) => c.id === h.competence_id))
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.created_at || "").localeCompare(String(a.created_at || "")))
    .slice(0, 3)
    .map((h) => {
      const c = S.competences.find((x) => x.id === h.competence_id);
      return c ? `<div class="progres"><span class="lib">${esc(c.intitule)}<div class="quand">${dateCourte(h.date)}${h.auteur ? " · " + esc(h.auteur) : ""}</div></span>${pastilleNiveau(h.niveau)}</div>` : "";
    }).join("");

  // Compétences regroupées par domaine
  const visibles = dansOnglet.filter((c) => S.filtre === "tous" || (c.niveau || "a_evaluer") === S.filtre);
  const ordreDomaines = tousLesDomaines();
  const domaines = [...new Set(visibles.map((c) => c.domaine))]
    .sort((a, b) => ordreDomaines.indexOf(a) - ordreDomaines.indexOf(b));
  const groupes = domaines.map((d) => {
    const lignes = visibles
      .filter((c) => c.domaine === d)
      .sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")) || a.intitule.localeCompare(b.intitule))
      .map((c) => `<button type="button" class="comp" data-action="competence" data-id="${c.id}">
        <span class="lib">${esc(c.intitule)}</span>${pastilleNiveau(c.niveau)}</button>`)
      .join("");
    return `<section class="carte domaine" style="padding:0"><h3>${esc(d)}</h3>${lignes}</section>`;
  }).join("");

  const onglets = `<div class="segments onglets-internes">
    <label><input type="radio" name="langue-comp" value="fr" data-action="langue-comp" ${langue === "fr" ? "checked" : ""}><span>🇫🇷 Français</span></label>
    <label><input type="radio" name="langue-comp" value="ar" data-action="langue-comp" ${langue === "ar" ? "checked" : ""}><span>🇲🇦 Arabe</span></label>
  </div>`;

  return `
    ${onglets}
    ${resume}
    ${S.filtre !== "tous" ? `<button type="button" class="btn-secondaire" data-action="filtre" data-niveau="tous" style="margin-bottom:14px">Afficher toutes les compétences</button>` : ""}
    ${derniers && S.filtre === "tous" ? `<div class="titre-section" style="margin-top:4px">Derniers progrès</div><section class="carte">${derniers}</section>` : ""}
    ${groupes || `<div class="vide"><div class="grand">✅</div>Aucune compétence ${S.filtre === "tous" ? "pour l'instant" : "à ce niveau"}.</div>`}
    <button type="button" class="btn-principal" data-action="nouvelle-competence">＋ Ajouter une compétence</button>`;
}

VUES.competences = () => vueCompetences();

// ---------------------------------------------------------------------
//  FEUILLES (fenêtres qui montent du bas de l'écran)
// ---------------------------------------------------------------------
function ouvrirFeuille(titre, html, auMontage) {
  fermerFeuille();
  const fond = document.createElement("div");
  fond.className = "fond-feuille";
  fond.dataset.action = "fermer";
  const f = document.createElement("div");
  f.className = "feuille";
  f.setAttribute("role", "dialog");
  f.setAttribute("aria-modal", "true");
  f.innerHTML = `<div class="feuille-tete"><h2>${esc(titre)}</h2>
    <button type="button" class="btn-icone" data-action="fermer" aria-label="Fermer">✕</button></div>
    <div class="feuille-corps">${html}</div>`;
  document.body.append(fond, f);
  document.body.classList.add("bloque");
  if (auMontage) auMontage(f);
  return f;
}
function fermerFeuille() {
  $$(".fond-feuille, .feuille").forEach((el) => el.remove());
  document.body.classList.remove("bloque");
}

let minuteurToast;
function toast(message, action) {
  $$(".toast").forEach((t) => t.remove());
  clearTimeout(minuteurToast);
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<span>${esc(message)}</span>`;
  if (action) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = action.label;
    b.onclick = () => { t.remove(); action.faire(); };
    t.append(b);
  }
  document.body.append(t);
  minuteurToast = setTimeout(() => t.remove(), action ? 6000 : 2800);
}

function erreur(err) {
  console.error(err);
  toast("Oups : " + messageErreur(err));
}

// Bouton "Enregistrer" : bloque pendant l'envoi pour éviter les doubles clics
async function pendant(bouton, texte, travail) {
  const avant = bouton.textContent;
  bouton.disabled = true;
  bouton.textContent = texte;
  try { await travail(); }
  catch (e) { erreur(e); }
  finally { bouton.disabled = false; bouton.textContent = avant; }
}

// ---------------------------------------------------------------------
//  FORMULAIRE : ACTIVITÉ
// ---------------------------------------------------------------------
function optionsThemes(choisi) {
  const tries = S.themes.slice().sort((a, b) => b.date_debut.localeCompare(a.date_debut));
  return `<option value="">Aucun thème</option>` + tries.map((t) =>
    `<option value="${t.id}" ${t.id === choisi ? "selected" : ""}>${esc(t.titre)} (${dateCourte(t.date_debut)})</option>`).join("");
}

function formActivite(a, pre = {}) {
  const neuve = !a;
  const date = a ? a.date : (pre.date || S.jour);
  const themeChoisi = a ? a.theme_id : (pre.theme_id || (themeDuJour(date) || {}).id);
  const html = `<form>
    <div class="champ"><div class="segments">
      <label><input type="radio" name="type" value="activite" ${!a || a.type === "activite" ? "checked" : ""}><span>Activité</span></label>
      <label><input type="radio" name="type" value="atelier" ${a && a.type === "atelier" ? "checked" : ""}><span>Atelier Montessori</span></label>
    </div></div>
    <label class="champ"><span>Titre</span>
      <input name="titre" required value="${esc(a ? a.titre : pre.titre || "")}" placeholder="Ex. : Compter avec des pâtes"></label>
    <div class="champ-ligne">
      <label class="champ"><span>Date</span><input type="date" name="date" required value="${date}"></label>
      <label class="champ"><span>Heure (facultatif)</span><input type="time" name="heure" value="${esc(a ? a.heure : "")}"></label>
    </div>
    <label class="champ"><span>Thème</span><select name="theme_id">${optionsThemes(themeChoisi)}</select></label>
    <label class="champ"><span>Description (facultatif)</span>
      <textarea name="description" placeholder="Matériel, déroulé, idées…">${esc(a ? a.description : pre.description || "")}</textarea></label>
    ${neuve ? `<label class="champ"><span>Répéter chaque semaine</span><select name="repeter">
      <option value="1">Non</option><option value="4">Pendant 4 semaines</option>
      <option value="8">Pendant 8 semaines</option><option value="12">Pendant 12 semaines</option></select></label>` : ""}
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuve ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer</button>`}
  </form>`;

  ouvrirFeuille(neuve ? "Nouvelle activité" : "Modifier l'activité", html, (f) => {
    const form = $("form", f);
    let themeTouche = !neuve || !!pre.theme_id;
    form.theme_id.addEventListener("change", () => { themeTouche = true; });
    form.date.addEventListener("change", () => {
      if (!themeTouche && form.date.value) form.theme_id.value = (themeDuJour(form.date.value) || {}).id || "";
    });
    // Un atelier se répète souvent : on propose directement la répétition
    $$('input[name="type"]', form).forEach((r) => r.addEventListener("change", () => {
      if (neuve && r.checked && r.value === "atelier" && form.repeter.value === "1") form.repeter.value = "12";
      if (neuve && r.checked && r.value === "atelier" && !form.titre.value) form.titre.value = "Atelier Montessori";
    }));

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const bouton = $('button[type="submit"]', form);
      pendant(bouton, "Enregistrement…", async () => {
        const valeurs = {
          titre: form.titre.value.trim(),
          date: form.date.value,
          heure: form.heure.value || "",
          type: form.type.value,
          theme_id: form.theme_id.value || null,
          description: form.description.value.trim(),
        };
        if (neuve) {
          const fois = Number(form.repeter.value);
          const lignes = [];
          for (let i = 0; i < fois; i++) {
            lignes.push({ ...valeurs, id: nouvelId(), date: plusJours(valeurs.date, 7 * i), fait: false });
          }
          await db.ajouter("activites", lignes);
        } else {
          await db.modifier("activites", a.id, valeurs);
        }
        await recharger("activites");
        S.jour = valeurs.date;
        S.mois = premierDuMois(valeurs.date);
        S.vue = "calendrier";
        fermerFeuille();
        afficher();
        toast(neuve && Number(form.repeter.value) > 1 ? `${form.repeter.value} activités ajoutées` : "Enregistré ✓");
      });
    });

    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      if (!confirm("Supprimer cette activité ?")) return;
      pendant(suppr, "Suppression…", async () => {
        await db.supprimer("activites", a.id);
        await recharger("activites", "journal");
        fermerFeuille();
        afficher();
        toast("Activité supprimée");
      });
    });
  });
}

// ---------------------------------------------------------------------
//  FORMULAIRE : THÈMES
// ---------------------------------------------------------------------
function listeThemes() {
  const auj = aujourdhui();
  const tries = S.themes.slice().sort((a, b) => b.date_debut.localeCompare(a.date_debut));
  const lignes = tries.map((t) => {
    const etat = t.date_debut <= auj && auj <= t.date_fin ? `<span class="chip">En cours</span>`
      : t.date_debut > auj ? `<span class="chip" style="background:#fff4dc;color:#8a6116">À venir</span>` : "";
    return `<button type="button" class="theme-ligne" data-action="modifier-theme" data-id="${t.id}">
      <span class="pastille" style="background:${esc(t.couleur)}"></span>
      <span><div class="nom">${esc(t.titre)}</div><div class="dates">${periode(t.date_debut, t.date_fin)}</div></span>${etat}</button>`;
  }).join("");
  ouvrirFeuille("Thèmes", `
    <p style="color:var(--doux);margin-bottom:14px;font-size:0.92rem">Un thème toutes les 2 semaines environ, comme fil conducteur des activités.</p>
    <div class="liste-themes">${lignes || `<div class="vide">Aucun thème pour l'instant.</div>`}</div>
    <button type="button" class="btn-principal" data-action="nouveau-theme">＋ Nouveau thème</button>`);
}

function formTheme(t) {
  const neuf = !t;
  let debut = aujourdhui();
  if (neuf) {
    // Par défaut : le lendemain de la fin du dernier thème (s'il n'est pas déjà fini)
    const dernier = S.themes.slice().sort((a, b) => b.date_fin.localeCompare(a.date_fin))[0];
    if (dernier && dernier.date_fin >= debut) debut = plusJours(dernier.date_fin, 1);
  }
  const couleurDefaut = COULEURS_THEME[S.themes.length % COULEURS_THEME.length];
  const html = `<form>
    <label class="champ"><span>Nom du thème</span>
      <input name="titre" required value="${esc(t ? t.titre : "")}" placeholder="Ex. : Les animaux"></label>
    <div class="champ-ligne">
      <label class="champ"><span>Début</span><input type="date" name="date_debut" required value="${t ? t.date_debut : debut}"></label>
      <label class="champ"><span>Fin</span><input type="date" name="date_fin" required value="${t ? t.date_fin : plusJours(debut, 13)}"></label>
    </div>
    <div class="champ"><span>Couleur</span><div class="couleurs">
      ${COULEURS_THEME.map((c) => `<label><input type="radio" name="couleur" value="${c}" ${(t ? t.couleur : couleurDefaut) === c ? "checked" : ""}><span style="background:${c}"></span></label>`).join("")}
    </div></div>
    <label class="champ"><span>Idées et notes (facultatif)</span>
      <textarea name="notes" placeholder="Vocabulaire, livres, sorties, activités à faire…">${esc(t ? t.notes : "")}</textarea></label>
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuf ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer le thème</button>`}
  </form>`;

  ouvrirFeuille(neuf ? "Nouveau thème" : "Modifier le thème", html, (f) => {
    const form = $("form", f);
    let finTouchee = !neuf;
    form.date_fin.addEventListener("change", () => { finTouchee = true; });
    form.date_debut.addEventListener("change", () => {
      if (!finTouchee && form.date_debut.value) form.date_fin.value = plusJours(form.date_debut.value, 13);
    });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (form.date_fin.value < form.date_debut.value) { toast("La fin doit être après le début."); return; }
      pendant($('button[type="submit"]', form), "Enregistrement…", async () => {
        const valeurs = {
          titre: form.titre.value.trim(),
          date_debut: form.date_debut.value,
          date_fin: form.date_fin.value,
          couleur: form.couleur.value,
          notes: form.notes.value.trim(),
        };
        if (neuf) await db.ajouter("themes", [{ id: nouvelId(), ...valeurs }]);
        else await db.modifier("themes", t.id, valeurs);
        await recharger("themes");
        afficher();
        listeThemes();
        toast("Thème enregistré ✓");
      });
    });
    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      if (!confirm("Supprimer ce thème ? Les activités sont conservées.")) return;
      pendant(suppr, "Suppression…", async () => {
        await db.supprimer("themes", t.id);
        await recharger("themes", "activites");
        afficher();
        listeThemes();
      });
    });
  });
}

// ---------------------------------------------------------------------
//  FORMULAIRE : JOURNAL (avec photos)
// ---------------------------------------------------------------------

// Réduit la taille d'une photo avant l'envoi (plus rapide, prend moins de place).
// Plusieurs essais : les très grandes photos (50 à 200 mégapixels) ou certains
// formats font échouer le décodage sur certains téléphones.
async function reduirePhoto(fichier, tailleMax) {
  const mo = (fichier.size / 1048576).toFixed(1);
  const type = (fichier.type || "").toLowerCase();
  const nom = (fichier.name || "").toLowerCase();
  if (!fichier.size) throw new Error("Cette photo est vide : elle n'est peut-être pas encore téléchargée sur le téléphone (Google Photos). Ouvre-la d'abord dans la galerie, puis réessaie.");

  // Photos d'iPhone (HEIC) : Android ne sait pas les ouvrir, on les convertit en JPEG
  const estHeic = /heic|heif/.test(type) || /\.(heic|heif)$/.test(nom);
  if (estHeic && !fichier._converti) {
    try {
      toast("Conversion de la photo d'iPhone…");
      const jpeg = await convertirHeic(fichier);
      jpeg._converti = true;
      return await reduirePhoto(jpeg, tailleMax);
    } catch (e) { console.error(e); /* on tente quand même la suite */ }
  }

  const essais = [
    () => createImageBitmap(fichier, { imageOrientation: "from-image", resizeWidth: tailleMax, resizeQuality: "high" }),
    () => createImageBitmap(fichier, { imageOrientation: "from-image" }),
    () => createImageBitmap(fichier),
    () => new Promise((ok, ko) => {
      const img = new Image();
      const url = URL.createObjectURL(fichier);
      img.onload = () => ok(img);
      img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("illisible")); };
      img.src = url;
    }),
  ];
  let image = null;
  for (const essai of essais) {
    try {
      if (typeof createImageBitmap !== "function" && essai !== essais[3]) continue;
      image = await essai();
      if (image && image.width && image.height) break;
      image = null;
    } catch (e) { image = null; }
  }

  if (image) {
    try {
      const l = image.width, h = image.height;
      const r = Math.min(1, tailleMax / Math.max(l, h));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(l * r));
      canvas.height = Math.max(1, Math.round(h * r));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      if (image.close) image.close();
      const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.82));
      if (blob && blob.size) return blob;
    } catch (e) { /* on passe au plan B */ }
  }

  // Plan B : on garde la photo telle quelle si elle est dans un format courant et pas trop lourde
  const formatCourant = /^image\/(jpe?g|png|webp|gif)$/.test(type) || /\.(jpe?g|png|webp|gif)$/.test(nom);
  if (formatCourant && fichier.size < 15 * 1048576) return fichier;

  if (estHeic) {
    throw new Error("Cette photo d'iPhone (HEIC) n'a pas pu être convertie (connexion ?). Réessaie, ou fais une capture d'écran de la photo.");
  }
  throw new Error(`Cette image ne peut pas être lue (${type || "format inconnu"}, ${mo} Mo). Essaie une autre photo, ou une capture d'écran de celle-ci.`);
}

// Charge le convertisseur HEIC (1,3 Mo) seulement quand on en a besoin
let HEIC_CHARGE = null;
function convertirHeic(fichier) {
  if (!HEIC_CHARGE) HEIC_CHARGE = new Promise((ok, ko) => {
    if (window.heic2any) return ok();
    const sc = document.createElement("script");
    sc.src = "vendor/heic2any.min.js";
    sc.onload = () => ok();
    sc.onerror = () => { HEIC_CHARGE = null; ko(new Error("convertisseur introuvable")); };
    document.head.appendChild(sc);
  });
  return HEIC_CHARGE.then(async () => {
    let res = await window.heic2any({ blob: fichier, toType: "image/jpeg", quality: 0.85 });
    if (Array.isArray(res)) res = res[0];
    return new File([res], "photo.jpg", { type: "image/jpeg" });
  });
}

// Zone "Photos" réutilisable dans les formulaires (journal, idées, vocabulaire)
function selecteurPhotos(zone, cheminsDeDepart) {
  // déjà en ligne { chemin } ou nouvelles { blob, url }
  const photos = (cheminsDeDepart || []).map((chemin) => ({ chemin }));

  function dessiner() {
    zone.innerHTML = photos.map((p, i) => {
      const src = p.url || S.photos[p.chemin] || "";
      return `<div class="ph">${src ? `<img src="${esc(src)}" alt="">` : ""}
        <button type="button" class="retirer" data-role="retirer" data-i="${i}" aria-label="Retirer la photo">✕</button></div>`;
    }).join("") + `<label class="ajout-photo"><span class="ico">📷</span>Ajouter
      <input type="file" accept="image/*" multiple data-role="fichiers"></label>`;
  }
  dessiner();

  zone.addEventListener("click", (ev) => {
    const b = ev.target.closest('[data-role="retirer"]');
    if (!b) return;
    photos.splice(Number(b.dataset.i), 1);
    dessiner();
  });
  zone.addEventListener("change", async (ev) => {
    if (ev.target.dataset.role !== "fichiers") return;
    for (const fichier of [...ev.target.files]) {
      try {
        const blob = await reduirePhoto(fichier, MODE_DEMO ? 900 : 1600);
        photos.push({ blob, url: URL.createObjectURL(blob) });
      } catch (err) { erreur(err); }
    }
    dessiner();
  });

  return {
    nombre: () => photos.length,
    // Envoie les nouvelles photos et renvoie la liste complète des chemins
    async envoyer(bouton) {
      const chemins = [];
      const aEnvoyer = photos.filter((p) => !p.chemin).length;
      let n = 0;
      for (const p of photos) {
        if (!p.chemin) {
          n++;
          if (bouton) bouton.textContent = `Envoi des photos (${n}/${aEnvoyer})…`;
          p.chemin = await db.envoyerFichier("photos", p.blob, "jpg", "image/jpeg");
          S.photos[p.chemin] = p.url;
        }
        chemins.push(p.chemin);
      }
      return chemins;
    },
  };
}

// Supprime du stockage les photos qui ne sont plus utilisées
function supprimerPhotosRetirees(avant, apres) {
  const retirees = (avant || []).filter((c) => !(apres || []).includes(c));
  if (retirees.length) db.supprimerFichiers("photos", retirees).catch(console.error);
}

function formEntree(e, preRempli = {}) {
  const neuve = !e;
  const v = e || { date: S.jour, titre: "", texte: "", domaine: "", theme: "", photos: [], activite_id: null, ...preRempli };
  if (neuve && !v.theme) v.theme = themeCalendrierDuJour(v.date);

  const html = `<form>
    <label class="champ"><span>Date</span><input type="date" name="date" required value="${v.date}"></label>
    <label class="champ"><span>Titre</span>
      <input name="titre" value="${esc(v.titre)}" placeholder="Ex. : Atelier : les couleurs en arabe"></label>
    <label class="champ"><span>Thème (pour réunir les photos)</span>
      <input name="theme" list="liste-themes-journal" value="${esc(v.theme || "")}" placeholder="Ex. : Le cycle de la plante">
      <datalist id="liste-themes-journal">${suggestionsThemes().map((t) => `<option value="${esc(t)}">`).join("")}</datalist></label>
    <label class="champ"><span>Domaine (facultatif)</span>
      <input name="domaine" list="liste-domaines" value="${esc(v.domaine)}" placeholder="Ex. : Nombres">${listeDomaines()}</label>
    <label class="champ"><span>Ce qu'elle a fait, ce qu'on a remarqué</span>
      <textarea name="texte" placeholder="Ses réussites, ses difficultés, ce qui lui a plu…">${esc(v.texte)}</textarea></label>
    <div class="champ"><span>Photos</span><div class="photos" data-role="photos"></div></div>
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuve ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer cette entrée</button>`}
  </form>`;

  ouvrirFeuille(neuve ? "Nouvelle entrée" : "Modifier l'entrée", html, (f) => {
    const form = $("form", f);
    const photos = selecteurPhotos($('[data-role="photos"]', f), v.photos);

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!form.titre.value.trim() && !form.texte.value.trim() && !photos.nombre()) {
        toast("Ajoute au moins un titre, un texte ou une photo.");
        return;
      }
      const bouton = $('button[type="submit"]', form);
      pendant(bouton, "Enregistrement…", async () => {
        const chemins = await photos.envoyer(bouton);
        const valeurs = {
          date: form.date.value,
          titre: form.titre.value.trim(),
          domaine: form.domaine.value.trim(),
          texte: form.texte.value.trim(),
          photos: chemins,
          theme: form.theme.value.trim(),
        };
        // Si la base n'a pas encore la colonne « theme » (fichier v12), on enregistre sans
        const sansTheme = (err) => /theme/i.test(messageErreur(err) || "") && /column|colonne|schema/i.test(messageErreur(err) || "");
        let themeIgnore = false;
        const ecrire = async (vals) => {
          if (neuve) await db.ajouter("journal", [{ id: nouvelId(), ...vals, activite_id: v.activite_id || null, auteur: S.prenom }]);
          else await db.modifier("journal", e.id, vals);
        };
        try { await ecrire(valeurs); }
        catch (err) {
          if (!sansTheme(err)) throw err;
          delete valeurs.theme; themeIgnore = true;
          await ecrire(valeurs);
        }
        if (!neuve) supprimerPhotosRetirees(e.photos, chemins);
        if (themeIgnore) setTimeout(() => toast("Thème pas enregistré : il faut faire le Run du fichier v12 dans Supabase."), 1800);
        await recharger("journal");
        fermerFeuille();
        S.vue = "journal";
        afficher();
        toast("Ajouté au journal ✓");
      });
    });

    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      if (!confirm("Supprimer cette entrée du journal et ses photos ?")) return;
      pendant(suppr, "Suppression…", async () => {
        await db.supprimer("journal", e.id);
        supprimerPhotosRetirees(e.photos, []);
        await recharger("journal");
        fermerFeuille();
        afficher();
        toast("Entrée supprimée");
      });
    });
  });
}

function voirPhoto(chemin, liste) {
  let photos = photosDeListe(liste).filter((p) => S.photos[p.chemin]);
  if (!photos.length) photos = S.photos[chemin] ? [{ chemin, legende: "" }] : [];
  if (!photos.length) return;
  let i = Math.max(0, photos.findIndex((p) => p.chemin === chemin));
  const v = document.createElement("div");
  v.className = "visionneuse";
  v.innerHTML = `<img alt=""><div class="vis-legende"></div>
    ${photos.length > 1 ? `<button type="button" class="vis-fleche g" data-sens="-1" aria-label="Précédente">‹</button>
    <button type="button" class="vis-fleche d" data-sens="1" aria-label="Suivante">›</button><div class="vis-compte"></div>` : ""}
    <button type="button" class="vis-fermer" aria-label="Fermer">✕</button>`;
  const img = $("img", v);
  function montrer() {
    img.src = S.photos[photos[i].chemin];
    $(".vis-legende", v).textContent = photos[i].legende || "";
    const c = $(".vis-compte", v); if (c) c.textContent = (i + 1) + " / " + photos.length;
  }
  const aller = (d) => { i = (i + d + photos.length) % photos.length; montrer(); };
  v.addEventListener("click", (ev) => {
    const f = ev.target.closest(".vis-fleche");
    if (f) { aller(Number(f.dataset.sens)); return; }
    if (ev.target === img && photos.length > 1) { aller(1); return; }
    v.remove();
  });
  let x0 = null;
  v.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  v.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { e.preventDefault(); aller(dx < 0 ? 1 : -1); }
  });
  montrer();
  document.body.append(v);
}

// ---------------------------------------------------------------------
//  FORMULAIRES : COMPÉTENCES
// ---------------------------------------------------------------------
function formNouvelleCompetence() {
  const html = `<form>
    <label class="champ"><span>Domaine</span>
      <input name="domaine" list="liste-domaines" required placeholder="Ex. : Nombres">${listeDomaines()}</label>
    <label class="champ"><span>Compétence</span>
      <input name="intitule" required placeholder="Ex. : Compter jusqu'à 30"></label>
    <div class="champ"><span>Niveau actuel</span><div class="segments">
      ${ORDRE_NIVEAUX.map((n, i) => `<label><input type="radio" name="niveau" value="${n}" ${i === 0 ? "checked" : ""}><span>${NIVEAUX[n].label}</span></label>`).join("")}
    </div></div>
    <button type="submit" class="btn-principal">Ajouter</button>
  </form>`;
  ouvrirFeuille("Nouvelle compétence", html, (f) => {
    const form = $("form", f);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      pendant($('button[type="submit"]', form), "Enregistrement…", async () => {
        const id = nouvelId();
        const niveau = form.niveau.value;
        await db.ajouter("competences", [{ id, domaine: form.domaine.value.trim(), intitule: form.intitule.value.trim(), niveau }]);
        await db.ajouter("competences_historique", [{ id: nouvelId(), competence_id: id, niveau, date: aujourdhui(), note: "", auteur: S.prenom }]);
        await recharger("competences", "historique");
        fermerFeuille();
        afficher();
        toast("Compétence ajoutée ✓");
      });
    });
  });
}

function ficheCompetence(id) {
  const c = S.competences.find((x) => x.id === id);
  if (!c) return;
  let choisi = c.niveau;
  const histo = S.historique
    .filter((h) => h.competence_id === id)
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.created_at || "").localeCompare(String(a.created_at || "")))
    .map((h) => `<li>${pastilleNiveau(h.niveau)}
      <span class="quand">&nbsp; ${dateCourte(h.date)}${h.auteur ? " · " + esc(h.auteur) : ""}</span>
      ${h.note ? `<div class="note">${esc(h.note)}</div>` : ""}</li>`).join("");

  const html = `
    <p style="color:var(--doux);margin:-4px 0 14px">${esc(c.domaine)}${SOURCES[c.source] ? ` · <span class="aide">${SOURCES[c.source]}</span>` : ""}</p>
    <form data-role="niveau">
      <div class="choix-niveaux">
        ${ORDRE_NIVEAUX.map((n) => `<button type="button" data-role="choix" data-niveau="${n}" style="--c:${NIVEAUX[n].couleur}" class="${n === c.niveau ? "actif" : ""}">
          <span class="rond"></span>${NIVEAUX[n].label}</button>`).join("")}
      </div>
      ${htmlValidePar("")}
      <label class="champ"><span>Observation (facultatif)</span>
        <textarea name="note" placeholder="Ex. : elle compte jusqu'à 15 sans se tromper"></textarea></label>
      <button type="submit" class="btn-principal">Enregistrer</button>
    </form>
    <div class="titre-section">Historique</div>
    <section class="carte"><ul class="histo">${histo || "<li>Aucun historique.</li>"}</ul></section>
    <details class="modifier"><summary>Modifier ou supprimer la compétence</summary>
      <form data-role="edition">
        <label class="champ"><span>Domaine</span>
          <input name="domaine" list="liste-domaines" required value="${esc(c.domaine)}">${listeDomaines()}</label>
        <label class="champ"><span>Compétence</span><input name="intitule" required value="${esc(c.intitule)}"></label>
        <button type="submit" class="btn-secondaire">Enregistrer les modifications</button>
        <button type="button" class="btn-danger" data-role="supprimer">Supprimer la compétence</button>
      </form>
    </details>`;

  ouvrirFeuille(c.intitule, html, (f) => {
    const formNiv = $('form[data-role="niveau"]', f);
    $$('[data-role="choix"]', f).forEach((b) => b.addEventListener("click", () => {
      choisi = b.dataset.niveau;
      $$('[data-role="choix"]', f).forEach((x) => x.classList.toggle("actif", x === b));
    }));
    formNiv.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const note = formNiv.note.value.trim();
      if (choisi === c.niveau && !note) { fermerFeuille(); return; }
      if (!choisi) { ("Choisis d'abord un niveau."); return; }
      const validePar = formNiv.valide_par.value;
      retenirValideur(validePar);
      pendant($('button[type="submit"]', formNiv), "Enregistrement…", async () => {
        await db.ajouter("competences_historique", [{ id: nouvelId(), competence_id: id, niveau: choisi, date: aujourdhui(), note, auteur: validePar || S.prenom }]);
        if (choisi !== c.niveau) await db.modifier("competences", id, { niveau: choisi, updated_at: new Date().toISOString() });
        await recharger("competences", "historique");
        fermerFeuille();
        afficher();
        (choisi === "acquis" && c.niveau !== "acquis") ? feterReussite() : toast("Enregistré ✓");
      });
    });

    const formEd = $('form[data-role="edition"]', f);
    formEd.addEventListener("submit", (ev) => {
      ev.preventDefault();
      pendant($('button[type="submit"]', formEd), "Enregistrement…", async () => {
        await db.modifier("competences", id, { domaine: formEd.domaine.value.trim(), intitule: formEd.intitule.value.trim() });
        await recharger("competences");
        fermerFeuille();
        afficher();
        toast("Modifié ✓");
      });
    });
    const suppr = $('[data-role="supprimer"]', f);
    suppr.addEventListener("click", () => {
      if (!confirm("Supprimer cette compétence et tout son historique ?")) return;
      pendant(suppr, "Suppression…", async () => {
        await db.supprimer("competences", id);
        await recharger("competences", "historique");
        fermerFeuille();
        afficher();
      });
    });
  });
}

// ---------------------------------------------------------------------
//  PRÉNOM, CONNEXION
// ---------------------------------------------------------------------
function demanderPrenom(obligatoire) {
  const html = `<form>
    <p style="color:var(--doux);margin-bottom:14px">Il s'affichera à côté de ce que tu notes, pour savoir qui a écrit quoi.</p>
    <label class="champ"><span>Ton prénom</span><input name="prenom" required value="${esc(S.prenom)}" autocomplete="given-name"></label>
    <button type="submit" class="btn-principal">Valider</button>
  </form>`;
  ouvrirFeuille(obligatoire ? "Bienvenue 👋" : "Mon prénom", html, (f) => {
    if (obligatoire) {
      // Pas de bouton fermer : le prénom est demandé une seule fois au début
      $$(".fond-feuille, .feuille-tete .btn-icone").forEach((el) => { delete el.dataset.action; });
      $(".feuille-tete .btn-icone").style.visibility = "hidden";
    }
    const form = $("form", f);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const prenom = form.prenom.value.trim();
      pendant($('button[type="submit"]', form), "…", async () => {
        if (MODE_DEMO) localStorage.setItem("marilou-prenom", prenom);
        else { const { error } = await sb.auth.updateUser({ data: { prenom } }); if (error) throw error; }
        S.prenom = prenom;
        fermerFeuille();
        toast("Bonjour " + prenom + " !");
      });
    });
  });
}

function ecranConnexion(message) {
  $("#app").innerHTML = `<div class="connexion">
    <img src="icones/icone-192.png" alt="">
    <h1>Mariam École</h1>
    <p class="sous">Connecte-toi pour accéder au suivi.</p>
    <form>
      ${message ? `<div class="erreur">${esc(message)}</div>` : ""}
      <label class="champ"><span>E-mail</span><input type="email" name="email" required autocomplete="username"></label>
      <label class="champ"><span>Mot de passe</span><input type="password" name="mdp" required autocomplete="current-password"></label>
      <button type="submit" class="btn-principal">Se connecter</button>
    </form>
  </div>`;
  const form = $("#app form");
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const bouton = $('button[type="submit"]', form);
    bouton.disabled = true;
    bouton.textContent = "Connexion…";
    const { data, error } = await sb.auth.signInWithPassword({ email: form.email.value.trim(), password: form.mdp.value });
    if (error) { ecranConnexion(messageErreur(error)); return; }
    await entrer(data.user);
  });
}

async function entrer(utilisateur) {
  S.prenom = MODE_DEMO
    ? localStorage.getItem("marilou-prenom") || ""
    : (utilisateur && utilisateur.user_metadata && utilisateur.user_metadata.prenom) || "";
  $("#app").innerHTML = `<div class="ecran-chargement">Chargement…</div>`;
  try {
    await recharger();
    if (MODE_DEMO && !S.competences.length && !localStorage.getItem("marilou-demo-initialise")) {
      await remplirDemo();
      await recharger();
    }
    if (MODE_DEMO && !S.sourates.length && !localStorage.getItem("marilou-demo-v2")) {
      await remplirDemoV2();   // dans parties.js
      await recharger();
    }
    if (MODE_DEMO && !S.vocabThemes.length && !localStorage.getItem("marilou-demo-v3")) {
      await remplirDemoV3();   // dans vocabulaire.js
      await recharger("vocabThemes", "mots");
    }
    if (MODE_DEMO && !localStorage.getItem("marilou-demo-v4")) {
      await remplirDemoV4();   // dans parties.js
      await recharger();
    }
  } catch (e) {
    console.error(e);
    $("#app").innerHTML = `<div class="connexion"><h1>Oups</h1>
      <p class="sous">Impossible de charger les données : ${esc(messageErreur(e))}</p>
      <button type="button" class="btn-principal" onclick="location.reload()">Réessayer</button></div>`;
    return;
  }
  afficherAppli();
  if (!S.prenom) demanderPrenom(true);
}

async function remplirDemo() {
  localStorage.setItem("marilou-demo-initialise", "1");
  const comps = BILAN_DEPART.map(([domaine, intitule, niveau]) => ({ id: nouvelId(), domaine, intitule, niveau }));
  await db.ajouter("competences", comps);
  await db.ajouter("competences_historique", comps.map((c) => ({
    id: nouvelId(), competence_id: c.id, niveau: c.niveau, date: aujourdhui(), note: "Bilan de départ", auteur: "",
  })));
}

// ---------------------------------------------------------------------
//  ACTIONS (boutons avec data-action)
// ---------------------------------------------------------------------
const ACTIONS = {
  fermer: () => fermerFeuille(),
  vue: (el) => { S.vue = el.dataset.vue; afficher(); window.scrollTo(0, 0); },

  // Calendrier
  mois: (el) => { S.mois = ajouterMois(S.mois, Number(el.dataset.sens)); afficher(); },
  jour: (el) => { S.jour = el.dataset.jour; afficher(); },
  aujourdhui: () => { S.jour = aujourdhui(); S.mois = premierDuMois(S.jour); afficher(); },
  "nouvelle-activite": () => formActivite(null),
  "modifier-activite": (el) => formActivite(S.activites.find((a) => a.id === el.dataset.id)),
  fait: async (el) => {
    const a = S.activites.find((x) => x.id === el.dataset.id);
    if (!a) return;
    const fait = !a.fait;
    a.fait = fait;           // affichage immédiat
    afficher();
    try {
      await db.modifier("activites", a.id, { fait });
    } catch (e) {
      a.fait = !fait;
      afficher();
      throw e;
    }
    const dejaNote = S.journal.some((j) => j.activite_id === a.id);
    if (fait && !dejaNote) {
      toast("Bravo ! On le note dans le journal ?", {
        label: "Écrire",
        faire: () => formEntree(null, { date: a.date, titre: a.titre, activite_id: a.id }),
      });
    }
  },
  themes: () => listeThemes(),
  "nouveau-theme": () => formTheme(null),
  "modifier-theme": (el) => formTheme(S.themes.find((t) => t.id === el.dataset.id)),

  // Journal
  "nouvelle-entree": () => formEntree(null, { date: S.vue === "calendrier" ? S.jour : aujourdhui() }),
  "modifier-entree": (el) => formEntree(S.journal.find((e) => e.id === el.dataset.id)),
  "voir-photo": (el) => voirPhoto(el.dataset.chemin, el.dataset.liste),

  // Compétences
  "langue-comp": (el) => { S.langueComp = el.value; S.filtre = "tous"; afficher(); },
  "mode-journal": (el) => { S.modeJournal = el.value; S.themeJournal = null; afficher(); },
  "ouvrir-theme-journal": (el) => {
    S.modeJournal = "theme";
    S.themeJournal = el.dataset.cle === "__liste" ? null : el.dataset.cle;
    if (S.vue !== "journal") S.vue = "journal";
    afficher(); window.scrollTo(0, 0);
  },
  "diaporama-theme": (el) => {
    const p = photosDeListe("theme:" + el.dataset.cle).find((x) => S.photos[x.chemin]);
    if (p) voirPhoto(p.chemin, "theme:" + el.dataset.cle);
  },
  "nouvelle-etape": (el) => formEntree(null, { date: aujourdhui(), theme: el.dataset.theme || "" }),
  filtre: (el) => { S.filtre = S.filtre === el.dataset.niveau ? "tous" : el.dataset.niveau; afficher(); },
  competence: (el) => ficheCompetence(el.dataset.id),
  "nouvelle-competence": () => formNouvelleCompetence(),

  // Plus
  actualiser: async () => { fermerFeuille(); await recharger(); afficher(); toast("À jour ✓"); },
  prenom: () => demanderPrenom(false),
  deconnexion: async () => {
    if (!confirm("Se déconnecter ?")) return;
    fermerFeuille();
    await sb.auth.signOut();
    ecranConnexion();
  },
};

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-action]");
  if (!el || !ACTIONS[el.dataset.action]) return;
  Promise.resolve(ACTIONS[el.dataset.action](el, ev)).catch(erreur);
});

// Quand on revient dans l'appli, on récupère ce que l'autre a noté entre-temps
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState !== "visible" || !db || !$("#contenu")) return;
  if (Date.now() - S.chargeLe < 30 * 1000) return;
  try {
    await recharger();
    if (!$(".feuille")) afficher();
  } catch (e) { console.error(e); }
});

// ---------------------------------------------------------------------
//  DÉMARRAGE
// ---------------------------------------------------------------------
async function demarrer() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

  if (MODE_DEMO) {
    db = stockageDemo();
    await entrer(null);
    return;
  }
  sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  db = stockageSupabase(sb);
  const { data } = await sb.auth.getSession();
  if (data.session) await entrer(data.session.user);
  else ecranConnexion();
}

// Démarre une fois tous les fichiers chargés (app.js puis parties.js)
window.addEventListener("DOMContentLoaded", demarrer);
