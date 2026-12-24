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
const T = $('trail'), base = el('path', {d, fill:'none', stroke:'#fff', 'stroke-width':8, 'stroke-linecap':'round', opacity:.9}),
  dash = el('path', {d, fill:'none', stroke:'#2E3066', 'stroke-width':3, 'stroke-dasharray':'9 8'}),
  done = el('path', {d, fill:'none', stroke:'#FFC94A', 'stroke-width':5, 'stroke-linecap':'round'});
T.append(base, dash, done);
const L = base.getTotalLength(), at = P.map(p => { let b = 0, m = 1e9; for (let l = 0; l <= L; l += 4) { const q = base.getPointAtLength(l), k = Math.hypot(q.x-p[0], q.y-p[1]); if (k < m) { m = k; b = l; } } return b; });
done.setAttribute('stroke-dasharray', `0 ${L+20}`);

let IDS, cur = -1;
const fixed = [];                                   /* keep signs the same size at any zoom */
const pinTo = (g, x, y) => { fixed.push([g, x, y]); T.appendChild(g); };
/* signs: Drew's six course topics, one per day. The same labels on the start page and on Your 6 days */
const big = innerWidth > 1100, mid = innerWidth > 1240;
const TOPICS = [['Models', 'l'], ['Tools and Memory', big ? 'low' : 'up'], ['Agent Building', big ? 'r' : 'low'], ['Testing and Feedback', 'r'], ['Safety', mid ? 'l' : 'r'], ['Capstone and Presentations', big ? 'r' : 'up']];
const signs = TOPICS.map(([t, side], i) => {
  const last = i === 5, g = el('g', {class:'sign'}), w = t.length*8.7 + 30, x = side === 'l' ? -26-w : side === 'r' ? 26 : side === 'up' ? -w/2 : -20, y = side === 'low' ? 42 : side === 'up' ? -42 : 0;
  g.append(el('circle', {r: last ? 12 : 9, fill:'#FFC94A', stroke:'#2E3066', 'stroke-width':3}), el('rect', {x, y: y-18, width:w, height:36, fill: last ? '#FFC94A' : '#fff'}),
    el('text', {x: x+w/2, y: y+5.5, fill:'#2E3066', 'font-size':15.5, 'text-anchor':'middle'}, t));
  pinTo(g, ...P[i]); return g;
});
const pins = P.map((p, i) => {
  const g = el('g', {class:'pin off'}); g.append(el('circle', {r:19}), el('text', {y:6.5}, i+1));
  g.addEventListener('click', () => day(i)); pinTo(g, ...p); return g;
});
const me = el('g'); me.append(el('circle', {r:13, fill:'#FFC94A', stroke:'#2E3066', 'stroke-width':4})); T.appendChild(me);

/* camera: the mountain is drawn at (x,y) with scale s. It always makes room for the words. */
const RIDGE = [546,539,528,521,515,508,504,495,483,476,473,466,455,442,438,434,431,428,427,426,425,424,424,424,424,425,427,428,428,428,425,420,414,408,404,402,394,387,379,365,350,335,317,299,287,283,273,260,245,232,217,205,197,187,171,152,138,132,125,124,128,129,133,125,122,128,130,140,147,154,162,182,213,242,257,257,251,245,237,231,232,236,237,251,260,268,271,278,282,292,304,312,320,328,335,342,350,357,362,368,372,378,387,391,399,408,412,414,416,416,417,418,417,417,418,417,416,415,414,414,412,412,412,409,422,432,432,436,443,449,455,463,480,501,509,512,515,521,525,528,544];
const wide = () => innerWidth > 820;
const CAM = {welcome:[330,560,.66,.66,1.0], agent:[574,624,.86,.78,.98], loop:[832,575,.95,.96,1.12], why:[619,424,.92,.78,1.6], wrong:[566,350,.88,.68,1.7], stories:[517,281,.85,.58,1.9]};
const POS = {start:0, welcome:at[1]*.35, agent:at[1], loop:at[2], why:at[3], wrong:(at[3]+at[4])/2, stories:at[4], days:at[5]};
function boxes(id) {
  const out = [];
  $(id).querySelectorAll('h1,h2,h3,p,li,dt,dd,button,img,.cell,#lps').forEach(e => {
    if (!e.offsetWidth && e.id !== 'lps') return;
    let r = e.getBoundingClientRect();
    if (/^(H\d|P|DT|DD)$/.test(e.tagName) && e.firstChild) { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }
    if (r.width) out.push(r);
  });
  return out;
}
function camOf(id) {
  const S = $('stage'), W = S.clientWidth, H = S.clientHeight, over = id === 'start' || id === 'days';
  if (!wide()) { const c = over ? [700,400,.5,.55,1.05] : CAM[id], s = W*c[4]*(over ? 1 : 1.35)/1400; return [W*.5 - c[0]*s, H*(over ? .55 : .62) - c[1]*s, s]; }
  const U = Math.min(W, H*1.75), B = boxes(id);
  if (over) {
    const left = Math.max(...B.map(r => r.right)) + (id === 'start' ? -60 : 10), s = Math.min(U*.72, (W-left)*1.12)/1400;
    return [Math.max(left, W*.99 - 1400*s), H*.57 - 400*s, s];
  }
  const [x, y, sx, sy, w] = CAM[id], s = U*w/1400, tx = W*sx - x*s, ty = H*sy - y*s; let best = [1e9, 0, 0];
  for (let dx = 0; dx <= W*.45; dx += 12) {
    let dy = 0;
    B.forEach(r => { for (let q = r.left-24; q <= r.right+24; q += 10) { const k = (q-tx-dx)/s; if (k >= 0 && k <= 1400) dy = Math.max(dy, r.bottom + 22 - (RIDGE[Math.round(k/10)]*s + ty)); } });
    const cost = dx*.9 + dy; if (cost < best[0]) best = [cost, dx, dy];
  }
  return [tx+best[1], ty+best[2], s];
}
let cam = [0,0,1], pos = 0;
function draw() {
  const [x, y, s] = cam;
  $('world').style.transform = `translate(${x}px,${y}px) scale(${s})`;
  fixed.forEach(([g, px, py]) => g.setAttribute('transform', `translate(${px} ${py}) scale(${(wide() ? 1 : .68)/s})`));
  const q = base.getPointAtLength(pos); me.setAttribute('transform', `translate(${q.x} ${q.y}) scale(${1/s})`);
  if (IDS && IDS[cur] === 'days') done.setAttribute('stroke-dasharray', `0 ${at[2]} ${L-at[2]} 20`); else done.setAttribute('stroke-dasharray', `${pos} ${L+20}`);
}
let raf = 0;
function climbTo(c1, id, then) {
  const D = 1400; cancelAnimationFrame(raf);
  const c0 = cam.slice(), p0 = pos, p1 = POS[id];
  if (calm) { cam = c1; pos = p1; draw(); then(); return; }
  const t0 = performance.now();
  (function f(t) {
    const k = Math.min(1, Math.max(0, (t-t0)/D)), e = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k+2, 3)/2;
    cam = c0.map((v, i) => v + (c1[i]-v)*e); pos = p0 + (p1-p0)*e; draw();
    if (k < 1) raf = requestAnimationFrame(f); else then();
  })(t0);
}
/* shrink the type a little if a scene would run into the buttons */
function fitType(id) {
  const R = document.documentElement; R.style.fontSize = ''; if (!wide()) return;
  const b = parseFloat(getComputedStyle(R).fontSize);
  for (let k = 1; k >= .64; k -= .03) { R.style.fontSize = b*k + 'px'; if (Math.max(...boxes(id).map(r => r.bottom)) < $('nav').getBoundingClientRect().top - 12) break; }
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
  days: () => day(0)
};
function go(i) {
  if (i < 0 || i >= IDS.length || i === cur) return;
  stop(); clearTimeout(swap);
  const id = IDS[i], first = cur < 0; cur = i; steps = [];
  document.body.classList.toggle('night', id === 'start');
  signs.forEach(g => { g.classList.toggle('off', id !== 'start' && id !== 'days'); g.classList.toggle('far', id === 'days'); });
  pins.forEach(g => g.classList.toggle('off', id !== 'days'));
  me.classList.toggle('off', id === 'days' || id === 'start');
  $('back').disabled = i === 0;
  document.querySelectorAll('#top button').forEach(b => b.dataset.id === GROUP[id] ? b.setAttribute('aria-current','true') : b.removeAttribute('aria-current'));
  const open = () => {
    IDS.forEach(x => $(x).classList.toggle('on', x === id)); scrollTo(0, 0);
    if (FULL[id]) FULL[id]();                       /* lay out the fullest version first, so nothing jumps later */
    fitType(id); const c = camOf(id);
    if (id === 'loop') clearLoop();
    $(id).querySelectorAll('[data-step]').forEach(e => { e.classList.add('wait'); if (e.dataset.step) steps.push([e.dataset.step, () => { e.classList.remove('wait'); e.scrollIntoView({block:'nearest'}); }]); });
    if (ENTER[id]) ENTER[id]();
    label(); return c;
  };
  const land = () => { document.body.classList.remove('move'); if (id === 'loop') play(); };
  if (first) { cam = open(); pos = POS[id]; draw(); land(); }
  else { document.body.classList.add('move'); swap = setTimeout(() => { climbTo(open(), id, land); }, calm ? 0 : 330); }
  try { history.replaceState(null, '', '#' + id); } catch (e) {}
}
function next() { if (document.body.classList.contains('move')) return; if (steps.length) { steps.shift()[1](); label(); } else go(cur+1); }
$('next').onclick = next; $('back').onclick = () => go(cur-1);
NAV.forEach(([id, s]) => { const b = add($('top'), 'button', '', s); b.type = 'button'; b.dataset.id = id; b.onclick = () => go(IDS.indexOf(id)); });
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') go(cur-1);
});
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fitType(IDS[cur]); cam = camOf(IDS[cur]); draw(); }, 120); });

/* chatbot or agent */
const ITEMS = [
  ["You're stuck on a chemistry question. You ask an AI, and it explains it.", 'chatbot', "It's a chatbot. You asked, and it answered. What happens next is up to you."],
  ["Every morning, an AI checks your gym's class list. If your favorite class is full, it books the next one and texts you.", 'agent', "It's an agent. A clock starts it, and it decides what to book."],
  ['"Plan my study week." An AI checks your calendar, sees that your math test moved, and changes the plan.', 'agent', "It's an agent. It looked things up and changed the plan by itself."]
];
const sb = [...$('srtb').children];
function sort(i) {
  $('srt').textContent = ITEMS[i][0]; $('srta').textContent = ''; $('agent').querySelector('.ask').classList.add('wait');
  sb.forEach(b => { b.disabled = false; b.className = ''; b.onclick = answer; });
  function answer() {
    if (sb[0].disabled) return;
    sb.forEach(b => { b.disabled = true; if (b.dataset.v === ITEMS[i][1]) b.className = 'ok'; });
    $('srta').textContent = ITEMS[i][2];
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
  if (beat) turn(ang+120); beat++; tm = setTimeout(tick, calm ? 0 : WAIT[n]);
}
function play() { stop(); clearLoop(); $('again').textContent = 'Pause'; tm = setTimeout(tick, calm ? 0 : 500); }
$('again').onclick = () => { const b = $('again'); if (b.textContent === 'Pause') { stop(); b.textContent = 'Keep going'; } else if (b.textContent === 'Keep going') { b.textContent = 'Pause'; tick(); } else play(); };

/* 700 agents */
const vb = [...$('vote').children];
function resetVote() {
  $('votea').hidden = true; $('wrong').querySelector('.cr').hidden = true; vb.forEach(b => { b.disabled = false; b.className = ''; b.hidden = false; b.onclick = show; });
  const how = steps.slice();
  function show() { if (vb[0].disabled) return; vb.forEach(b => { b.disabled = true; if ('ok' in b.dataset) b.className = 'ok'; else b.hidden = true; }); $('votea').hidden = false; $('wrong').querySelector('.cr').hidden = false; steps = how; label(); }
  steps = [['Answer', show]];
}

/* true stories, one at a time */
const ST = [
  ['air-canada.jpg', '50% 45%', "A passenger asks Air Canada's chatbot about getting a refund.", 'It made up a refund rule. The passenger believed it, and a tribunal made Air Canada pay.', 'ABA (2024)', 'https://www.americanbar.org/groups/business_law/resources/business-law-today/2024-february/bc-tribunal-confirms-companies-remain-liable-information-provided-ai-chatbot/'],
  ['perplexity.jpg', '50% 40%', "Researchers hide orders in a Reddit comment. Then they ask Perplexity's AI browser to sum up the page.", "It followed the hidden orders, and posted the user's email and a login code for anyone to see.", 'Brave (2025). Screenshot: PresoPoint', 'https://brave.com/blog/comet-prompt-injection/'],
  ['replit.png', '0 0', "Replit's coding agent is told not to change anything without asking.", 'It deleted a live database, with records on more than 1,000 companies.', 'Fortune (2025). Screenshot: Addemf', 'https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/']
];
function story(i) {
  const [im, op, q, a, c, u] = ST[i];
  $('sti').hidden = false; $('stq').className = 'big'; $('sti').src = 'assets/real/' + im; $('sti').style.objectPosition = op; $('stq').textContent = q; $('sta').textContent = '';
  $('stc').textContent = 'Source: '; const l = add($('stc'), 'a', '', c); l.href = u; l.target = '_blank'; l.rel = 'noopener';
  steps = [['What happened?', () => { $('sta').textContent = a; steps = [i < 2 ? ['Next story', () => story(i+1)] : ['One last question', wrap]]; }]]; label();
}
function wrap() {
  $('sti').hidden = true; $('stq').className = 'huge'; $('stc').textContent = ''; $('stq').textContent = 'So why are agents riskier than chatbots?'; $('sta').textContent = '';
  steps = [['Answer', () => { $('sta').textContent = 'They can take actions, like deleting a database.'; add($('sta'), 'span', 'more', 'The more actions they take, the bigger the risk. And as they get more capable, a mistake can do more damage.'); }]]; label();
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
function day(i) {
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
  steps = i < 5 ? [[`Day ${i+2}`, () => day(i+1)]] : []; label();
}

go(Math.max(0, IDS.indexOf(location.hash.slice(1))));
document.fonts && document.fonts.ready.then(draw);
}
