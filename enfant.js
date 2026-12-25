// =====================================================================
//  ESPACE MARIAM : un écran à part, pour quand on lui laisse le téléphone.
//  Les mots en images, les comptines et les histoires, en très gros.
//  Rien à modifier, rien à supprimer. Pour sortir : garder le doigt
//  appuyé sur 🔒 (1 seconde). Le bouton retour d'Android ne fait
//  que revenir à l'accueil de l'espace.
// =====================================================================

const ESPACE = { el: null, page: "accueil", langue: "tous" };

function sonsEnfant(categorie) {
  return S.audios
    .filter((a) => a.categorie === categorie && !a.lien && !["sourate", "duaa", "texte", "mot"].includes(a.ref_type))
    .filter((a) => estUnTexte(a) || (a.chemin && S.sons[a.chemin]))
    .filter((a) => ESPACE.langue === "tous" || langueAudio(a) === ESPACE.langue)
    .sort((a, b) => String(a.titre || "").localeCompare(String(b.titre || ""), "fr"));
}
// Pour un texte : le dernier enregistrement fait par la famille, s'il y en a un
function voixDuTexte(a) {
  return audiosLies("texte", a.id).find((l) => l.chemin && S.sons[l.chemin]) || null;
}
// Une couleur douce et stable pour chaque carte
function couleurCarte(texte) {
  const teintes = [8, 32, 48, 95, 150, 190, 215, 265, 300, 335];
  let h = 0; for (const ch of String(texte)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `hsl(${teintes[h % teintes.length]} 75% 88%)`;
}

function ouvrirEspaceMariam() {
  if (ESPACE.el) return;
  const el = document.createElement("div");
  el.className = "espace";
  el.innerHTML = `
    <div class="espace-haut">
      <button type="button" class="espace-btn" data-role="accueil" aria-label="Accueil">🏠</button>
      <div class="espace-titre"></div>
      <button type="button" class="espace-btn" data-role="sortir" aria-label="Sortir (garder appuyé)">🔒</button>
    </div>
    <div class="espace-corps"></div>
    <div class="espace-joue" hidden></div>
    <div class="imagier-indice" hidden>Garde le doigt appuyé sur 🔒 pour sortir</div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add("sans-defilement");
  ESPACE.el = el;
  ESPACE.page = "accueil";
  dessinerEspace();

  // Sortie : appui long sur 🔒
  const cadenas = $('[data-role="sortir"]', el);
  const indice = $(".imagier-indice", el);
  let minuteur = null;
  cadenas.addEventListener("pointerdown", () => {
    cadenas.classList.add("appui");
    minuteur = setTimeout(() => { minuteur = null; fermerEspaceMariam(); }, 1000);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((t) => cadenas.addEventListener(t, () => {
    cadenas.classList.remove("appui");
    if (minuteur) {
      clearTimeout(minuteur); minuteur = null;
      indice.hidden = false;
      clearTimeout(indice._t); indice._t = setTimeout(() => { indice.hidden = true; }, 2200);
    }
  }));
  cadenas.addEventListener("contextmenu", (e) => e.preventDefault());

  el.addEventListener("click", clicEspace);
  history.pushState({ espace: true }, "");
  window.addEventListener("popstate", retourEspace);
}

function retourEspace() {
  if (!ESPACE.el) return;
  if (document.querySelector(".imagier")) return;     // l'imagier gère son propre retour
  history.pushState({ espace: true }, "");              // on reste dans l'espace
  arreterSonEspace();
  ESPACE.page = "accueil";
  dessinerEspace();
}

function fermerEspaceMariam() {
  if (!ESPACE.el) return;
  arreterSonEspace();
  window.removeEventListener("popstate", retourEspace);
  ESPACE.el.remove();
  ESPACE.el = null;
  document.documentElement.classList.remove("sans-defilement");
  if (history.state && history.state.espace) history.back();
  afficher();
}

function arreterSonEspace() {
  if (typeof arreterLecture === "function") arreterLecture();
  if (window.speechSynthesis) speechSynthesis.cancel();
}

function dessinerEspace() {
  const el = ESPACE.el;
  if (!el) return;
  const corps = $(".espace-corps", el);
  const titre = $(".espace-titre", el);
  $('[data-role="accueil"]', el).style.visibility = ESPACE.page === "accueil" ? "hidden" : "";
  $(".espace-joue", el).hidden = true;

  if (ESPACE.page === "accueil") {
    titre.innerHTML = "";
    corps.innerHTML = `
      <div class="espace-bonjour">Bonjour ${esc(PRENOM_ENFANT)}&nbsp;! <span>👋</span></div>
      <div class="espace-menu">
        <button type="button" class="espace-grand" style="--c:#cdeedd" data-role="page" data-page="mots">
          <span class="e-ico">${htmlEmoji("🖼️")}</span><span>Les mots</span></button>
        <button type="button" class="espace-grand" style="--c:#fde3c3" data-role="page" data-page="comptine">
          <span class="e-ico">${htmlEmoji("🎵")}</span><span>Les comptines</span></button>
        <button type="button" class="espace-grand" style="--c:#dcdcfb" data-role="page" data-page="histoire">
          <span class="e-ico">${htmlEmoji("📖")}</span><span>Les histoires</span></button>
      </div>`;
    return;
  }

  if (ESPACE.page === "mots") {
    titre.textContent = "Les mots";
    const themes = themesVocabTries().filter((t) => motsDuTheme(t.id).length);
    corps.innerHTML = `<div class="espace-grille">${themes.map((t) => {
      const premier = motsDuTheme(t.id).find((m) => photoBanque(m) || m.photo) || motsDuTheme(t.id)[0];
      return `<button type="button" class="espace-carte" style="--c:${couleurCarte(t.nom)}" data-role="theme" data-id="${esc(t.id)}">
        <span class="e-image">${premier ? imageMot(premier) : htmlEmoji(t.emoji)}</span>
        <span class="e-nom">${esc(t.nom)}</span></button>`;
    }).join("")}</div>`;
    return;
  }

  // Comptines ou histoires
  const cat = ESPACE.page;
  titre.textContent = cat === "comptine" ? "Les comptines" : "Les histoires";
  const liste = sonsEnfant(cat);
  const langues = `<div class="espace-langues">
    ${[["tous", "Tout"], ["fr", "🇫🇷"], ["ar", "🇲🇦"]].map(([k, l]) =>
      `<button type="button" class="${ESPACE.langue === k ? "actif" : ""}" data-role="langue" data-langue="${k}">${l}</button>`).join("")}
  </div>`;
  corps.innerHTML = langues + (liste.length
    ? `<div class="espace-grille">${liste.map((a) => {
        const emoji = cat === "comptine" ? "🎵" : "📖";
        const ar = langueAudio(a) === "ar";
        return `<button type="button" class="espace-carte son" style="--c:${couleurCarte(a.titre)}" data-role="son" data-id="${a.id}">
          <span class="e-image petit">${htmlEmoji(estUnTexte(a) && !voixDuTexte(a) ? emoji : "▶️")}</span>
          <span class="e-nom" ${ar ? 'dir="auto" lang="ar"' : ""}>${esc(a.titre || "")}</span></button>`;
      }).join("")}</div>`
    : `<div class="espace-vide">${htmlEmoji("🫧")}<br>Pas encore de ${cat === "comptine" ? "comptine" : "histoire"} ici.</div>`);
}

function clicEspace(ev) {
  const b = ev.target.closest("[data-role]");
  if (!b || !ESPACE.el) return;
  const r = b.dataset.role;
  if (r === "accueil") { arreterSonEspace(); ESPACE.page = "accueil"; dessinerEspace(); }
  if (r === "page") { ESPACE.page = b.dataset.page; dessinerEspace(); $(".espace-corps", ESPACE.el).scrollTop = 0; }
  if (r === "langue") { ESPACE.langue = b.dataset.langue; dessinerEspace(); }
  if (r === "theme") imagier(b.dataset.id);
  if (r === "son") jouerEspace(b.dataset.id);
  if (r === "pause") {
    if (LECTEUR.audio && LECTEUR.id) { if (LECTEUR.audio.paused) LECTEUR.audio.play().catch(() => {}); else LECTEUR.audio.pause(); majJoueEspace(); }
    else if (b.dataset.texte) { lireAVoixHaute(b.dataset.texte); }
  }
  if (r === "fermer-joue") { arreterSonEspace(); $(".espace-joue", ESPACE.el).hidden = true; }
}

// Le grand lecteur en bas de l'écran
function jouerEspace(id) {
  const a = S.audios.find((x) => x.id === id);
  if (!a) return;
  arreterSonEspace();
  const joue = $(".espace-joue", ESPACE.el);
  const ar = langueAudio(a) === "ar";
  if (estUnTexte(a)) {
    const voix = voixDuTexte(a);
    joue.innerHTML = `<div class="ej-titre" ${ar ? 'dir="auto"' : ""}>${esc(a.titre)}</div>
      <div class="ej-texte" dir="auto">${esc(a.texte)}</div>
      <div class="ej-boutons">
        <button type="button" class="ej-rond" data-role="pause" ${voix ? "" : `data-texte="${esc(a.texte)}"`}>${voix ? "⏸" : "🔊"}</button>
        <button type="button" class="ej-petit" data-role="fermer-joue" aria-label="Fermer">✕</button>
      </div>`;
    joue.hidden = false;
    if (voix) jouer("audio-" + voix.id, a.titre, [S.sons[voix.chemin]]);
    else lireAVoixHaute(a.texte);
  } else {
    joue.innerHTML = `<div class="ej-titre" ${ar ? 'dir="auto"' : ""}>${esc(a.titre)}</div>
      <div class="ej-boutons">
        <button type="button" class="ej-rond" data-role="pause">⏸</button>
        <button type="button" class="ej-petit" data-role="fermer-joue" aria-label="Fermer">✕</button>
      </div>`;
    joue.hidden = false;
    jouer("audio-" + a.id, a.titre, [S.sons[a.chemin]]);
  }
  if (LECTEUR.audio && !LECTEUR.audio._espace) {
    LECTEUR.audio._espace = true;
    ["play", "pause", "ended"].forEach((e) => LECTEUR.audio.addEventListener(e, majJoueEspace));
  }
}
function majJoueEspace() {
  if (!ESPACE.el) return;
  const b = $('.espace-joue [data-role="pause"]', ESPACE.el);
  if (b && !b.dataset.texte) b.textContent = LECTEUR.audio && !LECTEUR.audio.paused ? "⏸" : "▶️";
}

ACTIONS["espace-mariam"] = () => ouvrirEspaceMariam();
