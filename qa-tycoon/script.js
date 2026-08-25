/* ====================================================================
   QA TYCOON — Місто якості · 2D кампанія
   7 рівнів у 3 блоках. ISTQB CTFL Ch.1–4. Vanilla JS, GitHub Pages ready.
   ==================================================================== */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const SVGNS = 'http://www.w3.org/2000/svg';
  const SAVE = 'qa-tycoon-2d-v1';
  const svg = (t, a = {}, k = []) => { const e = document.createElementNS(SVGNS, t); for (const n in a) e.setAttribute(n, a[n]); (Array.isArray(k) ? k : [k]).forEach(c => c && e.appendChild(c)); return e; };
  const el = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* -------------------- levels config -------------------- */
  const BLOCKS = [
    { title: 'Блок 1 · Основи тестування', sub: 'ISTQB Ch.1 — Fundamentals' },
    { title: 'Блок 2 · Техніки тест-дизайну', sub: 'ISTQB Ch.4 — Test Analysis & Design' },
    { title: 'Блок 3 · Повний цикл QA', sub: 'ISTQB Ch.1–4 — Capstone' },
  ];
  const LEVELS = [
    { id: 'chain', n: 1, block: 0, x: 180, y: 120, color: '#5aa9f0', title: 'Ланцюг дефекту', concept: 'Error · Defect · Failure · Root Cause',
      learn: ['Розрізняти причину, помилку людини, дефект у коді та збій у користувача', 'Правильний причинно-наслідковий порядок'] },
    { id: 'twins', n: 2, block: 0, x: 430, y: 120, color: '#5aa9f0', title: 'Testing vs Debugging', concept: 'Testing/Debugging · Verification/Validation',
      learn: ['Testing знаходить failure; Debugging шукає й виправляє причину', 'Verification = «за вимогами?», Validation = «для користувача?»'] },
    { id: 'ep', n: 3, block: 1, x: 160, y: 330, color: '#43d1c0', title: 'Equivalence Partitioning', concept: 'Класи еквівалентності',
      learn: ['Розбивати вхідні дані на класи (valid / invalid)', 'Один representative value покриває весь клас'] },
    { id: 'bva', n: 4, block: 1, x: 390, y: 330, color: '#43d1c0', title: 'Boundary Value Analysis', concept: 'Межові значення',
      learn: ['Дефекти люблять ховатися на межах діапазону', 'Тестуємо min-1, min, max, max+1'] },
    { id: 'decision', n: 5, block: 1, x: 620, y: 330, color: '#43d1c0', title: 'Decision Table', concept: 'Таблиця рішень',
      learn: ['Комбінації умов → різні дії системи', 'Кожне правило — окремий test case'] },
    { id: 'state', n: 6, block: 1, x: 840, y: 330, color: '#43d1c0', title: 'State Transition', concept: 'Діаграма станів + hidden bug',
      learn: ['Валідні та невалідні переходи станів', 'Прихований дефект: акаунт не блокується'] },
    { id: 'registration', n: 7, block: 2, x: 500, y: 545, color: '#ffb64a', big: true, title: 'Real QA Day: Registration', concept: 'Повний цикл QA',
      learn: ['Requirement → EP/BVA → bug → fix → confirmation → regression → release', 'Прийняти release decision і побачити наслідки в production'] },
  ];
  const LV = Object.fromEntries(LEVELS.map(l => [l.id, l]));
  const MAX_STARS = LEVELS.length * 3;

  /* -------------------- progress -------------------- */
  let P = load();
  function load() { try { return { stars: {}, muted: false, seenTut: false, ...JSON.parse(localStorage.getItem(SAVE)) }; } catch { return { stars: {}, muted: false, seenTut: false }; } }
  function save() { try { localStorage.setItem(SAVE, JSON.stringify(P)); } catch {} }
  const isUnlocked = (id) => { const i = LEVELS.findIndex(l => l.id === id); return i === 0 || (P.stars[LEVELS[i - 1].id] || 0) > 0; };
  const nextLevelId = () => { const l = LEVELS.find(l => isUnlocked(l.id) && !(P.stars[l.id] > 0)); return l ? l.id : null; };
  const totalStars = () => LEVELS.reduce((s, l) => s + (P.stars[l.id] || 0), 0);

  /* -------------------- audio -------------------- */
  let AC;
  function tone(f = 440, d = 0.08, type = 'sine') {
    if (P.muted) return;
    try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.05, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d); } catch {}
  }
  const good = () => tone(880, .12); const bad = () => tone(150, .18, 'sawtooth'); const click = () => tone(520, .05);

  /* -------------------- screen management -------------------- */
  function showScreen(name) {
    ['screenHome', 'screenLevel', 'screenCapstone'].forEach(s => $(s).classList.toggle('hidden', s !== 'screen' + name));
  }
  function starStr(k) { return '★★★☆☆☆'.slice(0, 0), Array.from({ length: 3 }, (_, i) => i < k ? '★' : '<span class="off">★</span>').join(''); }

  /* ==================================================================
     HOME — campaign map
     ================================================================== */
  function renderHome() {
    showScreen('Home');
    $('hudCenter').innerHTML = `<div class="hud-pill"><span class="star">★</span> ${totalStars()} / ${MAX_STARS}</div>`;
    buildMap(); renderPanel();
    if (!selectedId) selectLevel(nextLevelId() || 'chain', false);
  }

  function buildMap() {
    const m = $('campaignMap'); m.innerHTML = '';
    // defs arrow for nothing; lanes
    const lanes = [[20, 205, 'Блок 1 · Основи'], [225, 430, 'Блок 2 · Техніки тест-дизайну'], [450, 620, 'Блок 3 · Капстоун']];
    lanes.forEach(([y1, y2, label]) => {
      m.appendChild(svg('rect', { class: 'map-lane', x: 20, y: y1, width: 960, height: y2 - y1, rx: 18 }));
      const t = svg('text', { class: 'lane-label', x: 40, y: y1 + 26 }); t.textContent = label; m.appendChild(t);
    });
    // path
    const pts = LEVELS.map(l => `${l.x},${l.y}`);
    for (let i = 0; i < LEVELS.length - 1; i++) {
      const a = LEVELS[i], b = LEVELS[i + 1];
      const doneSeg = (P.stars[a.id] || 0) > 0;
      m.appendChild(svg('path', { class: 'map-path' + (doneSeg ? ' done' : ''), d: `M ${a.x} ${a.y} L ${b.x} ${b.y}` }));
    }
    const nextId = nextLevelId();
    LEVELS.forEach(l => {
      const unlocked = isUnlocked(l.id), stars = P.stars[l.id] || 0, done = stars > 0, r = l.big ? 42 : 34;
      const g = svg('g', { class: 'node' + (l.id === nextId ? ' next' : '') + (unlocked ? '' : ' locked'), 'data-level': l.id });
      g.appendChild(svg('circle', { class: 'halo', cx: l.x, cy: l.y, r: r + 6 }));
      g.appendChild(svg('circle', { class: 'disc', cx: l.x, cy: l.y, r, fill: unlocked ? l.color : '#33465a' }));
      if (unlocked) { const t = svg('text', { class: 'num', x: l.x, y: l.y }); t.textContent = l.n; g.appendChild(t); }
      else { const t = svg('text', { class: 'lock', x: l.x, y: l.y }); t.textContent = '🔒'; g.appendChild(t); }
      const cap = svg('text', { class: 'cap', x: l.x, y: l.y + r + 18 }); cap.textContent = l.title; g.appendChild(cap);
      if (done) { const st = svg('text', { class: 'stars', x: l.x, y: l.y - r - 10 }); st.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars); g.appendChild(st); }
      if (l.id === nextId) {
        g.appendChild(svg('path', { class: 'node-arrow', d: `M ${l.x - 12} ${l.y - r - 30} L ${l.x + 12} ${l.y - r - 30} L ${l.x} ${l.y - r - 14} Z` }));
        const tip = svg('text', { class: 'node-tip', x: l.x, y: l.y - r - 38 }); tip.textContent = 'ПОЧНИ ТУТ'; g.appendChild(tip);
      }
      m.appendChild(g);
    });
    m.onclick = (e) => { const n = e.target.closest('[data-level]'); if (!n) return; const id = n.dataset.level; if (!isUnlocked(id)) { bad(); flashLocked(); return; } click(); selectLevel(id, true); };
  }
  function flashLocked() { $('dcConcept').textContent = 'Цей рівень ще закрито. Пройди попередній рівень (хоча б на 1 ★), щоб відкрити.'; }

  let selectedId = null;
  function selectLevel(id, scroll) {
    selectedId = id; const l = LV[id];
    $$('.node').forEach(n => n.classList.toggle('sel', n.dataset.level === id));
    $('dcBlock').textContent = BLOCKS[l.block].title.split('·')[0].trim();
    $('dcTitle').textContent = `${l.n}. ${l.title}`;
    $('dcConcept').innerHTML = `<b style="color:var(--ink)">${l.concept}</b> · ${BLOCKS[l.block].sub}`;
    $('dcLearn').innerHTML = l.learn.map(t => `<div class="li">${t}</div>`).join('');
    const stars = P.stars[id] || 0;
    const btn = $('dcPlay');
    btn.disabled = false;
    btn.textContent = stars > 0 ? `Грати знову (${'★'.repeat(stars)}) →` : (l.id === 'registration' ? 'Почати Real QA Day →' : 'Почати рівень →');
    btn.onclick = () => startLevel(id);
    renderPanelSelection();
  }
  function renderPanel() {
    const c = $('blocks'); c.innerHTML = '';
    BLOCKS.forEach((b, bi) => {
      const g = el('div', 'block-group');
      g.appendChild(el('h3', null, b.title));
      g.appendChild(el('p', 'bg-sub', b.sub));
      const list = el('div', 'lvl-cards');
      LEVELS.filter(l => l.block === bi).forEach(l => {
        const unlocked = isUnlocked(l.id), stars = P.stars[l.id] || 0;
        const card = el('button', 'lvl-card' + (unlocked ? '' : ' locked') + (stars > 0 ? ' done' : '') + (l.id === selectedId ? ' selected' : ''));
        card.dataset.level = l.id;
        card.innerHTML = `<span class="lc-num">${stars > 0 ? '✓' : l.n}</span>
          <span class="lc-body"><span class="lc-title">${l.title}</span>
          <span class="lc-stars">${unlocked ? Array.from({ length: 3 }, (_, i) => i < stars ? '★' : '<span class="off">★</span>').join('') : 'закрито'}</span></span>
          ${unlocked ? '' : '<span class="lc-lock">🔒</span>'}`;
        if (unlocked) card.onclick = () => { click(); selectLevel(l.id, false); };
        else card.onclick = () => { bad(); flashLocked(); };
        list.appendChild(card);
      });
      g.appendChild(list); c.appendChild(g);
    });
    updateProgressBar();
  }
  function renderPanelSelection() { $$('.lvl-card').forEach(c => c.classList.toggle('selected', c.dataset.level === selectedId)); }
  function updateProgressBar() { $('starTotal').textContent = `${totalStars()} / ${MAX_STARS} ★`; $('progFill').style.width = `${totalStars() / MAX_STARS * 100}%`; }

  /* ==================================================================
     LEVEL RUNNER
     ================================================================== */
  function startLevel(id) {
    if (id === 'registration') return enterCapstone();
    const l = LV[id]; activeLevel = id;
    showScreen('Level');
    $('hudCenter').innerHTML = '';
    $('lvBlock').textContent = BLOCKS[l.block].title.split('·')[0].trim();
    $('lvTitle').textContent = l.title; $('lvConcept').textContent = l.concept;
    renderLvStars(P.stars[id] || 0);
    $('lvExplain').className = ''; $('lvExplain').innerHTML = 'Прочитай вступ і натисни «Почати».';
    $('lvActions').innerHTML = '';
    LEVEL_INTRO[id]();
  }
  let activeLevel = null;
  function renderLvStars(k) { $('lvStars').innerHTML = Array.from({ length: 3 }, (_, i) => i < k ? '★' : '<span class="off">★</span>').join(''); }
  function explain(html, kind = '') { $('lvExplain').className = kind; $('lvExplain').innerHTML = html; }
  function setActions(...btns) { const a = $('lvActions'); a.innerHTML = ''; btns.forEach(b => b && a.appendChild(b)); }
  function mkBtn(text, cls, fn) { const b = el('button', cls, text); b.onclick = fn; return b; }

  function finishLevel(id, stars, recap, lesson) {
    stars = Math.max(0, Math.min(3, stars));
    P.stars[id] = Math.max(P.stars[id] || 0, stars); save();
    good();
    $('resStars').innerHTML = Array.from({ length: 3 }, (_, i) => i < stars ? '★' : '<span class="off">★</span>').join('');
    $('resTitle').textContent = stars === 3 ? 'Відмінно! Рівень пройдено' : stars === 2 ? 'Добре! Рівень пройдено' : 'Рівень пройдено';
    $('resBody').innerHTML = recap;
    $('resLesson').innerHTML = `<b>ISTQB:</b> ${lesson}`;
    const nxt = LEVELS[LEVELS.findIndex(l => l.id === id) + 1];
    const nBtn = $('resNext');
    if (nxt) { nBtn.classList.remove('hidden'); nBtn.textContent = `Далі: ${nxt.title} →`; nBtn.onclick = () => { $('resultModal').classList.add('hidden'); startLevel(nxt.id); }; }
    else { nBtn.classList.add('hidden'); }
    $('resMap').onclick = () => { $('resultModal').classList.add('hidden'); renderHome(); };
    $('resultModal').classList.remove('hidden');
  }

  /* intro screen builder */
  function intro(id, diagramHTML, goals) {
    const l = LV[id];
    const host = $('levelBody');
    host.innerHTML = '';
    const wrap = el('div', 'lv-intro');
    wrap.innerHTML = `<span class="badge">${l.concept}</span><h3>Що ти вивчиш</h3>
      <p class="lead">${l.learn.join('. ')}.</p>
      <div class="intro-diagram">${diagramHTML}</div>
      <div class="intro-goals">${goals.map((g, i) => `<div class="g"><span class="ic">${i + 1}</span><span>${g}</span></div>`).join('')}</div>`;
    const start = mkBtn('Почати завдання →', 'cta', () => LEVEL_PLAY[id]());
    wrap.appendChild(start);
    host.appendChild(wrap);
    setActions();
  }

  /* -------------------- reusable card-sort round -------------------- */
  function cardSortRound({ instr, items, buckets, onDone }) {
    const host = $('levelBody'); host.innerHTML = '';
    host.appendChild(el('p', 'game-instr', instr));
    const pool = el('div', 'pool');
    const shuffled = shuffle(items);
    shuffled.forEach(it => { const c = el('button', 'pcard', it.text); c.dataset.id = it.id; pool.appendChild(c); });
    host.appendChild(pool);
    const bwrap = el('div', 'buckets ' + (buckets.length === 2 ? 'b2' : 'b3'));
    buckets.forEach(b => { const bk = el('div', 'bucket'); bk.dataset.bucket = b.id; bk.innerHTML = `<h4>${b.title}</h4><span class="bk-sub">${b.sub || ''}</span><div class="items"></div>`; bwrap.appendChild(bk); });
    host.appendChild(bwrap);

    let sel = null, placed = 0, correct = 0;
    pool.onclick = e => { const c = e.target.closest('.pcard'); if (!c || c.classList.contains('placed')) return; click(); sel = c; $$('.pcard').forEach(x => x.classList.toggle('selected', x === c)); $$('.bucket').forEach(x => x.classList.add('hot')); };
    bwrap.onclick = e => {
      const bk = e.target.closest('.bucket'); if (!bk || !sel) return;
      const item = items.find(i => i.id === sel.dataset.id);
      const ok = item.cat === bk.dataset.bucket;
      const chip = el('div', 'chip-item ' + (ok ? 'ok' : 'no'), `<span>${item.text}</span><span class="mk">${ok ? '✓' : '✕'}</span>`);
      bk.querySelector('.items').appendChild(chip);
      sel.classList.add('placed'); sel.classList.remove('selected'); sel = null;
      $$('.bucket').forEach(x => x.classList.remove('hot'));
      if (ok) { correct++; good(); } else bad();
      placed++;
      if (placed === items.length) { $$('.pcard').forEach(x => x.classList.add('placed')); onDone(correct, items.length); }
    };
  }

  /* ==================================================================
     LEVEL 1 — Defect chain
     ================================================================== */
  const LEVEL_INTRO = {}, LEVEL_PLAY = {};
  LEVEL_INTRO.chain = () => intro('chain',
    `<div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;font-weight:800;font-size:13px">
       <span style="padding:8px 12px;border-radius:10px;background:rgba(155,140,246,.18);color:#c9c0fb">Root Cause</span><span style="color:var(--muted-2)">→</span>
       <span style="padding:8px 12px;border-radius:10px;background:rgba(90,169,240,.18);color:#bcd8f7">Error</span><span style="color:var(--muted-2)">→</span>
       <span style="padding:8px 12px;border-radius:10px;background:rgba(255,191,71,.18);color:#ffe0a3">Defect</span><span style="color:var(--muted-2)">→</span>
       <span style="padding:8px 12px;border-radius:10px;background:rgba(255,106,92,.18);color:#ffcabf">Failure</span>
     </div>
     <p style="text-align:center;color:var(--muted);font-size:12.5px;margin-top:12px">Одна причина запускає ланцюг, що завершується збоєм у користувача.</p>`,
    ['Прочитай 4 події історії реєстрації', 'Постав кожну подію у правильну клітинку ланцюга', 'Правильний порядок: Root Cause → Error → Defect → Failure']
  );
  LEVEL_PLAY.chain = () => {
    const slots = [
      { k: 'rootCause', lbl: 'Root Cause', en: 'першопричина', text: 'Product Owner нечітко сформулював вимогу про вік' },
      { k: 'error', lbl: 'Error', en: 'помилка людини', text: 'Розробник неправильно зрозумів умову й припустився помилки' },
      { k: 'defect', lbl: 'Defect', en: 'дефект у коді', text: 'У коді зʼявилась неправильна перевірка віку (баг)' },
      { k: 'failure', lbl: 'Failure', en: 'збій', text: 'Користувач 17 років побачив успішну реєстрацію' },
    ];
    const host = $('levelBody'); host.innerHTML = '';
    host.appendChild(el('p', 'game-instr', 'Обери <b>картку-подію</b>, потім клітинку, куди вона підходить за визначенням. Клітинки вже стоять у правильному причинно-наслідковому порядку.'));
    const row = el('div', 'slot-row');
    slots.forEach((s, i) => {
      const slot = el('div', 'slot'); slot.dataset.k = s.k;
      slot.innerHTML = `<span class="slot-lbl">${i + 1}. ${s.lbl}</span><span class="slot-en">${s.en}</span><div class="drop">перетягни подію сюди</div>`;
      row.appendChild(slot);
      if (i < slots.length - 1) row.appendChild(el('div', 'slot-arrow', '→'));
    });
    host.appendChild(row);
    const pool = el('div', 'pool');
    shuffle(slots).forEach(s => { const c = el('button', 'pcard', s.text); c.dataset.k = s.k; pool.appendChild(c); });
    host.appendChild(pool);
    explain('Підказка: <b>Root Cause</b> — глибинна причина (нечітка вимога). <b>Error</b> — помилка людини. <b>Defect</b> — її наслідок у коді. <b>Failure</b> — те, що бачить користувач.');

    let sel = null, done = 0, mistakes = 0;
    pool.onclick = e => { const c = e.target.closest('.pcard'); if (!c || c.classList.contains('placed')) return; click(); sel = c; $$('.pcard').forEach(x => x.classList.toggle('selected', x === c)); };
    row.onclick = e => {
      const slot = e.target.closest('.slot'); if (!slot || !sel || slot.classList.contains('filled')) return;
      if (slot.dataset.k === sel.dataset.k) {
        slot.classList.add('filled'); slot.querySelector('.drop').textContent = sel.textContent;
        sel.classList.add('placed'); sel.classList.remove('selected'); sel = null; done++; good();
        if (done === slots.length) {
          const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
          explain('Ланцюг зібрано правильно! ✅', 'good');
          finishLevel('chain', stars,
            `Ти відновив ланцюг <b>Root Cause → Error → Defect → Failure</b> за ${mistakes} помилок.`,
            'Тестувальник спостерігає <b>Failure</b>, фіксує <b>Defect</b>, а команда усуває <b>Root Cause</b>, щоб дефект не повторювався.');
        }
      } else { mistakes++; bad(); slot.classList.add('shake'); setTimeout(() => slot.classList.remove('shake'), 400); explain('Не сюди. Подумай, що є причиною, а що — наслідком. ' + (mistakes > 1 ? 'Спробуй ще.' : ''), 'bad'); }
    };
  };

  /* ==================================================================
     LEVEL 2 — Testing vs Debugging + Verification vs Validation
     ================================================================== */
  LEVEL_INTRO.twins = () => intro('twins',
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;font-size:12.5px">
       <div style="background:rgba(90,169,240,.1);border:1px solid rgba(90,169,240,.3);border-radius:10px;padding:12px"><b style="color:#bcd8f7">Testing</b><br>знаходить та спостерігає failure</div>
       <div style="background:rgba(255,182,74,.1);border:1px solid rgba(255,182,74,.3);border-radius:10px;padding:12px"><b style="color:#ffe0a3">Debugging</b><br>шукає причину в коді й виправляє</div>
     </div>`,
    ['Раунд 1: розсортуй дії між Testing та Debugging', 'Раунд 2: розсортуй перевірки між Verification та Validation', 'Verification = «зробили за вимогами?», Validation = «вирішили потребу?»']
  );
  LEVEL_PLAY.twins = () => {
    let round1Correct = 0;
    cardSortRound({
      instr: 'Раунд 1/2. Хто це робить: <b>Testing</b> (QA) чи <b>Debugging</b> (Developer)?',
      buckets: [{ id: 'testing', title: '🔍 Testing', sub: 'активність QA' }, { id: 'debugging', title: '🛠 Debugging', sub: 'активність Developer' }],
      items: [
        { id: 't1', text: 'Виконати test cases і зафіксувати результат', cat: 'testing' },
        { id: 't2', text: 'Порівняти Expected та Actual Result', cat: 'testing' },
        { id: 't3', text: 'Спровокувати й спостерегти failure', cat: 'testing' },
        { id: 'd1', text: 'Локалізувати рядок коду, що спричинив дефект', cat: 'debugging' },
        { id: 'd2', text: 'Виправити дефект і перевірити фікс покроково', cat: 'debugging' },
        { id: 'd3', text: 'Поставити breakpoint і пройтись дебагером', cat: 'debugging' },
      ],
      onDone: (c) => {
        round1Correct = c;
        explain(`Раунд 1: ${c}/6 правильно. Далі — Verification vs Validation.`, c >= 5 ? 'good' : '');
        setActions(mkBtn('Раунд 2 →', 'cta', round2));
      }
    });
    function round2() {
      cardSortRound({
        instr: 'Раунд 2/2. Це <b>Verification</b> (чи за вимогами?) чи <b>Validation</b> (чи для користувача?)',
        buckets: [{ id: 'verification', title: '📐 Verification', sub: 'відповідає вимогам?' }, { id: 'validation', title: '🙂 Validation', sub: 'вирішує потребу користувача?' }],
        items: [
          { id: 'v1', text: 'Review документа вимог на відповідність стандарту', cat: 'verification' },
          { id: 'v2', text: 'Перевірка, що функція реалізована як у специфікації', cat: 'verification' },
          { id: 'w1', text: 'Демонстрація продукту реальному користувачу', cat: 'validation' },
          { id: 'w2', text: 'Перевірка, що продукт реально вирішує потребу клієнта', cat: 'validation' },
        ],
        onDone: (c) => {
          const total = round1Correct + c;
          const stars = total >= 9 ? 3 : total >= 7 ? 2 : 1;
          explain(`Раунд 2: ${c}/4. Разом ${total}/10.`, c >= 3 ? 'good' : '');
          finishLevel('twins', stars,
            `Правильних відповідей: <b>${total} / 10</b>.`,
            '<b>Testing ≠ Debugging</b>: QA знаходить failure, Developer шукає й виправляє defect. <b>Verification</b> — «чи зробили правильно за вимогами», <b>Validation</b> — «чи зробили правильну річ для користувача».');
        }
      });
      setActions();
    }
  };

  /* ==================================================================
     LEVEL 3 — Equivalence Partitioning
     ================================================================== */
  const EP_AGES = [12, 17, 18, 25, 59, 60, 61, 90];
  const epClass = a => a < 18 ? 'invalidLow' : a <= 60 ? 'valid' : 'invalidHigh';
  LEVEL_INTRO.ep = () => intro('ep',
    `<div style="font-size:12.5px;color:var(--muted)">Правило реєстрації: вік <b style="color:var(--ink)">18–60 включно</b>. Замість перевірки всіх можливих чисел ми ділимо їх на <b style="color:var(--ink)">класи еквівалентності</b> — усередині класу поведінка однакова.</div>
     <div style="display:flex;gap:8px;justify-content:center;margin-top:14px;font-weight:800;font-size:12px">
       <span style="padding:8px 12px;border-radius:10px;background:rgba(255,106,92,.15);color:#ffcabf">&lt;18 invalid</span>
       <span style="padding:8px 12px;border-radius:10px;background:rgba(87,208,137,.15);color:#c6f2d8">18–60 valid</span>
       <span style="padding:8px 12px;border-radius:10px;background:rgba(255,106,92,.15);color:#ffcabf">&gt;60 invalid</span>
     </div>`,
    ['Розклади 8 значень віку по трьох класах', 'Обери 1 representative value з кожного класу', 'Один representative покриває весь клас — не треба тестувати всі числа']
  );
  LEVEL_PLAY.ep = () => {
    const host = $('levelBody'); host.innerHTML = '';
    host.appendChild(el('p', 'game-instr', 'Крок 1. Обери картку віку, потім клас, куди вона належить (правило: <b>18–60 valid</b>).'));
    const pool = el('div', 'lab-pool'); host.appendChild(pool);
    const bins = el('div', 'lab-bins');
    [['invalidLow', 'Invalid (низ)', '< 18'], ['valid', 'Valid', '18 – 60'], ['invalidHigh', 'Invalid (верх)', '> 60']].forEach(([id, t, r]) => {
      const b = el('button', 'bin' + (id === 'valid' ? ' valid' : '')); b.dataset.bin = id;
      b.innerHTML = `<span class="bin-title">${t}</span><span class="bin-range">${r}</span><div class="bin-cards"></div>`;
      bins.appendChild(b);
    });
    host.appendChild(bins);
    const repWrap = el('div'); host.appendChild(repWrap);
    explain('Крок 1: розсортуй усі 8 карток. Далі оберемо representatives.');

    const sorted = {}; let selAge = null;
    const drawPool = () => {
      const avail = EP_AGES.filter(a => !(a in sorted));
      pool.innerHTML = avail.length ? '' : '<span style="color:var(--muted-2);font-size:13px;align-self:center">Усі картки розсортовано ✓</span>';
      avail.forEach(a => { const c = el('button', 'age-card' + (selAge === a ? ' selected' : ''), a); c.dataset.age = a; pool.appendChild(c); });
      ['invalidLow', 'valid', 'invalidHigh'].forEach(bin => {
        const cont = bins.querySelector(`[data-bin="${bin}"] .bin-cards`); cont.innerHTML = '';
        EP_AGES.filter(a => sorted[a] === bin).forEach(a => cont.appendChild(el('span', 'sorted-age' + (epClass(a) === bin ? '' : ' wrong'), a)));
      });
    };
    let mistakes = 0;
    pool.onclick = e => { const c = e.target.closest('[data-age]'); if (!c) return; click(); selAge = +c.dataset.age; drawPool(); };
    bins.onclick = e => {
      const b = e.target.closest('[data-bin]'); if (!b || selAge == null) return;
      const a = selAge; sorted[a] = b.dataset.bin; selAge = null;
      if (epClass(a) !== b.dataset.bin) { mistakes++; bad(); explain(`Age ${a} у неправильному класі. Правило: 18–60 valid.`, 'bad'); } else good();
      drawPool();
      if (Object.keys(sorted).length === EP_AGES.length) reps();
    };
    drawPool();

    function reps() {
      explain('Крок 2: обери <b>один representative value</b> з кожного класу. Ідея EP: одне значення представляє весь клас.', 'good');
      repWrap.innerHTML = `<p class="card-eyebrow" style="margin-top:10px">Крок 2 · Representative values</p>
        <div class="rep-radios">
          ${[['invalidLow', 'Invalid (низ)'], ['valid', 'Valid'], ['invalidHigh', 'Invalid (верх)']].map(([bin, t]) => `
            <div class="rep-col"><h5>${t}</h5>${EP_AGES.filter(a => epClass(a) === bin).map(a => `<label class="rep-opt"><input type="radio" name="${bin}" value="${a}"> ${a}</label>`).join('')}</div>`).join('')}
        </div>`;
      const chk = mkBtn('Перевірити вибір', 'cta', () => {
        const picks = ['invalidLow', 'valid', 'invalidHigh'].map(b => repWrap.querySelector(`input[name="${b}"]:checked`));
        if (picks.some(p => !p)) { explain('Обери representative у кожному класі (3 з 3).', 'bad'); bad(); return; }
        const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
        explain('Класи покрито representative-значеннями. ✅', 'good');
        finishLevel('ep', stars,
          `Ти поділив вік на 3 класи еквівалентності та обрав по одному representative (помилок сортування: ${mistakes}).`,
          '<b>Equivalence Partitioning</b>: усі значення в межах класу еквівалентні для тесту, тож достатньо перевірити один representative з кожного класу — це різко зменшує кількість тестів.');
      });
      repWrap.appendChild(chk);
      repWrap.querySelectorAll('.rep-opt').forEach(o => o.onclick = () => { click(); repWrap.querySelectorAll(`[name="${o.querySelector('input').name}"]`).forEach(i => i.closest('.rep-opt').classList.remove('chosen')); o.classList.add('chosen'); });
      repWrap.scrollIntoView({ behavior: 'smooth' });
    }
  };

  /* ==================================================================
     LEVEL 4 — Boundary Value Analysis
     ================================================================== */
  LEVEL_INTRO.bva = () => intro('bva',
    `<div style="font-size:12.5px;color:var(--muted)">Дефекти найчастіше ховаються <b style="color:var(--ink)">на межах</b> діапазону. Для правила <b style="color:var(--ink)">18–60</b> критичні значення: <b style="color:var(--accent)">17, 18, 60, 61</b> (min-1, min, max, max+1).</div>`,
    ['Обери значення на шкалі, які варто протестувати', 'Обовʼязково візьми 4 межові: 17, 18, 60, 61', 'Запусти потік і подивись, кого пропустять ворота']
  );
  LEVEL_PLAY.bva = () => {
    const host = $('levelBody'); host.innerHTML = '';
    host.appendChild(el('p', 'game-instr', 'Клікни значення на шкалі, які додаси в тест-набір. Мета — покрити всі 4 <b>межі</b> (17, 18, 60, 61) мінімумом зайвого.'));
    const range = []; for (let i = 15; i <= 63; i++) range.push(i);
    const show = [15, 16, 17, 18, 19, 25, 40, 55, 59, 60, 61, 62, 63];
    const boundaries = [17, 18, 60, 61];
    const nlWrap = el('div', 'numline-wrap');
    const nl = el('div', 'numline');
    nl.innerHTML = `<div class="nl-track"></div><div class="nl-valid" style="left:${pct(18)}%;right:${100 - pct(60)}%"></div>`;
    show.forEach(v => {
      const t = el('button', 'nl-tick' + (boundaries.includes(v) ? ' bnd' : ''));
      t.style.left = pct(v) + '%'; t.dataset.v = v;
      t.innerHTML = `<div class="dot"></div><div class="lbl">${v}</div>`;
      nl.appendChild(t);
    });
    nlWrap.appendChild(nl); host.appendChild(nlWrap);
    const arena = el('div', 'arena');
    arena.innerHTML = `<div class="gate-post" style="left:52%"></div><div class="gate-scale" style="left:53%">ворота 18–60</div>`;
    host.appendChild(arena);
    explain('Зелена зона = valid (18–60). Червоні мітки-межі особливо важливі. Обери значення й натисни «Запустити потік».');
    setActions(mkBtn('Запустити потік →', 'cta', run));

    const chosen = new Set();
    function pct(v) { return (v - 15) / (63 - 15) * 100; }
    nl.onclick = e => { const t = e.target.closest('.nl-tick'); if (!t) return; const v = +t.dataset.v; if (chosen.has(v)) chosen.delete(v); else chosen.add(v); t.classList.toggle('on', chosen.has(v)); click(); };

    function run() {
      if (chosen.size === 0) { explain('Спершу обери хоча б кілька значень.', 'bad'); bad(); return; }
      arena.querySelectorAll('.token').forEach(t => t.remove());
      const vals = [...chosen].sort((a, b) => a - b);
      vals.forEach((v, i) => {
        const valid = v >= 18 && v <= 60;
        const tk = el('div', 'token' + (valid ? '' : ' invalid'));
        tk.style.left = '4%'; tk.style.bottom = (20 + (i % 4) * 30) + 'px';
        tk.innerHTML = `<div class="fig"></div><div class="tag">${v}</div>`;
        arena.appendChild(tk);
        setTimeout(() => { tk.style.left = valid ? '82%' : '48%'; if (!valid) setTimeout(() => { tk.style.left = '30%'; }, 1000); }, 100 + i * 120);
      });
      const covered = boundaries.filter(b => chosen.has(b));
      setTimeout(() => {
        const extra = [...chosen].filter(v => !boundaries.includes(v)).length;
        let stars, msg;
        if (covered.length === 4) { stars = extra <= 3 ? 3 : 2; msg = `Усі 4 межі покрито! Зелені пройшли, червоні заблоковано.`; }
        else { stars = 1; msg = `Покрито лише ${covered.length}/4 меж. Пропущені: ${boundaries.filter(b => !chosen.has(b)).join(', ')}.`; }
        explain(msg, covered.length === 4 ? 'good' : 'bad');
        finishLevel('bva', stars,
          `Покрито меж: <b>${covered.length}/4</b>, зайвих значень: ${extra}.`,
          '<b>Boundary Value Analysis</b>: тестуємо значення на межах (min-1, min, max, max+1). Тут це 17, 18, 60, 61 — саме там найчастіше ховаються дефекти валідації.');
      }, 100 + vals.length * 120 + 1400);
    }
  };

  /* ==================================================================
     LEVEL 5 — Decision Table
     ================================================================== */
  LEVEL_INTRO.decision = () => intro('decision',
    `<div style="font-size:12.5px;color:var(--muted)">Оформлення замовлення залежить від комбінації умов. <b style="color:var(--ink)">Таблиця рішень</b> зіставляє кожну комбінацію умов з дією системи.</div>
     <div style="margin-top:12px;font-size:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
       <span style="padding:6px 10px;border-radius:8px;background:var(--panel-3)">Авторизований?</span>
       <span style="padding:6px 10px;border-radius:8px;background:var(--panel-3)">Товар у наявності?</span>
       <span style="padding:6px 10px;border-radius:8px;background:var(--panel-3)">Оплата валідна?</span>
     </div>`,
    ['Перемикай 3 умови й дивись, яку дію дає система', 'Досягни кожної з 4 можливих дій (виконай усі цілі)', 'Кожне правило таблиці = окремий test case']
  );
  LEVEL_PLAY.decision = () => {
    const host = $('levelBody'); host.innerHTML = '';
    host.appendChild(el('p', 'game-instr', 'Перемикай умови так, щоб <b>досягти кожної з 4 дій</b>. Дошка справа показує поточний результат наживо.'));
    const state = { auth: false, stock: false, pay: false };
    const goalsDef = [
      { id: 'login', text: 'Отримати «Попросити увійти»' },
      { id: 'stock', text: 'Отримати «Немає товару»' },
      { id: 'pay', text: 'Отримати «Помилка оплати»' },
      { id: 'order', text: 'Отримати «Створити замовлення»' },
    ];
    const reached = new Set();
    const wrap = el('div', 'dt-wrap');
    wrap.innerHTML = `
      <div class="dt-switches">
        ${[['auth', 'Користувач авторизований?'], ['stock', 'Товар у наявності?'], ['pay', 'Оплата валідна?']].map(([k, t]) => `
          <div class="dt-switch"><span class="lbl">${t}</span><button class="toggle" data-k="${k}"></button></div>`).join('')}
      </div>
      <div class="dt-out">
        <div class="dt-result" id="dtRes">—</div>
        <div class="dt-goals">${goalsDef.map(g => `<div class="dt-goal" data-g="${g.id}"><span class="mk">○</span>${g.text}</div>`).join('')}</div>
      </div>`;
    host.appendChild(wrap);
    explain('Правила: не авторизований → «Попросити увійти». Авторизований + немає товару → «Немає товару». + невалідна оплата → «Помилка оплати». Усе валідне → «Створити замовлення».');

    function outcome() {
      if (!state.auth) return { id: 'login', label: 'Попросити увійти', cls: 'login' };
      if (!state.stock) return { id: 'stock', label: 'Немає товару', cls: 'stock' };
      if (!state.pay) return { id: 'pay', label: 'Помилка оплати', cls: 'pay' };
      return { id: 'order', label: '✓ Створити замовлення', cls: 'order' };
    }
    function refresh() {
      const o = outcome();
      const r = $('dtRes'); r.textContent = o.label; r.className = 'dt-result ' + o.cls;
      if (!reached.has(o.id)) { reached.add(o.id); good(); const g = wrap.querySelector(`[data-g="${o.id}"]`); g.classList.add('done'); g.querySelector('.mk').textContent = '✓'; }
      if (reached.size === 4) {
        explain('Усі 4 правила таблиці досліджено! ✅', 'good');
        finishLevel('decision', 3,
          'Ти відтворив усі 4 виходи таблиці рішень, перемикаючи умови.',
          '<b>Decision Table Testing</b>: систематично покриває комбінації умов. Кожен стовпець-правило стає окремим test case — так нічого не забувається.');
      }
    }
    wrap.querySelector('.dt-switches').onclick = e => { const t = e.target.closest('.toggle'); if (!t) return; state[t.dataset.k] = !state[t.dataset.k]; t.classList.toggle('on', state[t.dataset.k]); click(); refresh(); };
    refresh();
  };

  /* ==================================================================
     LEVEL 6 — State Transition (+ hidden bug)
     ================================================================== */
  LEVEL_INTRO.state = () => intro('state',
    `<div style="font-size:12.5px;color:var(--muted)">Акаунт має <b style="color:var(--ink)">стани</b> й переходи між ними. Правило: після <b style="color:var(--ink)">3 невдалих спроб</b> акаунт стає <b style="color:var(--danger)">Locked</b>; розблокувати можна лише через <b style="color:var(--ink)">reset</b>.</div>`,
    ['Фаза 1: перевір коректний build — заблокуй і розблокуй акаунт', 'Фаза 2: у новому build є прихований дефект', 'Знайди його й натисни «Зафіксувати баг»']
  );
  LEVEL_PLAY.state = () => {
    let phase = 1, wrong = 0, st = 'active', tasks = { lock: false, unlock: false }, buggy = false;
    const host = $('levelBody'); host.innerHTML = '';
    const wrap = el('div', 'sm-wrap');
    wrap.innerHTML = `
      <div class="sm-diagram">
        <svg viewBox="0 0 360 220" style="width:100%">
          <defs><marker id="smArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#657b8f"/></marker></defs>
          <path class="sm-link" d="M 120 60 C 200 30, 240 30, 250 55"/>
          <text class="sm-link-lbl" x="195" y="30">3 невірні спроби</text>
          <path class="sm-link" d="M 250 95 C 240 130, 180 130, 120 100"/>
          <text class="sm-link-lbl" x="185" y="140">reset</text>
          <g class="sm-node" id="nActive"><rect x="30" y="45" width="110" height="46" rx="10"/><text x="85" y="68">Active</text></g>
          <g class="sm-node locked-state" id="nLocked"><rect x="240" y="45" width="110" height="46" rx="10"/><text x="295" y="68">Locked</text></g>
        </svg>
      </div>
      <div class="sm-side">
        <div class="sm-counter"><div class="big" id="smWrong">0</div><small>невдалих спроб поспіль</small></div>
        <div class="sm-btns">
          <button class="sm-btn" data-ev="right">✅ Ввести правильний пароль</button>
          <button class="sm-btn" data-ev="wrong">❌ Ввести неправильний пароль</button>
          <button class="sm-btn" data-ev="reset">🔑 Скинути пароль (reset)</button>
        </div>
        <div class="sm-tasks" id="smTasks"></div>
        <div id="smBugSlot"></div>
      </div>`;
    host.appendChild(wrap);
    const draw = () => {
      $('nActive').classList.toggle('active', st === 'active');
      $('nLocked').classList.toggle('active', st === 'locked');
      $('smWrong').textContent = wrong; $('smWrong').classList.toggle('hot', wrong >= 2);
      $('smTasks').innerHTML = phase === 1
        ? `<div class="sm-task ${tasks.lock ? 'done' : ''}"><span class="mk">${tasks.lock ? '✓' : '1'}</span>Заблокувати акаунт (3 невірні спроби)</div>
           <div class="sm-task ${tasks.unlock ? 'done' : ''}"><span class="mk">${tasks.unlock ? '✓' : '2'}</span>Розблокувати через reset</div>`
        : `<div class="sm-task"><span class="mk">🐞</span>Новий build. Повтори блокування й перевір, чи все правильно.</div>`;
    };
    const banner = (t, k) => explain(t, k);
    banner('Фаза 1 (коректний build): виконай обидва завдання. Дивись, як активний стан рухається по діаграмі.');
    draw();

    wrap.querySelector('.sm-btns').onclick = e => {
      const b = e.target.closest('[data-ev]'); if (!b) return; const ev = b.dataset.ev; click();
      if (st === 'locked') {
        if (ev === 'reset') { st = 'active'; wrong = 0; if (phase === 1) { tasks.unlock = true; } good(); banner('Reset виконано → акаунт знову Active. Це валідний перехід.', 'good'); }
        else { bad(); banner('Акаунт Locked — у цьому стані пароль не приймається. Доступний лише reset. Це і є суть state transition.', 'bad'); }
        draw(); checkPhase(); return;
      }
      // active
      if (ev === 'right') { wrong = 0; good(); banner('Правильний пароль → лічильник спроб скинуто, стан Active.'); }
      else if (ev === 'reset') { wrong = 0; banner('Reset у стані Active нічого критично не змінює.'); }
      else if (ev === 'wrong') {
        wrong++;
        if (wrong >= 3) {
          if (buggy) { bad(); banner('⚠️ Уже 3 невірні спроби, а акаунт ДОСІ Active. За вимогою він мав стати Locked. Це прихований дефект!', 'bad'); showBugBtn(); }
          else { st = 'locked'; if (phase === 1) tasks.lock = true; bad(); banner('3 невірні спроби → акаунт Locked. Валідний перехід спрацював.', 'good'); }
        } else banner(`Невірна спроба ${wrong}/3. Ще ${3 - wrong} — і має спрацювати блокування.`);
      }
      draw(); checkPhase();
    };

    function checkPhase() {
      if (phase === 1 && tasks.lock && tasks.unlock) {
        phase = 1.5;
        banner('Фаза 1 пройдена! Тепер прийшов новий build від розробника. Перевір його так само.', 'good');
        setActions(mkBtn('Взяти новий build →', 'cta', () => { phase = 2; buggy = true; wrong = 0; st = 'active'; setActions(); banner('Фаза 2 (новий build): повтори 3 невірні спроби й уважно перевір результат.'); draw(); }));
      }
    }
    function showBugBtn() {
      if ($('smBugSlot').dataset.done) return;
      $('smBugSlot').innerHTML = '';
      const b = el('button', 'bug-btn', '🐞 Зафіксувати баг: акаунт не блокується після 3 спроб');
      b.onclick = () => {
        $('smBugSlot').dataset.done = '1';
        finishLevel('state', 3,
          'Ти пройшов валідні переходи станів і <b>виявив прихований дефект</b>: відсутнє блокування після 3 невдалих спроб.',
          '<b>State Transition Testing</b> перевіряє не лише валідні переходи, а й те, що заборонені/пропущені переходи не відбуваються. Пропущений перехід у Locked — типовий security-дефект.');
      };
      $('smBugSlot').appendChild(b);
    }
  };

  /* ==================================================================
     CAPSTONE — Registration (2D pipeline)
     ================================================================== */
  const CAP_SAVE = 'qa-tycoon-cap-v1';
  const PIPE = [
    { id: 'po', ic: '🧑‍💼', name: 'PO' },
    { id: 'requirements', ic: '📝', name: 'Вимоги' },
    { id: 'lab', ic: '🧪', name: 'Test Data' },
    { id: 'gate', ic: '🚪', name: 'Boundary Gate' },
    { id: 'quickshop', ic: '🛒', name: 'QuickShop' },
    { id: 'dev', ic: '🛠', name: 'Developer' },
    { id: 'retest', ic: '🔁', name: 'Retest' },
    { id: 'regression', ic: '🕸', name: 'Regression' },
    { id: 'release', ic: '🚀', name: 'Release' },
    { id: 'production', ic: '🌍', name: 'Production' },
  ];
  const PH = {
    intro: { state: 'NEW', active: 'po', step: 1 },
    review: { state: 'REQUIREMENTS_REVIEW', active: 'requirements', step: 2 },
    lab: { state: 'TEST_DESIGN', active: 'lab', step: 3 },
    readyToRun: { state: 'READY_FOR_QA', active: 'gate', step: 4 },
    bugDetected: { state: 'FAILED', active: 'quickshop', step: 4 },
    bugFiled: { state: 'BUG_REPORTED', active: 'dev', step: 5 },
    fixing: { state: 'IN_DEVELOPMENT', active: 'dev', step: 5 },
    readyForConfirmation: { state: 'READY_FOR_RETEST', active: 'retest', step: 6 },
    regression: { state: 'REGRESSION', active: 'regression', step: 7 },
    readyForRelease: { state: 'READY_FOR_RELEASE', active: 'release', step: 8 },
    production: { state: 'RELEASED', active: 'production', step: 8 },
  };
  const OBJ = {
    intro: { t: 'Забрати feature у Product Owner', b: 'Клікни на станцію <b>PO</b> у конвеєрі вгорі, щоб забрати фічу «Registration» у QA-процес.' },
    review: { t: 'Static testing: перевірити вимогу', b: 'Клікни станцію <b>Вимоги</b>. Продукт ще не запускаємо — читаємо requirement і позначаємо boundary-ризик.' },
    lab: { t: 'Побудувати test data (EP + BVA)', b: 'Клікни <b>Test Data</b>. Розклади віки по класах і обери representative users. Візьми межі 17/18/60/61.' },
    readyToRun: { t: 'Прогнати users через ворота', b: 'Клікни <b>Boundary Gate</b> і дивись в арені, хто пройде реєстрацію, а хто ні.' },
    bugDetected: { t: 'Зафіксувати observed failure', b: 'Аномалія! Клікни станцію <b>QuickShop</b>, що блимає червоним, і оформи bug report.' },
    bugFiled: { t: 'Передати defect розробнику', b: 'Клікни <b>Developer</b> — debugging робить розробник, не QA.' },
    fixing: { t: 'Дочекатися build із фіксом', b: 'Developer усуває defect у валідації… зачекай build.' },
    readyForConfirmation: { t: 'Confirmation testing', b: 'Клікни <b>Retest</b>. Confirmation перевіряє саме виправлений дефект (age 17).' },
    regression: { t: 'Обрати regression scope', b: 'Клікни <b>Regression</b> і на dependency map познач залежні модулі.' },
    readyForRelease: { t: 'Прийняти release decision', b: 'Клікни <b>Release</b>. Повний scope і низький ризик = безпечний реліз.' },
    production: { t: 'Спостерігати production', b: 'QuickShop приймає реальних users. Наслідки твоїх рішень стають видимими.' },
  };
  const ages = [12, 17, 18, 25, 59, 60, 61, 90];
  const REQREG = ['loginNode', 'profileNode', 'resetNode', 'authNode'];
  const DEP = [
    { id: 'loginNode', name: 'Login', x: 130, y: 60, req: true }, { id: 'profileNode', name: 'Profile', x: 390, y: 60, req: true },
    { id: 'resetNode', name: 'Password Reset', x: 120, y: 240, req: true }, { id: 'authNode', name: 'Session / Auth', x: 400, y: 240, req: true },
    { id: 'catalogNode', name: 'Catalog', x: 260, y: 20, req: false },
  ];
  const capFresh = () => ({ phase: 'intro', verification: false, boundaryRisk: false, sorted: {}, selAge: null, reps: [], observedBug: false, bugFiled: false, fixed: false, confirmation: false, regression: [], regressionRun: false, completed: false, metrics: { quality: 72, risk: 48, coverage: 0, budget: 100, reputation: 64, xp: 0, satisfaction: 70 }, log: ['PO: «Registration готова до QA. Вік 18–60 включно».'] });
  let G = capFresh();

  function enterCapstone() {
    G = capFresh(); activeLevel = 'registration';
    showScreen('Capstone');
    buildPipeline(); capBindOnce(); capRender();
  }
  function capExit() { showScreen('Home'); renderHome(); }

  function buildPipeline() {
    const p = $('pipeline'); p.innerHTML = '';
    PIPE.forEach(s => { const d = el('div', 'pipe', `<div class="p-ic">${s.ic}</div><div class="p-name">${s.name}</div><div class="p-badge"></div>`); d.dataset.st = s.id; p.appendChild(d); });
    p.onclick = e => { const d = e.target.closest('[data-st]'); if (d) capStation(d.dataset.st); };
  }
  const capLog = m => { G.log.unshift(m); G.log = G.log.slice(0, 10); $('capTicker').textContent = m.replace(/^[!+]\s?/, ''); capFeed(); };
  const capFeed = () => { $('feed').innerHTML = G.log.slice(0, 8).map((m, i) => { const c = m.startsWith('!') ? 'bad' : m.startsWith('+') ? 'good' : ''; return `<p class="feed-item ${i === 0 ? 'fresh' : ''} ${c}">${m.replace(/^[!+]\s?/, '')}</p>`; }).join(''); };
  const capMetric = ch => { for (const k in ch) G.metrics[k] = (k === 'xp' || k === 'budget') ? Math.max(0, G.metrics[k] + ch[k]) : clamp(G.metrics[k] + ch[k]); capMetrics(); };
  const capSetPhase = p => { G.phase = p; capRender(); };

  function capMetrics() {
    const M = [['quality', 'Quality', '%'], ['risk', 'Risk', '%'], ['coverage', 'Coverage', '%'], ['budget', 'Budget', ''], ['reputation', 'Trust', '%'], ['xp', 'XP', '']];
    $('capMetrics').innerHTML = M.map(([k, l, s]) => { const v = G.metrics[k]; const cls = k === 'risk' ? `metric risk${v >= 60 ? ' hot' : ''}` : (k === 'quality' && v >= 75 ? 'metric good' : 'metric'); return `<div class="${cls}"><span class="m-lbl">${l}</span><span class="m-val">${v}${s}</span></div>`; }).join('');
  }
  function capRender() {
    const ph = PH[G.phase], o = OBJ[G.phase];
    $('hudCenter').innerHTML = '';
    capMetrics();
    $('stateChip').textContent = ph.state; $('stepChip').textContent = `Крок ${ph.step} / 8`;
    $('objTitle').textContent = o.t; $('objBody').innerHTML = o.b;
    // steps
    const done = { 1: G.phase !== 'intro', 2: G.verification && G.boundaryRisk, 3: G.reps.length > 0 && !['intro', 'review', 'lab'].includes(G.phase), 4: G.observedBug, 5: G.fixed, 6: G.confirmation, 7: G.regressionRun, 8: G.completed };
    const labels = ['Забрати feature у PO', 'Verification + boundary risk', 'EP/BVA — test users', 'Спостерегти failure', 'Bug report → developer fix', 'Confirmation testing', 'Regression scope', 'Release → production'];
    $('steps').innerHTML = labels.map((t, i) => { const n = i + 1, d = done[n], a = n === ph.step && !d; return `<li class="${d ? 'done' : ''}${a ? ' active' : ''}"><span class="num">${d ? '✓' : n}</span>${t}</li>`; }).join('');
    // chain
    const stage = !G.observedBug ? 'error' : !G.fixed ? 'failure' : !G.confirmation ? 'defect' : 'rootCause';
    $$('#chainMini span').forEach(s => s.classList.toggle('active', s.dataset.k === stage));
    const notes = { error: 'Testing і Debugging — різні активності: QA провокує failure, Developer шукає defect.', failure: '<b>Failure</b> — система поводиться не так, як очікує вимога.', defect: 'Developer усуває <b>defect</b> у коді — це debugging.', rootCause: '<b>Confirmation</b> перевіряє фікс; <b>Regression</b> шукає adverse consequences.' };
    $('learnNote').innerHTML = notes[stage];
    // pipeline highlight + guidance
    $$('.pipe').forEach(d => {
      const isActive = d.dataset.st === ph.active && !['fixing', 'production'].includes(G.phase);
      d.classList.toggle('active', isActive);
      d.classList.toggle('clickable', isActive);
      d.classList.toggle('dim', !isActive && d.dataset.st !== ph.active);
      d.classList.toggle('alert', G.phase === 'bugDetected' && d.dataset.st === 'quickshop');
      const idx = PIPE.findIndex(s => s.id === d.dataset.st);
      d.classList.toggle('done', idx < PIPE.findIndex(s => s.id === ph.active));
    });
    capFeed();
    $('arenaHint').style.display = G.reps.length ? 'none' : '';
  }

  function capStation(id) {
    const ph = PH[G.phase];
    if (['fixing', 'production'].includes(G.phase)) return;
    if (id !== ph.active) { capLog('Ця станція зараз не активна. Тисни підсвічену (👆 ТИСНИ).'); bad(); return; }
    click();
    ({ po: capMove, requirements: () => $('reqOverlay').classList.remove('hidden'), lab: openLab, gate: capRun, quickshop: () => $('bugModal').classList.remove('hidden'), dev: capFix, retest: capConfirm, regression: openDep, release: capRelease }[id] || (() => {}))();
  }
  function capMove() { capMetric({ coverage: 4, risk: -3, xp: 15 }); capLog('QA забрав Registration у PO і поніс на Стіну вимог.'); tone(520); capSetPhase('review'); }

  /* requirement review */
  function capBindOnce() {
    if (capBindOnce.done) return; capBindOnce.done = true;
    $('capBack').onclick = capExit;
    $('reqFragAge').onclick = () => { if (G.boundaryRisk) return; G.boundaryRisk = true; tone(740); capMetric({ coverage: 10, risk: -9, xp: 18 }); capLog('+ BVA-ризик позначено: межі 17/18 та 60/61.'); $('reqFragAge').classList.add('flagged'); $('reqVerifyBtn').disabled = false; $('reqVerifyBtn').textContent = 'Поставити Verification і відправити в Test Data Lab →'; };
    $('reqVerifyBtn').onclick = () => { if (!G.boundaryRisk) return; G.verification = true; tone(620); capMetric({ coverage: 8, risk: -5, xp: 12 }); capLog('+ Verification: правило «18–60 включно» у test basis.'); $('reqOverlay').classList.add('hidden'); capSetPhase('lab'); setTimeout(openLab, 200); };
    $('agePool').onclick = e => { const b = e.target.closest('[data-age]'); if (!b) return; G.selAge = +b.dataset.age; renderLab(); tone(420); };
    $$('#labOverlay .bin').forEach(b => b.onclick = () => sortAge(b.dataset.bin));
    $('repList').onclick = e => { const b = e.target.closest('[data-rep]'); if (!b || b.disabled) return; const a = +b.dataset.rep; const i = G.reps.indexOf(a); i >= 0 ? G.reps.splice(i, 1) : G.reps.push(a); renderLab(); tone(510); };
    $('queueBtn').onclick = capQueue;
    $('bugForm').onsubmit = capFileBug;
    $$('#sevGroup button, #priGroup button').forEach(b => b.onclick = () => { [...b.parentElement.children].forEach(x => x.classList.toggle('on', x === b)); tone(430); });
    buildDep(); $('runRegBtn').onclick = capRunReg;
    $$('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.add('hidden'));
  }

  function openLab() { $('labOverlay').classList.remove('hidden'); renderLab(); }
  const cls = a => a < 18 ? 'invalidLow' : a <= 60 ? 'valid' : 'invalidHigh';
  function renderLab() {
    const avail = ages.filter(a => !(a in G.sorted));
    $('agePool').innerHTML = avail.length ? avail.map(a => `<button class="age-card ${G.selAge === a ? 'selected' : ''}" data-age="${a}">${a}</button>`).join('') : '<span style="color:var(--muted-2);font-size:13px;align-self:center">Усі картки розсортовано ✓</span>';
    [['invalidLow', 'binInvalidLow'], ['valid', 'binValid'], ['invalidHigh', 'binInvalidHigh']].forEach(([bin, id]) => { $(id).innerHTML = ages.filter(a => G.sorted[a] === bin).map(a => `<span class="sorted-age ${cls(a) === bin ? '' : 'wrong'}">${a}</span>`).join(''); });
    const all = Object.keys(G.sorted).length === ages.length, allRight = ages.every(a => G.sorted[a] === cls(a));
    $('repBlock').classList.toggle('locked', !all);
    $('repHint').textContent = !all ? '(спершу розсортуй усі картки)' : !allRight ? '(є помилки — виправ вище)' : '(обери ≥4, включно з межами)';
    $('repList').innerHTML = ages.map(a => { const bnd = [17, 18, 60, 61].includes(a); return `<button class="rep-card ${bnd ? 'boundary' : ''} ${G.reps.includes(a) ? 'selected' : ''}" data-rep="${a}" ${all && allRight ? '' : 'disabled'}>${a}<small>${a < 18 || a > 60 ? 'invalid' : 'valid'}</small></button>`; }).join('');
    $('queueBtn').disabled = !(all && allRight && G.reps.length >= 4);
  }
  function sortAge(bin) { if (G.selAge == null) { bad(); return; } const a = G.selAge; G.sorted[a] = bin; G.selAge = null; if (cls(a) !== bin) { capMetric({ quality: -2, risk: 3 }); bad(); capLog(`! Age ${a} у неправильному partition.`); } else good(); renderLab(); }
  function capQueue() {
    const bnd = [17, 18, 60, 61].every(a => G.reps.includes(a));
    capMetric({ coverage: bnd ? 28 : 16, risk: bnd ? -18 : -5, xp: bnd ? 36 : 14 });
    capLog(bnd ? '+ Повний BVA-потік: 17,18,60,61. Users готові.' : '! Потік готовий, але не всі межі (17/18/60/61) у ньому.');
    tone(800); $('labOverlay').classList.add('hidden'); capSetPhase('readyToRun'); capSpawn();
  }

  /* arena tokens */
  function capToken(age, leftPct, bottomPx, invalid) { const t = el('div', 'token' + (invalid ? ' invalid' : '')); t.style.left = leftPct + '%'; t.style.bottom = bottomPx + 'px'; t.innerHTML = `<div class="fig"></div><div class="tag">${age}</div>`; $('arenaUsers').appendChild(t); return t; }
  function capClearTokens() { $('arenaUsers').innerHTML = ''; }
  function capSpawn() { capClearTokens(); G.reps.forEach((a, i) => capToken(a, 4, 20 + (i % 4) * 34, a < 18 || a > 60)); }
  function capRun() {
    if (G.phase !== 'readyToRun') return;
    tone(680, .12); capLog('Test users йдуть через Boundary Gate…'); capMetric({ coverage: 10, xp: 20 });
    let anomaly = false;
    const toks = [...$('arenaUsers').children];
    G.reps.forEach((age, i) => {
      const tk = toks[i]; if (!tk) return;
      setTimeout(() => {
        tk.style.left = '50%';
        setTimeout(() => {
          const actualPass = age <= 60, shouldPass = age >= 18 && age <= 60;
          if (actualPass) { tk.style.left = '80%'; if (!shouldPass) { anomaly = true; tk.classList.add('invalid', 'bang'); bad(); } }
          else { tk.classList.add('invalid'); tk.style.left = '30%'; }
        }, 650);
      }, i * 500);
    });
    setTimeout(() => {
      if (anomaly) { G.observedBug = true; capMetric({ quality: 4, risk: -12, xp: 45 }); capLog('! FAILURE: age 17 успішно зареєструвався всупереч правилу.'); capSetPhase('bugDetected'); }
      else { capMetric({ risk: 8, quality: -5 }); capLog('! Прогін без failure — але lower boundary могла лишитись неперевіреною.'); capSetPhase('readyForRelease'); }
    }, G.reps.length * 500 + 1200);
  }
  function capFileBug(e) {
    e.preventDefault();
    const t = $('bugTitle').value.trim(), ex = $('bugExpected').value.trim();
    if (t.length < 12 || ex.length < 20) { capLog('! Bug report потребує зрозумілого Title та Expected Result.'); bad(); return; }
    G.bugFiled = true; capMetric({ coverage: 8, risk: -8, xp: 42 }); $('bugModal').classList.add('hidden'); tone(360);
    capLog('+ BUG-REG-001 відправлено розробнику.'); capClearTokens(); capSetPhase('bugFiled');
  }
  function capFix() {
    if (G.phase !== 'bugFiled') return;
    capSetPhase('fixing'); tone(280); capMetric({ budget: -8 }); capLog('Developer робить debugging: дефект у lower-bound validation…');
    setTimeout(() => { G.fixed = true; capMetric({ quality: 8, risk: -9, xp: 26 }); capLog('+ Build #118: defect fixed. Потрібне confirmation.'); tone(880); capSetPhase('readyForConfirmation'); }, 1700);
  }
  function capConfirm() {
    if (G.phase !== 'readyForConfirmation') return;
    tone(920); capClearTokens();
    const tk = capToken(17, 4, 60, true);
    setTimeout(() => { tk.style.left = '50%'; }, 60);
    setTimeout(() => { tk.style.left = '30%'; }, 900);
    capMetric({ coverage: 10, risk: -7, xp: 35 }); G.confirmation = true;
    capLog('+ Confirmation PASS: fixed build відхилив age 17.');
    setTimeout(() => { capClearTokens(); capSetPhase('regression'); openDep(); }, 1500);
  }
  function openDep() { $('depOverlay').classList.remove('hidden'); renderDep(); }
  function buildDep() {
    const g = $('depGraph'); g.innerHTML = '';
    const c = { x: 260, y: 150 };
    DEP.forEach(n => g.appendChild(svg('line', { 'data-link': n.id, class: 'dep-link' + (n.req ? ' req' : ''), x1: c.x, y1: c.y, x2: n.x, y2: n.y })));
    const cg = svg('g', { class: 'dep-node center' }); cg.appendChild(svg('rect', { x: c.x - 64, y: c.y - 22, width: 128, height: 44, rx: 10 })); const ct = svg('text', { x: c.x, y: c.y + 5 }); ct.textContent = 'Age Validation'; cg.appendChild(ct); g.appendChild(cg);
    DEP.forEach(n => { const gg = svg('g', { class: 'dep-node', 'data-dep': n.id }); gg.appendChild(svg('rect', { x: n.x - 58, y: n.y - 20, width: 116, height: 40, rx: 10 })); const t = svg('text', { x: n.x, y: n.y + 5 }); t.textContent = n.name; gg.appendChild(t); g.appendChild(gg); });
    g.onclick = e => { const n = e.target.closest('[data-dep]'); if (!n) return; const id = n.dataset.dep; const i = G.regression.indexOf(id); i >= 0 ? G.regression.splice(i, 1) : G.regression.push(id); tone(id === 'catalogNode' ? 300 : 520); if (id === 'catalogNode' && i < 0) capLog('Catalog не залежить від age-валідації — зайвий scope.'); renderDep(); };
  }
  function renderDep() { DEP.forEach(n => { $('depGraph').querySelector(`[data-dep="${n.id}"]`).classList.toggle('selected', G.regression.includes(n.id)); $('depGraph').querySelector(`[data-link="${n.id}"]`).classList.toggle('sel', G.regression.includes(n.id)); }); $('runRegBtn').disabled = G.regression.length === 0; }
  function capRunReg() {
    if (G.phase !== 'regression') return;
    const missing = REQREG.filter(m => !G.regression.includes(m));
    capMetric({ coverage: G.regression.length * 4, xp: 25 });
    if (missing.length) { capMetric({ risk: 12, quality: -4 }); capLog(`! Regression неповний: ${missing.length} залежні модулі без перевірки.`); bad(); }
    else { capMetric({ risk: -18, quality: 8, reputation: 5, xp: 55 }); capLog('+ Regression PASS: Login, Profile, Password Reset, Session/Auth стабільні.'); good(); }
    G.regressionRun = true; $('depOverlay').classList.add('hidden');
    capClearTokens();[18, 25, 60].forEach((a, i) => setTimeout(() => { const tk = capToken(a, 4, 30 + i * 30, false); setTimeout(() => tk.style.left = '80%', 60); }, i * 220));
    setTimeout(() => { capClearTokens(); capSetPhase('readyForRelease'); }, 1400);
  }
  function capRelease() {
    if (G.phase !== 'readyForRelease') return;
    capMetric({ budget: -3, xp: 22 }); capLog('Реліз проходить Release Gate. Запускаємо live traffic…'); capSetPhase('production'); setTimeout(capProduction, 900);
  }
  function capProduction() {
    capClearTokens();
    const missedBug = !G.fixed || !G.observedBug, missing = REQREG.filter(m => !G.regression.includes(m));
    const bad_ = missedBug || (G.regressionRun && missing.length);
    for (let i = 0; i < 6; i++) setTimeout(() => { const tk = capToken('', 4 + i * 3, 24 + (i % 3) * 30, bad_ && i === 2); setTimeout(() => tk.style.left = (74 + i * 2) + '%', 60); }, i * 150);
    setTimeout(() => {
      if (bad_) { capMetric({ quality: -24, reputation: -22, satisfaction: -28, risk: 22, budget: -14 }); capLog(missedBug ? '! PRODUCTION INCIDENT: неповнолітній створив акаунт.' : '! PRODUCTION INCIDENT: залежний flow зламався.'); capSummary(false, missedBug, missing); }
      else { capMetric({ quality: 16, reputation: 18, satisfaction: 20, risk: -24, budget: 8, xp: 80 }); G.completed = true; capLog('+ PRODUCTION HEALTHY: Registration стабільна.'); capRender(); capSummary(true, false, []); }
    }, 1300);
  }
  function capSummary(ok, missedBug, missing) {
    $('sumEyebrow').textContent = ok ? 'Release success' : 'Production incident';
    $('sumTitle').textContent = ok ? 'Registration стабільно в production' : 'Реліз повернувся з incident';
    $('sumBody').innerHTML = ok ? 'Ти пройшов повний QA-цикл: verification, EP/BVA на межах, failure, bug report, confirmation і regression.' : (missedBug ? 'У production пройшов користувач 17 років. <b>Lower boundary не перевірено</b> або дефект не виправлено.' : `Regression scope пропустив <b>${missing.length}</b> залежні модулі.`);
    $('sumGrid').innerHTML = [['Quality', G.metrics.quality], ['Trust', G.metrics.reputation], ['Coverage', G.metrics.coverage + '%'], ['XP', G.metrics.xp]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    $('sumLesson').innerHTML = ok ? '<b>ISTQB:</b> EP+BVA дали межі 17/18/60/61, Confirmation перевірив фікс, Regression оцінив adverse consequences.' : '<b>ISTQB:</b> «Testing shows the presence of defects, not their absence» — coverage і ризик керують release-рішенням.';
    $('sumPrimary').textContent = ok ? 'Завершити (отримати ★)' : 'Спробувати ще раз';
    $('sumSecondary').textContent = 'Закрити';
    $('sumPrimary').onclick = () => {
      $('summaryModal').classList.add('hidden');
      if (ok) { const q = G.metrics.quality, stars = q >= 90 ? 3 : q >= 78 ? 2 : 1; finishLevel('registration', stars, 'Повний цикл Registration завершено успішно!', 'Ти опанував увесь потік Manual QA: від static testing вимог до release decision і production monitoring.'); }
      else enterCapstone();
    };
    $('sumSecondary').onclick = () => $('summaryModal').classList.add('hidden');
    $('summaryModal').classList.remove('hidden');
    tone(ok ? 1040 : 110, .25, ok ? 'sine' : 'sawtooth');
  }

  /* ==================================================================
     TOP-LEVEL BIND + INIT
     ================================================================== */
  function bindTop() {
    $('homeBtn').onclick = () => renderHome();
    $('btnSound').onclick = () => { P.muted = !P.muted; $('btnSound').textContent = P.muted ? '🔇' : '🔊'; save(); };
    $('btnReset').onclick = () => { if (confirm('Скинути весь прогрес кампанії?')) { P = { stars: {}, muted: P.muted, seenTut: true }; save(); selectedId = null; renderHome(); } };
    $('lvBack').onclick = () => renderHome();
    $('dcPlay') && ($('dcPlay').disabled = true);
    $('tutStart').onclick = () => { P.seenTut = true; save(); $('tutorial').classList.add('hidden'); try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); } catch {} };
  }
  function init() {
    bindTop();
    $('btnSound').textContent = P.muted ? '🔇' : '🔊';
    if (P.seenTut) $('tutorial').classList.add('hidden');
    renderHome();
  }
  init();
})();
