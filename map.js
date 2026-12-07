(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id){ return document.getElementById(id); }
  function pop(el){ if(reduce||!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  function reveal(el){ if(typeof el==='string') el=$(el); if(!el) return; el.classList.remove('hide'); pop(el);
    setTimeout(function(){ try{ el.scrollIntoView({behavior: reduce?'auto':'smooth', block:'nearest'}); }catch(e){} }, 50); }

  /* the pipeline sketch: six core parts, then two around it */
  var CORE = ['Trigger','Model','Instructions','Tools','Memory','Choice'], AROUND = ['Output','Human check'];
  function drawSketch(el){
    var h = CORE.map(function(p,i){ return (i?'<span class="ar" aria-hidden="true">&rarr;</span>':'') + '<span class="p" data-p="'+p+'">'+p+'</span>'; }).join('');
    h += '<span class="around">around it:</span>' + AROUND.map(function(p,i){ return (i?'<span class="ar" aria-hidden="true">&rarr;</span>':'') + '<span class="p" data-p="'+p+'">'+p+'</span>'; }).join('');
    el.innerHTML = h;
    el.setAttribute('role','img');
    el.setAttribute('aria-label','The parts of an agent: trigger, model, instructions, tools, memory and choice, with output and human check around it');
  }
  function setSketch(el, ink, lit){
    el.querySelectorAll('.p').forEach(function(b){
      var p = b.dataset.p;
      b.classList.toggle('lit', lit.indexOf(p)>-1);
      b.classList.toggle('ink', lit.indexOf(p)<0 && ink.indexOf(p)>-1);
    });
  }
  document.querySelectorAll('.sk').forEach(function(el){
    drawSketch(el);
    setSketch(el, (el.dataset.ink||'').split(',').filter(Boolean), (el.dataset.lit||'').split(',').filter(Boolean));
  });

  /* nav */
  var stops = [].slice.call(document.querySelectorAll('section.stop'));
  var pills = $('pills'), prog = $('prog'), cur = 0, onShow = {};
  stops.forEach(function(s,i){
    var b = document.createElement('button'); b.type='button'; b.dataset.go=i; b.textContent = s.dataset.name;
    pills.appendChild(b); prog.appendChild(document.createElement('i'));
  });
  function go(i, push){
    i = Math.max(0, Math.min(stops.length-1, i));
    stops[cur].classList.remove('on'); cur = i; stops[cur].classList.add('on');
    $('count').textContent = (cur+1) + ' / ' + stops.length;
    $('cname').textContent = stops[cur].dataset.name;
    pills.querySelectorAll('button').forEach(function(b,j){ if(j===cur) b.setAttribute('aria-current','step'); else b.removeAttribute('aria-current'); });
    prog.querySelectorAll('i').forEach(function(x,j){ x.className = j<cur ? 'done' : (j===cur ? 'now' : ''); });
    $('prev').disabled = cur===0; $('next').disabled = cur===stops.length-1;
    document.body.classList.toggle('dark', cur===0);
    window.scrollTo(0,0);
    if(push!==false){ try{ history.replaceState(null,'','#'+stops[cur].id); }catch(e){} }
    if(onShow[stops[cur].id]) onShow[stops[cur].id]();
  }
  document.addEventListener('click', function(e){ var t = e.target.closest('[data-go]'); if(t) go(+t.dataset.go); });
  $('prev').onclick = function(){ go(cur-1); };
  $('next').onclick = function(){ go(cur+1); };
  document.addEventListener('keydown', function(e){
    if(e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.target.tagName==='INPUT') return;
    if(e.key==='ArrowRight') go(cur+1);
    if(e.key==='ArrowLeft') go(cur-1);
  });

  /* history: which of these did you use? */
  var chips = document.querySelectorAll('.chip');
  chips.forEach(function(c){
    c.setAttribute('aria-pressed','false');
    c.onclick = function(){
      c.setAttribute('aria-pressed', c.getAttribute('aria-pressed')!=='true');
      var n = document.querySelectorAll('.chip[aria-pressed="true"]').length;
      $('tally').textContent = n ? (n===1 ? 'You tapped 1. That\'s AI you used this week.' : 'You tapped ' + n + '. That\'s ' + n + ' kinds of AI in one week.') : '';
    };
  });
  if($('nowbtn')) $('nowbtn').onclick = function(){
    this.classList.add('hide');
    var n = document.querySelector('.ev.now'); n.classList.add('shown');
    n.querySelector('.box').innerHTML = '<b>AI agents</b><br>AI that looks things up and takes steps on its own.';
    var ph = n.querySelector('.nowph'); if(ph){ ph.querySelector('span').remove(); ph.querySelector('img').classList.remove('hide'); }
    pop(n); reveal('afternow');
  };

  /* bar charts */
  function bars(id, data, opt){
    var box = $(id); if(!box) return;
    opt = opt||{};
    var max = opt.max || Math.max.apply(null, data.map(function(d){return d[2];}));
    box.style.gridTemplateColumns = 'repeat(' + data.length + ',minmax(0,1fr))';
    box.innerHTML = data.map(function(d,i){
      return '<div class="bcol' + (opt.hi===i?' hi':'') + '"><span class="bval">' + d[3] + '</span><span class="btrack"><span class="bfill" data-h="' + Math.max(opt.min||1.5, d[2]/max*100).toFixed(1) + '"></span></span><span class="blab"><b>' + d[1] + '</b>' + (d[0]?'<br>'+d[0]:'') + '</span></div>';
    }).join('') + (opt.line ? '<span class="hline" data-v="' + (opt.line[0]/max) + '"><em>' + opt.line[1] + '</em></span>' : '');
  }
  function grow(id){
    var box = $(id); if(!box) return;
    box.querySelectorAll('.hline').forEach(function(l){
      var tr = box.querySelector('.btrack');
      l.style.top = (tr.offsetTop + tr.offsetHeight*(1-parseFloat(l.dataset.v))) + 'px';
    });
    var f = box.querySelectorAll('.bfill');
    f.forEach(function(x){ x.style.height='0%'; });
    f.forEach(function(x,i){ setTimeout(function(){ x.style.height = x.dataset.h + '%'; }, reduce?0:150 + i*220); });
  }
  /* METR Time Horizon 1.1 (Jan 2026), 50% time horizon in minutes */
  bars('metrbars', [['GPT-4','Mar 2023',3.5,'3.5 min'],['Claude 3.7 Sonnet','Feb 2025',60,'1 hr'],['o3','Apr 2025',121,'2 hr'],['GPT-5','Aug 2025',214,'3.6 hr'],['Claude Opus 4.5','Nov 2025',320,'5.3 hr']], {hi:4});
  bars('usebars', [['first 5 days','Dec 2022',1,'1M'],['','Nov 2023',100,'100M'],['','Aug 2024',200,'200M'],['','Dec 2024',300,'300M'],['','Oct 2025',800,'800M'],['','Feb 2026',900,'900M'],['','Sep 2026',1200,'1.2B']]);
  bars('pcbars', [['GPT-4V','Apr 2024',12,'12%'],['Claude 3.5','Oct 2024',15,'15%'],['OpenAI CUA','Jan 2025',38,'38%'],['Sonnet 4.5','Sep 2025',61,'61%'],['Agent S','Dec 2025',73,'73%'],['Claude Fable 5','Jun 2026',85,'85%']], {max:100, line:[72,'People: 72%']});
  document.querySelectorAll('#metrguess .opt').forEach(function(b){
    b.onclick = function(){
      document.querySelectorAll('#metrguess .opt').forEach(function(o){ o.disabled = true; o.classList.add(o.dataset.right ? 'right' : 'miss'); });
      b.setAttribute('aria-pressed','true');
      reveal('metrchart'); grow('metrbars');
      setTimeout(function(){ reveal('metrafter'); }, reduce?0:1500);
    };
  });
  var more = $('morecharts');
  if(more) more.addEventListener('toggle', function(){ if(more.open){ grow('usebars'); grow('pcbars'); } });

  /* watch an agent */
  var SAID = {Trigger:'your message started it.', Tools:'it looked up real data.', Memory:'it used what it saved about you.', Choice:'it picked its next step from what it found.'};
  var PART = {user:'Trigger', think:'Choice', mem:'Memory', call:'Tools'};
  var RUNS = [
    {guess:['Look up air quality data','Search the news','Write to the council'], q:'Did our city\'s car-free day on Sunday actually clean the air? I\'m writing to the city council.', steps:[
      {k:'think', t:'I need real air data from the last 7 days.'},
      {k:'call', name:'get_air_quality', args:'city: "our city", past_days: 7', out:'Sunday: AQI 41\nWeek average: AQI 68'},
      {k:'think', t:'Sunday was much cleaner. Wind can clear the air too, so I\'ll check it before I give the car-free day the credit.'},
      {k:'call', name:'get_weather', args:'city: "our city", day: "Sunday"', out:'Wind: 38 km/h (week average: 12)'},
      {k:'agent', t:'<b>Cleaner, but not proven.</b> Sunday\'s air (AQI 41) was much cleaner than the week\'s average (68). It was also very windy, and wind clears the air. Ask the council to test it again on a calm day.<br><span class="small">Checked: 7 days of air quality, Sunday\'s wind.</span>'}
    ]},
    {guess:['Check what it saved about your school','Look up solar panel prices','Ask the principal'], q:'Would solar panels on our school roof pay for themselves? I\'m pitching it to our principal.', steps:[
      {k:'mem', t:'Saved from last week: your school\'s roof is about 400 m².'},
      {k:'call', name:'get_solar_potential', args:'place: "our school", roof: 400 m²', out:'About 72,000 kWh a year'},
      {k:'call', name:'get_electricity_price', args:'area: "our town"', out:'$0.20 per kWh'},
      {k:'think', t:'That saves about $14,400 a year. I still need the cost to install before I can say it pays off.'},
      {k:'call', name:'search_web', args:'"school solar install cost 400 m²"', out:'Typical quotes: $110,000 to $140,000'},
      {k:'agent', t:'<b>Likely yes, in about 8 to 10 years.</b> The roof could save about $14,400 a year, and panels usually last around 25 years. These are estimates, so get two real quotes before the pitch.<br><span class="small">Checked: sunlight, power price, install costs.</span>'}
    ]},
    {guess:['Check what it saved about you','Search for food banks','Look up Saturday\'s weather'], q:'Which food bank near me needs volunteers most this Saturday? I can do 3 hours.', steps:[
      {k:'mem', t:'Saved about you: 15 years old, no car, takes the bus.'},
      {k:'think', t:'You don\'t drive, so I\'ll look for food banks near a bus line.'},
      {k:'call', name:'find_places', args:'type: "food bank", near: bus line, within: 5 km', out:'Eastside Pantry, Hope Kitchen, Riverside Food Hub'},
      {k:'call', name:'get_volunteer_shifts', args:'places: all 3, day: "Saturday"', out:'Eastside: 0 of 6 spots open\nHope Kitchen: 5 of 8 open\nRiverside: 2 of 10 open'},
      {k:'think', t:'Hope Kitchen needs the most help. I\'ll check the shift fits 3 hours and your age.'},
      {k:'call', name:'get_shift_details', args:'place: "Hope Kitchen", day: "Saturday"', out:'9:00 to 12:00, sorting donations, ages 14 and up'},
      {k:'agent', t:'<b>Hope Kitchen.</b> It has 5 of 8 spots open, 9:00 to 12:00, sorting donations, and you\'re old enough. I can\'t see how reliable Saturday\'s buses are, and spots fill fast, so check the sign-up page and leave early.<br><span class="small">Checked: 3 food banks, Saturday shifts, shift details.</span>'}
    ]}
  ];
  var trace = $('trace'), timers = [];
  if(trace){
    var wsk = $('watchsk'), said = $('said');
    var qb = document.querySelectorAll('#qpick .opt');
    function render(s){
      var el = document.createElement('div'); el.className='step';
      if(s.k==='user'){ el.className='msg user step'; el.textContent = s.t; }
      if(s.k==='think'){ el.className='think step'; el.innerHTML = '<i>Thinking:</i> '; el.appendChild(document.createTextNode(s.t)); }
      if(s.k==='mem'){ el.className='mem step'; el.innerHTML = '<i>Memory:</i> '; el.appendChild(document.createTextNode(s.t)); }
      if(s.k==='call'){ el.className='call step'; el.innerHTML = '<div class="hd">Tool: ' + s.name + '</div><div class="bd">' + s.args + '\n&rarr; ' + s.out + '</div>'; }
      if(s.k==='agent'){ el.className='msg agent step'; el.innerHTML = s.t; }
      trace.appendChild(el); trace.scrollTop = trace.scrollHeight;
      var p = PART[s.k];
      if(p){
        if(used.indexOf(p)<0){ used.push(p); var li = document.createElement('li'); li.innerHTML = '<b>' + p + ':</b> ' + SAID[p]; said.appendChild(li); }
        setSketch(wsk, ['Model','Instructions'].concat(used), [p]);
      } else if(s.k==='agent'){ setSketch(wsk, ['Model','Instructions'].concat(used), []); }
    }
    var used = [];
    function run(n){
      timers.forEach(clearTimeout); timers=[]; used = []; said.innerHTML = '';
      var h = $('tracehint'); if(h) h.remove();
      [].slice.call(trace.querySelectorAll('.step')).forEach(function(x){ x.remove(); });
      setSketch(wsk, ['Model','Instructions'], []);
      qb.forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.run==n); });
      render({k:'user', t:RUNS[n].q});
      var g = document.createElement('div'); g.className = 'guessbox step';
      g.innerHTML = '<p>What will it do first? Pick one.</p>';
      var right = RUNS[n].guess[0], order = [RUNS[n].guess[1], RUNS[n].guess[0], RUNS[n].guess[2]];
      if(n===1) order = [RUNS[n].guess[1], RUNS[n].guess[2], RUNS[n].guess[0]];
      order.forEach(function(o,i){ var b = document.createElement('button'); b.type='button'; b.className='opt'; b.textContent = o; b.onclick = function(){
        g.querySelectorAll('.opt').forEach(function(x){ x.disabled = true; x.classList.add(x.textContent===right ? 'right' : 'miss'); });
        go2(); }; g.appendChild(b); });
      trace.appendChild(g); trace.scrollTop = trace.scrollHeight;
      function go2(){
        var steps = RUNS[n].steps, gap = reduce ? 0 : 1500;
        steps.forEach(function(s,i){ timers.push(setTimeout(function(){ render(s); }, 400 + i*gap)); });
        timers.push(setTimeout(function(){ var t = $('talk2'); if(t.classList.contains('hide')) reveal(t); }, 700 + steps.length*gap));
      }
    }
    qb.forEach(function(b){ b.setAttribute('aria-pressed','false'); b.onclick = function(){ run(+b.dataset.run); }; });
    $('ans2').onclick = function(){ this.classList.add('hide'); reveal('ans2box'); };
  }

  /* parts, one at a time (9-stop version) */
  if($('partbtn')){
    var pk = $('partsk'), pds = document.querySelectorAll('#partlist .pd, #aroundlist .pd'), pi = 0, shown = ['Model','Instructions'];
    $('partbtn').onclick = function(){
      if(pi < pds.length){ var d = pds[pi]; d.classList.add('in'); pop(d); shown.push(d.dataset.p); setSketch(pk, shown, [d.dataset.p]); pi++; }
      if(pi === 4) reveal('aroundlist');
      if(pi < pds.length) this.textContent = 'Next part'; else { this.classList.add('hide'); setSketch(pk, shown, []); }
    };
  }

  /* chatbot or agent */
  function U(id,w){ return 'https://images.unsplash.com/' + id + '?fm=jpg&q=70&w=' + (w||520) + '&auto=format&fit=crop'; }
  var ITEMS = [
    {img:'photo-1583875762487-5f8f7c718d14', alt:'Happy birthday balloons', t:'You ask an AI for a birthday poem for your friend. It writes one.', a:'chatbot', why:'You ask, it answers from what it learned, then it waits for you.'},
    {img:'photo-1562050344-f7ad946cee35', alt:'A long dinner table set with plates and candles', t:'"Find a cheap dinner for 6 on Friday." It checks three places, sees one is full, and books another after you say yes.', a:'agent', why:'It looked things up and chose its next step. Good agents ask before they book.'},
    {img:'photo-1534644107580-3a4dbd494a95', alt:'Someone writing with a pencil', t:'You paste in your essay and ask for feedback. It gives you three tips.', a:'chatbot', why:'One question, one answer. What you do next is up to you.'},
    {img:'photo-1794142449228-525c59015ac5', alt:'Soccer players on a wet field in the rain', t:'Every evening, it checks the forecast for your team\'s game. If rain is coming, it finds an indoor court and emails the coach.', a:'agent', why:'A clock starts it, it checks real data, and it decides what to do.'}
  ];
  if($('sortex')){
    var si = 0, right = 0, sb = document.querySelectorAll('#sortbtns .opt');
    function show(){
      $('sortn').textContent = (si+1) + ' of ' + ITEMS.length;
      $('sortex').textContent = ITEMS[si].t; pop($('sortex'));
      var im = $('sortimg'); if(im){ im.src = U(ITEMS[si].img); im.alt = ITEMS[si].alt; } $('sortfb').innerHTML='';
      $('sortnext').classList.add('hide');
      sb.forEach(function(b){ b.disabled=false; b.classList.remove('right','miss'); });
    }
    sb.forEach(function(b){
      b.onclick = function(){
        var it = ITEMS[si], ok = b.dataset.bin===it.a, last = si===ITEMS.length-1;
        sb.forEach(function(o){ o.disabled=true; o.classList.add(o.dataset.bin===it.a ? 'right' : 'miss'); });
        if(ok) right++;
        $('sortfb').innerHTML = '<b>' + (ok ? 'Yes. ' : 'It\'s ' + (it.a==='agent' ? 'an agent' : 'a chatbot') + '. ') + '</b>' + it.why + (last ? '<br><b>You got ' + right + ' of ' + ITEMS.length + '.</b>' : '');
        if(!last) $('sortnext').classList.remove('hide'); else reveal('sorttalk');
      };
    });
    $('sortnext').onclick = function(){ si++; show(); };
    $('sortans').onclick = function(){ this.classList.add('hide'); reveal('sortansbox'); reveal('theline'); };
    show();
  }

  /* going wrong: real stories */
  document.querySelectorAll('[data-next]').forEach(function(b){ b.onclick = function(){ b.classList.add('hide'); reveal('then'+b.dataset.next); }; });
  /* going wrong */
  if($('waysbtn')){
    $('waysbtn').onclick = function(){ this.classList.add('hide'); reveal('ways'); reveal('caserow'); };
    $('casebtn').onclick = function(){ $('caserow').classList.add('hide'); reveal('case'); };
    $('caseans').onclick = function(){ this.classList.add('hide'); reveal('caseansbox'); };
  }

  /* 8 days: each day adds a part */
  var DAYS = [
    ['Model','Instructions','Day 1: the model and its instructions. You build your first agent today.'],
    ['Tools','Day 2: tools, so it can look things up and do things.'],
    ['Trigger','Memory','Day 3: a trigger and memory, so it can start on its own and remember.'],
    ['Choice','Day 4: choice. You start your own agent, for a problem you pick.'],
    ['Output','Day 5: output, a page that shows what your agent found.'],
    ['Human check','Day 6: a human check, so someone checks it before anyone relies on it.'],
    ['Day 7: the whole agent. A partner tries to break it, and you fix it.'],
    ['Day 8: Demo Day. You tell your agent\'s story in 7 minutes, then take 5 minutes of questions.']
  ];
  var db = document.querySelectorAll('.dayb');
  if(db.length){
    var dsk = $('daysk');
    db.forEach(function(b,i){
      b.setAttribute('aria-pressed','false');
      b.onclick = function(){
        db.forEach(function(o,j){ o.setAttribute('aria-pressed', j===i); });
        var ink = [], lit = DAYS[i].slice(0,-1);
        for(var j=0;j<i;j++) ink = ink.concat(DAYS[j].slice(0,-1));
        if(i>=6){ ink = CORE.concat(AROUND); lit = []; }
        setSketch(dsk, ink, lit);
        $('dayline').textContent = DAYS[i][DAYS[i].length-1];
      };
    });
  }

  /* photos that can't load (e.g. in a preview) show their description instead */
  document.querySelectorAll('.flavor img').forEach(function(img){
    function swap(){ var d = document.createElement('div'); d.className='ph'; d.textContent = img.alt; img.replaceWith(d); }
    if(img.complete && img.naturalWidth===0 && img.src) swap(); else img.addEventListener('error', swap);
  });

  var start = stops.findIndex(function(s){ return '#'+s.id === location.hash; });
  go(start<0?0:start, false);
})();
