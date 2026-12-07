(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id){ return document.getElementById(id); }
  function show(el){ if(typeof el==='string') el=$(el); if(!el) return; el.classList.remove('hide');
    setTimeout(function(){ try{ el.scrollIntoView({behavior: reduce?'auto':'smooth', block:'nearest'}); }catch(e){} }, 50); }

  /* the pipeline sketch */
  var CORE = ['Trigger','Model','Instructions','Tools','Memory','Choice'], AROUND = ['Output','Human check'];
  document.querySelectorAll('.sk').forEach(function(el){
    var h = CORE.map(function(p,i){ return (i?'<span class="ar" aria-hidden="true">&rarr;</span>':'') + '<span class="p">'+p+'</span>'; }).join('');
    h += '<span class="around">around it:</span>' + AROUND.map(function(p,i){ return (i?'<span class="ar" aria-hidden="true">&rarr;</span>':'') + '<span class="p">'+p+'</span>'; }).join('');
    el.innerHTML = h; el.setAttribute('role','img');
    el.setAttribute('aria-label','The parts of an agent you will build: trigger, model, instructions, tools, memory and choice, with output and human check around it');
  });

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

  /* asking or handing off */
  var ITEMS = [
    {t:'You ask an AI to explain a chemistry question you\'re stuck on. It explains it.', a:'chatbot', why:'You asked, and it answered. What happens next is up to you.'},
    {t:'You paste in your notes and ask for 20 flashcards. You get 20 flashcards.', a:'chatbot', why:'It\'s still one request and one answer, even when the answer is long.'},
    {t:'"Plan my study week." It checks your calendar, sees your math test moved to Tuesday, and redoes the plan.', a:'agent', why:'It looked things up and changed the plan by itself.'},
    {t:'Every morning, it checks your gym\'s class list. If your favorite class is full, it books the next one and texts you.', a:'agent', why:'A clock starts it, and it decides what to book.'}
  ];
  var si = 0, sb = document.querySelectorAll('#sortbtns .opt');
  function card(){
    $('sortn').textContent = (si+1) + ' of ' + ITEMS.length;
    $('sortex').textContent = ITEMS[si].t; $('sortfb').innerHTML = '';
    $('sortnext').classList.add('hide');
    sb.forEach(function(b){ b.disabled=false; b.classList.remove('right','miss'); });
  }
  sb.forEach(function(b){
    b.onclick = function(){
      var it = ITEMS[si], ok = b.dataset.bin===it.a, last = si===ITEMS.length-1;
      sb.forEach(function(o){ o.disabled=true; o.classList.add(o.dataset.bin===it.a ? 'right' : 'miss'); });
      $('sortfb').innerHTML = '<b>' + (ok ? 'Yes. ' : 'It\'s ' + (it.a==='agent' ? 'an agent' : 'a chatbot') + '. ') + '</b>' + it.why;
      if(!last) $('sortnext').classList.remove('hide'); else show('theline');
    };
  });
  $('sortnext').onclick = function(){ si++; card(); };
  card();

  /* the loop */
  var RUN = [
    {k:'user', t:'Plan my study week. I\'ve got a math test coming up.'},
    {k:'mem', n:'mem', t:'You study best after 6 pm. You have football on Monday and Wednesday.'},
    {k:'think', n:'think', t:'I need the test date and your free evenings.'},
    {k:'tool', n:'tool', name:'read_calendar', args:'this week', out:'Math test: Thursday\nFootball: Monday and Wednesday, 4 to 6 pm'},
    {k:'look', n:'look', t:'Thursday gives you three evenings to study.'},
    {k:'think', n:'think', t:'Teachers sometimes move tests. I\'ll check the class page before I plan.'},
    {k:'tool', n:'tool', name:'check_class_page', args:'math', out:'Update: the test moved to Tuesday'},
    {k:'look', n:'look', t:'Only two evenings left now. I need to change the plan.'},
    {k:'tool', n:'tool', name:'add_to_calendar', args:'2 study sessions', out:'Sunday 6 to 7 pm: practice problems\nMonday 7 to 8 pm: go over mistakes'},
    {k:'agent', n:'done', t:'Your math test moved to Tuesday, so I added two study sessions on Sunday and Monday evening, around football. I couldn\'t tell which topics are on the test. Ask your teacher, and I\'ll adjust the plan.'}
  ];
  var trace = $('trace'), timers = [];
  function light(n){ document.querySelectorAll('.loopsvg .node').forEach(function(g){ g.classList.toggle('on', g.dataset.n===n); }); }
  function step(s){
    var el = document.createElement('div');
    if(s.k==='user'){ el.className='msg user step'; el.textContent = s.t; }
    if(s.k==='mem'){ el.className='mem step'; el.innerHTML = '<i>Memory:</i> '; el.appendChild(document.createTextNode(s.t)); }
    if(s.k==='think'){ el.className='think step'; el.innerHTML = '<i>Thinking:</i> '; el.appendChild(document.createTextNode(s.t)); }
    if(s.k==='look'){ el.className='step look'; el.innerHTML = '<i>Looking at the result:</i> '; el.appendChild(document.createTextNode(s.t)); }
    if(s.k==='tool'){ el.className='call step'; el.innerHTML = '<div class="hd">Tool: ' + s.name + '</div><div class="bd"></div>'; el.querySelector('.bd').textContent = s.args + '\n→ ' + s.out; }
    if(s.k==='agent'){ el.className='msg agent step'; el.textContent = s.t; }
    trace.appendChild(el); trace.scrollTop = trace.scrollHeight;
    light(s.n || '');
  }
  $('runbtn').onclick = function(){
    timers.forEach(clearTimeout); timers = [];
    var h = $('tracehint'); if(h) h.remove();
    [].slice.call(trace.querySelectorAll('.step')).forEach(function(x){ x.remove(); });
    this.textContent = 'Run it again ▶';
    var gap = reduce ? 0 : 1700;
    RUN.forEach(function(s,i){ timers.push(setTimeout(function(){ step(s); }, i*gap)); });
    timers.push(setTimeout(function(){ show('loopafter'); }, 600 + RUN.length*gap));
  };

  /* single-choice moments: guess, vote */
  function oneShot(rowId, after){
    var bs = document.querySelectorAll('#' + rowId + ' .opt');
    bs.forEach(function(b){
      b.onclick = function(){
        bs.forEach(function(o){ o.disabled = true; o.classList.add(o.dataset.right ? 'right' : 'miss'); });
        after();
      };
    });
  }
  oneShot('metrguess', function(){
    var n = $('nowstep'); n.classList.add('shown'); n.querySelector('.ph.q span').textContent = 'About 5 hours, and growing';
    show('metrchart');
  });
  oneShot('vote', function(){ show('voteans'); });

  go(Math.max(0, stops.findIndex(function(s){ return '#'+s.id === location.hash; })));
})();
