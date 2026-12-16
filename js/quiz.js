/* Quiz with automatic evaluation (chapter 6) */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const Q = [
    { type: 'mc', q: 'What happens to a uranium-235 atom when it catches a neutron?', img: null,
      opts: ['It splits into two smaller atoms and releases heat', 'It turns into water', 'It becomes a magnet', 'Nothing happens'], a: 0,
      why: 'This is fission: the atom splits, releases heat and 2–3 new neutrons.' },
    { type: 'mc', q: 'What is the job of the control rods?', img: null,
      opts: ['They heat the water', 'They absorb neutrons and control the chain reaction', 'They produce electricity', 'They hold the fuel in place'], a: 1,
      why: 'Control rods absorb neutrons. Pushing them in slows the reaction down.' },
    { type: 'tf', q: 'In a pressurized water reactor, the steam that turns the turbine is the same radioactive water that flows through the reactor core.', a: false,
      why: 'False. The primary and secondary circuits are separate. The steam in the turbine is not radioactive.' },
    { type: 'match', q: 'Drag each part of the plant to its job.', pairs: [
        ['Fuel', 'Makes heat by fission'], ['Control rods', 'Absorb neutrons'], ['Turbine', 'Turns steam energy into rotation'], ['Cooling water', 'Takes away the waste heat']],
      why: 'Fuel → heat, control rods → absorb neutrons, turbine → rotation, cooling water → waste heat.' },
    { type: 'mc', q: 'What is the small black box that visitors wear in the reactor hall?', img: 'assets/img/hall-anna.jpg',
      opts: ['A phone', 'A dosimeter that measures radiation dose', 'A radio', 'A key card'], a: 1,
      why: 'It is a personal dosimeter. It measures the radiation dose a person receives.' },
    { type: 'mc', q: 'Why is there a big reservoir next to the Beloyarsk plant?', img: 'assets/img/reservoir.jpg',
      opts: ['For swimming', 'To provide cooling water for the plant', 'To store nuclear fuel', 'For fishing competitions'], a: 1,
      why: 'Every power plant needs a lot of water to cool the steam back into water.' },
    { type: 'mc', q: 'In which town was the world\'s first nuclear power plant connected to the grid in 1954?', img: null,
      opts: ['Paks', 'Zarechny', 'Obninsk', 'Yekaterinburg'], a: 2,
      why: 'Obninsk, Russia, in June 1954.' },
    { type: 'mc', q: 'On which river is the Paks Nuclear Power Plant?', img: 'assets/img/paks.jpg',
      opts: ['Tisza', 'Danube', 'Rhine', 'Volga'], a: 1,
      why: 'Paks stands on the Danube, about 100 km south of Budapest.' },
    { type: 'mc', q: 'In the Paks-Agro idea, hydrogen and nitrogen are combined to make…', img: null,
      opts: ['Ammonia for fertilizer', 'Natural gas', 'Uranium', 'Plastic'], a: 0,
      why: 'N₂ + 3H₂ → 2NH₃. Ammonia is the base of nitrogen fertilizer.' },
    { type: 'tf', q: 'ATOLL-1 builds the whole 2050 city at once, already in 2027.', a: false,
      why: 'False. The key idea is to grow stage by stage, only as fast as people and the economy need.' }
  ];

  let order, i, score, answered, results;
  const body = $('#qBody'), fb = $('#qFeedback'), next = $('#qNext');

  const shuffle = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };

  function start() { order = Q.map((_, k) => k); i = 0; score = 0; results = []; render(); }

  function header() {
    $('#qNum').textContent = `Question ${i + 1} of ${Q.length}`;
    $('#qScore').textContent = `Score: ${score}`;
    $('#qProgress').style.width = (i / Q.length * 100) + '%';
  }

  function render() {
    answered = false; fb.textContent = ''; fb.className = 'feedback'; next.hidden = true;
    const item = Q[order[i]]; header();
    const typeName = { mc: 'Multiple choice', tf: 'True or false', match: 'Drag and drop' }[item.type];
    let html = `<p class="q-type">${typeName}</p><p class="q-text">${item.q}</p>`;
    if (item.img) html += `<img class="q-img" src="${item.img}" alt="">`;
    if (item.type === 'mc') {
      const opts = shuffle(item.opts.map((t, k) => ({ t, k })));
      html += '<div class="opts">' + opts.map(o => `<button class="opt" data-k="${o.k}">${o.t}</button>`).join('') + '</div>';
    } else if (item.type === 'tf') {
      html += '<div class="opts tf"><button class="opt" data-v="true">True</button><button class="opt" data-v="false">False</button></div>';
    } else {
      const chips = shuffle(item.pairs.map((p, k) => ({ t: p[0], k })));
      html += '<div class="match"><div class="chips">' + chips.map(c => `<div class="chip" draggable="true" data-k="${c.k}">${c.t}</div>`).join('') + '</div>' +
        '<div class="slots">' + item.pairs.map((p, k) => `<div class="slot" data-k="${k}"><small>${p[1]}</small><b></b></div>`).join('') + '</div></div>' +
        '<p class="tiny">Drag a word onto a description, or click a word and then click a description. Then press “Check”.</p>' +
        '<button class="btn small" id="matchCheck" disabled>Check</button>';
    }
    body.innerHTML = html;
    if (item.type === 'match') setupMatch(item);
  }

  function finishQuestion(ok, item) {
    answered = true; if (ok) score++;
    results.push({ q: item.q, ok });
    fb.textContent = (ok ? 'Correct! ' : 'Not quite. ') + item.why;
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    if (window.SFX) ok ? SFX.good() : SFX.bad();
    $('#qScore').textContent = `Score: ${score}`;
    next.hidden = false; next.textContent = i === Q.length - 1 ? 'See my result' : 'Next question';
    next.focus({ preventScroll: true });
  }

  body.addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b || answered) return;
    const item = Q[order[i]];
    let ok;
    if (item.type === 'mc') {
      ok = +b.dataset.k === item.a;
      body.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (+o.dataset.k === item.a) o.classList.add('right'); });
    } else {
      ok = (b.dataset.v === 'true') === item.a;
      body.querySelectorAll('.opt').forEach(o => { o.disabled = true; if ((o.dataset.v === 'true') === item.a) o.classList.add('right'); });
    }
    if (!ok) b.classList.add('wrong');
    finishQuestion(ok, item);
  });

  /* drag & drop matching: works with mouse drag, touch (pointer) and click-click */
  function setupMatch(item) {
    const placed = {}; let selected = null;
    const chips = [...body.querySelectorAll('.chip')], slots = [...body.querySelectorAll('.slot')], check = $('#matchCheck');
    function place(chipK, slot) {
      Object.keys(placed).forEach(s => { if (placed[s] === chipK) { delete placed[s]; slots[s].querySelector('b').textContent = ''; } });
      const prev = placed[slot.dataset.k];
      if (prev !== undefined) chips.find(c => +c.dataset.k === prev).classList.remove('placed');
      placed[slot.dataset.k] = chipK;
      slot.querySelector('b').textContent = item.pairs[chipK][0];
      chips.find(c => +c.dataset.k === chipK).classList.add('placed');
      check.disabled = Object.keys(placed).length < item.pairs.length;
      if (window.SFX) SFX.click();
    }
    chips.forEach(ch => {
      ch.addEventListener('dragstart', e => { if (answered) return e.preventDefault(); e.dataTransfer.setData('text/plain', ch.dataset.k); ch.classList.add('dragging'); });
      ch.addEventListener('dragend', () => ch.classList.remove('dragging'));
      ch.addEventListener('click', () => { if (answered) return; chips.forEach(c => c.classList.remove('sel')); selected = +ch.dataset.k; ch.classList.add('sel'); });
      // touch support
      ch.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' || answered) return;
        const ghost = ch.cloneNode(true); ghost.style.cssText = 'position:fixed;pointer-events:none;z-index:200;opacity:.9;width:' + ch.offsetWidth + 'px';
        document.body.appendChild(ghost);
        const move = ev => { ghost.style.left = ev.clientX - 40 + 'px'; ghost.style.top = ev.clientY - 20 + 'px'; };
        const up = ev => {
          document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); ghost.remove();
          const el = document.elementFromPoint(ev.clientX, ev.clientY); const sl = el && el.closest('.slot'); if (sl) place(+ch.dataset.k, sl);
        };
        move(e); document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
      });
    });
    slots.forEach(sl => {
      sl.addEventListener('dragover', e => { e.preventDefault(); sl.classList.add('over'); });
      sl.addEventListener('dragleave', () => sl.classList.remove('over'));
      sl.addEventListener('drop', e => { e.preventDefault(); sl.classList.remove('over'); if (!answered) place(+e.dataTransfer.getData('text/plain'), sl); });
      sl.addEventListener('click', () => { if (selected !== null && !answered) { place(selected, sl); chips.forEach(c => c.classList.remove('sel')); selected = null; } });
    });
    check.addEventListener('click', () => {
      if (answered) return;
      let all = true;
      slots.forEach(sl => { const ok = placed[sl.dataset.k] === +sl.dataset.k; sl.classList.add(ok ? 'right' : 'wrong'); if (!ok) all = false; });
      check.disabled = true; chips.forEach(c => c.setAttribute('draggable', 'false'));
      finishQuestion(all, item);
    });
  }

  function showResult() {
    $('#qProgress').style.width = '100%'; $('#qNum').textContent = 'Finished'; next.hidden = true; fb.textContent = '';
    const pct = score / Q.length;
    const msg = pct === 1 ? 'All answers are correct.' :
      pct >= 0.7 ? 'Good result: you remember the main ideas.' :
      pct >= 0.4 ? 'Not bad. Visit the chapters again and try once more.' : 'Have another look at the chapters and try again.';
    body.innerHTML = `<div class="result"><p class="q-type">Your result</p><div class="score">${score} / ${Q.length}</div><p class="q-text">${msg}</p>
      <ul class="review">${results.map(r => `<li class="${r.ok ? 'r' : 'w'}">${r.q}</li>`).join('')}</ul>
      <div class="hero-actions center"><button class="btn primary" id="qRetry">Try again</button><a class="btn ghost" href="#home">Back to home</a></div></div>`;
    $('#qRetry').addEventListener('click', start);
    if (window.SFX && pct >= 0.7) SFX.good();
  }

  next.addEventListener('click', () => { if (window.SFX) SFX.click(); i++; if (i < Q.length) render(); else showResult(); });
  start();
})();
