/* ==========================================================================
   Hagar Arafa, portfolio. Plain JavaScript, no libraries.

   Parts of this file
   1.  helpers
   2.  text splitting (hero letters, heading words)
   3.  intro sequence and page reveal
   4.  the field: dots lit by a rotating beam (hero and contact)
   5.  the lens: portrait with a colour "lantern", bezel hand
   6.  chrome: header, active chapter, clock, menu, HUD
   7.  reveals on scroll, the signal figure, the path timeline
   8.  dossiers (project panels)
   9.  small details: cursor, magnetic buttons, hover glow, copy email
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

  /* One angle shared by every beam on the page, so the lens hand and the
     light on the dots always agree. About 20 seconds per full turn. */
  const beamAngle = (t) => (t * 0.00032 + 0.9) % TAU;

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
    const intro = $('#intro');
    const bg = $('#introBg');
    const center = $('#introCenter');
    const pct = $('#introPct');
    if (!intro || reduced) { finishIntro(); return; }

    const seen = store.get('ha-seen') === '1';
    store.set('ha-seen', '1');
    const hold = seen ? 900 : 3000;          // how long the logo sequence plays
    const start = performance.now();
    let irisStarted = false;

    const fontsReady = Promise.race([
      Promise.all([
        document.fonts.load('200 100px "Inter Display"'),
        document.fonts.load('italic 400 100px "Lora"'),
        document.fonts.ready
      ]),
      new Promise((res) => setTimeout(res, 2500))
    ]);

    function counter(now) {
      if (irisStarted) return;
      const t = clamp((now - start) / (hold - 200), 0, 1);
      pct.textContent = String(Math.round(ease(t) * 100)).padStart(3, '0');
      if (t < 1) requestAnimationFrame(counter);
    }
    requestAnimationFrame(counter);

    function iris() {
      if (irisStarted) return;
      irisStarted = true;
      pct.textContent = '100';
      center.classList.add('is-out');
      const max = Math.hypot(innerWidth, innerHeight) / 2 + 80;
      const t0 = performance.now();
      const dur = 1250;
      setTimeout(() => root.classList.add('is-ready'), 260);
      (function step(now) {
        const t = clamp((now - t0) / dur, 0, 1);
        bg.style.setProperty('--r', (ease(t) * max).toFixed(1) + 'px');
        if (t < 1) requestAnimationFrame(step); else finishIntro();
      })(t0);
    }

    Promise.all([fontsReady, new Promise((res) => setTimeout(res, hold))]).then(iris);

    const skip = $('#introSkip');
    if (skip) skip.addEventListener('click', iris);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') iris(); }, { once: true });
  }

  /* 4. the field -------------------------------------------------------- */
  const ticking = []; // functions run each animation frame
  function loop(now) {
    for (let i = 0; i < ticking.length; i++) ticking[i](now);
    requestAnimationFrame(loop);
  }

  const pointer = { x: -9999, y: -9999, active: false };
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.active = false; });

  function initField(canvas, opts) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const phase = opts.phase || 0;
    let w = 0, h = 0, gap = 24;
    let xs, ys, dist, ang, n = 0;
    let ox = 0, oy = 0, clearR = 0, R = 1;
    let visible = true, last = 0;

    function build() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = w < 700 ? 20 : 24;
      const o = opts.origin(r, w, h);
      ox = o.x; oy = o.y; clearR = o.clear || 0;
      R = Math.max(w, h) * 1.05;
      const cols = Math.ceil(w / gap) + 1, rows = Math.ceil(h / gap) + 1;
      xs = new Float32Array(cols * rows); ys = new Float32Array(cols * rows);
      dist = new Float32Array(cols * rows); ang = new Float32Array(cols * rows);
      n = 0;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * gap + (j % 2 ? gap / 2 : 0), y = j * gap;
          const d = Math.hypot(x - ox, y - oy);
          if (d < clearR) continue;      // keep the area around the lamp clear
          xs[n] = x; ys[n] = y; dist[n] = d; ang[n] = Math.atan2(y - oy, x - ox); n++;
        }
      }
    }

    const wrap = (d) => d - TAU * Math.round(d / TAU);
    // lit amount for one beam: sharp at the head, long soft tail behind it
    const lit = (d) => (d >= 0 ? Math.exp(-(d * d) / 0.0049) : Math.exp(d / 0.6));

    function draw(now) {
      if (!n) return;
      const a = (beamAngle(reduced ? 0 : now) + phase) % TAU;
      const r = canvas.getBoundingClientRect();
      const px = pointer.active ? pointer.x - r.left : -9999;
      const py = pointer.active ? pointer.y - r.top : -9999;
      const t = reduced ? 0 : now;
      ctx.clearRect(0, 0, w, h);

      // soft body of the two beams (needs conic gradients; skipped if unsupported)
      if (ctx.createConicGradient) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 2; k++) {
          const g = ctx.createConicGradient(a + k * Math.PI, ox, oy);
          g.addColorStop(0, 'rgba(243,216,144,0.20)');
          g.addColorStop(0.012, 'rgba(243,216,144,0)');
          g.addColorStop(0.9, 'rgba(243,216,144,0)');
          g.addColorStop(1, 'rgba(243,216,144,0.20)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }

      // pass 1: dots that nothing touches, drawn as one batch
      ctx.fillStyle = 'rgba(234,228,214,0.15)';
      ctx.beginPath();
      const litList = [];
      for (let i = 0; i < n; i++) {
        const x = xs[i], y = ys[i];
        const s1 = wrap(ang[i] - a);
        const s2 = wrap(ang[i] - a - Math.PI);
        let I = Math.max(lit(s1), lit(s2));
        const fall = Math.max(0, 1 - dist[i] / R);
        I *= Math.pow(fall, 0.7);
        let k = 0;
        const dx = x - px, dy = y - py;
        if (dx < 150 && dx > -150 && dy < 150 && dy > -150) {
          const dd = Math.hypot(dx, dy);
          if (dd < 150) { k = (1 - dd / 150); k *= k; }
        }
        const wave = Math.sin(x * 0.011 + y * 0.008 + t * 0.0007);
        const base = 0.85 + 0.22 * wave;
        if (I < 0.03 && k < 0.03) {
          ctx.moveTo(x + base, y);
          ctx.arc(x, y, base, 0, TAU);
        } else {
          litList.push(x, y, base, I, k);
        }
      }
      ctx.fill();

      // pass 2: lit dots one by one (colour and size change per dot)
      for (let i = 0; i < litList.length; i += 5) {
        const x = litList[i], y = litList[i + 1], base = litList[i + 2], I = litList[i + 3], k = litList[i + 4];
        const m = Math.max(I, k);
        const rad = base + 1.9 * I + 1.6 * k;
        if (I >= k) {
          ctx.fillStyle = 'rgba(' + Math.round(lerp(234, 243, I)) + ',' + Math.round(lerp(228, 216, I)) + ',' + Math.round(lerp(214, 144, I)) + ',' + (0.15 + 0.85 * m).toFixed(3) + ')';
        } else {
          ctx.fillStyle = 'rgba(79,162,156,' + (0.2 + 0.8 * m).toFixed(3) + ')';
        }
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, TAU);
        ctx.fill();
      }

      // the lamp itself, only when there is no portrait to be the lamp
      if (opts.lamp) {
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, 70);
        g.addColorStop(0, 'rgba(243,216,144,0.9)');
        g.addColorStop(0.15, 'rgba(243,216,144,0.35)');
        g.addColorStop(1, 'rgba(243,216,144,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(ox, oy, 70, 0, TAU); ctx.fill();
        ctx.fillStyle = '#F3D890';
        ctx.beginPath(); ctx.arc(ox, oy, 3.2, 0, TAU); ctx.fill();
      }
    }

    build();
    draw(0);
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); draw(performance.now()); }, 120); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { build(); draw(performance.now()); }, 120); }).observe(canvas);
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas);

    if (!reduced) {
      ticking.push((now) => {
        if (!visible || document.hidden) return;
        if (now - last < 33) return;          // about 30 frames per second
        last = now;
        draw(now);
      });
    }
  }

  /* 5. the lens --------------------------------------------------------- */
  function initLens() {
    const lens = $('#lens');
    if (!lens) return;
    const glass = $('#lensGlass');
    const col = $('#lensCol');
    const hand = $('#lensHand');
    const imgs = $$('.lens__img', lens);

    // if the photo file is missing, show initials instead of a broken image
    const probe = $('.lens__img--duo', lens);
    const fail = () => lens.classList.add('no-photo');
    if (probe) {
      if (probe.complete && probe.naturalWidth === 0) fail();
      probe.addEventListener('error', fail);
    }

    let cx = 50, cy = 42, rad = 0.26;   // lantern position (percent) and size (share of glass)
    let tx = 50, ty = 42, tr = 0.26;
    let px = 0, py = 0;
    let visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(lens);

    function update(now) {
      if (!visible || document.hidden) return;
      const gr = glass.getBoundingClientRect();
      const inside = pointer.active && finePointer &&
        pointer.x > gr.left - 30 && pointer.x < gr.right + 30 && pointer.y > gr.top - 30 && pointer.y < gr.bottom + 30;
      if (inside) {
        // image box is 112% of the glass and offset by -6%
        tx = ((pointer.x - gr.left + 0.06 * gr.width) / (1.12 * gr.width)) * 100;
        ty = ((pointer.y - gr.top + 0.06 * gr.height) / (1.12 * gr.height)) * 100;
        tr = 0.34;
      } else {
        const t = reduced ? 0 : now;
        tx = 50 + 20 * Math.sin(t * 0.00055);
        ty = 42 + 13 * Math.sin(t * 0.0008 + 1.2);
        tr = 0.26;
      }
      cx = lerp(cx, tx, 0.12); cy = lerp(cy, ty, 0.12); rad = lerp(rad, tr, 0.1);
      col.style.setProperty('--lx', cx.toFixed(2) + '%');
      col.style.setProperty('--ly', cy.toFixed(2) + '%');
      col.style.setProperty('--lr', (rad * gr.width * 1.12).toFixed(1) + 'px');

      // the portrait leans very slightly toward the pointer
      if (finePointer && pointer.active) {
        const mx = (pointer.x - (gr.left + gr.width / 2)) / innerWidth;
        const my = (pointer.y - (gr.top + gr.height / 2)) / innerHeight;
        px = lerp(px, -mx * 18, 0.08); py = lerp(py, -my * 18, 0.08);
      }
      imgs.forEach((im) => { im.style.setProperty('--px', px.toFixed(2) + 'px'); im.style.setProperty('--py', py.toFixed(2) + 'px'); });

      // the bezel hand points where the beam points
      const deg = (beamAngle(reduced ? 0 : now) * 180) / Math.PI + 90;
      hand.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' 200 200)');
    }
    update(0);
    ticking.push(update);
  }

  /* 6. chrome ----------------------------------------------------------- */
  function initChrome() {
    const bar = $('#bar');
    const hero = $('.hero__text');
    let y = 0, queued = false;

    function onScroll() {
      queued = false;
      y = window.scrollY;
      bar.classList.toggle('is-stuck', y > 8);
      // the hero content drifts up and fades as you leave it
      const vh = innerHeight;
      if (!reduced && y < vh * 1.2) {
        const p = clamp(y / (vh * 0.9), 0, 1);
        if (hero) { hero.style.transform = 'translate3d(0,' + (y * 0.12).toFixed(1) + 'px,0)'; hero.style.opacity = String(1 - p * 0.85); }
      }
    }
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    // active chapter: nav highlight and the small HUD at the bottom right
    const links = new Map($$('.bar__nav a').map((a) => [a.getAttribute('href').slice(1), a]));
    const hudN = $('#hudN'), hudT = $('#hudT');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const id = en.target.id;
          links.forEach((a, k) => a.setAttribute('aria-current', String(k === id)));
          hudN.textContent = en.target.dataset.chapter;
          hudT.textContent = en.target.dataset.title;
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
  }

  /* 7. reveals, signal, path ------------------------------------------- */
  function initReveals() {
    const items = $$('[data-reveal], [data-words]');
    if (!('IntersectionObserver' in window) || reduced) { items.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    items.forEach((el) => io.observe(el));
  }

  function initSignal() {
    const fig = $('#signal');
    if (!fig) return;
    const raw = $('#signalRaw'), clean = $('#signalClean'), label = $('#signalPct');
    const N = 220, W = 1200, mid = 75, amp = 34;
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
    const noise = Array.from({ length: N + 1 }, (_, i) => rnd() * 2 + (i % 17 === 0 ? rnd() * 3 : 0));
    const sine = (i) => mid - amp * Math.sin((i / N) * TAU * 3);
    let cleanD = '';
    for (let i = 0; i <= N; i++) cleanD += (i ? 'L' : 'M') + ((i / N) * W).toFixed(1) + ' ' + sine(i).toFixed(2);
    clean.setAttribute('d', cleanD);

    function render(p) {
      let d = '';
      const k = 1 - p;
      for (let i = 0; i <= N; i++) d += (i ? 'L' : 'M') + ((i / N) * W).toFixed(1) + ' ' + clamp(sine(i) + noise[i] * 30 * k * k, 4, 146).toFixed(2);
      raw.setAttribute('d', d);
      clean.style.opacity = String(0.2 + 0.8 * ease(p));
      label.textContent = 'noise ' + Math.round(k * 100) + '%';
    }
    render(reduced ? 1 : 0);
    if (reduced) return;

    let queued = false;
    function onScroll() {
      queued = false;
      const r = fig.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      render(clamp((innerHeight * 0.92 - r.top) / (innerHeight * 0.6), 0, 1));
    }
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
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

  /* 8. dossiers --------------------------------------------------------- */
  let openId = null;
  let zTop = 80;
  let pushed = false;
  let opener = null;
  const covered = () => $$('main, .bar, .foot, .hud');

  function openDossier(id, from) {
    const el = document.getElementById(id);
    if (!el || !el.classList.contains('dossier')) return;
    const prev = openId ? document.getElementById(openId) : null;
    const cur = $('#cursor'); if (cur) cur.classList.remove('has-label', 'is-link');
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

  /* 9. small details ---------------------------------------------------- */
  function initDetails() {
    // glow that follows the pointer inside each project row
    $$('.proj__a').forEach((a) => {
      a.addEventListener('pointermove', (e) => {
        const r = a.getBoundingClientRect();
        a.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        a.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    if (!finePointer || reduced) return;

    // trailing cursor ring
    const cur = $('#cursor'), label = $('#cursorLabel');
    let cx = 0, cy = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', (e) => {
      if (!e.clientX && !e.clientY) return;
      tx = e.clientX; ty = e.clientY;
      cur.classList.add('is-on');
      const t = e.target.closest ? e.target.closest('a, button, [data-cursor]') : null;
      cur.classList.toggle('is-link', !!t);
      const text = t && (t.dataset.cursor || (t.matches('.proj__a') ? 'Open' : ''));
      label.textContent = text || '';
      cur.classList.toggle('has-label', !!text);
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    ticking.push(() => {
      cx = lerp(cx, tx, 0.2); cy = lerp(cy, ty, 0.2);
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
    });

    // magnetic buttons: they lean toward the pointer when it is near
    const mags = $$('.mag');
    window.addEventListener('pointermove', (e) => {
      mags.forEach((m) => {
        const r = m.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const near = Math.hypot(dx, dy) < Math.max(r.width, r.height) * 0.9;
        m.style.transition = near ? 'transform 0.15s linear' : 'transform 0.7s cubic-bezier(0.16,1,0.3,1)';
        m.style.transform = near ? 'translate(' + (dx * 0.22).toFixed(1) + 'px,' + (dy * 0.3).toFixed(1) + 'px)' : '';
      });
    }, { passive: true });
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

  /* start --------------------------------------------------------------- */
  function init() {
    const year = $('#year'); if (year) year.textContent = String(new Date().getFullYear());
    splitHero();
    splitWords();
    initChrome();
    initReveals();
    initSignal();
    initPath();
    initDossiers();
    initDetails();
    initCopy();
    // beam origin for the hero: the centre of the lens; clear area = the lens ring
    initField($('#field'), {
      origin: (r) => {
        const l = $('#lens').getBoundingClientRect();
        return { x: l.left - r.left + l.width / 2, y: l.top - r.top + l.height / 2, clear: l.width * 0.5 };
      }
    });
    // beam origin for the contact area: a lamp on the right edge
    initField($('#field2'), {
      lamp: true, phase: 2.2,
      origin: (r, w, h) => ({ x: w * (w < 700 ? 0.86 : 0.9), y: h * 0.46, clear: 0 })
    });
    initLens();
    if (!reduced) requestAnimationFrame(loop);
    runIntro();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
