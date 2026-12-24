// The front page: the dog on the path and the live world (morning at the top, night at the bottom).
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (q, r = document) => r.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];

// The dog walks the path as you scroll. On a wide screen the road is a band across the page, so the dog
// sets off when the road itself comes up from the bottom of the window and reaches the far side
// before the road leaves at the top. On a phone the road runs down the page and the dog keeps pace.
const route = $('.route'), dog = $('.walker'), lane = $('.also h3'), signs = $$('.stops .sign'), boxes = new Map(), narrow = matchMedia('(max-width:860px)');
let goal = null, at = null, face = 1, frame = 0, before = 0, near = -1, out = false;
// The road as drawn: each drawing is stretched over its own box, wherever that box is on the page.
const road = () => { const path = $(narrow.matches ? '#pp' : '#pw'), svg = path.ownerSVGElement; return { path, box: svg.viewBox.baseVal, s: svg.getBoundingClientRect(), len: path.getTotalLength() }; };
const want = () => {
  const r = route.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return null; const { path, box, s, len } = road();
  if (narrow.matches) {
    // The road runs down the page: the dog waits at its start, then walks beside the lines being read (60 % down the window).
    const ys = boxes.get(path) ?? boxes.set(path, Array.from({ length: 81 }, (_, i) => path.getPointAtLength((len * i) / 80).y)).get(path);
    const y = box.y + ((innerHeight * 0.6 - s.top) / s.height) * box.height, i = ys.findIndex((v) => v >= y);
    const f = i < 0 ? 1 : i === 0 ? 0 : (i - 1 + (y - ys[i - 1]) / (ys[i] - ys[i - 1] || 1)) / 80; return (f - 0.02) / 0.9;
  }
  const b = boxes.get(path) ?? boxes.set(path, path.getBBox()).get(path), mid = s.top + ((b.y + b.height / 2 - box.y) / box.height) * s.height;
  return (innerHeight * 0.95 - mid) / (innerHeight * 0.67);
};
const place = (p) => {
  const r = route.getBoundingClientRect(), phone = narrow.matches, { path, box, s, len } = road();
  const spot = (d) => { const q = path.getPointAtLength(d); return [s.left - r.left + ((q.x - box.x) / box.width) * s.width, s.top - r.top + ((q.y - box.y) / box.height) * s.height]; };
  const k = phone ? 0.02 + p * 0.9 : 0.06 + p * 0.88, [x, y] = spot(len * k), [x2, y2] = spot(len * k + 8), w = dog.offsetWidth, h = dog.offsetHeight, tilt = phone ? 0 : Math.atan2(y2 - y, x2 - x) * 57.3 * 0.35, back = !phone && face < 0;
  // On a phone the dog keeps to the lane beside the text: its nose (96 % across the picture) stops short of the words.
  const left = phone ? Math.min(Math.max(-0.08 * w, x - w / 2), lane.getBoundingClientRect().left - r.left - 8 - 0.96 * w) : Math.max(4, x - w / 2);
  dog.style.transform = `translate(${left}px,${y - h * 0.94}px) ${back ? `scaleX(-1) rotate(${-tilt}deg)` : `rotate(${tilt}deg)`}`; dog.style.backgroundPosition = `${(Math.floor(p * 90) % 12) * (100 / 11)}% 0`;
  // A sign sways a little as the dog walks past its post.
  if (phone || calm) return; const i = signs.findIndex((s) => { const c = s.getBoundingClientRect(); return Math.abs(c.left + c.width / 2 - r.left - x) < 46; });
  if (i !== near && i >= 0) { const s = signs[i]; s.classList.remove('nod'); void s.offsetWidth; s.classList.add('nod'); } near = i;
};
const step = (now) => {
  frame = 0; if (goal === null || at === null) return; const gap = goal - at, dt = Math.min(64, now - before); before = now;
  // Back at the start the dog turns round again, ready to set off.
  if (Math.abs(gap) < 0.0006) { at = goal; if (at < 0.002) face = 1; place(at); return; }
  if (Math.abs(gap) > 0.004) face = gap > 0 ? 1 : -1; at += gap * (1 - Math.exp(-dt / 120)); place(at); frame = requestAnimationFrame(step);
};
const stroll = () => {
  if (!out) return; const p = want(); if (p === null) { goal = at = null; return; } goal = Math.min(1, Math.max(0, p));
  // The first time, and for anyone who has asked for less motion, the dog is simply where it should be.
  if (at === null || calm) { at = goal; place(at); return; } if (!frame) { before = performance.now(); frame = requestAnimationFrame(step); }
};
// The dog's picture is fetched when the page has loaded, or at the first scroll: never while the first screen is loading.
const letOut = () => { if (out) return; out = true; dog.style.display = 'block'; stroll(); };
addEventListener('scroll', () => { letOut(); stroll(); }, { passive: true }); addEventListener('resize', () => { boxes.clear(); at = null; stroll(); });
if (document.readyState === 'complete') letOut(); else addEventListener('load', letOut);

// The live world. Without WebGL, or with reduced motion, the still pictures stay.
// What it wears (season, holiday) was decided in the page's <head>: <html data-season>. The still pictures follow the same.
const scenes = $$('[data-world]'), quiet = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 2500 }) : setTimeout(ok, 250)));
async function live() {
  // Nothing is fetched or built until the page is idle and one of the two streets is on screen.
  await quiet(); await new Promise((ok) => { const io = new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) { io.disconnect(); ok(); } }); scenes.forEach((s) => io.observe(s)); });
  const { WebGLRenderer, makeWorld } = await import('./world.js?v=b8005786e8'); await quiet();
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); let r; try { r = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { return; }
  const small = narrow.matches; r.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2)); await quiet(); const world = makeWorld(r, { detail: small ? 0.044 : 0.034, shadow: small ? 1024 : 2048, dress: document.documentElement.dataset.season, few: small });
  let turned = 0, host = null, hop = 0, aim = [-0.12, 0.05], slow = 0, ratio = r.getPixelRatio(), last = performance.now(); const t0 = last, pat = $('.pat'), seen = new Map();
  const size = () => { const b = host.getBoundingClientRect(); r.setSize(b.width, b.height, false); world.size(b.width, b.height); };
  const go = (el) => { if (host === el) return; host?.classList.remove('live'); host = el; host.prepend(cv); host.insertBefore(cv, host.children[1]); world.night(el.dataset.world === 'night'); size(); };
  const eye = new IntersectionObserver((list) => { for (const e of list) seen.set(e.target, e.intersectionRatio); const [el, k] = [...seen].sort((a, b) => b[1] - a[1])[0]; if (k > 0) go(el); }, { threshold: [0, 0.1, 0.5] }); scenes.forEach((s) => eye.observe(s));
  // The section grows with its text, so follow its size and not only the window's.
  const grow = new ResizeObserver(() => host && size()); scenes.forEach((s) => grow.observe(s));
  const heart = '<path d="M12 21C5 15 2 11.500 2 7.500A5 5 0 0 1 12 6a5 5 0 0 1 10 1.500C22 11.500 19 15 12 21z"/>';
  const jump = () => { if (still) hold(false); if (hop) return; hop = 0.001; const [x, y] = world.dogAt(), b = host.getBoundingClientRect(); for (let i = 0; i < 5; i++) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'heart'); s.innerHTML = heart; Object.assign(s.style, { left: `${x * b.width}px`, top: `${y * b.height - 60}px`, animationDelay: `${i * 90}ms` }); s.style.setProperty('--x', `${(i - 2) * 38}px`); host.append(s); setTimeout(() => s.remove(), 1700); } };
  const onDog = (e) => { const b = host.getBoundingClientRect(), [x, y] = world.dogAt(); return Math.hypot(e.clientX - b.left - x * b.width, e.clientY - b.top - y * b.height) < b.height * 0.13; };
  scenes.forEach((s) => { s.addEventListener('pointermove', (e) => { if (s !== host) return; const b = s.getBoundingClientRect(), [x, y] = world.dogAt(); aim = [((e.clientX - b.left) / b.width < x ? -1 : 0.1) * Math.min(1, Math.abs((e.clientX - b.left) / b.width - x) * 2.2), Math.max(-0.3, Math.min(0.4, (y - (e.clientY - b.top) / b.height) * 0.9))]; s.style.cursor = onDog(e) ? 'pointer' : ''; }); s.addEventListener('click', (e) => { if (s === host && !e.target.closest('a,button,summary') && onDog(e)) jump(); }); });
  pat.hidden = false; pat.addEventListener('click', jump);
  // Anyone can stop the world, and start it again (WCAG 2.2.2).
  let still = false, held = 0, drawn = ''; const stops = $$('.stop'), hold = (on) => { still = on; stops.forEach((s) => { s.textContent = on ? s.dataset.go : s.dataset.stop; }); };
  stops.forEach((s) => { s.hidden = s.disabled = false; s.addEventListener('click', () => hold(!still)); }); hold(false);
  const picture = (el) => `${el.dataset.world}${el.clientWidth}x${el.clientHeight}`;
  const tick = (now) => {
    requestAnimationFrame(tick); const dt = Math.min(60, now - last); last = now; if (!host || !seen.get(host) || document.hidden) return; if (still) { held += dt; if (drawn === picture(host)) return; }
    if (hop) { hop += dt / 850; if (hop >= 1) hop = 0; }
    const night = host.dataset.world === 'night', b = host.getBoundingClientRect(); world.update((now - t0 - held) / 1000, { hop, aim, turn: still ? turned : (turned = -b.top * 0.00035), start: night ? 3.28 : 0.075 }); r.render(world.scene, world.cam); drawn = picture(host);
    // The still picture stays until the moving one has been drawn.
    if (!host.classList.contains('live')) { const el = host; requestAnimationFrame(() => requestAnimationFrame(() => el === host && el.classList.add('live'))); }
    // A slow phone gets a softer picture instead of a jerky one.
    slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 40 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); r.setPixelRatio(ratio); size(); slow = 0; }
  };
  requestAnimationFrame(tick);
}
// The still pictures are enough for anyone who has asked for less motion or less data, or is on a very slow line:
// they get the button that starts the world, and nothing is fetched or moves until they press it.
// Otherwise the world comes after the page: fetched and built in the browser's quiet moments.
const line = navigator.connection;
if (!calm && !line?.saveData && !/2g/.test(line?.effectiveType ?? '')) { const begin = () => live().catch(() => {}); if (document.readyState === 'complete') begin(); else addEventListener('load', begin); }
else {
  const starts = $$('.stop'), once = new AbortController();
  // Without WebGL (Lockdown Mode, for one) nothing can move, and the buttons go away again.
  const start = async () => { once.abort(); starts.forEach((s) => { s.disabled = true; }); await live().catch(() => {}); starts.forEach((s) => { if (s.disabled) s.hidden = true; }); };
  starts.forEach((s) => { s.textContent = s.dataset.go; s.hidden = false; s.addEventListener('click', start, { signal: once.signal }); });
}
