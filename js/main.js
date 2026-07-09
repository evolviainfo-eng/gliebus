/* Gliebus Group — motion & interactions */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* shotmode: static capture state for audit screenshots (?shot) */
  if (location.search.indexOf('shot') !== -1) {
    document.documentElement.classList.remove('js');
    document.documentElement.classList.add('shot');
    reduced = true;
  }

  /* ---------- Nav scrolled state ---------- */
  var nav = document.getElementById('nav');
  function onScrollNav() {
    nav.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScrollNav, { passive: true });
  onScrollNav();

  /* Hero intro is CSS-animation driven (see .ht-line) — no JS gate, so it
     stays robust if the tab is backgrounded and rAF is paused. */
  var hero = document.querySelector('.hero');

  /* ---------- Reveals: IO + fail-to-visible safety ---------- */
  var revealEls = [].slice.call(document.querySelectorAll('[data-reveal]'));
  function revealAllInView() {
    revealEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
    });
  }
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
    window.addEventListener('load', revealAllInView);
    document.addEventListener('visibilitychange', revealAllInView);
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Map: routes draw + base pulse ---------- */
  var routes = [].slice.call(document.querySelectorAll('.route'));
  routes.forEach(function (p) {
    var len = p.getTotalLength();
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = reduced ? 0 : len;
  });


  function initGsap() {
    if (!(window.gsap && window.ScrollTrigger)) return false;
    gsap.registerPlugin(ScrollTrigger);

    /* Lenis smooth scroll — desktop wheel only, off under reduced motion */
    if (!reduced && window.Lenis && window.matchMedia('(pointer: fine)').matches) {
      var lenis = new Lenis({ duration: 1.1, easing: function (t) { return 1 - Math.pow(1 - t, 3); }, smoothWheel: true, smoothTouch: false });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
      document.documentElement.classList.add('lenis');
      /* smooth anchors with nav offset */
      document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (ev) {
          var t = document.querySelector(a.getAttribute('href'));
          if (!t) return;
          ev.preventDefault();
          lenis.scrollTo(t, { offset: -64 });
        });
      });
    }

    if (!reduced) {
      /* routes draw when map enters */
      gsap.to(routes, {
        strokeDashoffset: 0,
        duration: 1.6,
        ease: 'power3.out',
        stagger: 0.12,
        delay: 0.35,
        scrollTrigger: { trigger: '#mapsvg', start: 'top 85%' },
        onComplete: pulseBase
      });
      /* towns fade in after their route */
      gsap.from('.town', {
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        stagger: 0.1,
        delay: 0.6,
        scrollTrigger: { trigger: '#mapsvg', start: 'top 85%' },
        force3D: false,
        clearProps: 'opacity'
      });
      /* footer wordmark drift */
      gsap.fromTo('.foot-word', { xPercent: -3 }, {
        xPercent: 3, ease: 'none',
        scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: 1 }
      });
    } else {
      pulseBase();
    }
    return true;
  }

  function pulseBase() {
    if (reduced || !window.gsap) return;
    gsap.to('.pt-pulse', { scale: 2.4, opacity: 0, transformOrigin: 'center', duration: 2.2, repeat: -1, ease: 'power1.out' });
  }

  /* GSAP loads deferred — try now, else on load; fall back to visible state */
  if (!initGsap()) {
    window.addEventListener('load', function () {
      if (!initGsap()) {
        routes.forEach(function (p) { p.style.strokeDashoffset = 0; });
      }
    });
  }

  /* ---------- Prieš/Po rail (mobile) ---------- */
  var rail = document.querySelector('[data-rail]');
  var railWrap = document.querySelector('[data-railwrap]');
  if (rail && railWrap) {
    var cards = [].slice.call(rail.children);
    var count = railWrap.querySelector('.rail-count');
    var bar = railWrap.querySelector('.rail-bar i');
    var hint = railWrap.querySelector('.rail-hint');
    var hinted = false;
    function railUpdate() {
      if (window.innerWidth > 900) return;
      var mid = rail.scrollLeft + rail.clientWidth / 2;
      var idx = 0, best = Infinity;
      cards.forEach(function (c, i) {
        var cMid = c.offsetLeft + c.offsetWidth / 2;
        var d = Math.abs(cMid - mid);
        c.classList.toggle('is-dim', d > c.offsetWidth * 0.55);
        if (d < best) { best = d; idx = i; }
      });
      if (count) count.textContent = (idx + 1) + ' / ' + cards.length;
      if (bar) bar.style.transform = 'scaleX(' + ((idx + 1) / cards.length) + ')';
      if (!hinted && rail.scrollLeft > 30 && hint) { hint.classList.add('is-gone'); hinted = true; }
    }
    rail.addEventListener('scroll', railUpdate, { passive: true });
    window.addEventListener('resize', railUpdate);
    railUpdate();
  }

  /* ---------- Mobile call bar ---------- */
  var callbar = document.getElementById('callbar');
  var contact = document.getElementById('kontaktai');
  var footer = document.querySelector('.footer');
  if (callbar && 'IntersectionObserver' in window) {
    var heroSeen = true, contactSeen = false, footerSeen = false;
    function callbarSync() {
      callbar.classList.toggle('is-on', !heroSeen && !contactSeen && !footerSeen);
    }
    new IntersectionObserver(function (e) { heroSeen = e[0].isIntersecting; callbarSync(); }, { threshold: 0.15 }).observe(hero);
    new IntersectionObserver(function (e) { contactSeen = e[0].isIntersecting; callbarSync(); }, { threshold: 0.1 }).observe(contact);
    new IntersectionObserver(function (e) { footerSeen = e[0].isIntersecting; callbarSync(); }, { threshold: 0.05 }).observe(footer);
  }

  /* ---------- Form → mailto ---------- */
  var form = document.getElementById('uzklausa');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = form.querySelector('#cf-name');
      var phone = form.querySelector('#cf-phone');
      var msg = form.querySelector('#cf-msg');
      var ok = form.querySelector('.cf-ok');
      var err = form.querySelector('.cf-err');
      var bad = false;
      [name, phone].forEach(function (f) {
        var empty = !f.value.trim();
        f.closest('.cf-field').classList.toggle('is-bad', empty);
        if (empty) bad = true;
      });
      err.hidden = !bad;
      if (bad) { ok.hidden = true; return; }
      var body = 'Vardas: ' + name.value.trim() + '\nTelefonas: ' + phone.value.trim() + (msg.value.trim() ? '\n\n' + msg.value.trim() : '');
      window.location.href = 'mailto:gliebusgroup@gmail.com?subject=' + encodeURIComponent('Užklausa iš svetainės — ' + name.value.trim()) + '&body=' + encodeURIComponent(body);
      ok.hidden = false;
    });
  }
})();
