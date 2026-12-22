// =====================================================================
//  FÊTE : feu d'artifice plein écran, confettis, « Bravo Mariam ! »
//  et petite musique, quand un acquis est validé.
//  Touchez l'écran pour l'arrêter plus tôt.
// =====================================================================

const PRENOM_ENFANT = "Mariam";

const FETE = { encours: false };

function feterReussite(message) {
  if (FETE.encours) return;
  FETE.encours = true;
  const calmer = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const voile = document.createElement("div");
  voile.className = "fete";
  voile.setAttribute("role", "alert");
  voile.innerHTML = `<canvas></canvas><canvas></canvas>
    <div class="fete-texte">
      <div class="fete-etoiles">⭐🌟⭐</div>
      <div class="fete-bravo">${message || "Bravo " + PRENOM_ENFANT + "\u00a0!"}</div>
      <div class="fete-sous">Tu as réussi ! 🎉</div>
    </div>`;
  document.body.appendChild(voile);

  const [canvas, canvas2] = voile.querySelectorAll("canvas");
  const ctx = canvas.getContext("2d"), ctx2 = canvas2.getContext("2d");   // feux (avec traînées) / confettis
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let L = 0, H = 0;
  function taille() {
    L = window.innerWidth; H = window.innerHeight;
    for (const [cv, cx] of [[canvas, ctx], [canvas2, ctx2]]) {
      cv.width = L * dpr; cv.height = H * dpr;
      cv.style.width = L + "px"; cv.style.height = H + "px";
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
  taille();
  window.addEventListener("resize", taille);

  const COULEURS = ["#ff4d6d", "#ffd166", "#06d6a0", "#4cc9f0", "#b388ff", "#ff9f1c", "#ffffff", "#f72585"];
  const hasard = (a, b) => a + Math.random() * (b - a);
  const choix = (t) => t[Math.floor(Math.random() * t.length)];

  const fusees = [], etincelles = [], confettis = [];
  const DUREE = calmer ? 2500 : 5200;
  const debut = performance.now();
  let prochaineFusee = 0, nbFusees = 0;

  function lancerFusee() {
    const x = hasard(L * 0.15, L * 0.85);
    fusees.push({ x, y: H + 10, vx: hasard(-0.6, 0.6), vy: -hasard(H / 75, H / 58), cible: hasard(H * 0.12, H * 0.42), couleur: choix(COULEURS) });
    nbFusees++;
  }

  function exploser(f) {
    const n = 70 + Math.floor(Math.random() * 40);
    const forme = Math.random();                 // anneau, pluie ou double couleur
    const c2 = choix(COULEURS);
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + hasard(-0.05, 0.05);
      const v = forme < 0.35 ? 5.2 : hasard(1.5, 6.5);
      etincelles.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 1, usure: hasard(0.010, 0.017),
        couleur: forme > 0.7 && i % 2 ? c2 : f.couleur, taille: hasard(1.8, 3.2) });
    }
    son.boum();
  }

  function pluieConfettis() {
    for (let i = 0; i < 140; i++) {
      confettis.push({ x: hasard(0, L), y: hasard(-H * 0.6, -10), vx: hasard(-1, 1), vy: hasard(2, 4.5),
        a: hasard(0, 6.28), va: hasard(-0.2, 0.2), l: hasard(6, 11), h: hasard(10, 16), couleur: choix(COULEURS) });
    }
  }

  // ---- Petite musique (créée par le téléphone, pas de fichier) ----
  const son = (() => {
    let ac = null;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* pas de son */ }
    function note(freq, t, duree, type = "triangle", vol = 0.18) {
      if (!ac) return;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, ac.currentTime + t);
      g.gain.exponentialRampToValueAtTime(vol, ac.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + duree);
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + t); o.stop(ac.currentTime + t + duree + 0.05);
    }
    return {
      fanfare() {   // do mi sol do ... sol do !
        [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.56], [1047, 0.68]].forEach(([f, t], i) =>
          note(f, t, i === 5 ? 0.9 : 0.22, "triangle", 0.2));
        note(1319, 0.68, 0.9, "sine", 0.08);
      },
      boum() {      // petit « pchit » d'explosion
        if (!ac) return;
        const n = ac.sampleRate * 0.35, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
        const s = ac.createBufferSource(), g = ac.createGain();
        s.buffer = b; g.gain.value = 0.12; s.connect(g).connect(ac.destination); s.start();
      },
      fermer() { if (ac) setTimeout(() => ac.close().catch(() => {}), 1200); },
    };
  })();

  son.fanfare();
  if (navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 120]);
  pluieConfettis();

  let fini = false;
  function arreter() {
    if (fini) return;
    fini = true;
    voile.classList.add("sortie");
    son.fermer();
    window.removeEventListener("resize", taille);
    setTimeout(() => { voile.remove(); FETE.encours = false; }, 450);
  }
  voile.addEventListener("click", arreter);

  function image(t) {
    if (fini) return;
    const ecoule = t - debut;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.22)";            // traînées lumineuses
    ctx.fillRect(0, 0, L, H);
    ctx.globalCompositeOperation = "lighter";

    if (!calmer && ecoule < DUREE - 1500 && ecoule > prochaineFusee) {
      lancerFusee();
      if (nbFusees % 3 === 0) lancerFusee();
      prochaineFusee = ecoule + hasard(220, 480);
    }

    for (let i = fusees.length - 1; i >= 0; i--) {
      const f = fusees[i];
      f.x += f.vx; f.y += f.vy; f.vy *= 0.985;
      ctx.fillStyle = f.couleur;
      ctx.beginPath(); ctx.arc(f.x, f.y, 2.6, 0, 6.28); ctx.fill();
      if (f.y <= f.cible || f.vy > -1) { exploser(f); fusees.splice(i, 1); }
    }

    for (let i = etincelles.length - 1; i >= 0; i--) {
      const e = etincelles[i];
      e.x += e.vx; e.y += e.vy; e.vx *= 0.975; e.vy = e.vy * 0.975 + 0.06; e.vie -= e.usure;
      if (e.vie <= 0) { etincelles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, e.vie);
      ctx.fillStyle = e.couleur;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.taille * (0.6 + e.vie * 0.6), 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    ctx2.clearRect(0, 0, L, H);
    for (const c of confettis) {
      c.x += c.vx + Math.sin(c.a) * 0.6; c.y += c.vy; c.a += c.va;
      ctx2.save(); ctx2.translate(c.x, c.y); ctx2.rotate(c.a);
      ctx2.fillStyle = c.couleur; ctx2.fillRect(-c.l / 2, -c.h / 2, c.l, c.h * Math.abs(Math.cos(c.a * 2)));
      ctx2.restore();
    }

    if (ecoule > DUREE) { arreter(); return; }
    requestAnimationFrame(image);
  }
  requestAnimationFrame(image);
}
