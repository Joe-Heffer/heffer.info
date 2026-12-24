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
    var syncThemeLabel = function () {
      var isDark = root.getAttribute('data-theme') === 'dark';
      var label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    };
    syncThemeLabel();
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      syncThemeLabel();
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* ---------- Mobile nav toggle ---------- */
  var nav = document.getElementById('nav');
  var navToggle = document.getElementById('navToggle');
  if (nav && navToggle) {
    var closeNav = function (restoreFocus) {
      if (!nav.classList.contains('is-open')) return;
      nav.classList.remove('is-open');
      document.body.classList.remove('nav-open');
      navToggle.setAttribute('aria-expanded', 'false');
      if (restoreFocus) navToggle.focus();
    };
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      document.body.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
    });
    // Close the menu after choosing a link.
    nav.querySelectorAll('.nav__links a').forEach(function (a) {
      a.addEventListener('click', function () { closeNav(false); });
    });
    // Close on Escape and return focus to toggle.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav(true);
    });
  }

  /* ---------- Hero graphic ----------
     Each dot is one detection. Detections start out randomly scattered and
     settle into two-path interference fringes across the canvas. Seeded, so
     the picture is the same on every visit, with a gentle travelling phase
     wave and subtle pointer perturbation. */
  var canvas = document.getElementById('fringes');
  if (canvas && canvas.getContext) {
    var hero = canvas.closest('.hero') || canvas;
    var ctx = canvas.getContext('2d');
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var TWO_PI = 2 * Math.PI;

    var w = 0, h = 0, dots = [], dotColor = '#ffd3cc';
    var rafId = 0, startTime = 0, isVisible = true;
    var pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, strength: 0, active: false };

    var buildDots = function () {
      var cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch || (cw === w && ch === h)) return false;
      w = cw;
      h = ch;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dotColor = getComputedStyle(canvas).color;

      var seed = 1705;
      var random = function () { // Park–Miller generator
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
      };
      var spacing = Math.max(44, Math.min(w, h) / 7);
      var attempts = Math.round(w * h / 14);
      var next = [];
      for (var i = 0; i < attempts; i++) {
        var xn = random(), y = random() * h, keep = random(), size = random();
        var order = Math.min(1, Math.max(0, (xn - 0.12) / 0.5)); // 0 = noise, 1 = fringes
        var bend = 0.22 * h * (xn - 1) * (xn - 1);
        var phase = Math.PI * (y - h / 2 + bend) / spacing;
        var wave = Math.pow(Math.cos(phase), 2);
        var density = 0.06 + 0.22 * xn;
        var chance = density * (1 - order) + order * 0.75 * Math.pow(wave, 1.6);
        if (keep < chance * Math.min(1, xn * 3)) {
          next.push({
            xn: xn,
            x: xn * w,
            y: y,
            r: 0.9 + size * 1.3,
            order: order,
            phase: phase,
            jitter: random() * TWO_PI,
            reveal: xn * 0.55 + random() * 0.45
          });
        }
      }
      dots = next;
      return true;
    };

    var drawStatic = function () {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = dotColor;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        ctx.moveTo(d.x + d.r, d.y);
        ctx.arc(d.x, d.y, d.r, 0, TWO_PI);
      }
      ctx.fill();
    };

    var ALPHAS = [0.35, 0.62, 0.85, 1.0];
    var buckets = [[], [], [], []];
    var lastFrame = 0;
    var FRAME_INTERVAL = 1000 / 30;
    var drawFrame = function (now) {
      if (lastFrame && now - lastFrame < FRAME_INTERVAL) {
        if (isVisible && !document.hidden && !reducedMotion.matches) {
          rafId = requestAnimationFrame(drawFrame);
        } else {
          rafId = 0;
        }
        return;
      }
      lastFrame = now;
      if (!startTime) startTime = now;
      var t = (now - startTime) * 0.001;

      // Smoothly ease pointer position and presence.
      var targetStrength = pointer.active ? 1 : 0;
      pointer.strength += (targetStrength - pointer.strength) * 0.08;
      if (pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * 0.18;
        pointer.y += (pointer.ty - pointer.y) * 0.18;
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = dotColor;

      // Reuse opacity buckets to avoid per-frame allocations and keep rendering to 4 draw calls.
      buckets[0].length = 0;
      buckets[1].length = 0;
      buckets[2].length = 0;
      buckets[3].length = 0;
      var hasPointer = pointer.strength > 0.005;
      var radiusSq = 150 * 150;

      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        var intro = t < 1.35 ? Math.min(1, Math.max(0, (t - d.reveal * 0.75) / 0.45)) : 1;
        if (intro <= 0.01) continue;

        var disorder = 1 - d.order;
        var waveArg = t * 0.9 - d.xn * 4.5 + d.phase * 0.5;
        var dx = Math.cos(t * 0.55 + d.jitter) * 3.2 * disorder;
        var dy = Math.sin(t * 0.65 + d.jitter) * 3.2 * disorder +
                 Math.sin(waveArg) * 3.6 * d.order;

        var px = d.x + dx;
        var py = d.y + dy;
        var glow = 0.5 + 0.5 * Math.sin(t * 1.1 - d.xn * 5.2 + d.phase);
        var radius = d.r * (0.88 + 0.22 * glow * d.order);

        if (hasPointer) {
          var rx = px - pointer.x;
          var ry = py - pointer.y;
          var distSq = rx * rx + ry * ry;
          if (distSq < radiusSq && distSq > 0.01) {
            var falloff = Math.exp(-distSq / 6400) * pointer.strength;
            var dist = Math.sqrt(distSq);
            var push = 11 * falloff;
            px += (rx / dist) * push;
            py += (ry / dist) * push;
            glow = Math.min(1, glow + 0.55 * falloff);
            radius += 0.55 * falloff;
          }
        }

        var intensity = intro * (0.45 + 0.55 * (disorder * 0.7 + d.order * glow));
        var b = intensity < 0.45 ? 0 : intensity < 0.7 ? 1 : intensity < 0.9 ? 2 : 3;
        buckets[b].push(px, py, radius);
      }

      for (var bIdx = 0; bIdx < 4; bIdx++) {
        var list = buckets[bIdx];
        if (!list.length) continue;
        ctx.globalAlpha = ALPHAS[bIdx];
        ctx.beginPath();
        for (var j = 0; j < list.length; j += 3) {
          var bx = list[j], by = list[j + 1], br = list[j + 2];
          ctx.rect(bx - br, by - br, br * 2, br * 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (isVisible && !document.hidden && !reducedMotion.matches) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        rafId = 0;
      }
    };

    var start = function () {
      if (reducedMotion.matches) {
        stop();
        drawStatic();
        return;
      }
      if (!rafId && isVisible && !document.hidden) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    var stop = function () {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    buildDots();
    start();

    window.addEventListener('resize', function () {
      if (buildDots()) {
        if (reducedMotion.matches) drawStatic();
      }
    });

    hero.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      if (!pointer.active) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
        pointer.active = true;
      }
    });
    hero.addEventListener('pointerleave', function () {
      pointer.active = false;
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
        if (isVisible) start(); else stop();
      }, { threshold: 0 }).observe(hero);
    }

    if (reducedMotion.addEventListener) {
      reducedMotion.addEventListener('change', start);
    }
  }

  /* ---------- Active nav link (scroll spy) ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__links a[href^="#"]'));
  var sections = links
    .map(function (l) { return document.querySelector(l.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var setActive = function (id) {
      links.forEach(function (l) {
        l.classList.toggle('is-active', Boolean(id) && l.getAttribute('href') === '#' + id);
      });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          setActive(entry.target.id || '');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    var heroEl = document.querySelector('.hero');
    if (heroEl) spy.observe(heroEl);
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Dynamic footer year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
