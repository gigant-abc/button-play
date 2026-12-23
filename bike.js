/* じてんしゃ: 山・海・砂漠・街をゴールまで走り、途中の敵をタイミングよく叩いて点数をかせぐ */
Core.register({ id: 'bike', icon: '🚲', create(C) {
  const SEC = 6000, L = SEC * 4 - 200, BX = 0.4;
  const EV = [
    { d: 2400, e: '🐝', p: 10, sweep: 0.9, zone: 0.12, size: 0.17, k: 'bee' }, { d: 5200, e: '🐝', p: 10, sweep: 0.8, zone: 0.12, size: 0.17, k: 'bee' },
    { d: 8200, e: '🦀', p: 30, sweep: 0.75, zone: 0.11, size: 0.22, k: 'animal' }, { d: 12900, e: '🐍', p: 30, sweep: 0.7, zone: 0.11, size: 0.22, k: 'animal' },
    { d: 19000, e: '🐕', p: 30, sweep: 0.65, zone: 0.1, size: 0.22, k: 'animal' }, { d: 22000, e: '🤖', p: 100, sweep: 0.5, zone: 0.085, size: 0.3, k: 'robot' }
  ];
  const BIO = [
    { s0: '#5db6ff', s1: '#d9f2ff', ground: '#5fae5c', road: '#9adf8f' }, { s0: '#46aef2', s1: '#c8efff', ground: '#f1d9a0', road: '#fff3cf' },
    { s0: '#ff8f55', s1: '#ffe2a6', ground: '#e8b968', road: '#fff0c8' }, { s0: '#2c3278', s1: '#ff9a6a', ground: '#43445c', road: '#ffd86b' }
  ];
  const TX = { ja: { score: 'スコア', pt: 'てん', hit: 'たたけ！', goal: 'ゴール！', hint: 'ボタンを おして たたこう！', go: 'ボタンを おしつづけて すすもう', flee: 'にげた', again: 'もういちど' },
               en: { score: 'Score', pt: 'pts', hit: 'Hit it!', goal: 'Goal!', hint: 'Press to smack it!', go: 'Hold the button to ride', flee: 'Gone', again: 'Again' } };
  const T = () => TX[C.lang === 'ja' ? 'ja' : 'en'];
  let rider = null, scanIdx = 0, scanT = 0, off = 0, speed = 0, ang = 0, held = false, phase = 'pick', evI = 0, score = 0, fight = null, pops = [], conf = [], tt = 0, goalT = 0, M = 600, startHint = 0;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const hsh = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const tri = x => Math.abs(2 * (x - Math.floor(x + 0.5)));
  const hg = wx => M * 0.045 * (Math.sin(wx * 0.0032) + 0.6 * Math.sin(wx * 0.0087 + 1.7));
  const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  function reset() { off = 0; speed = 0; held = false; phase = rider ? 'ride' : 'pick'; evI = 0; score = 0; fight = null; pops = []; conf = []; goalT = 0; startHint = 0; }

  /* ---------- 背景（地形ごと） ---------- */
  function groundAndRoad(g, W, H, b, gy) {
    g.fillStyle = b.ground; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, gy - hg(off + x - W * BX)); g.lineTo(W + 8, H); g.fill();
    g.strokeStyle = b.road; g.lineWidth = Math.max(4, M * 0.012); g.lineCap = 'butt';
    for (let x = 0; x <= W; x += 8) { const wx = off + x - W * BX; if (Math.floor(wx / 120) % 2) continue; const y1 = gy - hg(wx) + M * 0.045, y2 = gy - hg(wx + 8) + M * 0.045; g.beginPath(); g.moveTo(x, y1); g.lineTo(x + 8, y2); g.stroke(); }
  }
  function nearObjs(g, W, gy, sp, draw) {
    const k0 = Math.floor((off - W * BX) / sp) - 1, k1 = Math.floor((off + W) / sp) + 1;
    for (let k = k0; k <= k1; k++) { if (hsh(k + sp) < 0.35) continue; const wx = k * sp + hsh(k * 3.1) * sp * 0.5, x = W * BX + wx - off, y = gy - hg(wx); draw(x, y, hsh(k * 7.7)); }
  }
  function sunAt(g, W, gy, col, px, py, r) { g.fillStyle = col; g.beginPath(); g.arc(W * px, gy * py, r, 0, 7); g.fill(); }
  function drawBiome(g, W, H, i, a) {
    const b = BIO[i], gy = H * 0.74, m = M; g.globalAlpha = a;
    const gr = g.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, b.s0); gr.addColorStop(1, b.s1); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (i === 0) {
      sunAt(g, W, gy, '#ffe36b', 0.8, 0.2, m * 0.07);
      g.fillStyle = '#fff'; for (let c = 0; c < 4; c++) { const cx = (((c * 380 - off * 0.08) % (W + 300)) + W + 300) % (W + 300) - 150; g.beginPath(); g.ellipse(cx, gy * (0.18 + c * 0.07), m * 0.1, m * 0.035, 0, 0, 7); g.fill(); }
      g.fillStyle = '#9bb4d6'; g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= W + 6; x += 6) { const wx = x + off * 0.15; g.lineTo(x, gy - m * 0.1 - (Math.abs(Math.sin(wx * 0.0018)) * 0.6 + Math.abs(Math.sin(wx * 0.0043 + 1)) * 0.4) * m * 0.34); } g.lineTo(W, gy); g.fill();
      g.fillStyle = '#7cc47a'; g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= W + 6; x += 6) { const wx = x + off * 0.4; g.lineTo(x, gy - m * 0.05 - (Math.sin(wx * 0.004) * 0.5 + 0.5) * m * 0.13); } g.lineTo(W, gy); g.fill();
      groundAndRoad(g, W, H, b, gy);
      nearObjs(g, W, gy, 240, (x, y, h) => { const s = m * (0.07 + h * 0.05); g.fillStyle = '#6b4a2b'; g.fillRect(x - 4, y - s * 0.4, 8, s * 0.4); g.fillStyle = '#2f8a4a'; for (let t = 0; t < 3; t++) { g.beginPath(); g.moveTo(x - s * (0.4 - t * 0.08), y - s * (0.3 + t * 0.3)); g.lineTo(x, y - s * (1.0 + t * 0.3)); g.lineTo(x + s * (0.4 - t * 0.08), y - s * (0.3 + t * 0.3)); g.fill(); } });
    } else if (i === 1) {
      const hy = gy - m * 0.2, sg = g.createLinearGradient(0, hy, 0, gy); sg.addColorStop(0, '#2b9be0'); sg.addColorStop(1, '#8fdcf8'); g.fillStyle = sg; g.fillRect(0, hy, W, H);
      sunAt(g, W, gy, '#fff4b0', 0.78, 0.22, m * 0.08);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; for (let r = 0; r < 6; r++) for (let q = 0; q < 8; q++) { const y = hy + (r + 0.5) * (m * 0.2 / 6), x = ((((q * 140 + r * 53 - off * (0.12 + r * 0.05)) % (W + 140)) + W + 140) % (W + 140)) - 70; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 6, x + 28, y); g.stroke(); }
      for (let q = 0; q < 3; q++) { const bx = ((((q * 520 - off * 0.1) % (W + 400)) + W + 400) % (W + 400)) - 200, by = hy + m * 0.05; g.fillStyle = '#7a4a2a'; g.fillRect(bx - 20, by, 40, 8); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(bx, by - 4); g.lineTo(bx, by - 40); g.lineTo(bx + 26, by - 4); g.fill(); }
      groundAndRoad(g, W, H, b, gy);
      nearObjs(g, W, gy, 420, (x, y, h) => { const s = m * (0.16 + h * 0.06); g.strokeStyle = '#7a5a3a'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 0.2, y - s * 0.5, x + s * 0.05, y - s); g.stroke(); g.fillStyle = '#2faa55'; for (let t = 0; t < 5; t++) { g.beginPath(); g.ellipse(x + s * 0.05 + Math.cos(t * 1.26) * s * 0.28, y - s + Math.sin(t * 1.26) * s * 0.08 - 4, s * 0.3, s * 0.07, t * 1.26 * 0.5, 0, 7); g.fill(); } });
    } else if (i === 2) {
      sunAt(g, W, gy, '#ffcf6b', 0.7, 0.3, m * 0.13); g.fillStyle = 'rgba(255,230,160,.35)'; g.beginPath(); g.arc(W * 0.7, gy * 0.3, m * 0.19, 0, 7); g.fill();
      [[0.12, '#f2c987', 0.14, 0.003, 0.10], [0.35, '#e6ae63', 0.11, 0.005, 0.05]].forEach(([par, col, amp, f, base]) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= W + 6; x += 6) { const wx = x + off * par; g.lineTo(x, gy - m * base - (Math.sin(wx * f) * 0.5 + 0.5) * m * amp); } g.lineTo(W, gy); g.fill(); });
      groundAndRoad(g, W, H, b, gy);
      nearObjs(g, W, gy, 330, (x, y, h) => { if (h < 0.5) { const s = m * (0.1 + h * 0.1); g.fillStyle = '#3c9a52'; g.fillRect(x - s * 0.1, y - s, s * 0.2, s); g.fillRect(x - s * 0.35, y - s * 0.7, s * 0.12, s * 0.4); g.fillRect(x - s * 0.35, y - s * 0.7, s * 0.3, s * 0.1); g.fillRect(x + s * 0.23, y - s * 0.55, s * 0.12, s * 0.35); g.fillRect(x + s * 0.0, y - s * 0.55, s * 0.3, s * 0.1); } else { g.fillStyle = '#b98a58'; g.beginPath(); g.ellipse(x, y - 6, m * 0.05, m * 0.03, 0, 0, 7); g.fill(); } });
    } else {
      sunAt(g, W, gy, '#ffd58a', 0.25, 0.62, m * 0.09);
      [[0.15, '#2b2f6e', 60, 0.12, 0.2], [0.4, '#1e2252', 90, 0.16, 0.3]].forEach(([par, col, w, mn, rg]) => {
        const k0 = Math.floor(off * par / w) - 1, k1 = Math.floor((off * par + W) / w) + 1; g.fillStyle = col;
        for (let k = k0; k <= k1; k++) { const h = m * (mn + hsh(k * 5.3 + w) * rg), x = k * w - off * par; g.fillRect(x, gy - h - m * 0.02, w - 6, h + m * 0.02);
          g.fillStyle = 'rgba(255,220,120,.75)'; for (let wy = 0; wy < h - 10; wy += 18) for (let wxx = 8; wxx < w - 14; wxx += 16) if (hsh(k * 13 + wy * 3 + wxx) > 0.55) g.fillRect(x + wxx, gy - h + wy, 7, 9); g.fillStyle = col; }
      });
      groundAndRoad(g, W, H, b, gy);
      nearObjs(g, W, gy, 300, (x, y, h) => { const s = m * 0.2; g.strokeStyle = '#2a2a3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s); g.lineTo(x + s * 0.2, y - s); g.stroke(); const gl = g.createRadialGradient(x + s * 0.2, y - s, 0, x + s * 0.2, y - s, s * 0.45); gl.addColorStop(0, 'rgba(255,230,150,.9)'); gl.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x + s * 0.2, y - s, s * 0.45, 0, 7); g.fill(); });
    }
    g.globalAlpha = 1;
  }
  function goalArch(g, W, H) {
    const gy = H * 0.74, x = W * BX + (L - off); if (x < -200 || x > W + 200) return; const y = gy - hg(L), s = M * 0.38;
    g.fillStyle = '#fff'; g.fillRect(x - s * 0.5 - 6, y - s, 12, s); g.fillRect(x + s * 0.5 - 6, y - s, 12, s);
    for (let i = 0; i < 12; i++) { g.fillStyle = (i % 2) ? '#fff' : '#222'; g.fillRect(x - s * 0.5 + i * (s / 12), y - s, s / 12, s * 0.12); g.fillStyle = (i % 2) ? '#222' : '#fff'; g.fillRect(x - s * 0.5 + i * (s / 12), y - s + s * 0.12, s / 12, s * 0.12); }
    g.fillStyle = '#ffcc33'; g.font = '700 ' + s * 0.18 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GOAL', x, y - s * 1.14);
  }

  /* ---------- 自転車 ---------- */
  function bike(g, W, H) {
    const gy = H * 0.74, wx = off, y0 = gy - hg(wx), a = Math.atan2(-(hg(wx + 30) - hg(wx - 30)), 60), r = M * 0.09, bounce = Math.sin(ang * 2) * speed * 0.5;
    g.save(); g.translate(W * BX, y0); g.rotate(a);
    const by = -r + 6, w1 = [-r * 1.5, by], w2 = [r * 1.5, by];
    [w1, w2].forEach(w => { g.strokeStyle = '#222'; g.lineWidth = 7; g.beginPath(); g.arc(w[0], w[1], r, 0, 7); g.stroke(); g.lineWidth = 2; for (let i = 0; i < 8; i++) { const q = ang + i * 0.785; g.beginPath(); g.moveTo(w[0], w[1]); g.lineTo(w[0] + Math.cos(q) * r, w[1] + Math.sin(q) * r); g.stroke(); } });
    const sx = -r * 0.3, sy = by - r * 1.35 + bounce, hx = r * 1.3, hy = by - r * 1.5;
    g.strokeStyle = '#ff5577'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(w1[0], w1[1]); g.lineTo(0, by); g.lineTo(sx, sy + r * 0.2); g.moveTo(0, by); g.lineTo(hx - 4, hy + r * 0.2); g.lineTo(sx, sy + r * 0.2); g.moveTo(0, by); g.lineTo(w2[0], w2[1]); g.moveTo(hx - 4, hy + r * 0.2); g.lineTo(hx + 10, hy - 4); g.stroke();
    const px = Math.cos(ang) * r * 0.4, py = by + Math.sin(ang) * r * 0.4, qx = -px, qy = by - Math.sin(ang) * r * 0.4;
    g.strokeStyle = '#334'; g.lineWidth = 7; g.beginPath(); g.moveTo(sx, sy + r * 0.2); g.lineTo(px, py); g.moveTo(sx, sy + r * 0.2); g.lineTo(qx, qy); g.moveTo(sx, sy + r * 0.2); g.lineTo(sx + r * 0.2, sy - r * 0.9); g.lineTo(hx - 6, hy + r * 0.1); g.stroke();
    const hr = r * 0.55, hxh = sx + r * 0.25, hyh = sy - r * 1.3, sl = C.slots.find(q => q.id === rider), p = sl && sl.img ? sl : null;
    if (p) C.drawFaceImg(g, p.img, hxh, hyh, hr); else { g.fillStyle = '#ffd7a8'; g.beginPath(); g.arc(hxh, hyh, hr, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(hxh + 6, hyh - 3, 3, 0, 7); g.arc(hxh - 8, hyh - 3, 3, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.arc(hxh, hyh + 4, 9, 0.2, 2.9); g.stroke(); }
    g.restore();
  }

  /* ---------- 敵との戦い ---------- */
  function startFight() {
    const e = EV[evI]; speed = 0; phase = 'fight';
    fight = { e, t: 0, mt: 0, sub: 'aim', st: 0, tries: 0, hit: false, fromX: 0.5, buzz: 0 };
    C.speak(T().hit); C.tone(880, 0.12, 'square', 0.12); C.tone(1320, 0.18, 'square', 0.1, null, 0.12);
  }
  const barGeo = (W, H) => { const bw = Math.min(W * 0.82, 620), bh = M * 0.06; return { x0: W / 2 - bw / 2, bw, y: H * 0.31, bh }; };
  function endFight() { fight = null; phase = 'ride'; evI++; speed = 0; }
  function updFight(dt) {
    const f = fight; f.t += dt; f.st += dt;
    if (f.sub === 'aim') {
      f.mt += dt; f.pos = tri(f.mt / (2 * f.e.sweep)); f.buzz -= dt;
      if (f.e.k === 'bee' && f.buzz <= 0) { f.buzz = 0.11; C.tone(170 + Math.random() * 40, 0.1, 'sawtooth', 0.025); }
      if (f.t > 14) { f.sub = 'flee'; f.st = 0; }
    } else if (f.sub === 'swing') {
      if (f.st >= 0.22) {
        if (f.hit) { f.sub = 'win'; f.st = 0; score += f.e.p; pops.push({ x: C.W / 2, y: C.H * 0.22, txt: '+' + f.e.p, life: 0 }); C.noise(0.2, 0.45, 3500); C.tone(180, 0.3, 'square', 0.2, 50); C.chime(3); C.chime(4);
          for (let i = 0; i < 40; i++) { const a = C.rand(0, 6.283), s = C.rand(150, 520); conf.push({ x: C.W / 2, y: C.H * 0.3, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 100, c: C.pick(['#ff6b8b', '#ffcc33', '#6ee0ff', '#9dff7a', '#fff']), life: 0 }); } }
        else { f.tries++; f.sub = f.tries >= 3 ? 'flee' : 'miss'; f.st = 0; C.tone(300, 0.12, 'sine', 0.06, 200); }
      }
    } else if (f.sub === 'miss') { if (f.st > 0.5) { f.sub = 'aim'; } }
    else if (f.sub === 'win') { if (f.st > 1.2) endFight(); }
    else if (f.sub === 'flee') { if (f.st > 0.9) endFight(); }
  }
  function drawFight(g, W, H) {
    const f = fight, m = M, B = barGeo(W, H), e = f.e;
    g.fillStyle = 'rgba(5,7,30,.42)'; g.fillRect(0, 0, W, H);
    let ex = W / 2, ey = H * (e.size > 0.25 ? 0.22 : 0.19) + Math.sin(tt * 3) * m * 0.012, rot = 0, al = 1, sc = 1;
    if (e.k === 'bee') { ex += Math.sin(tt * 9) * m * 0.02; ey += Math.cos(tt * 11) * m * 0.015; }
    if (f.sub === 'miss' || (f.sub === 'swing' && !f.hit && f.st > 0.1)) { const k = f.sub === 'miss' ? f.st : f.st - 0.1; ex += Math.sin(k * 14) * m * 0.09 * Math.max(0, 1 - k * 1.6); }
    if (f.sub === 'win') { ex += f.st * W * 0.9; ey -= f.st * m * 0.25; rot = f.st * 14; al = Math.max(0, 1 - f.st / 1.1); }
    if (f.sub === 'flee') { ex += f.st * W * 0.8; ey -= f.st * m * 0.3; al = Math.max(0, 1 - f.st / 0.9); }
    g.save(); g.translate(ex, ey); g.rotate(rot); g.globalAlpha = al; g.font = m * e.size + 'px ' + EMO; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.e, 0, 0); g.restore();
    // メーター
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(B.x0, B.y, B.bw, B.bh);
    g.fillStyle = 'rgba(120,255,140,.55)'; g.fillRect(B.x0 + B.bw * (0.5 - e.zone), B.y, B.bw * e.zone * 2, B.bh);
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(B.x0, B.y, B.bw, B.bh);
    g.fillStyle = '#fff'; g.fillRect(W / 2 - 2, B.y - 6, 4, B.bh + 12);
    const pos = f.sub === 'aim' ? f.pos : f.fromX; const hx = B.x0 + B.bw * pos;
    let hy = B.y + B.bh / 2, hs = m * 0.1;
    if (f.sub === 'swing') { const k = clamp(f.st / 0.22), tx = f.hit ? W / 2 : hx, ty = f.hit ? ey : ey + m * 0.05; hy = hy + (ty - hy) * k; g.save(); g.translate(hx + (tx - hx) * k, hy); g.scale(1 + k * 0.8, 1 + k * 0.8); g.font = hs + 'px ' + EMO; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✋', 0, 0); g.restore(); }
    else if (f.sub === 'aim' || f.sub === 'miss') { g.font = hs + 'px ' + EMO; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✋', hx, hy); }
    g.fillStyle = '#fff'; g.font = '700 ' + Math.max(16, m * 0.045) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(f.sub === 'flee' ? T().flee : T().hint, W / 2, H * 0.92);
  }

  const LET = ['A', 'B', 'C', 'D'], PCOL = ['#ffcc33', '#6ee0ff', '#ff9ab0', '#9dff7a'];
  const tiles = (W, H) => { const m = Math.min(W, H), r = Math.min(m * 0.14, W * 0.15); return C.slots.map((s, k) => ({ id: s.id, s, k, x: W * (k % 2 ? 0.7 : 0.3), y: H * (k < 2 ? 0.38 : 0.72), r })); };
  const askText = () => (C.lang === 'ja' ? 'だれが のる？' : 'Who rides?');
  setTimeout(() => { if (phase === 'pick') C.speak(askText()); }, 400);
  return {
    destroy() {},
    _dbg: () => ({ phase, sub: fight && fight.sub, pos: fight && fight.pos, score }),
    press() {
      if (phase === 'pick') {
        const T4 = tiles(C.W, C.H); let k = -1;
        if (C.lastInput === 'pointer') T4.forEach((q, i) => { if (Math.hypot(C.px - q.x, C.py - q.y) < q.r * 1.2) k = i; }); else k = scanIdx;
        if (k < 0) return; rider = T4[k].id; phase = 'ride'; held = false; C.chime(2); C.fanfare(); return;
      }
      if (phase === 'ride') { held = true; startHint = 99; return; }
      if (phase === 'goal') { if (goalT > 5) reset(); return; }
      if (phase === 'fight' && fight && fight.sub === 'aim') { const f = fight; f.fromX = f.pos; f.hit = Math.abs(f.pos - 0.5) <= f.e.zone; f.sub = 'swing'; f.st = 0; C.whoosh(0.12); }
    },
    release() { held = false; },
    update(dt) {
      tt += dt; M = Math.min(C.W, C.H);
      if (phase === 'pick') { scanT += dt; if (scanT > 1.6) { scanT = 0; scanIdx = (scanIdx + 1) % 4; } return; }
      pops.forEach(p => p.life += dt); pops = pops.filter(p => p.life < 1.4);
      conf.forEach(c => { c.life += dt; c.vy += 700 * dt; c.x += c.vx * dt; c.y += c.vy * dt; }); conf = conf.filter(c => c.life < 2.2);
      if (phase === 'ride') {
        held = held || !!C.held; const slope = (hg(off + 20) - hg(off - 20)) / 40, tg = held ? 12 * (1 - clamp(slope * 1.5, -0.25, 0.35)) : 0;
        speed += (tg - speed) * Math.min(1, dt * (held ? 1.8 : 0.8)); if (speed < 0.03) speed = 0;
        ang += speed * dt; off += speed * dt * 85; startHint += dt;
        if (evI < EV.length && off >= EV[evI].d) startFight();
        else if (off >= L) { phase = 'goal'; goalT = 0; C.fanfare(); C.speak(T().goal); for (let i = 0; i < 120; i++) conf.push({ x: C.W * C.rand(0.2, 0.8), y: C.H * C.rand(-0.2, 0.2), vx: C.rand(-120, 120), vy: C.rand(0, 200), c: C.pick(['#ff6b8b', '#ffcc33', '#6ee0ff', '#9dff7a', '#d28bff']), life: 0 }); }
      } else if (phase === 'fight') updFight(dt);
      else if (phase === 'goal') { goalT += dt; speed *= Math.pow(0.35, dt); ang += speed * dt; off = Math.min(L + 500, off + speed * dt * 85); if (goalT > 14) reset(); }
    },
    draw(g, W, H) {
      if (phase === 'pick') {
        const m = M || Math.min(W, H); drawBiome(g, W, H, 0, 1); g.fillStyle = 'rgba(5,7,30,.5)'; g.fillRect(0, 0, W, H);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 ' + Math.max(22, m * 0.075) + 'px sans-serif'; g.fillText(askText(), W / 2, H * 0.13);
        tiles(W, H).forEach(q => {
          if (q.k === scanIdx) { g.strokeStyle = '#ffcc33'; g.lineWidth = 8; g.beginPath(); g.arc(q.x, q.y, q.r * (1.16 + 0.04 * Math.sin(tt * 8)), 0, 7); g.stroke(); }
          if (q.s.img) C.drawFaceImg(g, q.s.img, q.x, q.y, q.r, 1);
          else { g.fillStyle = PCOL[q.k]; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#1b2250'; g.font = '900 ' + q.r * 1.25 + 'px sans-serif'; g.fillText(LET[q.k], q.x, q.y + q.r * 0.06); }
          if (q.s.name) { g.fillStyle = '#fff'; g.font = '700 ' + Math.max(16, m * 0.045) + 'px sans-serif'; g.fillText(q.s.name, q.x, q.y + q.r * 1.32); }
        });
        return;
      }
      const bi = Math.min(3, Math.floor(off / SEC)), fr = off - bi * SEC, tb = bi < 3 ? clamp((fr - (SEC - 700)) / 700) : 0;
      drawBiome(g, W, H, bi, 1); if (tb > 0) drawBiome(g, W, H, bi + 1, tb);
      goalArch(g, W, H); bike(g, W, H);
      if (phase === 'fight' && fight) drawFight(g, W, H);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      // スコアと進み具合
      const m = M; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect ? g.roundRect(W / 2 - m * 0.3, 10, m * 0.6, m * 0.11, 14) : g.rect(W / 2 - m * 0.3, 10, m * 0.6, m * 0.11); g.fill();
      g.fillStyle = '#ffe36b'; g.font = '700 ' + m * 0.065 + 'px sans-serif'; g.fillText(T().score + ' ' + score, W / 2, 10 + m * 0.045);
      const px0 = W / 2 - m * 0.3, pw = m * 0.6, py = 10 + m * 0.095; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(px0 + 8, py, pw - 16, 5); g.fillStyle = '#fff'; g.fillRect(px0 + 8, py, (pw - 16) * clamp(off / L), 5);
      EV.forEach(v => { g.fillStyle = v.d <= off ? 'rgba(255,255,255,.35)' : '#ffcc33'; g.beginPath(); g.arc(px0 + 8 + (pw - 16) * v.d / L, py + 2.5, 4, 0, 7); g.fill(); });
      g.font = m * 0.05 + 'px ' + EMO; g.fillText('🚲', px0 + 8 + (pw - 16) * clamp(off / L), py - 2);
      if (phase === 'ride' && startHint < 4 && off < 400) { g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '700 ' + Math.max(16, m * 0.045) + 'px sans-serif'; g.fillText(T().go, W / 2, H * 0.3); }
      pops.forEach(p => { g.globalAlpha = Math.max(0, 1 - p.life / 1.4); g.fillStyle = '#ffe36b'; g.strokeStyle = '#a05a00'; g.lineWidth = 6; g.font = '900 ' + m * 0.13 + 'px sans-serif'; g.strokeText(p.txt, p.x, p.y - p.life * m * 0.15); g.fillText(p.txt, p.x, p.y - p.life * m * 0.15); g.globalAlpha = 1; });
      conf.forEach(c => { g.globalAlpha = Math.max(0, 1 - c.life / 2.2); g.fillStyle = c.c; g.fillRect(c.x, c.y, 9, 9); }); g.globalAlpha = 1;
      if (phase === 'goal') {
        const k = clamp(goalT / 0.6); g.fillStyle = 'rgba(5,7,30,' + 0.55 * k + ')'; g.fillRect(0, 0, W, H); g.globalAlpha = k;
        g.fillStyle = '#ffcc33'; g.font = '900 ' + m * 0.14 + 'px sans-serif'; g.fillText(T().goal, W / 2, H * 0.3);
        g.fillStyle = '#fff'; g.font = '900 ' + m * 0.2 + 'px sans-serif'; g.fillText(score + ' ' + T().pt, W / 2, H * 0.5);
        const st = score >= 180 ? 3 : score >= 90 ? 2 : 1; g.font = m * 0.12 + 'px sans-serif'; for (let i = 0; i < 3; i++) { g.fillStyle = i < st ? '#ffcc33' : 'rgba(255,255,255,.25)'; g.fillText('★', W / 2 + (i - 1) * m * 0.14, H * 0.7); }
        if (goalT > 5) { g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '700 ' + m * 0.045 + 'px sans-serif'; g.fillText(T().again, W / 2, H * 0.86); } g.globalAlpha = 1;
      }
    }
  };
} });
