/* Deck engine: loads slides.md, renders, handles navigation, scaling,
   speaker notes, timer and overview. */
(function () {
  const W = 1600, H = 900, TALK_SECONDS = 5 * 60;
  const deck = document.getElementById("deck");
  const $ = (id) => document.getElementById(id);
  let slides = [], meta = [], idx = 0;

  /* ---------- Load ---------- */
  if (window.SLIDES_MD) build(window.SLIDES_MD);
  else deck.innerHTML = '<p class="loading">Couldn\'t find slides.md.js. It should be at deck/slides.md.js.</p>';

  function build(src) {
    meta = Markdown.parseDeck(src);
    deck.innerHTML = meta.map((s, i) =>
      `<section class="slide layout-${s.opts.layout || "default"}" data-i="${i}" aria-hidden="true">
         <div class="slide-inner">${s.html}</div>
         <footer class="slide-foot"><span class="brand"><span class="brand-mark"><i></i><i></i><i></i><i></i></span>Faltu AI</span></footer>
       </section>`).join("");
    slides = [...deck.querySelectorAll(".slide")];
    Components.mount(deck);
    fixImages(deck);
    fit();
    go(parseInt(location.hash.slice(1), 10) - 1 || 0, true);
  }

  /* Missing images become dashed "paste here" placeholders */
  function fixImages(root) {
    root.addEventListener("error", (e) => {
      const img = e.target;
      if (img.tagName !== "IMG" || !("ph" in img.dataset)) return;
      const ph = document.createElement("div");
      ph.className = "ph ph-block ph-img" + (img.classList.contains("avatar") ? " ph-avatar" : "");
      ph.innerHTML = `<b>IMAGE</b> ${img.dataset.ph || img.getAttribute("src")}`;
      ph.title = "Drop this file into the deck folder";
      img.hidden = true;
      img.after(ph);
    }, true);
  }

  /* ---------- Layout: fixed 16:9 canvas, scaled to the window ---------- */
  function fit() {
    const s = Math.min(innerWidth / W, innerHeight / H);
    document.documentElement.style.setProperty("--scale", s);
  }
  addEventListener("resize", fit);

  /* ---------- Navigation ---------- */
  function go(n, instant) {
    if (!slides.length) return;
    n = Math.max(0, Math.min(slides.length - 1, n));
    const dir = n >= idx ? 1 : -1;
    idx = n;
    slides.forEach((s, i) => {
      s.classList.toggle("active", i === n);
      s.classList.toggle("past", i < n);
      s.setAttribute("aria-hidden", String(i !== n));
      s.inert = i !== n;
    });
    deck.dataset.dir = dir;
    if (!instant) history.replaceState(null, "", "#" + (n + 1));
    $("counter").textContent = `${n + 1} / ${slides.length}`;
    $("progress-bar").style.width = ((n + 1) / slides.length) * 100 + "%";
    Components.animate(slides[n]);
    // Start loading the live demo one slide early so it's ready on arrival
    [n, n + 1].forEach((k) => slides[k]?.querySelectorAll(".demo").forEach((d) => d.loadLive?.()));
    if (!instant) slides[n].querySelectorAll(".demo").forEach((d) => d.enter?.(dir));
    document.body.classList.toggle("on-demo", slides[n].classList.contains("layout-demo"));
    renderNotes();
  }
  // On the demo slide, arrows step through the demo's tabs before leaving the slide
  const demoStep = (dir) => !document.body.classList.contains("overview") && [...(slides[idx]?.querySelectorAll(".demo") || [])].some((d) => d.step?.(dir));
  const next = () => demoStep(1) || go(idx + 1), prev = () => demoStep(-1) || go(idx - 1);
  $("next").onclick = next;
  $("prev").onclick = prev;
  addEventListener("hashchange", () => go(parseInt(location.hash.slice(1), 10) - 1 || 0, true));

  /* ---------- Speaker notes ---------- */
  function renderNotes() {
    const m = meta[idx];
    if (!m) return;
    $("notes-body").innerHTML = m.notes || "<p><em>No notes for this slide.</em></p>";
    $("notes-time").textContent = m.opts.time ? `Target: ${m.opts.time}` : "";
  }
  const toggleNotes = () => ($("notes").hidden = !$("notes").hidden);

  /* ---------- Timer ---------- */
  let left = TALK_SECONDS, ticking = null;
  function drawTimer() {
    const a = Math.abs(left), t = `${left < 0 ? "-" : ""}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`;
    const el = $("timer");
    el.textContent = t;
    el.classList.toggle("warn", left <= 60 && left > 0);
    el.classList.toggle("over", left <= 0);
    el.classList.toggle("running", !!ticking);
  }
  function toggleTimer() {
    if (ticking) { clearInterval(ticking); ticking = null; }
    else ticking = setInterval(() => { left--; drawTimer(); }, 1000);
    drawTimer();
  }
  function resetTimer() { clearInterval(ticking); ticking = null; left = TALK_SECONDS; drawTimer(); }
  $("timer").onclick = (e) => (e.shiftKey ? resetTimer() : toggleTimer());

  /* ---------- Overview ---------- */
  function toggleOverview() {
    document.body.classList.toggle("overview");
  }
  deck.addEventListener("click", (e) => {
    if (!document.body.classList.contains("overview")) return;
    const s = e.target.closest(".slide");
    if (s) { e.preventDefault(); e.stopPropagation(); document.body.classList.remove("overview"); go(+s.dataset.i); }
  }, true);

  /* ---------- Help ---------- */
  const toggleHelp = () => ($("help").hidden = !$("help").hidden);
  $("help-btn").onclick = toggleHelp;
  $("help").onclick = toggleHelp;

  /* ---------- Keyboard ---------- */
  addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (["ArrowRight", "PageDown", " "].includes(k)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp"].includes(k)) { e.preventDefault(); prev(); }
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1);
    else if (k === "n" || k === "N") toggleNotes();
    else if (k === "t") toggleTimer();
    else if (k === "T") resetTimer();
    else if (k === "o" || k === "O") toggleOverview();
    else if (k === "f" || k === "F") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    else if (k === "?") toggleHelp();
    else if (k === "Escape") { document.body.classList.remove("overview"); $("help").hidden = true; }
  });

  /* Swipe on touch screens */
  let tx = null;
  addEventListener("touchstart", (e) => (tx = e.touches[0].clientX), { passive: true });
  addEventListener("touchend", (e) => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 60) dx < 0 ? next() : prev();
    tx = null;
  });

  drawTimer();
})();
