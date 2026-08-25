/* ====================================================================
   QA TYCOON — Місто якості
   Ізометрична навчальна гра-симулятор Manual QA (ISTQB CTFL, Registration).
   Vanilla JS, GitHub Pages ready.
   ==================================================================== */
(() => {
  'use strict';

  /* ---------- shortcuts ---------- */
  const $  = (id) => document.getElementById(id);
  const $$ = (s)  => [...document.querySelectorAll(s)];
  const SVGNS = 'http://www.w3.org/2000/svg';
  const SAVE_KEY = 'qa-tycoon-mist-v2';

  const svg = (tag, attrs = {}, kids = []) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    (Array.isArray(kids) ? kids : [kids]).forEach(c => c && e.appendChild(c));
    return e;
  };
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * f);
    const g = Math.round(((n >> 8) & 255) * f);
    const b = Math.round((n & 255) * f);
    return `rgb(${r},${g},${b})`;
  };
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

  /* ---------- isometric projection ---------- */
  const HW = 64, HH = 32;                 // half tile width / height
  const iso = (gx, gy) => ({ x: (gx - gy) * HW, y: (gx + gy) * HH });

  /* ---------- map data ---------- */
  const GW = 10, GH = 7;                   // ground grid
  const BUILDINGS = [
    { id:'poDock',           name:'PO Office',            gx:0.2, gy:0.2, fw:1.6, fh:1.6, h:70,  color:'#f2a65a' },
    { id:'requirementWall',  name:'Стіна вимог',          gx:2.5, gy:0.2, fw:1.6, fh:1.6, h:78,  color:'#9b8cf6' },
    { id:'testDataLab',      name:'Test Data Lab',        gx:4.8, gy:0.4, fw:1.6, fh:1.6, h:74,  color:'#43d1c0' },
    { id:'registrationGate', name:'Boundary Gate · 18–60',gx:6.9, gy:1.3, fw:1.4, fh:1.4, h:46,  color:'#e5654b', gate:true },
    { id:'quickshop',        name:'QuickShop · Registration', gx:8.5, gy:0.5, fw:1.7, fh:1.7, h:104, color:'#4aa3e0' },
    { id:'devBay',           name:'Developer Bay',        gx:6.6, gy:3.6, fw:1.6, fh:1.6, h:80,  color:'#5a7bf0' },
    { id:'retestHub',        name:'Retest Hub',           gx:4.4, gy:3.6, fw:1.6, fh:1.6, h:66,  color:'#37a05f' },
    { id:'regressionHub',    name:'Regression Hub',       gx:2.1, gy:3.2, fw:1.6, fh:1.6, h:72,  color:'#c9518f' },
    { id:'releaseGate',      name:'Release Gate',         gx:1.6, gy:5.2, fw:1.5, fh:1.5, h:60,  color:'#d9a441' },
    { id:'productionPlaza',  name:'Production',            gx:4.2, gy:5.4, fw:2.0, fh:1.7, h:56,  color:'#6fae3f' },
  ];
  const B = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
  const centerOf = (b) => iso(b.gx + b.fw / 2, b.gy + b.fh / 2);
  const ROAD = ['poDock','requirementWall','testDataLab','registrationGate','quickshop',
                'devBay','retestHub','regressionHub','releaseGate','productionPlaza'];

  /* ---------- phases ---------- */
  const PHASES = {
    intro:              { state:'NEW',                 target:'poDock',          step:1 },
    review:             { state:'REQUIREMENTS_REVIEW', target:'requirementWall', step:2 },
    lab:                { state:'TEST_DESIGN',         target:'testDataLab',     step:3 },
    readyToRun:         { state:'READY_FOR_QA',        target:'registrationGate',step:4 },
    bugDetected:        { state:'FAILED',              target:'quickshop',       step:4 },
    bugFiled:           { state:'BUG_REPORTED',        target:'devBay',          step:5 },
    fixing:             { state:'IN_DEVELOPMENT',      target:'devBay',          step:5 },
    readyForConfirmation:{state:'READY_FOR_RETEST',    target:'retestHub',       step:6 },
    regression:         { state:'REGRESSION',          target:'regressionHub',   step:7 },
    readyForRelease:    { state:'READY_FOR_RELEASE',   target:'releaseGate',     step:8 },
    production:         { state:'RELEASED',            target:'productionPlaza', step:8 },
  };
  const OBJ = {
    intro:{t:'Забрати feature у Product Owner', b:'Гра відбувається на карті. Клікни на будівлю <b>PO Office</b> (або жовтий контейнер біля неї), щоб забрати фічу «Registration» у QA-процес.'},
    review:{t:'Static testing: перевірити вимогу', b:'Клікни на <b>Стіну вимог</b>. Продукт ще не запускаємо — спершу читаємо requirement і позначаємо головний ризик (boundary 18–60).'},
    lab:{t:'Побудувати test data (EP + BVA)', b:'Клікни на <b>Test Data Lab</b>. Розклади віки по класах еквівалентності й обери representative users. Обов’язково візьми межі 17/18 і 60/61.'},
    readyToRun:{t:'Прогнати users через ворота', b:'Тест-кейс — це маршрут на карті. Клікни на <b>Boundary Gate</b> і уважно дивись, хто пройде, а хто ні.'},
    bugDetected:{t:'Зафіксувати observed failure', b:'Аномалія! Хтось пройшов, хоча не мав. Клікни на будівлю <b>QuickShop</b>, що блимає червоним, щоб оформити bug report.'},
    bugFiled:{t:'Передати defect розробнику', b:'Bug report готовий і їде до розробника. Клікни на <b>Developer Bay</b> — debugging робить Developer, не QA.'},
    fixing:{t:'Дочекатися build із фіксом', b:'Developer локалізує defect у validation. Зачекай — виправлений build повернеться на карту.'},
    readyForConfirmation:{t:'Confirmation testing', b:'Клікни на <b>Retest Hub</b>. Confirmation перевіряє САМЕ виправлений дефект (age 17), а не весь продукт.'},
    regression:{t:'Обрати regression scope', b:'Клікни на <b>Regression Hub</b> і на dependency map познач модулі, на які могла вплинути зміна age-валідації.'},
    readyForRelease:{t:'Прийняти release decision', b:'Клікни на <b>Release Gate</b>. Якщо coverage і ризик у нормі — випускаємо. Неповний scope = ризик incident.'},
    production:{t:'Спостерігати production', b:'QuickShop приймає реальних users. Наслідки твоїх рішень стають видимими.'},
  };

  const ages = [12, 17, 18, 25, 59, 60, 61, 90];
  const REQUIRED_REG = ['loginNode','profileNode','resetNode','authNode'];
  const DEP_NODES = [
    { id:'loginNode',   name:'Login',          x:130, y:60,  req:true },
    { id:'profileNode', name:'Profile',        x:390, y:60,  req:true },
    { id:'resetNode',   name:'Password Reset', x:120, y:240, req:true },
    { id:'authNode',    name:'Session / Auth', x:400, y:240, req:true },
    { id:'catalogNode', name:'Catalog',        x:260, y:20,  req:false },
  ];

  /* ---------- game state ---------- */
  const fresh = () => ({
    phase:'intro', verification:false, boundaryRisk:false,
    sorted:{}, selectedAge:null, representatives:[],
    observedBug:false, bugFiled:false, fixed:false, confirmation:false,
    regression:[], regressionRun:false, completed:false, muted:false,
    metrics:{ quality:72, risk:48, coverage:0, budget:100, reputation:64, xp:0, satisfaction:70, openBugs:0 },
    log:['PO: «Registration готова до QA. Правило: вік 18–60 включно».'],
  });
  let G = load();
  function load(){ try { return { ...fresh(), ...JSON.parse(localStorage.getItem(SAVE_KEY)) }; } catch { return fresh(); } }
  function save(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch {} }

  /* ---------- audio ---------- */
  let AC;
  function tone(freq=440, dur=0.08, type='sine'){
    if (G.muted) return;
    try{
      AC ||= new (window.AudioContext||window.webkitAudioContext)();
      const o=AC.createOscillator(), g=AC.createGain();
      o.type=type; o.frequency.value=freq;
      g.gain.setValueAtTime(0.05, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime+dur);
      o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime+dur);
    }catch{}
  }

  /* ==================================================================
     SCENE BUILDING (SVG)
     ================================================================== */
  const layerGround = $('layerGround'), layerRoads = $('layerRoads'),
        layerBuildings = $('layerBuildings'), layerFx = $('layerFx'),
        layerActors = $('layerActors');

  function buildGround(){
    const frag = document.createDocumentFragment();
    for (let gx=0; gx<GW; gx++) for (let gy=0; gy<GH; gy++){
      const a=iso(gx,gy), b=iso(gx+1,gy), c=iso(gx+1,gy+1), d=iso(gx,gy+1);
      const fill = (gx+gy)%2 ? '#a6dcc0' : '#9ed4b6';
      frag.appendChild(svg('polygon',{
        points:`${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y} ${d.x},${d.y}`,
        fill, stroke:'rgba(80,150,120,.22)', 'stroke-width':1
      }));
    }
    layerGround.appendChild(frag);
  }

  function buildRoads(){
    const pts = ROAD.map(id => centerOf(B[id]));
    const d = pts.map((p,i)=> (i?'L':'M')+p.x+' '+p.y).join(' ');
    layerRoads.appendChild(svg('path',{ d, fill:'none', stroke:'#e9e2cf', 'stroke-width':30,
      'stroke-linecap':'round','stroke-linejoin':'round', opacity:.9 }));
    layerRoads.appendChild(svg('path',{ d, fill:'none', stroke:'#c9bfa2', 'stroke-width':30,
      'stroke-linecap':'round','stroke-linejoin':'round', opacity:.35 }));
    layerRoads.appendChild(svg('path',{ d, fill:'none', stroke:'#fff', 'stroke-width':2.5,
      'stroke-linecap':'round','stroke-linejoin':'round', 'stroke-dasharray':'2 16', opacity:.7 }));
  }

  function buildingGroup(b){
    const A=iso(b.gx,b.gy), R=iso(b.gx+b.fw,b.gy), C=iso(b.gx+b.fw,b.gy+b.fh), D=iso(b.gx,b.gy+b.fh);
    const At={x:A.x,y:A.y-b.h}, Rt={x:R.x,y:R.y-b.h}, Ct={x:C.x,y:C.y-b.h}, Dt={x:D.x,y:D.y-b.h};
    const g = svg('g',{ class:'bld clickable', 'data-station':b.id });

    // shadow
    g.appendChild(svg('ellipse',{ cx:C.x, cy:C.y+6, rx:HW*b.fw*.72, ry:HH*b.fh*.62, class:'actor-shadow' }));
    // left face (dark)
    g.appendChild(svg('polygon',{ points:`${C.x},${C.y} ${D.x},${D.y} ${Dt.x},${Dt.y} ${Ct.x},${Ct.y}`, fill:shade(b.color,.62) }));
    // right face (mid)
    g.appendChild(svg('polygon',{ points:`${R.x},${R.y} ${C.x},${C.y} ${Ct.x},${Ct.y} ${Rt.x},${Rt.y}`, fill:shade(b.color,.8) }));
    // top face (light)
    g.appendChild(svg('polygon',{ points:`${At.x},${At.y} ${Rt.x},${Rt.y} ${Ct.x},${Ct.y} ${Dt.x},${Dt.y}`, fill:b.color, stroke:shade(b.color,1.12),'stroke-width':1 }));

    // windows on right face
    if (!b.gate){
      const rows = b.h > 90 ? 3 : 2;
      for (let r=0;r<rows;r++){
        const t = 0.28 + r*0.26;
        const wy = R.y - b.h*t;
        const p1={x:R.x+(C.x-R.x)*.28, y:wy+(C.y-R.y)*.28};
        const p2={x:R.x+(C.x-R.x)*.72, y:wy+(C.y-R.y)*.72};
        g.appendChild(svg('line',{ x1:p1.x,y1:p1.y-9, x2:p2.x,y2:p2.y-9,
          stroke:'rgba(255,255,255,.55)','stroke-width':7,'stroke-linecap':'round' }));
      }
    } else {
      // gate: scale marks on the top face
      g.appendChild(svg('rect',{ x:At.x-1, y:At.y-2, width:2, height:1 }));
    }

    // door on front-right
    const doorB={x:R.x*.5+C.x*.5, y:R.y*.5+C.y*.5};
    g.appendChild(svg('polygon',{
      points:`${doorB.x-8},${doorB.y-2} ${doorB.x+8},${doorB.y+2} ${doorB.x+8},${doorB.y-22} ${doorB.x-8},${doorB.y-26}`,
      fill:shade(b.color,.45)
    }));

    // floating label
    const lab = svg('g',{ class:'bld-label'+(b.h<60?' sub':'') });
    const cx=(At.x+Ct.x)/2, cy=Math.min(At.y,Rt.y,Dt.y)-16;
    const tw = b.name.length*7.6 + 18;
    lab.appendChild(svg('rect',{ x:cx-tw/2, y:cy-15, width:tw, height:22, rx:11 }));
    const t = svg('text',{ x:cx, y:cy, 'text-anchor':'middle' }); t.textContent=b.name;
    lab.appendChild(t);
    g.appendChild(lab);

    return g;
  }

  function buildBuildings(){
    // painter's algorithm: far (small gx+gy) first
    [...BUILDINGS].sort((a,b)=>(a.gx+a.gy)-(b.gx+b.gy))
      .forEach(b => layerBuildings.appendChild(buildingGroup(b)));
  }

  /* ---------- actors ---------- */
  function figure(color, scale=1){
    const g = svg('g',{});
    g.appendChild(svg('ellipse',{ cx:0, cy:2, rx:15*scale, ry:6*scale, class:'actor-shadow' }));
    g.appendChild(svg('path',{ d:`M ${-9*scale} 0 Q ${-11*scale} ${-26*scale} 0 ${-30*scale} Q ${11*scale} ${-26*scale} ${9*scale} 0 Z`, fill:color }));
    g.appendChild(svg('path',{ d:`M ${-9*scale} 0 Q ${-11*scale} ${-26*scale} 0 ${-30*scale} Q 0 ${-20*scale} 0 0 Z`, fill:shade(color,.78) }));
    g.appendChild(svg('circle',{ cx:0, cy:-38*scale, r:8*scale, fill:'#f4d3b0' }));
    g.appendChild(svg('path',{ d:`M ${-8*scale} ${-40*scale} A ${8*scale} ${8*scale} 0 0 1 ${8*scale} ${-40*scale} Z`, fill:shade(color,.7) }));
    return g;
  }
  function placeG(g, x, y, animate=true){
    g.style.transition = animate ? '' : 'none';
    g.style.transform = `translate(${x}px,${y}px)`;
    if (!animate) requestAnimationFrame(()=>{ g.style.transition=''; });
  }

  const actors = {};
  function buildActors(){
    const spec = [
      ['po','#f2a65a','poDock'], ['qa','#43d1c0','testDataLab'], ['dev','#5a7bf0','devBay']
    ];
    spec.forEach(([id,color,at])=>{
      const g = figure(color); g.classList.add('travel');
      const c = centerOf(B[at]);
      layerActors.appendChild(g);
      g.style.transform = `translate(${c.x-24}px,${c.y-6}px)`;
      actors[id]=g;
    });
    actors.po.classList.add('floaty');
  }
  function walkQA(stationId){
    const c = centerOf(B[stationId]);
    placeG(actors.qa, c.x+20, c.y-4);
  }

  /* ---------- fx: target ring + arrow ---------- */
  let ring, arrow;
  function buildFx(){
    ring = svg('ellipse',{ class:'target-ring', rx:HW*1.2, ry:HH*1.2 });
    arrow = svg('g',{ class:'target-arrow' });
    arrow.appendChild(svg('path',{ d:'M -14 -14 L 14 -14 L 0 8 Z', fill:'#ffb64a', stroke:'#fff','stroke-width':2 }));
    layerFx.appendChild(ring); layerFx.appendChild(arrow);
  }
  function pointTarget(stationId, on=true){
    if (!stationId){ ring.classList.remove('on'); arrow.classList.remove('on'); return; }
    const b=B[stationId], c=centerOf(b), topY=iso(b.gx,b.gy).y-b.h;
    ring.setAttribute('cx', c.x); ring.setAttribute('cy', c.y+4);
    arrow.style.transform = `translate(${c.x}px,${topY-34}px)`;
    ring.classList.toggle('on', on); arrow.classList.toggle('on', on);
  }

  /* ---------- entities (feature / bug / build) ---------- */
  function makeCrate(color, glyph){
    const g = svg('g',{ class:'travel' });
    g.appendChild(svg('ellipse',{ cx:0, cy:4, rx:16, ry:6, class:'actor-shadow' }));
    g.appendChild(svg('rect',{ x:-15, y:-30, width:30, height:30, rx:6, fill:color, stroke:'#fff','stroke-width':2 }));
    const t=svg('text',{ x:0, y:-9, 'text-anchor':'middle', fill:'#fff', font:'800 16px sans-serif' }); t.textContent=glyph;
    g.appendChild(t);
    return g;
  }
  let featureCrate, bugCrate;
  function buildEntities(){
    featureCrate = makeCrate('#ffb64a','F'); featureCrate.classList.add('clickable','floaty');
    featureCrate.style.cursor='pointer';
    const c = centerOf(B.poDock);
    featureCrate.style.transform = `translate(${c.x+30}px,${c.y-40}px)`;
    featureCrate.addEventListener('click', (e)=>{ e.stopPropagation(); if (G.phase==='intro') moveFeature(); });
    layerActors.appendChild(featureCrate);
  }
  function moveCrate(crate, stationId, dy=-40, dx=0){
    const c = centerOf(B[stationId]);
    crate.style.transform = `translate(${c.x+dx}px,${c.y+dy}px)`;
  }

  /* ==================================================================
     CAMERA
     ================================================================== */
  const cam = { base:null, cx:0, cy:0, zoom:1, tween:null };
  function fitCamera(){
    const bb = $('scene').getBBox();
    const P=44;
    cam.base = { x:bb.x-P, y:bb.y-P, w:bb.width+2*P, h:bb.height+2*P };
    cam.cx = cam.base.x + cam.base.w/2;
    cam.cy = cam.base.y + cam.base.h/2;
    applyCam(false);
  }
  function applyCam(animate=true){
    const w = cam.base.w/cam.zoom, h = cam.base.h/cam.zoom;
    const target = [cam.cx - w/2, cam.cy - h/2, w, h];
    if (!animate){ svg && $('map').setAttribute('viewBox', target.join(' ')); return; }
    const cur = ($('map').getAttribute('viewBox')||target.join(' ')).split(' ').map(Number);
    cancelAnimationFrame(cam.tween);
    const t0=performance.now(), dur=520;
    const step=(now)=>{
      const k = Math.min(1,(now-t0)/dur), e = 1-Math.pow(1-k,3);
      const vb = target.map((v,i)=> cur[i]+(v-cur[i])*e);
      $('map').setAttribute('viewBox', vb.join(' '));
      if (k<1) cam.tween=requestAnimationFrame(step);
    };
    cam.tween=requestAnimationFrame(step);
  }
  function focusTarget(){
    const b = B[PHASES[G.phase].target]; if (!b) return;
    const c = centerOf(b);
    cam.cx = c.x; cam.cy = c.y - b.h*0.4;
    cam.zoom = Math.max(cam.zoom, 1.18);
    applyCam(true);
  }

  /* ==================================================================
     RENDER (UI)
     ================================================================== */
  const METRICS = [
    ['quality','Quality','%','q'], ['risk','Risk','%','r'], ['coverage','Coverage','%','q'],
    ['budget','Budget','','n'], ['reputation','Trust','%','q'], ['xp','XP','','n']
  ];
  const barColor = { quality:'#57d089', coverage:'#43d1c0', reputation:'#5aa9f0', risk:'#ffbf47' };
  function renderMetrics(){
    $('metrics').innerHTML = METRICS.map(([k,lbl,suf])=>{
      const v = G.metrics[k];
      const cls = k==='risk' ? `metric risk${v>=60?' hot':''}` : (k==='quality'&&v>=75?'metric good':'metric');
      const bar = barColor[k] ? `<div class="bar"><i style="width:${Math.min(100,v)}%;background:${barColor[k]}"></i></div>` : '';
      return `<div class="${cls}"><span class="m-lbl">${lbl}</span><span class="m-val">${v}${suf}</span>${bar}</div>`;
    }).join('');
  }
  function renderSteps(){
    const done = {
      1:G.phase!=='intro', 2:G.verification&&G.boundaryRisk,
      3:G.representatives.length>0 && !['intro','review','lab'].includes(G.phase),
      4:G.observedBug, 5:G.fixed, 6:G.confirmation, 7:G.regressionRun, 8:G.completed
    };
    const labels = ['Забрати feature у PO','Verification + boundary risk','EP/BVA — test users',
      'Спостерегти failure','Bug report → developer fix','Confirmation testing',
      'Regression scope','Release → production'];
    const cur = PHASES[G.phase].step;
    $('steps').innerHTML = labels.map((t,i)=>{
      const n=i+1, isDone=done[n], isActive = n===cur && !isDone;
      return `<li class="${isDone?'done':''}${isActive?' active':''}"><span class="num">${isDone?'✓':n}</span>${t}</li>`;
    }).join('');
    $('stepChip').textContent = `Крок ${cur} / 8`;
  }
  function renderObjective(){
    const p=PHASES[G.phase], o=OBJ[G.phase];
    $('stateChip').textContent = p.state;
    $('objTitle').textContent = o.t;
    $('objBody').innerHTML = o.b;
  }
  function renderFeed(){
    $('feed').innerHTML = G.log.slice(0,8).map((m,i)=>{
      const cls = m.startsWith('!') ? 'bad' : m.startsWith('+') ? 'good' : '';
      const txt = m.replace(/^[!+]\s?/,'');
      return `<p class="feed-item ${i===0?'fresh':''} ${cls}">${txt}</p>`;
    }).join('');
  }
  function renderChain(){
    const stage = !G.observedBug ? 'error' : !G.fixed ? 'failure' : !G.confirmation ? 'defect' : 'rootCause';
    $$('#chain span').forEach(s=>s.classList.toggle('active', s.dataset.k===stage));
    const notes = {
      error:'Testing і Debugging — різні активності. QA аналізує test basis та провокує failure, а не шукає причину в коді.',
      failure:'<b>Failure</b> — система поводиться не так, як очікує вимога. QA побачив його через test execution.',
      defect:'Developer усуває <b>defect</b> у коді — це debugging. QA не «ремонтує код».',
      rootCause:'<b>Confirmation</b> перевіряє конкретний fix; <b>Regression</b> шукає adverse consequences у суміжних модулях.'
    };
    $('learnNote').innerHTML = notes[stage];
  }
  function renderBanner(){
    const map = {
      intro:'Клікни на PO Office (світиться) або на жовтий контейнер F, щоб почати.',
      review:'Static testing на Стіні вимог — продукт ще не запускаємо.',
      lab:'Відкрий Test Data Lab і збери BVA-потік (17/18/60/61).',
      readyToRun:'Клікни на Boundary Gate і дивись, хто пройде реєстрацію.',
      bugDetected:'АНОМАЛІЯ: клікни на червону будівлю QuickShop і зафіксуй баг.',
      bugFiled:'Клікни на Developer Bay — передай defect розробнику.',
      fixing:'Developer виправляє defect… зачекай build.',
      readyForConfirmation:'Клікни на Retest Hub для confirmation testing.',
      regression:'Клікни на Regression Hub і обери dependency scope.',
      readyForRelease:'Клікни на Release Gate, щоб прийняти рішення про реліз.',
      production:'Production-симуляція запущена.'
    };
    $('mapBannerText').textContent = map[G.phase] || '';
  }
  function highlightBuggy(){
    const g = $$(`[data-station="quickshop"]`)[0];
    if (g){ g.style.filter = G.phase==='bugDetected' ? 'drop-shadow(0 0 14px #ff3b2f)' : ''; }
  }
  function render(){
    renderMetrics(); renderSteps(); renderObjective(); renderFeed(); renderChain(); renderBanner();
    pointTarget(PHASES[G.phase].target, !['fixing','production'].includes(G.phase));
    featureCrate.style.display = G.phase==='intro' ? '' : 'none';
    highlightBuggy();
    walkQA(PHASES[G.phase].target);
    focusTarget();
  }

  /* ---------- log / metric helpers ---------- */
  function log(msg){ G.log.unshift(msg); G.log=G.log.slice(0,10); save(); renderFeed(); $('tickerText').textContent=msg.replace(/^[!+]\s?/,''); }
  function metric(ch){ for (const k in ch) G.metrics[k]=k==='xp'||k==='budget'||k==='openBugs'? Math.max(0,G.metrics[k]+ch[k]) : clamp(G.metrics[k]+ch[k]); save(); renderMetrics(); }
  function setPhase(p){ G.phase=p; save(); render(); }

  /* ==================================================================
     FLOW
     ================================================================== */
  function moveFeature(){
    tone(520);
    moveCrate(featureCrate,'requirementWall');
    metric({ coverage:4, risk:-3, xp:15 });
    log('QA забрав Registration з PO Office і поніс до Стіни вимог.');
    setTimeout(()=> setPhase('review'), 400);
  }

  /* ----- requirement review overlay ----- */
  function openReview(){ $('reqOverlay').classList.remove('hidden'); renderReview(); }
  function renderReview(){
    $('reqVerifyBtn').disabled = !G.boundaryRisk;
    $('reqVerifyBtn').textContent = G.boundaryRisk ? 'Поставити Verification і відправити в Test Data Lab →' : 'Спершу познач boundary risk у тексті';
  }
  function flagBoundary(){
    if (G.boundaryRisk) return;
    G.boundaryRisk=true; tone(740);
    metric({ coverage:10, risk:-9, xp:18 });
    log('+ BVA-ризик позначено: межі 17/18 та 60/61 — пріоритет.');
    $('reqFragAge').classList.add('flagged');
    renderReview();
  }
  function verifyAndSend(){
    if (!G.boundaryRisk) return;
    G.verification=true; tone(620);
    metric({ coverage:8, risk:-5, xp:12 });
    log('+ Verification: правило «18–60 включно» додано у test basis.');
    $('reqOverlay').classList.add('hidden');
    setPhase('lab');
    setTimeout(openLab, 250);
  }

  /* ----- EP / BVA lab ----- */
  function openLab(){ $('labOverlay').classList.remove('hidden'); renderLab(); }
  const cls = (age)=> age<18?'invalidLow':age<=60?'valid':'invalidHigh';
  function renderLab(){
    const pool = ages.filter(a=>!G.sorted[a]);
    $('agePool').innerHTML = pool.length
      ? pool.map(a=>`<button class="age-card ${G.selectedAge===a?'selected':''}" data-age="${a}">${a}</button>`).join('')
      : '<span style="color:var(--muted-2);font-size:13px;align-self:center">Усі картки розсортовано ✓</span>';
    [['invalidLow','binInvalidLow'],['valid','binValid'],['invalidHigh','binInvalidHigh']].forEach(([bin,el])=>{
      $(el).innerHTML = ages.filter(a=>G.sorted[a]===bin)
        .map(a=>`<span class="sorted-age ${cls(a)===bin?'':'wrong'}">${a}</span>`).join('');
    });
    const all = Object.keys(G.sorted).length===ages.length;
    const allRight = ages.every(a=>G.sorted[a]===cls(a));
    $('repBlock').classList.toggle('locked', !all);
    $('repHint').textContent = !all ? '(спершу розсортуй усі картки)'
      : !allRight ? '(є помилки у сортуванні — виправ вище)' : '(обери щонайменше 4, включно з межами)';
    $('repList').innerHTML = ages.map(a=>{
      const bnd=[17,18,60,61].includes(a);
      return `<button class="rep-card ${bnd?'boundary':''} ${G.representatives.includes(a)?'selected':''}" data-rep="${a}" ${all&&allRight?'':'disabled'}>${a}<small>${a<18||a>60?'invalid':'valid'}</small></button>`;
    }).join('');
    $('queueBtn').disabled = !(all && allRight && G.representatives.length>=4);
  }
  function sortAge(bin){
    if (G.selectedAge===null){ tone(180); return; }
    const a=G.selectedAge; G.sorted[a]=bin; G.selectedAge=null;
    if (cls(a)!==bin){ metric({ quality:-2, risk:3 }); tone(170); log(`! Age ${a} потрапив у неправильний partition. Перевір EP-межі.`); }
    else tone(470);
    save(); renderLab();
  }
  function queueUsers(){
    const bnd=[17,18,60,61].every(a=>G.representatives.includes(a));
    metric({ coverage:bnd?28:16, risk:bnd?-18:-5, xp:bnd?36:14 });
    log(bnd ? '+ Зібрано повний BVA-потік: 17,18,60,61 та ін. Users готові.'
           : '! Потік готовий, але не всі boundary values (17/18/60/61) у ньому.');
    tone(800);
    $('labOverlay').classList.add('hidden');
    setPhase('readyToRun');
    spawnQueue();
  }

  /* ----- test users on map ----- */
  function tUser(age, x, y){
    const color = age<18||age>60 ? '#e57373' : '#5fbf85';
    const g = figure(color, 0.62); g.classList.add('test-user');
    const t = svg('text',{ x:0, y:-52, 'text-anchor':'middle', fill:'#123', font:'800 13px sans-serif' }); t.textContent=age;
    g.appendChild(t);
    g.style.transition='none'; g.style.transform=`translate(${x}px,${y}px)`;
    layerActors.appendChild(g);
    requestAnimationFrame(()=>{ g.style.transition=''; });
    return g;
  }
  let queued=[];
  function clearUsers(){ queued.forEach(o=>o.g && o.g.remove()); queued=[]; }
  function spawnQueue(){
    clearUsers();
    const gate = centerOf(B.registrationGate);
    G.representatives.forEach((age,i)=>{
      const g = tUser(age, gate.x+120+i*8, gate.y+70+i*30);
      queued.push({g,age});
    });
  }
  function executeRun(){
    if (G.phase!=='readyToRun') return;
    tone(680,.12);
    log('Test users рухаються через Boundary Gate до QuickShop Registration…');
    const gate = centerOf(B.registrationGate);
    const shop = centerOf(B.quickshop);
    metric({ coverage:10, xp:20 });
    let anomaly=false;
    queued.forEach((u,i)=>{
      setTimeout(()=>{
        // walk to gate
        u.g.style.transform = `translate(${gate.x}px,${gate.y+8}px)`;
        setTimeout(()=>{
          const actualPass = u.age<=60;               // buggy build: no lower bound
          const shouldPass = u.age>=18 && u.age<=60;
          if (actualPass){
            u.g.style.transform = `translate(${shop.x-20}px,${shop.y+6}px)`;
            if (!shouldPass){ // anomaly! passed but must be blocked
              anomaly=true;
              u.g.querySelectorAll('path').forEach(p=>p.setAttribute('fill','#ff3b2f'));
              const bang=svg('text',{x:0,y:-66,'text-anchor':'middle',class:'tu-bang'});bang.textContent='!';
              u.g.appendChild(bang); tone(130,.2,'sawtooth');
            }
          } else {
            u.g.classList.add('tu-blocked');
            setTimeout(()=>{ u.g.style.transform=`translate(${gate.x+70}px,${gate.y+70}px)`; }, 260);
          }
        }, 700);
      }, i*560);
    });
    setTimeout(()=>{
      if (anomaly){
        G.observedBug=true; metric({ quality:4, risk:-12, xp:45 });
        log('! FAILURE: age 17 отримав успішну реєстрацію — це суперечить expected result.');
        setPhase('bugDetected');
      } else {
        metric({ risk:8, quality:-5 });
        log('! Прогін без observed failure. Але lower boundary могла лишитись неперевіреною.');
        setPhase('readyForRelease');
      }
    }, queued.length*560 + 1200);
  }

  /* ----- bug report ----- */
  function openBug(){ $('bugModal').classList.remove('hidden'); }
  function fileBug(e){
    e.preventDefault();
    const title=$('bugTitle').value.trim(), exp=$('bugExpected').value.trim();
    if (title.length<12 || exp.length<20){ log('! Bug report потребує зрозумілого Title та Expected Result.'); tone(160); return; }
    G.bugFiled=true; G.metrics.openBugs=1;
    metric({ coverage:8, risk:-8, xp:42 });
    $('bugModal').classList.add('hidden');
    tone(360);
    log('+ BUG-REG-001 відправлено: age 17 проходить Registration всупереч правилу 18–60.');
    clearUsers();
    if (bugCrate) bugCrate.remove();
    bugCrate = makeCrate('#ff6a5c','B');
    const shop=centerOf(B.quickshop);
    bugCrate.style.transition='none'; bugCrate.style.transform=`translate(${shop.x}px,${shop.y-46}px)`;
    layerActors.appendChild(bugCrate);
    requestAnimationFrame(()=>{ bugCrate.style.transition=''; moveCrate(bugCrate,'devBay',-46); });
    setPhase('bugFiled');
  }
  function fixDefect(){
    if (G.phase!=='bugFiled') return;
    setPhase('fixing'); tone(280);
    metric({ budget:-8 });
    log('Developer почав debugging: знайшов defect у lower-bound validation…');
    setTimeout(()=>{
      G.fixed=true; G.metrics.openBugs=0;
      metric({ quality:8, risk:-9, xp:26 });
      if (bugCrate){ bugCrate.remove(); bugCrate=null; }
      const b=makeCrate('#57d089','✓'); const dev=centerOf(B.devBay);
      b.style.transition='none'; b.style.transform=`translate(${dev.x}px,${dev.y-46}px)`;
      layerActors.appendChild(b);
      requestAnimationFrame(()=>{ b.style.transition=''; moveCrate(b,'retestHub',-46); });
      setTimeout(()=>b.remove(),2500);
      log('+ Build #118: defect fixed. Потрібне confirmation testing.');
      tone(880);
      setPhase('readyForConfirmation');
    }, 1700);
  }
  function confirmation(){
    if (G.phase!=='readyForConfirmation') return;
    tone(920);
    const gate=centerOf(B.registrationGate);
    const g=tUser(17, gate.x+90, gate.y+60); queued.push({g,age:17});
    setTimeout(()=>{ g.style.transform=`translate(${gate.x}px,${gate.y+8}px)`; },50);
    setTimeout(()=>{ g.classList.add('tu-blocked'); g.style.transform=`translate(${gate.x+60}px,${gate.y+64}px)`; },900);
    metric({ coverage:10, risk:-7, xp:35 });
    G.confirmation=true;
    log('+ Confirmation PASS: fixed build відхилив age 17. Дефект не відтворюється.');
    setTimeout(()=>{ clearUsers(); setPhase('regression'); openDep(); }, 1500);
  }

  /* ----- regression dependency map ----- */
  function openDep(){ $('depOverlay').classList.remove('hidden'); renderDep(); }
  function buildDepGraph(){
    const gsvg=$('depGraph'); gsvg.innerHTML='';
    const center={id:'center',name:'Age Validation',x:260,y:150};
    // links
    DEP_NODES.forEach(n=>{
      gsvg.appendChild(svg('line',{ 'data-link':n.id, class:'dep-link'+(n.req?' req':''),
        x1:center.x, y1:center.y, x2:n.x, y2:n.y }));
    });
    // center node
    const cg=svg('g',{ class:'dep-node center' });
    cg.appendChild(svg('rect',{ x:center.x-64,y:center.y-22,width:128,height:44,rx:10 }));
    const ct=svg('text',{x:center.x,y:center.y+5});ct.textContent=center.name;cg.appendChild(ct);
    gsvg.appendChild(cg);
    // module nodes
    DEP_NODES.forEach(n=>{
      const g=svg('g',{ class:'dep-node', 'data-dep':n.id });
      g.appendChild(svg('rect',{ x:n.x-58,y:n.y-20,width:116,height:40,rx:10 }));
      const t=svg('text',{x:n.x,y:n.y+5});t.textContent=n.name;g.appendChild(t);
      gsvg.appendChild(g);
    });
    gsvg.addEventListener('click', e=>{
      const node=e.target.closest('[data-dep]'); if(!node) return;
      toggleReg(node.dataset.dep);
    });
  }
  function toggleReg(id){
    const i=G.regression.indexOf(id);
    if (i>=0) G.regression.splice(i,1); else G.regression.push(id);
    tone(id==='catalogNode'?300:520);
    if (id==='catalogNode' && i<0) log('Catalog не залежить від age-валідації. Це зайвий regression scope.');
    save(); renderDep();
  }
  function renderDep(){
    DEP_NODES.forEach(n=>{
      const g=$('depGraph').querySelector(`[data-dep="${n.id}"]`);
      const link=$('depGraph').querySelector(`[data-link="${n.id}"]`);
      const sel=G.regression.includes(n.id);
      g.classList.toggle('selected', sel);
      link.classList.toggle('sel', sel);
    });
    $('runRegBtn').disabled = G.regression.length===0;
  }
  function runRegression(){
    if (G.phase!=='regression') return;
    const missing = REQUIRED_REG.filter(m=>!G.regression.includes(m));
    metric({ coverage:G.regression.length*4, xp:25 });
    if (missing.length){ metric({ risk:12, quality:-4 }); log(`! Regression виконано, але scope неповний: ${missing.length} залежні модулі без перевірки.`); tone(220); }
    else { metric({ risk:-18, quality:8, reputation:5, xp:55 }); log('+ Regression PASS: Login, Profile, Password Reset, Session/Auth стабільні.'); tone(980); }
    G.regressionRun=true;
    $('depOverlay').classList.add('hidden');
    // animate regression users
    const gate=centerOf(B.registrationGate), shop=centerOf(B.quickshop);
    [18,25,60].forEach((a,i)=>setTimeout(()=>{
      const g=tUser(a,gate.x+80+i*30,gate.y+60); queued.push({g,age:a});
      setTimeout(()=>g.style.transform=`translate(${shop.x-20}px,${shop.y+6}px)`,60);
    }, i*220));
    setTimeout(()=>{ clearUsers(); setPhase('readyForRelease'); }, 1400);
  }
  function release(){
    if (G.phase!=='readyForRelease') return;
    metric({ budget:-3, xp:22 });
    log('Реліз проходить Release Gate. Запускаємо live traffic у production…');
    setPhase('production');
    setTimeout(simulateProduction, 1000);
  }
  function simulateProduction(){
    clearUsers();
    const missedBug = !G.fixed || !G.observedBug;
    const missing = REQUIRED_REG.filter(m=>!G.regression.includes(m));
    const shop=centerOf(B.quickshop);
    const bad = missedBug || (G.regressionRun && missing.length);
    for (let i=0;i<6;i++){
      setTimeout(()=>{
        const g=figure(bad&&i===2?'#ff3b2f':'#4c7', 0.55); g.classList.add('test-user');
        g.style.transition='none'; g.style.transform=`translate(${shop.x+120+i*8}px,${shop.y+80+i*22}px)`;
        layerActors.appendChild(g); queued.push({g,age:0});
        requestAnimationFrame(()=>{ g.style.transition=''; g.style.transform=`translate(${shop.x-20+i*6}px,${shop.y+i*4}px)`; });
      }, i*160);
    }
    setTimeout(()=>{
      if (bad){
        metric({ quality:-24, reputation:-22, satisfaction:-28, risk:22, budget:-14 });
        log(missedBug ? '! PRODUCTION INCIDENT: неповнолітній користувач створив акаунт.'
                      : '! PRODUCTION INCIDENT: суміжний auth-flow зламався після зміни валідації.');
        showSummary(false, missedBug, missing);
      } else {
        metric({ quality:16, reputation:18, satisfaction:20, risk:-24, budget:8, xp:80 });
        G.completed=true; save();
        log('+ PRODUCTION HEALTHY: Registration працює за правилом, суміжні flows стабільні.');
        render();
        showSummary(true, false, []);
      }
    }, 1200);
  }

  /* ----- summary ----- */
  function showSummary(ok, missedBug, missing){
    $('sumEyebrow').textContent = ok ? 'Release success' : 'Production incident';
    $('sumTitle').textContent = ok ? 'Registration стабільно в production' : 'Реліз повернувся з incident';
    $('sumBody').innerHTML = ok
      ? 'Ти пройшов повний QA-loop на карті: verification вимоги, EP/BVA на межах, спостережений failure, bug report, confirmation та regression за dependency map.'
      : (missedBug
          ? 'У production пройшов користувач віком 17. Причина: <b>lower boundary не перевірили</b> або defect лишився невиправленим.'
          : `Regression scope пропустив <b>${missing.length}</b> залежні модулі. Confirmation НЕ замінює regression testing.`);
    $('sumGrid').innerHTML = [['Quality',G.metrics.quality],['Trust',G.metrics.reputation],
      ['Coverage',G.metrics.coverage+'%'],['XP',G.metrics.xp]]
      .map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('');
    $('sumLesson').innerHTML = ok
      ? '<b>ISTQB:</b> EP розділив віки на класи, BVA привів до 17/18/60/61, Confirmation перевірив exact fix, Regression оцінив adverse consequences у залежних модулях.'
      : '<b>ISTQB · Principle:</b> «Testing shows the presence of defects, not their absence». Відсутність observed failure не доводить, що дефектів немає — coverage і ризик керують release-рішенням.';
    $('sumPrimary').textContent = ok ? 'Зіграти ще раз' : 'Виправити рішення';
    $('sumSecondary').textContent = 'Закрити';
    $('sumPrimary').onclick = ()=>{ $('summaryModal').classList.add('hidden'); ok?restart():rollback(); };
    $('sumSecondary').onclick = ()=> $('summaryModal').classList.add('hidden');
    $('summaryModal').classList.remove('hidden');
    tone(ok?1040:110, .25, ok?'sine':'sawtooth');
  }
  function rollback(){
    G.completed=false; G.metrics.budget=Math.max(0,G.metrics.budget-8); G.metrics.risk=55;
    if (!G.fixed){ G.phase='lab'; G.representatives=[]; G.sorted={}; log('Rollback: повертаємось у Test Data Lab. Збери BVA-потік із age 17.'); render(); openLab(); }
    else { G.phase='regression'; G.regressionRun=false; log('Rollback: fix збережений, але треба завершити regression scope.'); render(); openDep(); }
    save();
  }
  function restart(){
    G=fresh(); save(); clearUsers();
    if (bugCrate){ bugCrate.remove(); bugCrate=null; }
    $('reqFragAge')?.classList.remove('flagged');
    moveCrate(featureCrate,'poDock',-40,30);
    $$('.overlay').forEach(o=>o.id!=='tutorial'&&o.classList.add('hidden'));
    render();
  }

  /* ==================================================================
     STATION CLICK ROUTING
     ================================================================== */
  function stationClick(id){
    const p=G.phase;
    if (id==='poDock' && p==='intro') return moveFeature();
    if (id==='requirementWall' && p==='review') return openReview();
    if (id==='testDataLab' && p==='lab') return openLab();
    if (id==='registrationGate' && p==='readyToRun') return executeRun();
    if (id==='quickshop' && p==='bugDetected') return openBug();
    if (id==='devBay' && p==='bugFiled') return fixDefect();
    if (id==='retestHub' && p==='readyForConfirmation') return confirmation();
    if (id==='regressionHub' && p==='regression') return openDep();
    if (id==='releaseGate' && p==='readyForRelease') return release();
    log('Ця будівля зараз не є наступним кроком. Орієнтуйся на підсвічену ціль зі стрілкою.');
    tone(150);
    focusTarget();
  }

  /* ==================================================================
     BIND
     ================================================================== */
  function bind(){
    layerBuildings.addEventListener('click', e=>{
      const g=e.target.closest('[data-station]'); if(g) stationClick(g.dataset.station);
    });
    // review overlay
    $('reqFragAge').addEventListener('click', flagBoundary);
    $('reqVerifyBtn').addEventListener('click', verifyAndSend);
    // lab
    $('agePool').addEventListener('click', e=>{ const b=e.target.closest('[data-age]'); if(!b) return; G.selectedAge=Number(b.dataset.age); save(); renderLab(); tone(420); });
    $$('.bin').forEach(b=> b.addEventListener('click', ()=> sortAge(b.dataset.bin)));
    $('repList').addEventListener('click', e=>{ const b=e.target.closest('[data-rep]'); if(!b||b.disabled) return; const a=Number(b.dataset.rep); const i=G.representatives.indexOf(a); i>=0?G.representatives.splice(i,1):G.representatives.push(a); save(); renderLab(); tone(510); });
    $('queueBtn').addEventListener('click', queueUsers);
    // bug modal
    $('bugForm').addEventListener('submit', fileBug);
    $$('#sevGroup button, #priGroup button').forEach(b=> b.addEventListener('click', ()=>{ [...b.parentElement.children].forEach(x=>x.classList.toggle('on',x===b)); tone(430); }));
    // dep
    $('runRegBtn').addEventListener('click', runRegression);
    // generic close buttons
    $$('[data-close]').forEach(b=> b.addEventListener('click', ()=> $(b.dataset.close).classList.add('hidden')));
    // hud
    $('btnRestart').addEventListener('click', ()=>{ if(confirm('Перезапустити місію з нуля?')) restart(); });
    $('btnSound').addEventListener('click', ()=>{ G.muted=!G.muted; $('btnSound').textContent=G.muted?'🔇':'🔊'; save(); });
    $('btnHelp').addEventListener('click', ()=> $('tutorial').classList.remove('hidden'));
    $('tutStart').addEventListener('click', ()=>{ $('tutorial').classList.add('hidden'); if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch{}} });
    $('objHintBtn').addEventListener('click', ()=>{ focusTarget(); pointTarget(PHASES[G.phase].target,true); tone(660); });
    $('btnFocus').addEventListener('click', focusTarget);
    $('btnZoomIn').addEventListener('click', ()=>{ cam.zoom=Math.min(2.2,cam.zoom+0.2); applyCam(); });
    $('btnZoomOut').addEventListener('click', ()=>{ cam.zoom=Math.max(0.7,cam.zoom-0.2); applyCam(); });
    // pan by drag
    let pan=null;
    $('map').addEventListener('pointerdown', e=>{ pan={x:e.clientX,y:e.clientY,cx:cam.cx,cy:cam.cy}; });
    window.addEventListener('pointerup', ()=> pan=null);
    window.addEventListener('pointermove', e=>{
      if(!pan) return;
      const r=$('map').getBoundingClientRect();
      const scale=(cam.base.w/cam.zoom)/r.width;
      cam.cx=pan.cx-(e.clientX-pan.x)*scale; cam.cy=pan.cy-(e.clientY-pan.y)*scale;
      applyCam(false);
    });
  }

  /* ==================================================================
     INIT
     ================================================================== */
  function init(){
    buildGround(); buildRoads(); buildBuildings(); buildFx(); buildActors(); buildEntities();
    buildDepGraph();
    fitCamera();
    bind();
    render();
    if (G.phase!=='intro') $('tutorial').classList.add('hidden');
    $('btnSound').textContent = G.muted?'🔇':'🔊';
  }
  init();
})();
