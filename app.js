/* =============================================================
   Bernardone Auto Detailing — interactions
   One idea drives the motion: light behaves the way it does on
   freshly polished paint.
   ============================================================= */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* -----------------------------------------------------------
     1. LOADER — the B draws itself, then the curtain lifts
     ----------------------------------------------------------- */
  var loader = $("#loader");
  var started = false;

  function startPage() {
    if (started) return;
    started = true;
    document.body.classList.remove("is-loading", "is-locked");
    initReveals();
  }

  function runLoader() {
    if (!loader || reduced) {
      if (loader) loader.remove();
      startPage();
      return;
    }

    document.body.classList.add("is-loading", "is-locked");
    requestAnimationFrame(function () { loader.classList.add("is-drawing"); });

    var lifted = false;
    function lift() {
      if (lifted) return;
      lifted = true;
      loader.classList.add("is-done");
      startPage();
      setTimeout(function () { if (loader.parentNode) loader.remove(); }, 1400);
    }

    var hero = $(".hero__media img");
    var heroReady = new Promise(function (res) {
      if (!hero || hero.complete) return res();
      hero.addEventListener("load", res, { once: true });
      hero.addEventListener("error", res, { once: true });
    });
    var minWait = new Promise(function (res) { setTimeout(res, 1900); });

    Promise.all([minWait, heroReady]).then(lift);
    setTimeout(lift, 5200); // hard safety net
  }

  /* -----------------------------------------------------------
     2. SCROLL REVEALS — a plain geometry check, so anchor jumps
        reveal everything above the fold line instead of skipping it
     ----------------------------------------------------------- */
  var queue = [];

  function initReveals() {
    queue = $$(".reveal").map(function (el) { return { el: el, cls: "in" }; });
    var panel = $(".panel");
    if (panel) queue.push({ el: panel, cls: "is-in" });
    $$(".stats").forEach(function (el) { queue.push({ el: el, cls: "count", fn: countUp }); });

    if (reduced) {
      queue.forEach(function (q) { q.el.classList.add(q.cls); });
      queue = [];
      return;
    }
    checkReveals();
  }

  function checkReveals() {
    if (!queue.length) return;
    var line = window.innerHeight * 0.88;
    for (var i = queue.length - 1; i >= 0; i--) {
      if (queue[i].el.getBoundingClientRect().top < line) {
        queue[i].el.classList.add(queue[i].cls);
        if (queue[i].fn) queue[i].fn(queue[i].el);
        queue.splice(i, 1);
      }
    }
  }

  /* stat counters */
  function countUp(root) {
    $$("[data-count]", root).forEach(function (el) {
      var to = parseFloat(el.dataset.count);
      var dec = parseInt(el.dataset.dec || "0", 10);
      if (reduced) return;
      var t0 = null, dur = 1400;
      function tick(t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        var e = 1 - Math.pow(1 - p, 4);
        el.textContent = (to * e).toFixed(dec);
        if (p < 1) requestAnimationFrame(tick);
      }
      el.textContent = (0).toFixed(dec);
      requestAnimationFrame(tick);
    });
  }

  /* -----------------------------------------------------------
     3. NAV — solid on scroll, hides going down, returns going up
     ----------------------------------------------------------- */
  var nav = $("#nav");
  var lastY = window.scrollY;
  var drawerOpen = false;

  function onNav(y) {
    if (!nav) return;
    nav.classList.toggle("is-solid", y > 40);
    var down = y > lastY;
    if (down && y > 420 && !drawerOpen) nav.classList.add("is-hidden");
    else nav.classList.remove("is-hidden");
    lastY = y;
  }

  /* -----------------------------------------------------------
     4. MOBILE DRAWER
     ----------------------------------------------------------- */
  var burger = $("#burger");
  var drawer = $("#drawer");

  function setDrawer(open) {
    drawerOpen = open;
    if (!burger || !drawer) return;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    drawer.hidden = !open;
  }
  if (burger) burger.addEventListener("click", function () { setDrawer(!drawerOpen); });
  if (drawer) drawer.addEventListener("click", function (e) { if (e.target.tagName === "A") setDrawer(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawerOpen) setDrawer(false); });

  /* -----------------------------------------------------------
     5. HERO — cursor polish glow
     ----------------------------------------------------------- */
  var hero = $("#hero");
  var polish = $("#polish");
  if (hero && polish && !reduced && window.matchMedia("(hover: hover)").matches) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      polish.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      polish.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
    });
  }

  /* -----------------------------------------------------------
     6. SCROLL-DRIVEN: panel parallax + process rail fill
     ----------------------------------------------------------- */
  var panelEl  = $(".panel");
  var panelImg = panelEl ? $("img", panelEl) : null;
  var steps    = $("#steps");
  var railFill = $("#railFill");

  function onScrollFx() {
    var vh = window.innerHeight;

    if (panelImg && !reduced) {
      var pr = panelEl.getBoundingClientRect();
      if (pr.bottom > -200 && pr.top < vh + 200) {
        var p = ((pr.top + pr.height / 2) - vh / 2) / vh;
        p = Math.max(-1, Math.min(1, p));
        panelImg.style.setProperty("--par", (p * 48).toFixed(1) + "px");
      }
    }

    if (steps && railFill) {
      var sr = steps.getBoundingClientRect();
      var prog = Math.max(0, Math.min(1, (vh * 0.62 - sr.top) / sr.height));
      railFill.style.setProperty("--fill", prog.toFixed(3));
    }

    checkReveals();
  }

  /* -----------------------------------------------------------
     7. GALLERY — filters + lightbox
     ----------------------------------------------------------- */
  var grid  = $("#grid");
  var tiles = $$(".tile", grid || document);
  var chips = $$(".chip");
  var current = "all";

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.dataset.filter;
      if (f === current) return;
      current = f;
      chips.forEach(function (c) { c.classList.toggle("is-on", c === chip); });

      // fade the leavers out, then remove them from the grid; bring the rest back
      tiles.forEach(function (t) {
        var show = f === "all" || t.dataset.cat === f;
        clearTimeout(t._h);
        if (show) {
          if (t.hidden) {
            t.hidden = false;
            void t.offsetWidth;
          }
          t.classList.remove("is-fading");
        } else {
          t.classList.add("is-fading");
          t._h = setTimeout(function () { t.hidden = true; }, reduced ? 0 : 350);
        }
      });
    });
  });

  var lb      = $("#lb");
  var lbImg   = $("#lbImg");
  var lbCap   = $("#lbCap");
  var lbClose = $("#lbClose");
  var lbPrev  = $("#lbPrev");
  var lbNext  = $("#lbNext");
  var shown = [], idx = 0, lastFocus = null;

  function visibleTiles() {
    return tiles.filter(function (t) { return !t.hidden && !t.classList.contains("is-fading"); });
  }

  function paint() {
    var t = shown[idx];
    if (!t) return;
    var img = $("img", t), cap = $(".tile__cap", t);
    lbImg.src = t.dataset.full;
    lbImg.alt = img ? img.alt : "";
    if (cap) {
      var b = $("b", cap), i = $("i", cap);
      lbCap.textContent = (b ? b.textContent : "") + (i ? " — " + i.textContent : "");
    }
  }

  function openLb(tile) {
    shown = visibleTiles();
    idx = Math.max(0, shown.indexOf(tile));
    lastFocus = document.activeElement;
    lb.hidden = false;
    document.body.classList.add("is-locked");
    paint();
    lbClose.focus();
  }

  function closeLb() {
    lb.hidden = true;
    document.body.classList.remove("is-locked");
    lbImg.removeAttribute("src");
    if (lastFocus) lastFocus.focus();
  }

  function step(n) {
    if (!shown.length) return;
    idx = (idx + n + shown.length) % shown.length;
    paint();
  }

  tiles.forEach(function (t) { t.addEventListener("click", function () { openLb(t); }); });

  if (lb) {
    lbClose.addEventListener("click", closeLb);
    lbPrev.addEventListener("click", function () { step(-1); });
    lbNext.addEventListener("click", function () { step(1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape")     closeLb();
      if (e.key === "ArrowLeft")  step(-1);
      if (e.key === "ArrowRight") step(1);
    });

    // swipe between photos on touch screens
    var sx = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      sx = null;
    }, { passive: true });
  }

  /* -----------------------------------------------------------
     8. BOOKING IFRAME — grow to the form's height so it never has
        its own scrollbar fighting the page scroll on phones.
        The form page posts {type:"bernardone-form-height", height}.
     ----------------------------------------------------------- */
  var bookFrame = $("#bookFrame");
  if (bookFrame) {
    window.addEventListener("message", function (e) {
      if (e.origin !== "https://book.bernardoneautodetailing.us") return;
      if (e.source !== bookFrame.contentWindow) return;
      var d = e.data;
      if (!d || d.type !== "bernardone-form-height") return;
      var h = Math.round(Number(d.height));
      if (!isFinite(h) || h < 300 || h > 6000) return;
      bookFrame.style.height = h + "px";
      bookFrame.setAttribute("scrolling", "no");
    });
  }

  /* -----------------------------------------------------------
     9. WIRING
     ----------------------------------------------------------- */
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      onNav(window.scrollY);
      onScrollFx();
      ticking = false;
    });
  }, { passive: true });
  window.addEventListener("resize", onScrollFx, { passive: true });

  window.matchMedia("(min-width: 981px)").addEventListener("change", function (e) {
    if (e.matches && drawerOpen) setDrawer(false);
  });

  runLoader();
  onNav(window.scrollY);
  onScrollFx();
})();
