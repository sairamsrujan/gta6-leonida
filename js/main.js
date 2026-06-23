/* =================================================================
   GRAND THEFT AUTO VI — premium scroll-motion build
   GSAP + ScrollTrigger + Lenis, with graceful degradation.
   ================================================================= */
(() => {
  "use strict";

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer  = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const isTouch      = matchMedia("(hover: none)").matches;
  const isMobile     = matchMedia("(max-width: 760px)").matches;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const hasGSAP = !!(gsap && ScrollTrigger);
  const motion  = hasGSAP && !reduceMotion;

  const html = document.documentElement;
  html.classList.add(motion ? "has-motion" : "no-motion");
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  const TRAILER_ID = "QdBZY2fkU-0";                       // GTA VI Trailer 1 (verified)
  const LAUNCH = new Date("2026-11-19T00:00:00-05:00");   // worldwide launch
  const PREORDER = new Date("2026-06-25T00:00:00-05:00"); // pre-orders open (Rockstar, June 2026)
  const clamp = (min, max, v) => Math.min(max, Math.max(min, v));

  let curtainGo = null;
  let skyCtl = null;     // day/night control (set by setupHeroShader)
  let openNotes = null;  // build-notes opener (set by setupNotes)
  let audioGetLevel = null; // live synth amplitude 0..1 (set by setupAudio)
  /* Official press screenshots (rockstargames.com), hotlink-verified */
  const TRAIL_IMAGES = [
    "Vice_City_04.06evqutgh7624.jpg", "Jason_Duval_03.0-1vum7x-3vtp.jpg", "Lucia_Caminos_02.16n.5umvlu_48.jpg",
    "Leonida_Keys_04.0hce1rw1s8pd9.jpg", "Port_Gellhorn_02.00e7cz6lwrup-.jpg", "Ambrosia_02.0wtqs05ozl.ym.jpg",
    "Mount_Kalaga_National_Park_02.0f24dhopdprvx.jpg", "Grassrivers_04.01ckpqbhxyz76.jpg", "Vice_City_07.0b3mhak4k78oh.jpg",
    "Real_Dimez_01.0djwwboo8-glx.jpg", "Boobie_Ike_01.0-wji2pg5anfs.jpg", "Brian_Heder_01.0r.ute88os9k-.jpg",
  ].map((f) => `https://www.rockstargames.com/VI/_next/static/media/${f}?akim=1&imwidth=640`);

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  function setupLenis() {
    if (!motion || !window.Lenis) return;
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.lenis = lenis;
  }
  function scrollTo(target) {
    const el = typeof target === "string" ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -64, duration: 1.1 });
    else el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }

  /* ---------- Split text into masked words ---------- */
  function splitWords(el) {
    const text = el.textContent;
    el.textContent = "";
    const inners = [];
    text.split(/(\s+)/).forEach((tok) => {
      if (/^\s+$/.test(tok)) { el.appendChild(document.createTextNode(" ")); return; }
      const word = document.createElement("span"); word.className = "split-word";
      const inner = document.createElement("span"); inner.className = "split-word__inner";
      inner.textContent = tok;
      word.appendChild(inner); el.appendChild(word); inners.push(inner);
    });
    return inners;
  }
  function setupSplit() {
    $$("[data-split]").forEach((h) => {
      const inners = splitWords(h);
      if (!motion) return;
      gsap.set(inners, { yPercent: 118 });
      ScrollTrigger.create({
        trigger: h, start: "top 86%", once: true,
        onEnter: () => gsap.to(inners, { yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.05 }),
      });
    });
  }

  /* ---------- Generic reveal ---------- */
  function setupReveals() {
    const items = $$("[data-reveal]");
    if (!motion) {
      if (!("IntersectionObserver" in window)) { items.forEach((e) => e.classList.add("is-visible")); return; }
      const io = new IntersectionObserver((ents) => {
        ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
      items.forEach((e) => io.observe(e));
      return;
    }
    gsap.set(items, { opacity: 0, y: 34 });
    ScrollTrigger.batch(items, {
      start: "top 88%",
      onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.09, overwrite: true }),
    });
  }

  /* ---------- Parallax layers ---------- */
  function setupParallax() {
    if (!motion) return;
    $$("[data-parallax]").forEach((el) => {
      const speed = parseFloat(el.dataset.speed || "0.2");
      gsap.to(el, {
        yPercent: speed * 100, ease: "none",
        scrollTrigger: { trigger: el.closest("section") || el, start: "top bottom", end: "bottom top", scrub: true },
      });
    });
  }

  /* ---------- Hero entrance + scroll scrub ---------- */
  function setupHeroScrub() {
    if (!motion) return;
    const pin = $("#heroPin");
    if (!pin) return;
    const tl = gsap.timeline({
      // refreshPriority orders pin refreshes top-to-bottom (hero > world > immerse) so each
      // pin's start is measured AFTER the pins above it have inserted their spacers. Without it,
      // a lower pin created earlier mis-measures its start by the height of an upper pin's spacer
      // and "pops" its content into place. See setupRegions / setupMorph.
      scrollTrigger: { trigger: "#hero", start: "top top", end: "+=110%", scrub: true, pin: pin, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 3 },
    });
    tl.to('[data-hero="vi"]',     { scale: 1.7, opacity: 0, ease: "none" }, 0)
      .to('[data-hero="content"]',{ yPercent: -14, opacity: 0, ease: "none" }, 0)
      .to('[data-hero="sun"]',    { yPercent: -28, scale: 1.12, ease: "none" }, 0)
      .to('[data-hero="palmL"]',  { xPercent: -45, ease: "none" }, 0)
      .to('[data-hero="palmR"]',  { xPercent: 45, ease: "none" }, 0)
      .to('[data-hero="grid"]',   { yPercent: 24, opacity: 0.25, ease: "none" }, 0)
      .to('[data-hero="grid"]',   { "--g1": "rgba(33,230,193,0.5)", "--g2": "rgba(120,160,255,0.35)", ease: "none" }, 0)
      .to('[data-hero="cue"]',    { opacity: 0, ease: "none" }, 0);
  }
  function heroEntrance() {
    if (!motion) return;
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from('[data-hero-in="eyebrow"]',   { y: 30, opacity: 0, duration: 0.7 })
      .from('[data-hero-in="vi"]',        { scale: 0.7, opacity: 0, duration: 1.1, ease: "power4.out" }, "-=0.3")
      .from('[data-hero-in="tagline"]',   { y: 24, opacity: 0, duration: 0.7 }, "-=0.5")
      .from('[data-hero-in="actions"]',   { y: 20, opacity: 0, duration: 0.6 }, "-=0.4")
      .from('[data-hero-in="platforms"]', { y: 16, opacity: 0, duration: 0.6 }, "-=0.4");
  }

  /* ---------- Regions: pinned horizontal scroll ---------- */
  function setupRegions() {
    const track = $("#regionsTrack");
    const pinEl = $("#regionsPin");
    if (!track || !pinEl) return;
    const vp = track.parentElement;
    if (!motion || isMobile) return; // CSS native horizontal scroll handles fallback
    vp.classList.add("is-pinned");
    const distance = () => track.scrollWidth - window.innerWidth;
    gsap.to(track, {
      x: () => -distance(), ease: "none",
      scrollTrigger: {
        trigger: "#world", start: "top top", end: () => "+=" + distance(),
        pin: pinEl, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 2,
      },
    });
  }

  /* ---------- Sticky stacking cards ---------- */
  function setupStack() {
    if (!motion) return;
    const cards = $$("#stackCards .stack__card");
    cards.forEach((card, i) => {
      gsap.set(card, { transformOrigin: "50% 0%" });
      if (i === cards.length - 1) return;
      gsap.to(card, {
        scale: 0.94, filter: "brightness(0.86)", ease: "none",   // recede gently — keep the photo readable
        scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top top", scrub: true },
      });
    });
  }

  /* ---------- Count-up stats ---------- */
  function setupCounters() {
    $$("[data-count]").forEach((el) => {
      const target = +el.dataset.count;
      if (!motion) { el.textContent = target; return; }
      const obj = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: "top 90%", once: true,
        onEnter: () => gsap.to(obj, { v: target, duration: 1.6, ease: "power2.out", onUpdate: () => (el.textContent = Math.floor(obj.v)) }),
      });
    });
  }

  /* ---------- Velocity-reactive ticker ---------- */
  function setupTicker() {
    const track = $("#tickerTrack");
    if (!track || !motion) return;
    track.style.animation = "none";
    const loop = gsap.to(track, { xPercent: -50, duration: 24, ease: "none", repeat: -1 });
    const skewTo = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3" });
    ScrollTrigger.create({
      onUpdate: (self) => {
        const v = self.getVelocity();
        loop.timeScale((v < 0 ? -1 : 1) * Math.min(5, 1 + Math.abs(v) / 400));
        skewTo(clamp(-6, 6, v / -360));
      },
    });
  }

  /* ---------- Custom cursor ---------- */
  function setupCursor() {
    if (!motion || !finePointer || isTouch) return;
    const cur = $("#cursor"), dot = $("#cursorDot"), label = $("#cursorLabel");
    if (!cur) return;
    html.classList.add("has-cursor");
    const xC = gsap.quickTo(cur, "x", { duration: 0.4, ease: "power3" });
    const yC = gsap.quickTo(cur, "y", { duration: 0.4, ease: "power3" });
    const xD = gsap.quickTo(dot, "x", { duration: 0.09, ease: "power2" });
    const yD = gsap.quickTo(dot, "y", { duration: 0.09, ease: "power2" });
    window.addEventListener("pointermove", (e) => {
      xC(e.clientX); yC(e.clientY); xD(e.clientX); yD(e.clientY);
      cur.classList.add("is-active"); dot.classList.add("is-active");
    }, { passive: true });
    document.addEventListener("pointerleave", () => { cur.classList.remove("is-active"); dot.classList.remove("is-active"); });
    $$("a, button, [data-cursor], [data-tilt], summary").forEach((t) => {
      t.addEventListener("pointerenter", () => { cur.classList.add("is-hover"); label.textContent = t.getAttribute("data-cursor") || ""; });
      t.addEventListener("pointerleave", () => { cur.classList.remove("is-hover"); label.textContent = ""; });
    });
  }

  /* ---------- Magnetic buttons ---------- */
  function setupMagnetic() {
    if (!motion || !finePointer) return;
    $$("[data-magnetic]").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.4);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
      });
      el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- 3D tilt ---------- */
  function setupTilt() {
    if (!motion || !finePointer) return;
    $$("[data-tilt]").forEach((card) => {
      gsap.set(card, { transformPerspective: 850, transformOrigin: "center" });
      const rx = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3" });
      const ry = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3" });
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        rx((-(e.clientY - r.top) / r.height + 0.5) * 14);
        ry(((e.clientX - r.left) / r.width - 0.5) * 14);
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
      });
      card.addEventListener("pointerleave", () => { rx(0); ry(0); });
    });
  }

  /* ---------- FAQ animated open/close ---------- */
  function setupFaq() {
    $$(".faq__item").forEach((item) => {
      const body = $(".faq__body", item);
      if (!body || !motion) return;
      item.addEventListener("toggle", () => {
        if (item.open) gsap.fromTo(body, { height: 0, opacity: 0 }, { height: "auto", opacity: 1, duration: 0.4, ease: "power2.out" });
      });
    });
  }

  /* ---------- Countdown ---------- */
  function setupCountdown() {
    const c = { d: $("#cdDays"), h: $("#cdHours"), m: $("#cdMins"), s: $("#cdSecs") };
    const human = $("#cdHuman");
    if (!c.d) return;
    const tick = () => {
      const diff = LAUNCH - new Date();
      if (diff <= 0) {
        const grid = $("#countdownGrid");
        if (grid) grid.innerHTML = '<div class="countdown__cell" style="grid-column:1/-1"><span class="countdown__num">OUT&nbsp;NOW</span><span class="countdown__label">Welcome to Leonida</span></div>';
        const date = $(".countdown__date"); if (date) date.textContent = "Available worldwide";
        if (human) human.textContent = "";
        return false;
      }
      const s = Math.floor(diff / 1000);
      if (human) {
        const weekends = Math.max(1, Math.round(s / 86400 / 7));
        human.textContent = `That's ~${weekends} weekends between you and Vice City.`;
      }
      c.d.textContent = String(Math.floor(s / 86400)).padStart(3, "0");
      c.h.textContent = String(Math.floor((s % 86400) / 3600)).padStart(2, "0");
      c.m.textContent = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
      c.s.textContent = String(s % 60).padStart(2, "0");
      return true;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Pre-order ribbon + June 25 countdown ---------- */
  function setupPreorder() {
    try { if (localStorage.getItem("gta6-ribbon") === "off") html.classList.add("ribbon-off"); } catch (e) {}
    const closeBtn = $("#ribbonClose");
    closeBtn && closeBtn.addEventListener("click", () => {
      html.classList.add("ribbon-off");
      try { localStorage.setItem("gta6-ribbon", "off"); } catch (e) {}
      if (hasGSAP) ScrollTrigger.refresh();
    });
    const rc = $("#ribbonCount");
    const pc = { d: $("#pcDays"), h: $("#pcHours"), m: $("#pcMins"), s: $("#pcSecs") };
    if (!rc && !pc.d) return;
    const tick = () => {
      const diff = PREORDER - Date.now();
      if (diff <= 0) {
        if (rc) rc.textContent = "Available now";
        if (pc.d) { pc.d.textContent = pc.h.textContent = pc.m.textContent = pc.s.textContent = "00"; }
        return;
      }
      const s = Math.floor(diff / 1000);
      const dd = Math.floor(s / 86400), hh = Math.floor((s % 86400) / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
      if (rc) rc.textContent = dd + "d " + hh + "h " + mm + "m " + ss + "s";
      if (pc.d) {
        pc.d.textContent = String(dd).padStart(2, "0"); pc.h.textContent = String(hh).padStart(2, "0");
        pc.m.textContent = String(mm).padStart(2, "0"); pc.s.textContent = String(ss).padStart(2, "0");
      }
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Lightbox (gallery screenshots + wallpapers) ---------- */
  function setupLightbox() {
    const lb = $("#lightbox"), img = $("#lbImg"), cap = $("#lbCap"), open = $("#lbOpen");
    if (!lb || !img) return;
    const figs = $$("#gallery .shot, #wallpapers .wall").filter((f) => f.querySelector("img"));
    if (!figs.length) return;
    const items = figs.map((f) => f.querySelector("img"));
    let idx = 0;
    const hi = (src) => src.replace(/imwidth=\d+/, "imwidth=2560");
    const labelOf = (f) => { const c = f.querySelector("figcaption"); return c ? c.textContent.trim() : ""; };
    const show = (i) => {
      idx = (i + items.length) % items.length;
      const full = hi(items[idx].getAttribute("src"));
      img.src = full; img.alt = items[idx].alt || "";
      if (cap) cap.textContent = labelOf(figs[idx]);
      if (open) open.href = full;
    };
    const openLb = (i) => { show(i); lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false"); lenis && lenis.stop(); };
    const closeLb = () => { lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true"); lenis && lenis.start(); };
    figs.forEach((f, i) => f.addEventListener("click", (e) => { e.preventDefault(); openLb(i); }));
    $("#lbClose") && $("#lbClose").addEventListener("click", closeLb);
    $("#lbPrev") && $("#lbPrev").addEventListener("click", (e) => { e.stopPropagation(); show(idx - 1); });
    $("#lbNext") && $("#lbNext").addEventListener("click", (e) => { e.stopPropagation(); show(idx + 1); });
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowLeft") show(idx - 1);
      else if (e.key === "ArrowRight") show(idx + 1);
    });
  }

  /* ---------- Trailer modal ---------- */
  function setupTrailer() {
    const modal = $("#trailerModal"), slot = $("#modalVideo");
    if (!modal || !slot) return;
    let last = null;
    const open = (e) => {
      const id = (e && e.currentTarget && e.currentTarget.getAttribute && e.currentTarget.getAttribute("data-open-trailer")) || TRAILER_ID;
      last = document.activeElement;
      slot.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="Grand Theft Auto VI Trailer" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
      modal.classList.add("is-open"); modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden"; lenis?.stop();
      $(".modal__close", modal)?.focus();
    };
    const close = () => {
      modal.classList.remove("is-open"); modal.setAttribute("aria-hidden", "true");
      slot.innerHTML = ""; document.body.style.overflow = ""; lenis?.start(); last?.focus?.({ preventScroll: true });
    };
    $$("[data-open-trailer]").forEach((b) => b.addEventListener("click", open));
    $$("[data-close-trailer]").forEach((b) => b.addEventListener("click", close));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("is-open")) close(); });
  }

  /* ---------- Newsletter ---------- */
  function setupSignup() {
    const form = $("#signupForm"), input = $("#email"), msg = $("#signupMsg");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
      if (!ok) { input.classList.add("is-error"); msg.style.color = "#ff6b6b"; msg.textContent = "Enter a valid email to join the list."; input.focus(); return; }
      input.classList.remove("is-error"); msg.style.color = ""; msg.textContent = "✓ You're on the list. Welcome to Leonida."; form.reset();
    });
    input?.addEventListener("input", () => input.classList.remove("is-error"));
  }

  /* ---------- Hero VI sparkle (glitter dust on the wordmark) ---------- */
  function setupHeroSparkle() {
    if (!motion) return;
    const h1 = $(".hero__title");
    if (!h1) return;
    const canvas = document.createElement("canvas");
    canvas.className = "hero__sparkle";
    canvas.setAttribute("aria-hidden", "true");
    h1.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pts = [], W = 0, H = 0;

    const build = () => {
      const r = h1.getBoundingClientRect();
      if (!r.width || !r.height) return;
      W = canvas.width = Math.round(r.width * 1.24 * dpr);
      H = canvas.height = Math.round(r.height * 1.24 * dpr);
      const fs = parseFloat(getComputedStyle(h1).fontSize) * dpr;
      const m = document.createElement("canvas"); m.width = W; m.height = H;
      const mx = m.getContext("2d");
      mx.font = `${fs}px Anton, "Arial Narrow", Impact, sans-serif`;
      mx.textAlign = "center"; mx.textBaseline = "middle";
      mx.fillText("VI", W / 2, H / 2);
      const data = mx.getImageData(0, 0, W, H).data;
      pts = [];
      let guard = 0;
      while (pts.length < 1400 && guard++ < 80000) {
        const x = (Math.random() * W) | 0;
        // bias the glitter toward the lower body of the glyphs
        const y = (H * (0.3 + 0.7 * Math.sqrt(Math.random()))) | 0;
        if (data[(y * W + x) * 4 + 3] > 128) {
          pts.push({ x, y, oy: y, s: (0.6 + Math.random() * 1.7) * dpr, p: Math.random() * Math.PI * 2, v: 0.03 + Math.random() * 0.14, hue: Math.random() });
        }
      }
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(build, 50));
    else build();
    window.addEventListener("resize", build);

    let running = true;
    ScrollTrigger.create({
      trigger: "#hero", start: "top bottom", end: "bottom top",
      onToggle: (s) => { running = s.isActive; if (running) requestAnimationFrame(loop); },
    });
    const t0 = performance.now();
    function loop() {
      if (!running) return;
      const t = (performance.now() - t0) / 1000;
      const al = audioGetLevel ? audioGetLevel() : 0;          // music drives the shimmer
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (const pt of pts) {
        const tw = Math.abs(Math.sin(t * (1.4 + pt.v * 9) + pt.p));
        pt.y -= pt.v * (1 + al * 2.4) * dpr;                  // slow rise (faster with the beat)…
        if (pt.y < pt.oy - 44 * dpr) pt.y = pt.oy;            // …then settle home
        const fade = 1 - Math.min(1, (pt.oy - pt.y) / (46 * dpr));
        const a = Math.min(1, (0.12 + 0.88 * tw) * (0.35 + 0.65 * fade) * (1 + al * 1.6));
        const c = pt.hue < 0.45 ? "255,255,255" : pt.hue < 0.8 ? "255,130,205" : "160,235,255";
        ctx.fillStyle = "rgba(" + c + "," + a.toFixed(3) + ")";
        ctx.fillRect(pt.x, pt.y, pt.s, pt.s);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Text decode/scramble ---------- */
  const SCRAMBLE_CHARS = "█▓▒░<>/\\|VI$#%&";
  function scrambleText(el, duration = 700, targetText = null) {
    if (reduceMotion || el.dataset.scrambling) return;
    el.dataset.scrambling = "1";
    const finalText = targetText != null ? targetText : (el.dataset.finalText || el.textContent);
    if (targetText == null) el.dataset.finalText = finalText;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const lock = Math.floor(finalText.length * p);
      let out = finalText.slice(0, lock);
      for (let i = lock; i < finalText.length; i++) {
        out += finalText[i] === " " ? " " : SCRAMBLE_CHARS[(Math.random() * SCRAMBLE_CHARS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(tick);
      else { el.textContent = finalText; delete el.dataset.scrambling; }
    };
    requestAnimationFrame(tick);
  }
  function setupScramble() {
    if (!motion) return;
    $$(".section-kicker").forEach((k) => {
      ScrollTrigger.create({ trigger: k, start: "top 88%", once: true, onEnter: () => scrambleText(k, 800) });
    });
    if (finePointer) $$(".nav__link").forEach((a) => a.addEventListener("pointerenter", () => scrambleText(a, 380)));
  }

  /* ---------- Vice City clock ---------- */
  function setupClock() {
    const el = $("#viceClock");
    if (!el) return;
    let fmt;
    try {
      fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York", timeZoneName: "short" });
    } catch (e) { el.remove(); return; }
    const tick = () => { el.textContent = "Vice City · " + fmt.format(new Date()); };
    tick();
    setInterval(tick, 10000);
  }

  /* ---------- Live intel ticker ---------- */
  function setupTickerLive() {
    const stats = { units: 12408, heat: 91, wanted: 3121 };
    const render = () => {
      $$("[data-live]").forEach((b) => {
        const k = b.dataset.live;
        b.textContent = k === "heat" ? stats.heat + "°F" : stats[k].toLocaleString("en-US");
      });
    };
    render();
    setInterval(() => {
      stats.units = Math.max(9000, stats.units + ((Math.random() * 18 - 6) | 0));
      stats.wanted += (Math.random() * 5) | 0;
      if (Math.random() < 0.25) stats.heat = clamp(84, 97, stats.heat + (Math.random() < 0.5 ? -1 : 1));
      render();
    }, 3500);
  }

  /* ---------- Command palette (⌘K / "/") ---------- */
  function setupPalette() {
    const root = $("#palette"), input = $("#paletteInput"), list = $("#paletteList");
    if (!root || !input || !list) return;
    const ACTIONS = [
      { label: "Watch Trailer 2", hint: "play", run: () => $('[data-open-trailer="VQRLujxTm3c"]')?.click() },
      { label: "Watch Trailer 1", hint: "play", run: () => $(".trailer__poster")?.click() },
      { label: "Toggle Sound", hint: "audio", run: () => $("#audioToggle")?.click() },
      { label: "Toggle Day / Night", hint: "sky", run: () => skyCtl && skyCtl.toggle() },
      { label: "Build Notes", hint: "colophon", run: () => openNotes && openNotes() },
      ...[["Top", "#top"], ["Trailer", "#trailer"], ["Story", "#story"], ["The Cast", "#cast"], ["The World", "#world"], ["Features", "#features"], ["The Garage", "#garage"], ["Gallery", "#gallery"], ["Editions", "#editions"], ["FAQ", "#faq"], ["Wishlist", "#preorder"]]
        .map(([label, href]) => ({ label, hint: "go to", run: () => (curtainGo ? curtainGo(href) : scrollTo(href)) })),
    ];
    let filtered = ACTIONS, sel = 0, lastFocus = null;
    const render = () => {
      list.innerHTML = "";
      filtered.forEach((a, i) => {
        const li = document.createElement("li");
        if (i === sel) li.className = "is-sel";
        li.innerHTML = `<b>${a.label}</b><span class="meta-label">${a.hint}</span>`;
        li.addEventListener("click", () => { close(); a.run(); });
        li.addEventListener("pointerenter", () => { if (sel !== i) { sel = i; render(); } });
        list.appendChild(li);
      });
    };
    const open = () => {
      lastFocus = document.activeElement;
      root.classList.add("is-open"); root.setAttribute("aria-hidden", "false");
      input.value = ""; filtered = ACTIONS; sel = 0; render();
      lenis?.stop(); input.focus();
    };
    const close = () => {
      root.classList.remove("is-open"); root.setAttribute("aria-hidden", "true");
      lenis?.start(); lastFocus?.focus?.({ preventScroll: true });
    };
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      filtered = ACTIONS.filter((a) => (a.label + " " + a.hint).toLowerCase().includes(q));
      sel = 0; render();
    });
    document.addEventListener("keydown", (e) => {
      const isOpen = root.classList.contains("is-open");
      const inField = /input|textarea/i.test(document.activeElement?.tagName || "");
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (!isOpen && e.key === "/" && !inField)) {
        e.preventDefault(); isOpen ? close() : open(); return;
      }
      if (!isOpen) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(filtered.length - 1, sel + 1); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); render(); }
      else if (e.key === "Enter") { e.preventDefault(); const a = filtered[sel]; if (a) { close(); a.run(); } }
    });
    $("#paletteHint")?.addEventListener("click", open);
    $$("[data-close-palette]").forEach((el) => el.addEventListener("click", close));
  }

  /* ---------- Chapter HUD ---------- */
  function setupHud() {
    const links = $$("#hud a");
    if (!links.length) return;
    links.forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      const href = a.getAttribute("href");
      if (curtainGo) curtainGo(href); else scrollTo(href);
    }));
    if (!motion) return;
    links.forEach((a) => {
      const sec = $(a.getAttribute("href"));
      if (!sec) return;
      ScrollTrigger.create({
        trigger: sec, start: "top 55%", end: "bottom 45%",
        onToggle: (self) => {
          if (self.isActive) { links.forEach((l) => l.classList.remove("is-active")); a.classList.add("is-active"); }
        },
      });
    });
  }

  /* ---------- Build notes (colophon) ---------- */
  function setupNotes() {
    const root = $("#notes");
    if (!root) return;
    let lastFocus = null;
    openNotes = () => {
      lastFocus = document.activeElement;
      root.classList.add("is-open"); root.setAttribute("aria-hidden", "false");
      lenis?.stop(); $(".notes__close", root)?.focus();
    };
    const close = () => {
      root.classList.remove("is-open"); root.setAttribute("aria-hidden", "true");
      lenis?.start(); lastFocus?.focus?.({ preventScroll: true });
    };
    $("#colophonBtn")?.addEventListener("click", openNotes);
    $$("[data-close-notes]").forEach((el) => el.addEventListener("click", close));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("is-open")) close(); });
  }

  /* ---------- Nav, scrollspy, progress, to-top ---------- */
  function setupChrome() {
    const nav = $("#nav"), navToggle = $("#navToggle"), navLinks = $("#navLinks");
    const progress = $("#scrollProgress"), toTop = $("#toTop");

    const closeMenu = () => { nav.classList.remove("is-open"); navToggle.setAttribute("aria-expanded", "false"); };
    navToggle?.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    // smooth anchor scroll for all in-page links; curtain transition for nav links
    $$('a[href^="#"]').forEach((a) => {
      const href = a.getAttribute("href");
      if (href.length < 2) return;
      a.addEventListener("click", (e) => {
        e.preventDefault(); closeMenu();
        if (a.hasAttribute("data-transition") && curtainGo) curtainGo(href);
        else scrollTo(href);
      });
    });

    const onScroll = () => {
      const top = window.scrollY || html.scrollTop;
      nav.classList.toggle("is-stuck", top > 30);
      if (toTop) toTop.classList.toggle("is-visible", top > window.innerHeight * 0.8);
      if (progress) {
        const max = html.scrollHeight - html.clientHeight;
        progress.style.transform = `scaleX(${max > 0 ? top / max : 0})`;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    toTop?.addEventListener("click", () => { if (curtainGo) curtainGo("#top"); else scrollTo("#top"); });

    // scrollspy
    const links = $$(".nav__link");
    const map = new Map();
    links.forEach((l) => { const s = $(l.getAttribute("href")); if (s) map.set(s, l); });
    if (map.size && "IntersectionObserver" in window) {
      const spy = new IntersectionObserver((ents) => {
        ents.forEach((e) => { if (e.isIntersecting) { links.forEach((l) => l.classList.remove("is-active")); map.get(e.target)?.classList.add("is-active"); } });
      }, { threshold: 0.4, rootMargin: "-25% 0px -55% 0px" });
      map.forEach((_, s) => spy.observe(s));
    }
  }

  /* ---------- Preloader (cinematic boot) ---------- */
  const BOOT_MSGS = ["ENTERING LEONIDA", "CALIBRATING NEON", "FLOODING THE CANALS", "SPAWNING TRAFFIC", "TUNING THE RADIO", "WELCOME TO VICE CITY"];
  function runPreloader(onDone) {
    const pre = $("#preloader"), fill = $("#preloaderFill"), pct = $("#preloaderPct"), msg = $("#preloaderMsg");
    document.body.style.overflow = "hidden"; lenis?.stop();
    const finish = () => {
      pre?.classList.add("is-done"); document.body.style.overflow = ""; lenis?.start();
      onDone(); if (hasGSAP) ScrollTrigger.refresh();
    };
    if (!pre || reduceMotion) { if (fill) fill.style.width = "100%"; if (pct) pct.textContent = "100"; finish(); return; }
    let p = 0, mi = 0, cyc = null;
    // glitch a message in: a few scramble frames, then lock the text
    const setMsg = (text) => {
      if (!msg) return;
      let f = 0;
      const fr = () => {
        if (f++ < 5) {
          msg.textContent = text.split("").map((ch) => (ch === " " ? " " : Math.random() < 0.5 ? ch : SCRAMBLE_CHARS[(Math.random() * SCRAMBLE_CHARS.length) | 0])).join("");
          setTimeout(fr, 45);
        } else msg.textContent = text;
      };
      fr();
    };
    cyc = setInterval(() => {
      mi++;
      if (mi >= BOOT_MSGS.length - 1 || p >= 100) { clearInterval(cyc); cyc = null; return; }
      setMsg(BOOT_MSGS[mi]);
    }, 460);
    const step = () => {
      p = Math.min(100, p + Math.random() * 15 + 6);
      if (fill) fill.style.width = p + "%";
      if (pct) pct.textContent = Math.floor(p);
      if (p < 100) setTimeout(step, 140);
      else {
        if (cyc) { clearInterval(cyc); cyc = null; }
        setMsg("WELCOME TO VICE CITY");
        setTimeout(finish, 540);
      }
    };
    step();
  }

  /* ---------- WebGL shader hero ---------- */
  function setupHeroShader() {
    if (!motion) return;
    const canvas = document.getElementById("heroCanvas");
    if (!canvas) return;
    let gl;
    try { gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl"); } catch (e) { gl = null; }
    if (!gl) return;

    const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p,0.0,1.0); }";
    const FRAG = `precision highp float;
      uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_scroll;
      uniform float u_base; uniform float u_flash; uniform float u_audio;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453123); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        float a=hash(i), b=hash(i+vec2(1.0,0.0)), c=hash(i+vec2(0.0,1.0)), d=hash(i+vec2(1.0,1.0));
        return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
      float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.02; a*=0.5; } return v; }
      // Sea-surface height in world-plane coords: two CROSSING swells (2D interference, not flat
      // stripes) + organic chop, all rolling toward the viewer over time.
      float seaH(vec2 w, float t){
        w.y -= t * 0.55;
        float h = 0.0;
        h += sin(w.y*2.0 + w.x*0.7 + t*0.20) * 0.50;
        h += sin(w.y*3.1 - w.x*1.3 - t*0.30) * 0.32;
        h += noise(w*1.6 + vec2(0.0,   -t*0.5)) * 0.70;
        h += noise(w*3.4 + vec2(t*0.3,  -t*0.8)) * 0.36;
        return h;
      }
      // Lunar relief height field (regolith + crater bumps) for normal-mapped shading.
      float moonH(vec2 p){ return noise(p) + 0.5*noise(p*2.3 + 4.1); }
      // Sky colour at a given vertical coord — factored out so the ocean can REFLECT it.
      vec3 skyAt(float y, float u){
        vec3 day = mix(vec3(0.07,0.03,0.16), vec3(0.45,0.08,0.34), smoothstep(0.0,0.62,y));
        day = mix(day, vec3(1.0,0.42,0.20), smoothstep(0.52,0.9,y));
        day = mix(day, vec3(1.0,0.84,0.45), smoothstep(0.84,1.0,y));
        vec3 night = mix(vec3(0.015,0.02,0.06), vec3(0.05,0.05,0.14), smoothstep(0.0,0.6,y));
        night = mix(night, vec3(0.09,0.09,0.26), smoothstep(0.55,0.92,y));
        night = mix(night, vec3(0.18,0.14,0.36), smoothstep(0.88,1.0,y));
        return mix(day, night, smoothstep(0.1, 0.8, u));
      }
      void main(){
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        float aspect = u_res.x / u_res.y;
        // Day -> night driven by scroll: sun greets you at the top, sinks as you scroll, moon rises.
        float u = clamp(u_base + u_scroll * (1.0 - u_base), 0.0, 1.0);

        // sky: warm day -> cool night (factored into skyAt so the ocean can reflect it)
        vec3 col = skyAt(uv.y, u);

        float h = fbm(vec2(uv.x*3.0 + u_time*0.05, uv.y*3.0 - u_time*0.02));
        col += vec3(0.5,0.2,0.35) * h * 0.10 * smoothstep(0.3,1.0,uv.y) * (1.0 - u*0.75);

        // SUN — sinks below the horizon as you scroll
        float sunFade = 1.0 - smoothstep(0.28, 0.6, u);
        vec2 sc = vec2(0.5 + u_mouse.x*0.03, 0.66 + u_mouse.y*0.02 - u*0.6);
        vec2 ds = uv - sc; ds.x *= aspect; float rs = length(ds);
        float core = smoothstep(0.30, 0.286, rs);
        float bands = step(0.0, sin(uv.y*150.0));
        float bmask = smoothstep(sc.y, sc.y-0.16, uv.y);
        core *= mix(1.0, bands, bmask);
        vec3 sunc = mix(vec3(1.0,0.95,0.6), vec3(1.0,0.25,0.55), clamp((sc.y-uv.y)*3.0+0.5, 0.0, 1.0));
        col = mix(col, sunc, core * sunFade);
        col += vec3(1.0,0.4,0.45) * exp(-rs*3.2) * 0.5 * sunFade * (1.0 + u_audio*1.4);
        col += sunc * exp(-rs*5.0) * core * u_audio * 0.8 * sunFade;   // beat bloom on the disc

        // MOON — premium full moon: maria, bump-lit craters, ray system, limb darkening, corona
        float moonFade = smoothstep(0.42, 0.8, u);
        vec2 mc = vec2(0.5 + u_mouse.x*0.02, 0.16 + u*0.48 + u_mouse.y*0.015);
        vec2 dm = uv - mc; dm.x *= aspect; float rm = length(dm);
        float mr = 0.23;
        vec2 nd = dm / mr;                                   // disc space, |nd|<1 inside
        float r2 = dot(nd, nd);
        float disc = smoothstep(1.0, 0.975, sqrt(r2));       // crisp anti-aliased rim
        float zc = sqrt(max(0.0, 1.0 - r2));                 // sphere normal z
        // crater / regolith relief, shaded by a grazing light so craters read in 3D
        vec2 rp = nd * 5.0 + 9.0;
        float Hm  = moonH(rp);
        float Hmx = moonH(rp + vec2(0.05, 0.0)) - Hm;
        float Hmy = moonH(rp + vec2(0.0, 0.05)) - Hm;
        vec3 Nm = normalize(vec3(-Hmx * 7.0, -Hmy * 7.0, 1.0));
        float relief = clamp(dot(Nm, normalize(vec3(-0.4, 0.5, 0.8))), 0.0, 1.0);
        // maria (dark basaltic seas) over bright highlands
        float maria = smoothstep(0.5, 0.82, moonH(nd * 1.55 + 21.0));
        float albedo = 0.96 - 0.44 * maria + (Hm - 0.7) * 0.16;
        float limb = mix(0.74, 1.0, zc);                     // limb darkening
        vec3 base = mix(vec3(0.80,0.83,0.94), vec3(0.93,0.95,1.0), 1.0 - maria);
        vec3 moonCol = base * albedo * limb * (0.60 + 0.55 * relief);
        // Tycho-style ray crater: bright core + radial rays
        vec2 ty = nd - vec2(-0.22, -0.46); float tyd = length(ty);
        float rays = pow(max(0.0, sin(atan(ty.y, ty.x) * 15.0) * 0.5 + 0.5), 5.0) * exp(-tyd * 3.2) * smoothstep(0.03, 0.26, tyd);
        moonCol += vec3(0.92,0.94,1.0) * (exp(-tyd * 17.0) * 0.55 + rays * 0.28);
        // cool atmospheric rim light
        moonCol += vec3(0.55,0.70,1.0) * pow(1.0 - zc, 3.5) * 0.32;
        col = mix(col, moonCol, disc * moonFade);
        // layered corona / halo
        col += vec3(0.50,0.64,1.0) * exp(-rm * 3.0) * 0.42 * moonFade * (1.0 + u_audio * 1.1);
        col += vec3(0.80,0.88,1.0) * exp(-rm * 7.5) * 0.34 * moonFade;
        col += vec3(0.92,0.95,1.0) * exp(-rm * 16.0) * disc * u_audio * 0.7 * moonFade;

        // OCEAN — ultra-real sea: Fresnel sky reflection + sun/moon specular + crossing-swell chop
        float horizon = 0.32;
        float wmask = smoothstep(horizon, horizon - 0.006, uv.y);
        float fd = max(horizon - uv.y, 0.0);                 // 0 at horizon -> 0.32 near viewer (clamp avoids NaN)
        float dist = min(1.0 / (fd + 0.035), 20.0);           // perspective distance (capped: kills horizon moire)
        float nightX = smoothstep(0.42, 0.7, u);
        float bodyX = mix(sc.x, mc.x, nightX);
        float glow  = max(sunFade, moonFade);
        float moonDim = mix(1.0, 0.30, nightX);              // moonlight on water is far dimmer than sunlight
        // world-plane coords give the waves true 2D structure (not flat horizontal lines)
        vec2 world = vec2((uv.x - 0.5) * aspect * dist * 0.55, dist);
        float sh  = seaH(world, u_time);
        float shx = seaH(world + vec2(0.07, 0.0), u_time) - sh;  // x-slope -> reflection wobble + facet flash
        float wrelief = smoothstep(-0.6, 1.3, sh);               // wave light/shade
        float ampl = smoothstep(0.0, 0.05, fd);                  // calm the far sea, churn the near sea

        // 1) REFLECTED SKY — mirror the sky across the horizon, wobbled by the wave slope.
        //    This is what makes it read as real water: the sea shows the sky back to you.
        float distort = shx * (0.04 + 0.5 * fd) * ampl;
        vec3 skyRefl = skyAt(clamp(horizon + fd + distort, 0.0, 1.0), u);
        // 2) WATER BODY — the colour you see looking INTO the water (deepens toward the viewer)
        vec3 bodyDay   = mix(vec3(0.10,0.21,0.30), vec3(0.03,0.09,0.17), smoothstep(0.0,0.18,fd));
        vec3 bodyNight = mix(vec3(0.02,0.035,0.07), vec3(0.004,0.008,0.022), smoothstep(0.0,0.18,fd));
        vec3 waterBody = mix(bodyDay, bodyNight, nightX);
        // 3) FRESNEL — water mirrors the sky at the grazing horizon, goes see-through near the viewer.
        float fres = mix(0.94, 0.10, smoothstep(0.0, 0.26, fd));
        fres = clamp(fres + shx * 0.22 * ampl, 0.04, 0.98);      // tilted wave facets flash the sky
        vec3 waterCol = mix(waterBody, skyRefl, fres);
        waterCol *= 0.72 + 0.4 * wrelief * ampl;                 // crest/trough relief shading

        // SUN / MOON REFLECTION — ONE clean mirrored column directly beneath the body: narrow at the
        // horizon, widening gently toward the viewer, soft falloff. A slow, gentle vertical shimmer —
        // NO scattered/rapid glints (deliberately no sparkle term). Just the proper reflection shape.
        vec3 streakCol = mix(vec3(1.0,0.66,0.40), vec3(0.62,0.72,0.92), nightX);
        float reflX = bodyX + shx * (0.03 + 0.32 * fd) * ampl;                              // soft wobble
        float colMask = exp(-pow((uv.x - reflX) * aspect, 2.0) / (0.0016 + fd * 0.085));    // widens toward viewer
        float ripple  = 0.74 + 0.26 * sin(world.y * 1.5 - u_time * 0.8);                    // slow, gentle shimmer
        float column  = colMask * exp(-fd * 1.85) * ripple;
        waterCol += streakCol * column * 1.25 * glow * moonDim;

        col = mix(col, waterCol, wmask);
        // soft glow line right on the waterline under the body
        col += streakCol * exp(-abs(uv.y - horizon) * 70.0) * 0.28 * glow * moonDim;

        // stars brighten toward night
        vec2 sv = uv * vec2(260.0, 170.0);
        float rnd = hash(floor(sv));
        vec2 fp = fract(sv) - 0.5;
        float star = step(0.986, rnd) * smoothstep(0.36, 0.0, length(fp));
        col += star * vec3(1.0) * (0.45 + 0.55*sin(u_time*3.0 + rnd*40.0)) * smoothstep(0.45,1.0,uv.y) * (0.35 + u*1.2);

        // night-only diamond glint stars (cross flare)
        vec2 gv = uv * vec2(26.0, 17.0);
        float grnd = hash(floor(gv) + 31.7);
        vec2 gp = fract(gv) - 0.5;
        float glintSel = step(0.93, grnd);
        float tw2 = 0.45 + 0.55*sin(u_time*2.2 + grnd*80.0);
        float crossA = max(0.0, 1.0 - 16.0*abs(gp.x)) * max(0.0, 1.0 - 3.5*abs(gp.y));
        float crossB = max(0.0, 1.0 - 16.0*abs(gp.y)) * max(0.0, 1.0 - 3.5*abs(gp.x));
        col += vec3(0.9,0.95,1.0) * glintSel * (crossA + crossB) * tw2 * u * smoothstep(0.36, 0.6, uv.y) * 0.7;

        // shooting star (night only, every few seconds)
        float scyc = floor(u_time / 6.0);
        float sprg = fract(u_time / 6.0);
        float sr1 = hash(vec2(scyc, 1.0));
        float sr2 = hash(vec2(scyc, 7.0));
        float appear = step(0.3, sr1);
        vec2 P = vec2(uv.x*aspect, uv.y);
        vec2 hd = vec2((0.12 + 0.6*sr2)*aspect, 0.96 - 0.2*sr1) + normalize(vec2(0.8, -0.35)) * sprg * 1.1;
        vec2 dirN = normalize(vec2(0.8, -0.35));
        vec2 relP = P - hd;
        float along = clamp(dot(relP, -dirN), 0.0, 0.22);
        float dline = length(relP + dirN*along);
        float env = smoothstep(0.0, 0.06, sprg) * smoothstep(0.5, 0.3, sprg);
        float meteor = exp(-dline*240.0) * exp(-along*14.0) * env * appear;
        col += vec3(1.0, 0.96, 0.86) * meteor * 1.1 * smoothstep(0.6, 0.9, u);
        col += vec3(0.62,0.7,1.0) * clamp(u_flash, 0.0, 1.0) * smoothstep(0.22, 0.9, uv.y);

        col += (hash(uv*u_res.xy + fract(u_time)) - 0.5) * 0.05;
        col *= 1.0 - 0.45*pow(length((uv-0.5)*vec2(aspect,1.0)), 2.2);
        gl_FragColor = vec4(col, 1.0);
      }`;
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("hero shader compile error:", gl.getShaderInfoLog(s)); return null; } return s; };
    const vs = make(gl.VERTEX_SHADER, VERT), fs = make(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = { res: gl.getUniformLocation(prog, "u_res"), time: gl.getUniformLocation(prog, "u_time"), mouse: gl.getUniformLocation(prog, "u_mouse"), scroll: gl.getUniformLocation(prog, "u_scroll"), base: gl.getUniformLocation(prog, "u_base"), flash: gl.getUniformLocation(prog, "u_flash"), audio: gl.getUniformLocation(prog, "u_audio") };

    html.classList.add("webgl");
    let mx = 0, my = 0, scrollP = 0, running = true, flashV = 0;

    // Start on the daytime sun; scrolling scrubs the sky from day -> night (moon rises).
    // ⌘K "Toggle Day / Night" flips the resting state.
    const baseObj = { v: 0 };
    skyCtl = {
      get base() { return baseObj.v; },
      toggle() {
        const target = baseObj.v > 0.5 ? 0 : 1;
        if (gsap) gsap.to(baseObj, { v: target, duration: 1.8, ease: "power2.inOut" });
        else baseObj.v = target;
        return target;
      },
    };

    // rare distant lightning while the sky is dark
    (function scheduleFlash() {
      setTimeout(() => {
        const effU = baseObj.v + scrollP * (1 - baseObj.v);
        if (running && effU > 0.75) {
          flashV = 0.8;
          setTimeout(() => { flashV = Math.max(flashV, 0.55); }, 90);
        }
        scheduleFlash();
      }, 8000 + Math.random() * 12000);
    })();
    window.addEventListener("pointermove", (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    const resize = () => { const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2); canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; gl.viewport(0, 0, canvas.width, canvas.height); };
    resize(); window.addEventListener("resize", resize);
    ScrollTrigger.create({ trigger: "#hero", start: "top top", end: "+=110%", onUpdate: (self) => (scrollP = self.progress) });
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) requestAnimationFrame(loop); }, { threshold: 0 }).observe(document.getElementById("hero"));
    const t0 = performance.now();
    function loop() {
      if (!running) return;
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.time, (performance.now() - t0) / 1000);
      gl.uniform2f(U.mouse, mx, my);
      gl.uniform1f(U.scroll, scrollP);
      gl.uniform1f(U.base, baseObj.v);
      flashV *= 0.88;
      gl.uniform1f(U.flash, flashV);
      gl.uniform1f(U.audio, audioGetLevel ? audioGetLevel() : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Scroll-morphing particles: sphere -> VI -> city ---------- */
  function setupMorph() {
    if (!motion || !window.THREE) return;
    const canvas = document.getElementById("blobCanvas");
    if (!canvas) return;
    const T = window.THREE;
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !isMobile }); } catch (e) { return; }
    const DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    renderer.setPixelRatio(DPR);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(50, 1, 0.1, 100); camera.position.z = 5;

    const N = isMobile ? 5000 : 13000;
    const sphere = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const phi = Math.acos(1 - 2 * (i + 0.5) / N);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.55;
      sphere[i*3] = r * Math.sin(phi) * Math.cos(theta);
      sphere[i*3+1] = r * Math.cos(phi);
      sphere[i*3+2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const fromCanvas = (draw, W, H, sx, sy, depth) => {
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; draw(x, W, H);
      const d = x.getImageData(0, 0, W, H).data, pts = [];
      for (let y = 0; y < H; y += 2) for (let px = 0; px < W; px += 2) if (d[(y*W+px)*4+3] > 128) pts.push([px, y]);
      const a = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const p = pts.length ? pts[(Math.random()*pts.length)|0] : [W/2, H/2];
        a[i*3] = (p[0]/W - 0.5) * sx;
        a[i*3+1] = -(p[1]/H - 0.5) * sy;
        a[i*3+2] = (Math.random()-0.5) * depth;
      }
      return a;
    };
    const vi = fromCanvas((x,W,H)=>{ x.textAlign="center"; x.textBaseline="middle"; x.font='210px Anton,"Arial Narrow",Impact,sans-serif'; x.fillText("VI", W/2, H/2+8); }, 512, 320, 4.6, 2.9, 0.28);
    // A recognizable Vice City skyline: sun on the horizon + varied buildings + framing palms.
    const city = fromCanvas((x,W,H)=>{
      x.beginPath(); x.arc(W*0.5, H*0.56, 74, 0, Math.PI*2); x.fill();          // synthwave sun
      let px = 34;
      while (px < W-34) {
        const bw = 20+Math.random()*46, bh = 80+Math.random()*170;
        x.fillRect(px, H-bh, bw, bh-30);                                        // tower
        if (Math.random() > 0.55) x.fillRect(px+bw*0.4, H-bh-16, 3, 16);        // antenna
        px += bw + 6 + Math.random()*10;
      }
      x.fillRect(0, H-30, W, 30);                                               // ground
      const palm = (cx)=>{ x.fillRect(cx-3, H-158, 6, 128); for(let i=-3;i<=3;i++){ x.save(); x.translate(cx, H-158); x.rotate(i*0.42); x.fillRect(-2,-2,56,5); x.restore(); } };
      palm(66); palm(W-66);                                                     // framing palms
    }, 720, 360, 5.6, 2.8, 0.5);

    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(sphere.slice(), 3));
    geo.setAttribute("aP0", new T.BufferAttribute(sphere, 3));
    geo.setAttribute("aP1", new T.BufferAttribute(vi, 3));
    geo.setAttribute("aP2", new T.BufferAttribute(city, 3));
    const rnd = new Float32Array(N); for (let i = 0; i < N; i++) rnd[i] = Math.random();
    geo.setAttribute("aRnd", new T.BufferAttribute(rnd, 1));

    const uniforms = { uMorph: { value: 0 }, uTime: { value: 0 }, uSize: { value: DPR * 11.0 } };
    const VERT = `
      attribute vec3 aP0; attribute vec3 aP1; attribute vec3 aP2; attribute float aRnd;
      uniform float uMorph; uniform float uTime; uniform float uSize;
      varying float vY; varying float vR;
      void main(){
        vec3 a = uMorph < 1.0 ? aP0 : aP1;
        vec3 b = uMorph < 1.0 ? aP1 : aP2;
        float f = smoothstep(0.0, 1.0, uMorph < 1.0 ? uMorph : uMorph - 1.0);
        vec3 pos = mix(a, b, f);
        pos += 0.05 * sin(uTime * 1.4 + aRnd * 40.0 + pos.yzx * 2.5);
        vY = pos.y; vR = aRnd;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = uSize * (1.0 / -mv.z) * (0.6 + 0.7 * aRnd);
        gl_Position = projectionMatrix * mv;
      }`;
    const FRAG = `
      precision highp float; varying float vY; varying float vR;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.05, d);
        vec3 violet=vec3(0.55,0.22,0.95), pink=vec3(1.0,0.18,0.55), cyan=vec3(0.2,0.9,1.0), orange=vec3(1.0,0.6,0.2);
        float t = clamp(vY * 0.32 + 0.5, 0.0, 1.0);
        vec3 col = mix(violet, pink, t);
        col = mix(col, orange, smoothstep(0.8, 1.0, t));
        col = mix(col, orange, smoothstep(0.9, 1.0, t) * 0.5);
        col = mix(col, cyan, smoothstep(0.7, 1.0, vR) * 0.28);   // a touch of cool sparkle, mostly warm
        gl_FragColor = vec4(col, alpha * 0.95);
      }`;
    const mat = new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const points = new T.Points(geo, mat); points.frustumCulled = false; scene.add(points);

    const size = () => { const r = canvas.getBoundingClientRect(); if (!r.width) return; renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); };
    size(); window.addEventListener("resize", size);
    let mx = 0, my = 0;
    window.addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
    ScrollTrigger.create({ trigger: "#immerse", start: "top top", end: "+=170%", pin: "#immerse", scrub: 1, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 1, onUpdate: (s) => (uniforms.uMorph.value = s.progress * 2.0) });
    let running = true, spin = 0;
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) { size(); requestAnimationFrame(loop); } }, { threshold: 0 }).observe(document.getElementById("immerse"));
    const t0 = performance.now();
    function loop() {
      if (!running) return;
      uniforms.uTime.value = (performance.now() - t0) / 1000;
      spin += 0.0016;
      points.rotation.y = spin + mx * 0.5;
      points.rotation.x += (my * 0.35 - points.rotation.x) * 0.05;
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Scroll-scrubbed reel: scrolling drives video.currentTime (rockstargames.com/VI style) ---------- */
  function setupReel() {
    const sec = $("#reel"), pin = $("#reelPin"), v = $("#reelVideo");
    if (!sec || !v) return;
    const src = v.getAttribute("data-scrub-src");
    if (!src) return;
    v.muted = true;
    let dur = 0, target = 0, raf = 0, running = false, loaded = false;
    const loadOnce = () => { if (loaded) return; loaded = true; v.src = src; v.load(); };  // lazy: never at boot
    function tick() {
      raf = 0;
      if (!dur || !running) return;
      const want = Math.max(0.03, Math.min(dur - 0.05, target * dur));
      const cur = v.currentTime;
      if (Math.abs(want - cur) > 0.006) {            // lerp toward the scroll target → smooth scrub
        try { v.currentTime = cur + (want - cur) * 0.22; } catch (e) {}
        raf = requestAnimationFrame(tick);
      }
    }
    const kick = () => { if (motion && running && dur && !raf) raf = requestAnimationFrame(tick); };
    v.addEventListener("loadedmetadata", () => { dur = v.duration || 0; try { v.currentTime = 0.04; } catch (e) {} kick(); });
    if (!motion) {                                    // reduced-motion: load a static first frame when near, no scrub
      new IntersectionObserver(([e]) => { if (e.isIntersecting) loadOnce(); }, { rootMargin: "200px" }).observe(sec);
      return;
    }
    ScrollTrigger.create({
      trigger: sec, start: "top top", end: "+=220%", pin: pin, anticipatePin: 1,
      invalidateOnRefresh: true, refreshPriority: 0,
      onUpdate: (s) => { target = s.progress; kick(); },
    });
    // lazy-load the clip only as the section approaches (never at page boot), then drive the scrub
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) { loadOnce(); v.pause(); kick(); } }, { rootMargin: "300px", threshold: 0 }).observe(sec);
  }

  /* ---------- Low-poly 3D car with drag-orbit ---------- */
  function setupCar() {
    if (!motion || !window.THREE) return;
    const canvas = document.getElementById("carCanvas");
    const wrap = document.getElementById("garage");
    if (!canvas || !wrap) return;
    const T = window.THREE;
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(42, 1, 0.1, 100); camera.position.set(0, 1.5, 6.5); camera.lookAt(0, 0.35, 0);

    scene.add(new T.AmbientLight(0x6a5a8a, 1.1));
    const key = new T.DirectionalLight(0xffffff, 0.7); key.position.set(3, 7, 5); scene.add(key);
    [[0xff2e88, 22, -3.5, 1.4, 2.5], [0x21e6c1, 16, 3.5, 1.0, -2.0], [0x7b2ff7, 14, 0, 2.4, -3.5]].forEach(([c, i, x, y, z]) => { const pl = new T.PointLight(c, i, 22); pl.position.set(x, y, z); scene.add(pl); });

    const car = new T.Group();
    const paint = new T.MeshStandardMaterial({ color: 0x14111c, metalness: 0.75, roughness: 0.28, flatShading: true });
    const glass = new T.MeshStandardMaterial({ color: 0x0a0a14, metalness: 0.9, roughness: 0.08 });
    const addBox = (w, h, d, mtl, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mtl); m.position.set(x, y, z); car.add(m); return m; };
    addBox(3.7, 0.42, 1.5, paint, 0, 0.32, 0);
    addBox(3.5, 0.5, 1.42, paint, 0, 0.62, 0);
    addBox(1.7, 0.5, 1.28, glass, -0.15, 1.0, 0);
    addBox(1.2, 0.34, 1.38, paint, 1.25, 0.74, 0);
    const wheelGeo = new T.CylinderGeometry(0.44, 0.44, 0.32, 18);
    const tyre = new T.MeshStandardMaterial({ color: 0x07070d, metalness: 0.3, roughness: 0.7, flatShading: true });
    const rimMat = new T.MeshStandardMaterial({ color: 0xff2e88, emissive: 0xff2e88, emissiveIntensity: 0.7, metalness: 0.8, roughness: 0.3 });
    [[-1.15, 0.84], [1.2, 0.84], [-1.15, -0.84], [1.2, -0.84]].forEach(([x, z]) => {
      const w = new T.Mesh(wheelGeo, tyre); w.rotation.x = Math.PI / 2; w.position.set(x, 0.44, z); car.add(w);
      const rim = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.34, 14), rimMat); rim.rotation.x = Math.PI / 2; rim.position.set(x, 0.44, z); car.add(rim);
    });
    const head = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1c0, emissiveIntensity: 1.6 });
    [[1.86, 0.45], [1.86, -0.45]].forEach(([x, z]) => { const h = new T.Mesh(new T.BoxGeometry(0.08, 0.2, 0.32), head); h.position.set(x, 0.6, z); car.add(h); });
    addBox(0.06, 0.16, 1.2, new T.MeshStandardMaterial({ color: 0xff2e88, emissive: 0xff2e88, emissiveIntensity: 1.8 }), -1.84, 0.66, 0);
    car.position.y = -0.25; scene.add(car);
    const ground = new T.Mesh(new T.CircleGeometry(7, 56), new T.MeshStandardMaterial({ color: 0x0c0618, metalness: 0.5, roughness: 0.45 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; scene.add(ground);

    const size = () => { const r = canvas.getBoundingClientRect(); if (!r.width) return; renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); };
    size(); window.addEventListener("resize", size);
    let tY = 0.5, tX = 0.06, cY = 0.5, cX = 0.06, drag = false, lx = 0, ly = 0;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", (e) => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture?.(e.pointerId); });
    window.addEventListener("pointerup", () => { drag = false; });
    window.addEventListener("pointermove", (e) => { if (!drag) return; tY += (e.clientX - lx) * 0.009; tX = clamp(-0.5, 0.6, tX + (e.clientY - ly) * 0.006); lx = e.clientX; ly = e.clientY; });
    let running = true;
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) { size(); requestAnimationFrame(loop); } }, { threshold: 0 }).observe(wrap);
    function loop() {
      if (!running) return;
      if (!drag) tY += 0.004;
      cY += (tY - cY) * 0.08; cX += (tX - cX) * 0.08;
      car.rotation.y = cY; car.rotation.x = cX;
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- WebGL liquid-ripple hover on gallery ---------- */
  function setupGalleryRipple() {
    if (!motion || !finePointer || isTouch) return;
    const VERT = "attribute vec2 p; varying vec2 vUv; void main(){ vUv = p*0.5+0.5; gl_Position = vec4(p,0.0,1.0); }";
    const FRAG = `precision highp float;
      uniform sampler2D uTex; uniform float uTime; uniform float uHover; uniform vec2 uMouse; uniform vec2 uScale;
      varying vec2 vUv;
      void main(){
        vec2 uv = (vUv - 0.5) * uScale + 0.5;
        vec2 m = vec2(uMouse.x, 1.0 - uMouse.y);
        float dist = distance(uv, m);
        float wave = sin(dist * 34.0 - uTime * 6.5);
        float fall = smoothstep(0.55, 0.0, dist);
        uv += normalize(uv - m + 0.0001) * wave * 0.022 * fall * uHover;
        vec3 col = texture2D(uTex, clamp(uv, 0.001, 0.999)).rgb;
        col += vec3(0.4, 0.15, 0.5) * wave * fall * uHover * 0.25;
        gl_FragColor = vec4(col, 1.0);
      }`;
    $$("#gallery .shot").forEach((shot) => {
      const img = shot.querySelector(".shot__img");
      if (!img) return;
      let gl, started = false, failed = false, raf = null, hover = 0, target = 0, mouse = [0.5, 0.5], canvas, U = {};
      const t0 = performance.now();
      const resize = () => {
        if (!gl) return;
        const r = shot.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, r.width * dpr); canvas.height = Math.max(1, r.height * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const ia = img.naturalWidth / img.naturalHeight, ca = r.width / r.height;
        gl.uniform2f(U.scale, ca > ia ? 1 : ca / ia, ca > ia ? ia / ca : 1);
      };
      const init = () => {
        if (started || failed) return started;
        if (!img.complete || !img.naturalWidth) return false;
        canvas = document.createElement("canvas"); canvas.className = "ripple-canvas"; shot.appendChild(canvas);
        try { gl = canvas.getContext("webgl", { alpha: true }); } catch (e) { gl = null; }
        const fail = () => { failed = true; canvas.remove(); gl = null; return false; };
        if (!gl) return fail();
        const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
        const vs = mk(gl.VERTEX_SHADER, VERT), fs = mk(gl.FRAGMENT_SHADER, FRAG);
        if (!vs || !fs) return fail();
        const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return fail();
        gl.useProgram(prog);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); } catch (e) { return fail(); }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        U = { time: gl.getUniformLocation(prog, "uTime"), hover: gl.getUniformLocation(prog, "uHover"), mouse: gl.getUniformLocation(prog, "uMouse"), scale: gl.getUniformLocation(prog, "uScale") };
        started = true; resize();
        return true;
      };
      window.addEventListener("resize", () => { if (started) resize(); });
      shot.addEventListener("pointerenter", () => { if (init() === false) return; target = 1; canvas.classList.add("is-on"); if (!raf) raf = requestAnimationFrame(render); });
      shot.addEventListener("pointerleave", () => { target = 0; });
      shot.addEventListener("pointermove", (e) => { const r = shot.getBoundingClientRect(); mouse = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; });
      function render() {
        if (!gl) { raf = null; return; }
        hover += (target - hover) * 0.08;
        gl.uniform1f(U.time, (performance.now() - t0) / 1000);
        gl.uniform1f(U.hover, hover);
        gl.uniform2f(U.mouse, mouse[0], mouse[1]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (target > 0 || hover > 0.01) { raf = requestAnimationFrame(render); }
        else { raf = null; canvas.classList.remove("is-on"); }
      }
    });
  }

  /* ---------- Ambient video loops (lazy, visibility-aware) ---------- */
  function setupVideo() {
    const vids = $$("video.media-video");
    if (!vids.length) return;
    const saveData = navigator.connection && navigator.connection.saveData;
    // On phones, keep the (gorgeous) poster stills — skip heavy autoplay video for perf + data.
    if (!motion || reduceMotion || saveData || isMobile) { vids.forEach((v) => v.remove()); return; }

    const tryPlay = (v) => {
      v.muted = true; // the muted attribute alone doesn't satisfy autoplay policy after a dynamic src set
      if (!v.src) { v.src = v.dataset.videoSrc; v.load(); }
      v.play().then(() => v.classList.add("is-playing")).catch(() => {});
    };

    // ScrollTrigger (not IntersectionObserver): already a hard dependency in
    // motion mode and reliable wherever pins/scrubs run.
    const want = new Set();
    vids.filter((v) => !v.hasAttribute("data-video-hover")).forEach((v) => {
      ScrollTrigger.create({
        trigger: v.closest("section") || v.parentElement,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => {
          if (self.isActive) { want.add(v); tryPlay(v); }
          else { want.delete(v); if (v.src && !v.paused) v.pause(); }
        },
      });
    });

    // Chrome pauses video-only media in occluded/background tabs; retry the
    // ones that should be playing whenever the user scrolls or the tab returns.
    let lastRetry = 0;
    const retry = () => {
      const now = Date.now();
      if (now - lastRetry < 1200) return;
      lastRetry = now;
      want.forEach((v) => { if (v.paused) tryPlay(v); });
    };
    window.addEventListener("scroll", retry, { passive: true });
    document.addEventListener("visibilitychange", retry);

    // hover-revealed videos (desktop only)
    vids.filter((v) => v.hasAttribute("data-video-hover")).forEach((v) => {
      if (!finePointer || isTouch) { v.remove(); return; }
      const card = v.closest(".region") || v.parentElement;
      card.addEventListener("pointerenter", () => tryPlay(v));
      card.addEventListener("pointerleave", () => { if (v.src && !v.paused) v.pause(); });
    });
  }

  /* ---------- Web Audio ambient synth ---------- */
  function setupAudio() {
    const btn = document.getElementById("audioToggle");
    if (!btn) return;
    let ctx = null, master = null, playing = false;
    const build = () => {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 680; filter.Q.value = 7; filter.connect(master);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05; const lfoGain = ctx.createGain(); lfoGain.gain.value = 340; lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
      [110, 164.81, 220, 261.63].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = i === 0 ? "sawtooth" : (i === 3 ? "triangle" : "sine");
        o.frequency.value = f; o.detune.value = (i - 1.5) * 6;
        const g = ctx.createGain(); g.gain.value = i === 0 ? 0.16 : 0.09; o.connect(g); g.connect(filter); o.start();
      });
      const breath = ctx.createOscillator(); breath.frequency.value = 0.08; const bg = ctx.createGain(); bg.gain.value = 0.04; breath.connect(bg); bg.connect(master.gain); breath.start();
      // analyser tap for audio-reactive visuals
      const analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.82;
      master.connect(analyser);
      const freq = new Uint8Array(analyser.frequencyBinCount);
      let lvl = 0;
      audioGetLevel = () => {
        if (!playing) { lvl *= 0.9; return lvl; }
        analyser.getByteFrequencyData(freq);
        let s = 0; for (let i = 2; i < 40; i++) s += freq[i];   // low/mid energy of the pad
        const raw = Math.min(1, (s / 38) / 150);
        lvl += (raw - lvl) * 0.25;
        return lvl;
      };
    };
    btn.addEventListener("click", () => {
      if (!ctx) build();
      if (ctx.state === "suspended") ctx.resume();
      playing = !playing;
      btn.setAttribute("aria-pressed", String(playing));
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(playing ? 0.13 : 0.0, now + (playing ? 1.2 : 0.6));
    });
  }

  /* ---------- Image-trail cursor ---------- */
  function setupTrail() {
    if (!motion || !finePointer || isTouch) return;
    const zone = document.querySelector("[data-trail]");
    const layer = document.getElementById("trail");
    if (!zone || !layer) return;
    let i = 0, lx = 0, ly = 0;
    zone.addEventListener("pointermove", (e) => {
      if (Math.hypot(e.clientX - lx, e.clientY - ly) < 95) return;
      lx = e.clientX; ly = e.clientY;
      const img = document.createElement("img");
      img.className = "trail__img"; img.src = TRAIL_IMAGES[i % TRAIL_IMAGES.length]; i++;
      layer.appendChild(img);
      gsap.set(img, { x: e.clientX, y: e.clientY, scale: 0.6, rotation: gsap.utils.random(-12, 12) });
      gsap.timeline({ onComplete: () => img.remove() })
        .to(img, { opacity: 1, scale: 1, duration: 0.35, ease: "power3.out" })
        .to(img, { opacity: 0, scale: 0.92, y: "+=34", duration: 0.5, ease: "power2.in" }, 0.35);
    }, { passive: true });
  }

  /* ---------- Page-transition curtain ---------- */
  function setupCurtain() {
    const curtain = document.getElementById("curtain");
    if (!curtain) return;
    const panels = [...curtain.querySelectorAll(".curtain__panels span")];
    const logo = curtain.querySelector(".curtain__logo");
    curtainGo = (target) => {
      if (!motion) { scrollTo(target); return; }
      curtain.classList.add("is-active");
      gsap.timeline()
        .set(panels, { transformOrigin: "top" })
        .to(panels, { scaleY: 1, duration: 0.5, ease: "power3.inOut", stagger: 0.06 })
        .to(logo, { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" }, "-=0.3")
        .add(() => { const el = typeof target === "string" ? $(target) : target; if (el) { if (lenis) lenis.scrollTo(el, { offset: -64, immediate: true }); else el.scrollIntoView(); } })
        .to(logo, { opacity: 0, scale: 0.85, duration: 0.25, ease: "power2.in" }, "+=0.15")
        .set(panels, { transformOrigin: "bottom" })
        .to(panels, { scaleY: 0, duration: 0.5, ease: "power3.inOut", stagger: 0.06 })
        .add(() => curtain.classList.remove("is-active"));
    };
  }

  /* ---------- Lenis-aware section snap ---------- */
  function setupSnap() {
    // Intentionally disabled. The proximity snap hijacked the scroll whenever you
    // paused within ~16% of a section and yanked the page into alignment — that abrupt
    // jerk read as "popping" mid-scroll. Lenis inertial scrolling on its own is smoother
    // and lets the reader stop wherever they like. Kept as a no-op so init() stays stable.
    return;
  }

  /* ---------- Boot ---------- */
  function init() {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    setupLenis();
    setupCurtain();
    setupSplit();
    setupReveals();
    setupParallax();
    setupHeroScrub();
    setupHeroShader();
    setupHeroSparkle();
    setupMorph();
    setupReel();
    setupCar();
    setupRegions();
    setupStack();
    setupCounters();
    setupTicker();
    setupCursor();
    setupMagnetic();
    setupTilt();
    setupTrail();
    setupGalleryRipple();
    setupVideo();
    setupFaq();
    setupCountdown();
    setupPreorder();
    setupLightbox();
    setupTrailer();
    setupSignup();
    setupAudio();
    setupScramble();
    setupClock();
    setupTickerLive();
    setupNotes();
    setupPalette();
    setupHud();
    setupChrome();
    setupSnap();

    if (hasGSAP && document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());

    const start = () => runPreloader(heroEntrance);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start);
  }

  init();
})();
