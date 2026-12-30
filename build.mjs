// Builds the whole website from content/ into dist/. No packages to install: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const at = (...p) => path.join(root, ...p);
const c = JSON.parse(fs.readFileSync(at('content/site.json'), 'utf8'));
const siteUrl = (process.env.SITE_URL || '').replace(/\/+$/, '');

// ---------- check the content before building ----------
const errors = [];
const need = (o, keys, where) => keys.forEach(k => { if (!o?.[k]) errors.push(`${where}: "${k}" is missing`); });
const image = (f, where) => { if (f && !fs.existsSync(at('content/images', f))) errors.push(`${where}: image "${f}" is not in content/images`); };
const month = (d, where) => { if (d && !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(d)) errors.push(`${where}: date "${d}" must look like 2026-04 or 2026`); };
need(c, ['name', 'title', 'roles', 'intro', 'portrait', 'email', 'linkedin'], 'site');
image(c.portrait?.image, 'portrait');
for (const x of c.education) { need(x, ['school', 'award', 'text'], x.school || 'education'); image(x.photo, x.school); image(x.logo, x.school); }
for (const x of c.experience) { const w = `${x.role} at ${x.organisation}`; need(x, ['role', 'organisation', 'category', 'points'], w); image(x.logo, w); month(x.start, w); month(x.end, w); }
for (const x of c.certificates) { need(x, ['title', 'issuer', 'category'], x.title || 'certificate'); image(x.image, x.title); image(x.logo, x.title); month(x.date, x.title); }
for (const x of c.services) need(x, ['title', 'text', 'skills'], x.title || 'service');
for (const x of c.community) { need(x, ['title', 'organisation', 'text'], x.title || 'community'); image(x.logo, x.title); }
if (errors.length) { console.error('The site was not built. Please fix:\n- ' + errors.join('\n- ')); process.exit(1); }

// ---------- helpers ----------
const e = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
const each = (list, fn) => list.map(fn).join('\n');
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const when = d => { if (!d) return ''; const [y, m] = d.split('-'); return m ? `${months[m - 1]} ${y}` : y; };
const period = x => x.current ? 'Present' : [when(x.start), when(x.end)].filter(Boolean).join(' to ');
const newest = key => (a, b) => (b.current ? 1 : 0) - (a.current ? 1 : 0) || String(b[key] || '').localeCompare(String(a[key] || '')) || String(b.start || '').localeCompare(String(a.start || ''));
const img = (f, alt, cls = '') => `<img src="images/${e(f)}" alt="${e(alt)}"${cls && ` class="${cls}"`} loading="lazy">`;
const filters = (id, list, label) => {
  const cats = [...new Set(list.map(x => x.category))];
  return cats.length < 2 || list.length < 5 ? '' : `<div class="filters" role="group" aria-label="${label}" data-for="${id}">
<button type="button" aria-pressed="true" data-cat="">All ${list.length}</button>
${each(cats, k => `<button type="button" aria-pressed="false" data-cat="${e(k)}">${e(k)} ${list.filter(x => x.category === k).length}</button>`)}</div>`;
};

// ---------- star-and-cross tile artwork ----------
const pts = (x, y, r) => Array.from({ length: 16 }, (_, i) => {
  const a = i * Math.PI / 8, q = i % 2 ? r * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8) : r;
  return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const star = (x, y, r, hole = 0) => `M${pts(x, y, r)}Z${hole ? `M${pts(x, y, hole)}Z` : ''}`;
const mod = (n, m) => ((n % m) + m) % m;
const tile = (x, y, p, col, row, live) => {
  const n = mod(col * 7 + row * 11 + col * row * 3, 13);
  return `<path class="t${n === 4 ? 4 : n % 4}${live ? ' live' : ''}"${live ? ` style="--d:${((col + row) * .12).toFixed(2)}s"` : ''} d="${star(x, y, p / 2 - 2.5, p / 5)}"/>`;
};
const wall = () => {
  let out = '';
  for (let row = -4; row <= 12; row++) for (let col = -4; col <= 12; col++) {
    const x = col * 90, y = row * 90;
    if (Math.hypot(x - 360, y - 360) > 325) out += tile(x, y, 90, col, row, row > -2 && row < 10 && col > -2 && col < 10);
  }
  return out;
};
const heroArt = `<svg class="art" viewBox="0 0 720 720" role="img" aria-label="${e(c.portrait.alt)}, framed by star-shaped tiles">
<defs><clipPath id="s"><path d="${star(360, 360, 262)}"/></clipPath></defs>${wall()}
<path class="ring r1" d="${star(360, 360, 300)}"/><path class="ring r2" d="${star(360, 360, 300)}"/>
<g class="me-star"><path class="back" d="${star(360, 360, 274)}"/><image href="images/${e(c.portrait.image)}" x="98" y="98" width="524" height="524" preserveAspectRatio="xMidYMid slice" clip-path="url(#s)"/></g></svg>`;
const strip = `<svg class="strip" viewBox="0 0 1440 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Array.from({ length: 17 }, (_, i) => tile(i * 90, 45, 90, i, 3, true)).join('')}</svg>`;
const bullet = `<svg class="star" viewBox="0 0 100 100" aria-hidden="true"><path d="${star(50, 50, 50, 20)}"/></svg>`;

// ---------- illustrations for the three services ----------
const arts = {
  design: () => `<svg viewBox="0 0 480 400" aria-hidden="true"><rect class="board" x="70" y="30" width="250" height="330"/>
<path class="a1 turn" d="${star(195, 160, 108, 44)}"/><text class="aa" x="90" y="336">Aa</text><rect class="a2" x="196" y="292" width="104" height="10"/><rect class="a2" x="196" y="314" width="72" height="10"/>
<g class="sel"><rect x="70" y="30" width="250" height="330"/>${[[70, 30], [320, 30], [70, 360], [320, 360], [195, 30], [195, 360], [70, 195], [320, 195]].map(([x, y]) => `<rect class="h" x="${x - 5}" y="${y - 5}" width="10" height="10"/>`).join('')}</g>
<path class="curve" pathLength="1" d="M250 250C330 90 380 330 450 130"/><path class="arm" d="M250 250L310 128M450 130L402 236"/><circle class="h" cx="310" cy="128" r="6"/><circle class="h" cx="402" cy="236" r="6"/><rect class="h" x="244" y="244" width="12" height="12"/><rect class="h" x="444" y="124" width="12" height="12"/>
${[0, 1, 2, 3].map(i => `<path class="sw s${i}" d="${star(364 + i * 30, 330, 14)}"/>`).join('')}</svg>`,
  teaching: () => `<div class="chat" aria-hidden="true"><p>What did you learn today?</p><p>Today I learn five new words.</p><p>Nearly! Today I <b>learned</b> five new words.</p><p>I learned five new words!</p></div>`,
  translation: () => `<div class="pair" aria-hidden="true" data-words="${e(JSON.stringify(c.words))}"><p><span>${e(c.words[0][0])}</span></p>${bullet}<p lang="fa" dir="rtl"><span>${e(c.words[0][1])}</span></p></div>`,
};

// ---------- portfolio galleries: every file in content/work/<folder> appears by itself ----------
const nice = f => { const s = path.parse(f).name.replace(/^\d+[-_ ]+/, '').replace(/[-_]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
const work = folder => {
  const dir = at('content/work', folder);
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp|gif|pdf)$/i.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : [];
};
const piece = (folder, f) => {
  const url = `work/${folder}/${encodeURIComponent(f)}`, t = e(nice(f));
  return /\.pdf$/i.test(f) ? `<a class="pdf" href="${url}">${t} (PDF)</a>`
    : `<button type="button" class="shot" data-full="${url}" data-title="${t}"><img src="${url}" alt="${t}" loading="lazy"><span>${t}</span></button>`;
};

// ---------- sections: an empty one leaves the page and the menu ----------
const shown = c.services.filter(x => x.folder && work(x.folder).length);
const reel = c.services.flatMap(x => x.skills).map(x => `<span>${e(x)}</span>${bullet}`).join('');
const sections = [
  c.services.length && ['services', 'What I do', `<p class="say">${e(c.servicesIntro)}</p><div class="stack">${each(c.services, (x, i) => `<article class="panel p${i % 3}"><div class="words"><h3>${e(x.title)}</h3>${each(x.text, p => `<p>${e(p)}</p>`)}
<ul class="chips">${each(x.skills, k => `<li>${e(k)}</li>`)}</ul></div><div class="pic">${arts[x.art]?.() || ''}</div></article>`)}</div>
<div class="more">${each(c.moreSkills, g => `<section><h3>${e(g.group)}</h3><p>${e(g.items.join(', '))}</p></section>`)}</div>`, 'What I do'],
  shown.length && ['work', 'Work', each(shown, x => `<h3>${e(x.title)}</h3><p>${e(x.textWhenFilled)}</p><div class="shots">${each(work(x.folder), f => piece(x.folder, f))}</div>`), 'Selected work'],
  c.process.length && ['process', '', `<p class="say">${e(c.processIntro)}</p><ol class="steps">${each(c.process, x => `<li class="rise">${bullet}<h3>${e(x.title)}</h3><p>${e(x.text)}</p></li>`)}</ol>`, 'How I work'],
  c.experience.length && ['experience', 'Experience', `<div class="top"><p class="say">${e(c.experienceIntro)}</p>${filters('jobs', c.experience, 'Filter experience')}</div>
<div id="jobs" class="jobs">${each([...c.experience].sort(newest('end')), x => `<article class="rise" data-cat="${e(x.category)}">${bullet}
<div class="who">${x.logo ? img(x.logo, `${x.organisation} logo`) : ''}<h3>${e(x.role)}</h3><p class="org">${e([x.organisation, x.place].filter(Boolean).join(', '))}</p>${period(x) || x.type ? `<p class="${x.current ? 'tag' : 'date'}">${e([period(x), x.type].filter(Boolean).join(', '))}</p>` : ''}</div>
<ul>${each(x.points, p => `<li>${e(p)}</li>`)}</ul></article>`)}</div>`, 'Professional experience'],
  c.education.length && ['education', 'Education', `<div class="edu">${each(c.education, x => `<article class="${x.photo ? 'lead' : 'plain'}">${x.photo ? `<div class="photo">${img(x.photo, x.photoAlt || x.school)}</div>` : ''}
<div>${x.logo ? img(x.logo, `${x.school} logo`, 'logo') : ''}<h3>${e(x.award)}</h3><p class="org">${e(x.school)}</p>${x.status ? `<p class="tag">${e(x.status)}</p>` : ''}</div><p class="txt">${e(x.text)}</p></article>`)}</div>`, 'Education and academic background'],
  c.certificates.length && ['certificates', 'Certificates', `<div class="top"><p class="say">${e(c.certificatesIntro)}</p>${filters('certs', c.certificates, 'Filter certificates')}</div>
<div id="certs" class="certs">${each([...c.certificates].filter(x => x.image).sort(newest('date')), x => `<article class="rise" data-cat="${e(x.category)}">
<button type="button" data-full="images/${e(x.image)}" data-title="${e(x.title)}" aria-label="View certificate: ${e(x.title)}">${img(x.image, '')}</button>
<h3>${e(x.title)}</h3><p>${e(x.issuer)}${x.date ? `, ${when(x.date)}` : ''}</p>${x.verify ? `<p><a href="${e(x.verify)}" target="_blank" rel="noopener">Verify on Coursera</a></p>` : ''}</article>`)}</div>`, 'Certificates and achievements'],
  c.community.length && ['community', 'Community', `<p class="say">${e(c.communityIntro)}</p><div class="comm">${each([...c.community].sort(newest('date')), x => `<article class="rise">${x.logo ? img(x.logo, `${x.organisation} logo`) : ''}<div><h3>${e(x.title)}</h3><p class="org">${e(x.organisation)}${x.date ? `, ${when(x.date)}` : ''}</p><p>${e(x.text)}</p></div></article>`)}</div><p class="say end">${e(c.communityOutro)}</p>`, 'Volunteering, leadership and community'],
].filter(Boolean);
const themes = [['lapis', 'Lapis'], ['pomegranate', 'Pomegranate'], ['saffron', 'Saffron']];

const person = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: c.name, description: c.title, email: `mailto:${c.email}`, sameAs: [c.linkedin], ...(siteUrl && { url: siteUrl + '/' }) }).replace(/</g, '\\u003c');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${e(c.name)}</title>
<meta name="claude:search" content="Personal portfolio website of ${e(c.name)}: education, experience, design, teaching and translation services, certificates and contact details. Visitors can filter jobs and certificates and enlarge certificate images. Animated star-shaped tile artwork with three colour themes to choose from. Also called a CV site or online resume.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${e(`${c.name}. ${c.title}. ${c.roles.join(', ')}.`)}">
<meta property="og:title" content="${e(c.name)}"><meta property="og:description" content="${e(c.title)}"><meta property="og:type" content="website">
${siteUrl ? `<link rel="canonical" href="${e(siteUrl)}/"><meta property="og:url" content="${e(siteUrl)}/"><meta property="og:image" content="${e(siteUrl)}/images/${e(c.portrait.image)}">` : ''}
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon fill="#1d3aa8" points="${pts(50, 50, 50)}"/><polygon fill="#fff" points="${pts(50, 50, 20)}"/></svg>`)}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Reem+Kufi:wght@500;600&display=swap">
<link rel="stylesheet" href="style.css">
<script type="application/ld+json">${person}</script>
<script>try{document.documentElement.dataset.look=localStorage.getItem('look')||'lapis'}catch{}</script></head><body>
<a class="skip" href="#main">Skip to content</a>
<header><a class="me" href="#top">${e(c.name)}</a>
<button type="button" id="menu" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main">${each(sections.filter(s => s[1]), s => `<a href="#${s[0]}">${s[1]}</a>`)}<a href="#contact">Contact</a></nav></header>
<main id="main">
<div class="hero" id="top"><div class="hi"><h1>${e(c.name).replace(' ', '<br>')}</h1><p class="title">${e(c.title)}</p>
<ul class="roles">${each(c.roles, r => `<li>${bullet}${e(r)}</li>`)}</ul><p>${e(c.intro)}</p>
<p class="acts"><a class="btn" href="#contact">Get in touch</a><a class="btn line" href="#${shown.length ? 'work' : 'services'}">See what I do</a></p>
<div class="looks" role="group" aria-label="Colour theme">${each(themes, ([k, n]) => `<button type="button" data-look="${k}" aria-pressed="${k === 'lapis'}">${bullet}${n}</button>`)}<button type="button" id="still" aria-pressed="false">Pause motion</button></div></div>${heroArt}</div>
<div class="reel" aria-hidden="true"><div>${reel}${reel}</div></div>
${each(sections, s => `<section class="band" id="${s[0]}"><div class="in"><h2>${s[3]}</h2>${s[2]}</div></section>`)}
<section class="band" id="contact"><div class="in"><div><h2>Let’s connect</h2><p>${e(c.contactIntro)}</p></div>
<div class="reach"><p class="small">Email</p><a class="big" href="mailto:${e(c.email)}">${e(c.email).replace('@', '<wbr>@')}</a>
<p class="acts"><button type="button" class="btn" id="copy" data-copy="${e(c.email)}">Copy email address</button><a class="btn line" href="${e(c.linkedin)}" target="_blank" rel="noopener">LinkedIn profile</a></p></div></div></section>
</main>
${strip}
<footer><p>${e(c.name)}, ${e(c.title)}</p><p>© <span id="year">${new Date().getFullYear()}</span></p></footer>
<dialog id="view" aria-labelledby="vt"><div><h2 id="vt"></h2><button type="button" id="close">Close</button></div><img id="vi" alt=""></dialog>
<script src="main.js"></script></body></html>`;

// ---------- write dist/ ----------
fs.rmSync(at('dist'), { recursive: true, force: true });
fs.mkdirSync(at('dist'));
fs.writeFileSync(at('dist/index.html'), html);
for (const f of ['style.css', 'main.js']) fs.copyFileSync(at('src', f), at('dist', f));
fs.cpSync(at('content/images'), at('dist/images'), { recursive: true });
for (const x of shown) for (const f of work(x.folder)) { fs.mkdirSync(at('dist/work', x.folder), { recursive: true }); fs.copyFileSync(at('content/work', x.folder, f), at('dist/work', x.folder, f)); }
if (siteUrl) {
  fs.writeFileSync(at('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${e(siteUrl)}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url></urlset>`);
  fs.writeFileSync(at('dist/robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
}
console.log(`Built dist/: ${c.experience.length} jobs, ${c.certificates.length} certificates, ${shown.reduce((n, x) => n + work(x.folder).length, 0)} work samples`);
