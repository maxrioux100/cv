// Language switch (remembered), the film in the page, tile videos, the menu following the scroll, numbers that count up, reveal on scroll.
(() => {
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const saved = (() => { try { return localStorage.getItem('lang'); } catch { return null; } })();
  const start = params.get('lang') || saved || 'en';   // English unless asked or chosen before
  const pdf = document.getElementById('pdf');
  function setLang(l) {
    html.lang = l === 'en' ? 'en' : 'fr';
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.l === html.lang)));
    if (pdf) pdf.href = pdf.dataset['href' + (html.lang === 'en' ? 'En' : 'Fr')];
    document.title = html.lang === 'en' ? 'Max Rioux — Tooling & backend developer' : 'Max Rioux — Développeur outillage & backend';
    try { localStorage.setItem('lang', html.lang); } catch {}
  }
  setLang(start);
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.l)));

  // the film: hidden in the hero until its button opens it (the button then hides it again); its
  // source and poster follow the language. The film card in the grid opens it too.
  const film = document.getElementById('filmvid'), filmBox = document.getElementById('film'), filmBtn = document.getElementById('play-film');
  function filmLang() {
    if (!film) return;
    const l = html.lang === 'en' ? 'En' : 'Fr', src = film.dataset['src' + l];
    if (film.getAttribute('src') !== src) { const was = !film.paused; film.src = src; film.poster = film.dataset['poster' + l]; if (was) film.play().catch(() => {}); }
    document.querySelectorAll('img[data-src-fr]').forEach(i => { i.src = i.dataset['src' + l]; });
  }
  function showFilm(open) {
    filmBox.hidden = !open;
    filmBtn.setAttribute('aria-expanded', String(open));
    if (open) { filmLang(); film.play().catch(() => {}); filmBox.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else film.pause();
  }
  document.querySelectorAll('img[data-src-fr]').forEach(i => { i.src = i.dataset['src' + (html.lang === 'en' ? 'En' : 'Fr')]; });
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => { if (!filmBox.hidden) filmLang(); else document.querySelectorAll('img[data-src-fr]').forEach(i => { i.src = i.dataset['src' + (html.lang === 'en' ? 'En' : 'Fr')]; }); }));
  filmBtn?.addEventListener('click', () => showFilm(filmBox.hidden));
  document.getElementById('play-film-2')?.addEventListener('click', () => showFilm(true));

  // tile videos: still by default; the loop plays while the mouse is over a tile, or on a touch
  // screen while the tile is in the middle of the screen. None with reduced motion.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const hover = matchMedia('(hover: hover)').matches;
    const vids = [...document.querySelectorAll('.card img[data-video], .mshot img[data-video]')].map(img => {
      const v = document.createElement('video');
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', poster: img.src });
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.dataset.src = img.dataset.video;
      v.className = 'tilevid';
      img.after(v);
      return v;
    });
    const play = v => {
      if (!v.src) v.src = v.dataset.src;
      v.play().then(() => v.classList.add('on')).catch(() => {});
    };
    const stop = v => { v.classList.remove('on'); v.pause(); };
    if (hover) {
      vids.forEach(v => {
        const card = v.closest('.card, .mshot');
        card.addEventListener('mouseenter', () => play(v));
        card.addEventListener('mouseleave', () => stop(v));
      });
    } else if ('IntersectionObserver' in window) {
      const mid = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? play : stop)(e.target)),
        { rootMargin: '-40% 0px -40% 0px' });
      vids.forEach(v => mid.observe(v));
    }
  }

  // Gideon's reveal, driven by scroll through its tall block: the name assembles letter by letter
  // out of a growing orb, a flash, then the line under it; the stage lifts away into the section.
  const reveal = document.querySelector('.reveal');
  if (reveal && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const word = reveal.querySelector('.word');
    word.innerHTML = [...word.textContent].map(c => `<span>${c}</span>`).join('');
    const letters = [...word.children];
    const q = sel => reveal.querySelector(sel);
    const kick = q('.kick'), tag = q('.tagline'), orb = q('.orb'), burst = q('.burst'), stage = q('.stage');
    const skip = q('.skip'); // jumps past the block, to the section's own content
    const r1 = q('.r1'), r2 = q('.r2'), r3 = q('.r3');
    const cl = x => Math.min(1, Math.max(0, x)), seg = (p, a, b) => cl((p - a) / (b - a));
    const out = t => 1 - Math.pow(1 - t, 3), inout = t => t * t * (3 - 2 * t);
    let queued = false;
    const draw = () => {
      queued = false;
      const r = reveal.getBoundingClientRect(), span = r.height - innerHeight;
      const p = cl(-r.top / span);
      const k = out(seg(p, .02, .18));
      kick.style.opacity = k; kick.style.letterSpacing = (.9 - .48 * k) + 'em';
      letters.forEach((s, i) => {
        const t = out(seg(p, .14 + i * .045, .32 + i * .045));
        s.style.opacity = t;
        s.style.transform = `translateY(${(1 - t) * .35}em) scale(${1.25 - .25 * t})`;
        s.style.filter = `blur(${(1 - t) * 18}px)`;
      });
      const flash = seg(p, .5, .56) * (1 - seg(p, .56, .7));
      burst.style.opacity = flash * .85;
      word.style.textShadow = `0 0 ${20 + 60 * flash}px rgba(94,231,255,${.25 + .6 * flash})`;
      const tg = out(seg(p, .58, .72));
      tag.style.opacity = tg; tag.style.transform = `translateY(${(1 - tg) * 24}px)`;
      const grow = inout(seg(p, 0, .6));
      orb.style.scale = .25 + .85 * grow + .25 * flash;
      orb.style.opacity = .35 + .65 * grow;
      r2.style.transform = `rotate(${p * 220}deg)`; r3.style.transform = `rotate(${-p * 120}deg)`;
      r1.setAttribute('r', 120 + 10 * Math.sin(p * 30));
      const lift = inout(seg(p, .82, 1));
      stage.style.opacity = 1 - lift;
      stage.style.transform = `scale(${1 + .12 * lift})`;
      skip.style.visibility = lift > .5 ? 'hidden' : '';
    };
    skip.addEventListener('click', () => scrollTo({ top: scrollY + reveal.getBoundingClientRect().bottom - innerHeight * .1, behavior: 'smooth' }));
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    draw();
  }

  // the menu lights up the section being read: the last one whose top has passed a third of the screen
  const links = [...document.querySelectorAll('nav.top a[href^="#"]:not(.me)')]
    .map(a => [a, document.getElementById(a.getAttribute('href').slice(1))]).filter(([, s]) => s);
  let ticking = false;
  const spy = () => {
    ticking = false;
    const line = innerHeight / 3;
    let cur = null;
    for (const [a, s] of links) if (s.getBoundingClientRect().top <= line) cur = a;
    links.forEach(([a]) => a.classList.toggle('here', a === cur));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  addEventListener('resize', spy);
  spy();

  // reveal and count-up, once, as things scroll in
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('section > *:not(.hero > *):not(.reveal), .card, .sci > div, .q > div, .jobs > div');
  targets.forEach(el => el.classList.add('rv'));
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  targets.forEach(el => io.observe(el));
  document.querySelectorAll('[data-count]').forEach(el => {
    const end = +el.dataset.count, t0 = performance.now(), d = 1400;
    const fmt = n => n.toLocaleString(html.lang === 'en' ? 'en-CA' : 'fr-CA');
    const step = now => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(Math.round(end * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  addEventListener('beforeprint', () => document.querySelectorAll('.rv').forEach(el => el.classList.add('in')));
})();
