// =====================================================================
//  MARIAM ÉCOLE : vocabulaire arabe en images (version 3)
//  Thèmes de 20 mots : image, mot avec harakat, traduction, audio,
//  suivi (pas encore vu / vu / retenu) et mode révision.
// =====================================================================
"use strict";

const STATUTS_MOT = {
  nouveau: { label: "Pas encore vu", court: "Nouveau", couleur: "var(--pale)" },
  vu:      { label: "Vu",            court: "Vu",      couleur: "var(--confirmer)" },
  retenu:  { label: "Retenu ✓",      court: "Retenu",  couleur: "var(--acquis)" },
};
const ORDRE_STATUTS = ["nouveau", "vu", "retenu"];
const TAILLE_REVISION = 10;

function themesVocabTries() {
  return S.vocabThemes.slice().sort((a, b) => a.ordre - b.ordre || String(a.created_at || "").localeCompare(String(b.created_at || "")));
}
function motsDuTheme(themeId) {
  return S.mots.filter((m) => m.theme_id === themeId)
    .sort((a, b) => a.ordre - b.ordre || String(a.created_at || "").localeCompare(String(b.created_at || "")));
}
function compterStatuts(mots) {
  const c = { nouveau: 0, vu: 0, retenu: 0 };
  mots.forEach((m) => { c[m.statut] = (c[m.statut] || 0) + 1; });
  return c;
}
function enregistrementDuMotImage(m) {
  return S.audios.find((a) => a.ref_type === "mot" && a.ref_id === m.id);
}

// Illustration 3D d'un emoji (images/vocab), ou null si on n'en a pas
function illustration(emoji) {
  if (!emoji || !window.ILLUSTRATIONS) return null;
  const code = [...String(emoji).trim()].filter((c) => c !== "\ufe0f").map((c) => c.codePointAt(0).toString(16)).join("-");
  return window.ILLUSTRATIONS.has(code) ? "images/vocab/" + code + ".webp" : null;
}

// Un emoji affiché en illustration si possible, sinon tel quel
function htmlEmoji(emoji, classe = "emoji-mot") {
  const src = illustration(emoji);
  return src
    ? `<img class="${classe} illu" src="${src}" alt="" loading="lazy">`
    : `<span class="${classe}">${esc(emoji || "🖼️")}</span>`;
}

// Image du mot : la photo si elle existe, sinon l'illustration de l'emoji
// Clé d'un mot pour retrouver sa photo libre (Wikimedia Commons) : traduction sans accents
function cleMot(fr) {
  return (fr || "").toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
function photoBanque(m) {
  const f = window.PHOTOS_VOCAB && window.PHOTOS_VOCAB[cleMot(m.fr)];
  return f ? "images/vocab-photos/" + f + ".webp" : null;
}

// Votre photo d'abord, puis la photo libre, sinon l'illustration
function imageMot(m) {
  if (m.photo && S.photos[m.photo]) return `<img src="${esc(S.photos[m.photo])}" alt="">`;
  const banque = photoBanque(m);
  if (banque) return `<img src="${esc(banque)}" alt="" loading="lazy">`;
  return htmlEmoji(m.image);
}

// Fait entendre le mot : votre enregistrement s'il existe, sinon la voix du téléphone
function ecouterMot(m) {
  const enr = enregistrementDuMotImage(m);
  if (enr && S.sons[enr.chemin]) {
    if (LECTEUR.id === "mot-" + enr.id && LECTEUR.audio) {   // même mot : on reprend du début
      LECTEUR.audio.currentTime = 0;
      LECTEUR.audio.play().catch(() => {});
    } else {
      jouer("mot-" + enr.id, m.ar, [S.sons[enr.chemin]]);
    }
  } else {
    direArabe(m.ar);
  }
}

async function changerStatutMot(m, statut) {
  if (m.statut === statut) return;
  await db.modifier("mots", m.id, { statut, date_statut: aujourdhui() });
  m.statut = statut;
}

// =====================================================================
//  Le bloc "Vocabulaire en images" en haut de la page Arabe
// =====================================================================
function htmlVocabEnImages() {
  if (S.v3Manquante && !MODE_DEMO) {
    return `<div class="titre-section" style="margin-top:4px">Vocabulaire en images</div>
      <div class="carte aide">La base de données doit être mise à jour (fichier supabase/v3.sql) pour afficher les thèmes de vocabulaire.</div>`;
  }
  const themes = themesVocabTries();
  const total = compterStatuts(S.mots);
  return `
    <div class="titre-section" style="margin-top:4px">Vocabulaire en images</div>
    ${S.mots.length ? `<p class="aide" style="margin:-4px 4px 10px">${total.retenu} mot${total.retenu > 1 ? "s" : ""} retenu${total.retenu > 1 ? "s" : ""} sur ${S.mots.length}</p>` : ""}
    <div class="grille-themes-vocab">
      ${themes.map((t) => {
        const mots = motsDuTheme(t.id);
        const c = compterStatuts(mots);
        const n = mots.length || 1;
        return `<button type="button" class="tuile-theme" data-action="theme-vocab" data-id="${esc(t.id)}">
          ${htmlEmoji(t.emoji || "📚", "emoji")}
          <span class="nom">${esc(t.nom)}</span>
          <span class="barre-progres"><i style="width:${(c.retenu / n) * 100}%;background:var(--acquis)"></i><i style="width:${(c.vu / n) * 100}%;background:var(--confirmer)"></i></span>
          <span class="sous">${c.retenu}/${mots.length} retenu${c.retenu > 1 ? "s" : ""}</span>
        </button>`;
      }).join("")}
    </div>
    <div class="deux-boutons" style="margin-top:12px">
      <button type="button" class="btn-principal" data-action="revision">🃏 Réviser</button>
      <button type="button" class="btn-secondaire" data-action="nouveau-theme-vocab">＋ Nouveau thème</button>
    </div>`;
}

// =====================================================================
//  Page d'un thème : les mots en cartes
// =====================================================================
VUES.mots = () => {
  const t = S.vocabThemes.find((x) => x.id === S.themeVocab);
  if (!t) { S.vue = "arabe"; return VUES.arabe(); }
  const mots = motsDuTheme(t.id);
  const c = compterStatuts(mots);
  return `
    <div class="resume">${ORDRE_STATUTS.map((s) => `
      <div class="bloc" style="--c:${STATUTS_MOT[s].couleur}"><div class="nb">${c[s]}</div><div class="lib">${STATUTS_MOT[s].label.replace(" ✓", "")}</div></div>`).join("")}</div>
    ${mots.length ? `<button type="button" class="btn-principal" data-action="revision" data-theme="${esc(t.id)}" style="margin-bottom:14px">🃏 Réviser ce thème</button>` : ""}
    <div class="grille-mots">
      ${mots.map((m) => `
        <button type="button" class="carte-mot ${m.statut}" data-action="mot" data-id="${m.id}">
          <span class="pastille-mot" title="${STATUTS_MOT[m.statut].label}"></span>
          <span class="image-mot">${imageMot(m)}</span>
          <span class="ar" lang="ar" dir="rtl">${esc(m.ar)}</span>
          <span class="fr">${esc(m.fr)}</span>
        </button>`).join("") || `<div class="vide">Aucun mot dans ce thème pour l'instant.</div>`}
    </div>
    <p class="aide" style="text-align:center;margin:4px 0 14px">Touchez une image pour entendre le mot.</p>
    <div class="deux-boutons">
      <button type="button" class="btn-secondaire" data-action="nouveau-mot" data-theme="${esc(t.id)}">＋ Ajouter un mot</button>
      <button type="button" class="btn-secondaire" data-action="modifier-theme-vocab" data-id="${esc(t.id)}">✏️ Le thème</button>
    </div>`;
};

// =====================================================================
//  Fiche d'un mot (avec ‹ › pour feuilleter le thème)
// =====================================================================
function ficheMot(id, options = {}) {
  const m = S.mots.find((x) => x.id === id);
  if (!m) return;
  const mots = motsDuTheme(m.theme_id);
  const i = mots.findIndex((x) => x.id === id);
  const theme = S.vocabThemes.find((t) => t.id === m.theme_id);
  const enr = enregistrementDuMotImage(m);
  const html = `
    <div class="mot-grand">
      <div class="image-mot grande">${imageMot(m)}</div>
      <div class="ar mot-ar-grand" lang="ar" dir="rtl">${esc(m.ar)}</div>
      <div class="mot-fr-grand">${esc(m.fr)}</div>
    </div>
    <div class="nav-mots">
      <button type="button" class="btn-rond" data-role="aller" data-id="${i > 0 ? mots[i - 1].id : ""}" ${i > 0 ? "" : "disabled"} aria-label="Mot précédent">‹</button>
      <button type="button" class="btn-principal" data-role="ecouter">🔊 Écouter</button>
      <button type="button" class="btn-rond" data-role="aller" data-id="${i < mots.length - 1 ? mots[i + 1].id : ""}" ${i < mots.length - 1 ? "" : "disabled"} aria-label="Mot suivant">›</button>
    </div>
    <p class="aide" style="text-align:center;margin-bottom:16px">${enr ? "🟢 On entend votre enregistrement." : "On entend la voix du téléphone. Vous pouvez enregistrer la vôtre."}</p>
    <div class="champ"><span>Où en est Mariam ?</span><div class="segments">
      ${ORDRE_STATUTS.map((s) => `<label><input type="radio" name="statut" value="${s}" ${m.statut === s ? "checked" : ""}><span>${STATUTS_MOT[s].label}</span></label>`).join("")}
    </div></div>
    <div class="deux-boutons">
      <button type="button" class="btn-secondaire" data-role="enregistrer">🎙️ ${enr ? "Réenregistrer" : "Ma voix"}</button>
      <button type="button" class="btn-secondaire" data-role="modifier">✏️ Modifier</button>
    </div>`;

  ouvrirFeuille(`${theme ? theme.nom : "Mot"} · ${i + 1}/${mots.length}`, html, (f) => {
    f.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-role]");
      if (!b) return;
      if (b.dataset.role === "ecouter") ecouterMot(m);
      if (b.dataset.role === "aller" && b.dataset.id) {
        const suivant = S.mots.find((x) => x.id === b.dataset.id);
        if (suivant) ecouterMot(suivant);
        ficheMot(b.dataset.id, { sansSon: true });
      }
      if (b.dataset.role === "enregistrer") {
        formEnregistrement({
          titre: m.ar + (m.fr ? " (" + m.fr + ")" : ""), categorie: "prononciation",
          ref_type: "mot", ref_id: m.id, champs: false, remplacer: true,
          apres: () => ficheMot(m.id, { sansSon: true }),
        });
      }
      if (b.dataset.role === "modifier") formMot(m, m.theme_id);
    });
    $$('input[name="statut"]', f).forEach((r) => r.addEventListener("change", async () => {
      try {
        await changerStatutMot(m, r.value);
        await recharger("mots");
        afficher();
        (r.value === "retenu") ? feterReussite() : toast("Enregistré ✓");
      } catch (e) { erreur(e); }
    }));
  });
  if (!options.sansSon) ecouterMot(m);
}

// =====================================================================
//  Formulaire : ajouter / modifier un mot
// =====================================================================
// Liens de recherche d'images libres pour un mot (s'ouvrent dans le navigateur).
function liensChercherImage(mot) {
  const q = encodeURIComponent((mot || "").trim());
  if (!q) return "🔎 Écrivez la traduction pour chercher une image.";
  return `🔎 Trouver une image : <a href="https://pixabay.com/fr/illustrations/search/${q}/" target="_blank" rel="noopener">Dessins (Pixabay)</a>
    · <a href="https://pixabay.com/fr/photos/search/${q}/" target="_blank" rel="noopener">Photos (Pixabay)</a>
    · <a href="https://www.pexels.com/fr-fr/chercher/${q}/" target="_blank" rel="noopener">Pexels</a><br>
    Enregistrez l'image dans le téléphone, puis revenez ici et touchez 📷.`;
}

function formMot(m, themeId) {
  const neuf = !m;
  const x = m || { ar: "", fr: "", image: "", photo: null, theme_id: themeId, statut: "nouveau" };
  const html = `<form>
    <label class="champ"><span>Le mot en arabe, avec les harakat</span>
      <input name="ar" class="ar saisie-ar" dir="rtl" lang="ar" required value="${esc(x.ar)}" placeholder="تُفَّاحَة"></label>
    <p class="aide" style="margin:-6px 0 14px">Astuce : sur le clavier arabe, un appui long sur une lettre propose les voyelles (ـَ ـِ ـُ ـْ ـّ).</p>
    <label class="champ"><span>Traduction</span><input name="fr" value="${esc(x.fr)}" placeholder="Ex. : pomme"></label>
    <label class="champ"><span>Image : choisissez un emoji, il devient une illustration</span>
      <div class="champ-emoji"><input name="image" class="saisie-emoji" value="${esc(x.image)}" placeholder="🍎" maxlength="16">
      <span class="apercu-emoji" data-role="apercu-emoji">${x.image ? htmlEmoji(x.image) : ""}</span></div></label>
    <div class="champ"><span>Ou une photo (elle remplace l'emoji${photoBanque(x) ? " et la photo de Wikimédia" : ""})</span><div class="photos" data-role="photo"></div>
      <p class="aide chercher-image" data-role="chercher-image">${liensChercherImage(x.fr)}</p></div>
    <label class="champ"><span>Thème</span><select name="theme_id">
      ${themesVocabTries().map((t) => `<option value="${esc(t.id)}" ${t.id === x.theme_id ? "selected" : ""}>${esc(t.emoji)} ${esc(t.nom)}</option>`).join("")}
    </select></label>
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuf ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer le mot</button>`}
  </form>`;

  ouvrirFeuille(neuf ? "Nouveau mot" : "Modifier le mot", html, (f) => {
    const form = $("form", f);
    form.image.addEventListener("input", () => {
      $('[data-role="apercu-emoji"]', f).innerHTML = form.image.value.trim() ? htmlEmoji(form.image.value.trim()) : "";
    });
    form.fr.addEventListener("input", () => {
      $('[data-role="chercher-image"]', f).innerHTML = liensChercherImage(form.fr.value);
    });
    const zone = $('[data-role="photo"]', f);
    const photo = { chemin: x.photo || null, blob: null, url: null };

    function dessinerPhoto() {
      const src = photo.url || (photo.chemin && S.photos[photo.chemin]) || "";
      zone.innerHTML = (src ? `<div class="ph"><img src="${esc(src)}" alt="">
          <button type="button" class="retirer" data-role="retirer" aria-label="Retirer la photo">✕</button></div>` : "") +
        `<label class="ajout-photo"><span class="ico">📷</span>${src ? "Changer" : "Ajouter"}
          <input type="file" accept="image/*" data-role="fichier"></label>`;
    }
    dessinerPhoto();
    zone.addEventListener("click", (ev) => {
      if (!ev.target.closest('[data-role="retirer"]')) return;
      photo.chemin = null; photo.blob = null; photo.url = null;
      dessinerPhoto();
    });
    zone.addEventListener("change", async (ev) => {
      const fichier = ev.target.files && ev.target.files[0];
      if (!fichier) return;
      try {
        photo.blob = await reduirePhoto(fichier, MODE_DEMO ? 700 : 1200);
        photo.url = URL.createObjectURL(photo.blob);
        photo.chemin = null;
        dessinerPhoto();
      } catch (e) { erreur(e); }
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const bouton = $('button[type="submit"]', form);
      pendant(bouton, "Enregistrement…", async () => {
        let chemin = photo.chemin;
        if (photo.blob) {
          bouton.textContent = "Envoi de la photo…";
          chemin = await db.envoyerFichier("photos", photo.blob, "jpg", "image/jpeg");
          S.photos[chemin] = photo.url;
        }
        const valeurs = {
          ar: form.ar.value.trim(), fr: form.fr.value.trim(), image: form.image.value.trim(),
          photo: chemin || null, theme_id: form.theme_id.value,
        };
        let id = m && m.id;
        if (neuf) {
          id = nouvelId();
          const ordre = Math.max(0, ...motsDuTheme(valeurs.theme_id).map((y) => y.ordre || 0)) + 1;
          await db.ajouter("mots", [{ id, ...valeurs, statut: "nouveau", ordre }]);
        } else {
          await db.modifier("mots", m.id, valeurs);
        }
        if (m && m.photo && m.photo !== chemin) db.supprimerFichiers("photos", [m.photo]).catch(console.error);
        await recharger("mots");
        afficher();
        ficheMot(id, { sansSon: true });
        toast("Mot enregistré ✓");
      });
    });

    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      if (!confirm("Supprimer ce mot ?")) return;
      pendant(suppr, "Suppression…", async () => {
        await supprimerMots([m]);
        await recharger("mots", "audios");
        fermerFeuille();
        afficher();
      });
    });
  });
}

// Supprime des mots avec leurs photos et leurs enregistrements
async function supprimerMots(liste) {
  const photos = liste.map((m) => m.photo).filter(Boolean);
  const ids = liste.map((m) => m.id);
  const sons = S.audios.filter((a) => a.ref_type === "mot" && ids.includes(a.ref_id));
  for (const a of sons) await db.supprimer("audios", a.id);
  for (const m of liste) await db.supprimer("mots", m.id);
  if (photos.length) db.supprimerFichiers("photos", photos).catch(console.error);
  const fichiers = sons.map((a) => a.chemin).filter(Boolean);
  if (fichiers.length) db.supprimerFichiers("audios", fichiers).catch(console.error);
}

// =====================================================================
//  Formulaire : thème de vocabulaire
// =====================================================================
function formThemeVocab(t) {
  const neuf = !t;
  const x = t || { nom: "", emoji: "" };
  const html = `<form>
    <label class="champ"><span>Nom du thème</span><input name="nom" required value="${esc(x.nom)}" placeholder="Ex. : Le marché"></label>
    <label class="champ"><span>Image du thème : un emoji</span><input name="emoji" class="saisie-emoji" value="${esc(x.emoji)}" placeholder="🧺" maxlength="16"></label>
    <button type="submit" class="btn-principal">Enregistrer</button>
    ${neuf ? "" : `<button type="button" class="btn-danger" data-role="supprimer">Supprimer le thème et ses mots</button>`}
  </form>`;
  ouvrirFeuille(neuf ? "Nouveau thème" : "Modifier le thème", html, (f) => {
    const form = $("form", f);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const bouton = $('button[type="submit"]', form);
      pendant(bouton, "Enregistrement…", async () => {
        const valeurs = { nom: form.nom.value.trim(), emoji: form.emoji.value.trim() };
        let id = t && t.id;
        if (neuf) {
          id = nouvelId();
          const ordre = Math.max(0, ...S.vocabThemes.map((y) => y.ordre || 0)) + 1;
          await db.ajouter("vocab_themes", [{ id, ...valeurs, ordre }]);
        } else {
          await db.modifier("vocab_themes", t.id, valeurs);
        }
        await recharger("vocabThemes");
        fermerFeuille();
        S.themeVocab = id;
        S.vue = "mots";
        afficher();
        window.scrollTo(0, 0);
      });
    });
    const suppr = $('[data-role="supprimer"]', f);
    if (suppr) suppr.addEventListener("click", () => {
      const mots = motsDuTheme(t.id);
      if (!confirm(`Supprimer le thème « ${t.nom} » et ses ${mots.length} mots ?`)) return;
      pendant(suppr, "Suppression…", async () => {
        await supprimerMots(mots);
        await db.supprimer("vocab_themes", t.id);
        await recharger("vocabThemes", "mots", "audios");
        fermerFeuille();
        S.vue = "arabe";
        afficher();
      });
    });
  });
}

// =====================================================================
//  Révision : l'image, Mariam dit le mot, on montre la réponse
// =====================================================================
function melanger(liste) {
  const l = liste.slice();
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

function choisirMotsRevision(themeId) {
  const pool = themeId ? motsDuTheme(themeId) : S.mots;
  // D'abord les mots vus mais pas encore retenus, puis les nouveaux, puis les retenus (pour ne pas les oublier)
  const parStatut = (s) => melanger(pool.filter((m) => m.statut === s));
  return [...parStatut("vu"), ...parStatut("nouveau"), ...parStatut("retenu")].slice(0, TAILLE_REVISION);
}

function revision(themeId) {
  const serie = choisirMotsRevision(themeId);
  if (!serie.length) { toast("Pas encore de mots à réviser."); return; }
  const theme = themeId && S.vocabThemes.find((t) => t.id === themeId);
  let i = 0, montre = false;
  const trouves = [], aRevoir = [];
  let modifie = false;

  const f = ouvrirFeuille(theme ? "Révision · " + theme.nom : "Révision", `<div class="revision"></div>`, () => {});
  const zone = $(".revision", f);

  function dessiner() {
    if (i >= serie.length) {
      if (serie.length && trouves.length === serie.length) feterReussite();
      zone.innerHTML = `
        <div class="rev-fin">
          ${htmlEmoji(trouves.length >= serie.length * 0.7 ? "🎉" : "🌱")}
          <div class="rev-score">${trouves.length} sur ${serie.length}</div>
          <p class="aide">${trouves.length === serie.length ? "Tout trouvé, bravo Mariam !" : "Mots à revoir :"}</p>
          ${aRevoir.length ? `<div class="rev-a-revoir">${aRevoir.map((m) => `<span><span class="ar" lang="ar" dir="rtl">${esc(m.ar)}</span> ${esc(m.image || "")}</span>`).join("")}</div>` : ""}
        </div>
        <div class="deux-boutons">
          <button type="button" class="btn-secondaire" data-role="fin">Terminer</button>
          <button type="button" class="btn-principal" data-role="encore">Encore une série</button>
        </div>`;
      return;
    }
    const m = serie[i];
    zone.innerHTML = `
      <div class="rev-progres"><span style="width:${(i / serie.length) * 100}%"></span></div>
      <div class="rev-compte">${i + 1} / ${serie.length}</div>
      <button type="button" class="rev-carte" data-role="${montre ? "ecouter" : "montrer"}">
        <span class="image-mot grande">${imageMot(m)}</span>
        ${montre
          ? `<span class="ar mot-ar-grand" lang="ar" dir="rtl">${esc(m.ar)}</span><span class="mot-fr-grand">${esc(m.fr)}</span>`
          : `<span class="rev-question">Qu'est-ce que c'est ?</span>`}
      </button>
      ${montre ? `
        <div class="deux-boutons">
          <button type="button" class="btn-secondaire" data-role="pas">↻ Pas encore</button>
          <button type="button" class="btn-principal" data-role="trouve">✓ Trouvé</button>
        </div>`
      : `<button type="button" class="btn-principal" data-role="montrer">Montrer le mot 🔊</button>`}`;
  }

  function repondre(trouve) {
    const m = serie[i];
    (trouve ? trouves : aRevoir).push(m);
    const statut = trouve ? "retenu" : "vu";
    if (m.statut !== statut) {
      modifie = true;
      changerStatutMot(m, statut).catch(erreur);
    }
    i++;
    montre = false;
    dessiner();
  }

  zone.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-role]");
    if (!b) return;
    const r = b.dataset.role;
    if (r === "montrer") { montre = true; dessiner(); ecouterMot(serie[i]); }
    else if (r === "ecouter") ecouterMot(serie[i]);
    else if (r === "trouve") repondre(true);
    else if (r === "pas") repondre(false);
    else if (r === "fin" || r === "encore") {
      if (modifie) { try { await recharger("mots"); } catch (e) { erreur(e); } }
      fermerFeuille();
      afficher();
      if (r === "encore") revision(themeId);
    }
  });
  dessiner();
}

// =====================================================================
//  Mode démo : thèmes et mots de départ
// =====================================================================
async function remplirDemoV3() {
  localStorage.setItem("marilou-demo-v3", "1");
  await db.ajouter("vocab_themes", window.VOCAB_DEPART.map(([id, nom, emoji], i) => ({ id, nom, emoji, ordre: i + 1 })));
  await db.ajouter("mots", window.VOCAB_DEPART.flatMap(([theme_id, , , liste]) =>
    liste.map(([image, ar, fr], i) => ({ id: nouvelId(), theme_id, image, ar, fr, photo: null, statut: "nouveau", date_statut: null, ordre: i + 1 }))));
}

// =====================================================================
//  ACTIONS
// =====================================================================
Object.assign(ACTIONS, {
  "theme-vocab": (el) => { S.themeVocab = el.dataset.id; S.vue = "mots"; afficher(); window.scrollTo(0, 0); },
  mot: (el) => ficheMot(el.dataset.id),
  "nouveau-mot": (el) => formMot(null, el.dataset.theme),
  "nouveau-theme-vocab": () => formThemeVocab(null),
  "modifier-theme-vocab": (el) => formThemeVocab(S.vocabThemes.find((t) => t.id === el.dataset.id)),
  revision: (el) => revision(el.dataset.theme || null),
});
