/* はなび: 東京電力「くらしTEPCO web」の花火解説にある種類を再現（割物・小割物・ポカ物）。大・中の2サイズ。 */
Core.register({ id: 'hanabi', icon: '🎆', create(C) {
  const COL = ['#ff2a3a', '#2f7bff', '#35ff6a', '#ffd21f', '#c04dff', '#ff3fa8', '#19e0ff', '#ff8a1f', '#ffffff'];
  const GOLD = '#ffc24a';
  const NAMES = {
    kiku: ['きく', 'Chrysanthemum'], henka: ['へんかぎく', 'Color-change'], botan: ['ぼたん', 'Peony'], shin: ['しんいり', 'Double ring'],
    kamuro: ['かむろ', 'Kamuro'], yanagi: ['やなぎ', 'Willow'], saishiki: ['さいしきやなぎ', 'Color willow'], heart: ['はーと', 'Heart'], star: ['ほし', 'Star'],
    senrin: ['せんりん', 'Many small blooms'], yashi: ['やし', 'Palm'], hachihou: ['まんげきょう', 'Kaleidoscope'], hiyusei: ['ひゆうせい', 'Flying stars'],
    hachi: ['はち', 'Bees'], karai: ['からい', 'Thunder flowers']
  };
  const KINDS = Object.keys(NAMES);
  let amb = null, cheerI = 0, clapD = 4.6, sky = null, skyH = 0, quiet = 0, started = false, st = 'idle', stT = 0, qT = 0, gapD = 4.5, cancel = false, clap = null, crowd = null, crowdKey = '', rockets = [], ps = [], faces = [], ev = [], n = 0, idle = 0, tt = 0, lastKind = '', label = null;
  const m = () => Math.min(C.W, C.H);
  try { document.fonts.load('40px "Yuji Syuku"', 'きくぼたん'); } catch (e) {}

  /* ---- sounds ---- */
  const whistle = d => { C.tone(650, d, 'sine', 0.07, 2300); C.tone(655, d, 'triangle', 0.035, 2330); C.noise(Math.min(d, 1.2), 0.025, 6000); };
  const boomM = f => { C.noise(0.9, 0.32, 1800); C.tone(f, 0.45, 'sine', 0.34, 55); C.tone(f * 2.2, 0.12, 'square', 0.06, 90); crackle(5, 0.25); };
  const boomL = () => { C.tone(78, 1.5, 'sine', 0.6, 26); C.tone(52, 1.9, 'sine', 0.45, 22); C.noise(2.0, 0.42, 420); C.noise(0.5, 0.25, 1500); setTimeout(() => { C.tone(60, 1.2, 'sine', 0.25, 24); C.noise(1.3, 0.16, 300); }, 330); crackle(7, 0.35); };
  function crackle(k, spread) { for (let i = 0; i < k; i++) setTimeout(() => C.noise(0.05, 0.12, 5000), 150 + Math.random() * spread * 1000 + i * 40); }
  const shuru = () => { C.noise(0.8, 0.05, 3500); C.tone(900, 0.7, 'sawtooth', 0.02, 1500); };

  /* ---- particle helpers ---- */
  const DRAG = 1.6;
  function P(x, y, vx, vy, o) { ps.push(Object.assign({ x, y, px: x, py: y, vx, vy, life: 0, max: 1.6, col: '#fff', col2: null, g: 0.1, sz: 3, k: DRAG, trail: true, jit: 0 }, o)); }
  const v0 = R => R * DRAG / 0.9;      // initial speed so a star reaches ~R
  function sphere(x, y, R, cnt, o, jitter = 0.35) { for (let i = 0; i < cnt; i++) { const a = C.rand(0, 6.283), s = v0(R) * C.rand(1 - jitter, 1); P(x, y, Math.cos(a) * s, Math.sin(a) * s, o(i)); } }
  function ring(x, y, R, cnt, o) { for (let i = 0; i < cnt; i++) { const a = i / cnt * 6.283, s = v0(R); P(x, y, Math.cos(a) * s, Math.sin(a) * s, o(i)); } }
  function shape(x, y, R, pts, o) { pts.forEach((p, i) => P(x, y, p[0] * v0(R), p[1] * v0(R), o(i))); }
  const heartPts = () => { const r = []; for (let i = 0; i < 64; i++) { const t = i / 64 * 6.283; r.push([16 * Math.pow(Math.sin(t), 3) / 16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); } return r; };
  const starPts = () => { const v = []; for (let i = 0; i < 5; i++) { const a = -1.5708 + i * 4 * Math.PI / 5; v.push([Math.cos(a), Math.sin(a)]); } const r = []; for (let e = 0; e < 5; e++) { const a = v[e], b = v[(e + 1) % 5]; for (let j = 0; j < 14; j++) { const u = j / 14; r.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } } return r; };

  function burst(kind, big, x, y) {
    const R = m() * (big ? 0.4 : 0.23), z = big ? 1.5 : 1, sz = big ? 6.5 : 5;
    const c1 = C.pick(COL.slice(0, 8)), c2 = Math.random() < 0.35 ? c1 : C.pick(COL.filter(c => c !== c1));
    label = { t: 0, text: NAMES[kind][Core.lang === 'ja' ? 0 : 1] + (Core.lang === 'ja' ? (big ? '　おおだま' : '　ちゅうだま') : (big ? ' (large)' : ' (medium)')) };
    big ? boomL() : boomM(C.rand(130, 210));
    switch (kind) {
      case 'kiku': sphere(x, y, R, 80 * z | 0, i => ({ col: i % 2 ? c1 : c2, sz, max: 2.0, g: 0.12 })); break;
      case 'henka': { const cc = C.pick(COL.filter(c => c !== c1)); sphere(x, y, R, 90 * z | 0, () => ({ col: c1, col2: cc, sz, max: 2.2, g: 0.12 })); break; }
      case 'botan': sphere(x, y, R * 0.9, 90 * z | 0, i => ({ col: i % 3 ? '#fff6d8' : c1, sz: sz + 1.5, max: 1.25, g: 0.06, trail: false }), 0.12); break;
      case 'shin': ring(x, y, R, 56 * z | 0, i => ({ col: c1, sz, max: 1.9, g: 0.08 })); ring(x, y, R * 0.5, 36 * z | 0, i => ({ col: '#fff', sz, max: 1.9, g: 0.08 })); break;
      case 'kamuro': sphere(x, y, R, 110 * z | 0, () => ({ col: GOLD, sz: sz - 0.5, max: 3.6, g: 0.16, k: 1.1, jit: 1 }), 0.4); break;
      case 'yanagi': sphere(x, y, R * 0.75, 90 * z | 0, () => ({ col: GOLD, sz: sz - 0.5, max: 3.8, g: 0.2, k: 1.9, jit: 1 })); break;
      case 'saishiki': sphere(x, y, R * 0.75, 90 * z | 0, () => ({ col: c1, col2: c2, sz: sz - 0.5, max: 3.8, g: 0.2, k: 1.9 })); break;
      case 'heart': shape(x, y, R * 0.85, heartPts(), () => ({ col: '#ff2a5a', sz, max: 2.3, g: 0.02, k: DRAG })); break;
      case 'star': shape(x, y, R * 0.85, starPts(), () => ({ col: '#ffe36b', sz, max: 2.3, g: 0.02 })); break;
      case 'senrin': { const k = big ? 9 : 7; for (let i = 0; i < k; i++) { const a = i / k * 6.283, px = x + Math.cos(a) * R * 0.75, py = y + Math.sin(a) * R * 0.75, cc = C.pick(COL); ev.push({ t: 0.45, fn: () => { sphere(px, py, R * 0.3, 34, () => ({ col: cc, sz: sz - 0.5, max: 1.3, g: 0.08 })); C.noise(0.15, 0.12, 3000); } }); } sphere(x, y, R * 0.4, 30, () => ({ col: '#fff', sz, max: 1.0 })); break; }
      case 'yashi': for (let r = 0; r < 12; r++) { const a = r / 12 * 6.283; for (let j = 0; j < 4; j++) { const s = v0(R) * (0.55 + j * 0.15); P(x, y, Math.cos(a) * s, Math.sin(a) * s, { col: r % 2 ? c1 : c2, sz: sz + 3, max: 1.7, g: 0.1 }); } } break;
      case 'hachihou': for (let r = 0; r < 8; r++) { const a = r / 8 * 6.283; for (let j = 0; j < 7; j++) { const s = v0(R) * (0.4 + j * 0.1); P(x, y, Math.cos(a) * s, Math.sin(a) * s, { col: r % 2 ? c1 : c2, sz: sz, max: 1.8, g: 0.08 }); } } break;
      case 'hiyusei': sphere(x, y, R * 0.7, 26 * z | 0, () => ({ col: C.pick(COL), sz: sz + 1, max: 2.6, g: 0.02, k: 0.8, jit: 3 })); break;
      case 'hachi': shuru(); sphere(x, y, R * 0.6, 16 * z | 0, () => ({ col: C.pick(['#ffcc33', '#ff9a4a', '#fff']), sz: sz + 1, max: 2.6, g: 0.02, k: 0.7, jit: 5, spin: C.rand(-9, 9) })); break;
      case 'karai': { const k = big ? 34 : 24; for (let i = 0; i < k; i++) { const a = C.rand(0, 6.283), d = Math.sqrt(Math.random()) * R * 0.9, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; ev.push({ t: i / k * 1.1 + 0.05, fn: () => { C.noise(0.06, 0.28, 5500); C.tone(1800, 0.05, 'square', 0.05, 300); flash(px, py, big ? 60 : 42); } }); } break; }
    }
  }
  const flashes = []; const flash = (x, y, r) => flashes.push({ x, y, r, life: 0 });


  /* ---- 写真の輪郭を花火の粒にする（端末内だけで処理） ---- */
  function edgePoints(slot) {
    if (slot._pts && slot._ptsFor === slot.img) return slot._pts;
    const N = 96, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(slot.img, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, gray = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) gray[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
    const mag = new Float32Array(N * N), all = [];
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x, gx = -gray[i - N - 1] - 2 * gray[i - 1] - gray[i + N - 1] + gray[i - N + 1] + 2 * gray[i + 1] + gray[i + N + 1];
      const gy = -gray[i - N - 1] - 2 * gray[i - N] - gray[i - N + 1] + gray[i + N - 1] + 2 * gray[i + N] + gray[i + N + 1];
      const mg = Math.hypot(gx, gy), dx = x - N / 2, dy = y - N / 2; if (dx * dx + dy * dy > (N / 2 - 2) * (N / 2 - 2)) continue; mag[i] = mg; all.push(mg);
    }
    all.sort((a, b) => a - b); const th = all[Math.floor(all.length * 0.88)] || 1, pts = [];
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x; if (mag[i] < th) continue;
      let r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, gg, b, 1), k = 255 / mx;
      pts.push({ x: (x - N / 2) / (N / 2), y: (y - N / 2) / (N / 2), c: 'rgb(' + Math.min(255, r * k | 0) + ',' + Math.min(255, gg * k | 0) + ',' + Math.min(255, b * k | 0) + ')' });
    }
    while (pts.length > 650) pts.splice(Math.floor(Math.random() * pts.length), 1);
    slot._pts = pts; slot._ptsFor = slot.img; return pts;
  }
  function portrait(slot, x, y, big) {
    const R = m() * (big ? 0.36 : 0.24), T = 0.9, f = DRAG / (1 - Math.exp(-DRAG * T));
    edgePoints(slot).forEach(q => P(x, y, q.x * R * f, q.y * R * f, { col: q.c, sz: big ? 4.5 : 3.6, max: 3.4, g: 0.012, trail: false, glow: 1 }));
    ring(x, y, R * 1.15, 30, () => ({ col: '#fff', sz: 3, max: 1.2, g: 0.02 }));
    faces.push({ img: slot.img, x, y, R, life: -0.8, max: 3.3 });
  }

  function launch(big) {
    const kind = (() => { let k; do { k = C.pick(KINDS); } while (k === lastKind); lastKind = k; return k; })();
    const D = big ? 2.0 : 1.55, y0 = C.H, ty = C.H * (big ? C.rand(0.14, 0.3) : C.rand(0.26, 0.48));
    rockets.push({ x: C.W * C.rand(0.2, 0.8), y0, ty, y: y0, t: 0, D, big, kind, phase: 'rise', hush: 0 });
    whistle(D - 0.06);
  }

  function buildCrowd(W, H) {
    const key = W + 'x' + H; if (crowd && crowdKey === key) return crowd; crowdKey = key;
    const K = 2, cvs = document.createElement('canvas'); cvs.width = W * K; cvs.height = H * K; const g = cvs.getContext('2d'); g.scale(K, K);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const base = Math.min(H * 0.15, W * 0.14);
    [[0.78, '#0b1230', 0.75], [1, '#010208', 1]].forEach(([sc, col, hs], row) => {
      g.fillStyle = col; let x = row ? 0 : base * 0.25;
      while (x < W + base) {
        const kid = rnd() < 0.22, hh = base * hs * (kid ? 0.62 : 0.9 + rnd() * 0.2), r = hh * 0.17, top = H - hh;
        g.beginPath(); g.arc(x, top + r, r, 0, 7); g.fill();
        g.beginPath(); g.moveTo(x - r * 2.3, H); g.quadraticCurveTo(x - r * 2.4, top + r * 2.4, x, top + r * 2.1); g.quadraticCurveTo(x + r * 2.4, top + r * 2.4, x + r * 2.3, H); g.fill();
        if (!kid && rnd() < 0.12) { g.beginPath(); g.arc(x + r * 0.6, top - r * 1.1, r * 0.62, 0, 7); g.fill(); g.fillRect(x + r * 0.1, top - r * 0.6, r * 1.0, r * 1.2); }
        if (rnd() < 0.15) { g.fillRect(x - r * 0.2, top - r * 0.5, r * 0.4, r * 0.6); g.beginPath(); g.ellipse(x, top - r * 0.3, r * 1.15, r * 0.35, 0, 0, 7); g.fill(); }
        x += r * (3.2 + rnd() * 2.2);
      }
    });
    return (crowd = cvs);
  }
  return {
    press() {
      idle = 0; n++; started = true;
      const photos = C.photoList();
      if (n % 4 === 0 && photos.length) {
        const p = photos[(n / 4 - 1) % photos.length | 0], big = Math.random() < 0.4, y0 = C.H, ty = C.H * C.rand(0.3, 0.45), D = 1.6;
        rockets.push({ x: C.W * C.rand(0.3, 0.7), y0, ty, y: y0, t: 0, D, big, kind: 'face', face: p, phase: 'rise', hush: 0 }); whistle(D - 0.06); return;
      }
      launch(Math.random() < 0.4);
    },
    destroy() { if (clap) clap.stop(); if (amb) amb.stop(); },
    update(dt) {
      tt += dt; idle += dt;
      const busy0 = ps.length || rockets.length || faces.length || ev.length || flashes.length;
      if (started) {
        const fade = () => { if (amb) { amb.fadeOut(2.5); amb = null; } };
        if (busy0) fade();
        if (st === 'idle') { if (busy0) qT = 0; else { qT += dt; if (qT >= 2) { clap = C.playCheer(cheerI++); clapD = clap && clap.dur || 4; st = 'clap'; stT = 0; cancel = false; } } }
        else if (st === 'clap') { stT += dt; if (busy0) cancel = true; if (stT >= clapD) { if (cancel) { st = 'idle'; qT = 0; } else { st = 'gap'; stT = 0; gapD = C.rand(4, 5); } } }
        else if (st === 'gap') { if (busy0) { st = 'idle'; qT = 0; } else { stT += dt; if (stT >= gapD) { amb = C.playAmbience(); st = 'amb'; } } }
        else if (st === 'amb') { if (busy0) { st = 'idle'; qT = 0; } }
      }
      rockets = rockets.filter(r => {
        if (r.phase === 'rise') {
          r.t += dt; const u = Math.min(1, r.t / r.D); r.y = r.y0 + (r.ty - r.y0) * (1 - (1 - u) * (1 - u));
          if (Math.random() < 0.9) P(r.x + C.rand(-2, 2), r.y + 8, C.rand(-12, 12), C.rand(20, 60), { col: '#ffb060', sz: 2, max: 0.28, g: 0, k: 2, trail: false });
          if (u >= 1) { r.phase = 'hush'; r.hush = 0.3; }
        } else {
          r.hush -= dt; if (r.hush <= 0) {
            if (r.kind === 'face') { portrait(r.face, r.x, r.ty, r.big); C.sayName(r.face); r.big ? boomL() : boomM(190); C.chime(2); label = { t: 0, text: (r.face.name || (Core.lang === 'ja' ? 'おかお' : 'Portrait')) }; }
            else burst(r.kind, r.big, r.x, r.ty);
            return false;
          }
        }
        return true;
      });
      ev = ev.filter(e => { e.t -= dt; if (e.t <= 0) { e.fn(); return false; } return true; });
      const G = m();
      ps = ps.filter(p => {
        p.life += dt; p.px = p.x; p.py = p.y;
        if (p.jit) { p.vx += C.rand(-1, 1) * p.jit * G * 0.5 * dt; p.vy += C.rand(-1, 1) * p.jit * G * 0.5 * dt; }
        if (p.spin) { const c = Math.cos(p.spin * dt), s = Math.sin(p.spin * dt), vx = p.vx * c - p.vy * s; p.vy = p.vx * s + p.vy * c; p.vx = vx; }
        const d = Math.exp(-p.k * dt); p.vx *= d; p.vy = p.vy * d + p.g * G * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; return p.life < p.max;
      });
      faces = faces.filter(f => (f.life += dt) < f.max);
      flashes.forEach(f => f.life += dt); for (let i = flashes.length - 1; i >= 0; i--) if (flashes[i].life > 0.25) flashes.splice(i, 1);
      if (label) { label.t += dt; if (label.t > 3.5) label = null; }
    },
    draw(g, W, H) {
      const busy = ps.length || rockets.length || faces.length || ev.length || flashes.length || label;
      quiet = busy ? 0 : quiet + 1; if (quiet > 90) return;
      g.globalCompositeOperation = 'source-over';
      if (!sky || skyH !== H) { sky = g.createLinearGradient(0, 0, 0, H); [[0, '#05071a'], [0.6, '#080c26'], [0.85, '#161c3c'], [0.94, '#2a3258'], [1, '#3c4670']].forEach(([o, c]) => sky.addColorStop(o, c)); skyH = H; }
      g.globalAlpha = tt < 0.15 ? 1 : 0.26; g.fillStyle = sky; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter';
      rockets.forEach(r => { if (r.phase === 'rise') { g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(r.x, r.y, 3, 0, 7); g.fill(); } });
      ps.forEach(p => {
        const k = p.life / p.max, a = Math.max(0, 1 - k * k);
        let col = p.col; if (p.col2 && k > 0.5) col = p.col2;
        if (p.jit && !p.spin) { col = Math.random() < 0.15 ? '#fff' : col; }
        g.globalAlpha = a; g.strokeStyle = g.fillStyle = col;
        if (p.trail) { g.lineWidth = p.sz * 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke(); }
        g.beginPath(); g.arc(p.x, p.y, p.sz * (p.trail ? 0.55 : 1), 0, 7); g.fill();
      });
      flashes.forEach(f => { const a = 1 - f.life / 0.25; g.globalAlpha = a; const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); });
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      faces.forEach(f => { if (f.life < 0) return; const fi = Math.min(1, f.life / 1.4), fo = Math.min(1, (f.max - f.life) / 1.1), e = t => t * t * (3 - 2 * t); C.drawFaceImg(g, f.img, f.x, f.y, f.R * 0.98, 0.92 * e(fi) * e(Math.max(0, fo))); });
      g.drawImage(buildCrowd(W, H), 0, 0, W, H);
      if (label) { const fs = Math.max(34, Math.min(54, m() * 0.075)); g.globalAlpha = Math.max(0, Math.min(0.92, (3.5 - label.t) * 1.2)); g.font = fs + 'px "Yuji Syuku","Yuji Boku","Hiragino Mincho ProN","Yu Mincho",serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 8; g.fillStyle = '#fff3c4'; g.fillText(label.text, 84, H - 30); g.shadowBlur = 0; g.globalAlpha = 1; }
    }
  };
} });
