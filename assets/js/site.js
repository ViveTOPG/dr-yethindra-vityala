/* Dr. Yethindra Vityala — interactions
   Lenis smooth scroll + GSAP ScrollTrigger. Every feature is guarded so a page
   only runs what it contains. Reduced-motion users get static, readable pages. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = !!window.gsap && !!window.ScrollTrigger;
  root.classList.remove('no-js');
  if (reduced || !hasGSAP) root.classList.add('reduced');
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = $(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(t, { offset: -70 }) : t.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- top bar ---------- */
  const bar = $('.topbar');
  if (bar) {
    let last = 0;
    const darkSecs = $$('[data-dark]');
    const onScroll = () => {
      const y = scrollY;
      bar.classList.toggle('is-scrolled', y > 40);
      bar.classList.toggle('is-hidden', y > 300 && y > last && !document.body.classList.contains('menu-open'));
      last = y;
      const probe = 30;
      const over = darkSecs.find((s) => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; });
      bar.classList.toggle('on-dark', !!over);
      bar.classList.toggle('on-blue', over?.dataset.dark === 'blue');
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- drawer menu ---------- */
  /* keeps Tab inside an open dialog; call the returned function to let go */
  const trapFocus = (box) => {
    const onKey = (e) => {
      if (e.key !== 'Tab') return;
      const items = $$('a[href], button, input, select, textarea, iframe', box).filter((x) => !x.disabled && x.getClientRects().length);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1], at = document.activeElement;
      if (!box.contains(at) || (e.shiftKey && at === first)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  };

  const drawer = $('.drawer');
  let releaseMenu = null;
  const openMenu = (open) => {
    if (!drawer) return;
    const was = drawer.classList.contains('is-open');
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
    $('.menu-btn')?.setAttribute('aria-expanded', String(open));
    open ? lenis?.stop() : lenis?.start();
    if (open) { releaseMenu = trapFocus(drawer); $('.drawer nav a')?.focus(); }
    else if (was) { releaseMenu?.(); $('.menu-btn')?.focus(); }
  };
  $('.menu-btn')?.addEventListener('click', () => openMenu(true));
  $('.drawer-close')?.addEventListener('click', () => openMenu(false));
  $$('.drawer a').forEach((a) => a.addEventListener('click', () => openMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer?.classList.contains('is-open')) openMenu(false); });

  /* ---------- toast ---------- */
  const toast = (msg) => {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200);
  };
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  };

  function heroIn() {
    if (!hasGSAP || reduced) return;
    const lines = $$('.hero-name .line > span, .phero h1 .split-line > span');
    if (lines.length) gsap.from(lines, { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.08 });
    const photo = $('.hero-bg img');
    if (photo) gsap.from(photo, { scale: 1.08, duration: 2, ease: 'expo.out' });
    let fromSite = false;
    try { fromSite = 'onpagereveal' in window && new URL(document.referrer).origin === location.origin; } catch {}
    if (!fromSite) gsap.from('.hero-kicker, .hero-foot > *, .phero-grid > *, .phero-aside, .phero .crumb', { y: 24, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.06, delay: 0.25 });
  }
  heroIn();

  if (!hasGSAP || reduced) { initStatic(); return; }

  /* ---------- reveal on scroll ---------- */
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });

  /* ---------- word-by-word reveal statement ---------- */
  $$('.reveal-text').forEach((el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement('span'); s.className = 'w' + (node.tagName === 'EM' ? ' hl' : ''); s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    const words = $$('.w', el);
    ScrollTrigger.create({
      trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true,
      onUpdate: (st) => { const n = Math.round(st.progress * words.length); words.forEach((w, i) => w.classList.toggle('on', i < n)); },
    });
  });

  /* ---------- count-up numbers ---------- */
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en-IN'); } }),
    });
  });

  /* ---------- big portrait: ink spreads out from the centre, image settles from a slight zoom ---------- */
  $$('[data-clip-reveal] .ip-frame').forEach((f) => {
    const img = $('img', f);
    const ink = { r: 0 };
    gsap.to(ink, { r: 150, ease: 'none', onUpdate: () => f.style.setProperty('--r', ink.r + '%'), scrollTrigger: { trigger: f, start: 'top 92%', end: 'top 45%', scrub: true } });
    f.style.setProperty('--r', '0%');
    gsap.fromTo(img, { scale: 1.05 }, { scale: 1.0, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- polaroid parallax ---------- */
  $$('[data-parallax]').forEach((el) => {
    gsap.fromTo(el, { y: 60 }, { y: -60, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- ECG heartbeat timeline ---------- */
  /* one horizontal trace for every screen: scroll pins the section and drives the line sideways.
     Phones and tablets (<= 860px) get the same trace with wider cards, a centred first and last
     milestone and a longer, calmer scroll. Screens under 500px tall (landscape phones) keep the plain list. */
  const ecg = $('.ecg-sec');
  if (ecg) {
    const track = $('.ecg-track', ecg);
    const svg = $('.ecg-svg', ecg);
    const nodes = $$('.ecg-node', ecg);
    const NS = 'http://www.w3.org/2000/svg';
    const PEN = 0.62; // the "pen" sits at 62% of the screen; everything left of it is drawn
    nodes.forEach((n, i) => n.classList.add(i % 2 ? 'down' : 'up'));
    // the drawn trace is revealed by a clip rect that ends exactly at the pen, so line, cards and year stay in sync
    const clip = document.createElementNS(NS, 'clipPath'); clip.id = 'ecg-clip';
    const rect = document.createElementNS(NS, 'rect'); rect.setAttribute('x', 0); rect.setAttribute('width', 0);
    clip.appendChild(rect); svg.appendChild(clip);
    const live = $('.live', svg);
    live.setAttribute('clip-path', 'url(#ecg-clip)');
    const head = document.createElementNS(NS, 'circle'); head.setAttribute('r', 5); head.setAttribute('class', 'pen'); svg.appendChild(head);
    const yearEl = $('.ecg-bpm', ecg);
    const yearTxt = document.createTextNode(''); if (yearEl) { yearEl.lastChild.remove?.(); yearEl.appendChild(yearTxt); }
    const years = nodes.map((n) => $('.yr', n).textContent);
    const bar = $('.ecg-progress .bar i', ecg);
    let vw = innerWidth, small = false, builtW = 0, W = 0, mid = 0, shift = 0, xs = [], yAt = new Float32Array(2), shown = -1;

    const build = () => {
      vw = innerWidth; builtW = vw; small = vw <= 860;
      ecg.classList.toggle('ecg-sm', small);
      // phones: one card in focus at a time, the next one coming in from the right
      const cardW = small ? Math.round(Math.min(vw * 0.72, 330)) : 240;
      if (small) ecg.style.setProperty('--ecg-card', cardW + 'px'); else ecg.style.removeProperty('--ecg-card');
      const tb = track.getBoundingClientRect();
      const tallest = (cls) => Math.max(0, ...nodes.filter((n) => n.classList.contains(cls)).map((n) => $('.card', n).offsetHeight));
      // highest a peak dot may sit and lowest a trough dot may sit, so no card touches the heading or the progress line
      const room = () => {
        const tb = track.getBoundingClientRect();
        const progTop = $('.ecg-progress', ecg).getBoundingClientRect().top - tb.top;
        const headBottom = $('.ecg-head', ecg).getBoundingClientRect().bottom - tb.top;
        return [headBottom + (small ? 10 : 16) + 22 + tallest('up'), progTop - (small ? 14 : 20) - 22 - tallest('down')];
      };
      ecg.classList.remove('ecg-tight', 'ecg-compact');
      let [lo, hi] = room();
      // short laptop screens: smaller heading and cards so the spikes keep their height
      const compact = !small && hi - lo < 200;
      if (compact) { ecg.classList.add('ecg-compact'); [lo, hi] = room(); }
      // short phones: tighter type so the cards above and below the line both fit
      if (small && hi - lo < 110) { ecg.classList.add('ecg-tight'); [lo, hi] = room(); }
      const H = track.clientHeight;
      // phones: cards on the same side of the line sit a card width plus a little apart
      const gap = small ? Math.round(cardW * 0.53 + 6) : Math.max(300, Math.min(380, vw * 0.24));
      const startX = small ? vw * 0.5 : vw * 0.42;
      const lastX = startX + (nodes.length - 1) * gap;
      W = small ? lastX + vw * 0.5 : lastX + vw * (1 - PEN) + 120;
      track.style.width = W + 'px';
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', W);
      rect.setAttribute('y', -H); rect.setAttribute('height', H * 3);
      // build the ECG: flat baseline with a QRS complex at each milestone; on short screens the baseline moves to share what room there is
      xs = nodes.map((_, i) => startX + i * gap);
      let upMax, downD;
      if (small) {
        // phones: calmer spikes so the cards stay close to the line, the trace centred in the room left
        const up = Math.min(H * 0.22, 130), dn = Math.min(H * 0.15, 90), k = Math.min(1, Math.max(0, hi - lo) / (up + dn));
        upMax = Math.max(6, up * k); downD = Math.max(6, dn * k);
        mid = (lo + upMax + hi - downD) / 2;
      } else if (compact) {
        const span = Math.max(0, hi - lo);
        upMax = Math.max(6, span * 0.6); downD = Math.max(6, span * 0.4);
        mid = lo + upMax;
      } else {
        mid = lo + H * 0.15 <= hi - H * 0.1 ? Math.min(Math.max(H * 0.5, lo + H * 0.15), hi - H * 0.1) : (lo + hi) / 2;
        upMax = Math.max(6, mid - lo);
        downD = Math.max(6, Math.min(H * 0.3, hi - mid));
      }
      let d = `M0 ${mid}`, x = 0;
      xs.forEach((nx, i) => {
        // small p-waves between spikes for a real trace feel
        for (let px = x + 60; px < nx - 70; px += 110) d += ` L${px} ${mid} q 14 -14 28 0`;
        const peak = small || compact ? upMax * (i % 2 ? 0.8 : 1) : Math.min(H * (i % 2 ? 0.38 : 0.48), upMax);
        d += ` L${nx - 30} ${mid} L${nx - 18} ${mid + 14} L${nx - 6} ${mid - peak} L${nx + 8} ${mid + downD} L${nx + 20} ${mid} q 22 -22 44 0`;
        x = nx + 64;
        const n = nodes[i];
        // pin the dot to the exact tip: the peak (up) or the trough (down) of this spike
        n.style.left = (i % 2 ? nx + 8 : nx - 6) + 'px';
        n.style.top = (i % 2 ? mid + downD : mid - peak) + 'px';
      });
      d += ` L${W} ${mid}`;
      $$('path', svg).forEach((p) => p.setAttribute('d', d));
      shift = W - vw;
      // x -> y lookup along the trace so the pen dot rides the line through every spike
      yAt = new Float32Array(Math.ceil(W) + 2).fill(mid);
      for (let l = 0, L = live.getTotalLength(); l <= L; l += 2) { const pt = live.getPointAtLength(l); yAt[Math.round(pt.x)] = pt.y; }
      shown = -1;
    };

    const render = (p) => {
      gsap.set(track, { x: -shift * p });
      const pen = shift * p + vw * PEN;
      rect.setAttribute('width', pen);
      head.setAttribute('cx', pen);
      head.setAttribute('cy', yAt[Math.round(pen)] ?? mid);
      bar.style.transform = `scaleX(${p})`;
      let last = -1;
      nodes.forEach((n, i) => { const on = xs[i] <= pen; n.classList.toggle('on', on); if (on) last = i; });
      if (last !== shown) { shown = last; yearTxt.textContent = last >= 0 ? years[last] : years[0]; }
    };

    // phone browser bars showing and hiding must not re-lay the pinned section out
    ScrollTrigger.config({ ignoreMobileResize: true });
    let runs = 0;
    gsap.matchMedia().add('(min-height: 500px)', () => {
      ecg.classList.add('ecg-hz');
      build();
      // rebuild on a real width change (rotation, window resize); phones also rebuild on every refresh so
      // late-loading fonts cannot leave cards overlapping the line. The rebuild runs inside `end`, where
      // ScrollTrigger has already released the pin, so the section is measured at its natural size.
      let dirty = false;
      const onInit = () => { if (innerWidth !== builtW || small) dirty = true; };
      ScrollTrigger.addEventListener('refreshInit', onInit);
      ScrollTrigger.create({
        trigger: ecg, pin: $('.ecg-pin', ecg), start: 'top top',
        // desktop: a little more than the sideways distance; phones: ~0.3 screen heights per milestone
        end: () => { if (dirty) { dirty = false; build(); } return '+=' + Math.round(small ? Math.max(shift * 1.1, (nodes.length - 1) * innerHeight * 0.3) : shift * 1.1); },
        invalidateOnRefresh: true, anticipatePin: innerWidth <= 860 ? 1 : 0, refreshPriority: 1,
        onUpdate: (s) => render(s.progress), onRefresh: (s) => render(s.progress),
      });
      render(0);
      // a landscape phone rotated back to portrait: the pin comes back after the triggers below it were measured
      if (runs++) { ScrollTrigger.sort(); requestAnimationFrame(() => ScrollTrigger.refresh()); }
      // ScrollTrigger can skip its refresh when a phone is rotated back to the size it loaded at
      let rz = 0;
      const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth !== builtW) ScrollTrigger.refresh(); }, 250); };
      addEventListener('resize', onResize);
      return () => {
        clearTimeout(rz); removeEventListener('resize', onResize);
        ScrollTrigger.removeEventListener('refreshInit', onInit);
        ecg.classList.remove('ecg-hz');
        gsap.set(track, { x: 0 });
      };
    });
  }

  /* ---------- diagonal cobalt wipe ---------- */
  $$('.wipe').forEach((w) => {
    const panel = $('.wipe-panel', w);
    const o = { p: 0 };
    gsap.to(o, {
      p: 1, ease: 'none',
      scrollTrigger: { trigger: w, start: 'top top', end: () => (matchMedia('(max-width: 760px)').matches ? '+=55%' : '+=100%'), scrub: true, pin: true },
      onUpdate: () => {
        // a diagonal edge sweeping from bottom-right to top-left, fully covered at the end of the pin
        const p = o.p * 160;
        panel.style.clipPath = `polygon(${100 - p + 60}% 0, 100% 0, 100% 100%, ${100 - p}% 100%)`;
      },
    });
  });

  /* ---------- section headline line reveals ---------- */
  $$('[data-lines]').forEach((h) => {
    gsap.from($$('.split-line > span', h), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: h, start: 'top 85%', once: true } });
  });

  /* ---------- periodic table entrance ---------- */
  $$('.ptable').forEach((t) => {
    const faces = $$('.el:not(.el--gap) .el-face', t);
    gsap.set(faces, { opacity: 0, rotateX: -70, y: 30, transformOrigin: '50% 0%' });
    ScrollTrigger.create({
      trigger: t, start: 'top 85%', once: true,
      onEnter: () => gsap.to(faces, { opacity: 1, rotateX: 0, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.018, clearProps: 'opacity,transform' }),
    });
  });

  initStatic();

  /* ======================================================================
     Features that work with or without GSAP
     ====================================================================== */
  function initStatic() {
    initHero();
    initRowsPreview();
    initPeriodicTable();
    initLibrary();
    initTheatre();
    initSliders();
    initAboutMark();
    initAccordion();
    initForm();
    $$('.marquee-track').forEach((t) => { if (!t.dataset.dup) { [...t.children].forEach((c) => { const d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); d.tabIndex = -1; t.appendChild(d); }); t.dataset.dup = 1; } });
    if (reduced || !hasGSAP) $$('[data-count]').forEach((el) => { el.textContent = Number(el.dataset.count).toLocaleString('en-IN'); });
  }

  /* hero: letters that thicken toward the cursor and a live ECG whose pulse rises with
     cursor speed. Idles into an automatic wave on touch. */
  function initHero() {
    const hero = $('.hero');
    if (!hero) return;
    if (reduced) { heroStillEcg(hero); return; }
    const name = $('.hero-name', hero);
    const photo = $('.hero-bg img', hero);
    const canvas = $('.hero-ecg', hero);
    const bpmEl = $('.hero-bpm b', hero);
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

    // split the name into letters (leave the handwritten "Dr." alone)
    const chars = [];
    $$('.line > span', name).forEach((lineSpan, li) => {
      const walk = (node) => [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...n.textContent].forEach((c) => {
            const s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
            s._line = li; s._w = li ? 800 : 250; s._d = li ? 112 : 100;
            frag.appendChild(s); chars.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('dr')) walk(n);
      });
      walk(lineSpan);
    });
    name.setAttribute('aria-label', $$('.line', name).map((l) => l.textContent.trim()).join(' ').replace(/^Dr\.\s*/, 'Dr. '));
    const h3 = hero3D(hero, name, chars); // phones: the name as a 3D object (null elsewhere)
    let centers = [];
    const measure = () => { h3?.measure(); centers = chars.map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + scrollY]; }); };
    measure();
    document.fonts?.ready.then(measure);
    addEventListener('resize', () => { name.style.fontSize = ''; measure(); });
    [1800, 5200].forEach((t) => setTimeout(measure, t)); // after the intro and entrance settle

    let px = -9999, py = -9999, lastMove = 0, speed = 0, lx = 0, ly = 0, lt = performance.now();
    hero.addEventListener('pointermove', (e) => {
      const now = performance.now(), dt = Math.max(8, now - lt);
      const v = Math.hypot(e.clientX - lx, e.clientY - ly) / dt * 1000;
      speed = speed * 0.8 + v * 0.2;
      lx = e.clientX; ly = e.clientY; lt = now;
      px = e.clientX; py = e.clientY + scrollY; lastMove = now;
      // portrait parallax
      const r = hero.getBoundingClientRect();
      if (photo && fine) photo.style.translate = `${((e.clientX - r.left) / r.width - 0.5) * -18}px ${((e.clientY - r.top) / r.height - 0.5) * -10}px`;
    });
    hero.addEventListener('pointerleave', () => { lastMove = 0; });
    // touch: the finger keeps steering the letters even after the page starts to scroll (passive, never blocks it)
    const onTouch = (e) => { const t = e.touches[0]; if (t) { px = t.pageX; py = t.pageY; lastMove = performance.now(); } };
    hero.addEventListener('touchstart', onTouch, { passive: true });
    hero.addEventListener('touchmove', onTouch, { passive: true });

    // live ECG (sweep monitor)
    const ctx = canvas?.getContext('2d');
    let buf = null, head = 0, phase = 0, bpm = 68, W = 0, Hc = 0, dpr = 1;
    const sizeCanvas = () => {
      if (!canvas) return;
      dpr = Math.min(2, devicePixelRatio || 1);
      W = canvas.clientWidth; Hc = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = Hc * dpr;
      buf = new Float32Array(Math.ceil(W)).fill(NaN); head = 0;
    };
    sizeCanvas(); addEventListener('resize', sizeCanvas);
    const g = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
    const wave = (t) => 0.1 * g(t, 0.14, 0.025) - 0.16 * g(t, 0.225, 0.008) + g(t, 0.25, 0.011) - 0.32 * g(t, 0.276, 0.01) + 0.24 * g(t, 0.45, 0.04);

    let visible = true, raf = 0, prev = performance.now(), auto = 0;
    const wake = () => { if (visible && !document.hidden && !raf) { prev = performance.now(); raf = requestAnimationFrame(tick); } };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; wake(); }).observe(hero);
    document.addEventListener('visibilitychange', wake);
    function tick(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      const idle = now - lastMove > 2200;
      const on3d = h3?.on();

      // letters: a virtual cursor sweeps the name when the visitor is idle or on touch
      let cx = px, cy = py;
      if (idle) {
        auto += dt;
        const nr = on3d ? h3.box : name.getBoundingClientRect(); // phones: cached box, no layout read per frame
        cx = nr.left + nr.width * (0.5 + 0.48 * Math.sin(auto * 0.7));
        cy = (on3d ? nr.top : nr.top + scrollY) + nr.height * (0.5 + 0.35 * Math.sin(auto * 1.3));
      }
      const R = on3d ? innerWidth * 0.17 : Math.max(140, innerWidth * 0.13);
      chars.forEach((c, i) => {
        const [x, y] = centers[i] || [0, 0];
        const f = Math.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (R * R)));
        const tw = c._line ? 800 - 600 * f : 250 + 620 * f;
        // only the weight swells; the light line never widens, so the name keeps its width
        // (phones: the width axis compensates the weight on both lines, so each line keeps spanning the screen)
        const td = on3d ? (c._line ? 112 + 13 * f : 100 - 12 * f) : c._line ? 112 - 24 * f : 100;
        c._w += (tw - c._w) * 0.14; c._d += (td - c._d) * 0.14;
        c.style.setProperty('--w', c._w.toFixed(1));
        c.style.setProperty('--d', c._d.toFixed(1));
        if (on3d) h3.mirror(i, c);
      });
      // safety: if the name would ever run past the screen edge, step the size down until it fits
      // (phones size each line once in h3.measure instead)
      if (!on3d && name.scrollWidth > name.clientWidth + 2) name.style.fontSize = parseFloat(getComputedStyle(name).fontSize) * 0.985 + 'px';

      // pulse: cursor speed raises the heart rate, it settles back when still
      speed *= 0.94;
      const target = 68 + Math.min(92, speed * 0.045);
      bpm += (target - bpm) * (target > bpm ? 0.08 : 0.012);
      if (bpmEl) { bpmEl.textContent = Math.round(bpm); bpmEl.parentElement.style.setProperty('--beat', (60 / bpm).toFixed(2) + 's'); }
      if (ctx && buf && buf.length) {
        const sweep = Math.max(180, W * 0.16) * dt;
        const amp = Hc * 0.36 * (1 + (bpm - 68) / 160);
        for (let s = 0; s < sweep; s++) {
          phase = (phase + (bpm / 60) * (dt / sweep)) % 1;
          buf[head] = wave(phase) * amp;
          head = (head + 1) % buf.length;
          for (let k = 1; k < 26; k++) buf[(head + k) % buf.length] = NaN; // the gap ahead of the pen
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, Hc);
        const mid = Hc * 0.62;
        ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(226, 65, 46, 0.55)';
        ctx.beginPath();
        let pen = false;
        for (let x = 0; x < buf.length; x++) {
          const v = buf[x];
          if (Number.isNaN(v)) { pen = false; continue; }
          pen ? ctx.lineTo(x, mid - v) : ctx.moveTo(x, mid - v); pen = true;
        }
        ctx.stroke();
        const hx = (head - 1 + buf.length) % buf.length, hy = mid - (buf[hx] || 0);
        ctx.fillStyle = '#e2412e'; ctx.shadowColor = 'rgba(226,65,46,0.9)'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(hx, hy, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      }
      h3?.frame(dt, now, phase);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }

  /* phones (portrait): the name is the object. It tilts toward the finger, the phone (Android, no prompt)
     or idles in a slow float; a stepped depth follows the tilt, a floor shadow slides under it, and a tap
     cycles three looks: ink, blueprint, pulse (the depth beats with the ECG).
     Per frame it only writes a transform, a shadow string and two opacities; boxes are read on measure. */
  function hero3D(hero, name, chars) {
    const mq = matchMedia('(max-width: 760px) and (orientation: portrait)');
    const stage = $('.hero-m-stage', hero);
    if (!stage) return null;
    const floor = $('.hero-m-floor', stage), stats = $('.hero-m-stats', hero);
    const lines = $$(':scope > .line', name);
    // the depth: a copy of the letters behind the face, hidden from screen readers
    const depth = document.createElement('span');
    depth.className = 'hero-depth'; depth.setAttribute('aria-hidden', 'true');
    lines.forEach((l) => depth.appendChild(l.cloneNode(true)));
    $$('[style]', depth).forEach((el) => el.removeAttribute('style')); // drop the entrance tween's start state
    name.appendChild(depth);
    const mirrors = $$('.ch', depth);

    const LOOKS = [ // near and far colour of the depth, then the soft cast shadow
      { label: '01 — Ink', near: [118, 122, 136], far: [214, 216, 224], soft: [14, 15, 19, 0.12] },
      { label: '02 — Blueprint', near: [43, 63, 159], far: [176, 186, 230], soft: [43, 63, 159, 0.12] },
      { label: '03 — Pulse', near: [226, 65, 46], far: [246, 192, 182], soft: [226, 65, 46, 0.16] },
    ];
    const figName = $('.hero-m-fig b', stage), readout = $('.hero-m-read', stage);
    let lastRead = 0;
    const pal = [...LOOKS[0].near, ...LOOKS[0].far, ...LOOKS[0].soft];
    const box = { left: 0, top: 0, width: 1, height: 1 };
    let active = false, look = 0, liveAt = Infinity, touching = false, lastTouch = -1e9;
    let tx = 0, ty = 0, gyro = null, gBase = null, rx = 4, ry = -3, kick = 0, D = 8, heroTop = 0, heroH = 1, stageH = 300, lastShadow = '';
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    const setActive = (on) => {
      active = on;
      hero.classList.toggle('is-3d', on);
      if (!on) { name.style.transform = ''; depth.style.textShadow = ''; lastShadow = ''; }
    };
    const measure = () => {
      if (mq.matches !== active) setActive(mq.matches);
      if (!active) return;
      name.style.transform = '';
      // each line spans the content width: size it from its own measured width (the width axis keeps it there)
      const cw = name.clientWidth * 0.97; // a little air for the tilt
      lines.forEach((l, i) => {
        const w = l.firstElementChild.offsetWidth;
        const fs = parseFloat(getComputedStyle(l).fontSize);
        if (w > 0) hero.style.setProperty(`--l${i + 1}`, (fs * cw / w).toFixed(2) + 'px');
      });
      if (stats) hero.style.setProperty('--hm-stats', stats.offsetHeight + 'px');
      const hr = hero.getBoundingClientRect();
      heroTop = hr.top + scrollY; heroH = hero.offsetHeight || 1; stageH = stage.offsetHeight || 300;
      box.left = hr.left + name.offsetLeft; box.top = heroTop + name.offsetTop; box.width = name.offsetWidth; box.height = name.offsetHeight;
      D = parseFloat(getComputedStyle(lines[0]).fontSize) * 0.1;
    };
    mq.addEventListener?.('change', () => { measure(); });
    setTimeout(() => { liveAt = performance.now(); hero.classList.add('is-live'); }, 1500); // after the letters have risen in

    // finger: the face turns toward it; released, it eases home
    const onT = (e) => {
      const t = e.touches[0]; if (!t || !active) return;
      tx = clamp((t.pageX - (box.left + box.width / 2)) / (box.width / 2), -1, 1);
      ty = clamp((t.pageY - (box.top + box.height / 2)) / (stageH / 2), -1, 1);
      touching = true; hero.classList.add('is-touched');
    };
    hero.addEventListener('touchstart', onT, { passive: true });
    hero.addEventListener('touchmove', onT, { passive: true });
    const offT = () => { touching = false; lastTouch = performance.now(); };
    hero.addEventListener('touchend', offT, { passive: true });
    hero.addEventListener('touchcancel', offT, { passive: true });
    hero.addEventListener('pointermove', (e) => { // a mouse on a narrow window
      if (e.pointerType !== 'mouse' || !active) return;
      tx = clamp((e.pageX - (box.left + box.width / 2)) / (box.width / 2), -1, 1);
      ty = clamp((e.pageY - (box.top + box.height / 2)) / (stageH / 2), -1, 1);
      lastTouch = performance.now();
    });
    // the phone itself: only where no permission prompt is needed (Android); iOS is left alone
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      addEventListener('deviceorientation', (e) => {
        if (e.beta == null || e.gamma == null) return;
        if (gBase == null) gBase = e.beta;
        gBase += (e.beta - gBase) * 0.004; // slowly re-centres on however the phone is held
        gyro = { b: e.beta, g: e.gamma };
      }, { passive: true });
    }
    // tap: next look, with a small push of depth
    name.addEventListener('click', () => {
      if (!active) return;
      look = (look + 1) % LOOKS.length; hero.dataset.look = look; kick = 1;
      hero.classList.add('is-touched');
      if (figName) figName.textContent = LOOKS[look].label;
    });

    const g = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
    const frame = (dt, now, phase) => {
      if (!active) return;
      const t = now / 1000;
      let trx, tr;
      if (touching || now - lastTouch < 700) { trx = 3 - ty * 12; tr = tx * 14; }
      else if (gyro) { trx = 3 + clamp(-(gyro.b - gBase) * 0.35, -10, 10); tr = clamp(gyro.g * 0.45, -13, 13); }
      else { trx = 4 + 2.4 * Math.sin(t * 0.55); tr = -3 + 6.5 * Math.sin(t * 0.37 + 1.2); }
      const sp = clamp((scrollY - heroTop) / heroH, 0, 1); // leaving the hero tips the name back
      trx += sp * 26;
      const k = 1 - Math.exp(-dt * (touching ? 9 : 3.2));
      rx += (trx - rx) * k; ry += (tr - ry) * k;
      kick *= Math.exp(-dt * 3.5);

      // palette eases toward the chosen look
      const L = LOOKS[look], tgt = [...L.near, ...L.far, ...L.soft], kp = 1 - Math.exp(-dt * 5);
      for (let i = 0; i < pal.length; i++) pal[i] += (tgt[i] - pal[i]) * kp;
      const beat = look === 2 ? g(phase, 0.27, 0.045) + 0.35 * g(phase, 0.46, 0.05) : 0;
      const grow = clamp((now - liveAt) / 900, 0, 1), ease = 1 - (1 - grow) ** 3;
      const Dp = D * ease * (1 + 0.4 * kick + 0.5 * beat);
      const dx = Dp * clamp(0.38 - ry / 13, -0.9, 1.3), dy = Dp * clamp(0.62 + rx / 13, -0.6, 1.6);

      const N = 12; let s = '';
      for (let i = 1; i <= N; i++) {
        const f = (i - 1) / (N - 1);
        const c = [0, 1, 2].map((j) => Math.round(pal[j] + (pal[j + 3] - pal[j]) * f));
        s += `${(dx * i / N).toFixed(1)}px ${(dy * i / N).toFixed(1)}px 0 rgb(${c})`;
        s += ', ';
      }
      s += `${(dx * 1.5).toFixed(1)}px ${(dy * 1.5 + 6).toFixed(1)}px ${(14 + 12 * beat).toFixed(0)}px rgba(${pal.slice(6, 9).map(Math.round)},${(pal[9] * ease + 0.25 * beat).toFixed(3)})`;
      if (s !== lastShadow) { depth.style.textShadow = s; depth.style.color = `rgb(${pal.slice(0, 3).map(Math.round)})`; lastShadow = s; }

      name.style.transform = `perspective(620px) translate3d(0, ${(-sp * 24).toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(1 - Math.abs(ry) * 0.0035).toFixed(4)})`; // the near edge never reaches the screen edge
      if (floor) {
        floor.style.transform = `translate3d(${(dx * 2.2).toFixed(1)}px, ${(dy * 0.8 - sp * 20).toFixed(1)}px, 0) scale(${(1 - Math.abs(ry) / 70).toFixed(3)}, ${(0.9 + rx / 60).toFixed(3)})`;
        floor.style.opacity = (ease * (1 - sp) * clamp(0.6 + rx / 30, 0.25, 1)).toFixed(3);
      }
      // instrument readout of the tilt, a few times a second
      if (readout && now - lastRead > 120) {
        lastRead = now;
        const f = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1).padStart(4, '0') + '°';
        readout.textContent = `X ${f(rx)}  Y ${f(ry)}`;
      }
    };
    const mirror = (i, c) => { const m = mirrors[i]; if (m) { m.style.setProperty('--w', c._w.toFixed(1)); m.style.setProperty('--d', c._d.toFixed(1)); } };
    return { on: () => active, measure, frame, mirror, box };
  }

  /* reduced motion: no loop, just one still trace behind the name on phones */
  function heroStillEcg(hero) {
    const canvas = $('.hero-ecg', hero);
    if (!canvas || !canvas.clientWidth) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = (t, m, w) => Math.exp(-(((t - m) / w) ** 2));
    const wave = (t) => 0.1 * g(t, 0.14, 0.025) - 0.16 * g(t, 0.225, 0.008) + g(t, 0.25, 0.011) - 0.32 * g(t, 0.276, 0.01) + 0.24 * g(t, 0.45, 0.04);
    const mid = H * 0.62, amp = H * 0.36, period = Math.max(150, W * 0.42);
    c.lineWidth = 1.6; c.lineJoin = 'round'; c.strokeStyle = 'rgba(226, 65, 46, 0.55)';
    c.beginPath();
    for (let x = 0; x <= W; x++) { const y = mid - wave(((x + period * 0.55) / period) % 1) * amp; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
  }

  /* hover preview card that follows the cursor on list rows */
  function initRowsPreview() {
    const rows = $$('[data-preview]');
    if (!rows.length || matchMedia('(hover: none)').matches) return;
    const card = document.createElement('div');
    card.className = 'hover-preview';
    card.setAttribute('aria-hidden', 'true');
    document.body.appendChild(card);
    let x = 0, y = 0, cx = 0, cy = 0, raf;
    const loop = () => { cx += (x - cx) * 0.18; cy += (y - cy) * 0.18; card.style.left = cx + 'px'; card.style.top = cy + 'px'; raf = requestAnimationFrame(loop); };
    rows.forEach((r) => {
      r.addEventListener('mouseenter', (e) => {
        card.innerHTML = `<div class="k">${r.dataset.previewK || ''}</div><p>${r.dataset.preview}</p>`;
        cx = x = e.clientX + 170; cy = y = e.clientY;
        card.classList.add('on'); cancelAnimationFrame(raf); loop();
      });
      r.addEventListener('mousemove', (e) => { x = Math.min(e.clientX + 170, innerWidth - 150); y = e.clientY; });
      r.addEventListener('mouseleave', () => { card.classList.remove('on'); cancelAnimationFrame(raf); });
    });
  }

  /* periodic table: filter + flip-open detail */
  function initPeriodicTable() {
    const tables = $$('.ptable');
    if (!tables.length) return;
    const data = window.__HONOURS || [];
    const modal = $('.eld');
    $$('.pt-legend button').forEach((b) => b.addEventListener('click', () => {
      const group = b.closest('.pt-legend');
      const was = b.getAttribute('aria-pressed') === 'true';
      $$('button', group).forEach((x) => x.setAttribute('aria-pressed', 'false'));
      const f = was ? 'all' : b.dataset.filter;
      $$('[data-filter="' + f + '"]', group).forEach((x) => x.setAttribute('aria-pressed', 'true'));
      const table = $(group.dataset.for) || tables[0];
      $$('.el:not(.el--gap)', table).forEach((el) => { const dim = f !== 'all' && el.dataset.cat !== f; el.classList.toggle('is-dim', dim); el.tabIndex = dim ? -1 : 0; });
    }));
    // live inspector + cursor spotlight / tilt / glow
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    tables.forEach((table) => {
      const insp = $('.pt-inspect', table);
      let cur = 0;
      const show = (i) => {
        const h = data[i]; if (!h || !insp || i === cur) return;
        cur = i;
        const tile = $('.pti-tile', insp);
        insp.dataset.i = i;
        tile.className = 'pti-tile el--' + h.cat;
        tile.innerHTML = `<span class="n"><b>${h.no}</b><span>${h.year || '—'}</span></span><span class="sym">${h.sym}</span><span class="cat">${h.catLabel}</span>`;
        $('.pti-k', insp).textContent = h.catLabel + (h.year ? ' · ' + h.year : '');
        $('.pti-t', insp).textContent = h.title;
        $('.pti-s', insp).textContent = (h.tags || []).join(' · ');
        $('.pti-hint', insp).textContent = (h.desc ? h.desc.slice(0, 150) + (h.desc.length > 150 ? '…' : '') + ' ' : '') + 'Click to open.';
        tile.animate([{ transform: 'perspective(600px) rotateX(-70deg)', opacity: 0.3 }, { transform: 'perspective(600px) rotateX(0)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
      };
      $$('.el:not(.el--gap)', table).forEach((el) => {
        const face = $('.el-face', el);
        el.addEventListener('pointerenter', () => { show(+el.dataset.i); $$('.el.is-active', table).forEach((x) => x.classList.remove('is-active')); });
        el.addEventListener('focus', () => show(+el.dataset.i));
        if (!fine) return;
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          face.style.setProperty('--mx', x * 100 + '%');
          face.style.setProperty('--my', y * 100 + '%');
          face.style.setProperty('--rx', ((0.5 - y) * 16).toFixed(2) + 'deg');
          face.style.setProperty('--ry', ((x - 0.5) * 18).toFixed(2) + 'deg');
          face.style.setProperty('--sx', ((x - 0.5) * 6).toFixed(1) + 'px');
        });
        el.addEventListener('pointerleave', () => { face.style.setProperty('--rx', '0deg'); face.style.setProperty('--ry', '0deg'); });
      });
      if (fine) {
        table.addEventListener('pointermove', (e) => {
          const r = table.getBoundingClientRect();
          table.style.setProperty('--tx', e.clientX - r.left + 30 + 'px');
          table.style.setProperty('--ty', e.clientY - r.top + 30 + 'px');
          table.classList.add('is-live');
        });
        table.addEventListener('pointerleave', () => table.classList.remove('is-live'));
      }
      cur = -1; show(0);
    });

    if (!modal) return;
    let idx = 0, lastFocus = null, release = null;
    const visible = () => $$('.el:not(.el--gap):not(.is-dim)').map((e) => +e.dataset.i);
    const render = (i) => {
      const h = data[i]; if (!h) return;
      idx = i;
      const tile = $('.eld-tile', modal);
      tile.className = 'eld-tile el--' + h.cat;
      tile.style.background = getComputedStyle(document.querySelector('.el--' + h.cat) || document.body).getPropertyValue('--bg');
      tile.style.color = getComputedStyle(document.querySelector('.el--' + h.cat) || document.body).getPropertyValue('--fg');
      tile.innerHTML = `<div class="n"><span>${h.no}</span><span>${h.year || ''}</span></div><div class="sym">${h.sym}</div><div class="cat">${h.catLabel}</div>`;
      const body = $('.eld-body', modal);
      body.innerHTML = `
        <div class="kicker"><i></i>${h.catLabel}${h.year ? ' · ' + h.year : ''}</div>
        <h3 id="eld-title">${h.title}</h3>
        <div class="meta">${(h.tags || []).map((t) => `<span class="tag">${t}</span>`).join('')}</div>
        ${h.desc ? `<p>${h.desc}</p>` : ''}
        ${h.img ? `<figure><img src="${h.img}" alt="${h.title} — certificate or photo" loading="lazy"></figure>` : ''}
        <div class="eld-nav"><button class="pill pill--ghost" data-step="-1">← Previous</button><button class="pill pill--ghost" data-step="1">Next →</button></div>`;
      $$('[data-step]', body).forEach((b) => b.addEventListener('click', () => {
        const v = visible(); const p = v.indexOf(idx);
        const n = v[(p + +b.dataset.step + v.length) % v.length];
        const card = $('.eld-card', modal);
        card.animate([{ transform: 'perspective(1400px) rotateY(0)' }, { transform: `perspective(1400px) rotateY(${b.dataset.step > 0 ? -90 : 90}deg)` }], { duration: 220, easing: 'ease-in' })
          .onfinish = () => { render(n); $(`[data-step="${b.dataset.step}"]`, modal)?.focus(); card.animate([{ transform: `perspective(1400px) rotateY(${b.dataset.step > 0 ? 90 : -90}deg)` }, { transform: 'perspective(1400px) rotateY(0)' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }); };
      }));
    };
    const open = (i) => { lastFocus = document.activeElement; render(i); modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); lenis?.stop(); release = trapFocus(modal); $('.eld-close', modal).focus(); };
    const close = () => { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); lenis?.start(); release?.(); lastFocus?.focus(); };
    $$('.el:not(.el--gap)').forEach((el) => el.addEventListener('click', () => open(+el.dataset.i)));
    $$('.pt-inspect').forEach((p) => {
      p.setAttribute('role', 'button'); p.tabIndex = 0; p.setAttribute('aria-label', 'Open the honour shown here');
      p.addEventListener('click', () => open(+(p.dataset.i || 0)));
      p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(+(p.dataset.i || 0)); } });
    });
    $('.eld-close', modal).addEventListener('click', close);
    $('.eld-bg', modal).addEventListener('click', close);
    addEventListener('keydown', (e) => {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') $('[data-step="1"]', modal)?.click();
      if (e.key === 'ArrowLeft') $('[data-step="-1"]', modal)?.click();
    });
  }

  /* research library: search, topic chips, cite */
  function initLibrary() {
    const lib = $('.library');
    if (!lib) return;
    const rows = $$('.paper-row', lib);
    const input = $('.search input');
    const count = $('.lib-count');
    const empty = $('.empty', lib);
    let topic = 'all', type = 'all';
    rows.forEach((r) => { const h = $('h3', r); r._title = h.textContent; r._hay = r.textContent.toLowerCase(); });
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // with no search or filter the list starts with the newest papers; the button shows the rest
    const FIRST = 20; let expanded = false;
    const more = $('.lib-more', lib);
    const apply = () => {
      const q = (input?.value || '').trim().toLowerCase();
      const browsing = !q && topic === 'all' && type === 'all' && !expanded;
      let n = 0, shown = 0;
      rows.forEach((r) => {
        const ok = (topic === 'all' || (r.dataset.topics || '').split(',').includes(topic)) && (type === 'all' || r.dataset.type === type) && (!q || r._hay.includes(q));
        const vis = ok && (!browsing || shown < FIRST);
        r.hidden = !vis;
        if (vis) shown++;
        const h = $('h3', r);
        h.innerHTML = q && ok ? r._title.replace(new RegExp('(' + esc(q) + ')', 'ig'), '<mark>$1</mark>') : r._title;
        if (ok) n++;
      });
      if (count) count.textContent = `${shown} of ${rows.length} shown`;
      if (more) { more.hidden = shown >= n; more.textContent = `Show all ${n} papers`; }
      const lt = $('.lib-topic b'); if (lt) lt.textContent = topic === 'all' ? 'All topics' : ($(`.topic-card[data-topic="${topic}"]`)?.dataset.label || topic);
      const reset = $('.lib-topic [data-topic="all"]'); if (reset) reset.hidden = topic === 'all';
      if (empty) empty.hidden = n > 0;
      if (hasGSAP) ScrollTrigger.refresh();
    };
    input?.addEventListener('input', apply);
    more?.addEventListener('click', () => { expanded = true; apply(); });
    $$('[data-topic]').forEach((c) => c.addEventListener('click', () => {
      topic = c.dataset.topic; $$('[data-topic]').forEach((x) => x.setAttribute('aria-pressed', String(x === c))); apply();
      if (c.classList.contains('topic-card')) { const lib = $('#library'); if (lib) lenis ? lenis.scrollTo(lib, { offset: -70 }) : lib.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }
    }));
    $$('[data-type]').forEach((c) => c.addEventListener('click', () => { type = c.dataset.type; $$('[data-type]').forEach((x) => x.setAttribute('aria-pressed', String(x === c))); apply(); }));
    const q0 = new URLSearchParams(location.search).get('q');
    if (q0 && input) input.value = q0;
    apply();

    // cite
    const cite = $('.cite');
    const pubs = window.__PUBS || [];
    let cur = null, fmt = 'apa', lastFocus = null, release = null;
    const authorsList = (p) => (p.authors || 'Vityala Y').split(/,\s*|\s+and\s+|;\s*/).filter(Boolean);
    const formats = {
      apa: (p) => `${authorsList(p).join(', ')}. (${p.year || 'n.d.'}). ${p.title}. ${p.journal ? p.journal + '.' : ''}${p.doi ? ' https://doi.org/' + p.doi : p.url ? ' ' + p.url : ''}`,
      mla: (p) => `${authorsList(p)[0]}${authorsList(p).length > 1 ? ', et al' : ''}. "${p.title}." ${p.journal ? p.journal + ', ' : ''}${p.year || ''}.${p.doi ? ' doi:' + p.doi + '.' : ''}`,
      bibtex: (p) => `@article{vityala${p.year || ''}_${p.no},\n  title   = {${p.title}},\n  author  = {${authorsList(p).join(' and ')}},\n  journal = {${p.journal || ''}},\n  year    = {${p.year || ''}}${p.doi ? `,\n  doi     = {${p.doi}}` : ''}${p.url ? `,\n  url     = {${p.url}}` : ''}\n}`,
    };
    const show = () => { $('.cite-out', cite).textContent = formats[fmt](cur); $$('[data-fmt]', cite).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fmt === fmt))); };
    $$('[data-cite]').forEach((b) => b.addEventListener('click', () => {
      cur = pubs.find((p) => String(p.no) === b.dataset.cite); if (!cur) return;
      $('h3', cite).textContent = cur.title; show();
      lastFocus = b;
      cite.classList.add('is-open'); cite.setAttribute('aria-hidden', 'false'); lenis?.stop();
      release = trapFocus(cite); $('[data-copy]', cite)?.focus();
    }));
    $$('[data-fmt]', cite).forEach((b) => b.addEventListener('click', () => { fmt = b.dataset.fmt; show(); }));
    $('[data-copy]', cite)?.addEventListener('click', async () => { await copy($('.cite-out', cite).textContent); toast('Citation copied'); });
    const close = () => { cite.classList.remove('is-open'); cite.setAttribute('aria-hidden', 'true'); lenis?.start(); release?.(); lastFocus?.focus(); };
    $('.eld-bg', cite)?.addEventListener('click', close);
    $('[data-close]', cite)?.addEventListener('click', close);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && cite.classList.contains('is-open')) close(); });
  }

  /* speaking: the monitor projects the chosen talk; the filmstrip holds them all */
  function initTheatre() {
    $$('[data-theatre]').forEach((th) => {
      const screen = $('.monitor-screen', th);
      const strip = $('.strip', th);
      const talks = $$('.slide', th);
      const marks = $$('.strip-year', th);
      const yearBtns = $$('[data-jump]', th);
      const out = { i: $('.th-i', th), n: $('.th-n', th), kind: $('.th-kind', th), year: $('.th-year', th), title: $('.th-title', th), event: $('.th-event', th), desc: $('.th-desc', th), total: $('.th-total', th) };
      let cur = 0;
      const shown = () => talks.filter((t) => !t.hidden);
      const center = (el) => strip.scrollTo({ left: el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
      const select = (i, scroll = true) => {
        const t = talks[i]; if (!t) return;
        cur = i;
        talks.forEach((x) => x.setAttribute('aria-current', String(x === t)));
        screen.innerHTML = `${t.dataset.img ? `<img src="${t.dataset.img}" alt="">` : ''}<div class="scan"></div><div class="osd"><span>${t.dataset.where || ''}</span><span>${t.dataset.year || ''}</span></div>`;
        const v = shown();
        out.i.textContent = String(v.indexOf(t) + 1).padStart(2, '0');
        out.n.textContent = v.length;
        out.kind.textContent = t.dataset.where;
        out.year.textContent = t.dataset.year;
        const paper = t.dataset.paper;
        out.title.textContent = paper || t.dataset.title;
        if (out.event) out.event.textContent = paper ? t.dataset.title : '';
        out.desc.textContent = paper ? '' : (t.dataset.desc || '');
        yearBtns.forEach((b) => b.classList.toggle('on', b.dataset.jump === t.dataset.year));
        if (scroll) center(t);
      };
      const step = (d) => { const v = shown(); const p = v.indexOf(talks[cur]); select(talks.indexOf(v[(p + d + v.length) % v.length])); };
      talks.forEach((t, i) => t.addEventListener('click', () => select(i)));
      $$('[data-prev]', th).forEach((b) => b.addEventListener('click', () => step(-1)));
      $$('[data-next]', th).forEach((b) => b.addEventListener('click', () => step(1)));
      yearBtns.forEach((b) => b.addEventListener('click', () => { const t = shown().find((x) => x.dataset.year === b.dataset.jump); if (t) select(talks.indexOf(t)); }));
      $$('.th-tabs [data-kind]', th).forEach((b) => b.addEventListener('click', () => {
        $$('.th-tabs [data-kind]', th).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        const k = b.dataset.kind;
        talks.forEach((t) => { t.hidden = k !== 'all' && t.dataset.kind !== k; });
        marks.forEach((m) => { m.hidden = !talks.some((t) => !t.hidden && t.dataset.year === m.dataset.year); });
        yearBtns.forEach((y) => { y.hidden = !talks.some((t) => !t.hidden && t.dataset.year === y.dataset.jump); });
        if (out.total) out.total.textContent = shown().length + ' entries';
        strip.scrollTo({ left: 0 });
        const first = shown()[0]; if (first) select(talks.indexOf(first), false);
      }));
      // arrow keys anywhere inside, swipe on the screen
      th.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      });
      let sx = null;
      screen.addEventListener('pointerdown', (e) => { sx = e.clientX; });
      screen.addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); });
      select(0, false);
    });
  }

  /* photo sliders: buttons move one frame; counter and bar follow the scroll */
  function initSliders() {
    $$('[data-slider]').forEach((s) => {
      const track = $('.slider-track, .clips', s), cards = $$('.sl-card, .clip', s);
      const count = $('.slider-count b', s), bar = $('.slider-bar i', s);
      const [prev, next] = $$('.slider-btn', s);
      const stepW = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth);
      const update = () => {
        const max = track.scrollWidth - track.clientWidth;
        const i = Math.min(cards.length - 1, Math.round(track.scrollLeft / stepW()));
        count.textContent = String(i + 1).padStart(2, '0');
        bar.style.width = (max > 0 ? Math.max(0.04, track.scrollLeft / max) : 1) * 100 + '%';
        prev.disabled = track.scrollLeft < 4;
        next.disabled = track.scrollLeft > max - 4;
      };
      [prev, next].forEach((b) => b.addEventListener('click', () => track.scrollBy({ left: stepW() * +b.dataset.dir, behavior: reduced ? 'auto' : 'smooth' })));
      track.addEventListener('scroll', update, { passive: true });
      track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); (e.key === 'ArrowRight' ? next : prev).click(); } });
      addEventListener('resize', update);
      update();
    });
  }

  /* the red "and" in the About title draws itself once it is on screen */
  function initAboutMark() {
    const t = $('.ab-title');
    if (!t) return;
    if (reduced || !('IntersectionObserver' in window)) { t.classList.add('is-in'); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { t.classList.add('is-in'); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(t);
  }

  /* dark accordion */
  function initAccordion() {
    $$('.acc-btn').forEach((b) => b.addEventListener('click', () => {
      const item = b.closest('.acc-item');
      const open = !item.classList.contains('open');
      item.classList.toggle('open', open);
      b.setAttribute('aria-expanded', String(open));
      if (hasGSAP) setTimeout(() => ScrollTrigger.refresh(), 520);
    }));
  }

  /* contact form: composes an email (no server needed) */
  function initForm() {
    const f = $('form[data-mailto]');
    if (!f) return;
    const reason = new URLSearchParams(location.search).get('reason');
    if (reason && f.reason) f.reason.value = reason;
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = new FormData(f);
      const subject = `${d.get('reason') || 'Enquiry'} — ${d.get('name') || ''}`;
      const body = `Name: ${d.get('name')}\nEmail: ${d.get('email')}\nOrganisation: ${d.get('org') || '-'}\nReason: ${d.get('reason')}\n\n${d.get('message')}`;
      location.href = `mailto:${f.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      toast('Opening your email app…');
    });
  }
})();
