// =====================================================================
//  MARILOU ÉCOLE
//  Suivi de l'instruction de Marilou : calendrier, journal, compétences.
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
  "Nombres", "Écriture", "Motricité", "Autonomie", "Découverte du monde", "Arts",
];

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
    async envoyerPhoto(blob) {
      const chemin = new Date().getFullYear() + "/" + nouvelId() + ".jpg";
      await verifier(await sb.storage.from("photos").upload(chemin, blob, { contentType: "image/jpeg" }));
      return chemin;
    },
    async adressesPhotos(chemins) {
      if (!chemins.length) return {};
      const liste = await verifier(await sb.storage.from("photos").createSignedUrls(chemins, 60 * 60 * 12));
      const res = {};
      liste.forEach((x) => { if (x.signedUrl) res[x.path] = x.signedUrl; });
      return res;
    },
    async supprimerPhotos(chemins) {
      if (chemins.length) await sb.storage.from("photos").remove(chemins);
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
  };
  return {
    async lister(table) { return (lire()[table] || []).slice(); },
    async ajouter(table, lignes) {
      const d = lire();
      const maintenant = new Date().toISOString();
      const ajout = (Array.isArray(lignes) ? lignes : [lignes]).map((l) => ({ created_at: maintenant, ...l }));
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
    async envoyerPhoto(blob) {
      const chemin = "demo/" + nouvelId() + ".jpg";
      const url = await new Promise((ok, ko) => {
        const r = new FileReader();
        r.onload = () => ok(r.result);
        r.onerror = ko;
        r.readAsDataURL(blob);
      });
      try { localStorage.setItem("marilou-demo-photo:" + chemin, url); }
      catch (e) { throw new Error("Mémoire pleine : le mode démo ne peut pas garder plus de photos."); }
      return chemin;
    },
    async adressesPhotos(chemins) {
      const res = {};
      chemins.forEach((c) => { const u = localStorage.getItem("marilou-demo-photo:" + c); if (u) res[c] = u; });
      return res;
    },
    async supprimerPhotos(chemins) {
      chemins.forEach((c) => localStorage.removeItem("marilou-demo-photo:" + c));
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
  photos: {},                // chemin -> adresse affichable
  photosLues: 0,             // moment de la dernière lecture des adresses
  chargeLe: 0,
};

const TABLES = {
  themes: "themes",
  activites: "activites",
  journal: "journal",
  competences: "competences",
  historique: "competences_historique",
};

async function recharger(...noms) {
  const liste = noms.length ? noms : Object.keys(TABLES);
  const res = await Promise.all(liste.map((n) => db.lister(TABLES[n])));
  liste.forEach((n, i) => { S[n] = res[i]; });
  S.chargeLe = Date.now();
  if (liste.includes("journal")) await chargerPhotos();
}

async function chargerPhotos() {
  // Les adresses des photos privées sont valables 12 h : on les renouvelle après 6 h
  if (Date.now() - S.photosLues > 6 * 3600 * 1000) {
    S.photos = {};
    S.photosLues = Date.now();
  }
  const manquantes = [...new Set(S.journal.flatMap((e) => e.photos || []))].filter((c) => !S.photos[c]);
  if (!manquantes.length) return;
  try {
    Object.assign(S.photos, await db.adressesPhotos(manquantes));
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
};

const TITRES = { calendrier: "Calendrier", journal: "Journal", competences: "Compétences" };

function afficherAppli() {
  $("#app").innerHTML = `
    <header class="entete">
      <div>
        <div class="marque">Marilou École</div>
        <h1 id="titre-vue"></h1>
      </div>
      <button type="button" class="btn-icone" data-action="menu" aria-label="Menu">⋯</button>
    </header>
    ${MODE_DEMO ? `<div class="bandeau-demo">Mode démo : les données restent sur cet appareil.</div>` : ""}
    <main id="contenu"></main>
    <nav class="onglets">
      <button type="button" class="onglet" data-action="vue" data-vue="calendrier">${ICONES.calendrier}Calendrier</button>
      <button type="button" class="onglet" data-action="vue" data-vue="journal">${ICONES.journal}Journal</button>
      <button type="button" class="onglet" data-action="vue" data-vue="competences">${ICONES.competences}Compétences</button>
    </nav>`;
  afficher();
}

function afficher() {
  const contenu = $("#contenu");
  if (!contenu) return;
  $("#titre-vue").textContent = TITRES[S.vue];
  $$(".onglet").forEach((b) => b.classList.toggle("actif", b.dataset.vue === S.vue));
  if (S.vue === "calendrier") contenu.innerHTML = vueCalendrier();
  if (S.vue === "journal") contenu.innerHTML = vueJournal();
  if (S.vue === "competences") contenu.innerHTML = vueCompetences();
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
    const acts = activitesDuJour(cle);
    const points = acts.slice(0, 4).map((a) => `<i class="pt ${a.type === "atelier" ? "atelier" : ""} ${a.fait ? "fait" : ""}"></i>`).join("");
    const classes = ["case", cle === auj && "aujourdhui", cle === S.jour && "choisi", cle < auj && "passe"].filter(Boolean).join(" ");
    cases += `<button type="button" class="${classes}" data-action="jour" data-jour="${cle}"
      ${t ? `style="--fond-theme:${esc(t.couleur)}30"` : ""} aria-label="${dateLongue(cle)}">
      <span class="num">${n}</span><span class="points">${points}</span></button>`;
  }
  const nomMois = premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  // Liste du jour choisi
  const acts = activitesDuJour(S.jour);
  const liste = acts.length
    ? acts.map(htmlActivite).join("")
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

// ---------------------------------------------------------------------
//  VUE JOURNAL
// ---------------------------------------------------------------------
function vueJournal() {
  const entrees = S.journal.slice().sort((a, b) =>
    b.date.localeCompare(a.date) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
  let html = `<button type="button" class="btn-principal" data-action="nouvelle-entree">＋ Nouvelle entrée</button>`;
  if (!entrees.length) {
    return html + `<div class="vide"><div class="grand">📓</div>Le journal est vide.<br>Notez ici ce que Marilou a fait, avec des photos.</div>`;
  }
  let dateCourante = "";
  entrees.forEach((e) => {
    if (e.date !== dateCourante) {
      dateCourante = e.date;
      html += `<div class="date-groupe">${dateLongue(e.date)}</div>`;
    }
    const photos = (e.photos || []).map((c) =>
      `<button type="button" class="ph" data-action="voir-photo" data-chemin="${esc(c)}">${S.photos[c] ? `<img src="${esc(S.photos[c])}" alt="" loading="lazy">` : ""}</button>`).join("");
    html += `<article class="carte entree">
      <div class="entree-tete">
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

// ---------------------------------------------------------------------
//  VUE COMPÉTENCES
// ---------------------------------------------------------------------
function vueCompetences() {
  const compte = { en_cours: 0, a_confirmer: 0, acquis: 0 };
  S.competences.forEach((c) => { compte[c.niveau]++; });

  const resume = `<div class="resume">${ORDRE_NIVEAUX.map((n) => `
    <button type="button" class="bloc ${S.filtre === n ? "actif" : ""}" style="--c:${NIVEAUX[n].couleur}" data-action="filtre" data-niveau="${n}">
      <div class="nb">${compte[n]}</div><div class="lib">${NIVEAUX[n].label}</div>
    </button>`).join("")}</div>`;

  // Derniers progrès
  const derniers = S.historique
    .filter((h) => h.note !== "Bilan de départ")
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.created_at || "").localeCompare(String(a.created_at || "")))
    .slice(0, 3)
    .map((h) => {
      const c = S.competences.find((x) => x.id === h.competence_id);
      return c ? `<div class="progres"><span class="lib">${esc(c.intitule)}<div class="quand">${dateCourte(h.date)}${h.auteur ? " · " + esc(h.auteur) : ""}</div></span><span class="niv ${h.niveau}">${NIVEAUX[h.niveau].label}</span></div>` : "";
    }).join("");

  // Compétences regroupées par domaine
  const visibles = S.competences.filter((c) => S.filtre === "tous" || c.niveau === S.filtre);
  const ordreDomaines = tousLesDomaines();
  const domaines = [...new Set(visibles.map((c) => c.domaine))]
    .sort((a, b) => ordreDomaines.indexOf(a) - ordreDomaines.indexOf(b));
  const groupes = domaines.map((d) => {
    const lignes = visibles
      .filter((c) => c.domaine === d)
      .sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")) || a.intitule.localeCompare(b.intitule))
      .map((c) => `<button type="button" class="comp" data-action="competence" data-id="${c.id}">
        <span class="lib">${esc(c.intitule)}</span><span class="niv ${c.niveau}">${NIVEAUX[c.niveau].label}</span></button>`)
      .join("");
    return `<section class="carte domaine" style="padding:0"><h3>${esc(d)}</h3>${lignes}</section>`;
  }).join("");

  return `
    ${resume}
    ${S.filtre !== "tous" ? `<button type="button" class="btn-secondaire" data-action="filtre" data-niveau="tous" style="margin-bottom:14px">Afficher toutes les compétences</button>` : ""}
    ${derniers && S.filtre === "tous" ? `<div class="titre-section" style="margin-top:4px">Derniers progrès</div><section class="carte">${derniers}</section>` : ""}
    ${groupes || `<div class="vide"><div class="grand">✅</div>Aucune compétence ${S.filtre === "tous" ? "pour l'instant" : "à ce niveau"}.</div>`}
    <button type="button" class="btn-principal" data-action="nouvelle-competence">＋ Ajouter une compétence</button>`;
}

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

function formActivite(a) {
  const neuve = !a;
  const date = a ? a.date : S.jour;
  const themeChoisi = a ? a.theme_id : (themeDuJour(date) || {}).id;
  const html = `<form>
    <div class="champ"><div class="segments">
      <label><input type="radio" name="type" value="activite" ${!a || a.type === "activite" ? "checked" : ""}><span>Activité</span></label>
      <label><input type="radio" name="type" value="atelier" ${a && a.type === "atelier" ? "checked" : ""}><span>Atelier Montessori</span></label>
    </div></div>
    <label class="champ"><span>Titre</span>
      <input name="titre" required value="${esc(a ? a.titre : "")}" placeholder="Ex. : Compter avec des pâtes"></label>
    <div class="champ-ligne">
      <label class="champ"><span>Date</span><input type="date" name="date" required value="${date}"></label>
      <label class="champ"><span>Heure (facultatif)</span><input type="time" name="heure" value="${esc(a ? a.heure : "")}"></label>
    </div>
    <label class="champ"><span>Thème</span><select name="theme_id">${optionsThemes(themeChoisi)}</select></label>
    <label class="champ"><span>Description (facultatif)</span>
      <textarea name="description" placeholder="Matériel, déroulé, idées…">${esc(a ? a.description : "")}</textarea></label>
    ${neuve ? `<label class="champ"><span>Répéter chaque semaine</span><select name="repeter">
      <option value="1">Non</option><option value="4">Pendant 4 semaines</option>
      <option value="8">Pendant 8 semaines</option><option value="12">Pendant 12 semaines</option></select></label>` : ""}
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuve ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer</button>`}
  </form>`;

  ouvrirFeuille(neuve ? "Nouvelle activité" : "Modifier l'activité", html, (f) => {
    const form = $("form", f);
    let themeTouche = !neuve;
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

// Réduit la taille d'une photo avant l'envoi (plus rapide, prend moins de place)
async function reduirePhoto(fichier, tailleMax) {
  let image;
  try {
    image = await createImageBitmap(fichier, { imageOrientation: "from-image" });
  } catch (e) {
    image = await new Promise((ok, ko) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => ko(new Error("Cette image ne peut pas être lue."));
      img.src = URL.createObjectURL(fichier);
    });
  }
  const l = image.width, h = image.height;
  const r = Math.min(1, tailleMax / Math.max(l, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(l * r);
  canvas.height = Math.round(h * r);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.82));
}

function formEntree(e, preRempli = {}) {
  const neuve = !e;
  const v = e || { date: S.jour, titre: "", texte: "", domaine: "", photos: [], activite_id: null, ...preRempli };
  // Liste des photos du formulaire : déjà en ligne { chemin } ou nouvelles { blob, url }
  let photos = (v.photos || []).map((chemin) => ({ chemin }));

  const html = `<form>
    <label class="champ"><span>Date</span><input type="date" name="date" required value="${v.date}"></label>
    <label class="champ"><span>Titre</span>
      <input name="titre" value="${esc(v.titre)}" placeholder="Ex. : Atelier : les couleurs en arabe"></label>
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
    const zone = $('[data-role="photos"]', f);

    function dessinerPhotos() {
      zone.innerHTML = photos.map((p, i) => {
        const src = p.url || S.photos[p.chemin] || "";
        return `<div class="ph">${src ? `<img src="${esc(src)}" alt="">` : ""}
          <button type="button" class="retirer" data-role="retirer" data-i="${i}" aria-label="Retirer la photo">✕</button></div>`;
      }).join("") + `<label class="ajout-photo"><span class="ico">📷</span>Ajouter
        <input type="file" accept="image/*" multiple data-role="fichiers"></label>`;
    }
    dessinerPhotos();

    zone.addEventListener("click", (ev) => {
      const b = ev.target.closest('[data-role="retirer"]');
      if (!b) return;
      photos.splice(Number(b.dataset.i), 1);
      dessinerPhotos();
    });
    zone.addEventListener("change", async (ev) => {
      if (ev.target.dataset.role !== "fichiers") return;
      const fichiers = [...ev.target.files];
      for (const fichier of fichiers) {
        try {
          const blob = await reduirePhoto(fichier, MODE_DEMO ? 900 : 1600);
          photos.push({ blob, url: URL.createObjectURL(blob) });
        } catch (err) { erreur(err); }
      }
      dessinerPhotos();
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!form.titre.value.trim() && !form.texte.value.trim() && !photos.length) {
        toast("Ajoute au moins un titre, un texte ou une photo.");
        return;
      }
      const bouton = $('button[type="submit"]', form);
      pendant(bouton, "Enregistrement…", async () => {
        const chemins = [];
        let n = 0;
        const aEnvoyer = photos.filter((p) => p.blob).length;
        for (const p of photos) {
          if (p.chemin) { chemins.push(p.chemin); continue; }
          n++;
          bouton.textContent = `Envoi des photos (${n}/${aEnvoyer})…`;
          const chemin = await db.envoyerPhoto(p.blob);
          S.photos[chemin] = p.url;
          p.chemin = chemin; // si une erreur arrive ensuite, on ne la renvoie pas deux fois
          chemins.push(chemin);
        }
        const valeurs = {
          date: form.date.value,
          titre: form.titre.value.trim(),
          domaine: form.domaine.value.trim(),
          texte: form.texte.value.trim(),
          photos: chemins,
        };
        if (neuve) {
          await db.ajouter("journal", [{ id: nouvelId(), ...valeurs, activite_id: v.activite_id || null, auteur: S.prenom }]);
        } else {
          await db.modifier("journal", e.id, valeurs);
          const retirees = (e.photos || []).filter((c) => !chemins.includes(c));
          if (retirees.length) await db.supprimerPhotos(retirees).catch(console.error);
        }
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
        await db.supprimerPhotos(e.photos || []).catch(console.error);
        await recharger("journal");
        fermerFeuille();
        afficher();
        toast("Entrée supprimée");
      });
    });
  });
}

function voirPhoto(chemin) {
  const src = S.photos[chemin];
  if (!src) return;
  const v = document.createElement("div");
  v.className = "visionneuse";
  v.innerHTML = `<img src="${esc(src)}" alt="">`;
  v.addEventListener("click", () => v.remove());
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
    .map((h) => `<li><span class="niv ${h.niveau}">${NIVEAUX[h.niveau].label}</span>
      <span class="quand">&nbsp; ${dateCourte(h.date)}${h.auteur ? " · " + esc(h.auteur) : ""}</span>
      ${h.note ? `<div class="note">${esc(h.note)}</div>` : ""}</li>`).join("");

  const html = `
    <p style="color:var(--doux);margin:-4px 0 14px">${esc(c.domaine)}</p>
    <form data-role="niveau">
      <div class="choix-niveaux">
        ${ORDRE_NIVEAUX.map((n) => `<button type="button" data-role="choix" data-niveau="${n}" style="--c:${NIVEAUX[n].couleur}" class="${n === c.niveau ? "actif" : ""}">
          <span class="rond"></span>${NIVEAUX[n].label}</button>`).join("")}
      </div>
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
      pendant($('button[type="submit"]', formNiv), "Enregistrement…", async () => {
        await db.ajouter("competences_historique", [{ id: nouvelId(), competence_id: id, niveau: choisi, date: aujourdhui(), note, auteur: S.prenom }]);
        if (choisi !== c.niveau) await db.modifier("competences", id, { niveau: choisi, updated_at: new Date().toISOString() });
        await recharger("competences", "historique");
        fermerFeuille();
        afficher();
        toast(choisi === "acquis" && c.niveau !== "acquis" ? "Bravo Marilou ! 🎉" : "Enregistré ✓");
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
//  MENU, PRÉNOM, CONNEXION
// ---------------------------------------------------------------------
function menu() {
  ouvrirFeuille("Menu", `<div class="menu-liste">
    <button type="button" data-action="themes">🎨 Gérer les thèmes</button>
    <button type="button" data-action="actualiser">🔄 Actualiser</button>
    <button type="button" data-action="prenom">👤 Mon prénom${S.prenom ? " : " + esc(S.prenom) : ""}</button>
    ${MODE_DEMO ? "" : `<button type="button" data-action="deconnexion">🚪 Se déconnecter</button>`}
    <div class="petit">Marilou École · version 1${MODE_DEMO ? " · mode démo" : ""}</div>
  </div>`);
}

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
    <h1>Marilou École</h1>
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
  menu: () => menu(),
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
  "voir-photo": (el) => voirPhoto(el.dataset.chemin),

  // Compétences
  filtre: (el) => { S.filtre = S.filtre === el.dataset.niveau ? "tous" : el.dataset.niveau; afficher(); },
  competence: (el) => ficheCompetence(el.dataset.id),
  "nouvelle-competence": () => formNouvelleCompetence(),

  // Menu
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

demarrer();
