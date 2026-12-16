/* Atoms for the Future: navigation, media and small interactive parts */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- storage helpers (optional) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('aff_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('aff_' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  /* ---------- sound ---------- */
  const music = $('#music'), musicBtn = $('#musicBtn'), sfxBtn = $('#sfxBtn');
  let sfxOn = store.get('sfx', true);
  let audioCtx = null;
  function ctx() {
    if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; } }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function beep(freq, dur, type, vol) {
    if (!sfxOn) return; const c = ctx(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.06, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  }
  window.SFX = {
    get on() { return sfxOn; },
    click() { beep(880, 0.06, 'triangle', 0.04); },
    tick() { // Geiger-like click
      if (!sfxOn) return; const c = ctx(); if (!c) return;
      const len = Math.floor(c.sampleRate * 0.004), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.25; s.buffer = b; s.connect(g).connect(c.destination); s.start();
    },
    alarm() { beep(520, 0.25, 'square', 0.05); setTimeout(() => beep(390, 0.3, 'square', 0.05), 260); },
    good() { if (sfxOn) { const a = $('#sndGood'); a.currentTime = 0; a.play().catch(() => {}); } },
    bad() { if (sfxOn) { const a = $('#sndBad'); a.currentTime = 0; a.play().catch(() => {}); } }
  };
  function setSfx(v) { sfxOn = v; sfxBtn.setAttribute('aria-pressed', String(v)); store.set('sfx', v); }
  setSfx(sfxOn);
  sfxBtn.addEventListener('click', () => { setSfx(!sfxOn); SFX.click(); });
  music.volume = 0.35;
  musicBtn.addEventListener('click', () => {
    if (music.paused) { music.play().then(() => musicBtn.setAttribute('aria-pressed', 'true')).catch(() => {}); }
    else { music.pause(); musicBtn.setAttribute('aria-pressed', 'false'); }
  });

  /* ---------- router ---------- */
  const pages = $$('.page');
  const navLinks = $$('#mainnav a');
  function show(route) {
    const id = route || 'home';
    const page = $('#page-' + id) || $('#page-home');
    pages.forEach(p => p.classList.toggle('active', p === page));
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
    $$('video').forEach(v => { if (!page.contains(v)) v.pause(); });
    document.title = (page.dataset.title && id !== 'home' ? page.dataset.title.replace('&amp;', '&') + ' · ' : '') + 'Atoms for the Future';
    $('#mainnav').classList.remove('open');
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent('pagechange', { detail: id }));
  }
  function parse() { const h = location.hash.replace('#', ''); const [page, tab] = h.split('/'); return { page, tab }; }
  function route() {
    const { page, tab } = parse();
    show(page);
    if (tab) openTab(page, tab, false);
    else { const first = $(`#page-${page || 'home'} .subnav button`); if (first) openTab(page, first.dataset.tab, false); }
  }
  window.addEventListener('hashchange', route);

  // Back buttons: go to the previous screen of the app, or home if there is none
  let navCount = 0;
  window.addEventListener('hashchange', () => { navCount++; });
  window.addEventListener('popstate', () => { navCount++; });
  $$('.back').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); SFX.click();
    if (navCount > 0) history.back(); else location.hash = 'home';
  }));

  $('#burger').addEventListener('click', () => $('#mainnav').classList.toggle('open'));

  /* ---------- sub navigation (tabs) ---------- */
  const groupPage = { how: 'how', inside: 'inside', paks: 'paks', atoll: 'atoll', ha: 'hackatom' };
  function openTab(pageId, tab, push) {
    const group = Object.keys(groupPage).find(g => groupPage[g] === pageId); if (!group) return;
    const btn = $(`.subnav[data-group="${group}"] button[data-tab="${tab}"]`); if (!btn) return;
    $$(`.subnav[data-group="${group}"] button`).forEach(b => b.classList.toggle('active', b === btn));
    $$(`.tab[data-group="${group}"]`).forEach(t => { t.hidden = t.dataset.tab !== tab; });
    $$(`#page-${pageId} video`).forEach(v => { if (v.closest('.tab') && v.closest('.tab').hidden) v.pause(); });
    if (push) { history.pushState(null, '', '#' + pageId + '/' + tab); navCount++; }
    document.dispatchEvent(new CustomEvent('tabchange', { detail: { group, tab } }));
  }
  $$('.subnav').forEach(nav => nav.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; SFX.click();
    openTab(groupPage[nav.dataset.group], b.dataset.tab, true);
  }));

  /* ---------- lightbox ---------- */
  const lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  let lbList = [], lbIndex = 0;
  function lbShow(i) {
    lbIndex = (i + lbList.length) % lbList.length; const img = lbList[lbIndex];
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt; lbCap.textContent = img.dataset.caption || img.alt || '';
  }
  document.addEventListener('click', e => {
    const img = e.target.closest('img.zoom'); if (!img) return;
    const scope = img.closest('.tab') || img.closest('.page');
    lbList = $$('img.zoom', scope).filter(x => x.offsetParent !== null);
    lb.hidden = false; lbShow(lbList.indexOf(img)); SFX.click();
  });
  function lbClose() { lb.hidden = true; lbImg.src = ''; }
  $('.lb-close').addEventListener('click', lbClose);
  $('.lb-prev').addEventListener('click', () => lbShow(lbIndex - 1));
  $('.lb-next').addEventListener('click', () => lbShow(lbIndex + 1));
  lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose(); if (e.key === 'ArrowLeft') lbShow(lbIndex - 1); if (e.key === 'ArrowRight') lbShow(lbIndex + 1);
  });

  /* ---------- plant flow (chapter 1) ---------- */
  const steps = [
    ['Fission', 'Inside the reactor, uranium atoms split. Each split releases heat. The control rods (dark bars) absorb neutrons and keep the chain reaction steady.'],
    ['Hot water: the primary circuit', 'Water flows through the reactor core and heats up to about 300 °C. It is under very high pressure, so it does not boil. This water is radioactive and never leaves its closed circuit.'],
    ['Steam: the secondary circuit', 'In the steam generator the hot primary water flows through thin tubes. It heats a second, separate water circuit, and this water turns into steam. The two circuits never mix, so the steam is not radioactive.'],
    ['Turbine and generator', 'The steam spins the blades of a turbine at 3,000 turns per minute. The turbine turns a generator (G), which makes electricity, the same way as in a coal or gas power plant.'],
    ['To the grid', 'Transformers raise the voltage, and power lines carry the electricity to homes, schools, hospitals and factories. One reactor at Paks gives about 500 MW, enough for hundreds of thousands of homes.'],
    ['Cooling', 'After the turbine, the steam is cooled in the condenser and turns back into water. The cooling water comes from a river, a lake or a cooling tower. This is why every plant needs a lot of water.']
  ];
  const svgParts = $$('#plantSvg [data-step]');
  function setStep(i) {
    $$('#plantFlow .flow-step').forEach(b => b.classList.toggle('active', +b.dataset.step === i));
    svgParts.forEach(p => p.classList.toggle('on', +p.dataset.step === i || +p.dataset.step2 === i));
    $('#stepText').innerHTML = `<p class="kicker">Step ${i + 1} of 6</p><h3>${steps[i][0]}</h3><p>${steps[i][1]}</p>` +
      `<div class="hero-actions"><button class="btn small ghost" data-go="${i - 1}" ${i === 0 ? 'disabled' : ''}>Previous</button><button class="btn small primary" data-go="${i + 1}" ${i === 5 ? 'disabled' : ''}>Next step</button></div>`;
  }
  $('#plantFlow').addEventListener('click', e => { const b = e.target.closest('.flow-step'); if (b) { SFX.click(); setStep(+b.dataset.step); } });
  $('#stepText').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b && !b.disabled) { SFX.click(); setStep(+b.dataset.go); } });
  $('#plantSvg').addEventListener('click', e => { const p = e.target.closest('[data-step]'); if (p) setStep(+p.dataset.step); });
  setStep(0);

  /* ---------- Paks-Agro flow (chapter 3) ---------- */
  const agro = [
    ['Paks NPP: the starting point', 'A nuclear plant gives the same power day and night. In summer, Paks must sometimes reduce power because the Danube gets too warm. Instead, part of the energy and warm secondary-circuit water could feed a chemical plant next door.', 'paks-far.jpg', 'Paks NPP on the Danube'],
    ['Electrolysis: making hydrogen', 'A 50 MW electrolyzer uses electricity to split water into hydrogen (H₂) and oxygen (O₂). Because the electricity comes from a nuclear plant, this is called "pink hydrogen". Warm water from the plant makes the process more efficient.', 'electrolyzer.jpg', 'A PEM electrolyzer module (illustration)'],
    ['Air separation: getting nitrogen', 'Air is about 78 % nitrogen. By cooling air to very low temperatures, the nitrogen (N₂) can be separated from it.', 'ammonia-plant.jpg', 'An industrial gas plant (illustration)'],
    ['The ammonia loop', 'Hydrogen and nitrogen react at 200 bar with a catalyst: N₂ + 3H₂ → 2NH₃. Today most ammonia in Hungary depends on imported natural gas. This way it would need no gas and emit almost no CO₂.', 'ammonia-plant.jpg', 'Ammonia synthesis plant (illustration)'],
    ['Fertilizer for farms', 'Ammonia is the base of nitrogen fertilizer. About 49,600 tonnes per year would go to Hungarian farms by rail or road. It would be made in Hungary, at a stable price.', 'wheat.jpg', 'Hungarian wheat field'],
    ['Oxygen back to the Danube', 'Electrolysis also makes 8,000 kg of oxygen per hour. Warm water holds less oxygen, which is bad for fish. Bubbling this oxygen into the discharge canal would help the river ecosystem. The radioactive primary circuit is never touched: only the clean secondary circuit is used.', 'danube.jpg', 'The Danube near Paks']
  ];
  function setAgro(i) {
    $$('#agroFlow .node').forEach(n => n.classList.toggle('active', +n.dataset.i === i));
    $('#agroText').innerHTML = `<p class="kicker">Step ${i + 1} of 6</p><h3>${agro[i][0]}</h3><p>${agro[i][1]}</p>`;
    const img = $('#agroImg'); img.src = 'assets/img/' + agro[i][2]; img.alt = agro[i][3]; img.dataset.caption = agro[i][3]; $('#agroCap').textContent = agro[i][3];
  }
  $('#agroFlow').addEventListener('click', e => { const n = e.target.closest('.node'); if (n) { SFX.click(); setAgro(+n.dataset.i); } });
  setAgro(0);

  /* ---------- hazards (chapter 4) ---------- */
  const hz = [
    ['Tsunami', 'Homes, the hospital and the nuclear units are built on high ground. Low coastal land is used only for the port, aquaculture and mangrove forests, which slow down waves.'],
    ['Typhoon', 'Strong buildings, protected power lines and a separate emergency power system. Critical districts can disconnect from the main grid and keep working on their own ("islandable grid").'],
    ['Earthquake', 'The site is chosen after seismic studies. Buildings and the nuclear units are designed for strong earthquakes, and water and power systems have backups.'],
    ['Hot and humid climate', 'With about 25 °C all year, cooling is a big electricity user. The city uses district cooling and seawater desalination, powered by steady nuclear electricity.']
  ];
  $('#hazards').addEventListener('click', e => {
    const b = e.target.closest('.hz'); if (!b) return; SFX.click();
    $$('#hazards .hz').forEach(x => x.classList.toggle('active', x === b));
    const h = hz[+b.dataset.h]; $('#hzText').innerHTML = `<h3>${h[0]}</h3><p>${h[1]}</p><p class="tiny">Lesson from Fukushima (2011): the plan protects the city even if several systems fail at the same time.</p>`;
  });

  /* ---------- exit ---------- */
  $('#closeApp').addEventListener('click', () => {
    music.pause(); $$('video').forEach(v => v.pause());
    window.close();
    setTimeout(() => { $('#closeHint').hidden = false; }, 300);
  });

  route();
})();
