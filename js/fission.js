/* Chain reaction animation (chapter 1) */
(function () {
  'use strict';
  const cv = document.getElementById('fissionCanvas'); if (!cv) return;
  const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  let atoms = [], neutrons = [], frags = [], flashes = [], running = false, raf = 0, splits = 0;

  function reset() {
    atoms = []; neutrons = []; frags = []; flashes = []; splits = 0;
    let tries = 0;
    while (atoms.length < 46 && tries++ < 4000) {
      const a = { x: 70 + Math.random() * (W - 100), y: 22 + Math.random() * (H - 70), r: 11, ph: Math.random() * 6 };
      if (atoms.every(b => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 > 42 * 42)) atoms.push(a);
    }
  }
  function fire() {
    reset();
    neutrons.push({ x: 8, y: H / 2, vx: 3.2, vy: (Math.random() - .5) * .6, life: 400 });
    if (!running) { running = true; loop(); }
    if (window.SFX) SFX.tick();
  }
  function draw() {
    c.clearRect(0, 0, W, H);
    // atoms
    atoms.forEach(a => {
      a.ph += .08; const jx = Math.sin(a.ph) * .6;
      const g = c.createRadialGradient(a.x + jx - 4, a.y - 4, 2, a.x + jx, a.y, a.r);
      g.addColorStop(0, '#ffd3a8'); g.addColorStop(1, '#ff7a2f');
      c.fillStyle = g; c.beginPath(); c.arc(a.x + jx, a.y, a.r, 0, 7); c.fill();
      c.fillStyle = 'rgba(60,20,0,.55)'; c.font = '600 8px "Exo 2",sans-serif'; c.textAlign = 'center'; c.fillText('U', a.x + jx, a.y + 3);
    });
    // fragments
    frags.forEach(f => { c.globalAlpha = Math.max(0, f.life / 60); c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); });
    c.globalAlpha = 1;
    // flashes
    flashes.forEach(f => {
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, `rgba(255,240,200,${f.life / 20})`); g.addColorStop(1, 'rgba(255,140,60,0)');
      c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill();
    });
    // neutrons
    neutrons.forEach(n => {
      c.fillStyle = '#3fd0ff'; c.shadowColor = '#3fd0ff'; c.shadowBlur = 10;
      c.beginPath(); c.arc(n.x, n.y, 4, 0, 7); c.fill(); c.shadowBlur = 0;
    });
    c.fillStyle = 'rgba(233,236,255,.85)'; c.font = '600 14px "Exo 2",sans-serif'; c.textAlign = 'left';
    c.fillText('Fissions: ' + splits, 12, H - 14);
    c.fillText('Free neutrons: ' + neutrons.length, 130, H - 14);
  }
  function step() {
    neutrons.forEach(n => { n.x += n.vx; n.y += n.vy; n.life--; });
    for (const n of neutrons) {
      for (let i = 0; i < atoms.length; i++) {
        const a = atoms[i];
        if ((n.x - a.x) ** 2 + (n.y - a.y) ** 2 < (a.r + 3) ** 2) {
          n.dead = true; atoms.splice(i, 1); splits++;
          flashes.push({ x: a.x, y: a.y, r: 34, life: 20 });
          const ang = Math.random() * 6.28;
          frags.push({ x: a.x, y: a.y, vx: Math.cos(ang) * 1.6, vy: Math.sin(ang) * 1.6, r: 7, col: '#c084fc', life: 60 });
          frags.push({ x: a.x, y: a.y, vx: -Math.cos(ang) * 1.6, vy: -Math.sin(ang) * 1.6, r: 6, col: '#f472b6', life: 60 });
          const k = 2 + (Math.random() < .5 ? 1 : 0);
          for (let j = 0; j < k; j++) { const t = Math.random() * 6.28; neutrons.push({ x: a.x, y: a.y, vx: Math.cos(t) * 3, vy: Math.sin(t) * 3, life: 260 }); }
          if (window.SFX) SFX.tick();
          break;
        }
      }
    }
    neutrons = neutrons.filter(n => !n.dead && n.life > 0 && n.x > -10 && n.x < W + 10 && n.y > -10 && n.y < H + 10);
    frags.forEach(f => { f.x += f.vx; f.y += f.vy; f.life--; }); frags = frags.filter(f => f.life > 0);
    flashes.forEach(f => { f.life--; f.r += 1.5; }); flashes = flashes.filter(f => f.life > 0);
  }
  function loop() {
    step(); draw();
    if (document.getElementById('page-how').classList.contains('active')) raf = requestAnimationFrame(loop);
    else running = false;
  }
  document.getElementById('fissionBtn').addEventListener('click', fire);
  document.addEventListener('pagechange', e => { if (e.detail === 'how' && !running) { running = true; loop(); } });
  reset(); draw();
  if (document.getElementById('page-how').classList.contains('active')) { running = true; loop(); }
})();
