/* Motion layer for the hub. Everything here is optional: the app renders complete, static markup without it.
   GSAP (core) is loaded by the page; ScrollTrigger and Lenis are fetched only when the welcome is shown.
   Section files opt in with data attributes (see BRAND.md): data-reveal, data-stagger, data-count.
   Rules: transform and opacity only, one entrance per view, nothing moves under reduced motion. */
(function () {
  'use strict';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fine = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  var BASE = '../vendor/anim/', root = document.documentElement;
  var EASE = 'cubic-bezier(.16,1,.3,1)', SPRING = 'cubic-bezier(.2,1.5,.4,1)';
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function token(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  if (!mq.matches) root.classList.add('motion');

  var loaded = {};
  function script(src) {
    if (!loaded[src]) loaded[src] = new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
    return loaded[src];
  }

  /* ---------- the welcome: the hero's entrance is CSS; scroll adds a slow parallax on the «و» and reveals the scenes ---------- */
  var ctx = null, token_ = 0, lenis = null, lenisTick = null;
  function scenes(el) {
    var gsap = window.gsap, ST = window.ScrollTrigger;
    ctx = gsap.context(function () {
      gsap.to('.s1-art img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.s1', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.s1-in', { yPercent: -10, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.s1', start: '30% top', end: 'bottom top', scrub: true } });
      gsap.from('.s2-title, .s2-lead', { y: 40, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.s2', start: 'top 78%', once: true } });
      gsap.from('.s2 .lab, .s2-dir li', { y: 28, opacity: 0, duration: 0.7, stagger: 0.05, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.s2-grid', start: 'top 85%', once: true } });
      gsap.from('.s3-title, .s3-lead', { y: 40, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.s3', start: 'top 80%', once: true } });
      gsap.from('.s3 .choice', { y: 36, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.s3 .choices', start: 'top 90%', once: true } });
    }, el);
    ST.refresh();
    /* smooth scrolling on pointer devices only; touch keeps the platform's own scrolling */
    if (fine.matches) script(BASE + 'lenis.min.js').then(function () {
      if (!window.Lenis || !ctx || lenis) return;
      lenis = new window.Lenis({ lerp: 0.12, smoothWheel: true });
      lenis.on('scroll', ST.update);
      lenisTick = function (t) { if (lenis) lenis.raf(t * 1000); };
      gsap.ticker.add(lenisTick);
    }).catch(function () {});
  }
  function intro(el) {
    stopIntro();
    var mine = ++token_;
    if (mq.matches || !window.gsap) return;
    script(BASE + 'ScrollTrigger.min.js').then(function () {
      window.gsap.registerPlugin(window.ScrollTrigger);
      return document.fonts && document.fonts.ready;
    }).then(function () { if (mine === token_ && el.isConnected) scenes(el); }).catch(function () { /* the static welcome stays as it is */ });
  }
  function stopIntro() {
    token_++;
    if (lenis) { if (window.gsap && lenisTick) window.gsap.ticker.remove(lenisTick); lenis.destroy(); lenis = null; lenisTick = null; }
    if (ctx) { ctx.revert(); ctx = null; }
  }

  /* ---------- small set pieces ---------- */
  /* a part is finished: a few Kufic squares in faience and gold leave the spot */
  function burst(el, n, big, at) {
    if (mq.matches || !document.body.animate) return;
    var r = el ? el.getBoundingClientRect() : null, x = at ? at[0] : r.left + r.width / 2, y = at ? at[1] : r.top + r.height / 2, i, cols = [token('--brand'), token('--gold'), token('--faience-300')];
    for (i = 0; i < n; i++) {
      var s = document.createElement('i'), ang = Math.random() * 6.283, dist = (big ? 120 : 40) + Math.random() * (big ? 280 : 60), size = (big ? 8 : 6) + Math.random() * (big ? 10 : 5);
      s.className = 'spark'; s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.width = s.style.height = size + 'px'; s.style.background = cols[i % cols.length];
      document.body.appendChild(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(ang) * dist * 0.7 + 'px),calc(-50% + ' + Math.sin(ang) * dist * 0.7 + 'px)) scale(1) rotate(45deg)', opacity: 1, offset: 0.5 }, { transform: 'translate(calc(-50% + ' + Math.cos(ang) * dist + 'px),calc(-50% + ' + (Math.sin(ang) * dist + (big ? 70 : 18)) + 'px)) scale(.4) rotate(90deg)', opacity: 0 }],
        { duration: (big ? 1300 : 700) + Math.random() * 300, delay: Math.random() * (big ? 200 : 40), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = (function (node) { return function () { node.remove(); }; })(s);
    }
  }
  function celebrate() { var cx = window.innerWidth / 2, cy = window.innerHeight * 0.42; burst(null, 34, true, [cx, cy]); setTimeout(function () { burst(null, 22, true, [cx * 0.55, cy * 1.1]); burst(null, 22, true, [cx * 1.45, cy * 1.1]); }, 240); }
  function turn(el) { var svg = el && el.querySelector('svg'); if (svg && svg.animate && !mq.matches) svg.animate([{ transform: 'scale(.86)' }, { transform: 'scale(1)' }], { duration: 520, easing: SPRING }); }
  /* a role is picked: a faience square opens from the click, then the home arrives underneath */
  function flood(btn, e, cb) {
    var d = document.createElement('div'), r = btn.getBoundingClientRect(), done = false;
    var x = e && e.clientX ? e.clientX : r.left + r.width / 2, y = e && e.clientY ? e.clientY : r.top + r.height / 2;
    var R = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))) + 4;
    d.className = 'flood'; d.style.background = token('--brand');
    d.style.left = (x - R) + 'px'; d.style.top = (y - R) + 'px'; d.style.width = d.style.height = R * 2 + 'px';
    document.body.appendChild(d);
    function next() { if (done) return; done = true; cb(); window.scrollTo(0, 0); var out = d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 60, easing: 'ease-out', fill: 'forwards' }); out.onfinish = function () { d.remove(); }; setTimeout(function () { d.remove(); }, 800); }
    d.animate([{ transform: 'scale(0) rotate(45deg)' }, { transform: 'scale(1) rotate(0deg)' }], { duration: 480, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = next;
    setTimeout(next, 650);
  }

  /* ---------- helpers that markup opts into ---------- */
  function words(el) {
    var n = 0;
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      var frag;
      if (node.nodeType === 3) {
        frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var w = document.createElement('span'), inner = document.createElement('span'); w.className = 'rw'; inner.textContent = part; inner.style.animationDelay = (n++ * 70) + 'ms'; w.appendChild(inner); frag.appendChild(w);
        });
        el.replaceChild(frag, node);
      } else if (node.nodeType === 1 && node.tagName !== 'BR') {
        var wrap = document.createElement('span'); wrap.className = 'rw'; el.replaceChild(wrap, node); wrap.appendChild(node); node.classList.add('rw-in'); node.style.animationDelay = (n++ * 70) + 'ms';
      }
    });
  }
  function odometer(el) {
    var val = String(parseInt(el.getAttribute('data-count'), 10));
    if (!/^\d+$/.test(val) || el.querySelector('.odo')) return;
    el.setAttribute('aria-label', val); el.textContent = '';
    var cols = [];
    val.split('').forEach(function (d, i) {
      var o = document.createElement('span'), inner = document.createElement('span'), k;
      o.className = 'odo'; o.setAttribute('aria-hidden', 'true'); inner.className = 'odo-in';
      for (k = 0; k < 10; k++) { var c = document.createElement('span'); c.textContent = k; inner.appendChild(c); }
      inner.style.transitionDelay = (350 + i * 90) + 'ms'; o.appendChild(inner); el.appendChild(o); cols.push([inner, +d]);
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { cols.forEach(function (c) { c[0].style.transform = 'translateY(' + (-c[1] * 10) + '%)'; }); }); });
    setTimeout(function () { if (document.hidden && el.isConnected) { el.textContent = val; } }, 1200);
  }
  var io = null;
  function watch(el) {
    if (!window.IntersectionObserver) { el.classList.add('in'); return; }
    if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
  }
  function after(el) {
    if (mq.matches) { $$('[data-reveal],[data-stagger]', el).forEach(function (n) { n.classList.add('in'); }); return; }
    $$('[data-reveal="words"]', el).forEach(words);
    $$('[data-reveal]:not([data-reveal="words"])', el).forEach(watch);
    $$('[data-stagger]', el).forEach(function (n) { Array.prototype.forEach.call(n.children, function (c, i) { c.style.transitionDelay = (i * (parseInt(n.getAttribute('data-stagger'), 10) || 70)) + 'ms'; }); watch(n); });
    $$('[data-count]', el).forEach(function (n) { if (!(n instanceof SVGElement)) odometer(n); });
  }

  window.HubMotion = { intro: intro, stop: stopIntro, after: after, burst: burst, celebrate: celebrate, turn: turn, flood: flood, ease: EASE };
})();
