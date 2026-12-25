// =====================================================================
//  MARIAM ÉCOLE : les parties de la version 2
//  Emploi du temps, boîte à idées, arabe, Coran et duaa, audio.
//  (Le socle, le calendrier, le journal et les compétences sont dans app.js.)
// =====================================================================
"use strict";

const ARABE = /[\u0600-\u06FF]/;
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

const TYPES_CRENEAU = {
  atelier:  { label: "Atelier Montessori", court: "Atelier" },
  loisir:   { label: "Loisir",             court: "Loisir" },
  activite: { label: "Activité",           court: "Activité" },
};

const CATEGORIES_AUDIO = {
  histoire:      { label: "Histoire",      pluriel: "Histoires",     emoji: "📖" },
  comptine:      { label: "Comptine",      pluriel: "Comptines",     emoji: "🎵" },
  recitation:    { label: "Récitation",    pluriel: "Récitations",   emoji: "🕌" },
  prononciation: { label: "Prononciation", pluriel: "Prononciations", emoji: "🗣️" },
  autre:         { label: "Autre",         pluriel: "Autres",        emoji: "🎧" },
};

// Récitations de Mishary Al-Afasy : deux sources, la 2e sert si la 1re ne répond pas
function sourcesSourate(n) {
  const nnn = String(n).padStart(3, "0");
  return [
    `https://server8.mp3quran.net/afs/${nnn}.mp3`,
    `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${n}.mp3`,
  ];
}

function niveauPastille(niveau) {
  return niveau
    ? `<span class="niv ${niveau}">${NIVEAUX[niveau].label}</span>`
    : `<span class="niv vide">Pas commencée</span>`;
}

// =====================================================================
//  AUDIO : lecteur, voix automatique, enregistreur
// =====================================================================
const LECTEUR = { audio: null, id: null, titre: "", boucle: false };

function jouer(id, titre, sources) {
  if (!LECTEUR.audio) {
    LECTEUR.audio = new Audio();
    ["play", "pause", "ended"].forEach((ev) => LECTEUR.audio.addEventListener(ev, majLecteur));
  }
  const a = LECTEUR.audio;
  if (LECTEUR.id === id) {            // même son : pause / reprise
    if (a.paused) a.play().catch(console.error); else a.pause();
    return;
  }
  if (window.speechSynthesis) speechSynthesis.cancel();
  LECTEUR.id = id;
  LECTEUR.titre = titre;
  let i = 0;
  a.onerror = () => {
    i++;
    if (i < sources.length) { a.src = sources[i]; a.play().catch(() => {}); return; }
    toast("Impossible de lire ce son. Pas de connexion ?");
    arreterLecture();
  };
  a.loop = LECTEUR.boucle;
  a.src = sources[0];
  a.play().catch(() => {});
  majLecteur();
}

function arreterLecture() {
  const a = LECTEUR.audio;
  if (a) {
    a.onerror = null;
    a.pause();
    a.removeAttribute("src");
    a.load();
  }
  LECTEUR.id = null;
  majLecteur();
}

// Petite barre de lecture au-dessus des onglets
function majLecteur() {
  const barre = $("#lecteur");
  const enLecture = LECTEUR.id && LECTEUR.audio && !LECTEUR.audio.paused;
  $$("[data-lecture]").forEach((b) => b.classList.toggle("en-lecture", !!enLecture && b.dataset.lecture === LECTEUR.id));
  if (!barre) return;
  document.body.classList.toggle("avec-lecteur", !!LECTEUR.id);
  if (!LECTEUR.id) { barre.hidden = true; barre.innerHTML = ""; return; }
  barre.hidden = false;
  barre.innerHTML = `
    <button type="button" class="btn-lecture" data-action="lecture-pause" aria-label="${enLecture ? "Pause" : "Lecture"}">${enLecture ? "❚❚" : "▶"}</button>
    <span class="lecteur-titre">${esc(LECTEUR.titre)}</span>
    <button type="button" class="btn-icone ${LECTEUR.boucle ? "actif" : ""}" data-action="lecture-boucle" aria-label="Répéter en boucle" title="Répéter en boucle">🔁</button>
    <button type="button" class="btn-icone" data-action="lecture-stop" aria-label="Arrêter">✕</button>`;
}

// Voix automatique du téléphone, en arabe
// Voix du téléphone en arabe. Plusieurs précautions pour Chrome sur Android,
// qui peut « avaler » une phrase dite juste après une autre ou rester bloqué.
let PAROLE = null;   // garde la phrase en mémoire (sinon Chrome peut la couper)
function voixArabe() {
  return speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith("ar")) || null;
}
function direArabe(texte) {
  if (!("speechSynthesis" in window)) { toast("Ce téléphone ne sait pas lire à voix haute."); return; }
  if (LECTEUR.audio && !LECTEUR.audio.paused) LECTEUR.audio.pause();
  const occupe = speechSynthesis.speaking || speechSynthesis.pending;
  if (occupe) speechSynthesis.cancel();
  const parler = () => {
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = "ar-SA";
    u.rate = 0.8;
    const voix = voixArabe();
    if (voix) { u.voice = voix; u.lang = voix.lang; }
    u.onerror = (e) => {
      window.ERREUR_SON = (e.error || "erreur") + " · " + new Date().toLocaleTimeString();
      if (e.error === "interrupted" || e.error === "canceled") return;
      toast(voixArabe() ? "Le son n'a pas marché, touche encore." : "Pas de voix arabe sur ce téléphone : installe-la dans les réglages (synthèse vocale).");
    };
    PAROLE = u;
    speechSynthesis.resume();          // débloque Chrome s'il est resté en pause
    speechSynthesis.speak(u);
  };
  if (occupe) setTimeout(parler, 120); else parler();
}
if ("speechSynthesis" in window) {
  speechSynthesis.getVoices();       // prépare la liste des voix
  speechSynthesis.addEventListener && speechSynthesis.addEventListener("voiceschanged", () => speechSynthesis.getVoices());
}

// Format d'enregistrement accepté par le téléphone (m4a de préférence : lisible partout)
function formatEnregistrement() {
  if (!window.MediaRecorder || !navigator.mediaDevices) return null;
  const formats = [["audio/mp4", "m4a"], ["audio/webm;codecs=opus", "webm"], ["audio/webm", "webm"], ["audio/ogg", "ogg"]];
  for (const [type, ext] of formats) if (MediaRecorder.isTypeSupported(type)) return { type, ext };
  return null;
}

// Enregistreur intégré dans une feuille. Renvoie { resultat(), arreter() }
function enregistreur(zone) {
  const format = formatEnregistrement();
  if (!format) {
    zone.innerHTML = `<p class="aide">L'enregistrement n'est pas possible sur ce téléphone.</p>`;
    return { resultat: () => null, arreter() {} };
  }
  zone.innerHTML = `<div class="enregistreur">
    <div class="chrono">0:00</div>
    <button type="button" class="btn-micro" data-role="micro" aria-label="Enregistrer">🎙️</button>
    <p class="aide">Appuie sur le micro pour commencer</p>
    <audio controls hidden></audio>
  </div>`;
  const micro = $('[data-role="micro"]', zone);
  const chrono = $(".chrono", zone);
  const aide = $(".aide", zone);
  const lecture = $("audio", zone);
  let flux = null, rec = null, morceaux = [], debut = 0, minuteur = null, resultat = null;

  function arreterFlux() {
    clearInterval(minuteur);
    if (flux) flux.getTracks().forEach((t) => t.stop());
    flux = null;
  }

  micro.addEventListener("click", async () => {
    if (rec && rec.state === "recording") { rec.stop(); return; }
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      toast("Micro refusé : autorise le micro pour cette appli dans les réglages du téléphone.");
      return;
    }
    morceaux = [];
    resultat = null;
    lecture.hidden = true;
    rec = new MediaRecorder(flux, { mimeType: format.type });
    rec.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
    rec.onstop = () => {
      arreterFlux();
      const type = format.type.split(";")[0];
      const blob = new Blob(morceaux, { type });
      resultat = { blob, extension: format.ext, type };
      lecture.src = URL.createObjectURL(blob);
      lecture.hidden = false;
      micro.classList.remove("actif");
      micro.textContent = "🎙️";
      aide.textContent = "Écoute, puis enregistre. Ou appuie sur le micro pour recommencer.";
    };
    rec.start();
    debut = Date.now();
    micro.classList.add("actif");
    micro.textContent = "■";
    aide.textContent = "Enregistrement… appuie pour arrêter";
    minuteur = setInterval(() => {
      const sec = Math.floor((Date.now() - debut) / 1000);
      chrono.textContent = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
      if (!document.body.contains(zone)) { if (rec.state === "recording") rec.stop(); arreterFlux(); } // feuille fermée
      if (sec >= 600 && rec.state === "recording") rec.stop(); // 10 minutes maximum
    }, 250);
  });

  return {
    resultat: () => resultat,
    arreter() { if (rec && rec.state === "recording") rec.stop(); arreterFlux(); },
  };
}

// ---------- Langue d'un son (onglets Français / Arabe de la page Audio) ----------
// La base a-t-elle la colonne "langue" ? (ajoutée par supabase/v6.sql)
function colonneLangue() { return MODE_DEMO || S.audios.some((a) => "langue" in a); }

function langueAudio(a) {
  if (a.langue === "ar" || a.langue === "fr") return a.langue;
  if (["sourate", "duaa", "mot"].includes(a.ref_type) || a.categorie === "recitation") return "ar";
  if (a.ref_type === "texte") {
    const t = S.audios.find((x) => x.id === a.ref_id);
    if (t) return langueAudio(t);
  }
  return surtoutArabe(a.texte || a.titre || "") ? "ar" : "fr";
}
// Plus de lettres arabes que de lettres latines ?
function surtoutArabe(texte) {
  // on ne compte pas la traduction, écrite sur une ligne qui commence par « — »
  const t = String(texte).split("\n").filter((l) => !/^\s*[—-]/.test(l)).join("\n");
  const ar = (t.match(/[\u0621-\u064A]/g) || []).length;
  const latin = (t.match(/[A-Za-zÀ-ÿ]/g) || []).length;
  return ar > latin;
}

function htmlChoixLangue(valeur) {
  const v = valeur || S.langueAudio || "fr";
  return `<div class="champ"><span>Langue</span><div class="segments">
    <label><input type="radio" name="langue" value="fr" ${v === "fr" ? "checked" : ""}><span>🇫🇷 Français</span></label>
    <label><input type="radio" name="langue" value="ar" ${v === "ar" ? "checked" : ""}><span>🇲🇦 Arabe</span></label>
  </div></div>`;
}
// Ajoute la langue choisie aux valeurs à enregistrer (si la base la connaît)
function avecLangue(valeurs, form) {
  if (colonneLangue() && form.langue) valeurs.langue = form.langue.value;
  return valeurs;
}

// Feuille "nouvel enregistrement" (avec ou sans champs titre / catégorie / thème)
function formEnregistrement(opts) {
  const o = { titre: "", categorie: "autre", ref_type: "", ref_id: "", champs: true, remplacer: false, apres: null, ...opts };
  const html = `<form>
    ${o.champs ? `
      <label class="champ"><span>Titre</span><input name="titre" required value="${esc(o.titre)}" placeholder="Ex. : Histoire du petit lapin"></label>
      <label class="champ"><span>Catégorie</span><select name="categorie">
        ${Object.entries(CATEGORIES_AUDIO).map(([k, c]) => `<option value="${k}" ${k === o.categorie ? "selected" : ""}>${c.emoji} ${c.label}</option>`).join("")}
      </select></label>
      ${htmlChoixLangue(o.langue)}
      <label class="champ"><span>Thème (facultatif)</span><select name="theme_id">${optionsThemes(null)}</select></label>` : ""}
    <div data-role="enregistreur"></div>
    <button type="submit" class="btn-principal">Enregistrer</button>
  </form>`;
  ouvrirFeuille(o.champs ? "Nouvel enregistrement" : o.titre, html, (f) => {
    const form = $("form", f);
    const micro = enregistreur($('[data-role="enregistreur"]', f));
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const r = micro.resultat();
      if (!r) { toast("Enregistre d'abord quelque chose avec le micro 🎙️"); return; }
      pendant($('button[type="submit"]', form), "Envoi…", async () => {
        const chemin = await db.envoyerFichier("audios", r.blob, r.extension, r.type);
        S.sons[chemin] = URL.createObjectURL(r.blob);
        // Pour un mot : le nouvel enregistrement remplace l'ancien
        if (o.remplacer) {
          for (const ancien of S.audios.filter((a) => a.ref_type === o.ref_type && a.ref_id === o.ref_id)) {
            await db.supprimer("audios", ancien.id);
            if (ancien.chemin) db.supprimerFichiers("audios", [ancien.chemin]).catch(console.error);
          }
        }
        const ligne = {
          id: nouvelId(),
          titre: o.champs ? form.titre.value.trim() : o.titre,
          categorie: o.champs ? form.categorie.value : o.categorie,
          theme_id: o.champs ? form.theme_id.value || null : null,
          chemin, lien: "", ref_type: o.ref_type, ref_id: o.ref_id,
          date: aujourdhui(), auteur: S.prenom,
        };
        await db.ajouter("audios", [o.champs ? avecLangue(ligne, form) : ligne]);
        await recharger("audios");
        fermerFeuille();
        afficher();
        toast("Enregistrement gardé ✓");
        if (o.apres) o.apres();
      });
    });
  });
}

function formLienAudio(categorie, langue) {
  const html = `<form>
    <label class="champ"><span>Titre</span><input name="titre" required placeholder="Ex. : Le loup et les 7 chevreaux"></label>
    <label class="champ"><span>Lien (YouTube, podcast…)</span><input name="lien" type="url" required placeholder="https://…"></label>
    <label class="champ"><span>Catégorie</span><select name="categorie">
      ${Object.entries(CATEGORIES_AUDIO).filter(([k]) => k !== "prononciation").map(([k, c]) => `<option value="${k}" ${k === categorie ? "selected" : ""}>${c.emoji} ${c.label}</option>`).join("")}
    </select></label>
    ${htmlChoixLangue(langue)}
    <label class="champ"><span>Thème (facultatif)</span><select name="theme_id">${optionsThemes(null)}</select></label>
    <button type="submit" class="btn-principal">Ajouter</button>
  </form>`;
  ouvrirFeuille("Ajouter un lien", html, (f) => {
    const form = $("form", f);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      pendant($('button[type="submit"]', form), "Enregistrement…", async () => {
        await db.ajouter("audios", [avecLangue({
          id: nouvelId(), titre: form.titre.value.trim(), lien: form.lien.value.trim(), chemin: "",
          categorie: form.categorie.value, theme_id: form.theme_id.value || null,
          ref_type: "", ref_id: "", date: aujourdhui(), auteur: S.prenom,
        }, form)]);
        await recharger("audios");
        fermerFeuille();
        afficher();
        toast("Lien ajouté ✓");
      });
    });
  });
}

function formModifierAudio(a) {
  if (estUnTexte(a)) { formTexte(a); return; }
  const html = `<form>
    <label class="champ"><span>Titre</span><input name="titre" required value="${esc(a.titre)}"></label>
    ${a.lien ? `<label class="champ"><span>Lien</span><input name="lien" type="url" required value="${esc(a.lien)}"></label>` : ""}
    <label class="champ"><span>Catégorie</span><select name="categorie">
      ${Object.entries(CATEGORIES_AUDIO).map(([k, c]) => `<option value="${k}" ${k === a.categorie ? "selected" : ""}>${c.emoji} ${c.label}</option>`).join("")}
    </select></label>
    ${a.ref_type ? "" : htmlChoixLangue(langueAudio(a))}
    <label class="champ"><span>Thème (facultatif)</span><select name="theme_id">${optionsThemes(a.theme_id)}</select></label>
    <button type="submit" class="btn-principal">Enregistrer</button>
    <button type="button" class="btn-danger" data-role="supprimer">Supprimer</button>
  </form>`;
  ouvrirFeuille("Modifier", html, (f) => {
    const form = $("form", f);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      pendant($('button[type="submit"]', form), "Enregistrement…", async () => {
        const changements = avecLangue({ titre: form.titre.value.trim(), categorie: form.categorie.value, theme_id: form.theme_id.value || null }, form);
        if (a.lien) changements.lien = form.lien.value.trim();
        await db.modifier("audios", a.id, changements);
        await recharger("audios");
        fermerFeuille();
        afficher();
      });
    });
    const suppr = $('[data-role="supprimer"]', f);
    suppr.addEventListener("click", () => {
      if (!confirm("Supprimer « " + a.titre + " » ?")) return;
      pendant(suppr, "Suppression…", async () => {
        await supprimerAudio(a);
        fermerFeuille();
        afficher();
      });
    });
  });
}

async function supprimerAudio(a) {
  if (LECTEUR.id === "audio-" + a.id) arreterLecture();
  await db.supprimer("audios", a.id);
  if (a.chemin) db.supprimerFichiers("audios", [a.chemin]).catch(console.error);
  await recharger("audios");
}

function nomReference(a) {
  if (a.ref_type === "texte") {
    const t = S.audios.find((x) => x.id === a.ref_id);
    return t ? "Lu : " + t.titre : "";
  }
  if (a.ref_type === "sourate") {
    const s = S.sourates.find((x) => String(x.id) === a.ref_id);
    return s ? "Sourate " + s.nom : "";
  }
  if (a.ref_type === "duaa") {
    const d = S.duaa.find((x) => x.id === a.ref_id);
    return d ? "Duaa : " + d.titre.toLowerCase() : "";
  }
  return "";
}

// Une ligne de la liste des sons
function htmlAudio(a, options = {}) {
  const cat = CATEGORIES_AUDIO[a.categorie] || CATEGORIES_AUDIO.autre;
  const meta = [
    options.sansCategorie ? "" : cat.label,
    nomReference(a),
    dateCourte(a.date),
    a.auteur ? "par " + esc(a.auteur) : "",
  ].filter(Boolean).join(" · ");
  const texte = estUnTexte(a);
  const bouton = texte
    ? `<button type="button" class="btn-rond" data-action="lire-texte" data-id="${a.id}" aria-label="Lire">📖</button>`
    : a.lien
    ? `<a class="btn-rond lien" href="${esc(a.lien)}" target="_blank" rel="noopener" aria-label="Ouvrir le lien">🔗</a>`
    : `<button type="button" class="btn-rond" data-action="jouer-audio" data-id="${a.id}" data-lecture="audio-${a.id}" aria-label="Écouter">▶</button>`;
  const action = texte ? `data-action="lire-texte" data-id="${a.id}"` : options.sansModif ? "" : `data-action="modifier-audio" data-id="${a.id}"`;
  return `<div class="son">
    ${bouton}
    <div class="son-corps" ${action}>
      <div class="son-titre">${options.sansCategorie ? "" : cat.emoji + " "}${esc(a.titre || cat.label)}</div>
      <div class="son-meta">${meta}</div>
    </div>
    ${options.sansModif ? "" : `<button type="button" class="son-suppr" data-action="supprimer-audio" data-id="${a.id}" aria-label="Supprimer">🗑️</button>`}
  </div>`;
}

function audiosLies(refType, refId) {
  return S.audios
    .filter((a) => a.ref_type === refType && a.ref_id === String(refId))
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
}

// ---------- Histoires et comptines à lire ----------
function estUnTexte(a) { return !!(a && a.texte && !a.chemin && !a.lien); }

// Lecture à voix haute : les lignes en arabe avec la voix arabe, le reste en français
function lireAVoixHaute(texte, auBout) {
  if (!("speechSynthesis" in window)) { toast("Ce téléphone ne sait pas lire à voix haute."); return; }
  if (LECTEUR.audio && !LECTEUR.audio.paused) LECTEUR.audio.pause();
  speechSynthesis.cancel();
  const voix = speechSynthesis.getVoices();
  const morceaux = [];
  String(texte).split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((ligne) => {
    const ar = ARABE.test(ligne) && !/^[—-]/.test(ligne);
    // phrases courtes : certains téléphones coupent les textes trop longs
    (ligne.match(/[^.!?؟،]+[.!?؟،]*/g) || [ligne]).forEach((p) => { if (p.trim()) morceaux.push({ texte: p.replace(/^[—-]\s*/, "").trim(), ar }); });
  });
  morceaux.forEach((m, i) => {
    const u = new SpeechSynthesisUtterance(m.texte);
    u.lang = m.ar ? "ar-SA" : "fr-FR";
    u.rate = m.ar ? 0.8 : 0.9;
    const v = voix.find((x) => x.lang && x.lang.toLowerCase().startsWith(m.ar ? "ar" : "fr"));
    if (v) u.voice = v;
    if (i === morceaux.length - 1 && auBout) u.onend = auBout;
    speechSynthesis.speak(u);
  });
}

function ficheTexte(id) {
  const a = S.audios.find((x) => x.id === id);
  if (!a) return;
  const cat = CATEGORIES_AUDIO[a.categorie] || CATEGORIES_AUDIO.autre;
  const lectures = audiosLies("texte", a.id);
  const html = `
    <div class="aide" style="margin:-6px 0 12px">${cat.emoji} ${cat.label}</div>
    <div class="deux-boutons">
      <button type="button" class="btn-principal" data-role="lire">🔊 Lire à voix haute</button>
      <button type="button" class="btn-secondaire" data-role="stop" hidden>■ Arrêter</button>
    </div>
    <section class="carte texte-a-lire ${ARABE.test(a.texte) ? "avec-arabe" : ""}" dir="auto">${esc(a.texte)}</section>
    <div class="titre-section">Lu par vous</div>
    ${lectures.length ? `<section class="carte liste-sons">${lectures.map((x) => htmlAudio(x, { sansCategorie: true })).join("")}</section>`
      : `<p class="aide" style="margin:0 4px 12px">La voix du téléphone dépanne, mais votre voix, c'est mieux : enregistrez-vous en lisant le texte.</p>`}
    <div class="deux-boutons">
      <button type="button" class="btn-secondaire" data-role="enregistrer">🎙️ M'enregistrer</button>
      <button type="button" class="btn-secondaire" data-role="modifier">✏️ Modifier</button>
    </div>`;
  ouvrirFeuille(a.titre, html, (f) => {
    const lire = $('[data-role="lire"]', f), stop = $('[data-role="stop"]', f);
    const fin = () => { lire.hidden = false; stop.hidden = true; };
    lire.addEventListener("click", () => { lire.hidden = true; stop.hidden = false; lireAVoixHaute(a.texte, fin); });
    stop.addEventListener("click", () => { speechSynthesis.cancel(); fin(); });
    $('[data-role="enregistrer"]', f).addEventListener("click", () => {
      speechSynthesis.cancel();
      formEnregistrement({
        titre: a.titre + (S.prenom ? " (lu par " + S.prenom + ")" : " (lu par nous)"), categorie: a.categorie,
        ref_type: "texte", ref_id: a.id, champs: false, apres: () => ficheTexte(a.id),
      });
    });
    $('[data-role="modifier"]', f).addEventListener("click", () => { speechSynthesis.cancel(); formTexte(a); });
    // fermer la feuille arrête la lecture
    f.querySelector('[data-action="fermer"]').addEventListener("click", () => speechSynthesis.cancel());
  });
}

function formTexte(a) {
  const neuf = !a;
  const x = a || { titre: "", categorie: "histoire", texte: "", theme_id: null };
  const html = `<form>
    <label class="champ"><span>Titre</span><input name="titre" required value="${esc(x.titre)}" placeholder="Ex. : Le lapin et la carotte"></label>
    <div class="champ"><span>Catégorie</span><div class="segments">
      ${["histoire", "comptine"].map((k) => `<label><input type="radio" name="categorie" value="${k}" ${x.categorie === k ? "checked" : ""}><span>${CATEGORIES_AUDIO[k].emoji} ${CATEGORIES_AUDIO[k].label}</span></label>`).join("")}
    </div></div>
    ${htmlChoixLangue(a ? langueAudio(a) : null)}
    <label class="champ"><span>Le texte</span><textarea name="texte" dir="auto" rows="10" required>${esc(x.texte)}</textarea></label>
    <label class="champ"><span>Thème (facultatif)</span><select name="theme_id">${optionsThemes(x.theme_id)}</select></label>
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuf ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer</button>`}
  </form>`;
  ouvrirFeuille(neuf ? "Nouveau texte" : "Modifier le texte", html, (f) => {
    const form = $("form", f);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      pendant($('button[type="submit"]', form), "Enregistrement…", async () => {
        const valeurs = avecLangue({ titre: form.titre.value.trim(), categorie: form.categorie.value, texte: form.texte.value.trim(), theme_id: form.theme_id.value || null }, form);
        let id = a && a.id;
        if (neuf) {
          id = nouvelId();
          await db.ajouter("audios", [{ id, ...valeurs, chemin: "", lien: "", ref_type: "", ref_id: "", date: aujourdhui(), auteur: S.prenom }]);
        } else {
          await db.modifier("audios", a.id, valeurs);
        }
        await recharger("audios");
        afficher();
        ficheTexte(id);
      });
    });
    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      if (!confirm("Supprimer « " + a.titre + " » ?")) return;
      pendant(suppr, "Suppression…", async () => {
        for (const l of audiosLies("texte", a.id)) await supprimerAudio(l);
        await supprimerAudio(a);
        fermerFeuille();
        afficher();
      });
    });
  });
}

// ---------- Vue Audio ----------
VUES.audio = () => {
  const langue = S.langueAudio || "fr";
  const categories = langue === "ar" && S.audios.some((a) => a.categorie === "recitation" && !["sourate", "duaa"].includes(a.ref_type))
    ? ["histoire", "comptine", "recitation", "autre"] : ["histoire", "comptine", "autre"];
  let filtre = S.filtreAudio || "tous";
  if (filtre !== "tous" && !categories.includes(filtre)) filtre = "tous";
  // Les récitations de Mariam (sourates, duaa) restent dans l'onglet Coran et duaa, pas ici
  const dansOnglet = S.audios.filter((a) => a.categorie !== "prononciation" && !["sourate", "duaa"].includes(a.ref_type) && langueAudio(a) === langue);
  const liste = dansOnglet
    .filter((a) => filtre === "tous" || a.categorie === filtre)
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  const puces = [["tous", "Tout"], ...categories.map((k) => [k, CATEGORIES_AUDIO[k].pluriel])]
    .map(([k, l]) => `<button type="button" class="puce ${filtre === k ? "actif" : ""}" data-action="filtre-audio" data-filtre="${k}">${l}</button>`).join("");
  return `
    <div class="segments onglets-internes">
      <label><input type="radio" name="langue-audio" value="fr" data-action="langue-audio" ${langue === "fr" ? "checked" : ""}><span>🇫🇷 Français</span></label>
      <label><input type="radio" name="langue-audio" value="ar" data-action="langue-audio" ${langue === "ar" ? "checked" : ""}><span>🇲🇦 Arabe</span></label>
    </div>
    <div class="deux-boutons">
      <button type="button" class="btn-principal" data-action="nouvel-enregistrement">🎙️ Enregistrer</button>
      <button type="button" class="btn-secondaire" data-action="nouveau-lien" data-categorie="histoire">🔗 Un lien</button>
      <button type="button" class="btn-secondaire" data-action="nouveau-texte">✍️ Un texte</button>
    </div>
    <button type="button" class="btn-secondaire" data-action="importer-sons" style="width:100%;margin:-4px 0 14px">📁 Ajouter des sons du téléphone (mp3…)</button>
    <div class="puces">${puces}</div>
    ${liste.length
      ? `<section class="carte liste-sons">${liste.map((a) => htmlAudio(a)).join("")}</section>`
      : `<div class="vide"><div class="grand">🎧</div>Aucun son ici pour l'instant.<br>Enregistrez une histoire lue par vous, écrivez-en le texte, ou ajoutez le lien d'une histoire en ligne.</div>`}`;
};

// =====================================================================
//  EMPLOI DU TEMPS
// =====================================================================
function jourDeLaSemaine(cle) { return ((versDate(cle).getDay() + 6) % 7) + 1; }

function seancesDuJour(cle) {
  const j = jourDeLaSemaine(cle);
  return S.creneaux
    .filter((c) => c.jour === j && c.date_debut <= cle && (!c.date_fin || cle <= c.date_fin))
    .map((c) => ({ creneau: c, date: cle, annulee: S.annules.some((a) => a.creneau_id === c.id && a.date === cle) }));
}

function emojiCreneau(c) {
  if (/ballet|danse/i.test(c.titre)) return "🩰";
  return { atelier: "🧩", loisir: "🎈", activite: "📚" }[c.type] || "📌";
}
function horaire(c) {
  return c.heure_debut ? esc(c.heure_debut) + (c.heure_fin ? " – " + esc(c.heure_fin) : "") : "";
}

function htmlSeance(x) {
  const c = x.creneau;
  return `<div class="item seance ${c.type} ${x.annulee ? "annulee" : ""}" data-action="seance" data-id="${c.id}" data-date="${x.date}">
    <span class="pastille-emoji">${emojiCreneau(c)}</span>
    <div class="item-corps">
      <div class="item-titre">${esc(c.titre)}</div>
      <div class="item-meta">${horaire(c) ? `🕐 ${horaire(c)}` : ""}
        ${x.annulee ? `<span class="chip annule">Annulée</span>` : `<span class="chip ${c.type}">${TYPES_CRENEAU[c.type].court}</span>`}</div>
    </div>
  </div>`;
}

function ficheSeance(id, date) {
  const c = S.creneaux.find((x) => x.id === id);
  if (!c) return;
  const annulation = S.annules.find((a) => a.creneau_id === id && a.date === date);
  const html = `
    <p class="sous-titre">${cap(dateLongue(date))}${horaire(c) ? " · " + horaire(c) : ""}</p>
    ${annulation ? `<p class="chip annule" style="margin-bottom:14px">Séance annulée</p>` : ""}
    <div class="menu-liste">
      <button type="button" data-role="annuler">${annulation ? "↩️ Rétablir cette séance" : "🚫 Annuler cette séance"}</button>
      <button type="button" data-role="journal">📓 Écrire dans le journal</button>
      <button type="button" data-role="modifier">✏️ Modifier (toutes les semaines)</button>
    </div>
    ${c.notes ? `<p class="aide" style="white-space:pre-wrap">${esc(c.notes)}</p>` : ""}`;
  ouvrirFeuille(emojiCreneau(c) + " " + c.titre, html, (f) => {
    $('[data-role="annuler"]', f).addEventListener("click", (ev) => {
      pendant(ev.currentTarget, "…", async () => {
        if (annulation) await db.supprimer("creneaux_annules", annulation.id);
        else await db.ajouter("creneaux_annules", [{ id: nouvelId(), creneau_id: id, date }]);
        await recharger("annules");
        fermerFeuille();
        afficher();
        toast(annulation ? "Séance rétablie" : "Séance annulée pour ce jour");
      });
    });
    $('[data-role="journal"]', f).addEventListener("click", () => formEntree(null, { date, titre: c.titre }));
    $('[data-role="modifier"]', f).addEventListener("click", () => formCreneau(c));
  });
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

VUES.emploi = () => {
  const auj = aujourdhui();
  const actifs = S.creneaux.filter((c) => !c.date_fin || c.date_fin >= auj);
  const jours = JOURS.map((nom, i) => {
    const liste = actifs.filter((c) => c.jour === i + 1).sort((a, b) => (a.heure_debut || "").localeCompare(b.heure_debut || ""));
    if (!liste.length) return "";
    return `<section class="carte jour-emploi"><h3>${nom}</h3>${liste.map((c) => `
      <button type="button" class="creneau ${c.type}" data-action="modifier-creneau" data-id="${c.id}">
        <span class="heure">${horaire(c) || "—"}</span>
        <span class="lib">${emojiCreneau(c)} ${esc(c.titre)}</span>
      </button>`).join("")}</section>`;
  }).join("");
  return `
    <p class="intro">La semaine type de Mariam. Ces séances s'affichent toutes seules chaque semaine dans le calendrier. Pour annuler une séance, touchez-la dans le calendrier.</p>
    ${jours || `<div class="vide"><div class="grand">🗓️</div>Aucune activité régulière pour l'instant.</div>`}
    <button type="button" class="btn-principal" data-action="nouveau-creneau">＋ Ajouter une activité régulière</button>`;
};

function formCreneau(c) {
  const neuf = !c;
  const v = c || { titre: "", type: "atelier", jour: jourDeLaSemaine(S.jour), heure_debut: "", heure_fin: "", date_debut: aujourdhui(), date_fin: null, notes: "" };
  const html = `<form>
    <label class="champ"><span>Nom</span><input name="titre" required value="${esc(v.titre)}" placeholder="Ex. : Ballet"></label>
    <div class="champ"><span>Type</span><div class="segments">
      ${Object.entries(TYPES_CRENEAU).map(([k, t]) => `<label><input type="radio" name="type" value="${k}" ${v.type === k ? "checked" : ""}><span>${t.court}</span></label>`).join("")}
    </div></div>
    <div class="champ"><span>${neuf ? "Jour(s)" : "Jour"}</span><div class="jours-choix">
      ${JOURS.map((nom, i) => `<label><input type="${neuf ? "checkbox" : "radio"}" name="jour" value="${i + 1}" ${!neuf && v.jour === i + 1 ? "checked" : ""}><span>${nom.slice(0, 3)}</span></label>`).join("")}
    </div></div>
    <div class="champ-ligne">
      <label class="champ"><span>Début</span><input type="time" name="heure_debut" value="${esc(v.heure_debut)}"></label>
      <label class="champ"><span>Fin</span><input type="time" name="heure_fin" value="${esc(v.heure_fin)}"></label>
    </div>
    <div class="champ-ligne">
      <label class="champ"><span>À partir du</span><input type="date" name="date_debut" required value="${v.date_debut}"></label>
      <label class="champ"><span>Jusqu'au (facultatif)</span><input type="date" name="date_fin" value="${v.date_fin || ""}"></label>
    </div>
    <label class="champ"><span>Notes (facultatif)</span><textarea name="notes" placeholder="Lieu, affaires à prendre…">${esc(v.notes)}</textarea></label>
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuf ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer cette activité régulière</button>`}
  </form>`;
  ouvrirFeuille(neuf ? "Activité régulière" : "Modifier", html, (f) => {
    const form = $("form", f);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const jours = $$('input[name="jour"]:checked', form).map((x) => Number(x.value));
      if (!jours.length) { toast("Choisis au moins un jour."); return; }
      pendant($('button[type="submit"]', form), "Enregistrement…", async () => {
        const valeurs = {
          titre: form.titre.value.trim(),
          type: form.type.value,
          heure_debut: form.heure_debut.value || "",
          heure_fin: form.heure_fin.value || "",
          date_debut: form.date_debut.value,
          date_fin: form.date_fin.value || null,
          notes: form.notes.value.trim(),
        };
        if (neuf) await db.ajouter("creneaux", jours.map((jour) => ({ id: nouvelId(), ...valeurs, jour })));
        else await db.modifier("creneaux", c.id, { ...valeurs, jour: jours[0] });
        await recharger("creneaux");
        fermerFeuille();
        afficher();
        toast("Enregistré ✓");
      });
    });
    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      // Arrêter plutôt que supprimer : les séances passées restent visibles dans le calendrier
      if (!confirm("Arrêter « " + c.titre + " » à partir d'aujourd'hui ? Les séances passées restent dans le calendrier.")) return;
      pendant(suppr, "…", async () => {
        const hier = plusJours(aujourdhui(), -1);
        if (c.date_debut > hier) await db.supprimer("creneaux", c.id);
        else await db.modifier("creneaux", c.id, { date_fin: hier });
        await recharger("creneaux", "annules");
        fermerFeuille();
        afficher();
      });
    });
  });
}

// =====================================================================
//  BOÎTE À IDÉES
// =====================================================================
function grilleIdees() {
  const q = (S.rechercheIdees || "").toLowerCase().trim();
  const filtre = S.filtreIdees || "a_faire";
  const liste = S.idees
    .filter((i) => filtre === "toutes" || (filtre === "faites") === !!i.fait)
    .filter((i) => !q || [i.titre, i.description, i.domaine, (S.themes.find((t) => t.id === i.theme_id) || {}).titre]
      .some((x) => (x || "").toLowerCase().includes(q)))
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  if (!liste.length) {
    return `<div class="vide"><div class="grand">💡</div>${q ? "Aucune idée ne correspond." : filtre === "faites" ? "Aucune idée faite pour l'instant." : "Pas d'idée ici.<br>Ajoutez des activités repérées sur Instagram, Pinterest, dans un livre…"}</div>`;
  }
  return `<div class="mur">${liste.map((i) => {
    const photo = (i.photos || [])[0];
    const theme = S.themes.find((t) => t.id === i.theme_id);
    return `<button type="button" class="idee ${i.fait ? "faite" : ""}" data-action="idee" data-id="${i.id}">
      ${i.fait ? `<span class="badge-fait">✓ Faite</span>` : ""}
      ${photo && S.photos[photo] ? `<img src="${esc(S.photos[photo])}" alt="" loading="lazy">` : `<div class="idee-sans-photo" style="${theme ? `background:${esc(theme.couleur)}40` : ""}">💡</div>`}
      <div class="idee-texte"><div class="idee-titre">${esc(i.titre)}</div>
      ${i.domaine || theme ? `<div class="idee-meta">${esc(i.domaine || theme.titre)}</div>` : ""}</div>
    </button>`;
  }).join("")}</div>`;
}

VUES.idees = () => {
  const filtre = S.filtreIdees || "a_faire";
  const nbFaites = S.idees.filter((i) => i.fait).length;
  const puces = [["a_faire", `À faire (${S.idees.length - nbFaites})`], ["faites", `Faites (${nbFaites})`], ["toutes", "Toutes"]]
    .map(([k, l]) => `<button type="button" class="puce ${filtre === k ? "actif" : ""}" data-action="filtre-idees" data-filtre="${k}">${l}</button>`).join("");
  return `
  <button type="button" class="btn-principal" data-action="nouvelle-idee">＋ Nouvelle idée</button>
  <input type="search" id="recherche-idees" class="recherche" placeholder="🔍 Chercher une idée (thème, domaine…)" value="${esc(S.rechercheIdees || "")}">
  <div class="puces">${puces}</div>
  <div id="grille-idees">${grilleIdees()}</div>`;
};

document.addEventListener("input", (ev) => {
  if (ev.target.id !== "recherche-idees") return;
  S.rechercheIdees = ev.target.value;
  $("#grille-idees").innerHTML = grilleIdees();
});

function ficheIdee(id) {
  const i = S.idees.find((x) => x.id === id);
  if (!i) return;
  const theme = S.themes.find((t) => t.id === i.theme_id);
  const photos = (i.photos || []).map((c) =>
    `<button type="button" class="ph" data-action="voir-photo" data-chemin="${esc(c)}">${S.photos[c] ? `<img src="${esc(S.photos[c])}" alt="">` : ""}</button>`).join("");
  const html = `
    ${photos ? `<div class="photos" style="margin-bottom:14px">${photos}</div>` : ""}
    ${i.domaine || theme ? `<p style="margin-bottom:10px">${i.domaine ? `<span class="chip">${esc(i.domaine)}</span> ` : ""}${theme ? `<span class="chip" style="background:${esc(theme.couleur)}40;color:var(--texte)">🎨 ${esc(theme.titre)}</span>` : ""}</p>` : ""}
    ${i.description ? `<p class="texte-libre">${esc(i.description)}</p>` : ""}
    ${i.lien ? `<a class="btn-secondaire" href="${esc(i.lien)}" target="_blank" rel="noopener" style="margin:14px 0 0">🔗 Ouvrir le lien</a>` : ""}
    ${i.fait ? `<p class="chip retenu" style="margin-top:14px">✓ Faite${i.date_fait ? " le " + dateCourte(i.date_fait) : ""}</p>` : ""}
    <div style="margin-top:16px;display:grid;gap:8px">
      ${i.fait
        ? `<button type="button" class="btn-secondaire" data-role="fait">↺ Remettre « à faire »</button>`
        : `<button type="button" class="btn-principal" data-role="fait">✓ C'est fait !</button>`}
      <button type="button" class="btn-secondaire" data-role="planifier">📅 Planifier dans le calendrier</button>
      <div class="deux-boutons" style="margin:0">
        <button type="button" class="btn-secondaire" data-role="modifier">✏️ Modifier</button>
        <button type="button" class="btn-secondaire rouge" data-role="supprimer">🗑️ Supprimer</button>
      </div>
    </div>
    ${i.auteur ? `<p class="aide" style="margin-top:12px">Ajoutée par ${esc(i.auteur)}</p>` : ""}`;
  ouvrirFeuille(i.titre, html, (f) => {
    $('[data-role="planifier"]', f).addEventListener("click", () => {
      const description = [i.description, i.lien].filter(Boolean).join("\n");
      formActivite(null, { titre: i.titre, description, theme_id: i.theme_id, date: S.jour });
    });
    $('[data-role="modifier"]', f).addEventListener("click", () => formIdee(i));
    const fait = $('[data-role="fait"]', f);
    fait.addEventListener("click", () => pendant(fait, "Enregistrement…", async () => {
      const devientFaite = !i.fait;
      await db.modifier("idees", i.id, { fait: devientFaite, date_fait: devientFaite ? aujourdhui() : null });
      await recharger("idees");
      fermerFeuille();
      afficher();
      if (devientFaite) toast("Bravo ! Idée faite ✓", {
        label: "Écrire au journal",
        faire: () => formEntree(null, { titre: i.titre, domaine: i.domaine || "", date: aujourdhui() }),
      });
    }));
    const suppr = $('[data-role="supprimer"]', f);
    suppr.addEventListener("click", () => {
      if (!confirm("Supprimer l'idée « " + i.titre + " » ?")) return;
      pendant(suppr, "Suppression…", async () => {
        await db.supprimer("idees", i.id);
        supprimerPhotosRetirees(i.photos, []);
        await recharger("idees");
        fermerFeuille();
        afficher();
        toast("Idée supprimée");
      });
    });
  });
}

function formIdee(i) {
  const neuve = !i;
  const v = i || { titre: "", description: "", domaine: "", theme_id: null, lien: "", photos: [] };
  const html = `<form>
    <label class="champ"><span>Titre</span><input name="titre" required value="${esc(v.titre)}" placeholder="Ex. : Bac sensoriel de riz coloré"></label>
    <div class="champ"><span>Photos</span><div class="photos" data-role="photos"></div></div>
    <label class="champ"><span>Description (facultatif)</span>
      <textarea name="description" placeholder="Matériel, comment faire, âge…">${esc(v.description)}</textarea></label>
    <label class="champ"><span>Domaine (facultatif)</span>
      <input name="domaine" list="liste-domaines" value="${esc(v.domaine)}" placeholder="Ex. : Motricité">${listeDomaines()}</label>
    <label class="champ"><span>Thème (facultatif)</span><select name="theme_id">${optionsThemes(v.theme_id)}</select></label>
    <label class="champ"><span>Lien (facultatif)</span><input name="lien" type="url" value="${esc(v.lien)}" placeholder="https://…"></label>
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuve ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer l'idée</button>`}
  </form>`;
  ouvrirFeuille(neuve ? "Nouvelle idée" : "Modifier l'idée", html, (f) => {
    const form = $("form", f);
    const photos = selecteurPhotos($('[data-role="photos"]', f), v.photos);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const bouton = $('button[type="submit"]', form);
      pendant(bouton, "Enregistrement…", async () => {
        const chemins = await photos.envoyer(bouton);
        const valeurs = {
          titre: form.titre.value.trim(), description: form.description.value.trim(),
          domaine: form.domaine.value.trim(), theme_id: form.theme_id.value || null,
          lien: form.lien.value.trim(), photos: chemins,
        };
        if (neuve) await db.ajouter("idees", [{ id: nouvelId(), ...valeurs, auteur: S.prenom }]);
        else { await db.modifier("idees", i.id, valeurs); supprimerPhotosRetirees(i.photos, chemins); }
        await recharger("idees");
        fermerFeuille();
        S.vue = "idees";
        afficher();
        toast("Idée enregistrée 💡");
      });
    });
    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      if (!confirm("Supprimer cette idée ?")) return;
      pendant(suppr, "Suppression…", async () => {
        await db.supprimer("idees", i.id);
        supprimerPhotosRetirees(i.photos, []);
        await recharger("idees");
        fermerFeuille();
        afficher();
      });
    });
  });
}

// =====================================================================
//  ARABE : carnet de vocabulaire, comptines
// =====================================================================
// "أَحْمَر — rouge" -> { ar: "أَحْمَر", fr: "rouge" }
function lignesVocabulaire(texte) {
  return String(texte || "").split("\n").map((l) => l.trim()).filter(Boolean).map((ligne) => {
    const morceaux = ligne.split(/\s*[—–=:|]\s*|\s+-\s+/).filter(Boolean);
    if (morceaux.length >= 2) {
      const [a, ...reste] = morceaux;
      const b = reste.join(" – ");
      if (ARABE.test(a)) return { ar: a, fr: b };
      if (ARABE.test(b)) return { ar: b, fr: a };
      return { ar: "", fr: ligne };
    }
    return ARABE.test(ligne) ? { ar: ligne, fr: "" } : { ar: "", fr: ligne };
  });
}

const STATUTS_VOCAB = { vu: "Vu en atelier", retenu: "Bien retenu ✓" };

VUES.arabe = () => {
  const fiches = S.vocabulaire.slice().sort((a, b) => b.date.localeCompare(a.date) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
  const comptines = S.audios.filter((a) => a.categorie === "comptine" && !["texte", "sourate", "duaa"].includes(a.ref_type) && langueAudio(a) === "ar")
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  return `
    <button type="button" class="carte lien-vocab" data-action="vue" data-vue="vocab">🖼️ Le vocabulaire en images est dans l'onglet <b>Vocabulaire</b>, en bas. ›</button>
    <div class="titre-section">Notes d'atelier</div>
    ${fiches.map((v) => {
      const mots = lignesVocabulaire(v.mots);
      const apercu = mots.filter((m) => m.ar).slice(0, 4).map((m) => esc(m.ar)).join(" · ");
      return `<button type="button" class="carte fiche-vocab" data-action="fiche-vocab" data-id="${v.id}">
        <div class="fiche-tete"><span class="fiche-titre">${esc(v.titre)}</span><span class="chip ${v.statut === "retenu" ? "retenu" : ""}">${STATUTS_VOCAB[v.statut]}</span></div>
        ${apercu ? `<div class="ar apercu" lang="ar" dir="rtl">${apercu}</div>` : ""}
        <div class="aide">${mots.length} mot${mots.length > 1 ? "s" : ""} · ${dateCourte(v.date)}</div>
      </button>`;
    }).join("") || `<div class="vide" style="padding:16px">Notez ici les mots vus en atelier, avec une photo de la fiche de la maîtresse.</div>`}
    <button type="button" class="btn-principal" data-action="nouvelle-fiche-vocab">＋ Nouvelle note d'atelier</button>

    <div class="titre-section">Comptines</div>
    ${comptines.length ? `<section class="carte liste-sons">${comptines.map((a) => htmlAudio(a, { sansCategorie: true })).join("")}</section>` : ""}
    <div class="deux-boutons">
      <button type="button" class="btn-secondaire" data-action="nouvel-enregistrement" data-categorie="comptine" data-langue="ar">🎙️ Enregistrer</button>
      <button type="button" class="btn-secondaire" data-action="nouveau-lien" data-categorie="comptine" data-langue="ar">🔗 Un lien</button>
    </div>
    <button type="button" class="btn-secondaire" data-action="importer-sons" data-langue="ar" style="width:100%;margin-top:8px">📁 Ajouter des sons du téléphone</button>

    <div class="titre-section">Lettres</div>
    <button type="button" class="carte ligne-lien" data-action="vue" data-vue="competences">
      <span>Le suivi des lettres arabes est dans <b>Compétences</b></span><span class="fleche">›</span>
    </button>`;
};

function ficheVocabulaire(id) {
  const v = S.vocabulaire.find((x) => x.id === id);
  if (!v) return;
  const mots = lignesVocabulaire(v.mots);
  const enregistrementDuMot = (m) => S.audios.find((a) => a.ref_type === "mot" && a.ref_id === v.id + ":" + m.ar);
  const photos = (v.photos || []).map((c) =>
    `<button type="button" class="ph" data-action="voir-photo" data-chemin="${esc(c)}">${S.photos[c] ? `<img src="${esc(S.photos[c])}" alt="">` : ""}</button>`).join("");
  const html = `
    <div class="segments" style="margin-bottom:14px">
      ${Object.entries(STATUTS_VOCAB).map(([k, l]) => `<label><input type="radio" name="statut" value="${k}" ${v.statut === k ? "checked" : ""}><span>${l}</span></label>`).join("")}
    </div>
    <section class="carte mots">${mots.map((m, i) => {
      const enr = m.ar && enregistrementDuMot(m);
      return `<div class="mot">
        <div class="mot-textes">${m.ar ? `<div class="ar mot-ar" lang="ar" dir="rtl">${esc(m.ar)}</div>` : ""}${m.fr ? `<div class="mot-fr">${esc(m.fr)}</div>` : ""}</div>
        ${m.ar ? `<button type="button" class="btn-rond ${enr ? "voix-perso" : ""}" data-role="ecouter" data-i="${i}" aria-label="Écouter">🔊</button>
        <button type="button" class="btn-rond discret" data-role="enregistrer" data-i="${i}" aria-label="Enregistrer la prononciation">🎙️</button>` : ""}
      </div>`;
    }).join("") || `<p class="aide">Aucun mot pour l'instant.</p>`}</section>
    <p class="aide">🔊 lit le mot ${mots.some((m) => m.ar && enregistrementDuMot(m)) ? "(en vert : votre enregistrement, sinon la voix du téléphone)" : "avec la voix du téléphone"}. 🎙️ pour enregistrer la vraie prononciation.</p>
    ${photos ? `<div class="photos" style="margin-top:14px">${photos}</div>` : ""}
    <button type="button" class="btn-secondaire" data-role="modifier" style="margin-top:16px">✏️ Modifier la fiche</button>`;

  ouvrirFeuille(v.titre, html, (f) => {
    $$('input[name="statut"]', f).forEach((r) => r.addEventListener("change", async () => {
      try {
        await db.modifier("vocabulaire", v.id, { statut: r.value });
        await recharger("vocabulaire");
        afficher();
        (r.value === "retenu") ? feterReussite() : toast("Enregistré ✓");
      } catch (e) { erreur(e); }
    }));
    f.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-role]");
      if (!b || !b.dataset.i) return;
      const m = mots[Number(b.dataset.i)];
      if (b.dataset.role === "ecouter") {
        const enr = enregistrementDuMot(m);
        if (enr && S.sons[enr.chemin]) jouer("mot-" + enr.id, m.ar, [S.sons[enr.chemin]]);
        else direArabe(m.ar);
      }
      if (b.dataset.role === "enregistrer") {
        formEnregistrement({
          titre: m.ar + (m.fr ? " (" + m.fr + ")" : ""), categorie: "prononciation",
          ref_type: "mot", ref_id: v.id + ":" + m.ar, champs: false, remplacer: true,
          apres: () => ficheVocabulaire(v.id),
        });
      }
    });
    $('[data-role="modifier"]', f).addEventListener("click", () => formVocabulaire(v));
  });
}

function formVocabulaire(v) {
  const neuve = !v;
  const x = v || { titre: "", date: aujourdhui(), mots: "", statut: "vu", photos: [] };
  const html = `<form>
    <label class="champ"><span>Thème de la fiche</span><input name="titre" required value="${esc(x.titre)}" placeholder="Ex. : Les couleurs"></label>
    <label class="champ"><span>Date de l'atelier</span><input type="date" name="date" required value="${x.date}"></label>
    <label class="champ"><span>Les mots : un par ligne, « mot arabe — traduction »</span>
      <textarea name="mots" class="ar saisie-mots" dir="auto" rows="8" placeholder="أَحْمَر — rouge&#10;أَزْرَق — bleu">${esc(x.mots)}</textarea></label>
    <p class="aide" style="margin:-6px 0 14px">Astuce harakat : sur le clavier arabe, un appui long sur une lettre propose les voyelles (ـَ ـِ ـُ ـْ).</p>
    <div class="champ"><span>Où en est-elle ?</span><div class="segments">
      ${Object.entries(STATUTS_VOCAB).map(([k, l]) => `<label><input type="radio" name="statut" value="${k}" ${x.statut === k ? "checked" : ""}><span>${l}</span></label>`).join("")}
    </div></div>
    <div class="champ"><span>Photos (fiche de la maîtresse, son travail…)</span><div class="photos" data-role="photos"></div></div>
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuve ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer la fiche</button>`}
  </form>`;
  ouvrirFeuille(neuve ? "Nouvelle fiche" : "Modifier la fiche", html, (f) => {
    const form = $("form", f);
    const photos = selecteurPhotos($('[data-role="photos"]', f), x.photos);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const bouton = $('button[type="submit"]', form);
      pendant(bouton, "Enregistrement…", async () => {
        const chemins = await photos.envoyer(bouton);
        const valeurs = {
          titre: form.titre.value.trim(), date: form.date.value,
          mots: form.mots.value.split("\n").map((l) => l.trim()).filter(Boolean).join("\n"),
          statut: form.statut.value, photos: chemins,
        };
        let id = v && v.id;
        if (neuve) { id = nouvelId(); await db.ajouter("vocabulaire", [{ id, ...valeurs, auteur: S.prenom }]); }
        else { await db.modifier("vocabulaire", v.id, valeurs); supprimerPhotosRetirees(v.photos, chemins); }
        await recharger("vocabulaire");
        S.vue = "arabe";
        afficher();
        ficheVocabulaire(id);
      });
    });
    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      if (!confirm("Supprimer cette fiche, ses photos et ses enregistrements ?")) return;
      pendant(suppr, "Suppression…", async () => {
        await db.supprimer("vocabulaire", v.id);
        supprimerPhotosRetirees(v.photos, []);
        for (const a of S.audios.filter((a) => a.ref_type === "mot" && a.ref_id.startsWith(v.id + ":"))) await db.supprimer("audios", a.id);
        const fichiers = S.audios.filter((a) => a.ref_type === "mot" && a.ref_id.startsWith(v.id + ":")).map((a) => a.chemin).filter(Boolean);
        if (fichiers.length) db.supprimerFichiers("audios", fichiers).catch(console.error);
        await recharger("vocabulaire", "audios");
        fermerFeuille();
        afficher();
      });
    });
  });
}

// =====================================================================
//  CORAN ET DUAA
// =====================================================================
function souratesTriees() {
  // Al-Fatiha d'abord, puis dans l'ordre d'apprentissage : An-Nas -> An-Naba'
  return S.sourates.slice().sort((a, b) => (a.id === 1 ? -1 : b.id === 1 ? 1 : b.id - a.id));
}

VUES.coran = () => {
  const onglet = S.ongletCoran || "sourates";
  const elements = onglet === "sourates" ? S.sourates : S.duaa;
  const compte = { en_cours: 0, a_confirmer: 0, acquis: 0 };
  elements.forEach((e) => { if (e.niveau) compte[e.niveau]++; });

  const resume = `<div class="resume">${ORDRE_NIVEAUX.map((n) => `
    <div class="bloc" style="--c:${NIVEAUX[n].couleur}"><div class="nb">${compte[n]}</div><div class="lib">${NIVEAUX[n].label}</div></div>`).join("")}</div>`;

  let liste;
  if (onglet === "sourates") {
    liste = souratesTriees().map((s) => `
      <div class="ligne-coran">
        <button type="button" class="btn-rond" data-action="ecouter-sourate" data-id="${s.id}" data-lecture="sourate-${s.id}" aria-label="Écouter ${esc(s.nom)}">▶</button>
        <button type="button" class="ligne-coran-corps" data-action="sourate" data-id="${s.id}">
          <span class="numero">${s.id}</span>
          <span class="noms"><span class="nom">${esc(s.nom)}</span><span class="ar" lang="ar">${esc(s.nom_ar)}</span></span>
          ${niveauPastille(s.niveau)}
        </button>
      </div>`).join("");
  } else {
    liste = S.duaa.slice().sort((a, b) => a.ordre - b.ordre).map((d) => `
      <div class="ligne-coran">
        <button type="button" class="ligne-coran-corps" data-action="duaa" data-id="${d.id}">
          <span class="noms"><span class="nom">${esc(d.titre)}</span><span class="ar extrait" lang="ar" dir="rtl">${esc(d.texte_ar)}</span></span>
          ${niveauPastille(d.niveau)}
        </button>
      </div>`).join("");
  }
  const vide = !elements.length
    ? `<div class="vide"><div class="grand">📖</div>${S.v2Manquante ? "La base de données doit d'abord être mise à jour." : "Rien pour l'instant."}</div>`
    : "";

  return `
    <div class="segments onglets-internes">
      <label><input type="radio" name="onglet-coran" value="sourates" data-action="onglet-coran" ${onglet === "sourates" ? "checked" : ""}><span>Sourates</span></label>
      <label><input type="radio" name="onglet-coran" value="duaa" data-action="onglet-coran" ${onglet === "duaa" ? "checked" : ""}><span>Duaa</span></label>
    </div>
    ${resume}
    ${vide || `<section class="carte liste-coran">${liste}</section>`}
    ${onglet === "sourates" ? `<p class="aide centre">Récitations de Mishary Al-Afasy</p>` : `<button type="button" class="btn-secondaire" data-action="nouvelle-duaa">＋ Ajouter une duaa</button>`}`;
};

// Boutons de niveau (avec "pas commencé") qui enregistrent tout de suite
function htmlChoixNiveau(niveau) {
  return `<div class="choix-niveaux">
    ${ORDRE_NIVEAUX.map((n) => `<button type="button" data-role="niveau" data-niveau="${n}" style="--c:${NIVEAUX[n].couleur}" class="${n === niveau ? "actif" : ""}"><span class="rond"></span>${NIVEAUX[n].label}</button>`).join("")}
    ${niveau ? `<button type="button" class="pas-commence" data-role="niveau" data-niveau="">Remettre à « pas commencé »</button>` : ""}
  </div>`;
}

function brancherNiveau(f, table, element, rouvrir) {
  const choix = $('[data-role="valide-par"]', f);
  // Changer seulement « validé par » : enregistré tout de suite si un niveau est déjà choisi
  if (choix) choix.addEventListener("change", async () => {
    retenirValideur(choix.value);
    if (!element.niveau) return;
    try {
      await db.modifier(table, element.id, { valide_par: choix.value });
      await recharger(table === "sourates" ? "sourates" : "duaa");
      afficher();
      rouvrir();
      toast("Enregistré ✓");
    } catch (e) { erreur(e); }
  });
  $$('[data-role="niveau"]', f).forEach((b) => b.addEventListener("click", async () => {
    const niveau = b.dataset.niveau || null;
    if (niveau === element.niveau) return;
    const validePar = niveau && choix ? choix.value : "";
    retenirValideur(validePar);
    try {
      const changements = { niveau, date_niveau: niveau ? aujourdhui() : null, valide_par: validePar };
      try {
        await db.modifier(table, element.id, changements);
      } catch (e) {
        // base pas encore mise à jour (supabase/v5.sql) : on enregistre au moins le niveau
        if (!/valide_par/.test(messageErreur(e))) throw e;
        delete changements.valide_par;
        await db.modifier(table, element.id, changements);
      }
      await recharger(table === "sourates" ? "sourates" : "duaa");
      afficher();
      rouvrir();
      (niveau === "acquis") ? feterReussite() : toast("Enregistré ✓");
    } catch (e) { erreur(e); }
  }));
}

function htmlRecitations(refType, refId) {
  const liste = audiosLies(refType, refId).filter((a) => a.categorie !== "prononciation");
  return liste.length
    ? `<section class="carte liste-sons">${liste.map((a) => htmlAudio(a, { sansCategorie: true })).join("")}</section>`
    : `<p class="aide">Pas encore d'enregistrement.</p>`;
}

function ficheSourate(id) {
  const s = S.sourates.find((x) => x.id === Number(id));
  if (!s) return;
  const html = `
    <div class="ar grand-ar" lang="ar">سورة ${esc(s.nom_ar)}</div>
    <p class="sous-titre centre">Sourate n° ${s.id} · ${s.versets} versets</p>
    <div class="deux-boutons">
      <button type="button" class="btn-principal" data-action="ecouter-sourate" data-id="${s.id}" data-lecture="sourate-${s.id}">▶ Écouter</button>
      <button type="button" class="btn-secondaire ${LECTEUR.boucle ? "actif" : ""}" data-role="boucle">🔁 En boucle${LECTEUR.boucle ? " ✓" : ""}</button>
    </div>
    <div class="titre-section">Niveau${s.date_niveau ? ` <span class="depuis">depuis le ${dateCourte(s.date_niveau)}${s.valide_par ? " · " + esc(s.valide_par) : ""}</span>` : ""}</div>
    ${htmlValidePar(s.valide_par)}
    ${htmlChoixNiveau(s.niveau)}
    <div class="titre-section">Ses récitations</div>
    ${htmlRecitations("sourate", s.id)}
    <button type="button" class="btn-secondaire" data-role="enregistrer">🎙️ Enregistrer Mariam</button>`;
  ouvrirFeuille(s.nom, html, (f) => {
    brancherNiveau(f, "sourates", s, () => ficheSourate(s.id));
    $('[data-role="boucle"]', f).addEventListener("click", () => {
      LECTEUR.boucle = !LECTEUR.boucle;
      if (LECTEUR.audio) LECTEUR.audio.loop = LECTEUR.boucle;
      majLecteur();
      ficheSourate(s.id);
    });
    $('[data-role="enregistrer"]', f).addEventListener("click", () => formEnregistrement({
      titre: "Mariam récite " + s.nom, categorie: "recitation", ref_type: "sourate", ref_id: String(s.id),
      champs: false, apres: () => ficheSourate(s.id),
    }));
    majLecteur();
  });
}

function ficheDuaa(id) {
  const d = S.duaa.find((x) => x.id === id);
  if (!d) return;
  const modeles = audiosLies("duaa", d.id).filter((a) => a.categorie === "prononciation");
  const html = `
    <div class="ar texte-duaa" lang="ar" dir="rtl">${esc(d.texte_ar)}</div>
    ${d.traduction ? `<p class="traduction">${esc(d.traduction)}</p>` : ""}
    <div class="deux-boutons">
      ${modeles.length
        ? `<button type="button" class="btn-principal" data-action="jouer-audio" data-id="${modeles[0].id}" data-lecture="audio-${modeles[0].id}">▶ Écouter (votre voix)</button>`
        : `<button type="button" class="btn-principal" data-role="voix">🔊 Écouter</button>`}
      <button type="button" class="btn-secondaire" data-role="modele">🎙️ ${modeles.length ? "Refaire" : "Enregistrer"} votre voix</button>
    </div>
    ${modeles.length ? `<button type="button" class="lien-discret" data-role="voix">ou écouter la voix automatique du téléphone</button>` : ""}
    <div class="titre-section">Niveau${d.date_niveau ? ` <span class="depuis">depuis le ${dateCourte(d.date_niveau)}${d.valide_par ? " · " + esc(d.valide_par) : ""}</span>` : ""}</div>
    ${htmlValidePar(d.valide_par)}
    ${htmlChoixNiveau(d.niveau)}
    <div class="titre-section">Ses récitations</div>
    ${htmlRecitations("duaa", d.id)}
    <button type="button" class="btn-secondaire" data-role="enregistrer">🎙️ Enregistrer Mariam</button>
    <details class="modifier"><summary>Modifier ou supprimer la duaa</summary>
      <div data-role="edition"></div>
    </details>`;
  ouvrirFeuille(d.titre, html, (f) => {
    brancherNiveau(f, "duaa", d, () => ficheDuaa(d.id));
    $$('[data-role="voix"]', f).forEach((b) => b.addEventListener("click", () => direArabe(d.texte_ar)));
    $('[data-role="modele"]', f).addEventListener("click", () => formEnregistrement({
      titre: d.titre + " (votre voix)", categorie: "prononciation", ref_type: "duaa", ref_id: d.id,
      champs: false, remplacer: true, apres: () => ficheDuaa(d.id),
    }));
    $('[data-role="enregistrer"]', f).addEventListener("click", () => formEnregistrement({
      titre: "Mariam récite : " + d.titre.toLowerCase(), categorie: "recitation", ref_type: "duaa", ref_id: d.id,
      champs: false, apres: () => ficheDuaa(d.id),
    }));
    $('[data-role="edition"]', f).innerHTML = htmlFormDuaa(d);
    brancherFormDuaa($('[data-role="edition"] form', f), d);
    majLecteur();
  });
}

function htmlFormDuaa(d) {
  return `<form>
    <label class="champ"><span>Titre</span><input name="titre" required value="${esc(d ? d.titre : "")}" placeholder="Ex. : En se regardant dans le miroir"></label>
    <label class="champ"><span>Texte en arabe (avec harakat)</span><textarea name="texte_ar" class="ar" dir="rtl" lang="ar" required>${esc(d ? d.texte_ar : "")}</textarea></label>
    <label class="champ"><span>Traduction (facultatif)</span><textarea name="traduction">${esc(d ? d.traduction : "")}</textarea></label>
    <button type="submit" class="btn-${d ? "secondaire" : "principal"}">Enregistrer</button>
    ${d ? `<button type="button" class="btn-danger" data-role="supprimer-duaa">Supprimer la duaa</button>` : ""}
  </form>`;
}

function brancherFormDuaa(form, d) {
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    pendant($('button[type="submit"]', form), "Enregistrement…", async () => {
      const valeurs = { titre: form.titre.value.trim(), texte_ar: form.texte_ar.value.trim(), traduction: form.traduction.value.trim() };
      if (d) await db.modifier("duaa", d.id, valeurs);
      else await db.ajouter("duaa", [{ id: nouvelId(), ...valeurs, niveau: null, date_niveau: null, ordre: S.duaa.reduce((m, x) => Math.max(m, x.ordre), 0) + 1 }]);
      await recharger("duaa");
      fermerFeuille();
      afficher();
      toast("Duaa enregistrée ✓");
    });
  });
  const suppr = $('[data-role="supprimer-duaa"]', form);
  if (suppr) suppr.addEventListener("click", () => {
    if (!confirm("Supprimer cette duaa ?")) return;
    pendant(suppr, "Suppression…", async () => {
      await db.supprimer("duaa", d.id);
      await recharger("duaa");
      fermerFeuille();
      afficher();
    });
  });
}

// =====================================================================
//  PLUS : les autres parties et les réglages
// =====================================================================
VUES.plus = () => {
  const auj = aujourdhui();
  const nbCreneaux = S.creneaux.filter((c) => !c.date_fin || c.date_fin >= auj).length;
  const nbSons = S.audios.filter((a) => a.categorie !== "prononciation" && !["sourate", "duaa"].includes(a.ref_type)).length;
  const nbSourates = S.sourates.filter((x) => x.niveau === "acquis").length;
  const cartes = [
    ["emploi", "🗓️", "Emploi du temps", nbCreneaux ? `${nbCreneaux} activité${nbCreneaux > 1 ? "s" : ""} par semaine` : "Ballet, ateliers…"],
    ["idees", "💡", "Boîte à idées", S.idees.length ? `${S.idees.length} idée${S.idees.length > 1 ? "s" : ""}` : "Le mini Pinterest"],
    ["coran", "📖", "Coran et duaa", nbSourates ? `${nbSourates} sourate${nbSourates > 1 ? "s" : ""} acquise${nbSourates > 1 ? "s" : ""}` : "Sourates, duaa"],
    ["arabe", "🌙", "Arabe", "Comptines, lettres, notes"],
    ["audio", "🎧", "Audio", nbSons ? `${nbSons} son${nbSons > 1 ? "s" : ""}` : "Histoires, enregistrements"],
  ];
  return `
    <div class="grille-plus">
      ${cartes.map(([vue, emoji, titre, sous]) => `
        <button type="button" class="carte-plus" data-action="vue" data-vue="${vue}">
          <span class="emoji">${emoji}</span><span class="titre">${titre}</span><span class="sous">${sous}</span>
        </button>`).join("")}
      <button type="button" class="carte-plus" data-action="themes">
        <span class="emoji">🎨</span><span class="titre">Thèmes</span><span class="sous">${S.themes.length ? S.themes.length + " thème" + (S.themes.length > 1 ? "s" : "") : "Un toutes les 2 semaines"}</span>
      </button>
    </div>
    <div class="titre-section">Réglages</div>
    <div class="menu-liste">
      <button type="button" data-action="actualiser">🔄 Actualiser</button>
      <button type="button" data-action="couleurs">🎨 Couleurs de l'appli</button>
      <button type="button" data-action="tester-son">🔊 Tester le son</button>
      <button type="button" data-action="prenom">👤 Mon prénom${S.prenom ? " : " + esc(S.prenom) : ""}</button>
      ${MODE_DEMO ? "" : `<button type="button" data-action="deconnexion">🚪 Se déconnecter</button>`}
      <div class="petit">Mariam École · version 12.2${MODE_DEMO ? " · mode démo" : ""}</div>
      <div class="petit"><a href="images/vocab-photos/credits.html" target="_blank" rel="noopener">Crédits des photos</a></div>
    </div>`;
};

// =====================================================================
//  MODE DÉMO : données de départ de la version 2
// =====================================================================
async function remplirDemoV2() {
  localStorage.setItem("marilou-demo-v2", "1");
  const auj = aujourdhui();
  await db.ajouter("creneaux", window.CRENEAUX_DEPART.map(([titre, type, jour, heure_debut, heure_fin]) =>
    ({ id: nouvelId(), titre, type, jour, heure_debut, heure_fin, date_debut: auj, date_fin: null, notes: "" })));
  await db.ajouter("sourates", window.SOURATES.map(([id, nom, nom_ar, versets]) => {
    const connue = window.SOURATES_CONNUES.includes(id);
    return { id, nom, nom_ar, versets, niveau: connue ? "a_confirmer" : null, date_niveau: connue ? auj : null };
  }));
  await db.ajouter("duaa", window.DUAA.map(([titre, texte_ar, traduction, niveau], i) =>
    ({ id: nouvelId(), titre, texte_ar, traduction, niveau, date_niveau: niveau ? auj : null, ordre: i + 1 })));
}

// =====================================================================
//  COULEURS DE L'APPLI (réglage propre à chaque téléphone)
// =====================================================================
const COULEURS_APPLI = [
  ["Vert sauge", "#3d7a6a", "#e3efeb"],
  ["Turquoise",  "#14808f", "#dcf0f2"],
  ["Bleu",       "#3a6ea5", "#e2ecf6"],
  ["Bleu nuit",  "#2f4a6d", "#e3e8ef"],
  ["Violet",     "#7656bd", "#ece6f8"],
  ["Rose",       "#c0527d", "#fae5ee"],
  ["Corail",     "#cc5f47", "#fbe7e1"],
  ["Moutarde",   "#9c720c", "#f6eed7"],
];
const FONDS_APPLI = [
  ["Crème",      "#faf6f0"],
  ["Blanc",      "#f5f6f8"],
  ["Rose pâle",  "#fcf3f5"],
  ["Bleu pâle",  "#f2f6fa"],
  ["Vert pâle",  "#f3f7f2"],
];

function appliquerCouleurs() {
  let choix = {};
  try { choix = JSON.parse(localStorage.getItem("marilou-couleurs")) || {}; } catch (e) { /* réglage illisible : couleurs de base */ }
  const c = COULEURS_APPLI.find((x) => x[1] === choix.principal) || COULEURS_APPLI[0];
  const f = FONDS_APPLI.find((x) => x[1] === choix.fond) || FONDS_APPLI[0];
  const r = document.documentElement.style;
  r.setProperty("--principal", c[1]);
  r.setProperty("--principal-pale", c[2]);
  r.setProperty("--fond", f[1]);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", f[1]);
  return { principal: c[1], fond: f[1] };
}
appliquerCouleurs();

function formCouleurs() {
  const actuel = appliquerCouleurs();
  const html = `
    <div class="champ"><span>Couleur principale</span><div class="couleurs couleurs-appli">
      ${COULEURS_APPLI.map(([nom, c]) => `<label title="${nom}"><input type="radio" name="principal" value="${c}" ${c === actuel.principal ? "checked" : ""}><span style="background:${c}"></span><em>${nom}</em></label>`).join("")}
    </div></div>
    <div class="champ"><span>Fond</span><div class="couleurs couleurs-appli">
      ${FONDS_APPLI.map(([nom, c]) => `<label title="${nom}"><input type="radio" name="fond" value="${c}" ${c === actuel.fond ? "checked" : ""}><span style="background:${c}"></span><em>${nom}</em></label>`).join("")}
    </div></div>
    <div class="carte apercu-couleurs">
      <button type="button" class="btn-principal" tabindex="-1">Bouton principal</button>
      <div class="deux-boutons" style="margin:10px 0 0"><span class="btn-secondaire">Secondaire</span><span class="chip" style="align-self:center">Étiquette</span></div>
    </div>
    <p class="aide">Le choix se fait sur chaque téléphone : chacun peut avoir ses couleurs.</p>
    <button type="button" class="btn-secondaire" data-role="defaut" style="margin-top:12px">Remettre les couleurs de départ</button>`;
  ouvrirFeuille("Couleurs de l'appli", html, (f) => {
    f.addEventListener("change", () => {
      const principal = ($('input[name="principal"]:checked', f) || {}).value;
      const fond = ($('input[name="fond"]:checked', f) || {}).value;
      localStorage.setItem("marilou-couleurs", JSON.stringify({ principal, fond }));
      appliquerCouleurs();
    });
    $('[data-role="defaut"]', f).addEventListener("click", () => {
      localStorage.removeItem("marilou-couleurs");
      appliquerCouleurs();
      formCouleurs();
    });
  });
}

// Mode démo : contenu de la version 4
async function remplirDemoV4() {
  localStorage.setItem("marilou-demo-v4", "1");
  await db.ajouter("idees", window.IDEES_DEPART.map(([domaine, titre, description]) =>
    ({ id: nouvelId(), domaine, titre, description, theme_id: null, lien: "", photos: [], auteur: "" })));
  await db.ajouter("competences", window.COMPETENCES_MS.map(([domaine, intitule, source]) =>
    ({ id: nouvelId(), domaine, intitule, niveau: null, source })));
  await db.ajouter("audios", window.TEXTES_DEPART.map(([categorie, titre, texte]) =>
    ({ id: nouvelId(), categorie, titre, texte, chemin: "", lien: "", ref_type: "", ref_id: "", theme_id: null, date: aujourdhui(), auteur: "" })));
}

// =====================================================================
//  ACTIONS de la version 2
// =====================================================================
Object.assign(ACTIONS, {
  // Lecteur
  "lecture-pause": () => { if (LECTEUR.audio) { if (LECTEUR.audio.paused) LECTEUR.audio.play(); else LECTEUR.audio.pause(); } },
  "lecture-stop": () => arreterLecture(),
  "lecture-boucle": () => { LECTEUR.boucle = !LECTEUR.boucle; if (LECTEUR.audio) LECTEUR.audio.loop = LECTEUR.boucle; majLecteur(); },
  "jouer-audio": (el) => {
    const a = S.audios.find((x) => x.id === el.dataset.id);
    if (!a) return;
    if (!S.sons[a.chemin]) { toast("Son introuvable. Actualise l'appli."); return; }
    jouer("audio-" + a.id, a.titre, [S.sons[a.chemin]]);
  },

  // Audio
  "langue-audio": (el) => { S.langueAudio = el.value; afficher(); },
  "filtre-audio": (el) => { S.filtreAudio = el.dataset.filtre; afficher(); },
  "nouvel-enregistrement": (el) => formEnregistrement({ categorie: el.dataset.categorie || (S.filtreAudio && S.filtreAudio !== "tous" ? S.filtreAudio : "histoire"), langue: el.dataset.langue }),
  "nouveau-lien": (el) => formLienAudio(el.dataset.categorie || "histoire", el.dataset.langue),
  "modifier-audio": (el) => formModifierAudio(S.audios.find((x) => x.id === el.dataset.id)),
  "lire-texte": (el) => ficheTexte(el.dataset.id),
  "nouveau-texte": () => formTexte(null),
  "importer-sons": (el) => formImporterSons(el.dataset.langue),
  "supprimer-audio": async (el) => {
    const a = S.audios.find((x) => x.id === el.dataset.id);
    if (!a) return;
    const lies = estUnTexte(a) ? audiosLies("texte", a.id) : [];
    const question = lies.length
      ? `Supprimer « ${a.titre} » ET ses ${lies.length} enregistrement${lies.length > 1 ? "s" : ""} ?\n\nPour garder le texte et enlever seulement un enregistrement, utilisez plutôt la 🗑️ de l'enregistrement.`
      : estUnTexte(a) ? `Supprimer le texte « ${a.titre} » ?`
      : a.ref_type === "texte" ? `Supprimer cet enregistrement ?\n\nLe texte de la comptine reste dans l'appli.`
      : `Supprimer « ${a.titre || "ce son"} » ?`;
    if (!confirm(question)) return;
    el.disabled = true;
    if (estUnTexte(a)) for (const l of audiosLies("texte", a.id)) await supprimerAudio(l);
    await supprimerAudio(a);
    afficher();
    toast("Supprimé ✓");
  },

  // Emploi du temps
  seance: (el) => ficheSeance(el.dataset.id, el.dataset.date),
  "nouveau-creneau": () => formCreneau(null),
  "modifier-creneau": (el) => formCreneau(S.creneaux.find((c) => c.id === el.dataset.id)),

  // Idées
  "nouvelle-idee": () => formIdee(null),
  couleurs: () => formCouleurs(),
  "filtre-idees": (el) => { S.filtreIdees = el.dataset.filtre; afficher(); },
  idee: (el) => ficheIdee(el.dataset.id),

  // Arabe
  "nouvelle-fiche-vocab": () => formVocabulaire(null),
  "fiche-vocab": (el) => ficheVocabulaire(el.dataset.id),

  // Coran et duaa
  "onglet-coran": (el) => { S.ongletCoran = el.value; afficher(); },
  "ecouter-sourate": (el) => {
    const s = S.sourates.find((x) => x.id === Number(el.dataset.id));
    if (s) jouer("sourate-" + s.id, "Sourate " + s.nom + " · Al-Afasy", sourcesSourate(s.id));
  },
  sourate: (el) => ficheSourate(el.dataset.id),
  duaa: (el) => ficheDuaa(el.dataset.id),
  "nouvelle-duaa": () => {
    ouvrirFeuille("Nouvelle duaa", htmlFormDuaa(null), (f) => brancherFormDuaa($("form", f), null));
  },
});

// =====================================================================
//  Tester le son : pour comprendre pourquoi un téléphone reste muet
// =====================================================================
function testerSon() {
  const html = `
    <p class="aide" style="margin-bottom:12px">Touchez les 3 boutons l'un après l'autre, puis faites une capture d'écran de cette page.</p>
    <div class="menu-liste" style="margin-bottom:14px">
      <button type="button" data-role="bip">1. 🔔 Un bip</button>
      <button type="button" data-role="fr">2. 🇫🇷 Voix française</button>
      <button type="button" data-role="ar">3. 🌙 Voix arabe</button>
    </div>
    <pre class="diag" data-role="diag"></pre>`;
  ouvrirFeuille("Tester le son", html, (f) => {
    const diag = $('[data-role="diag"]', f);
    const resultats = [];
    function maj() {
      const ok = "speechSynthesis" in window;
      const voix = ok ? speechSynthesis.getVoices() : [];
      const ar = voix.filter((v) => (v.lang || "").toLowerCase().replace("_", "-").startsWith("ar"));
      const fr = voix.filter((v) => (v.lang || "").toLowerCase().startsWith("fr"));
      diag.textContent = [
        "Version : 12.2",
        "Navigateur : " + navigator.userAgent.replace(/^Mozilla\/5\.0 /, "").slice(0, 120),
        "Appli installée : " + (matchMedia("(display-mode: standalone)").matches ? "oui" : "non"),
        "Synthèse vocale : " + (ok ? "oui" : "NON"),
        "Voix : " + voix.length + " (arabe : " + ar.length + ", français : " + fr.length + ")",
        "Voix arabes : " + (ar.map((v) => v.name + " [" + v.lang + "]" + (v.localService ? "" : " (en ligne)")).join(", ") || "aucune"),
        "État : " + (ok ? (speechSynthesis.speaking ? "parle " : "") + (speechSynthesis.pending ? "en attente " : "") + (speechSynthesis.paused ? "EN PAUSE" : "prêt") : "-"),
        "Dernière erreur : " + (window.ERREUR_SON || "aucune"),
        ...resultats,
      ].join("\n");
    }
    maj();
    if ("speechSynthesis" in window) speechSynthesis.addEventListener("voiceschanged", maj);
    f.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-role]");
      if (!b) return;
      if (b.dataset.role === "bip") {
        try {
          const ac = new (window.AudioContext || window.webkitAudioContext)();
          const o = ac.createOscillator(), g = ac.createGain();
          o.frequency.value = 880; g.gain.value = 0.2; o.connect(g).connect(ac.destination);
          o.start(); o.stop(ac.currentTime + 0.4);
          setTimeout(() => ac.close(), 800);
          resultats.push("Bip : joué (état " + ac.state + ")");
        } catch (e) { resultats.push("Bip : ERREUR " + e.message); }
      }
      if (b.dataset.role === "fr" || b.dataset.role === "ar") {
        const langue = b.dataset.role;
        const u = new SpeechSynthesisUtterance(langue === "fr" ? "Bonjour Mariam" : "مَرْحَبًا مَرْيَم");
        u.lang = langue === "fr" ? "fr-FR" : "ar-SA";
        const v = speechSynthesis.getVoices().find((x) => (x.lang || "").toLowerCase().replace("_", "-").startsWith(langue));
        if (v) u.voice = v;
        const nom = langue === "fr" ? "Voix française" : "Voix arabe";
        u.onstart = () => { resultats.push(nom + " : a commencé ✓"); maj(); };
        u.onend = () => { resultats.push(nom + " : terminée"); maj(); };
        u.onerror = (e) => { resultats.push(nom + " : ERREUR " + e.error); maj(); };
        PAROLE = u;
        speechSynthesis.cancel();
        speechSynthesis.resume();
        speechSynthesis.speak(u);
        resultats.push(nom + " : demandée" + (v ? " (" + v.name + ")" : " (sans voix choisie)"));
        setTimeout(maj, 1500);
      }
      maj();
    });
  });
}
ACTIONS["tester-son"] = () => testerSon();

// =====================================================================
//  Importer des fichiers son (mp3, m4a…) depuis le téléphone.
//  Ils vont dans l'espace privé "audios" de Supabase, comme les
//  enregistrements : seule la famille peut les écouter.
// =====================================================================
function titreDepuisFichier(nom) {
  return (nom || "").replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
}
function formImporterSons(langueDefaut) {
  const html = `<form>
    <label class="ajout-sons">
      <span>📁 Choisir les sons</span>
      <input type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav,.opus" multiple data-role="fichiers">
    </label>
    <label class="champ"><span>Catégorie</span><select name="categorie">
      ${Object.entries(CATEGORIES_AUDIO).filter(([k]) => k !== "prononciation").map(([k, c]) => `<option value="${k}" ${k === "comptine" ? "selected" : ""}>${c.emoji} ${c.label}</option>`).join("")}
    </select></label>
    <div data-role="liste"></div>
    <button type="submit" class="btn-principal" disabled>Ajouter</button>
  </form>`;
  ouvrirFeuille("Ajouter des sons", html, (f) => {
    const form = $("form", f);
    const liste = $('[data-role="liste"]', f);
    const bouton = $('button[type="submit"]', form);
    let fichiers = [];
    function dessiner() {
      liste.innerHTML = fichiers.map((x, i) => `<div class="import-son">
        <input data-i="${i}" data-role="titre" value="${esc(x.titre)}" aria-label="Titre">
        <div class="segments petits">
          <label><input type="radio" name="l${i}" value="fr" data-i="${i}" data-role="langue" ${x.langue === "fr" ? "checked" : ""}><span>🇫🇷</span></label>
          <label><input type="radio" name="l${i}" value="ar" data-i="${i}" data-role="langue" ${x.langue === "ar" ? "checked" : ""}><span>🇲🇦</span></label>
        </div>
        <span class="taille">${(x.fichier.size / 1048576).toFixed(1)} Mo</span>
      </div>`).join("");
      bouton.disabled = !fichiers.length;
      bouton.textContent = fichiers.length > 1 ? `Ajouter les ${fichiers.length} sons` : "Ajouter";
    }
    form.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.role === "fichiers") {
        for (const fichier of t.files) {
          const titre = titreDepuisFichier(fichier.name);
          const arabe = /[\u0600-\u06FF]/.test(titre) || /arab/i.test(titre);
          fichiers.push({ fichier, titre, langue: arabe ? "ar" : (langueDefaut || "fr") });
        }
        t.value = "";
        dessiner();
      }
      if (t.dataset.role === "langue") fichiers[+t.dataset.i].langue = t.value;
    });
    form.addEventListener("input", (ev) => {
      if (ev.target.dataset.role === "titre") fichiers[+ev.target.dataset.i].titre = ev.target.value;
    });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!fichiers.length) return;
      const trop = fichiers.find((x) => x.fichier.size > 45 * 1048576);
      if (trop) { toast("« " + trop.titre + " » est trop lourd (plus de 45 Mo)."); return; }
      pendant(bouton, "Envoi…", async () => {
        let n = 0;
        for (const x of fichiers) {
          n++;
          bouton.textContent = `Envoi ${n}/${fichiers.length}…`;
          const ext = ((x.fichier.name.match(/\.([a-z0-9]{2,4})$/i) || [])[1] || "mp3").toLowerCase();
          const type = x.fichier.type || (ext === "mp3" ? "audio/mpeg" : "audio/" + ext);
          const chemin = await db.envoyerFichier("audios", x.fichier, ext, type);
          S.sons[chemin] = URL.createObjectURL(x.fichier);
          const ligne = {
            id: nouvelId(), titre: x.titre.trim() || "Son", categorie: form.categorie.value, theme_id: null,
            chemin, lien: "", ref_type: "", ref_id: "", date: aujourdhui(), auteur: S.prenom,
          };
          if (colonneLangue()) ligne.langue = x.langue;
          await db.ajouter("audios", [ligne]);
        }
        await recharger("audios");
        fermerFeuille();
        afficher();
        toast(fichiers.length > 1 ? `${fichiers.length} sons ajoutés ✓` : "Son ajouté ✓");
      });
    });
  });
}
