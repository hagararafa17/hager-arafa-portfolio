/* ==========================================================================
   Hagar Arafa, portfolio. Plain JavaScript, no libraries.

   Parts of this file
   1. helpers            4. header, menu and the page colour field
   2. intro (curtain)    5. reveals on scroll
   3. hero entrance      6. project panels, copy email, start
   ========================================================================== */
(function () {
  'use strict';

  /* 1. helpers: short names for things we use a lot ---------------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const root = document.documentElement;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // sessionStorage can be blocked, so every use is wrapped in try/catch
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  /* 2. intro: the logo draws itself, then the curtain lifts -------------- */
  function finishIntro() {
    root.classList.add('is-ready', 'intro-done');
    const intro = $('#intro');
    if (intro) intro.remove();
    openFromHash();
  }

  function runIntro() {
    const bg = $('#introBg');
    const center = $('#introCenter');
    if (!$('#intro') || reduced) { finishIntro(); return; }

    const seen = store.get('ha-seen') === '1';   // second visit = shorter intro
    store.set('ha-seen', '1');
    const hold = seen ? 500 : 1600;
    let lifted = false;

    const fontsReady = Promise.race([
      Promise.all([document.fonts.load('300 100px "Inter Display"'), document.fonts.ready]),
      new Promise((res) => setTimeout(res, 2200))
    ]);

    function lift() {
      if (lifted) return;
      lifted = true;
      center.classList.add('is-out');
      bg.classList.add('is-up');
      setTimeout(() => root.classList.add('is-ready'), 350);
      setTimeout(finishIntro, 1050);
    }
    Promise.all([fontsReady, new Promise((res) => setTimeout(res, hold))]).then(lift);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') lift(); }, { once: true });
  }

  /* 4. header, menu, colour field ---------------------------------------- */
  function initChrome() {
    const bar = $('#bar');
    let queued = false;

    function onScroll() {
      queued = false;
      const y = window.scrollY;
      bar.classList.toggle('is-stuck', y > 8);
      const max = document.documentElement.scrollHeight - innerHeight;
      // --sp is 0 at the top and 1 at the bottom; the soft colours in the background follow it
      root.style.setProperty('--sp', (max > 0 ? clamp(y / max, 0, 1) : 0).toFixed(4));
    }
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    // the nav underlines the section that is crossing the middle of the screen
    const links = new Map($$('.bar__nav a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a]));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((a, k) => a.setAttribute('aria-current', String(k === en.target.id)));
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      $$('[data-chapter]').forEach((s) => io.observe(s));
    }

    // mobile menu
    const btn = $('.menu-btn');
    const menu = $('#menu');
    function setMenu(open) {
      btn.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
      menu.hidden = false;
      document.body.classList.toggle('is-locked', open);
      if (open) $('a', menu).focus({ preventScroll: true });
    }
    btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); btn.focus(); } });
    window.addEventListener('resize', () => { if (innerWidth >= 900 && menu.classList.contains('is-open')) setMenu(false); });

    // if the photo file is missing, show her initials instead of a broken image
    const wrap = $('.portrait__img'), img = $('#idImg');
    if (wrap && img) {
      const fail = () => wrap.classList.add('no-photo');
      if (img.complete && img.naturalWidth === 0) fail();
      img.addEventListener('error', fail);
    }
  }

  /* 5. reveals: things fade up once when they scroll into view ----------- */
  function initReveals() {
    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduced) { items.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    items.forEach((el) => io.observe(el));
  }

  /* 6. project panels ---------------------------------------------------- */
  let openId = null;
  let zTop = 80;
  let pushed = false;
  let opener = null;
  const covered = () => $$('main, .bar, .foot');

  function openDossier(id, from) {
    const el = document.getElementById(id);
    if (!el || !el.classList.contains('dossier')) return;
    const prev = openId ? document.getElementById(openId) : null;
    if (prev && prev !== el) setTimeout(() => prev.classList.remove('is-open'), 1000);
    if (!prev) opener = from || document.activeElement;
    zTop += 1;
    el.style.zIndex = zTop;
    $('.dossier__scroll', el).scrollTop = 0;
    el.classList.add('is-open');
    openId = id;
    document.body.classList.add('is-locked');
    covered().forEach((n) => { n.inert = true; });
    setTimeout(() => { const c = $('[data-dclose]', el); if (c) c.focus({ preventScroll: true }); }, 120);
    if (location.hash !== '#' + id) {
      if (prev) history.replaceState({ d: id }, '', '#' + id);
      else { history.pushState({ d: id }, '', '#' + id); pushed = true; }
    }
  }

  function closeDossier(fromPop) {
    if (!openId) return;
    document.getElementById(openId).classList.remove('is-open');
    openId = null;
    document.body.classList.remove('is-locked');
    covered().forEach((n) => { n.inert = false; });
    if (!fromPop) {
      if (pushed) { pushed = false; history.back(); }
      else history.replaceState(null, '', location.pathname + location.search);
    }
    pushed = false;
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    opener = null;
  }

  function openFromHash() {
    const m = /^#(p\d+)$/.exec(location.hash);
    if (m) openDossier(m[1], $('[data-open="' + m[1] + '"]'));
  }

  function initDossiers() {
    const all = $$('.dossier');
    $$('[data-open]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openDossier(a.dataset.open, a); }));
    all.forEach((d, i) => {
      $('[data-dclose]', d).addEventListener('click', () => closeDossier(false));
      $$('[data-dnav]', d).forEach((b) => b.addEventListener('click', () => {
        openDossier(all[(i + Number(b.dataset.dnav) + all.length) % all.length].id);
      }));
    });
    window.addEventListener('keydown', (e) => {
      if (!openId) return;
      const i = all.findIndex((d) => d.id === openId);
      if (e.key === 'Escape') closeDossier(false);
      if (e.key === 'ArrowRight') openDossier(all[(i + 1) % all.length].id);
      if (e.key === 'ArrowLeft') openDossier(all[(i - 1 + all.length) % all.length].id);
    });
    window.addEventListener('popstate', () => {
      const m = /^#(p\d+)$/.exec(location.hash);
      if (m) { if (m[1] !== openId) openDossier(m[1]); } else closeDossier(true);
    });
  }

  function initCopy() {
    const btn = $('#copyMail'), mail = $('#mail'), label = $('#copyLabel');
    if (!btn || !mail) return;
    btn.addEventListener('click', () => {
      const text = mail.textContent.trim();
      const done = () => { label.textContent = 'Copied'; setTimeout(() => { label.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => { label.textContent = 'Press Ctrl+C'; });
      else {
        const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); done(); } catch (e) { label.textContent = 'Press Ctrl+C'; }
        t.remove();
      }
    });
  }

  function init() {
    const year = $('#year'); if (year) year.textContent = String(new Date().getFullYear());
    initChrome();
    initReveals();
    initDossiers();
    initCopy();
    runIntro();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
