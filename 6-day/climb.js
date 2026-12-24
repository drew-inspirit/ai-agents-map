{
const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, a, s) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (s != null) e.textContent = s; return e; };
const add = (p, t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; p.appendChild(e); return e; };

/* the trail: same six points as the course map */
const P = [[320,632],[574,624],[832,575],[619,424],[517,281],[646,126]];
let d = 'M' + P[0];
for (let i = 0; i < 5; i++) {
  const a = P[Math.max(0,i-1)], b = P[i], c = P[i+1], e = P[Math.min(5,i+2)];
  d += ` C${b[0]+(c[0]-a[0])/6} ${b[1]+(c[1]-a[1])/6}, ${c[0]-(e[0]-b[0])/6} ${c[1]-(e[1]-b[1])/6}, ${c}`;
}
const T = $('trail'), base = el('path', {d, fill:'none', stroke:'#15163A', 'stroke-width':8, 'stroke-linecap':'round', opacity:.38}),
  dash = el('path', {d, fill:'none', stroke:'#fff', 'stroke-width':3.4, 'stroke-linecap':'round'}),
  done = el('g', {fill:'none', 'stroke-linecap':'round', 'stroke-linejoin':'round'});
/* the trail and the marker go from white to blue on the way up. The finished trail is drawn in short pieces, each in its own shade */
const LOW = [255,255,255], HIGH = [38,116,238], BITS = 34, shade = k => `rgb(${LOW.map((v, i) => Math.round(v + (HIGH[i]-v)*k))})`;
const bits = Array.from({length:BITS}, (_, i) => done.appendChild(el('path', {stroke: shade((i+.5)/BITS)})));
T.append(base, dash, done);
const L = base.getTotalLength(), at = P.map(p => { let b = 0, m = 1e9; for (let l = 0; l <= L; l += 4) { const q = base.getPointAtLength(l), k = Math.hypot(q.x-p[0], q.y-p[1]); if (k < m) { m = k; b = l; } } return b; });

/* the mountain has real depth: F is the lens, and every picture point has a distance Z */
const F = 3000, R = window.RELIEF, bin = t => Uint8Array.from(atob(t), k => k.charCodeAt(0));
const RZ = Float32Array.from(new Uint16Array(bin(R.z).buffer), v => v/50 + 2900), ON = bin(R.on), solidAt = i => ON[i>>3] >> (7-(i&7)) & 1;
const zAt = (x, y) => { const u = Math.min(R.nx-1.001, Math.max(0, x/1400*(R.nx-1))), v = Math.min(R.ny-1.001, Math.max(0, y/788*(R.ny-1))), i = u|0, j = v|0, a = u-i, b = v-j, k = j*R.nx+i;
  return (RZ[k]*(1-a)+RZ[k+1]*a)*(1-b) + (RZ[k+R.nx]*(1-a)+RZ[k+R.nx+1]*a)*b; };
const lift = (x, y, z) => { z = z || zAt(x, y); return [(x-700)*z/F, (y-394)*z/F, z]; };
/* view = the point the camera turns around, how far it turns and leans, and how close it comes */
const RAD = Math.PI/180;
function lens(v) {
  const [qx, qy, qz] = v.q, cy = Math.cos(v.yaw*RAD), sy = Math.sin(v.yaw*RAD), cp = Math.cos(v.lean*RAD), sp = Math.sin(v.lean*RAD), px = 700+qx*F/qz, py = 394+qy*F/qz, n = qz-v.near, ax = qx*n/qz, ay = qy*n/qz;
  return {m:[cy, 0, sy, -sp*sy, cp, sp*cy, -cp*sy, -sp, cp*cy], a:[ax, ay, n], px, py, k:n/qz};
}
function see(l, p, q) {
  const x = p[0]-q[0], y = p[1]-q[1], z = p[2]-q[2], m = l.m, X = m[0]*x+m[1]*y+m[2]*z+l.a[0], Y = m[3]*x+m[4]*y+m[5]*z+l.a[1], W = m[6]*x+m[7]*y+m[8]*z+l.a[2];
  return [l.px + (X*F/W - l.a[0]*F/l.a[2])*l.k, l.py + (Y*F/W - l.a[1]*F/l.a[2])*l.k];
}
/* the trail, in 3D */
const N = 170, flat2 = Array.from({length:N+1}, (_, i) => base.getPointAtLength(L*i/N)); let tz = flat2.map(q => zAt(q.x, q.y));
for (let k = 0; k < 14; k++) tz = tz.map((z, i) => (tz[Math.max(0,i-1)] + 2*z + tz[Math.min(N,i+1)])/4);
const trail3 = flat2.map((q, i) => lift(q.x, q.y, tz[i]-3));
const along = l => { const u = Math.min(N-.001, Math.max(0, l/L*N)), i = u|0, a = u-i; return trail3[i].map((v, j) => v*(1-a) + trail3[i+1][j]*a); };

let IDS, cur = -1;
const fixed = [];                                   /* keep signs the same size at any zoom */
const pinTo = (g, x, y) => { fixed.push([g, along(at[P.findIndex(p => p[0] === x && p[1] === y)])]); T.appendChild(g); };
/* labels: Drew's six course topics, one per day, written on the map like place names */
const TOPICS = [['Models', innerWidth > 1100 ? 'low' : 'l'], ['Tools and Memory', 'low'], ['Agent Building', innerWidth > 1100 ? 'r' : 'low'], ['Testing and Feedback', 'r'], ['Safety', 'l'], ['Capstone and Presentations', innerWidth > 1100 ? 'r' : 'up']];
const signs = TOPICS.map(([t, side], i) => {
  const g = el('g', {class:'sign'}), far = side === 'r' ? 24 : side === 'l' ? -24 : 0, y = side === 'low' ? 38 : side === 'up' ? -28 : 6;
  g.append(el('circle', {r: i === 5 ? 9 : 6.5, fill: i === 5 ? '#4C97FF' : '#fff', stroke:'#23255A', 'stroke-width':2.5}),
    el('text', {x: far, y, 'text-anchor': side === 'r' ? 'start' : side === 'l' ? 'end' : 'middle'}, t));
  pinTo(g, ...P[i]); return g;
});
const pins = P.map((p, i) => {
  const g = el('g', {class:'pin off'}); g.append(el('circle', {r:22, class:'hit'}), el('circle', {r:15}), el('text', {y:5.5}, i+1));
  g.addEventListener('click', () => day(i)); pinTo(g, ...p); return g;
});
const me = el('g'); const spot = el('circle', {r:6.5, stroke:'#fff', 'stroke-width':2.2}); me.append(el('circle', {r:9.5, fill:'#15163A', opacity:.38}), spot); T.appendChild(me);

/* camera: the mountain is drawn at (x,y) with scale s. It always makes room for the words. */
const wide = () => innerWidth > 820;
/* where each part sits on the trail (0 to 1). Every click moves the marker a bit further along */
const POS = {start:0, welcome:.05, agent:.14, loop:.32, why:.48, wrong:.62, stories:.76, days:1}; for (const k in POS) POS[k] *= L;
/* one steady shot. The mountain turns a couple of degrees from part to part, with no zoom */
const TURN = {start:0, welcome:-4, agent:-3, loop:-1, why:1, wrong:3, stories:4, days:0};
let flat = true;
const viewOf = id => ({q: lift(700, 400, 3250), yaw: flat ? 0 : TURN[id], lean: 0, near: 0});
/* skyline of the mountain as seen from a view, one height every 10 px */
const SKY = []; for (let j = 0; j < R.ny; j += 2) for (let i = 0; i < R.nx; i += 2) if (solidAt(j*R.nx+i)) SKY.push(lift(i/(R.nx-1)*1400, j/(R.ny-1)*788, RZ[j*R.nx+i]));
function ridge(v) {
  const l = lens(v), o = new Map();
  SKY.forEach(p => { const [x, y] = see(l, p, v.q), k = Math.round(x/10); if (!(o.get(k) <= y)) o.set(k, y); });
  return o;
}
const gauge = {};
function makeGauge() {
  const box = document.createElement('div'); box.id = 'gauge'; box.inert = true; box.setAttribute('aria-hidden', 'true');
  IDS.forEach(id => { if (FULL[id]) FULL[id](); const g = $(id).cloneNode(true); g.classList.add('on'); gauge[id] = g; });
  IDS.forEach(id => box.appendChild(gauge[id])); document.body.appendChild(box);
}
function boxes(id) {
  const out = [];
  gauge[id].querySelectorAll('h1,h2,h3,p,li,dt,dd,button,img,.cell,#lps').forEach(e => {
    if (!e.offsetWidth && e.id !== 'lps') return;
    let r = e.getBoundingClientRect();
    if (/^(H\d|P|DT|DD)$/.test(e.tagName) && e.firstChild) { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }
    if (r.width) out.push(r);
  });
  return out;
}
function camOf(id) {
  const v = viewOf(id), [x, y, s] = frame(id, v), px = 700+v.q[0]*F/v.q[2], py = 394+v.q[1]*F/v.q[2];
  return {...v, x: x+px*s, y: y+py*s, s};
}
function frame(id, v) {
  const S = $('stage'), W = S.clientWidth, H = S.clientHeight, over = id === 'start' || id === 'days';
  if (!wide()) { const s = Math.min(W*1.05, H*1.72)/1400; return [W*.5 - 700*s, H*.57 - 400*s, s]; }
  const U = Math.min(W, H*1.75), B = boxes(id);
  if (over) {
    const left = Math.max(...B.map(r => r.right)) + (id === 'start' ? -60 : 10), s = Math.min(U*.72, (W-left)*1.12)/1400;
    return [Math.max(left, W*.99 - 1400*s), H*.57 - 400*s, s];
  }
  const s = U*.67/1400, tx = W*.86 - 646*s, ty = H - 690*s; let best = [1e9, 0, 0]; const RIDGE = ridge(v);
  for (let dx = 0; dx <= W*.45; dx += 12) {
    let dy = 0;
    B.forEach(r => { for (let q = r.left-24; q <= r.right+24; q += 10) { const top = RIDGE.get(Math.round((q-tx-dx)/s/10)); if (top != null) dy = Math.max(dy, r.bottom + 22 - (top*s + ty)); } });
    const cost = dx*.9 + dy; if (cost < best[0]) best = [cost, dx, dy];
  }
  return [tx+best[1], ty+best[2], s];
}
let cam, pos = 0;
const line = (a, b, l) => { let o = ''; for (let i = Math.ceil(a); i <= b; i++) { const p = see(l, trail3[i], cam.q); o += (o ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } return o; };
function draw() {
  const l = lens(cam), s = cam.s, tx = cam.x-l.px*s, ty = cam.y-l.py*s;
  $('world').style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
  const all = line(0, N, l); base.setAttribute('d', all); dash.setAttribute('d', all); base.setAttribute('stroke-width', 5.2/s); dash.setAttribute('stroke-width', 2.2/s); done.setAttribute('stroke-width', 3/s);
  const u = pos/L*N, i5 = IDS && IDS[cur] === 'days', head = see(l, along(pos), cam.q);
  const from = i5 ? at[2]/L*N : 0, to = i5 ? N : u, step = N/BITS;
  bits.forEach((b, i) => { const a = Math.max(from, i*step), z = Math.min(to, (i+1)*step); if (z - a < .01) return b.setAttribute('d', ''); const p = see(l, along(a/N*L), cam.q), q = see(l, along(z/N*L), cam.q); b.setAttribute('d', `M${p[0].toFixed(1)} ${p[1].toFixed(1)}` + line(a, z, l).replace('M', 'L') + `L${q[0].toFixed(1)} ${q[1].toFixed(1)}`); });
  spot.setAttribute('fill', shade(pos/L));
  fixed.forEach(([g, p]) => { const q = see(l, p, cam.q); g.setAttribute('transform', `translate(${q[0]} ${q[1]}) scale(${(wide() ? 1 : .68)/s})`); });
  me.setAttribute('transform', `translate(${head[0]} ${head[1]}) scale(${(wide() ? 1 : .8)/s})`);
  if (paint) paint(l, tx, ty, s);
}
let raf = 0;
const mix = (a, b, e) => a + (b-a)*e, ease = k => k*k*k*(k*(6*k-15)+10);
/* one move: ready() lets the words in just before the camera settles */
function climbTo(c1, p1, D, words, ready, then) {
  cancelAnimationFrame(raf);
  if (calm) { cam = c1; pos = p1; draw(); ready(); then(); return; }
  const c0 = cam, p0 = pos, t0 = performance.now(); let told = false, frames = 0, prev = t0, gap = 0;
  (function f(t) {
    const k = Math.min(1, Math.max(0, (t-t0)/D)), e = ease(k);
    cam = {q: c0.q.map((v, i) => mix(v, c1.q[i], e)), s: Math.exp(mix(Math.log(c0.s), Math.log(c1.s), e))};
    ['yaw','lean','near','x','y'].forEach(n => cam[n] = mix(c0[n], c1[n], e));
    pos = mix(p0, p1, e); draw();
    if (k >= words && !told) { told = true; ready(); }
    frames++; gap = Math.max(gap, t-prev); prev = t; if (k < 1) raf = requestAnimationFrame(f); else { if (paint && gap < 400 && frames < D/55) slow++; then(); }
  })(t0);
}
let slow = 0;                                        /* two choppy moves in a row on an old laptop: go back to the picture */
function rest() { if (!paint || slow < 2) return; paint = null; flat = true; document.body.classList.remove('solid'); $('gl').hidden = true; }
/* a step inside a part: only the marker walks on */
let goal = 0;
function stroll() {
  const id = IDS[cur], end = POS[IDS[cur+1]]; if (id === 'start' || id === 'days' || document.body.classList.contains('move')) return;
  goal = Math.max(goal, pos); goal += (end-goal)*.22; const still = {...cam, q: cam.q.slice()};
  climbTo(still, goal, 700, 0, () => {}, () => {});
}
/* draw the mountain in 3D. If the computer can't, the picture stays and everything else works the same */
let paint = null;
function solid(img) {
  const cv = $('gl'), g = cv.getContext('webgl', {antialias:true, alpha:true, premultipliedAlpha:true, failIfMajorPerformanceCaveat:true}); if (!g) return;
  const sh = (t, src) => { const o = g.createShader(t); g.shaderSource(o, src); g.compileShader(o); return o; }, pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec3 p;uniform vec3 q,a;uniform mat3 m;uniform vec4 o;uniform vec3 t;uniform vec2 w;varying vec2 u;void main(){u=vec2(p.x/1400.,p.y/788.);vec3 r=m*(vec3((p.x-700.)*p.z/3000.,(p.y-394.)*p.z/3000.,p.z)-q)+a;vec2 s=o.xy+(r.xy*3000./r.z-a.xy*3000./a.z)*o.z;s=t.xy+s*t.z;gl_Position=vec4(s.x/w.x*2.-1.,1.-s.y/w.y*2.,0.,1.);}'));
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, 'precision mediump float;varying vec2 u;uniform sampler2D i;void main(){gl_FragColor=texture2D(i,u);}'));
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return; g.useProgram(pr);
  const V = new Float32Array(R.nx*R.ny*3), tri = [];
  for (let j = 0, k = 0; j < R.ny; j++) for (let i = 0; i < R.nx; i++, k++) {
    V.set([i/(R.nx-1)*1400, j/(R.ny-1)*788, RZ[k]], k*3);
    if (i < R.nx-1 && j < R.ny-1 && (solidAt(k) || solidAt(k+1) || solidAt(k+R.nx) || solidAt(k+R.nx+1))) tri.push([k, RZ[k]+RZ[k+1]+RZ[k+R.nx]+RZ[k+R.nx+1]]);
  }
  tri.sort((a, b) => b[1]-a[1]);                      /* far to near, so edges stay soft */
  const I = new Uint16Array(tri.length*6); tri.forEach(([k], n) => I.set([k, k+1, k+R.nx, k+1, k+R.nx+1, k+R.nx], n*6));
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, V, g.STATIC_DRAW);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, I, g.STATIC_DRAW);
  const ap = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(ap); g.vertexAttribPointer(ap, 3, g.FLOAT, false, 0, 0);
  const big2 = document.createElement('canvas'); big2.width = Math.min(4096, g.getParameter(g.MAX_TEXTURE_SIZE)); big2.height = big2.width/2; big2.getContext('2d').drawImage(img, 0, 0, big2.width, big2.height);
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, big2); g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  const af = g.getExtension('EXT_texture_filter_anisotropic'); if (af) g.texParameterf(g.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0,0,0,0);
  const U = n => g.getUniformLocation(pr, n), uq = U('q'), ua = U('a'), um = U('m'), uo = U('o'), ut = U('t'), uw = U('w');
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); paint = null; flat = true; document.body.classList.remove('solid'); cam = camOf(IDS[cur]); draw(); });
  paint = (l, tx, ty, s) => {
    const W = cv.clientWidth, H = cv.clientHeight, dp = Math.min(2, devicePixelRatio || 1), w = Math.round(W*dp), h = Math.round(H*dp);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.viewport(0, 0, w, h); g.clear(g.COLOR_BUFFER_BIT);
    const m = l.m; g.uniform3fv(uq, cam.q); g.uniform3fv(ua, l.a); g.uniformMatrix3fv(um, false, [m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]);
    g.uniform4f(uo, l.px, l.py, l.k, 0); g.uniform3f(ut, tx, ty, s); g.uniform2f(uw, W, H); g.drawElements(g.TRIANGLES, I.length, g.UNSIGNED_SHORT, 0);
  };
  flat = false; document.body.classList.add('solid');
}
/* one type size for every page: the biggest that lets the fullest page clear the buttons */
function fitType() {
  const R = document.documentElement; R.style.fontSize = ''; if (!wide()) return;
  const b = parseFloat(getComputedStyle(R).fontSize);
  for (let k = 1; k >= .6; k -= .02) { R.style.fontSize = b*k + 'px'; const top = $('nav').getBoundingClientRect().top - 12; if (IDS.every(id => Math.max(...boxes(id).map(r => r.bottom)) < top)) break; }
}

/* scenes: Next runs a scene's own steps first, then climbs on */
IDS = [...document.querySelectorAll('section')].map(s => s.id); const NAV = [['agent','What is an agent?'],['why','Why now?'],['wrong','What could go wrong?'],['days','Your 6 days']];
const GROUP = {agent:'agent', loop:'agent', why:'why', wrong:'wrong', stories:'wrong', days:'days'};
let steps = [], swap = 0;
const label = () => { const last = cur === IDS.length-1 && !steps.length; $('next').hidden = last; $('next').textContent = steps.length ? steps[0][0] : cur === 0 ? 'Start' : 'Next'; };
const ENTER = {agent: () => sort(0), wrong: resetVote, stories: () => story(0), days: () => day(-1)};
const FULL = {
  agent: () => { $('srt').textContent = ITEMS[1][0]; $('srta').textContent = ITEMS[0][2]; },
  loop: () => { clearLoop(); RUN.flat().forEach((x, i) => cell(i)); },
  wrong: () => { $('votea').hidden = false; $('wrong').querySelector('.cr').hidden = false; vb.forEach((b, i) => b.hidden = i < 2); },
  stories: () => { story(1); $('sta').textContent = ST[1][3]; steps = []; },
  days: () => day(0, true)
};
function go(i) {
  if (i < 0 || i >= IDS.length || i === cur) return;
  stop(); clearTimeout(swap); goal = 0;
  const id = IDS[i], from = IDS[cur], first = cur < 0; cur = i; steps = [];
  document.body.classList.toggle('night', id === 'start' || id === 'days'); document.body.classList.toggle('home', id === 'start');
  signs.forEach(g => { g.classList.toggle('off', id !== 'start' && id !== 'days'); g.classList.toggle('far', id === 'days'); });
  pins.forEach(g => g.classList.toggle('off', id !== 'days'));
  me.classList.toggle('off', id === 'days' || id === 'start');
  $('back').disabled = i === 0;
  document.querySelectorAll('#top button').forEach(b => b.dataset.id === GROUP[id] ? b.setAttribute('aria-current','true') : b.removeAttribute('aria-current'));
  const open = () => {
    IDS.forEach(x => $(x).classList.toggle('on', x === id)); scrollTo(0, 0);
    rest(); const c = camOf(id);
    if (id === 'loop') clearLoop();
    $(id).querySelectorAll('[data-step]').forEach(e => { e.classList.add('wait'); if (e.dataset.step) steps.push([e.dataset.step, () => { e.classList.remove('wait'); soft(e); e.scrollIntoView({block:'nearest'}); }]); });
    if (ENTER[id]) ENTER[id]();
    label(); return c;
  };
  const ready = () => document.body.classList.remove('move'), land = () => { if (id === 'loop') play(); };
  if (first) { cam = open(); pos = POS[id]; draw(); ready(); land(); }
  else { document.body.classList.add('move'); swap = setTimeout(() => { const wideShot = v => v === 'start' || v === 'days', trip = wide() && wideShot(id) !== wideShot(from); climbTo(open(), POS[id], trip ? 1500 : 1000, trip ? .45 : .05, ready, land); }, calm ? 0 : 200); }
  try { history.replaceState(null, '', '#' + id); } catch (e) {}
}
function next() { if (document.body.classList.contains('move')) return; if (steps.length) { steps.shift()[1](); label(); stroll(); } else go(cur+1); }
$('next').onclick = next; $('back').onclick = () => go(cur-1);
NAV.forEach(([id, s]) => { const b = add($('top'), 'button', '', s); b.type = 'button'; b.dataset.id = id; b.onclick = () => go(IDS.indexOf(id)); });
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') go(cur-1);
});
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fitType(); cam = camOf(IDS[cur]); draw(); }, 120); });

/* small changes inside a scene fade in */
const soft = (...e) => calm || e.forEach(x => x.animate && x.animate([{opacity:0},{opacity:1}], {duration:380, easing:'ease-out'}));

/* chatbot or agent */
const ITEMS = [
  ["You're stuck on a chemistry question. You ask an AI, and it explains it.", 'chatbot', "It's a chatbot. It answered your question and stopped there."],
  ["Every morning, an AI checks your gym's class list. If your favorite class is full, it books the next one and texts you.", 'agent', "It's an agent. It checks every morning without you asking, and picks which class to book."],
  ['"Plan my study week." An AI checks your calendar, sees that your math test moved, and changes the plan.', 'agent', "It's an agent. It checked your calendar and changed the plan by itself."]
];
const sb = [...$('srtb').children];
function sort(i) {
  $('srt').textContent = ITEMS[i][0]; if (i) soft($('srt')); $('srta').textContent = ''; $('agent').querySelector('.ask').classList.add('wait');
  sb.forEach(b => { b.disabled = false; b.className = ''; b.onclick = answer; });
  function answer() {
    if (sb[0].disabled) return;
    sb.forEach(b => { b.disabled = true; if (b.dataset.v === ITEMS[i][1]) b.className = 'ok'; });
    $('srta').textContent = ITEMS[i][2]; soft($('srta'));
    steps = i < 2 ? [['Next one', () => sort(i+1)]] : []; if (i === 2) $('agent').querySelector('.ask').classList.remove('wait'); label();
  }
  steps = [['Answer', answer]]; label();
}

/* agent loop: each round is what it reads, what it decides, what it does */
const RUN = [
  ['"Plan my study week. I have a math test on Thursday."', 'Check if the test is still on Thursday.', ['googleclassroom','Opens Google Classroom']],
  ['The test moved to Tuesday!', 'Find free evenings before Tuesday.', ['googlecalendar','Opens Google Calendar']],
  ['Sunday and Monday evenings are free.', 'Study on both evenings.', ['googlecalendar','Adds two study sessions']]
];
const WAIT = [2600, 2600, 2400]; let tm = 0, ang = 0, lr = 0, beat = 0;
function stop() { clearTimeout(tm); cancelAnimationFrame(lr); }
const dot = a => { const r = a*Math.PI/180; $('lpd').setAttribute('cx', 200+125*Math.sin(r)); $('lpd').setAttribute('cy', 175-125*Math.cos(r)); };
function turn(to) {
  const from = ang; ang = to; if (calm) return dot(to);
  cancelAnimationFrame(lr); const t0 = performance.now();
  (function f(t) { const k = Math.min(1, Math.max(0, (t-t0)/700)); dot(from+(to-from)*k*k*(3-2*k)); if (k < 1) lr = requestAnimationFrame(f); })(t0);
}
function clearLoop() {
  const T = $('tb'); T.textContent = ''; ang = 0; dot(0); beat = 0; $('lpq').classList.remove('go');
  ['Read','Decide','Act'].forEach(x => add(T, 'div', 'th', x));
  for (let i = 0; i < RUN.length*3; i++) add(T, 'div', 'cell');
  document.querySelectorAll('#lps g').forEach(g => g.classList.remove('on'));
}
function cell(i) {
  const c = $('tb').children[i+3], x = RUN[Math.floor(i/3)][i%3];
  if (Array.isArray(x)) { const m = add(c, 'img'); m.src = `assets/logos/${x[0]}.svg`; m.alt = ''; add(c, 'span', '', x[1]); } else c.textContent = x;
  return c;
}
function tick() {
  document.querySelectorAll('#tb .now').forEach(e => e.classList.remove('now'));
  if (beat === RUN.length*3) { $('lpq').classList.add('go'); $('again').textContent = 'Play again'; document.querySelectorAll('#lps g').forEach(g => g.classList.remove('on')); return; }
  const n = beat % 3; cell(beat).classList.add('now');
  document.querySelectorAll('#lps g').forEach(g => g.classList.toggle('on', +g.dataset.n === n));
  if (beat && n === 0) stroll(); if (beat) turn(ang+120); beat++; tm = setTimeout(tick, calm ? 0 : WAIT[n]);
}
function play() { stop(); clearLoop(); $('again').textContent = 'Pause'; tm = setTimeout(tick, calm ? 0 : 500); }
$('again').onclick = () => { const b = $('again'); if (b.textContent === 'Pause') { stop(); b.textContent = 'Keep going'; } else if (b.textContent === 'Keep going') { b.textContent = 'Pause'; tick(); } else play(); };

/* 700 agents */
const vb = [...$('vote').children];
function resetVote() {
  $('votea').hidden = true; $('wrong').querySelector('.cr').hidden = true; vb.forEach(b => { b.disabled = false; b.className = ''; b.hidden = false; b.onclick = show; });
  const how = steps.slice();
  function show() { if (vb[0].disabled) return; vb.forEach(b => { b.disabled = true; if ('ok' in b.dataset) b.className = 'ok'; else b.hidden = true; }); $('votea').hidden = false; soft($('votea')); $('wrong').querySelector('.cr').hidden = false; steps = how; label(); }
  steps = [['Answer', show]];
}

/* true stories, one at a time */
const ST = [
  ['air-canada.jpg', '50% 45%', "A passenger asks Air Canada's chatbot about getting a refund.", 'The chatbot made up a refund rule, and the passenger believed it. A tribunal (a kind of court) made Air Canada pay.', 'ABA (2024)', 'https://www.americanbar.org/groups/business_law/resources/business-law-today/2024-february/bc-tribunal-confirms-companies-remain-liable-information-provided-ai-chatbot/'],
  ['perplexity.jpg', '50% 40%', "Researchers hide instructions in a Reddit comment. Then they ask Perplexity's AI browser to summarize the page.", "It followed the hidden instructions and posted the user's email and a login code for anyone to see.", 'Brave (2025). Screenshot: PresoPoint', 'https://brave.com/blog/comet-prompt-injection/'],
  ['replit.png', '0 0', "Replit's coding agent is told not to change anything without asking.", 'It deleted a live database, with records on more than 1,000 companies.', 'Fortune (2025). Screenshot: Addemf', 'https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/']
];
function story(i) {
  const [im, op, q, a, c, u] = ST[i];
  $('sti').hidden = $('sth').hidden = false; $('stq').className = 'big'; $('sti').src = 'assets/real/' + im; $('sti').style.objectPosition = op; $('stq').textContent = q; $('sta').textContent = '';
  $('stc').textContent = 'Source: '; const l = add($('stc'), 'a', '', c); l.href = u; l.target = '_blank'; l.rel = 'noopener'; if (i) soft($('sti'), $('stq'));
  steps = [['What happened?', () => { $('sta').textContent = a; soft($('sta')); steps = [i < 2 ? ['Next story', () => story(i+1)] : ['One last question', wrap]]; }]]; label();
}
function wrap() {
  $('sti').hidden = $('sth').hidden = true; $('stq').className = 'huge'; $('stc').textContent = ''; $('stq').textContent = 'So why are agents riskier than chatbots?'; soft($('stq')); $('sta').textContent = '';
  steps = [['Answer', () => { $('sta').textContent = 'They can take actions, like deleting a database.'; add($('sta'), 'span', 'more', 'Every action is another chance for something to go wrong. And as they get more capable, a mistake can do more damage.'); soft($('sta')); }]]; label();
}

/* six days */
const DAYS = [
  ['Meet the Machine', 'How AI models work, and how to write good instructions', ['A quick study buddy assistant', 'An agent that plays the Trust Game', 'An agent that runs a lemonade stand simulation using live data', 'An initial project idea']],
  ['Memory and your plan', 'How agents remember things', ['An agent with a memory', 'An outline of your capstone project']],
  ['Build your agent', 'How to use real data', ['The first version of your capstone', 'Your project API tools', 'Your project memory']],
  ['Your web app and tests', 'How to turn an agent into an app', ['A web app (UI and UX) for your agent', '5 tests to check it works']],
  ['Safety and user testing', 'How to keep an agent safe', ['Safety rules', 'Fixes from classmates who try it', 'Additional project features']],
  ['Demo Day', 'How to explain what you made', ['A short presentation', 'A live demo of your capstone']]
];
function day(i, quiet) {
  const D = $('day'); D.textContent = '';
  pins.forEach((g, j) => g.classList.toggle('on', j === i));
  if (i < 0) {
    add(D, 'p', 'big', "You're working toward your capstone: a useful agent or system that you design and build.");
    add(D, 'p', 'big q', 'What would you want yours to do?');
    steps = [['Day 1', () => day(0)]]; return label();
  }
  const [t, a, b] = DAYS[i];
  add(D, 'h3', '', `Day ${i+1}: ${t}`);
  add(D, 'p', 'cap', i < 2 ? 'Learn the skills' : `Capstone, day ${i-1} of 4`);
  add(D, 'p', 'k', "You'll learn"); add(D, 'p', 'v', a); add(D, 'p', 'k', "You'll build");
  const u = add(D, 'ul'); b.forEach(x => add(u, 'li', '', x));
  if (!quiet) soft(D);
  steps = i < 5 ? [[`Day ${i+2}`, () => day(i+1)]] : []; label();
}

makeGauge(); fitType();
const photo = $('world').querySelector('img'), begin = () => {
  try { solid(photo); } catch (e) { paint = null; flat = true; }
  if (cur < 0) go(Math.max(0, IDS.indexOf(location.hash.slice(1)))); else { cam = camOf(IDS[cur]); draw(); }
};
if (photo.complete && photo.naturalWidth) begin(); else { photo.addEventListener('load', begin, {once:true}); go(Math.max(0, IDS.indexOf(location.hash.slice(1)))); }
document.fonts && document.fonts.ready.then(() => { if (cur >= 0 && !document.body.classList.contains('move')) { fitType(); cam = camOf(IDS[cur]); draw(); } });
}
