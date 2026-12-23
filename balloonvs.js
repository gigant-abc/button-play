/* ふうせんたいせん: 1つのボタンで順番に押し合い、風船を割った方が負け */
Core.register({ id: 'balloonvs', icon: '🆚', create(C) {
  const TH = [3, 4, 5, 6, 8, 10, 12, 15, 18, 20], COL = ['#ff6b8b', '#ffcc33', '#6ee0ff', '#9dff7a', '#d28bff', '#ff9a4a'];
  const sel = [null, null];
  const slotOf = i => C.slots.find(s => s.id === sel[i]);
  const label = i => C.t(i ? 'second' : 'first');
  const nameOf = i => { const s = slotOf(i); return (s && s.name) || label(i); };
  let th, cnt, col, turn = 0, phase = 'pick', step = 0, scanIdx = 0, scanT = 0, readyT = 0, th0 = 0, squash = 0, bits = [], t = 0, tt = 0, loser = -1, speakT = null, marked = false, said = false, fan = false;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const announce = i => { clearTimeout(speakT); speakT = setTimeout(() => C.speak(label(i)), 450); };
  function newRound() { th = C.pick(TH); cnt = 0; col = C.pick(COL); turn = 0; phase = 'play'; bits = []; t = 0; loser = -1; marked = said = fan = false; announce(0); }
  const askSay = () => { clearTimeout(speakT); speakT = setTimeout(() => C.speak(step ? (C.lang === 'ja' ? 'こうこうは だれ？' : 'Who is player 2?') : (C.lang === 'ja' ? 'せんこうは だれ？' : 'Who is player 1?')), 350); };
  askSay();
  const tiles = (W, H) => { const m = Math.min(W, H), r = Math.min(m * 0.12, W * 0.14); return C.slots.map((s, k) => ({ id: s.id, s, x: W * (k % 2 ? 0.7 : 0.3), y: H * (k < 2 ? 0.36 : 0.7), r })); };
  const nextFree = from => { for (let q = 1; q <= 4; q++) { const k = (from + q) % 4; if (C.slots[k].id !== sel[0]) return k; } return from; };
  scanIdx = 0;

  function face(g, i, cx, cy, r, a) {
    const s = slotOf(i);
    if (s && s.img) { C.drawFaceImg(g, s.img, cx, cy, r, a); return; }
    g.save(); g.globalAlpha = a; g.fillStyle = i ? '#6ee0ff' : '#ffcc33'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.fillStyle = '#222'; g.font = r * 1.1 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i ? '😎' : '😀', cx, cy + r * 0.05); g.restore();
  }
  const geo = (W, H, m) => ({ px: W / 2 + m * 0.2, base: H - m * 0.05, ch: m * 0.2, tr: m * 0.07 });
  function hose(g, kx, ky, m, W, H) {
    const P = geo(W, H, m), nx = P.px, ny = P.base - P.ch * 0.82;
    g.strokeStyle = '#8d93b8'; g.lineWidth = Math.max(4, m * 0.012); g.lineCap = 'round';
    g.beginPath(); g.moveTo(nx, ny); g.bezierCurveTo(nx - m * 0.02, ny - m * 0.1, kx + m * 0.1, ky + m * 0.12, kx, ky + 4); g.stroke();
    if (squash > 0) for (let q = 0; q < 4; q++) { const tt2 = Math.min(1, (1 - squash) * 1.3 + q * 0.12), u = 1 - tt2;
      const x = u * u * u * nx + 3 * u * u * tt2 * (nx - m * 0.02) + 3 * u * tt2 * tt2 * (kx + m * 0.1) + tt2 * tt2 * tt2 * kx, y = u * u * u * ny + 3 * u * u * tt2 * (ny - m * 0.1) + 3 * u * tt2 * tt2 * (ky + m * 0.12) + tt2 * tt2 * tt2 * (ky + 4);
      g.fillStyle = 'rgba(255,255,255,' + (0.7 * squash) + ')'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
  }
  function pump(g, W, H, m) {
    const P = geo(W, H, m), x = P.px, w = m * 0.07, top = P.base - P.ch, hy = top - m * 0.1 + P.tr * squash;
    g.fillStyle = '#3a4478'; g.fillRect(x - m * 0.12, P.base, m * 0.24, m * 0.025);
    g.fillStyle = '#cfd6ff'; g.fillRect(x - 3, hy + m * 0.02, 6, top - hy);
    g.fillStyle = '#ff6b8b'; g.fillRect(x - w / 2, top, w, P.ch);
    g.fillStyle = '#2a315e'; g.fillRect(x - w * 0.62, top - 4, w * 1.24, 8);
    g.fillStyle = '#ffcc33'; g.fillRect(x - m * 0.08, hy - 8, m * 0.16, 16);
  }

  return {
    destroy() { clearTimeout(speakT); },
    press() {
      if (phase === 'pick') {
        const T4 = tiles(C.W, C.H); let k = -1;
        if (C.lastInput === 'pointer') { T4.forEach((q, i) => { if (Math.hypot(C.px - q.x, C.py - q.y) < q.r * 1.2) k = i; }); } else k = scanIdx;
        if (k < 0 || T4[k].id === sel[0]) return;
        sel[step] = T4[k].id; C.chime(step + 2);
        if (step === 0) { step = 1; scanIdx = nextFree(k); scanT = 0; askSay(); } else { phase = 'ready'; readyT = 0; clearTimeout(speakT); C.fanfare(); }
        return;
      }
      if (phase === 'ready') return;
      if (phase === 'result' && t > 4.5) { newRound(); return; }
      if (phase !== 'play') return;
      cnt++; squash = 1;
      if (cnt >= th) {
        loser = turn; phase = 'pop'; t = 0; clearTimeout(speakT); C.pop();
        const cx = C.W / 2, cy = C.H * 0.5; for (let i = 0; i < 80; i++) { const a = C.rand(0, 6.283), s = C.rand(100, 520); bits.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, c: i % 3 ? col : C.pick(COL), life: 0, r: C.rand(4, 9) }); }
      } else {
        C.tone(820 + cnt * 55, 0.32, 'triangle', 0.13, 1250 + cnt * 75); C.noise(0.28, 0.05, 7500);
        turn = 1 - turn; announce(turn);
      }
    },
    update(dt) {
      tt += dt; squash = Math.max(0, squash - dt * 4); t += dt;
      if (phase === 'pick') { scanT += dt; if (scanT > 1.6) { scanT = 0; scanIdx = step === 0 ? (scanIdx + 1) % 4 : nextFree(scanIdx); } return; }
      if (phase === 'ready') { readyT += dt; if (readyT > 2.2) newRound(); return; }
      bits.forEach(b => { b.life += dt; b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }); bits = bits.filter(b => b.life < 2.4);
      if (phase === 'pop' && t > 1.2) { phase = 'result'; t = 0; }
      if (phase === 'result') {
        if (!marked && t > 0.15) { marked = true; C.tone(1200, 0.12, 'square', 0.1, 300); C.noise(0.1, 0.15, 5000); setTimeout(() => { C.tone(1000, 0.12, 'square', 0.1, 260); C.noise(0.1, 0.15, 5000); }, 180); }
        if (!fan && t > 0.7) { fan = true; C.fanfare(); }
        if (!said && t > 1.0) { said = true; const w = 1 - loser; C.speak(nameOf(w) + (Core.lang === 'ja' ? ' の かち！' : ' wins!')); }
        if (t > 8) newRound();
      }
    },
    draw(g, W, H) {
      const m = Math.min(W, H), bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0e1b4d'); bg.addColorStop(1, '#3a2a78'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (phase === 'pick') {
        g.fillStyle = '#fff'; g.font = '700 ' + Math.max(22, m * 0.075) + 'px sans-serif'; g.fillText(step ? (C.lang === 'ja' ? 'こうこうは だれ？' : 'Who is player 2?') : (C.lang === 'ja' ? 'せんこうは だれ？' : 'Who is player 1?'), W / 2, H * 0.13);
        tiles(W, H).forEach((q, k) => {
          const taken = q.id === sel[0], act = !taken && k === scanIdx;
          if (act) { g.strokeStyle = '#ffcc33'; g.lineWidth = 8; g.beginPath(); g.arc(q.x, q.y, q.r * (1.16 + 0.04 * Math.sin(tt * 8)), 0, 7); g.stroke(); }
          if (q.s.img) C.drawFaceImg(g, q.s.img, q.x, q.y, q.r, taken ? 0.35 : 1); else { g.globalAlpha = taken ? 0.35 : 1; g.fillStyle = ['#ffcc33', '#6ee0ff', '#ff9ab0', '#9dff7a'][k]; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); g.fillStyle = '#222'; g.font = q.r * 1.1 + 'px sans-serif'; g.fillText(['🙂', '😎', '😊', '😄'][k], q.x, q.y + q.r * 0.05); g.globalAlpha = 1; }
          g.fillStyle = taken ? '#8892c0' : '#fff'; g.font = '700 ' + Math.max(16, m * 0.045) + 'px sans-serif'; g.fillText(taken ? C.t('first') : (q.s.name || ''), q.x, q.y + q.r * 1.32);
        });
        return;
      }
      if (phase === 'ready') {
        const r = Math.min(m * 0.18, W * 0.18), k = clamp(readyT / 0.4);
        [0, 1].forEach(i => { const cx = W * (i ? 0.74 : 0.26), cy = H * 0.46; g.globalAlpha = k; g.fillStyle = '#ffcc33'; g.font = '700 ' + Math.max(18, m * 0.055) + 'px sans-serif'; g.fillText(label(i), cx, cy - r * 1.4); face(g, i, cx, cy, r, 1); g.globalAlpha = 1; });
        g.fillStyle = '#fff'; g.font = '900 ' + m * 0.12 + 'px sans-serif'; g.fillText('VS', W / 2, H * 0.46);
        return;
      }
      if (phase === 'play' || phase === 'pop') {
        // 顔と順番
        const fr = m * 0.1, ys = fr * 1.7;
        [0, 1].forEach(i => {
          const cx = i ? W - fr * 1.9 : fr * 1.9, act = phase === 'play' && turn === i, sc = act ? 1 + 0.05 * Math.sin(tt * 8) : 0.88;
          if (act) { g.strokeStyle = '#ffcc33'; g.lineWidth = 7; g.beginPath(); g.arc(cx, ys, fr * sc * 1.18, 0, 7); g.stroke(); }
          face(g, i, cx, ys, fr * sc, act ? 1 : 0.5);
          g.fillStyle = act ? '#ffcc33' : '#aab3d6'; g.font = '700 ' + Math.max(18, m * 0.05) + 'px sans-serif'; g.fillText(label(i), cx, ys + fr * 1.55);
        });
      }
      if (phase === 'play') {
        const k = cnt / th, r = m * (0.09 + 0.17 * k) * (1 + squash * 0.1), rx = r, ry = r * 1.18 * (1 - squash * 0.05), cx = W / 2, cy = H * 0.52 + Math.sin(tt * 1.6) * 5;
        hose(g, cx, cy + ry, m, W, H);
        g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(cx - 10, cy + ry); g.lineTo(cx + 10, cy + ry); g.lineTo(cx, cy + ry + 14); g.fill();
        g.fillStyle = 'rgba(255,255,255,.38)'; g.beginPath(); g.ellipse(cx - rx * 0.35, cy - ry * 0.35, rx * 0.16, ry * 0.26, -0.6, 0, 7); g.fill();
        pump(g, W, H, m);
      }
      if (phase === 'result') {
        const r = Math.min(m * 0.19, W * 0.2), cy = H * 0.46, lw = m * 0.04;
        [0, 1].forEach(i => {
          const cx = W * (i ? 0.74 : 0.26), win = i !== loser;
          g.fillStyle = '#aab3d6'; g.font = '700 ' + Math.max(16, m * 0.045) + 'px sans-serif'; g.fillText(label(i), cx, cy - r * 1.35);
          face(g, i, cx, cy, r, win ? 1 : 0.7);
          g.lineCap = 'round'; g.lineWidth = lw;
          if (win) { const p = clamp((t - 0.15) / 0.35); if (p > 0) { g.strokeStyle = '#ff2d4a'; g.beginPath(); g.arc(cx, cy, r * 1.1, -1.5708, -1.5708 + 6.283 * p); g.stroke(); } }
          else {
            const p1 = clamp((t - 0.15) / 0.16), p2 = clamp((t - 0.33) / 0.16), d = r * 0.85; g.strokeStyle = '#2f6bff';
            if (p1 > 0) { g.beginPath(); g.moveTo(cx - d, cy - d); g.lineTo(cx - d + 2 * d * p1, cy - d + 2 * d * p1); g.stroke(); }
            if (p2 > 0) { g.beginPath(); g.moveTo(cx + d, cy - d); g.lineTo(cx + d - 2 * d * p2, cy - d + 2 * d * p2); g.stroke(); }
          }
          const tx = clamp((t - 0.5) / 0.3); g.globalAlpha = tx; g.font = '700 ' + m * 0.1 + 'px sans-serif';
          g.fillStyle = win ? '#ffcc33' : '#8fb4ff'; g.fillText(win ? C.t('win') : C.t('lose'), cx, cy + r * 1.5); g.globalAlpha = 1;
        });
      }
      bits.forEach(b => { g.globalAlpha = Math.max(0, 1 - b.life / 2.4); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); }); g.globalAlpha = 1;
    }
  };
} });
