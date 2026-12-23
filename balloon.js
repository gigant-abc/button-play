Core.register({ id: 'balloon', icon: '🎈', create(C) {
  const TH = [3, 4, 5, 6, 8, 10, 12, 15, 18, 20], COL = ['#ff6b8b', '#ffcc33', '#6ee0ff', '#9dff7a', '#d28bff', '#ff9a4a'];
  let th, cnt, col, photo = null, pCount = 0, pNext = C.pick([3, 4, 5]), pIdx = 0, shown = [], squash = 0, bits = [], away = 0, tt = 0, floatY = 0;
  const next = () => {
    th = C.pick(TH); cnt = 0; col = C.pick(COL); squash = 0; away = 0; photo = null; pCount++;
    if (pCount >= pNext) { pCount = 0; pNext = C.pick([3, 4, 5]); const L = C.photoList(); if (L.length) { photo = L[pIdx % L.length]; pIdx++; } }
  };
  next();
  const geo = (W, H, m) => ({ px: W / 2 + m * 0.2, base: H - m * 0.05, ch: m * 0.22, tr: m * 0.075 });
  function hose(g, kx, ky, m, W, H) {
    const P = geo(W, H, m), nx = P.px, ny = P.base - P.ch * 0.82;
    g.strokeStyle = '#8d93b8'; g.lineWidth = Math.max(4, m * 0.012); g.lineCap = 'round';
    g.beginPath(); g.moveTo(nx, ny); g.bezierCurveTo(nx - m * 0.02, ny - m * 0.1, kx + m * 0.1, ky + m * 0.12, kx, ky + 4); g.stroke();
    if (squash > 0) { // 空気の流れ
      for (let q = 0; q < 4; q++) { const t = Math.min(1, (1 - squash) * 1.3 + q * 0.12), u = 1 - t;
        const x = u * u * u * nx + 3 * u * u * t * (nx - m * 0.02) + 3 * u * t * t * (kx + m * 0.1) + t * t * t * kx, y = u * u * u * ny + 3 * u * u * t * (ny - m * 0.1) + 3 * u * t * t * (ky + m * 0.12) + t * t * t * (ky + 4);
        g.fillStyle = 'rgba(255,255,255,' + (0.7 * squash) + ')'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
    }
  }
  function pump(g, W, H, m) {
    const P = geo(W, H, m), x = P.px, w = m * 0.07, top = P.base - P.ch, hy = top - m * 0.1 + P.tr * squash;
    g.fillStyle = '#3a4478'; g.beginPath(); g.roundRect ? g.roundRect(x - m * 0.12, P.base, m * 0.24, m * 0.025, 6) : g.rect(x - m * 0.12, P.base, m * 0.24, m * 0.025); g.fill();
    g.fillStyle = '#cfd6ff'; g.fillRect(x - 3, hy + m * 0.02, 6, top - hy);             // ピストン棒
    g.fillStyle = '#ff6b8b'; g.fillRect(x - w / 2, top, w, P.ch);                         // 筒
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x - w / 2 + 4, top + 4, 6, P.ch - 8);
    g.fillStyle = '#2a315e'; g.fillRect(x - w * 0.62, top - 4, w * 1.24, 8);               // 筒の口
    g.fillStyle = '#ffcc33'; g.fillRect(x - m * 0.08, hy - 8, m * 0.16, 16);               // 持ち手
  }
  return {
    press() {
      if (away > 0) return; cnt++; squash = 1;
      if (cnt >= th) {
        C.pop(); const m = Math.min(C.W, C.H), cx = C.W / 2, cy = C.H * 0.45;
        for (let i = 0; i < 70; i++) { const a = C.rand(0, 6.283), s = C.rand(100, 480); bits.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, c: i % 3 ? col : C.pick(COL), life: 0, r: C.rand(4, 9) }); }
        C.chime(4); away = 1.4;
        if (photo) { shown.push({ s: photo, x: cx, y: cy, life: 0 }); C.sayName(photo); C.fanfare(); }
      } else { C.tone(820 + cnt * 55, 0.32, 'triangle', 0.13, 1250 + cnt * 75); C.tone(1640 + cnt * 110, 0.28, 'sine', 0.04, 2400 + cnt * 120); C.noise(0.28, 0.05, 7500); }
    },
    update(dt) {
      tt += dt; squash = Math.max(0, squash - dt * 4); floatY = Math.sin(tt * 1.6) * 6;
      bits.forEach(b => { b.life += dt; b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }); bits = bits.filter(b => b.life < 2.2);
      shown.forEach(o => o.life += dt); shown = shown.filter(o => o.life < 3.2);
      if (away > 0) { away -= dt; if (away <= 0) next(); }
    },
    draw(g, W, H) {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0e1b4d'); bg.addColorStop(1, '#3a2a78'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const m = Math.min(W, H), cx = W / 2, cy = H * 0.45 + floatY;
      if (away <= 0) {
        const k = cnt / th, r = m * (0.1 + 0.2 * k) * (1 + squash * 0.1), rx = r, ry = r * 1.18 * (1 - squash * 0.05);
        hose(g, cx, cy + ry, m, W, H);
        g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(cx - 10, cy + ry); g.lineTo(cx + 10, cy + ry); g.lineTo(cx, cy + ry + 14); g.fill();
        if (photo) { C.drawFaceImg(g, photo.img, cx, cy - ry * 0.05, Math.min(rx, ry) * 0.62, 0.95); }
        g.fillStyle = 'rgba(255,255,255,.38)'; g.beginPath(); g.ellipse(cx - rx * 0.35, cy - ry * 0.35, rx * 0.16, ry * 0.26, -0.6, 0, 7); g.fill();
      }
      pump(g, W, H, m);
      shown.forEach(o => { const k = o.life / 3.2, r = m * (0.12 + 0.14 * Math.min(1, o.life * 2.5)); C.drawFaceImg(g, o.s.img, o.x, o.y - o.life * m * 0.06, r, k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1); });
      bits.forEach(b => { g.globalAlpha = Math.max(0, 1 - b.life / 2.2); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); }); g.globalAlpha = 1;
    }
  };
} });
