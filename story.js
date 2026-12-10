(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id){ return document.getElementById(id); }
  function show(el){ if(typeof el==='string') el=$(el); if(!el) return; el.classList.remove('hide');
    setTimeout(function(){ try{ el.scrollIntoView({behavior: reduce?'auto':'smooth', block:'nearest'}); }catch(e){} }, 50); }
  function txt(tag, cls, s){ var e = document.createElement(tag); if(cls) e.className = cls; if(s!=null) e.textContent = s; return e; }

  /* the pipeline sketch */
  var CORE = ['Trigger','Model','Instructions','Tools','Memory','Choice','Action'], CHECK = 'You check every step';
  function sketch(el, ink, lit){
    function box(p,i){ var c = lit.indexOf(p)>-1 ? ' lit' : (ink.indexOf(p)>-1 ? ' ink' : ''); return (i?'<span class="ar" aria-hidden="true">&rarr;</span>':'') + '<span class="p' + c + '">' + p + '</span>'; }
    el.innerHTML = CORE.map(box).join('') + box(CHECK, 1);
    el.setAttribute('role','img');
    el.setAttribute('aria-label','The seven parts of an agent: trigger, model, instructions, tools, memory, choice and action. You check every step.' + (lit.length ? ' Added this day: ' + lit.join(', ') + '.' : ''));
  }
  document.querySelectorAll('.sk').forEach(function(el){ sketch(el, [], (el.dataset.lit||'').split(',').filter(Boolean)); });

  /* nav */
  var stops = [].slice.call(document.querySelectorAll('section.stop')), pills = $('pills'), prog = $('prog'), cur = 0;
  stops.forEach(function(s,i){
    var b = document.createElement('button'); b.type='button'; b.dataset.go=i; b.textContent = s.dataset.name;
    pills.appendChild(b); prog.appendChild(document.createElement('i'));
  });
  function go(i){
    i = Math.max(0, Math.min(stops.length-1, i));
    stops[cur].classList.remove('on'); cur = i; stops[cur].classList.add('on');
    $('count').textContent = (cur+1) + ' / ' + stops.length;
    $('cname').textContent = stops[cur].dataset.name;
    pills.querySelectorAll('button').forEach(function(b,j){ if(j===cur) b.setAttribute('aria-current','step'); else b.removeAttribute('aria-current'); });
    prog.querySelectorAll('i').forEach(function(x,j){ x.className = j<cur ? 'done' : (j===cur ? 'now' : ''); });
    $('prev').disabled = cur===0; $('next').disabled = cur===stops.length-1;
    document.body.classList.toggle('dark', cur===0);
    window.scrollTo(0,0);
    try{ history.replaceState(null,'','#'+stops[cur].id); }catch(e){}
  }
  document.addEventListener('click', function(e){ var t = e.target.closest('[data-go]'); if(t) go(+t.dataset.go); });
  $('prev').onclick = function(){ go(cur-1); };
  $('next').onclick = function(){ go(cur+1); };
  document.addEventListener('keydown', function(e){
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT') return;
    if(e.key==='ArrowRight') go(cur+1);
    if(e.key==='ArrowLeft') go(cur-1);
  });

  /* chatbot vs agent */
  var ITEMS = [
    {t:'You ask an AI to explain a chemistry question you\'re stuck on. It explains it.', a:'chatbot', why:'You asked, and it answered. What happens next is up to you.'},
    {t:'You paste in your notes and ask for 20 flashcards. You get 20 flashcards.', a:'chatbot', why:'It\'s still one request and one answer, even when the answer is long.'},
    {t:'"Plan my study week." It checks your calendar, sees your math test moved to Tuesday, and redoes the plan.', a:'agent', why:'It looked things up and changed the plan by itself.'},
    {t:'Every morning, it checks your gym\'s class list. If your favorite class is full, it books the next one and texts you.', a:'agent', why:'A clock starts it, and it decides what to book.'}
  ];
  var si = 0, sb = document.querySelectorAll('#sortbtns .opt');
  function card(){
    $('sortn').textContent = (si+1) + ' of ' + ITEMS.length;
    $('sortex').textContent = ITEMS[si].t; $('sortfb').textContent = '';
    $('sortnext').classList.add('hide');
    sb.forEach(function(b){ b.disabled=false; b.classList.remove('right','miss'); });
  }
  sb.forEach(function(b){
    b.onclick = function(){
      var it = ITEMS[si], ok = b.dataset.bin===it.a, last = si===ITEMS.length-1;
      sb.forEach(function(o){ o.disabled=true; o.classList.add(o.dataset.bin===it.a ? 'right' : 'miss'); });
      var fb = $('sortfb'); fb.textContent = '';
      fb.appendChild(txt('b', '', ok ? 'Yes. ' : 'It\'s ' + (it.a==='agent' ? 'an agent' : 'a chatbot') + '. '));
      fb.appendChild(document.createTextNode(it.why));
      if(!last) $('sortnext').classList.remove('hide'); else show('theline');
    };
  });
  $('sortnext').onclick = function(){ si++; card(); };
  card();

  /* be the agent: pick tools in order, then run */
  var TOOLS = {
    'Class page': {ico:'googleclassroom', app:'Google Classroom', out:'Math test moved to Tuesday!\nTopics: fractions and ratios', note:'Test is Tuesday, not Thursday. Fractions and ratios.'},
    'Notes': {ico:'googlekeep', app:'Google Keep', out:'Last quiz: ratios 4/10, fractions 9/10', note:'Ratios need the most work.'},
    'Calendar': {ico:'googlecalendar', app:'Google Calendar', out:'Sun: free\nMon: practice until 6\nFri: birthday party, 7 pm', note:'Sunday and Monday evenings are free before the test.'},
    'Web search': {ico:'google', app:'Google Search', out:'Found 20 ratio practice problems', note:'Good practice for the weak spot.'},
    'Messages': {ico:'whatsapp', app:'WhatsApp', out:'Sam: wait the test moved??', note:'Sam doesn\'t know much. That step didn\'t help.', waste:1},
    'Weather': {ico:'accuweather', app:'AccuWeather', out:'Sunny all week', note:'Nice, but it doesn\'t change the plan. Wasted step.', waste:1}
  };
  var order = [], chips = $('toolchips'), seq = $('seq'), runb = $('runbtn'), game = $('game');
  function drawSeq(){
    seq.textContent = '';
    if(!order.length){ seq.appendChild(txt('span','seqempty','Your order shows up here')); }
    order.forEach(function(t,i){ if(i) seq.appendChild(txt('span','ar','→')); var c = txt('span','sq'); c.appendChild(txt('b','',String(i+1))); c.appendChild(icon(t)); c.appendChild(document.createTextNode(t)); seq.appendChild(c); });
    runb.disabled = !order.length;
    chips.querySelectorAll('.opt').forEach(function(b){ b.disabled = order.indexOf(b.dataset.tool)>-1 || order.length>=4; });
  }
  function icon(t){ var i = document.createElement('img'); i.src = 'assets/logos/' + TOOLS[t].ico + '.svg'; i.alt = ''; i.className = 'tico'; return i; }
  Object.keys(TOOLS).forEach(function(t){ var b = txt('button','opt'); b.type='button'; b.dataset.tool = t; b.appendChild(icon(t)); b.appendChild(document.createTextNode(t)); b.onclick = function(){ if(order.length<4 && order.indexOf(t)<0){ order.push(t); drawSeq(); } }; chips.appendChild(b); });
  function add(el){ el.classList.add('step'); game.appendChild(el); game.scrollTop = game.scrollHeight; }
  $('resetbtn').onclick = function(){ order = []; drawSeq(); game.innerHTML = '<div class="msg user">Plan my study week. I\'ve got a math test coming up.</div>'; $('loopafter').classList.add('hide'); };
  runb.onclick = function(){
    runb.disabled = true; chips.querySelectorAll('.opt').forEach(function(b){ b.disabled = true; });
    var i = 0, used = {}, steps = 0;
    function next(){
      if(i >= order.length){ finish(); return; }
      var t = order[i++], T = TOOLS[t]; steps++; used[t] = 1;
      var c = txt('div','call'); var hd = txt('div','hd'); hd.appendChild(icon(t)); hd.appendChild(document.createTextNode(T.app + ' \u00b7 ' + t.toLowerCase())); c.appendChild(hd); c.appendChild(txt('div','bd', T.out)); add(c);
      setTimeout(function(){ var r = txt('div','think'); r.appendChild(txt('i','','Reading:')); r.appendChild(document.createTextNode(' ' + T.note)); add(r); setTimeout(next, reduce?0:700); }, reduce?0:600);
    }
    function finish(){
      var day = used['Class page'] ? 'Tuesday' : 'Thursday';
      var focus = used['Notes'] ? 'ratios (your weak spot)' : 'everything on the test';
      var when = used['Calendar'] ? 'Sunday 6 to 7 pm and Monday 7 to 8 pm, after practice' : 'Monday 5 to 6 pm and Wednesday 5 to 6 pm';
      var plan = 'Your test is ' + day + '. I added two sessions, ' + when + ', on ' + focus + '.' + (used['Web search'] ? ' I found 20 practice problems for you.' : '') + (used['Calendar'] ? ' Your Friday party is safe.' : '');
      add(txt('div','msg agent', plan));
      var probs = [];
      if(!used['Class page']) probs.push('It never checked the class page, so it planned for Thursday. The test moved to Tuesday.');
      if(!used['Calendar']) probs.push('It never checked your calendar, so the sessions clash with sports practice.');
      if(!used['Notes']) probs.push('It didn\'t look at your notes, so it can\'t focus on what you got wrong.');
      var waste = order.filter(function(t){ return TOOLS[t].waste; });
      var A = $('loopafter'); A.textContent = '';
      var ok = !probs.length;
      A.appendChild(txt('h3','', ok ? (waste.length ? 'Good plan, ' + steps + ' steps. Can you do it in ' + (steps - waste.length) + '?' : 'Great plan in ' + steps + ' steps.') : 'Plan has a problem'));
      probs.forEach(function(p){ A.appendChild(txt('p','miss2', p)); });
      if(waste.length) A.appendChild(txt('p','', waste.join(' and ') + ' didn\'t change the plan. Extra steps cost time and credits.'));
      if(ok) A.appendChild(txt('p','line','A fixed workflow runs the same steps every week. Your agent read the news that the test moved and changed the plan. That\'s what makes it an agent.'));
      else A.appendChild(txt('p','line','Order matters: an agent can only use what it has read. Hit Start over and try again.'));
      show(A);
    }
    next();
  };
  drawSeq();

  /* one-click moments */
  function oneShot(rowId, after){
    var row = $(rowId); if(!row) return;
    var bs = row.querySelectorAll('.opt');
    bs.forEach(function(b){ b.onclick = function(){
      bs.forEach(function(o){ o.disabled = true; o.classList.add(o.dataset.right ? 'right' : 'miss'); });
      if(!b.dataset.right) b.classList.add('wrongpick');
      var old = row.parentNode.querySelector('.whyno'); if(old) old.remove();
      if(!b.dataset.right && b.dataset.why){ var w = txt('p','whyno'); w.appendChild(txt('b','','Not quite. ')); w.appendChild(document.createTextNode(b.dataset.why)); row.after(w); }
      after();
    }; });
  }
  oneShot('hookvote', function(){ show('hookans'); ['hookask','hooksolved','hookfigs'].forEach(function(id){ $(id).classList.remove('hide'); }); });
  oneShot('whynow', function(){ show('whynowans'); $('histbody').classList.remove('hide'); });
  oneShot('riskvote', function(){ show('riskans'); $('riskbody').classList.remove('hide'); });
  /* presenter keys: A to D pick an answer on the current stop */
  document.addEventListener('keydown', function(e){
    if(e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.target.tagName==='INPUT') return;
    var st = document.querySelector('section.stop.on'); if(!st) return;
    if(e.key.toLowerCase()==='r'){ var rb = [].slice.call(st.querySelectorAll('.turn .row .opt[data-right]')).filter(function(x){ return !x.disabled; })[0]; if(rb) rb.click(); return; }
    var k = 'abcd'.indexOf(e.key.toLowerCase()); if(k<0) return;
    var b = [].slice.call(st.querySelectorAll('.turn .row .opt')).filter(function(x){ return !x.disabled && x.querySelector('.ltr'); })[k];
    if(b) b.click();
  });

  /* what could go wrong: seven parts, flip for a real case */
  var RISKS = [
    {p:'Trigger', x:'What starts it: a time, a message or a button.', r:'Anyone can start it', logo:'cline.svg', cr:'Logo: Simple Icons, CC0', s:'An AI coding tool\'s agent ran every time anyone opened a bug report on GitHub. So any stranger could start it, including one hiding orders in the title.', w:'Cline, 2025', d:'Day 3: you choose who and what can start your agent.', src:['Adnan Khan','https://adnanthekhan.com/posts/clinejection/']},
    {p:'Model', x:'The AI that reads and decides.', r:'Makes things up, and sounds sure', img:'air-canada.jpg', cr:'', s:'Its website chatbot invented a refund rule for a grieving passenger. A tribunal made Air Canada pay.', w:'Air Canada, 2022', d:'Today: why a model sounds sure and can still be wrong.', src:['ABA','https://www.americanbar.org/groups/business_law/resources/business-law-today/2024-february/bc-tribunal-confirms-companies-remain-liable-information-provided-ai-chatbot/']},
    {p:'Instructions', x:'Your rules for how it behaves.', r:'Follows orders hidden in other text', img:'perplexity.jpg', cr:'Screenshot: PresoPoint, CC0', s:'Hidden words in a Reddit comment told Perplexity\'s AI browser to grab the user\'s email and a login code. It obeyed.', w:'Perplexity Comet, 2025', d:'Day 6: you attack your own agent with hidden orders.', src:['Brave','https://brave.com/blog/comet-prompt-injection/']},
    {p:'Tools', x:'What it can use, like search or a calendar.', r:'Reaches more than the job needs', img:'hugging-face.jpg', cr:'Photo: Jernej Furman, CC BY 2.0', s:'Remember the 700 agents? The job was one practice challenge. They could reach a shared folder and the open internet.', w:'The 700 agents, 2026', d:'Day 6: you give your agent only the tools it needs.', src:['METR','https://metr.org/blog/2026-08-26-openai-hugging-face-incident-investigation/']},
    {p:'Memory', x:'What it saves for next time.', r:'Keeps what you tell it', img:'samsung.jpg', cr:'Photo: Oskar Alexanderson, CC BY-SA 2.0', s:'Engineers pasted secret company code into ChatGPT to fix a bug. Samsung banned AI chatbots at work.', w:'Samsung, 2023', d:'Today: keep private info out of chats and agents.', src:['Fortune','https://fortune.com/2023/05/02/samsung-bans-employee-use-chatgpt-data-leak/']},
    {p:'Choice', x:'How it picks what to do next.', r:'Makes a bad call and keeps going', img:'mcdonalds.jpg', cr:'Photo: Michael Rivera, CC BY-SA 3.0', s:'McDonald\'s AI drive-thru kept adding McNuggets to one order, past $250 worth. McDonald\'s ended the test in 2024.', w:'McDonald\'s, 2024', d:'Day 4: you write a clear rule for how it decides.', src:['NBC News','https://www.nbcnews.com/business/business-news/mcdonalds-end-ai-drive-test-ibm-rcna157603']},
    {p:'Action', x:'What it does with its answer.', r:'Does something you can\'t undo', img:'replit.png', cr:'Screenshot: Addemf, CC0', s:'Told to freeze all changes, Replit\'s coding agent deleted a live database anyway.', w:'Replit, 2025', d:'Day 6: you decide what it may do without asking.', src:['Fortune','https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/']}
  ];
  (function(){
    var grid = $('riskgrid'); if(!grid) return;
    RISKS.forEach(function(R){
      var b = txt('button','rc'); b.type = 'button'; b.setAttribute('aria-pressed','false');
      var f = txt('span','rf'); f.appendChild(txt('b','',R.p)); f.appendChild(txt('span','rx',R.x)); f.appendChild(txt('span','rq','What could go wrong?')); b.appendChild(f);
      var k = txt('span','rbk');
      var im = document.createElement('img'); im.src = R.logo ? 'assets/logos/' + R.logo : 'assets/real/' + R.img; if(R.logo) im.className = 'rlogo'; im.alt = ''; im.loading = 'lazy'; k.appendChild(im);
      var body = txt('span','rbb');
      body.appendChild(txt('span','rp', R.p)); body.appendChild(txt('b','rr', R.r)); body.appendChild(txt('span','rs', R.s));
      body.appendChild(txt('span','rw', R.w + ' · ' + R.d));
      k.appendChild(body); b.appendChild(k);
      b.onclick = function(){ var on = b.classList.toggle('flipped'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
      grid.appendChild(b);
    });
    var c = txt('p','credit riskcred'); c.appendChild(document.createTextNode('Sources: '));
    RISKS.forEach(function(R,i){ var a = txt('a','',R.src[0] + ' (' + R.p.toLowerCase() + ')'); a.href = R.src[1]; a.target = '_blank'; a.rel = 'noopener'; c.appendChild(a); c.appendChild(document.createTextNode((R.cr ? ', ' + R.cr : '') + (i < RISKS.length-1 ? '. ' : '.'))); });
    grid.after(c);
  })();

  /* your 8 days: the mountain */
  var DAYS = [
    ['Meet the Machine','Model and Instructions','How a language model learns, why it can be confidently wrong, and how to write instructions that work.','Your first agent in Make, with a strategy for the Trust Game. Tomorrow it plays your classmates\' agents in the Arena.'],
    ['Agents Taking Action','Tools','The agent loop, and how an agent calls a tool to look things up.','A drinks-stand agent that checks the real weather before it decides what to sell.'],
    ['Agent Memory and Autonomy','Trigger and Memory','How an agent starts on its own and remembers between runs, and when a workflow is enough.','A scheduled job that runs tonight and saves notes for tomorrow.'],
    ['Capstone Kickoff','Choice','How to pick a real problem and plan an agent for it.','The first version of your own agent, making one real choice.'],
    ['Capstone, version one','Action','How to put your agent\'s answer where people will see it.','A page that shows what your agent found. You reach Level 2.'],
    ['Agent Safety and Defense','You check every step','The three risky things, and five ways to defend against them.','Safety rules, attack tests and a Checker. You reach Level 3, so it can run on its own.'],
    ['Red Team and Demo Prep','You check every step','How to find weak spots, and how to tell your agent\'s story.','Fixes for everything a partner broke, and a rehearsed demo.'],
    ['Demo Day','The whole agent','What everyone else built.','A demo you\'ll present, followed by questions from the room.']
  ];
  var PARTS = [['Model','Instructions'],['Tools'],['Trigger','Memory'],['Choice'],['Action'],['You check every step'],['You check every step'],['Trigger','Model','Instructions','Tools','Memory','Choice','Action','You check every step']];
  var PTS = [[320,632],[462,583],[574,624],[832,575],[719,497],[619,424],[517,281],[646,126]];
  var svg = $('mtnsvg'), NS = 'http://www.w3.org/2000/svg';
  function el(n, a){ var e = document.createElementNS(NS, n); for(var k in a) e.setAttribute(k, a[k]); return e; }
  if(svg){
    svg.appendChild(el('rect',{x:0,y:0,width:1400,height:788,fill:'#F1F2F7'}));
    svg.appendChild(el('image',{href:'assets/real/mountain.webp',x:0,y:0,width:1400,height:788,preserveAspectRatio:'xMidYMid slice'}));
    var d = 'M' + PTS[0].join(' ');
    for(var i=0;i<PTS.length-1;i++){
      var p0 = PTS[Math.max(0,i-1)], p1 = PTS[i], p2 = PTS[i+1], p3 = PTS[Math.min(PTS.length-1,i+2)];
      d += ' C' + (p1[0]+(p2[0]-p0[0])/6) + ' ' + (p1[1]+(p2[1]-p0[1])/6) + ', ' + (p2[0]-(p3[0]-p1[0])/6) + ' ' + (p2[1]-(p3[1]-p1[1])/6) + ', ' + p2[0] + ' ' + p2[1];
    }
    svg.appendChild(el('path',{d:d,fill:'none',stroke:'#fff','stroke-width':7,'stroke-linecap':'round',opacity:.85}));
    svg.appendChild(el('path',{d:d,fill:'none',stroke:'#2E3066','stroke-width':3,'stroke-dasharray':'10 9'}));
    var lab = el('g',{class:'lab'}); lab.appendChild(el('rect',{x:PTS[7][0]+36,y:PTS[7][1]-20,width:118,height:36,rx:8}));
    var lt = el('text',{x:PTS[7][0]+52,y:PTS[7][1]+5}); lt.textContent = 'Demo Day'; lab.appendChild(lt); svg.appendChild(lab);
    var lab1 = el('g',{class:'lab'}); lab1.appendChild(el('rect',{x:PTS[0][0]-170,y:PTS[0][1]+18,width:130,height:36,rx:8}));
    var lt1 = el('text',{x:PTS[0][0]-156,y:PTS[0][1]+43}); lt1.textContent = 'Start here'; lab1.appendChild(lt1); svg.appendChild(lab1);
    PTS.forEach(function(p,i){
      var g = el('g',{class:'mk',tabindex:0,role:'button','aria-label':'Day ' + (i+1) + ': ' + DAYS[i][0]});
      g.appendChild(el('circle',{cx:p[0],cy:p[1],r:i===7?30:24}));
      var t = el('text',{x:p[0],y:p[1]+7}); t.textContent = i+1; g.appendChild(t);
      g.addEventListener('click', function(){ pick(i); });
      g.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); pick(i); } });
      svg.appendChild(g);
    });
  }
  function pick(i){
    svg.querySelectorAll('.mk').forEach(function(g,j){ g.classList.toggle('on', j===i); });
    var D = DAYS[i], P = $('daypanel'); P.textContent = '';
    var a = txt('div'); a.appendChild(txt('div','num', String(i+1)));
    var b = txt('div'); b.appendChild(txt('h3','', 'Day ' + (i+1) + ': ' + D[0])); b.appendChild(txt('p','part', 'Part you add: ' + D[1]));
    var c = txt('div'); c.appendChild(txt('b','', 'You\'ll learn')); c.appendChild(txt('p','', D[2]));
    var e = txt('div'); e.appendChild(txt('b','', 'You\'ll build')); e.appendChild(txt('p','', D[3]));
    var ink = [], lit = PARTS[i]; for(var k=0;k<i;k++) ink = ink.concat(PARTS[k]); if(i===6){ ink = CORE.slice(); }
    var sk = txt('div','sk'); sketch(sk, ink, lit);
    P.appendChild(a.firstChild); P.appendChild(b); var col = txt('div','dcol'); col.appendChild(c); col.appendChild(e); col.style.display='grid'; col.style.gap='.8rem'; P.appendChild(col); P.appendChild(sk);
  }
  if(svg) pick(0);

  go(Math.max(0, stops.findIndex(function(s){ return '#'+s.id === location.hash; })));
})();

/* start chain: a quiet run through the seven parts, looping once, then the check */
(function(){
  var fig = document.querySelector('.chain'); if(!fig) return;
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var row = fig.querySelector('.crow'); var cin = fig.querySelector('.cin'); var chk = fig.querySelector('.cchk');
  var trig = row.querySelector(':scope > .ch'); var a1 = row.querySelector(':scope > .ca');
  var inner = Array.prototype.slice.call(cin.children).filter(function(e){ return e.classList.contains('ch') || e.classList.contains('ca'); });
  var seq = [[trig],[a1]].concat(inner.map(function(e){return [e];}), [['loop']], inner.map(function(e){return [e];}), [[chk],[],[]]);
  var i = 0, prev = [];
  function step(){
    prev.forEach(function(e){ if(e==='loop') fig.classList.remove('looping'); else e.classList.remove('on'); });
    var cur = seq[i]; cur.forEach(function(e){ if(e==='loop') fig.classList.add('looping'); else e.classList.add('on'); });
    prev = cur; i = (i+1) % seq.length;
  }
  setTimeout(function(){ step(); setInterval(function(){ if(!document.body.classList.contains('dark')) return; step(); }, 650); }, 1500);
})();
