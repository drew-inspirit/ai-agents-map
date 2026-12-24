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
    if(typeof onGo==='function') setTimeout(function(){ onGo(stops[cur].id); }, 0);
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

  /* the agent loop: one short run that plays by itself */
  var LP = [
    ['read','Reads the request','user','Plan my study week. I have a math test on Thursday.'],
    ['decide','Is the test still on Thursday?'],
    ['act','Checks the class page','tool','googleclassroom','Google Classroom','Math test moved to Tuesday!'],
    ['read','Tuesday! There\'s less time.'],
    ['decide','Which evenings are free?'],
    ['act','Checks the calendar','tool','googlecalendar','Google Calendar','Free on Sunday and Monday evening'],
    ['read','Two evenings before the test.'],
    ['decide','What needs the most work?'],
    ['act','Looks at the last quiz','tool','googlekeep','Google Keep','Linear algebra 4/10, calculus 9/10'],
    ['read','Linear algebra needs work.'],
    ['decide','That\'s enough to make a plan.'],
    ['act','Sends the plan','agent','Your test is on Tuesday now. I planned two linear algebra sessions: Sunday at 6 and Monday at 7.']
  ], LPA = {read:0, decide:120, act:240}, lpT = [], lpAng = 0, lpRaf = 0;
  function lpStop(){ lpT.forEach(clearTimeout); lpT = []; cancelAnimationFrame(lpRaf); }
  function lpPos(a){ var r = a*Math.PI/180; $('lpdot').setAttribute('cx', 200 + 125*Math.sin(r)); $('lpdot').setAttribute('cy', 175 - 125*Math.cos(r)); }
  function lpMove(to){ var from = lpAng, t0 = null; while(to < from) to += 360; lpAng = to;
    if(reduce){ lpPos(to); return; }
    cancelAnimationFrame(lpRaf);
    (function f(t){ if(t && t0===null) t0 = t; var k = t0===null ? 0 : Math.min(1,(t-t0)/550); lpPos(from + (to-from)*(k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2)); if(k<1) lpRaf = requestAnimationFrame(f); })();
  }
  function lpShow(x){
    document.querySelectorAll('.lpn').forEach(function(g){ g.classList.toggle('on', g.dataset.n===x[0]); });
    $('lpnow').textContent = x[1]; lpMove(LPA[x[0]]);
    var T = $('lptrace'), e;
    if(x[2]==='tool'){ e = txt('div','lprow'); var i = document.createElement('img'); i.src = 'assets/logos/' + x[3] + '.svg'; i.alt = ''; e.appendChild(i); var d = txt('div'); d.appendChild(txt('b','',x[4])); d.appendChild(txt('span','',x[5])); e.appendChild(d); T.appendChild(e); }
    else if(x[2]) { T.appendChild(txt('div','lpmsg ' + x[2], x[3])); }
  }
  function lpPlay(){
    lpStop(); lpAng = 0; lpPos(0); $('lptrace').textContent = ''; $('lpend').classList.remove('on');
    var t = 300;
    LP.forEach(function(x){ lpT.push(setTimeout(function(){ lpShow(x); }, reduce ? 0 : t)); t += x[0]==='act' ? 1900 : 1500; });
    lpT.push(setTimeout(function(){ $('lpend').classList.add('on'); }, reduce ? 0 : t));
  }
  $('lpagain').onclick = lpPlay;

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
  oneShot('riskvote', function(){ show('riskans'); });
  /* presenter keys: A to D pick an answer on the current stop */
  document.addEventListener('keydown', function(e){
    if(e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.target.tagName==='INPUT') return;
    var st = document.querySelector('section.stop.on'); if(!st) return;
    if(e.key.toLowerCase()==='r'){ var rb = [].slice.call(st.querySelectorAll('.turn .row .opt[data-right]')).filter(function(x){ return !x.disabled && x.offsetParent; })[0]; if(rb && rb.offsetParent){ rb.click(); return; } var so = st.querySelector('.st:not(.open)'); if(so) so.click(); return; }
    var k = 'abcd'.indexOf(e.key.toLowerCase()); if(k<0) return;
    var b = [].slice.call(st.querySelectorAll('.turn .row .opt')).filter(function(x){ return !x.disabled && x.querySelector('.ltr'); })[k];
    if(b) b.click();
  });

  /* what could go wrong: three stories, guess then tap */
  document.querySelectorAll('.st').forEach(function(b){ b.onclick = function(){ b.classList.add('open'); if(!document.querySelector('.st:not(.open)')) show('riskbody'); }; });

  /* your 6 days: the mountain */
  var DAYS = [
    ['Meet the Machine','Model, Instructions and Tools','How a language model works, how to write good instructions, and how an agent uses a tool.','A study buddy, your first agent for the Trust Game, and a lemonade stand that checks the real weather.'],
    ['Memory and your project plan','Memory','How an agent remembers between runs, and when a workflow is enough.','An agent with a memory, and a drawing of your own project agent.'],
    ['Build your agent','Trigger and Choice','How to focus your idea, and how to give your agent real data.','The first version of your own agent, making one real choice.'],
    ['Your web page and tests','Action','How to put your agent\'s answer where people can use it.','A web page for your agent, and 5 tests for it to pass.'],
    ['Safety and user testing','You check every step','How people trick agents, and how to make yours safer.','Safety rules, and fixes for what your classmates find.'],
    ['Demo Day','The whole agent','What everyone else built.','A demo you\'ll present, followed by questions from the room.']
  ];
  var PARTS = [['Model','Instructions','Tools'],['Memory'],['Trigger','Choice'],['Action'],['You check every step'],['Trigger','Model','Instructions','Tools','Memory','Choice','Action','You check every step']];
  var PTS = [[320,632],[574,624],[832,575],[619,424],[517,281],[646,126]], LAST = PTS.length-1;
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
    var lab = el('g',{class:'lab'}); lab.appendChild(el('rect',{x:PTS[LAST][0]+36,y:PTS[LAST][1]-20,width:118,height:36,rx:8}));
    var lt = el('text',{x:PTS[LAST][0]+52,y:PTS[LAST][1]+5}); lt.textContent = 'Demo Day'; lab.appendChild(lt); svg.appendChild(lab);
    var lab1 = el('g',{class:'lab'}); lab1.appendChild(el('rect',{x:PTS[0][0]-170,y:PTS[0][1]+18,width:130,height:36,rx:8}));
    var lt1 = el('text',{x:PTS[0][0]-156,y:PTS[0][1]+43}); lt1.textContent = 'Start here'; lab1.appendChild(lt1); svg.appendChild(lab1);
    PTS.forEach(function(p,i){
      var g = el('g',{class:'mk',tabindex:0,role:'button','aria-label':'Day ' + (i+1) + ': ' + DAYS[i][0]});
      g.appendChild(el('circle',{cx:p[0],cy:p[1],r:i===LAST?30:24}));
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
    var ink = [], lit = PARTS[i]; for(var k=0;k<i;k++) ink = ink.concat(PARTS[k]);
    var sk = txt('div','sk'); sketch(sk, ink, lit);
    P.appendChild(a.firstChild); P.appendChild(b); var col = txt('div','dcol'); col.appendChild(c); col.appendChild(e); col.style.display='grid'; col.style.gap='.8rem'; P.appendChild(col); P.appendChild(sk);
  }
  if(svg) pick(0);

  function onGo(id){ if(id==='loop') lpPlay(); else lpStop(); }
  go(Math.max(0, stops.findIndex(function(s){ return '#'+s.id === location.hash; })));
})();
