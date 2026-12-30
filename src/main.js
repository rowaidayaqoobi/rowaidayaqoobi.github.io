{
  const root = document.documentElement, $ = id => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
  const kept = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const moving = () => !calm.matches && !root.classList.contains('still');
  // Animate a change of the page where the browser can
  const change = fn => document.startViewTransition && moving() ? document.startViewTransition(fn) : fn();

  // Menu on small screens
  const menu = $('menu'), nav = $('nav');
  const open = on => { menu.setAttribute('aria-expanded', on); nav.classList.toggle('open', on); };
  menu.addEventListener('click', () => open(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', () => open(false));
  addEventListener('keydown', ev => { if (ev.key === 'Escape') open(false); });

  // The menu bar turns solid once the page moves
  const bar = document.querySelector('header'), solid = () => bar.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', solid, { passive: true });
  solid();

  // Pause every moving part
  const still = $('still');
  const pause = on => { root.classList.toggle('still', on); still.setAttribute('aria-pressed', on); };
  pause(kept('still') === '1');
  still.addEventListener('click', () => { pause(!root.classList.contains('still')); keep('still', root.classList.contains('still') ? '1' : '0'); });

  // Roles take turns at the top of the list
  const hero = $('top'), roles = all('.roll li');
  setInterval(() => {
    if (moving() && !hero.classList.contains('rest')) roles.forEach(x => { x.dataset.pos = (+x.dataset.pos + roles.length - 1) % roles.length; });
  }, 2400);

  // Things glide into place as they arrive, and moving parts rest off screen
  const rise = new IntersectionObserver(seen => { for (const s of seen) if (s.isIntersecting) { s.target.classList.add('in-view'); rise.unobserve(s.target); } }, { rootMargin: '0px 0px -8% 0px' });
  all('.rise,.photo').forEach(x => { x.classList.add('wait'); rise.observe(x); });
  const rest = new IntersectionObserver(seen => { for (const s of seen) s.target.classList.toggle('rest', !s.isIntersecting); });
  all('.hero,.about,.pic').forEach(x => rest.observe(x));

  // The experience line fills as you read
  const jobs = $('jobs');
  if (jobs) {
    let due = false;
    const fill = () => { due = false; const r = jobs.getBoundingClientRect(); jobs.style.setProperty('--p', Math.max(0, Math.min(1, (innerHeight * .6 - r.top) / r.height)).toFixed(3)); };
    addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(fill); } }, { passive: true });
    fill();
  }

  // English and Persian words take turns
  all('.pair').forEach(box => {
    const words = JSON.parse(box.dataset.words), out = all('span', box);
    let i = 0;
    setInterval(() => {
      if (!moving() || box.parentElement.classList.contains('rest')) return;
      i = (i + 1) % words.length;
      out.forEach((s, n) => { s.textContent = words[i][n]; s.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: n * 160, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); });
    }, 2800);
  });

  // Mark the section being read
  const links = all('a', nav);
  const spy = new IntersectionObserver(seen => {
    for (const s of seen) if (s.isIntersecting) links.forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + s.target.id));
  }, { rootMargin: '-35% 0px -60% 0px' });
  all('.band').forEach(s => spy.observe(s));

  // Filters
  all('.filters').forEach(box => box.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    change(() => {
      all('button', box).forEach(x => x.setAttribute('aria-pressed', x === b));
      for (const item of $(box.dataset.for).children) item.hidden = !!b.dataset.cat && item.dataset.cat !== b.dataset.cat;
    });
  }));

  // Enlarge certificates and work samples
  const view = $('view');
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-full]');
    if (!b) return;
    $('vt').textContent = $('vi').alt = b.dataset.title;
    $('vi').src = b.dataset.full;
    view.showModal();
  });
  $('close').addEventListener('click', () => view.close());
  view.addEventListener('click', ev => { if (ev.target === view) view.close(); });

  // Copy the email address
  const copy = $('copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Select the address above to copy it'; }
    setTimeout(() => { copy.textContent = 'Copy email address'; }, 2500);
  });
  $('year').textContent = new Date().getFullYear();
}
