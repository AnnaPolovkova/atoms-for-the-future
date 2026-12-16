/* Reactor simulator (chapter 1, "Run a reactor"): a simplified, educational model */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const cv = $('#reactorCanvas'); if (!cv) return;
  const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  const slider = $('#rodSlider');
  const ui = { rod: $('#rodVal'), p: $('#gPower'), pb: $('#gPowerBar'), t: $('#gTemp'), mw: $('#gMW'), st: $('#simStatus'), goal: $('#goalBar') };

  const GOAL = 10, LOW = 90, HIGH = 105, TRIP = 120;
  let s;
  function reset() {
    s = { rod: 0.8, P: 0.05, T: 20, stable: 0, scram: false, won: false, hist: [], parts: [] };
    slider.value = 80; slider.disabled = false; setStatus('Reactor is cold. Pull the rods out slowly.', '');
  }
  function setStatus(t, cls) { ui.st.textContent = t; ui.st.className = 'status' + (cls ? ' ' + cls : ''); }

  function scram(auto) {
    if (s.scram) return;
    s.scram = true; s.rod = 1; slider.value = 100; slider.disabled = true; s.stable = 0;
    setStatus(auto ? 'Automatic SCRAM! Power went above 120 %. All control rods dropped in. Press Reset to try again.'
                   : 'SCRAM: all control rods are in. The chain reaction stops in seconds. Press Reset to start again.', 'bad');
    if (window.SFX) SFX.alarm();
  }

  function physics(dt) {
    s.rod += ((slider.value / 100) - s.rod) * Math.min(1, dt * 3);          // rods move smoothly
    if (s.scram) s.rod = 1;
    const k = 1 + 0.025 * (0.7 - s.rod) - 0.00003 * (s.T - 20) - (s.scram ? 0.05 : 0);
    s.P += s.P * (k - 1) * 70 * dt + (s.scram ? 0 : 0.2 * dt);
    s.P = Math.max(0.001, Math.min(s.P, 200));
    const Teq = 20 + 2.9 * s.P;
    s.T += (Teq - s.T) * Math.min(1, dt * 0.8);
    if (!s.scram && s.P > TRIP) scram(true);

    if (!s.scram && !s.won) {
      if (s.P >= LOW && s.P <= HIGH) {
        s.stable += dt;
        setStatus(`Good! Stable power for the city. Hold it… ${Math.max(0, GOAL - s.stable).toFixed(1)} s`, 'ok');
        if (s.stable >= GOAL) {
          s.won = true; setStatus('Well done! You kept the reactor stable for 10 seconds. The city has steady electricity.', 'win');
          if (window.SFX) SFX.good();
        }
      } else {
        s.stable = Math.max(0, s.stable - dt * 2);
        if (s.P > HIGH) setStatus('Too much power! Push the control rods in a little.', 'warn');
        else if (s.P > 40) setStatus('Getting closer. A bit more power is needed.', '');
        else if (s.P > 2) setStatus('The chain reaction has started. Power is growing.', '');
        else if (s.rod > 0.68) setStatus('Power is very low. Pull the rods out (move the slider left).', '');
      }
    }
    s.hist.push(s.P); if (s.hist.length > 300) s.hist.shift();
  }

  function draw() {
    c.clearRect(0, 0, W, H);
    const heat = Math.min(1, s.P / 110);
    // vessel
    const vx = 90, vy = 30, vw = 340, vh = 270;
    c.fillStyle = '#0d1330'; c.strokeStyle = '#4a5490'; c.lineWidth = 3;
    roundRect(vx, vy, vw, vh, 40); c.fill(); c.stroke();
    // water colour: blue -> orange with temperature
    const wt = Math.min(1, (s.T - 20) / 300);
    c.fillStyle = `rgba(${Math.round(40 + 200 * wt)},${Math.round(120 + 30 * wt)},${Math.round(230 - 180 * wt)},0.22)`;
    roundRect(vx + 8, vy + 8, vw - 16, vh - 16, 34); c.fill();
    // fuel rods
    const n = 9, fx = vx + 40, fw = vw - 80, gap = fw / n;
    for (let i = 0; i < n; i++) {
      const x = fx + i * gap + gap * 0.3, y = vy + 70, h = 170;
      const g = c.createLinearGradient(x, 0, x + 14, 0);
      g.addColorStop(0, `rgba(255,${Math.round(120 + 80 * (1 - heat))},60,${0.35 + 0.65 * heat})`);
      g.addColorStop(1, `rgba(255,200,120,${0.25 + 0.6 * heat})`);
      c.shadowColor = '#ff8a3d'; c.shadowBlur = 25 * heat;
      c.fillStyle = g; c.fillRect(x, y, 14, h); c.shadowBlur = 0;
    }
    // control rods (between fuel rods)
    const ins = s.rod;
    for (let i = 0; i < n - 1; i++) {
      const x = fx + (i + 1) * gap - 2, len = 175 * ins;
      c.fillStyle = '#2a2f55'; c.fillRect(x, vy - 22, 8, 22 + 50 + len);
      c.fillStyle = '#7a84c4'; c.fillRect(x, vy - 22 + 50 + 22 + len - 6, 8, 6);
    }
    c.fillStyle = '#7a84c4'; c.fillRect(fx, vy - 30, fw, 8);
    // neutrons
    const target = Math.min(160, Math.round(s.P * 1.3));
    while (s.parts.length < target) s.parts.push({ x: fx + Math.random() * fw, y: vy + 70 + Math.random() * 170, vx: (Math.random() - .5) * 4, vy: (Math.random() - .5) * 4, l: 20 + Math.random() * 30 });
    if (s.parts.length > target) s.parts.length = target;
    c.fillStyle = '#6fe3ff';
    s.parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.l--; if (p.l <= 0 || p.x < fx || p.x > fx + fw || p.y < vy + 60 || p.y > vy + 250) { p.x = fx + Math.random() * fw; p.y = vy + 70 + Math.random() * 170; p.l = 20 + Math.random() * 30; } c.fillRect(p.x, p.y, 2.5, 2.5); });
    // pipes
    c.lineWidth = 10; c.lineCap = 'round';
    c.strokeStyle = `rgb(${Math.round(80 + 175 * wt)},${Math.round(150 - 40 * wt)},${Math.round(230 - 180 * wt)})`;
    c.beginPath(); c.moveTo(vx + vw, vy + 80); c.lineTo(W - 20, vy + 80); c.stroke();
    c.strokeStyle = '#3fb6ff'; c.beginPath(); c.moveTo(W - 20, vy + 220); c.lineTo(vx + vw, vy + 220); c.stroke();
    c.strokeStyle = '#3fb6ff'; c.beginPath(); c.moveTo(20, vy + 220); c.lineTo(vx, vy + 220); c.stroke();
    c.fillStyle = '#a7afd6'; c.font = '600 12px "Exo 2",sans-serif'; c.textAlign = 'center';
    c.fillText('hot water out', W - 55, vy + 70); c.fillText('cool water in', W - 55, vy + 245);
    c.fillText('control', vx - 45, vy + 20); c.fillText('rods ↓', vx - 45, vy + 36); c.fillText('fuel rods', vx + vw / 2, vy + 262);
    // chart
    const cy = 320, ch = 88;
    c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(10, cy, W - 20, ch);
    const yOf = p => cy + ch - Math.min(130, p) / 130 * ch;
    c.fillStyle = 'rgba(70,227,154,.15)'; c.fillRect(10, yOf(HIGH), W - 20, yOf(LOW) - yOf(HIGH));
    c.strokeStyle = 'rgba(255,77,109,.6)'; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(10, yOf(TRIP)); c.lineTo(W - 10, yOf(TRIP)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#b18cff'; c.lineWidth = 2; c.beginPath();
    s.hist.forEach((p, i) => { const x = 10 + (W - 20) * i / 300, y = yOf(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    c.fillStyle = '#7d86b3'; c.textAlign = 'left'; c.fillText('power over time', 16, cy + 14);
    c.fillStyle = '#ff8fa3'; c.fillText('trip 120 %', W - 80, yOf(TRIP) - 3);
  }
  function roundRect(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function updateUI() {
    ui.rod.textContent = Math.round(slider.value) + ' %';
    ui.p.textContent = s.P.toFixed(s.P < 10 ? 1 : 0) + ' %';
    ui.pb.style.width = Math.min(100, s.P / 130 * 100) + '%';
    ui.t.textContent = Math.round(s.T) + ' °C';
    ui.mw.textContent = Math.round(Math.min(s.P, 130) * 5) + ' MW';
    ui.goal.style.width = Math.min(100, s.stable / GOAL * 100) + '%';
  }

  let last = 0, running = false;
  function visible() { const t = document.querySelector('.tab[data-group="how"][data-tab="sim"]'); return $('#page-how').classList.contains('active') && t && !t.hidden; }
  function loop(ts) {
    if (!visible()) { running = false; return; }
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    physics(dt); draw(); updateUI();
    requestAnimationFrame(loop);
  }
  function start() { if (!running && visible()) { running = true; last = performance.now(); requestAnimationFrame(loop); } }

  $('#scramBtn').addEventListener('click', () => scram(false));
  $('#simReset').addEventListener('click', () => { reset(); if (window.SFX) SFX.click(); });
  slider.addEventListener('input', () => { ui.rod.textContent = slider.value + ' %'; start(); });
  document.addEventListener('tabchange', start);
  document.addEventListener('pagechange', () => setTimeout(start, 50));
  reset(); draw(); updateUI(); start();
})();
