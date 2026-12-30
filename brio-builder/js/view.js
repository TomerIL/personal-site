/* Page templates. The generator (gen.js) writes every page as plain HTML with them, and the browser uses the same ones
   to draw a page in place where the address cannot change (inside a claude.ai artifact). */
(function (root) {
  const node = typeof module !== 'undefined', KIT = node ? require('./parts.js') : root.KIT, IDEAS = node ? require('./more.js') : root.IDEAS, I18N = node ? require('./i18n.js') : root.I18N;
  const { PARTS, COLORS, GEAR_HOLES, KITS } = KIT, BUILDS = IDEAS.BUILDS, ORDER = Object.keys(PARTS);
  const SET = 'BRIO Builder Creative Set', SET_NO = '34606', SITE = 'Boltwood', MAIL = 'hello@tomeryona.com';
  const LEVELS = [['easy', 'Easy', 'Few pieces, quick to build.'], ['medium', 'Medium', 'More pieces and a few more steps.'], ['hard', 'Hard', 'Many pieces and many moving parts.']];
  const count = list => list.reduce((c, p) => (c[p.t] = (c[p.t] || 0) + 1, c), {});
  const many = (n, s) => n === 1 ? s : /box$|ch$/.test(s) ? s + 'es' : s.includes(',') ? s.replace(',', 's,') : s + 's';
  const byKit = (a, b) => ORDER.indexOf(a) - ORDER.indexOf(b);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  BUILDS.forEach(b => { b.set = b.make(b.rest).parts; b.need = count(b.set); b.total = b.set.length; b.kits = Object.keys(KITS).filter(k => Object.keys(b.need).every(p => (KITS[k].has[p] || 0) >= b.need[p])); });
  /* the sets that hold every piece of a build, in words */
  const setsOf = b => { const L = b.kits.map(k => 'the ' + KITS[k].n); return L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]; };
  BUILDS.sort((a, b) => LEVELS.findIndex(l => l[0] === a.level) - LEVELS.findIndex(l => l[0] === b.level) || a.total - b.total);
  const low = b => b.id === 'rover' || b.id === 'trex' ? b.name : b.name[0].toLowerCase() + b.name.slice(1), the = b => 'the ' + low(b);
  const level = b => LEVELS.find(l => l[0] === b.level)[1];
  const tools = b => /^none$/i.test(b.tools) ? 'No tools needed.' : `Tools: ${b.tools.toLowerCase()}.`;
  const pieces = (c, low) => Object.keys(c).sort(byKit).map(k => `${c[k]} ${many(c[k], low ? PARTS[k].n.toLowerCase() : PARTS[k].n)}${PARTS[k].sz ? ' (' + PARTS[k].sz + ')' : ''}`);

  /* ---------- words of the start page: English here, the other languages in i18n.js ---------- */
  const BRIO_URL = 'https://www.ravensburger.us/en-US/brio/discover/brio-builder/brio-builder-instructions';
  /* Builds that Tomer has put together with real pieces and that work: their tile carries the gold band. Add an id only when he says so. */
  const TESTED = ['submarine', 'snail', 'sailcar', 'train'];
  /* The band is gold. On a tile whose own colour is close to that gold it turns dark, so it still stands out. */
  const GOLD = [255, 187, 27], likeGold = hex => { const h = hex.replace('#', ''), f = h.length === 3 ? h.replace(/./g, '$&$&') : h; return Math.hypot(...GOLD.map((g, n) => g - parseInt(f.slice(n * 2, n * 2 + 2), 16))) < 70; };
  const SEAL = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M92.3 45.6L98.9 47.1L98.9 52.9L92.3 54.4L91.2 60.3L97.0 64.0L95.0 69.5L88.2 68.6L85.2 73.8L89.3 79.2L85.6 83.7L79.5 80.6L75.0 84.4L77.0 90.9L71.9 93.8L67.3 88.8L61.7 90.9L61.4 97.7L55.6 98.7L53.0 92.4L47.0 92.4L44.4 98.7L38.6 97.7L38.3 90.9L32.7 88.8L28.1 93.8L23.0 90.9L25.0 84.4L20.5 80.6L14.4 83.7L10.7 79.2L14.8 73.8L11.8 68.6L5.0 69.5L3.0 64.0L8.8 60.3L7.7 54.4L1.1 52.9L1.1 47.1L7.7 45.6L8.8 39.7L3.0 36.0L5.0 30.5L11.8 31.4L14.8 26.2L10.7 20.8L14.4 16.3L20.5 19.4L25.0 15.6L23.0 9.1L28.1 6.2L32.7 11.2L38.3 9.1L38.6 2.3L44.4 1.3L47.0 7.6L53.0 7.6L55.6 1.3L61.4 2.3L61.7 9.1L67.3 11.2L71.9 6.2L77.0 9.1L75.0 15.6L79.5 19.4L85.6 16.3L89.3 20.8L85.2 26.2L88.2 31.4L95.0 30.5L97.0 36.0L91.2 39.7Z" fill="#ffbb1b"/><circle cx="50" cy="50" r="32" fill="#17181b"/><path d="M34 51l11.5 11.5L67 40" fill="none" stroke="#ffbb1b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const THEMES = [['racecar', 'motorbike', 'gokart', 'clockwork', 'sailcar', 'crawler', 'skateboard', 'highwheeler', 'rover', 'train', 'tractor', 'firetruck', 'plane', 'helicopter', 'rocket', 'submarine', 'cablecar', 'garbagetruck', 'binlorry', 'steamer', 'ship'], ['crane', 'excavator', 'digger', 'wheelbarrow', 'forklift', 'swingbridge'], ['snail', 'owl', 'rabbit', 'dino', 'trex'], ['robot', 'gears', 'flower', 'cuckoo', 'smiths', 'scale', 'grabber', 'cooker', 'stethoscope', 'fishingrod']];
  const EN = {
    name: 'English', lang: 'en', og: 'en_US',
    title: `BRIO Builder ideas and step-by-step instructions, free in 3D | ${SITE}`,
    desc: 'Free BRIO Builder ideas with step-by-step building instructions in 3D: crane, excavator, helicopter, fire truck, race car, tractor, train, robot, rocket and more. For the Starter, Construction and Creative Set.',
    h1: 'Build ideas for BRIO Builder', lead: 'Free 3D building instructions for the Starter, Construction and Creative Set. Turn each model, watch it move and build it step by step.',
    nav: ['All builds', 'Pieces'], all: 'All', chips: 'Show a level',
    levels: { easy: ['Easy', 'Easy builds', 'Few pieces, quick to build.'], medium: ['Medium', 'Medium builds', 'More pieces and a few more steps.'], hard: ['Hard', 'Hard builds', 'Many pieces and many moving parts.'] },
    pcs: '{n} pieces', alt: '{name} built from BRIO Builder pieces',
    themeTitle: 'Ideas by theme', themes: ['Cars and vehicles', 'Construction site', 'Animals', 'Machines and pretend play'],
    setTitle: 'Ideas by set', sets: ['Starter Set ideas', 'Construction Set ideas', 'Creative Set ideas'], setAll: 'Every build on this page works with the Creative Set.',
    kit: { starter: 'Starter Set', construction: 'Construction Set', creative: 'Creative Set' },
    faqTitle: 'Good to know', links: { pieces: 'Pieces', brio: 'instructions page' },
    faq: [
      ['What can you build with BRIO Builder?', 'Much more than the booklet in the box shows: a helicopter, a rocket, a fire truck, an excavator, a crane, cars and a train, animals, a robot, working machines with gears and cranks, and things for pretend play such as a cooker and a shop scale.'],
      ['Which set do I need?', `Every build names the smallest set that has all its pieces: the Starter Set (49 pieces, number 34586), the Construction Set (136 pieces, number 34587) or the Creative Set (271 pieces, number ${SET_NO}). One Creative Set is enough for any build here. You own another set, such as the Activity Set, or some pieces are lost? Enter what you have under {pieces} and the site shows which builds still work.`],
      ['How do the instructions work?', 'Open a build and press Build it. Each step shows the pieces you need and moves them into place in 3D. Drag the model to look from any side, and drag the slider to take a step apart again.'],
      ['Can I print the instructions or save them as a PDF?', 'Yes. Every build has a Print button. Choose Save as PDF in the print window to keep the steps as a file.'],
      ['Which tools do I need?', 'Only the ones in the box: hammer, screwdriver, spanner and pliers. Every build lists what it needs. The Starter Set has a spanner and pliers only: push its pins in by hand.'],
      ['Where are BRIO’s own instruction booklets?', 'BRIO offers the booklets of its sets as PDF files on its {brio}.'],
      ['What age is BRIO Builder for?', 'BRIO recommends it from 3 years. The easy builds are a good place to start.']
    ],
    foot: ['An unofficial fan site, not made or approved by BRIO. BRIO and BRIO Builder are trademarks of their owner.', 'Small parts. Not for children under 3.', 'BRIO’s own instructions'],
    contact: { nav: 'Contact', title: 'Write to me', text: 'Want a build that is not here yet? Built one and have something to say about it, or stuck on a step? Send me an email.', ask: 'Ask for a new build', on: 'Comment on a build', other: 'Something else', copy: 'Copy address', done: 'Copied' },
    tested: 'Tested', miss: ''
  };
  let route = 'path', lang = '';
  const str = () => lang ? I18N.LANGS[lang] : EN, nameOf = b => lang ? str().names[b.id] : b.name, up = () => lang && route === 'path' ? '../' : '';
  /* the start page of a language, seen from the page that is open now */
  const homeOf = l => route === 'hash' ? '#' + (l || 'builds') : l === lang ? './' : up() + (l ? l + '/' : '');
  const href = p => p === 'home' ? homeOf(lang) : route === 'hash' ? '#' + p : up() + p + '.html';
  const img = (src, alt, w, h, x) => `<img src="${up()}img/${src}.webp" alt="${esc(alt)}" width="${w}" height="${h}" ${x || 'loading="lazy" decoding="async"'}>`;
  const pic = k => img('piece-' + k, '', 208, 208).replace('<img ', PARTS[k].ps ? `<img style="transform:scale(${PARTS[k].ps})" ` : '<img ');
  const size = k => PARTS[k].sz ? `<small>${PARTS[k].sz}</small>` : '';
  const top = () => { const S = str(); return `<header class="top"><a class="brand" data-home href="${href('home')}">${esc(SITE)}</a><nav><a data-home href="${href('home')}">${esc(S.nav[0])}</a><a href="${href('pieces')}">${esc(S.nav[1])}</a><a class="wide" href="#contact">${esc(S.contact.nav)}</a></nav></header>`; };
  const card = (b, i, L, now) => { const S = str(), nm = nameOf(b); return `<a class="card" href="${href(b.id)}"${lang ? ' hreflang="en"' : ''} data-b="${b.id}" style="--c:${b.field};--k:${b.ink}">${TESTED.includes(b.id) ? `<i class="seal${likeGold(b.field) ? ' dark' : ''}">${SEAL}<b>${esc(S.tested)}</b></i>` : ''}${img('brio-builder-' + b.id, S.alt.replace('{name}', nm), 880, 660, now === true ? 'decoding="async"' : '')}<b>${esc(nm)}</b><span>${esc(S.pcs.replace('{n}', b.total))}${lang ? '' : ', ' + esc(b.does)}</span><em class="kit">${esc((S.kit || EN.kit)[b.kits[0]])}</em></a>`; };
  /* The contact part stands above the footer of every page. The links open the visitor's own mail program with the subject filled in; on the page of a build, the subject names that build. Subjects are English in every language, so that Tomer can sort them. */
  const mail = subject => esc(`mailto:${MAIL}?subject=${encodeURIComponent(`${SITE}: ${subject}`)}`);
  const contact = b => { const C = str().contact; return `<section class="band alt" id="contact"><div class="in"><h2>${esc(C.title)}</h2><p class="lead">${esc(C.text)}</p>
  <div class="row">${b ? `<a class="btn" href="${mail('comment on ' + the(b))}">Comment on this build</a><a class="btn line" href="${mail('idea for a new build')}">${esc(C.ask)}</a>` : `<a class="btn" href="${mail('idea for a new build')}">${esc(C.ask)}</a><a class="btn line" href="${mail('comment on a build')}">${esc(C.on)}</a>`}<a class="btn line" href="${mail('message')}">${esc(C.other)}</a></div>
  <p class="addr"><a id="addr" href="mailto:${MAIL}">${MAIL}</a><button id="copy" data-done="${esc(C.done)}">${esc(C.copy)}</button></p>
</div></section>`; };
  const foot = b => { const S = str(); return `${contact(b)}<footer><div class="in"><p>${esc(S.foot[0])}</p><p>${esc(S.foot[1])}</p><p><a data-home href="${href('home')}">${esc(S.nav[0])}</a> <a href="${href('pieces')}">${esc(S.nav[1])}</a> <a href="${BRIO_URL}">${esc(S.foot[2])}</a> <a href="#contact">${esc(S.contact.nav)}</a></p><p class="langs">${['', ...Object.keys(I18N.LANGS)].map(l => { const n = l ? I18N.LANGS[l] : EN; return l === lang ? `<b>${n.name}</b>` : `<a href="${homeOf(l)}" hreflang="${n.lang}" lang="${n.lang}">${n.name}</a>`; }).join(' ')}</p></div></footer>`; };

  /* ---------- start page ---------- */
  function home() {
    const S = str(), sep = S.sep || ', ', fill = t => esc(t).replace('{pieces}', `<a href="${href('pieces')}">${esc(S.links.pieces)}</a>`).replace('{brio}', `<a href="${BRIO_URL}">${esc(S.links.brio)}</a>`);
    return `<section class="band hero"><div class="in">${top()}
  <h1>${esc(S.h1)}</h1>
  <p class="lead">${esc(S.lead)}</p>
  <div class="chips" role="group" aria-label="${esc(S.chips || S.all)}"><button data-l="" aria-pressed="true"><i></i>${esc(S.all)}</button>${LEVELS.map(l => `<button data-l="${l[0]}" aria-pressed="false"><i></i>${esc(S.levels[l[0]][0])}</button>`).join('')}</div>
</div></section>
<section class="band walls"><div class="in">${LEVELS.map(l => `
  <div class="lv" data-l="${l[0]}"><h2>${esc(S.levels[l[0]][1])}</h2><p>${esc(S.levels[l[0]][2])}</p><div class="wall">${BUILDS.filter(b => b.level === l[0]).map((b, i) => card(b, i, 0, l === LEVELS[0] && i < 4)).join('')}</div></div>`).join('')}
</div></section>
<section class="band" id="sets"><div class="in"><h2>${esc(S.setTitle)}</h2><div class="cols">${['starter', 'construction'].map((k, i) => `
  <div><h3>${esc(S.sets[i])}</h3><p>${BUILDS.filter(b => b.kits.includes(k)).map(b => `<a href="${href(b.id)}"${lang ? ' hreflang="en"' : ''}>${esc(nameOf(b))}</a>`).join(sep)}</p></div>`).join('')}
  <div><h3>${esc(S.sets[2])}</h3><p>${esc(S.setAll)}</p></div>
</div></div></section>
<section class="band alt" id="themes"><div class="in"><h2>${esc(S.themeTitle)}</h2><div class="cols">${THEMES.map((T, i) => `
  <div><h3>${esc(S.themes[i])}</h3><p>${T.map(id => BUILDS.find(b => b.id === id)).map(b => `<a href="${href(b.id)}"${lang ? ' hreflang="en"' : ''}>${esc(nameOf(b))}</a>`).join(sep)}</p></div>`).join('')}
</div></div></section>
<section class="band"><div class="in"><h2>${esc(S.faqTitle)}</h2><div class="cols">${S.faq.map(([q, t]) => `
  <div><h3>${esc(q)}</h3><p>${fill(t)}</p></div>`).join('')}
</div></div></section>${foot()}`;
  }

  /* ---------- one build ---------- */
  function build(b) {
    const S = b.steps, i = BUILDS.indexOf(b), next = [1, 2, 3, 4].map(k => BUILDS[(i + k) % BUILDS.length]);
    return `<section id="stage" style="--field:${b.field};--fink:${b.ink}" aria-label="${esc(b.name)} in 3D">
  <canvas id="gl" tabindex="0" role="img" aria-label="3D model of ${esc(the(b))}. Drag or use the arrow keys to turn it."></canvas>
  ${top()}
  <div id="say" aria-live="polite"><h1 id="ttl">${esc(b.name)}</h1><p id="txt">${esc(b.blurb)}</p>${TESTED.includes(b.id) ? `<p id="tested">${SEAL}<span>Built with real pieces. It works.</span></p>` : ''}</div>
  <div id="room">${img('brio-builder-' + b.id, `${b.name} built from BRIO Builder pieces`, 880, 660, 'id="poster" fetchpriority="high"')}<p id="hint" hidden>Drag to turn</p></div>
  <div id="deck">
    <div id="need" hidden></div>
    <div id="plank" role="group" aria-label="Steps" hidden></div>
    <p id="facts">${level(b)}, ${b.total} pieces, ${S.length} steps. ${KITS[b.kits[0]].n}. ${tools(b)}</p>
    <div class="row" id="show">
      <button class="btn" id="go">Build it: ${S.length} steps</button><a class="btn" id="onward" hidden></a>
      <div id="moving"><button id="play" aria-label="Pause the movement"></button><label for="t" id="tl">${esc(b.move)}</label><input type="range" id="t" min="0" max="1" step="0.002" value="${b.rest}"></div>
    </div>
    <div class="row" id="walk" hidden><button class="btn line" id="back">Back</button><button class="btn" id="next">Next step</button></div>
    <div id="scrub" hidden><button class="btn line" id="again" aria-label="Play this step again">Again</button><input type="range" id="pos" min="0" max="1" step="0.002" value="1" aria-label="Move the pieces of this step apart and back together"></div>
  </div>
</section>
<section class="band" id="lay"><div class="in"><h2>Pieces you need</h2><p class="sub">${b.total} pieces, all of them in ${setsOf(b)}. ${tools(b)}</p>
  <div class="tray">${Object.keys(b.need).sort(byKit).map(k => `<div>${pic(k)}<b>${b.need[k]}</b>${many(b.need[k], PARTS[k].n)}${size(k)}</div>`).join('')}</div>
</div></section>
<section class="band alt" id="how" style="--c:${b.field};--k:${b.ink}"><div class="in"><h2>Build ${esc(the(b))} in ${S.length} steps</h2>
  <p class="sub">${b.tip ? esc(b.tip) + ' ' : ''}Tap a picture to see that step in 3D.</p>
  <ol class="steps">${S.map((s, n) => `
    <li id="step-${n + 1}"><button data-s="${n + 1}" aria-label="Show step ${n + 1} in 3D">${img(`brio-builder-${b.id}-step-${n + 1}`, `${b.name}, step ${n + 1}: ${s[0]}`, 720, 540)}</button><h3><i>${n + 1}</i>${esc(s[0])}</h3><p>${esc(s[1])}</p><p class="pcs">${pieces(count(b.set.filter(p => p.s === n + 1)), 1).join(', ')}</p></li>`).join('')}
  </ol>
  <div class="row"><button class="btn line" id="print" hidden>Print these steps</button><button class="btn line" id="share" hidden>Share</button></div>
</div></section>
<section class="band" id="more"><div class="in"><h2>More to build</h2><div class="wall">${next.map(b => card(b)).join('')}</div><p><a class="btn line" data-home href="${href('home')}">All builds</a></p></div></section>${foot(b)}`;
  }

  /* ---------- the box ---------- */
  function pitch() {
    const X = i => 74 + i * 129, s = 129 / 32, gear = (x, y, z, c) => { const rr = (z === 27 ? 43.2 : 10.6) * s, ra = (z === 27 ? 51 : 19.1) * s; let d = ''; for (let k = 0; k < z; k++) for (const [r, o] of [[rr, -2.9 / (z === 27 ? 43.2 : 10.6)], [ra, -1.6 / (z === 27 ? 51 : 19.1)], [ra, 1.6 / (z === 27 ? 51 : 19.1)], [rr, 2.9 / (z === 27 ? 43.2 : 10.6)]]) { const a = k * 2 * Math.PI / z + o; d += (d ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${c}"/>`; };
    const h = (x, y) => `<circle cx="${x}" cy="${y}" r="20" fill="#5d3c1a"/>`;
    return `<svg id="pitch" viewBox="0 0 1180 440" role="img" aria-label="A 9-hole strip with holes 32 millimetres apart, and a large and a small gear that mesh two holes apart"><defs><clipPath id="cp"><rect width="1180" height="440"/></clipPath></defs><g clip-path="url(#cp)"><rect x="14" y="160" width="1152" height="120" rx="60" fill="${COLORS.wood}"/>${gear(X(3), 220, 27, COLORS.yellow)}${gear(X(5), 220, 9, COLORS.green)}${GEAR_HOLES.map(q => `<circle cx="${(X(3) + q[0] * s).toFixed(1)}" cy="${(220 + q[1] * s).toFixed(1)}" r="20" fill="#7a5a00"/>`).join('')}${[0, 1, 5, 6, 7, 8].map(i => h(X(i), 220)).join('')}<path d="M${X(7)} 262v50M${X(8)} 262v50M${X(7)} 304H${X(8)}" stroke="currentColor" stroke-width="3" fill="none"/><text x="${X(7.5)}" y="352" text-anchor="middle" font-family="Unbounded,sans-serif" font-weight="800" font-size="34" fill="currentColor">32 mm</text></g></svg>`;
  }
  function box() {
    const groups = [...new Set(ORDER.map(k => PARTS[k].g))];
    return `<section class="band hero"><div class="in">${top()}
  <h1>All pieces of the ${SET}</h1>
  <p class="lead">The full parts list. Lost a wheel or a few nuts? Lower its number and see which builds still work. You own a smaller set? Choose it below.</p>
</div></section>
<section class="band alt" id="box"><div class="in">
  <div id="can"><p>All builds work</p><ul>${BUILDS.map(b => `<li><a href="${href(b.id)}" style="--c:${b.field};--k:${b.ink}"><b>${esc(b.name)}</b><span>All ${b.total} pieces there</span></a></li>`).join('')}</ul></div>
  <div id="kits">${groups.map((g, i) => `<details data-g="${g}" ${i === 2 ? 'open' : ''}><summary>${g}<span>${ORDER.filter(k => PARTS[k].g === g).reduce((s, k) => s + PARTS[k].q, 0)} pieces</span></summary><div class="kit">${ORDER.filter(k => PARTS[k].g === g).map(k => `<div data-k="${k}">${pic(k)}<b>${PARTS[k].n}${size(k)}</b><span><button data-d="-1" aria-label="One less: ${PARTS[k].n}">−</button><output>${PARTS[k].q}</output><button data-d="1" aria-label="One more: ${PARTS[k].n}">+</button></span></div>`).join('')}</div></details>`).join('')}</div>
  <div class="row" id="mybox"><button class="btn line" data-kit="starter">I have the Starter Set</button><button class="btn line" data-kit="construction">I have the Construction Set</button><button class="btn line" id="reset">Set back to a full Creative Set</button></div>
</div></section>
<section class="band" id="fit"><div class="in"><h2>Make your own build</h2>${pitch()}<p class="lead">All holes are 32 mm apart. A large and a small gear mesh two holes apart, two large gears three holes apart.</p>
</div></section>${foot()}`;
  }

  /* title, description and picture of a page, for the head and for search engines */
  function meta(kind, b) {
    if (kind === 'build') return { file: b.id + '.html', title: `BRIO Builder ${low(b)} instructions: step by step in 3D | ${SITE}`, desc: `${b.blurb} Free step-by-step BRIO Builder instructions in 3D: ${b.total} pieces, ${b.steps.length} steps, printable as a PDF. For ${setsOf(b)}.`, og: `og/${b.id}.jpg`, theme: b.field };
    if (kind === 'pieces') return { file: 'pieces.html', title: `BRIO Builder parts list: all pieces of the Creative Set | ${SITE}`, desc: `Every piece in the ${SET} with a picture and its count. Lost some, or you own the Starter Set or the Construction Set? See which builds still work.`, og: 'og/home.jpg', theme: '#17181b' };
    const S = str(); return { file: lang ? lang + '/' : '', title: S.title, desc: S.desc, og: 'og/home.jpg', theme: '#17181b' };
  }
  /* questions and answers as plain text, for search engines */
  const faq = () => { const S = str(); return S.faq.map(([q, t]) => [q, t.replace('{pieces}', S.links.pieces).replace('{brio}', S.links.brio)]); };
  const main = (kind, id) => kind === 'build' ? build(BUILDS.find(b => b.id === id)) : kind === 'pieces' ? box() : home();
  const api = { BUILDS, LEVELS, ORDER, SET, SITE, KITS, count, many, byKit, esc, the, level, tools, pieces, pic, href, main, meta, faq, str, nameOf, homeOf, LANGS: I18N.LANGS, setRoute: r => { route = r; }, setLang: l => { lang = I18N.LANGS[l] ? l : ''; } };
  if (node) module.exports = api; else root.VIEW = api;
})(this);
