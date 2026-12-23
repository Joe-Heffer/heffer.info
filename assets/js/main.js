/* ============================================================
   Joe Heffer — site behaviour
   Vanilla JS, no dependencies. All progressive enhancement:
   the site is fully readable with JS disabled.
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- Theme toggle (persisted) ---------- */
  var themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* ---------- Mobile nav toggle ---------- */
  var nav = document.getElementById('nav');
  var navToggle = document.getElementById('navToggle');
  if (nav && navToggle) {
    var closeNav = function () {
      nav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    };
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    // Close the menu after choosing a link.
    nav.querySelectorAll('.nav__links a').forEach(function (a) {
      a.addEventListener('click', closeNav);
    });
    // Close on Escape.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });
  }

  /* ---------- Hero graphic ----------
     Each dot is one detection. Detections start out randomly scattered and
     settle into two-path interference fringes across the canvas. Seeded, so
     the picture is the same on every visit. */
  var canvas = document.getElementById('fringes');
  if (canvas && canvas.getContext) {
    var drawnWidth = 0, drawnHeight = 0;
    var drawFringes = function () {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h || (w === drawnWidth && h === drawnHeight)) return;
      drawnWidth = w;
      drawnHeight = h;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      var ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      ctx.fillStyle = getComputedStyle(canvas).color;

      var seed = 1705;
      var random = function () { // Park–Miller generator
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
      };
      var spacing = Math.max(44, Math.min(w, h) / 7);
      var attempts = Math.round(w * h / 14);
      for (var i = 0; i < attempts; i++) {
        var x = random(), y = random() * h, keep = random(), size = random();
        var order = Math.min(1, Math.max(0, (x - 0.12) / 0.5)); // 0 = noise, 1 = fringes
        var bend = 0.22 * h * (x - 1) * (x - 1);
        var wave = Math.pow(Math.cos(Math.PI * (y - h / 2 + bend) / spacing), 2);
        var density = 0.06 + 0.22 * x;
        var chance = density * (1 - order) + order * 0.75 * Math.pow(wave, 1.6);
        if (keep < chance * Math.min(1, x * 3)) {
          ctx.beginPath();
          ctx.arc(x * w, y, 0.9 + size * 1.3, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    };
    drawFringes();
    window.addEventListener('resize', drawFringes);
  }

  /* ---------- Active nav link (scroll spy) ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__links a[href^="#"]'));
  var sections = links
    .map(function (l) { return document.querySelector(l.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var setActive = function (id) {
      links.forEach(function (l) {
        l.classList.toggle('is-active', l.getAttribute('href') === '#' + id);
      });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Dynamic footer year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
