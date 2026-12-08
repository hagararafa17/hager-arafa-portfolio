/* ==========================================================================
   Hagar Arafa, portfolio. Plain JavaScript, no libraries.

   Parts of this file
   1. helpers                     5. reveals on scroll and the path timeline
   2. text splitting              6. the "cleaning" figure in the hero
   3. intro (curtain)             7. dossiers (project panels)
   4. header, menu, progress      8. copy email, start
   ========================================================================== */
(function () {
  'use strict';

  /* 1. helpers ---------------------------------------------------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const root = document.documentElement;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* storage can be blocked */ } }
  };

  /* 2. text splitting --------------------------------------------------- */
  /* Hero name: every letter becomes its own span so it can rise in turn. */
  function splitHero() {
    let c = 0;
    $$('#heroName .nm').forEach((nm) => {
      const text = nm.textContent;
      nm.textContent = '';
      Array.from(text).forEach((ch) => {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--c', c++);
        s.textContent = ch;
        nm.appendChild(s);
      });
    });
  }

  /* Headings: every word is wrapped in a mask so it can slide up.
     <em> words keep their italic wrapper. */
  function splitWords() {
    $$('[data-words]').forEach((el) => {
      const label = el.textContent.replace(/\s+/g, ' ').trim();
      el.setAttribute('aria-label', label);
      let w = 0;
      const out = document.createDocumentFragment();
      const addWord = (word, wrapTag) => {
        const mask = document.createElement('span');
        mask.className = 'wd';
        mask.setAttribute('aria-hidden', 'true');
        const inner = document.createElement('span');
        inner.style.setProperty('--w', w++);
        if (wrapTag) {
          const t = document.createElement(wrapTag);
          t.textContent = word;
          inner.appendChild(t);
        } else {
          inner.textContent = word;
        }
        mask.appendChild(inner);
        out.appendChild(mask);
        out.appendChild(document.createTextNode(' '));
      };
      Array.from(el.childNodes).forEach((node) => {
        if (node.nodeType === 3) {
          node.textContent.split(/\s+/).filter(Boolean).forEach((word) => addWord(word, null));
        } else if (node.nodeType === 1) {
          node.textContent.split(/\s+/).filter(Boolean).forEach((word) => addWord(word, node.tagName.toLowerCase()));
        }
      });
      el.textContent = '';
      el.appendChild(out);
    });
  }

  /* 3. intro and reveal ------------------------------------------------- */
  function finishIntro() {
    root.classList.add('is-ready', 'intro-done');
    const intro = $('#intro');
    if (intro) intro.remove();
    openFromHash();
  }

  function runIntro() {
    const bg = $('#introBg');
    const center = $('#introCenter');
    const pct = $('#introPct');
    if (!$('#intro') || reduced) { finishIntro(); return; }

    const seen = store.get('ha-seen') === '1';
    store.set('ha-seen', '1');
    const hold = seen ? 500 : 1700;           // how long the mark animation plays
    const start = performance.now();
    let lifted = false;

    const fontsReady = Promise.race([
      Promise.all([document.fonts.load('300 100px "Inter Display"'), document.fonts.ready]),
      new Promise((res) => setTimeout(res, 2200))
    ]);

    (function counter(now) {
      if (lifted) return;
      const t = clamp((now - start) / hold, 0, 1);
      pct.textContent = String(Math.round(ease(t) * 100)).padStart(3, '0');
      if (t < 1) requestAnimationFrame(counter);
    })(start);

    function lift() {
      if (lifted) return;
      lifted = true;
      pct.textContent = '100';
      center.classList.add('is-out');
      bg.classList.add('is-up');
      setTimeout(() => root.classList.add('is-ready'), 350);
      setTimeout(finishIntro, 1050);
    }
    Promise.all([fontsReady, new Promise((res) => setTimeout(res, hold))]).then(lift);

    const skip = $('#introSkip');
    if (skip) skip.addEventListener('click', lift);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') lift(); }, { once: true });
  }

  /* 4. header, menu, progress ------------------------------------------- */
  function initChrome() {
    const bar = $('#bar');
    const prog = $('#progress');
    let queued = false;

    function onScroll() {
      queued = false;
      const y = window.scrollY;
      bar.classList.toggle('is-stuck', y > 8);
      const max = document.documentElement.scrollHeight - innerHeight;
      prog.style.setProperty('--p', max > 0 ? clamp(y / max, 0, 1).toFixed(4) : '0');
    }
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    // the nav marks the chapter that is crossing the middle of the screen
    const links = new Map($$('.bar__nav a').map((a) => [a.getAttribute('href').slice(1), a]));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((a, k) => a.setAttribute('aria-current', String(k === en.target.id)));
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      $$('[data-chapter]').forEach((s) => io.observe(s));
    }

    // Alexandria clock
    const clock = $('#clock');
    if (clock) {
      let fmt;
      try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); } catch (e) { fmt = null; }
      const tick = () => { clock.textContent = fmt ? fmt.format(new Date()) : '--:--:--'; };
      tick(); setInterval(tick, 1000);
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
    window.addEventListener('resize', () => { if (innerWidth >= 1000 && menu.classList.contains('is-open')) setMenu(false); });

    // if the portrait file is missing, show initials instead of a broken image
    const id = $('.id'), img = $('#idImg');
    if (id && img) {
      const fail = () => id.classList.add('no-photo');
      if (img.complete && img.naturalWidth === 0) fail();
      img.addEventListener('error', fail);
    }
  }

  /* 5. reveals and the path timeline ------------------------------------------- */
  function initReveals() {
    const items = $$('[data-reveal], [data-words]');
    if (!('IntersectionObserver' in window) || reduced) { items.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    items.forEach((el) => io.observe(el));
  }

  function initPath() {
    const wrapEl = $('#path-wrap');
    if (!wrapEl) return;
    const fill = $('#pathFill');
    const items = $$('.path__item', wrapEl);
    let queued = false;
    function onScroll() {
      queued = false;
      const r = wrapEl.getBoundingClientRect();
      const mark = innerHeight * 0.62;
      const p = clamp((mark - r.top) / (r.height - 40), 0, 1);
      fill.style.setProperty('--p', p.toFixed(4));
      items.forEach((it) => it.classList.toggle('is-lit', it.getBoundingClientRect().top + 14 < mark));
    }
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* 6. the "cleaning" figure --------------------------------------------- */
  function initClean() {
    const fig = $('#clean');
    if (!fig) return;
    const body = $('#cleanBody');
    const state = $('#cleanState');
    const cells = $$('td[data-raw]', body);
    cells.forEach((c) => { c.dataset.clean = c.textContent; });
    const dups = $$('tr[data-dup]', body);
    const allRows = $$('tr', body);
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let visible = false;
    const untilVisible = async () => { while (!visible || document.hidden) await sleep(250); };

    const issues = cells.filter((c) => !c.closest('tr[data-dup]')).length + dups.length;
    function showRaw() {
      fig.classList.add('is-raw');
      cells.forEach((c) => { c.textContent = c.dataset.raw; c.classList.add('is-bad'); c.classList.remove('is-fixed'); });
      dups.forEach((r) => { r.hidden = false; r.classList.remove('is-gone'); r.classList.add('is-dup'); });
      state.textContent = 'raw · ' + allRows.length + ' rows · ' + issues + ' issues';
    }
    function showClean() {
      fig.classList.remove('is-raw');
      cells.forEach((c) => { c.textContent = c.dataset.clean; c.classList.remove('is-bad', 'is-fixed'); });
      dups.forEach((r) => { r.hidden = true; r.classList.remove('is-dup'); });
      state.textContent = 'clean · ' + (allRows.length - dups.length) + ' rows · 0 issues';
    }

    if (reduced) { showClean(); return; }
    showRaw();
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0.6 }).observe(fig);
    else visible = true;

    (async function run() {
      for (;;) {
        await untilVisible();
        await sleep(1800);                       // let the messy data be seen first
        for (const c of cells) {
          await untilVisible();
          c.textContent = c.dataset.clean;
          c.classList.remove('is-bad'); c.classList.add('is-fixed');
          setTimeout(() => c.classList.remove('is-fixed'), 700);
          await sleep(230);
        }
        dups.forEach((r) => r.classList.add('is-gone'));
        await sleep(500);
        dups.forEach((r) => { r.hidden = true; r.classList.remove('is-dup'); });
        fig.classList.remove('is-raw');
        state.textContent = 'clean · ' + (allRows.length - dups.length) + ' rows · 0 issues';
        await sleep(4200);
        showRaw();
      }
    })();
  }

  /* 7. dossiers --------------------------------------------------------- */
  let openId = null;
  let zTop = 80;
  let pushed = false;
  let opener = null;
  const covered = () => $$('main, .bar, .foot, .hud');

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
    const el = document.getElementById(openId);
    el.classList.remove('is-open');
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
        const next = all[(i + Number(b.dataset.dnav) + all.length) % all.length];
        openDossier(next.id);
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

  /* 8. copy email and start --------------------------------------------- */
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

  /* start --------------------------------------------------------------- */
  function init() {
    const year = $('#year'); if (year) year.textContent = String(new Date().getFullYear());
    splitHero();
    splitWords();
    initChrome();
    initReveals();
    initPath();
    initClean();
    initDossiers();
    initCopy();
    runIntro();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
