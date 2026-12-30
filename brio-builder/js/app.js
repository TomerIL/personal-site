/* Behaviour for every page. The pages arrive as plain HTML (view.js, gen.js). This file adds the 3D stage, the step-by-step mode,
   the box checker and what one visitor has saved in this browser: their box and their place in a build. */
{
  const $ = id => document.getElementById(id), { PARTS } = KIT, { BUILDS, ORDER, many, pic } = VIEW, body = document.body;
  const hashed = body.dataset.route === 'hash', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  VIEW.setRoute(body.dataset.route); VIEW.setLang(body.dataset.lang || '');
  /* The keys keep the prefix they had before the site was renamed Boltwood, so that visitors keep the pieces they saved. */
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('plankpin-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('plankpin-' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
  const full = Object.fromEntries(ORDER.map(k => [k, PARTS[k].q])), have = Object.assign({}, full, store.get('box', {}));
  const at = store.get('at', {}); try { localStorage.removeItem('plankpin-done'); } catch (e) { /* private mode; the list of built models was dropped in December 2026 */ }
  const missing = b => Object.keys(b.need).filter(k => have[k] < b.need[k]).map(k => { const n = b.need[k] - have[k]; return `${n} ${many(n, PARTS[k].n.toLowerCase())}`; });

  /* ---------- cards: mark what the box cannot make ---------- */
  function cards() {
    document.querySelectorAll('.card').forEach(c => {
      const b = BUILDS.find(x => x.id === c.dataset.b), m = missing(b), S = VIEW.str();
      c.querySelectorAll('.miss').forEach(x => x.remove());
      if (m.length) c.insertAdjacentHTML('beforeend', `<i class="miss">${S.miss || `Missing ${m[0]}${m.length > 1 ? ' and more' : ''}`}</i>`);
    });
  }

  /* ---------- the pieces page ---------- */
  function can() {
    const el = $('can'); if (!el) return; const L = BUILDS.map(b => [b, missing(b)]), no = L.filter(x => x[1].length), yes = L.filter(x => !x[1].length);
    el.querySelector('p').textContent = no.length ? `${no.length} ${no.length === 1 ? 'build misses' : 'builds miss'} pieces` : 'All builds work';
    el.querySelector('ul').innerHTML = [...no, ...yes].map(([b, m]) => `<li><a href="${VIEW.href(b.id)}" class="${m.length ? 'no' : ''}" style="--c:${b.field};--k:${b.ink}"><b>${b.name}</b><span>${m.length ? 'Missing ' + m.slice(0, 2).join(', ') + (m.length > 2 ? ' and more' : '') : 'All ' + b.total + ' pieces there'}</span></a></li>`).join('');
  }
  function kits(first) {
    document.querySelectorAll('#kits [data-k]').forEach(r => { const k = r.dataset.k; r.querySelector('output').textContent = have[k]; r.className = have[k] < full[k] ? 'less' : ''; });
    if (first && innerWidth > 760) document.querySelectorAll('#kits details').forEach(d => { d.open = true; });
  }

  /* ---------- one build: text and controls ---------- */
  let B = null, mode = 'show', step = 1, t = 0, playing = false, dir = 1, stepAt = 0, fresh = false, gl = null;
  /* pos: how far the pieces of this step have come together, 0 apart to 1 in place; auto: it is playing by itself */
  let pos = 1, auto = false;
  const EACH = 620, GAP = 90, stepTime = () => EACH + GAP * (B.set.filter(p => p.s === step).length - 1);
  const PLAY = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M5 2.5v15l13-7.5z"/></svg>', PAUSE = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>';
  let lock = null;
  const awake = on => { try { if (on) { if (navigator.wakeLock && !lock) navigator.wakeLock.request('screen').then(l => { lock = l; l.addEventListener('release', () => { lock = null; }); }).catch(() => { }); } else if (lock) lock.release(); } catch (e) { /* not allowed here */ } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && B && mode === 'steps') awake(true); });

  function text() {
    const S = B.steps, steps = mode === 'steps';
    $('stage').classList.toggle('building', steps);
    $('ttl').textContent = steps ? S[step - 1][0] : B.name;
    $('txt').textContent = steps ? S[step - 1][1] : B.blurb;
    for (const id of ['need', 'plank', 'walk', 'scrub']) $(id).hidden = !steps;
    $('show').hidden = $('facts').hidden = steps;
    const k = at[B.id]; $('go').textContent = fresh ? 'Build it again' : k > 1 ? `Go on at step ${k} of ${S.length}` : `Build it: ${S.length} steps`;
    const on = $('onward'), nx = fresh && (BUILDS.slice(BUILDS.indexOf(B) + 1).concat(BUILDS).find(b => !missing(b).length)); on.hidden = !nx; if (nx) { on.href = VIEW.href(nx.id); on.textContent = `Next idea: ${nx.name}`; }
    $('t').value = t; $('play').innerHTML = playing ? PAUSE : PLAY; $('play').setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' the movement');
    if (steps) {
      const c = VIEW.count(B.set.filter(p => p.s === step));
      $('need').innerHTML = Object.keys(c).sort(VIEW.byKit).map(k => `<div class="pc">${pic(k)}<span><b>${c[k]}</b>${many(c[k], PARTS[k].n)}</span></div>`).join(''); $('need').scrollLeft = 0;
      $('plank').innerHTML = S.map((s, i) => `<button data-s="${i + 1}" aria-label="Step ${i + 1}: ${s[0]}" ${i + 1 === step ? 'aria-current="step"' : ''}><i class="${i < step ? 'in-hole' : ''}"></i></button>`).join('');
      $('back').textContent = step === 1 ? 'Close' : 'Back'; $('next').textContent = step === S.length ? 'Finished' : 'Next step';
    }
  }
  function goStep(n) {
    if (n < 1 || n > B.steps.length) {
      if (n > B.steps.length) { fresh = true; delete at[B.id]; store.set('at', at); }
      mode = 'show'; step = 1; playing = !calm; awake(false);
    } else { awake(true); mode = 'steps'; step = n; stepAt = performance.now(); t = B.rest; pos = calm ? 1 : 0; auto = !calm; $('pos').value = pos; fresh = false; at[B.id] = n; store.set('at', at); }
    text(); if (gl) gl.aim();
  }
  function initBuild(id) {
    B = BUILDS.find(b => b.id === id); mode = 'show'; step = 1; t = B.rest; dir = 1; playing = !calm; pos = 1; auto = false; fresh = false;
    $('t').oninput = e => { t = +e.target.value; playing = false; text(); if (gl) gl.wake(); };
    $('pos').oninput = e => { pos = +e.target.value; auto = false; if (gl) gl.wake(); };
    if (!hashed) { $('print').hidden = false; $('share').hidden = !(navigator.share || navigator.clipboard); }
    text(); load3d();
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('button'); if (!el) return; const id = el.id, s = el.dataset.s;
    if (id === 'go') goStep(at[B.id] > 1 && !fresh ? Math.min(at[B.id], B.steps.length) : 1);
    else if (id === 'back') goStep(step - 1); else if (id === 'next') goStep(step + 1);
    else if (id === 'again') { stepAt = 0; pos = 0; auto = true; if (gl) gl.wake(); }
    else if (id === 'play') { playing = !playing; text(); if (gl) gl.wake(); }
    else if (s && B) { goStep(+s); if (el.closest('.steps')) $('stage').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }
    else if (id === 'print') { const L = eager(); Promise.all(L.map(i => i.decode ? i.decode().catch(() => { }) : 0)).then(() => print()); }
    else if (id === 'share') { const d = { title: document.title, url: location.href }; if (navigator.share) navigator.share(d).catch(() => { }); else navigator.clipboard.writeText(d.url).then(() => { el.textContent = 'Link copied'; }).catch(() => { }); }
    else if (id === 'copy') { const a = $('addr'), say = el.textContent; Promise.resolve().then(() => navigator.clipboard.writeText(a.textContent)).then(() => { el.textContent = el.dataset.done; setTimeout(() => { el.textContent = say; }, 2000); }).catch(() => getSelection().selectAllChildren(a)); }
    else if (id === 'reset') { Object.assign(have, full); store.set('box', have); can(); kits(); }
    else if (el.dataset.kit) { const K = VIEW.KITS[el.dataset.kit].has; ORDER.forEach(k => { have[k] = K[k] || 0; }); store.set('box', have); can(); kits(); }
    else if (el.dataset.d) { const r = el.closest('[data-k]'), k = r.dataset.k; have[k] = Math.max(0, Math.min(999, have[k] + +el.dataset.d)); store.set('box', have); kits(); can(); }
    else if ('l' in el.dataset && el.closest('.chips')) { const l = el.dataset.l; el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); document.querySelectorAll('.lv').forEach(v => { v.hidden = !!l && v.dataset.l !== l; }); }
  });
  /* pictures further down load late, but paper needs them all */
  const eager = () => [...document.querySelectorAll('img[loading=lazy]')].map(i => { i.loading = 'eager'; return i; });
  addEventListener('beforeprint', eager);
  addEventListener('keydown', e => { if (!B || mode !== 'steps' || /INPUT|CANVAS|BUTTON/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') goStep(step + 1); else if (e.key === 'ArrowLeft') goStep(step - 1); });

  /* ---------- 3D: loaded only when a build is open ---------- */
  let libs = null;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  function load3d() { const b = B; libs = libs || script(body.dataset.three).then(() => script('js/models.js')); libs.then(() => { if (B === b && $('gl') && !gl) try { gl = start(); } catch (e) { console.error(e); } }, () => { libs = null; }); }
  function start() {
    const T = THREE, { model, place, light, tone } = MODELS, cv = $('gl'), stage = $('stage');
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 20, 6000), world = new T.Group(), lay = new T.Group();
    const key = light(scene, R, true); scene.add(world); world.add(lay);
    const floor = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.ShadowMaterial({ opacity: .3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    /* az, el: where the camera is; azT, elT: where it is heading; hand: the visitor has turned it, so leave it alone */
    let objs = [], ropes = [], boxes = [], az = 0, el = 0, azT = 0, elT = 0, hand = false, zoom = 1, sway = true, awakeNow = true, seen = true, alive = true, shown = false, last = 0, fit = null, W = 0, H = 0, swayT = 0, flat = false;
    const tmp = new T.Box3(), v = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    const ropeMat = new T.MeshStandardMaterial({ color: new T.Color('#1b1c1f'), roughness: 1 }), ropeGeo = new T.CylinderGeometry(1.3, 1.3, 1, 8);

    function load() {
      objs = B.set.map(p => { const o = model(p.t, p.bend); o.userData.k = JSON.stringify(p.bend); lay.add(o); return o; });
      const D = B.make(B.rest); flat = !!D.lay; lay.rotation.x = flat ? -Math.PI / 2 : 0; key.intensity = flat ? .62 : 1.25;
      if (D.rope) for (let i = 1; i < D.rope.pts.length; i++) { const m = new T.Mesh(ropeGeo, ropeMat); m.castShadow = true; lay.add(m); ropes.push(m); }
      /* ground: lowest point over the whole movement */
      let y = 1e9; for (const q of [0, .5, 1]) { pose(B.make(q)); lay.updateMatrixWorld(true); y = Math.min(y, tmp.setFromObject(lay).min.y); }
      floor.position.y = y - .2; [az, el] = [azT, elT] = B.view; sway = !calm;
    }
    /* turn towards the best side for this step, or back to the build's own view */
    function aim() { [azT, elT] = mode === 'steps' ? LIB.stepView(B.view, B.set, step, flat) : B.view; hand = false; if (mode === 'steps') sway = false; awakeNow = true; }
    /* a bendy connector whose bend changes gets a new shape */
    function flex(o, p) { const k = JSON.stringify(p.bend); if (o.userData.k === k) return; o.userData.k = k; const n = model(p.t, p.bend); o.children.forEach((c, j) => { c.geometry.dispose(); c.geometry = n.children[j].geometry; }); }
    /* one straight piece of string from a to b */
    function cord(m, a, b) {
      const d = v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); m.visible = l > .01; if (!m.visible) return m;
      m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(up, d.normalize()); m.scale.set(1, l, 1); return m;
    }
    function pose(D) {
      const steps = mode === 'steps', ms = pos * stepTime(); let k = 0;
      D.parts.forEach((p, i) => {
        const o = objs[i]; let away = 0; if (p.bend !== undefined) flex(o, p);
        if (steps) {
          o.visible = p.s <= step; tone(o, p.s < step);
          if (p.s === step) { const u = Math.max(0, Math.min(1, (ms - k++ * GAP) / EACH)); away = 1.5 * Math.pow(1 - u, 3); }
        } else { o.visible = true; tone(o, false); }
        place(o, p, away);
      });
      if (D.rope) D.rope.pts.slice(1).forEach((b, i) => { cord(ropes[i], D.rope.pts[i], b); if (steps && step < D.rope.s) ropes[i].visible = false; });
    }
    function frame(dt) {
      /* fit the visible pieces into the free part of the stage */
      const s = stage.getBoundingClientRect(), r = $('room').getBoundingClientRect(), a = (az + (sway && mode === 'show' ? Math.sin(swayT * .55) * 16 : 0)) * Math.PI / 180, e = el * Math.PI / 180;
      const fx = Math.sin(a) * Math.cos(e), fy = Math.sin(e), fz = Math.cos(a) * Math.cos(e), rx = Math.cos(a), rz = -Math.sin(a), ux = -Math.sin(a) * Math.sin(e), uy = Math.cos(e), uz = -Math.cos(a) * Math.sin(e);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z1 = -1e9;
      objs.forEach((o, i) => { if (!o.visible) return; tmp.copy(boxes[i]); for (let k = 0; k < 8; k++) { const X = k & 1 ? tmp.max.x : tmp.min.x, Y = k & 2 ? tmp.max.y : tmp.min.y, Z = k & 4 ? tmp.max.z : tmp.min.z, p = X * rx + Z * rz, q = X * ux + Y * uy + Z * uz, d = X * fx + Y * fy + Z * fz; x0 = Math.min(x0, p); x1 = Math.max(x1, p); y0 = Math.min(y0, q); y1 = Math.max(y1, q); z1 = Math.max(z1, d); } });
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, tan = Math.tan(cam.fov * Math.PI / 360), side = W < 900 ? Math.max(20, W * .05) : 14, rw = r.width - 2 * side, rh = r.height - 26;
      const perPx = Math.max((x1 - x0) / rw, (y1 - y0) / rh, .32), want = { x: mx * rx + my * ux, y: my * uy, z: mx * rz + my * uz, d: perPx * H / (2 * tan) / zoom + z1 * .75, cx: r.left - s.left + r.width / 2, cy: r.top - s.top + r.height / 2 };
      const k = fit && !calm ? 1 - Math.exp(-dt * 5) : 1; if (!fit) fit = want; else for (const q in want) fit[q] += (want[q] - fit[q]) * k;
      cam.position.set(fit.x + fx * fit.d, fit.y + fy * fit.d, fit.z + fz * fit.d); cam.up.set(0, 1, 0); cam.lookAt(fit.x, fit.y, fit.z);
      cam.setViewOffset(W, H, W / 2 - fit.cx, H / 2 - fit.cy, W, H);
      key.target.position.set(mx * rx, 60, mx * rz); key.position.set(key.target.position.x - 180, 460, key.target.position.z + 260);
      return Math.abs(want.d - fit.d) + Math.abs(want.cy - fit.cy) > .5;
    }
    function size() { const w = stage.clientWidth, h = stage.clientHeight; if (w !== W || h !== H) { W = w; H = h; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); return true; } }
    function tick(now) {
      if (!alive) return; requestAnimationFrame(tick); if (!seen) { last = now; return; }
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (size()) awakeNow = true;
      const show = mode === 'show', run = show && playing;
      if (run) { t += dt / B.sec * (B.loop ? 1 : dir); if (B.loop) t %= 1; else if (t >= 1) { t = 1; dir = -1; } else if (t <= 0) { t = 0; dir = 1; } $('t').value = t; }
      const come = !show && auto;
      if (come && now - stepAt > 350) { pos = Math.min(1, pos + dt * 1000 / stepTime()); if (pos === 1) auto = false; $('pos').value = pos; }
      let turn = false; if (!hand) { const d = ((azT - az + 540) % 360) - 180, e = elT - el; if (Math.abs(d) + Math.abs(e) > .08) { const k = calm ? 1 : 1 - Math.exp(-dt * 4.5); az += d * k; el += e * k; turn = true; } }
      const rock = sway && show; if (rock) swayT += dt;
      if (!run && !rock && !awakeNow && !come && !turn) return;
      const e = B.loop ? t : t * t * (3 - 2 * t), D = B.make(show ? e : B.rest); pose(D); lay.updateMatrixWorld(true); boxes = objs.map((o, i) => (boxes[i] || new T.Box3()).setFromObject(o)); awakeNow = frame(dt); R.render(scene, cam);
      if (!shown) { shown = true; stage.classList.add('live'); if (!store.get('hint')) $('hint').hidden = false; }
    }
    const wake = () => { awakeNow = true; };

    /* turn, pinch, keys */
    const P = new Map(); let pinch = 0;
    const mine = () => { if (sway) { az += Math.sin(swayT * .55) * 16; sway = false; } hand = true; if (!$('hint').hidden) { $('hint').hidden = true; store.set('hint', 1); } };
    cv.onpointerdown = e => { P.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); mine(); };
    cv.onpointermove = e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = Math.max(.6, Math.min(3, zoom * d / pinch)); pinch = d; }
      else { az -= dx * .45; el = Math.max(-24, Math.min(85, el + dy * .35)); } wake();
    };
    cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); pinch = 0; };
    cv.ondblclick = () => { zoom = 1; aim(); };
    cv.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoom = Math.max(.6, Math.min(3, zoom * Math.exp(-e.deltaY * .01))); wake(); }, { passive: false });
    cv.onkeydown = e => { const k = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, 7], ArrowDown: [0, -7] }[e.key]; if (k) { e.preventDefault(); mine(); az += k[0]; el = Math.max(-24, Math.min(85, el + k[1])); wake(); } };
    const eye = new IntersectionObserver(x => { seen = x[0].isIntersecting; }); eye.observe(stage);
    load(); aim(); requestAnimationFrame(tick);
    return { aim, wake, info: () => R.info.render, stop() { alive = false; eye.disconnect(); R.dispose(); if (R.forceContextLoss) R.forceContextLoss(); } };
  }

  /* ---------- which page, and going from one to another ---------- */
  function init() {
    const k = body.dataset.page;
    /* someone who came in through a start page in another language goes back to that one */
    if (k === 'home') store.set('lang', body.dataset.lang || ''); else { const l = store.get('lang', ''); if (VIEW.LANGS[l]) document.querySelectorAll('a[data-home]').forEach(a => a.setAttribute('href', VIEW.homeOf(l))); }
    if (k === 'build') initBuild(body.dataset.b); else B = null;
    if (k === 'pieces') { kits(true); can(); }
    cards();
  }
  /* inside an artifact only the #name of the address can change, so the other pages are drawn in place */
  function route() {
    const h = location.hash.slice(1); if (h === 'contact') return; /* a place on every page, not a page */
    const b = BUILDS.find(x => x.id === h), k = b ? 'build' : h === 'pieces' ? 'pieces' : 'home', id = b ? b.id : '', lg = VIEW.LANGS[h] ? h : '';
    if (body.dataset.page === k && body.dataset.b === id && (body.dataset.lang || '') === lg) return;
    VIEW.setLang(lg); body.dataset.lang = lg; document.documentElement.lang = VIEW.str().lang;
    if (gl) { gl.stop(); gl = null; } awake(false);
    body.dataset.page = k; body.dataset.b = id; $('main').innerHTML = VIEW.main(k, id); document.title = VIEW.meta(k, b).title; scrollTo(0, 0); init();
  }
  if (hashed) { addEventListener('hashchange', route); route(); if (!gl && !B) init(); } else init();
  window.__site = { get stage() { return gl; }, state: () => ({ mode, step, pos, t, at }) };
}
