/* ATOLL-1 interactive 4D viewer.
   Ported from our team's design file (Claude Design canvas) to plain JavaScript so it runs offline in any browser.
   The city is drawn as an isometric SVG; the slider changes the year, the buttons switch layers on and off. */
(function () {
  'use strict';
  const host = document.getElementById('atollView'); if (!host) return;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const fmt = n => Math.round(n).toLocaleString('en-US');

  // tiny replacement for React.createElement that builds SVG nodes
  const attr = { strokeWidth: 'stroke-width', strokeDasharray: 'stroke-dasharray', strokeLinecap: 'stroke-linecap',
    fontSize: 'font-size', letterSpacing: 'letter-spacing', viewBox: 'viewBox' };
  function h(tag, props, ...kids) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in (props || {})) {
      const v = props[k]; if (v == null || k === 'key') continue;
      if (k === 'style') { for (const s in v) if (s === 'opacity') el.setAttribute('opacity', v[s]); continue; }
      el.setAttribute(attr[k] || k, v);
    }
    kids.flat(Infinity).forEach(c => { if (c == null) return; el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }

  const V = {
    K: 0.218, ZE: 6, OX: 549, OY: 442, X1: 3000, portX: 1000,
    C: { top: '#D3DCE3', f1: '#9AACBA', f2: '#6E8494', void: '#0A121A', coral: '#FF6B4A', cyan: '#4FD6E8', amber: '#FFC24A', green: '#5BD99A', sec: '#8FA3B5' },
    P(x, y, z) { const k = this.K; return [(x + y) * 0.866 * k + this.OX, (x - y) * 0.5 * k - (z || 0) * this.ZE * k + this.OY]; },
    pd(pts, open) { return 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + (open ? '' : 'Z'); },
    shore(x) { return 210 + 190 * Math.sin(x / 620) + 105 * Math.sin(x / 240 + 1.7) + 55 * Math.sin(x / 95 + 0.4); },
    shW(x) { return 760 + 150 * Math.sin(x / 540 + 2.2); },
    safe(x) { return this.shore(x) + this.shW(x); },
    reefY(x) { return this.shore(x) - (1320 + 210 * Math.sin(x / 430 + 0.6)); },
    inland(x) { return this.safe(x) + 800; },
    appear(x, y) { const g = 0.62 * Math.abs(x - this.portX) / 2600 + 0.55 * Math.max(0, y - this.safe(x)) / 800; return 2029 + 21 * g * g; },
    inPort(x, y) { return Math.abs(x - this.portX) < 300 && y < this.safe(x) + 300; },
    inShelf(x, y) { return x > 2240 && x < 2960 && y > this.safe(x) + 440; },
    strip(fa, fb, za, zb, fill, op) {
      const A = [], B = [];
      for (let x = 0; x <= this.X1; x += 40) { A.push(this.P(x, fa(x), za)); B.push(this.P(x, fb(x), zb)); }
      return h('path', { d: this.pd(A.concat(B.reverse())), fill, opacity: op == null ? 1 : op });
    },
    curve(f, z, stroke, w, dash, op) {
      const A = []; for (let x = 0; x <= this.X1; x += 30) A.push(this.P(x, f(x), z));
      return h('path', { d: this.pd(A, true), fill: 'none', stroke, strokeWidth: w, strokeDasharray: dash, opacity: op == null ? 1 : op });
    },
    bldg(b, g, accent) {
      const P = this.P.bind(this), pd = this.pd.bind(this), C = this.C, e = [];
      const x1 = b.x - b.w / 2, x2 = b.x + b.w / 2, y1 = b.y - b.d / 2, y2 = b.y + b.d / 2;
      const zb = b.zb, zs = zb + (b.stilt == null ? 4.5 : b.stilt), zt = zs + b.h * g, ov = b.ov == null ? 9 : b.ov;
      e.push(h('path', { d: pd([P(x1 + 14, y1 + 14, zb), P(x2 + 22, y1 + 14, zb), P(x2 + 22, y2 + 22, zb), P(x1 + 14, y2 + 22, zb)]), fill: '#05090E', opacity: .55 }));
      e.push(h('path', { d: pd([P(x1, y1, zs), P(x2, y1, zs), P(x2, y1, zb), P(x1, y1, zb)]), fill: C.void }));
      e.push(h('path', { d: pd([P(x2, y1, zs), P(x2, y2, zs), P(x2, y2, zb), P(x2, y1, zb)]), fill: '#070D14' }));
      e.push(h('path', { d: pd([P(x1, y1, zt), P(x2, y1, zt), P(x2, y1, zs), P(x1, y1, zs)]), fill: C.f1 }));
      e.push(h('path', { d: pd([P(x2, y1, zt), P(x2, y2, zt), P(x2, y2, zs), P(x2, y1, zs)]), fill: C.f2 }));
      e.push(h('path', { d: pd([P(x1 - ov, y1 - ov, zt), P(x2 + ov, y1 - ov, zt), P(x2 + ov, y2 + ov, zt), P(x1 - ov, y2 + ov, zt)]), fill: C.top, stroke: '#AFBDC7', strokeWidth: 1 }));
      if (b.deck) e.push(h('path', { d: pd([P(x1 + 10, y1 + 10, zt + .4), P(x2 - 10, y1 + 10, zt + .4), P(x2 - 10, y2 - 10, zt + .4), P(x1 + 10, y2 - 10, zt + .4)]), fill: 'none', stroke: C.green, strokeWidth: 1.4, strokeDasharray: '5 4' }));
      if (accent) e.push(h('path', { d: pd([P(x1 - ov, y1 - ov, zt), P(x2 + ov, y1 - ov, zt), P(x2 + ov, y2 + ov, zt), P(x1 - ov, y2 + ov, zt)]), fill: 'none', stroke: C.coral, strokeWidth: 2 }));
      return e;
    },
    cyl(cx, cy, r, zb, zt, fill, fillTop) {
      const P = this.P.bind(this), pd = this.pd.bind(this), pts = [], all = [];
      for (let i = 0; i <= 20; i++) { const a = -135 * Math.PI / 180 + (i / 20) * (TAU * 0.5); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; all.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      return [h('path', { d: pd(pts.map(p => P(p[0], p[1], zb)).concat(pts.map(p => P(p[0], p[1], zt)).reverse())), fill }),
        h('path', { d: pd(all.map(p => P(p[0], p[1], zt))), fill: fillTop, stroke: '#AFBDC7', strokeWidth: 1 })];
    },
    blocks() {
      if (this._b) return this._b;
      let s = 7; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const B = [];
      for (let x = 70; x <= this.X1 - 70; x += 148) {
        if (Math.round(x / 148) % 7 === 6) continue;
        for (let r = 0; r < 5; r++) {
          const y = this.safe(x) + 104 + r * 148;
          if (y > this.inland(x) - 70) break;
          if (this.inPort(x, y) || this.inShelf(x, y)) continue;
          const ap = this.appear(x, y); if (ap > 2050.5) continue;
          B.push({ x, y, w: 108, d: 96, h: 13 + rnd() * 13, zb: 15, stilt: 4.5, ap, deck: rnd() > 0.72 });
        }
      }
      return (this._b = B);
    },
    specials() {
      if (this._sp) return this._sp;
      const px = this.portX, S = [], uniX = px + 760;
      S.push({ x: uniX, y: this.safe(uniX) + 130, w: 340, d: 74, h: 15, zb: 15, stilt: 6, ov: 14, ap: 2037 });
      S.push({ x: px - 520, y: this.safe(px - 520) + 150, w: 180, d: 130, h: 17, zb: 15, stilt: 5, ov: 12, ap: 2042 });
      S.push({ x: px + 60, y: this.shore(px) + 30, w: 280, d: 150, h: 32, zb: 2, stilt: 5, ov: 12, ap: 2032, layer: 'TRANSPORT' });
      for (let i = 0; i < 5; i++) { const x = 340 + i * 600; S.push({ x, y: this.shore(x) + 330 + (i % 2) * 120, w: 96, d: 88, h: 12, zb: 2, stilt: 9, ov: 11, ap: 2030 + i * 1.4, deck: 1, layer: 'SAFETY' }); }
      for (let c = 0; c < 6; c++) { const x = 1180 + c * 128; for (let r = 0; r < 3; r++) S.push({ x, y: this.safe(x) + 655 + r * 62, w: 112, d: 22, h: 2.5, zb: 15, stilt: 3.5, ov: 2, ap: 2030 + c * 0.12, layer: 'ENERGY' }); }
      S.push({ x: px + 210, y: this.safe(px + 210) + 250, w: 104, d: 66, h: 6, zb: 15, stilt: 1, ov: 6, ap: 2031, layer: 'ENERGY' });
      S.push({ x: px - 170, y: this.safe(px - 170) + 190, w: 142, d: 96, h: 9, zb: 15, stilt: 2, ov: 8, ap: 2030, layer: 'WATER' });
      S.push({ x: px - 330, y: this.safe(px - 330) + 190, w: 142, d: 96, h: 9, zb: 15, stilt: 2, ov: 8, ap: 2036, layer: 'WATER' });
      return (this._sp = S);
    },
    vessel(cx, cy) {
      const P = this.P.bind(this), pd = this.pd.bind(this), C = this.C, e = [];
      const hull = [[-150, -34], [110, -34], [168, 0], [110, 34], [-150, 34]].map(p => [cx + p[0], cy + p[1]]);
      const lo = hull.map(p => P(p[0], p[1], -8)), hi = hull.map(p => P(p[0], p[1], 4));
      e.push(h('path', { d: pd([hi[0], hi[1], lo[1], lo[0]]), fill: '#8CA0AF' }));
      e.push(h('path', { d: pd([hi[1], hi[2], lo[2], lo[1]]), fill: '#6E8494' }));
      e.push(h('path', { d: pd(hi), fill: '#C3CFD8', stroke: '#AFBDC7', strokeWidth: 1 }));
      e.push(this.bldg({ x: cx - 96, y: cy, w: 74, d: 56, h: 26, zb: 4, stilt: 0, ov: 5 }, 1));
      e.push(this.cyl(cx + 6, cy - 14, 22, 4, 34, '#8A6A2A', C.amber), this.cyl(cx + 6, cy + 14, 22, 4, 34, '#8A6A2A', C.amber));
      return e;
    },
    city(year, L) {
      const P = this.P.bind(this), pd = this.pd.bind(this), C = this.C, g = [], X1 = this.X1;
      const shore = x => this.shore(x), safe = x => this.safe(x), reef = x => this.reefY(x);
      const offs = [0, -190, -460, -860, -1750], fills = ['#162733', '#12212C', '#0F1B25', '#0C161F'];
      for (let i = 0; i < 4; i++) g.push(this.strip(x => shore(x) + offs[i], x => shore(x) + offs[i + 1], 0, 0, fills[i]));
      // reef
      g.push(this.curve(reef, 0, '#14313D', 1.4, '10 10', L.ECOLOGY ? .9 : .12));
      for (let bkt = 0; bkt < 3; bkt++) {
        let d = '';
        for (let x = 20; x <= X1; x += 44) {
          const age = year - (2032 + 16 * Math.abs(x - this.portX) / 2600); if (age <= 0) continue;
          if (clamp(Math.floor(age / 4), 0, 2) !== bkt) continue;
          const p = P(x, reef(x) + (((x * 7) % 90) - 45), 1.5), s = 3 + bkt * 1.6;
          d += 'M' + (p[0] - s).toFixed(1) + ',' + p[1].toFixed(1) + 'L' + p[0].toFixed(1) + ',' + (p[1] - s * 1.7).toFixed(1) + 'L' + (p[0] + s).toFixed(1) + ',' + p[1].toFixed(1) + 'Z ';
        }
        if (d) g.push(h('path', { d, fill: C.coral, opacity: L.ECOLOGY ? (0.45 + bkt * 0.22) : 0.08 }));
      }
      // shallows and mangroves
      g.push(this.strip(shore, safe, 2, 2, '#16242F'));
      g.push(this.curve(shore, 2, '#22404F', 1.2));
      let mg = '';
      for (let x = 15; x <= X1; x += 34) for (let j = 0; j < 3; j++) {
        const y = shore(x) + (safe(x) - shore(x)) * (0.22 + j * 0.3 + ((x * 13) % 17) / 90);
        if (year - (2028 + 14 * Math.abs(x - this.portX) / 2600 + ((x * j * 7) % 11) * 0.35) <= 0) continue;
        const p = P(x, y, 2), s = 3;
        mg += 'M' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + 'l' + (-s) + ',' + (-s * 1.5) + 'm' + s + ',' + (s * 1.5) + 'l0,' + (-s * 2.1) + 'm0,' + (s * 2.1) + 'l' + s + ',' + (-s * 1.5) + ' ';
      }
      if (mg) g.push(h('path', { d: mg, fill: 'none', stroke: C.green, strokeWidth: 1.1, opacity: L.ECOLOGY ? .7 : .07 }));
      // terrace at +15 m
      g.push(this.strip(safe, x => this.inland(x), 15, 15, '#1B2A36'));
      g.push(this.strip(safe, safe, 15, 2, '#0D1620'));
      g.push(this.curve(safe, 15, C.coral, 2.2, null, L.SAFETY ? 1 : .25));
      const spineY = x => safe(x) + 62;
      g.push(this.curve(spineY, 15.6, C.cyan, 2.6, null, L.TRANSPORT ? .95 : .15));
      // nuclear shelf at +20 m
      if (year >= 2034) {
        const sx = 2260, ex = 2980, f0 = x => safe(x) + 470, f1 = x => safe(x) + 800, A = [], B = [];
        for (let x = sx; x <= ex; x += 40) { A.push(P(x, f0(x), 20)); B.push(P(x, f1(x), 20)); }
        g.push(h('path', { d: pd(A.concat(B.reverse())), fill: '#20303C', opacity: L.ENERGY ? 1 : .25 }));
      }
      // buildings, far to near
      const items = this.blocks().map(b => ({ b })).concat(this.specials().map(b => ({ b })));
      items.sort((a, b) => (a.b.x - a.b.y) - (b.b.x - b.b.y));
      items.forEach(it => {
        const gr = clamp((year - it.b.ap) / 2.5, 0, 1); if (gr <= 0) return;
        const ok = it.b.layer ? L[it.b.layer] : 1;
        g.push(h('g', { opacity: (ok ? 1 : 0.18) * (0.25 + 0.75 * gr) }, this.bldg(it.b, 0.35 + 0.65 * gr, year - it.b.ap < 2.5)));
      });
      // reactors
      [[2330, 2035, 24, 30, 640], [2440, 2035, 24, 30, 640], [2600, 2040, 42, 52, 660], [2790, 2045, 42, 52, 660]].forEach(r => {
        const gr = clamp((year - r[1]) / 2.5, 0, 1); if (gr <= 0) return;
        g.push(h('g', { opacity: L.ENERGY ? (0.3 + 0.7 * gr) : 0.18 }, this.cyl(r[0], this.safe(r[0]) + r[4], r[2], 20, 20 + r[3] * (0.4 + 0.6 * gr), '#8A6A2A', C.amber)));
      });
      // port
      const px = this.portX, py = this.shore(px) + 170;
      if (year >= 2028) {
        g.push(h('path', { d: pd([P(px - 330, py - 120, 2), P(px + 330, py - 120, 2), P(px + 330, py + 90, 2), P(px - 330, py + 90, 2)]), fill: '#1A2833', stroke: '#2A3F4F', strokeWidth: 1, opacity: L.TRANSPORT ? 1 : .2 }));
        let cr = '';
        for (let i = 0; i < 4; i++) { const cx = px - 240 + i * 160; cr += pd([P(cx, py - 100, 2), P(cx, py - 100, 44), P(cx, py + 40, 44), P(cx, py + 40, 30)], true) + ' '; }
        g.push(h('path', { d: cr, fill: 'none', stroke: C.cyan, strokeWidth: 1.8, opacity: L.TRANSPORT ? .9 : .15 }));
      }
      // floating plants offshore
      [{ x: px + 120, ap: 2029 }, { x: px + 520, ap: 2034 }].forEach(p => {
        const gr = clamp((year - p.ap) / 1.2, 0, 1); if (gr <= 0) return;
        g.push(h('g', { opacity: L.ENERGY ? gr : .18 }, this.vessel(p.x, this.shore(p.x) - 780)));
      });
      // labels
      [560, 1480, 2560].forEach(x => { const p = P(x, this.safe(x), 15); g.push(h('text', { x: p[0] - 84, y: p[1] - 20, fill: C.coral, fontSize: 13 }, '+15 m')); });
      return h('svg', { viewBox: '-40 -120 1500 930', width: '100%', preserveAspectRatio: 'xMidYMid meet' }, g);
    }
  };

  // numbers from our final presentation (Global HackAtom Final 2026)
  const POP = [[2027, 0], [2032, 3000], [2037, 20000], [2042, 70000], [2050, 180000]];
  const MW = [[2027, 0], [2029, 15], [2034, 100], [2040, 400], [2046, 800], [2048, 1200]];
  const WAT = [[2027, 0], [2032, 10000], [2037, 20000], [2042, 35000], [2050, 50000]];
  const STAGE = [
    [2032, 'Stage I · Foundation', 'Site studies, port, first houses, water system, solar power.'],
    [2037, 'Stage II · City formation', 'First small modular reactor, hospital, technical college, first factories.'],
    [2042, 'Stage III · Industry and science', 'Nuclear expansion, university, research centres, nuclear medicine.'],
    [2050, 'Stage IV · Mature city', 'About 1.2 GW of firm power, full public transport, complete emergency systems.']
  ];
  const interp = (pairs, y) => {
    if (y <= pairs[0][0]) return pairs[0][1];
    for (let i = 0; i < pairs.length - 1; i++) if (y <= pairs[i + 1][0]) { const a = pairs[i], b = pairs[i + 1]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
    return pairs[pairs.length - 1][1];
  };
  const L = { ENERGY: 1, WATER: 1, TRANSPORT: 1, ECOLOGY: 1, SAFETY: 1 };
  const slider = document.getElementById('atollYear');
  function render() {
    const y = +slider.value;
    host.replaceChildren(V.city(y, L));
    document.getElementById('aYear').textContent = y;
    document.getElementById('aPop').textContent = fmt(interp(POP, y));
    document.getElementById('aMW').textContent = fmt(MW.reduce((a, p) => y >= p[0] ? p[1] : a, 0)) + ' MW';
    document.getElementById('aWat').textContent = fmt(interp(WAT, y));
    const st = STAGE.find(s => y <= s[0]) || STAGE[3];
    document.getElementById('aStage').textContent = st[1];
    document.getElementById('aStageText').textContent = st[2];
  }
  slider.addEventListener('input', render);
  document.querySelectorAll('#atollLayers button').forEach(b => b.addEventListener('click', () => {
    L[b.dataset.l] = L[b.dataset.l] ? 0 : 1; b.setAttribute('aria-pressed', String(!!L[b.dataset.l]));
    if (window.SFX) SFX.click(); render();
  }));
  render();
})();
