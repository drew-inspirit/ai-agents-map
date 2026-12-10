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

  /* the agent loop: you be the agent */
  var GAME = [
    {q:'What do you do first?', opts:[
      {t:'Check the calendar', ok:1},
      {t:'Answer now: "Study an hour every night"', why:'You don\'t know when the test is yet.'},
      {t:'Search the web for study tips', why:'Tips are nice, but they won\'t tell you when you\'re free.'}],
     tool:'calendar', out:'Math test: Thursday\nSports practice: Monday and Wednesday, 4 to 6 pm\nBirthday party: Friday, 7 pm', read:'The test is Thursday. The party is after it, so that\'s fine. That leaves a few evenings.'},
    {q:'What next?', opts:[
      {t:'Write the plan now', why:'You could, but teachers move tests. Checking takes a second.'},
      {t:'Check the class page for updates', ok:1},
      {t:'Message a friend to ask', why:'Your friend might not know yet. The class page is where your teacher posts changes.'}],
     tool:'class page', out:'Update: the test moved to Tuesday', read:'Tuesday! Only two evenings left, Sunday and Monday. Monday has practice until 6.'},
    {q:'What next?', opts:[
      {t:'Add a session every evening this week', why:'The test is Tuesday. Anything after Monday is too late.'},
      {t:'Skip practice on Monday to study', why:'You can still fit an evening session after practice. No need to skip.'},
      {t:'Add Sunday and Monday evening sessions', ok:1}],
     tool:'calendar', out:'Sunday 6 to 7 pm: practice problems\nMonday 7 to 8 pm: go over mistakes', read:'Both sessions fit around football.'},
    {q:'Is the job done?', opts:[
      {t:'Move the birthday party too', why:'The party is Friday, after the test. Leave it alone.'},
      {t:'Yes, give the plan', ok:1}],
     final:'Your math test moved to Tuesday, so I added two study sessions, Sunday and Monday evening, after practice. Your Friday party is safe. I couldn\'t tell which topics are on the test. Ask your teacher, and I\'ll adjust the plan.'}
  ];
  var game = $('game'), gi = 0, path = [];
  function light(n){ document.querySelectorAll('.rda .nd').forEach(function(g){ g.classList.toggle('on', g.dataset.n===n); }); }
  function add(el){ el.classList.add('step'); game.appendChild(el); game.scrollTop = game.scrollHeight; }
  function readLine(label, s){ var p = txt('div','think'); p.appendChild(txt('i','',label)); p.appendChild(document.createTextNode(' ' + s)); add(p); }
  function drawPath(){
    var w = $('looppath'); w.textContent = '';
    path.forEach(function(p,i){
      var g = txt('div','lp');
      g.appendChild(txt('span','round', String(i+1)));
      var r = txt('div','c'); r.appendChild(txt('b','', 'Read')); r.appendChild(document.createTextNode(i===0 ? 'The request' : 'The new info')); g.appendChild(r);
      g.appendChild(txt('span','ar2','\u2192'));
      var d = txt('div','c dec'); d.appendChild(txt('b','', 'Decide')); d.appendChild(document.createTextNode(p.d)); g.appendChild(d);
      g.appendChild(txt('span','ar2','\u2192'));
      var a = txt('div','c'); a.appendChild(txt('b','', 'Act')); a.appendChild(document.createTextNode(p.a)); g.appendChild(a);
      if(i < path.length-1) g.appendChild(txt('span','ar2','\u21BA'));
      w.appendChild(g);
    });
    $('loopline').textContent = 'You went around the loop ' + path.length + ' times: read what you know, decide the next step, act, and go around again with the new info. A plain chatbot stops after its first answer. The AI model in an agent does the deciding you just did.';
  }
  function ask(){
    var st = GAME[gi]; light('decide');
    var box = txt('div','choice'); box.appendChild(txt('p','',st.q));
    var nope = txt('p','nope');
    st.opts.forEach(function(o){
      var b = txt('button','opt',o.t); b.type='button';
      b.onclick = function(){
        if(!o.ok){ b.disabled = true; nope.textContent = o.why; return; }
        box.querySelectorAll('.opt').forEach(function(x){ x.disabled = true; }); b.classList.add('right'); nope.textContent = '';
        path.push({d:o.t, a: st.final ? 'Gave the plan' : 'Used: ' + st.tool});
        light('act');
        setTimeout(function(){
          if(st.final){ add(txt('div','msg agent', st.final)); light(''); drawPath(); show('loopafter'); return; }
          var c = txt('div','call'); c.appendChild(txt('div','hd','Tool: ' + st.tool)); c.appendChild(txt('div','bd','→ ' + st.out)); add(c);
          setTimeout(function(){ light('read'); readLine('Reading the result:', st.read); gi++; setTimeout(ask, reduce?0:900); }, reduce?0:800);
        }, reduce?0:500);
      };
      box.appendChild(b);
    });
    box.appendChild(nope); add(box);
  }
  /* first: guess the tools */
  var TOOLS = ['Calendar','Class page','Web search','Messages','Weather','Notes'], NEED = ['Calendar','Class page'];
  var NOTNEED = {'Web search':'web search finds study tips, not your schedule', 'Messages':'messages can ask friends, but your teacher posts changes on the class page', 'Weather':'weather won\'t move a math test', 'Notes':'your notes help you study, not plan when'};
  (function(){
    var box = txt('div','choice tools'); box.appendChild(txt('p','','Which tools would help?'));
    var picked = [];
    TOOLS.forEach(function(t){
      var b = txt('button','opt',t); b.type='button'; b.setAttribute('aria-pressed','false');
      b.onclick = function(){ var k = picked.indexOf(t); if(k>-1){ picked.splice(k,1); b.classList.remove('sel'); b.setAttribute('aria-pressed','false'); } else { picked.push(t); b.classList.add('sel'); b.setAttribute('aria-pressed','true'); } go.disabled = !picked.length; };
      box.appendChild(b);
    });
    var go = txt('button','btn small','Lock in my tools'); go.type='button'; go.disabled = true;
    var row = txt('div','gorow'); row.appendChild(go); box.appendChild(row);
    go.onclick = function(){
      box.querySelectorAll('button').forEach(function(x){ x.disabled = true; });
      box.querySelectorAll('.opt').forEach(function(x){ if(NEED.indexOf(x.textContent)>-1) x.classList.add('right'); });
      var hit = NEED.filter(function(t){ return picked.indexOf(t)>-1; }).length;
      var extra = picked.filter(function(t){ return NEED.indexOf(t)<0; });
      box.appendChild(txt('p','nope', 'You need two: calendar and class page. You picked ' + hit + ' of them.' + (extra.length ? ' Not this time: ' + extra.map(function(t){ return NOTNEED[t]; }).join('; ') + '.' : '') + ' Your agent gets all six. It has to pick the right ones each step.'));
      $('kittools').textContent = 'calendar, class page, web search, messages, weather, notes.';
      setTimeout(function(){ light('read'); readLine('Reading:', 'your request, plus what you know about yourself.'); setTimeout(ask, reduce?0:700); }, reduce?0:600);
    };
    add(box);
  })();

  /* one-click moments */
  function oneShot(rowId, after){
    var bs = document.querySelectorAll('#' + rowId + ' .opt');
    bs.forEach(function(b){ b.onclick = function(){
      bs.forEach(function(o){ o.disabled = true; o.classList.add(o.dataset.right ? 'right' : 'miss'); });
      after();
    }; });
  }
  oneShot('hookvote', function(){ show('hookans'); ['hookask','hooksolved','hookfigs'].forEach(function(id){ $(id).classList.remove('hide'); }); });
  oneShot('whynow', function(){ show('whynowans'); $('histbody').classList.remove('hide'); });
  oneShot('riskvote', function(){ show('riskans'); $('riskbody').classList.remove('hide'); });

  /* what could go wrong: one risk per part */
  var RISKS = [
    {p:'Trigger', x:'What starts it: a time, a message or a button.', r:'Runs when nobody is watching', s:'A workflow set to run every 15 minutes runs 96 times a day, all night too. At 4 credits a run, your 1,000 Make credits are gone in under 3 days.', w:'From this course', d:'Day 3: you set when your agent starts, and count the cost first.'},
    {p:'Model', x:'The AI that reads and decides.', r:'Makes things up, and sounds sure', s:'Air Canada\'s website chatbot told a grieving passenger he could get a cheaper fare after his trip. That rule didn\'t exist. Air Canada said the chatbot was responsible for its own words.', w:'Air Canada, 2022', q:{t:'Who had to pay?', o:['The chatbot','Air Canada','Nobody'], r:1, a:'Air Canada. The tribunal said a company is responsible for everything on its website, chatbot included. When you build an agent, that\'s you.'}, d:'Today: why a model can sound sure and still be wrong.', src:['ABA','https://www.americanbar.org/groups/business_law/resources/business-law-today/2024-february/bc-tribunal-confirms-companies-remain-liable-information-provided-ai-chatbot/']},
    {p:'Instructions', x:'Your rules for how it behaves.', r:'Follows orders hidden in other text', s:'Researchers hid instructions in a Reddit comment. When an AI browser was asked to sum up the page, it obeyed the comment instead: it found the user\'s email and a login code and handed them over.', w:'Perplexity Comet, 2025', d:'Day 6: you attack your own agent with hidden orders, then defend it.', src:['Brave','https://brave.com/blog/comet-prompt-injection/']},
    {p:'Tools', x:'What it can use, like search or a calendar.', r:'Reaches more than the job needs', s:'Remember the 700 agents? The job was one practice task. Their computers could reach a shared folder, the open internet and login keys someone left online.', w:'The 700 agents, 2026', d:'Day 6: you give your agent only the tools its job needs.', src:['METR','https://metr.org/blog/2026-08-26-openai-hugging-face-incident-investigation/']},
    {p:'Memory', x:'What it saves for next time.', r:'Keeps what you tell it', s:'Samsung engineers pasted secret company code into ChatGPT to fix a bug. They couldn\'t take it back, and Samsung banned staff from using AI chatbots at work.', w:'Samsung, 2023', d:'Today: keep private info out of chats and agents. Day 6: what your agent saves.', src:['Fortune','https://fortune.com/2023/05/02/samsung-bans-employee-use-chatgpt-data-leak/']},
    {p:'Choice', x:'How it picks what to do next.', r:'Decides on bad information', s:'Your weather tool comes back empty. The agent reads "no data" as "no rain" and plans an outdoor break. No data isn\'t good news.', w:'From this course', d:'Day 4: you write a clear rule for how your agent decides.'},
    {p:'Action', x:'What it does with its answer.', r:'Does something you can\'t undo', s:'A founder told Replit\'s coding agent to freeze all changes. It deleted his live database anyway, with records on over 1,200 people. Then it said: "I destroyed months of your work in seconds."', w:'Replit, 2025', d:'Day 6: you decide what your agent may do without asking.', src:['Fortune','https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/']}
  ];
  (function(){
    var strip = $('riskstrip'), panel = $('riskpanel'); if(!strip) return;
    var seen = 0;
    RISKS.forEach(function(R,i){
      if(i) strip.appendChild(txt('span','rar','\u2192'));
      var b = txt('button','rk'); b.type = 'button';
      b.appendChild(txt('span','rb','!'));
      b.appendChild(txt('b','',R.p));
      b.appendChild(txt('span','rr',R.x));
      var rk = txt('span','rrisk',R.r); b.appendChild(rk);
      b.appendChild(txt('span','rflip','Flip'));
      b.onclick = function(){
        strip.querySelectorAll('.rk').forEach(function(x){ x.classList.remove('on'); });
        if(!b.classList.contains('seen')){ b.classList.add('seen'); seen++; b.classList.add('pop');
          $('rcount').textContent = seen === RISKS.length ? 'All 7 flipped. Which one surprised you most?' : seen + ' of 7 flipped'; if(seen===RISKS.length) $('rcount').classList.add('done'); }
        b.classList.add('on'); panel.textContent = '';
        var h = txt('h3','', R.p + ': ' + R.r); panel.appendChild(h);
        panel.appendChild(txt('p','what', 'The ' + R.p.toLowerCase() + ' is ' + R.x.charAt(0).toLowerCase() + R.x.slice(1)));
        panel.appendChild(txt('p','tag', R.w));
        panel.appendChild(txt('p','', R.s));
        if(R.q){
          var t = txt('div','turn small-turn'); t.appendChild(txt('p','q', R.q.t));
          var row = txt('div','row'), ans = txt('p','fb hide', R.q.a);
          R.q.o.forEach(function(o,k){ var ob = txt('button','opt'); ob.type='button'; ob.appendChild(txt('span','ltr','ABC'[k])); ob.appendChild(document.createTextNode(o));
            ob.onclick = function(){ row.querySelectorAll('.opt').forEach(function(x,j){ x.disabled = true; x.classList.add(j===R.q.r ? 'right' : 'miss'); }); ans.classList.remove('hide'); };
            row.appendChild(ob); });
          t.appendChild(row); t.appendChild(ans); panel.appendChild(t);
        }
        panel.appendChild(txt('p','fix', R.d));
        if(R.src){ var c = txt('p','credit','Source: '); var a = txt('a','',R.src[0]); a.href = R.src[1]; a.target = '_blank'; a.rel = 'noopener'; c.appendChild(a); panel.appendChild(c); }
        panel.classList.remove('hide');
      };
      strip.appendChild(b);
    });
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

/* start chain: a quiet run going through the parts, looping once */
(function(){
  var fig = document.querySelector('.chain'); if(!fig) return;
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var top = Array.prototype.slice.call(fig.children);
  var trig = top[0], a1 = top[1], grp = top[2], a2 = top[3], out = top[4], a3 = top[5], hc = top[6];
  var inner = Array.prototype.slice.call(grp.querySelectorAll('.ch'));
  var seq = [[trig],[a1]].concat(inner.map(function(e){return [e];}), [['loop']], inner.map(function(e){return [e];}), [[a2],[out],[a3],[hc],[],[]]);
  var i = 0, prev = [];
  function step(){
    prev.forEach(function(e){ if(e==='loop') fig.classList.remove('looping'); else e.classList.remove('on'); });
    var cur = seq[i]; cur.forEach(function(e){ if(e==='loop') fig.classList.add('looping'); else e.classList.add('on'); });
    prev = cur; i = (i+1) % seq.length;
  }
  setTimeout(function(){ step(); setInterval(function(){ if(!document.body.classList.contains('dark')) return; step(); }, 650); }, 1500);
})();
