/* ボタンあそび core: input, audio, settings, photo registration (on-device only) */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const Core = window.Core = { games: [], W: 0, H: 0, held: false, game: null, cur: null };

  /* ---------- i18n ---------- */
  const T = {
    ja: {
      title: 'ボタンあそび', sub: 'どこをおしても うごくよ。ボタンでも あそべます。',
      back: 'もどる', settings: 'おとな用せってい', close: 'とじる',
      voice: '声・読み上げ', on: 'ON', off: 'OFF', scan: 'えらぶの切りかえ秒数',
      lang: 'ことば', people: '登録する人（写真と名前）', photoTake: '📷 撮影', photoPick: '🖼 えらぶ',
      rec: '🎙 声を録音', recStop: '■ 録音停止', clear: '消す', name: '名前', noName: 'ひと',
      note1: '写真と声は、この端末の中だけに保存されます。サーバーには送られません。',
      note2: 'ブラウザの履歴やサイトデータを消すと、登録も消えます。下のバックアップを時々取ってください。',
      export: 'バックアップを保存', import: 'バックアップを読み込む', backupData: 'バックアップ',
      chA: 'おふろ', chB: 'おさんぽ', chAe: '🛁', chBe: '🚶', choose: 'えらぶ のえらびもの',
      saved: '保存しました', micNg: 'この画面ではマイクが使えません。ホーム画面から開いた版で録音できます。',
      exportNg: 'この画面では保存できません。ホーム画面から開いた版でお試しください。',
      imported: '読み込みました', holdGear: '長押しで開きます',
      first: 'せんこう', second: 'こうこう', win: 'かち！', lose: 'まけ', vsFirst: '先攻の人', vsSecond: '後攻の人', slotN: '登録',
      common: '共通せってい', applause: '拍手（花火のあいだ）',
      games: { hanabi: 'はなび', rocket: 'ロケット', balloon: 'ふうせん ひとり', balloonvs: 'ふうせん たいせん', bike: 'じてんしゃ', choose: 'どっちがすき？', face: 'かお' },
      count: ['さん', 'に', 'いち', 'いまだ'], goal: 'ゴール', which: 'どっちがすき？'
    },
    en: {
      title: 'Button Play', sub: 'Tap anywhere. A button or any key works too.',
      back: 'Back', settings: 'Grown-up settings', close: 'Close',
      voice: 'Voice / read aloud', on: 'ON', off: 'OFF', scan: 'Seconds per switch in "Choose"',
      lang: 'Language', people: 'People (photo and name)', photoTake: '📷 Take', photoPick: '🖼 Choose',
      rec: '🎙 Record voice', recStop: '■ Stop', clear: 'Remove', name: 'Name', noName: 'Person',
      note1: 'Photos and voices stay on this device only. Nothing is uploaded.',
      note2: 'Clearing browser history or site data erases them. Please save a backup now and then.',
      export: 'Save backup', import: 'Load backup', backupData: 'Backup',
      chA: 'Bath', chB: 'Walk', chAe: '🛁', chBe: '🚶', choose: 'Choices in "Choose"',
      saved: 'Saved', micNg: 'The microphone is not available on this screen. Record from the version added to your Home Screen.',
      exportNg: 'Saving is not available on this screen. Try the Home Screen version.',
      imported: 'Loaded', holdGear: 'Press and hold to open',
      first: 'Player 1', second: 'Player 2', win: 'WIN!', lose: 'LOSE', vsFirst: 'Player 1 is', vsSecond: 'Player 2 is', slotN: 'Slot',
      common: 'Common settings', applause: 'Applause between fireworks',
      games: { hanabi: 'Fireworks', rocket: 'Rocket', balloon: 'Balloon (solo)', balloonvs: 'Balloon (versus)', bike: 'Bicycle', choose: 'Which one?', face: 'Faces' },
      count: ['three', 'two', 'one', 'go'], goal: 'You made it', which: 'Which do you like?'
    }
  };
  Core.t = k => (T[Core.lang] && T[Core.lang][k] != null ? T[Core.lang][k] : T.en[k]);
  Core.gname = id => T[Core.lang].games[id] || id;

  /* ---------- settings (localStorage, falls back to memory) ---------- */
  const mem = {};
  const lsGet = (k, d) => { try { const v = localStorage.getItem('bp_' + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } };
  const lsSet = (k, v) => { mem[k] = v; try { localStorage.setItem('bp_' + k, JSON.stringify(v)); } catch (e) {} };
  Core.s = { vsA: 1, vsB: 2, applause: true, voice: true, scan: 3, lang: '', chA: '', chB: '', chAe: '', chBe: '' };
  function loadS() {
    const s = lsGet('settings', {});
    Object.assign(Core.s, s);
    Core.lang = Core.s.lang || ((navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en');
  }
  Core.saveS = () => lsSet('settings', Core.s);
  Core.choice = side => ({ label: Core.s['ch' + side] || Core.t('ch' + side), emoji: Core.s['ch' + side + 'e'] || Core.t('ch' + side + 'e') });

  /* ---------- IndexedDB: people slots ---------- */
  let db = null; const memSlots = {};
  const openDB = () => new Promise(res => {
    try { const r = indexedDB.open('buttonplay', 1); r.onupgradeneeded = () => r.result.createObjectStore('slots', { keyPath: 'id' }); r.onsuccess = () => { db = r.result; res(); }; r.onerror = () => res(); r.onblocked = () => res(); } catch (e) { res(); }
  });
  const dbAll = () => new Promise(res => {
    if (!db) return res(Object.values(memSlots));
    try { const q = db.transaction('slots').objectStore('slots').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); } catch (e) { res([]); }
  });
  const dbPut = rec => { memSlots[rec.id] = rec; return new Promise(res => { if (!db) return res(false); try { const tx = db.transaction('slots', 'readwrite'); tx.objectStore('slots').put(rec); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); } }); };
  Core.slots = [1, 2, 3, 4].map(id => ({ id, name: '', photo: null, voice: null, img: null }));
  const mkImg = blob => new Promise(res => { if (!blob) return res(null); const u = URL.createObjectURL(blob); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = u; });
  async function loadSlots() {
    const recs = await dbAll();
    for (const r of recs) { const s = Core.slots.find(x => x.id === r.id); if (!s) continue; s.name = r.name || ''; s.photo = r.photo || null; s.voice = r.voice || null; s.img = await mkImg(s.photo); }
  }
  const saveSlot = s => dbPut({ id: s.id, name: s.name, photo: s.photo, voice: s.voice });
  Core.photoList = () => Core.slots.filter(s => s.img);
  const resizeToBlob = file => new Promise((res, rej) => {
    const u = URL.createObjectURL(file); const i = new Image();
    i.onload = () => {
      const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      const m = Math.min(i.width, i.height); g.drawImage(i, (i.width - m) / 2, (i.height - m) / 2, m, m, 0, 0, S, S);
      c.toBlob(b => { URL.revokeObjectURL(u); b ? res(b) : rej(); }, 'image/jpeg', 0.85);
    };
    i.onerror = () => { URL.revokeObjectURL(u); rej(); }; i.src = u;
  });

  /* ---------- audio ---------- */
  let ac = null;
  // iOS: a silent <audio> element + audioSession 'playback' makes Web Audio ignore the mute switch
  const SIL = 'data:wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  let silEl = null;
  function playbackMode() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { if (!silEl) { silEl = new Audio(SIL); silEl.loop = true; silEl.setAttribute('playsinline', ''); } silEl.play().catch(() => {}); } catch (e) {}
  }
  Core.unlock = () => {
    playbackMode();
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); Core.loadSounds && Core.loadSounds(); } catch (e) {}
    try { if ('speechSynthesis' in window && !Core._sp) { Core._sp = 1; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
  };
  Core.tone = (f, d = 0.2, type = 'sine', vol = 0.2, slideTo = null, delay = 0) => {
    if (!ac) return; try {
      const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  };
  Core.noise = (d = 0.4, vol = 0.3, lp = 1200) => {
    if (!ac) return; try {
      const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
      for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'lowpass'; f.frequency.value = lp; g.gain.value = vol; s.buffer = b; s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
    } catch (e) {}
  };
  Core.boom = (size = 0.6, f = 150) => { Core.noise(0.6 + size * 0.5, 0.35 * size + 0.1, 500 + size * 900); Core.tone(f, 0.35, 'sine', 0.3 * size + 0.1, 40); };
  Core.pop = () => { Core.noise(0.07, 0.55, 9000); Core.noise(1.1, 0.6, 1500); Core.noise(1.6, 0.35, 380); Core.tone(150, 0.9, 'sine', 0.55, 28); Core.tone(75, 1.3, 'triangle', 0.4, 24); Core.tone(900, 0.12, 'square', 0.08, 120); };
  Core.whoosh = (v = 0.15) => { Core.noise(0.5, v, 2500); Core.tone(200, 0.4, 'sawtooth', v * 0.5, 900); };
  Core.chime = (i = 0) => { const n = [523, 659, 784, 1047, 1319]; Core.tone(n[i % n.length], 0.5, 'triangle', 0.18); };
  Core.fanfare = () => { [523, 659, 784, 1047].forEach((f, i) => Core.tone(f, 0.45, 'triangle', 0.2, null, i * 0.12)); };

  Core.applauseSynth = (dur = 4.6, vol = 0.6) => {
    if (!ac || !Core.s.applause) return null;
    try {
      const sr = ac.sampleRate, n = Math.floor(sr * dur), b = ac.createBuffer(2, n, sr), L = b.getChannelData(0), Rr = b.getChannelData(1);
      // 全体の盛り上がり（立ち上がり→維持→ゆっくり減衰）と、手拍子のゆるいうねり
      const env = u => u < 0.12 ? Math.pow(u / 0.12, 1.5) : u < 0.42 ? 1 : Math.pow(Math.max(0, (1 - u) / 0.58), 1.6);
      const dens = t => env(t / dur) * (0.75 + 0.25 * Math.sin(6.283 * 3.6 * t + Math.sin(t * 1.7) * 2) + 0.12 * Math.sin(6.283 * 7.9 * t));
      const claps = Math.floor(dur * 330);
      for (let c = 0; c < claps; c++) {
        let t; do { t = Math.random() * dur; } while (Math.random() * 1.2 > dens(t));
        const s0 = Math.floor(t * sr), len = Math.floor(sr * (0.012 + Math.random() * 0.02));
        if (s0 + len >= n) continue;
        // 手の形ごとに違う共鳴周波数（低めの「ポン」〜高めの「パチ」）
        const f = 700 + Math.pow(Math.random(), 1.6) * 2600, w = 6.283 * f / sr, rr = 0.86 + Math.random() * 0.08, c1 = 2 * rr * Math.cos(w), c2 = -rr * rr;
        const amp = (0.25 + Math.random() * 0.75) * env(t / dur) * 0.9, pan = Math.random(), tau = len * (0.22 + Math.random() * 0.2);
        let y1 = 0, y2 = 0;
        for (let i = 0; i < len; i++) {
          const x = (Math.random() * 2 - 1) * Math.exp(-i / tau) * (i < 6 ? i / 6 : 1), y = x + c1 * y1 + c2 * y2; y2 = y1; y1 = y;
          const v = y * amp * 0.28; L[s0 + i] += v * (1 - pan); Rr[s0 + i] += v * pan;
        }
      }
      // 遠くのざわめき（低域の人声のような帯域ノイズ）
      let lp1 = 0, lp2 = 0;
      for (let i = 0; i < n; i++) { const e = env(i / n), x = Math.random() * 2 - 1; lp1 += (x - lp1) * 0.05; lp2 += (lp1 - lp2) * 0.05; const v = (lp1 - lp2) * 2.2 * e * 0.5; L[i] += v; Rr[i] += v * 0.9; }
      let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(L[i]), Math.abs(Rr[i])); const k = 0.9 / (mx || 1);
      for (let i = 0; i < n; i++) { L[i] *= k; Rr[i] *= k; }
      // 屋外の広がり（短い残響）
      const irn = Math.floor(sr * 1.6), ir = ac.createBuffer(2, irn, sr);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < irn; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.38)) * (1 - i / irn); }
      const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), dry = ac.createGain(), wet = ac.createGain(), cv = ac.createConvolver(), out = ac.createGain();
      hp.type = 'highpass'; hp.frequency.value = 220; lp.type = 'lowpass'; lp.frequency.value = 7500; dry.gain.value = 0.75; wet.gain.value = 0.55; out.gain.value = vol; cv.buffer = ir;
      s.buffer = b; s.connect(hp); hp.connect(lp); lp.connect(dry); lp.connect(cv); cv.connect(wet); dry.connect(out); wet.connect(out); out.connect(ac.destination); s.start();
      return { stop() { try { s.stop(); } catch (e) {} } };
    } catch (e) { return null; }
  };

  /* 歓声と拍手・会場のざわめき: 録音素材。読めないときは拍手だけ合成音で代用 */
  const snd = {}; let sndTry = false;
  Core.loadSounds = () => {
    if (sndTry || !ac) return; sndTry = true;
    [['cheer1', 'cheer1.mp3'], ['cheer2', 'cheer2.mp3'], ['amb', 'ambience.mp3']].forEach(([k, u]) => {
      try { fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(ab => new Promise((res, rej) => ac.decodeAudioData(ab, res, rej))).then(b => { snd[k] = b; }).catch(() => {}); } catch (e) {}
    });
  };
  Core.playCheer = (i = 0, vol = 0.55) => {
    if (!ac || !Core.s.applause) return null;
    const b = snd[i % 2 ? 'cheer2' : 'cheer1'];
    if (!b) { Core.loadSounds(); const sy = Core.applauseSynth(4.6, 0.6); if (sy) sy.dur = 4.6; return sy; }
    try { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(ac.destination); s.start(); return { dur: b.duration, stop() { try { s.stop(); } catch (e) {} } }; } catch (e) { return null; }
  };
  Core.playAmbience = (vol = 0.4) => {
    if (!ac || !Core.s.applause || !snd.amb) return null;
    const master = ac.createGain(); master.gain.value = vol; master.connect(ac.destination);
    let alive = true; const timers = [], cur = [], XF = 1.5, D = snd.amb.duration;
    function start(t0) {
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = snd.amb; s.connect(g); g.connect(master);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + XF); g.gain.setValueAtTime(1, t0 + D - XF); g.gain.linearRampToValueAtTime(0, t0 + D); s.start(t0); cur.push(s);
      timers.push(setTimeout(() => { if (alive) start(t0 + D - XF); }, Math.max(0, (t0 + D - XF - ac.currentTime) * 1000 - 400)));
    }
    start(ac.currentTime + 0.05);
    return {
      fadeOut(sec = 2.5) { alive = false; timers.forEach(clearTimeout); const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + sec); setTimeout(() => cur.forEach(s => { try { s.stop(); } catch (e) {} }), sec * 1000 + 150); },
      stop() { this.fadeOut(0.05); }
    };
  };
  Core.speak = text => {
    if (!Core.s.voice) return; try {
      if (!('speechSynthesis' in window)) return; speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = Core.lang === 'ja' ? 'ja-JP' : 'en-US'; u.rate = 0.9; u.pitch = 1.15; speechSynthesis.speak(u);
    } catch (e) {}
  };
  Core.sayName = s => {
    if (!Core.s.voice || !s) return;
    if (s.voice) { try { const a = new Audio(URL.createObjectURL(s.voice)); a.play().catch(() => {}); return; } catch (e) {} }
    if (s.name) Core.speak(s.name);
  };

  /* ---------- canvas / loop / input ---------- */
  const cv = $('c'), x = cv.getContext('2d');
  Core.ctx = x;
  const fit = () => {
    const d = Math.min(window.devicePixelRatio || 1, 1.5); Core.W = innerWidth; Core.H = innerHeight;
    cv.width = Math.round(Core.W * d); cv.height = Math.round(Core.H * d); x.setTransform(d, 0, 0, d, 0, 0);
  };
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 200));
  let last = 0;
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    if (Core.game) { try { Core.game.update(dt); Core.game.draw(x, Core.W, Core.H); } catch (e) { console.error(e); } }
    requestAnimationFrame(loop);
  }
  function press() { if (!Core.game) return; Core.unlock(); Core.held = true; try { Core.game.press && Core.game.press(); } catch (e) { console.error(e); } }
  function release() { if (!Core.game || !Core.held) return; Core.held = false; try { Core.game.release && Core.game.release(); } catch (e) { console.error(e); } }
  const stage = $('stage');
  stage.addEventListener('pointerdown', e => { e.preventDefault(); Core.lastInput = 'pointer'; Core.px = e.clientX; Core.py = e.clientY; press(); });
  addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', release); document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  addEventListener('keydown', e => {
    if (!Core.game || e.repeat) return; if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (['F5', 'F11', 'F12', 'Meta', 'Control', 'Alt', 'Tab'].includes(e.key)) return; e.preventDefault(); Core.lastInput = 'key'; press();
  });
  addEventListener('keyup', e => { if (Core.game) release(); });

  /* ---------- menu / game switching ---------- */
  Core.register = g => Core.games.push(g);
  function buildMenu() {
    $('ttl').textContent = Core.t('title'); $('sub').textContent = Core.t('sub'); document.title = Core.t('title'); document.documentElement.lang = Core.lang;
    const el = $('tiles'); el.innerHTML = '';
    Core.games.forEach(g => {
      const b = document.createElement('button'); b.className = 'tile';
      b.innerHTML = '<span class="ic">' + g.icon + '</span><span class="nm"></span>'; b.lastChild.textContent = Core.gname(g.id);
      b.addEventListener('click', () => start(g)); el.appendChild(b);
    });
  }
  function start(g) {
    Core.unlock(); $('menu').style.display = 'none'; $('gear').style.display = 'none'; $('ver').style.display = 'none'; $('back').style.display = 'block';
    Core.cur = g; x.fillStyle = '#05071a'; x.fillRect(0, 0, Core.W, Core.H); Core.game = g.create(Core);
  }
  function menu() {
    try { Core.game && Core.game.destroy && Core.game.destroy(); } catch (e) {} Core.game = null; Core.held = false;
    try { speechSynthesis.cancel(); } catch (e) {}
    $('menu').style.display = 'block'; $('gear').style.display = 'block'; $('ver').style.display = 'block'; $('back').style.display = 'none';
  }
  $('back').addEventListener('pointerdown', e => e.stopPropagation());
  $('back').addEventListener('click', menu);

  /* ---------- settings panel ---------- */
  const toast = m => { const t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast._t); toast._t = setTimeout(() => t.style.display = 'none', 3200); };
  const gear = $('gear'), bar = gear.querySelector('i'); let gt = null, gs = 0;
  const gearDown = e => { e.preventDefault(); gs = performance.now(); bar.style.transition = 'width 1.2s linear'; bar.style.width = '100%'; gt = setTimeout(() => { gearUp(); openSet(); }, 1200); };
  const gearUp = () => { clearTimeout(gt); bar.style.transition = 'none'; bar.style.width = '0'; };
  gear.addEventListener('pointerdown', gearDown); gear.addEventListener('pointerup', gearUp); gear.addEventListener('pointerleave', gearUp); gear.addEventListener('pointercancel', gearUp);
  gear.addEventListener('click', () => { if (performance.now() - gs < 600) toast(Core.t('holdGear')); });

  let rec = null;
  function openSet() {
    const S = $('set'); S.style.display = 'block'; S.scrollTop = 0; renderSet();
  }
  function renderSet() {
    const S = $('set'); S.innerHTML = '';
    const h = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
    const box = (title, cls) => { const bx = h('div', null, 'box' + (cls ? ' ' + cls : '')); bx.appendChild(h('h2', title)); S.appendChild(bx); return bx; };
    const tog = (parent, label, key) => { const bt = h('button', label + ': ' + (Core.s[key] ? Core.t('on') : Core.t('off')), 'btn' + (Core.s[key] ? ' y' : '')); bt.onclick = () => { Core.s[key] = !Core.s[key]; Core.saveS(); renderSet(); }; parent.appendChild(bt); };
    S.appendChild(h('h1', Core.t('settings'), 'stt'));

    /* ===== 共通 ===== */
    const com = box('⚙ ' + Core.t('common'), 'com');
    com.appendChild(h('h3', Core.t('lang')));
    const ls = h('select'); [['ja', '日本語'], ['en', 'English']].forEach(([v, n]) => { const o = h('option', n); o.value = v; if (v === Core.lang) o.selected = true; ls.appendChild(o); });
    ls.onchange = () => { Core.s.lang = ls.value; Core.lang = ls.value; Core.saveS(); buildMenu(); renderSet(); }; com.appendChild(ls);
    com.appendChild(h('h3', Core.t('voice'))); tog(com, Core.t('voice'), 'voice');
    com.appendChild(h('h3', Core.t('people')));
    com.appendChild(h('p', Core.t('note1'), 'note')); com.appendChild(h('p', Core.t('note2'), 'note'));
    Core.slots.forEach(s => {
      const bx = h('div', null, 'slot');
      let pv; if (s.img) { pv = h('img'); pv.src = s.img.src; } else { pv = h('div', null, 'ph'); } bx.appendChild(pv);
      const col = h('div'); col.style.cssText = 'display:flex;flex-direction:column;gap:8px;min-width:0';
      const nm = h('input'); nm.type = 'text'; nm.placeholder = Core.t('name'); nm.value = s.name; nm.oninput = () => { s.name = nm.value; saveSlot(s); }; col.appendChild(nm);
      const r1 = h('div', null, 'row'); r1.style.margin = '0';
      const mkFile = (label, capture) => { const l = h('label', label, 'btn'); const f = h('input'); f.type = 'file'; f.accept = 'image/*'; if (capture) f.setAttribute('capture', 'user'); l.appendChild(f);
        f.onchange = async () => { const file = f.files && f.files[0]; if (!file) return; try { s.photo = await resizeToBlob(file); s.img = await mkImg(s.photo); await saveSlot(s); toast(Core.t('saved')); renderSet(); } catch (e) {} }; return l; };
      r1.appendChild(mkFile(Core.t('photoTake'), true)); r1.appendChild(mkFile(Core.t('photoPick'), false)); col.appendChild(r1);
      const r2 = h('div', null, 'row'); r2.style.margin = '0';
      const rb = h('button', rec && rec.id === s.id ? Core.t('recStop') : Core.t('rec'), 'btn' + (rec && rec.id === s.id ? ' on' : ''));
      rb.onclick = () => toggleRec(s); r2.appendChild(rb);
      if (s.voice) { const pb = h('button', '▶', 'btn'); pb.onclick = () => { try { new Audio(URL.createObjectURL(s.voice)).play(); } catch (e) {} }; r2.appendChild(pb); }
      const cb = h('button', Core.t('clear'), 'btn'); cb.onclick = async () => { s.name = ''; s.photo = null; s.voice = null; s.img = null; await saveSlot(s); renderSet(); }; r2.appendChild(cb);
      col.appendChild(r2); bx.appendChild(col); com.appendChild(bx);
    });
    com.appendChild(h('h3', Core.t('backupData')));
    const r = h('div', null, 'row');
    const eb = h('button', Core.t('export'), 'btn'); eb.onclick = doExport; r.appendChild(eb);
    const il = h('label', Core.t('import'), 'btn'); const inp = h('input'); inp.type = 'file'; inp.accept = 'application/json,.json'; il.appendChild(inp); inp.onchange = () => doImport(inp.files && inp.files[0]); r.appendChild(il);
    com.appendChild(r);

    /* ===== はなび ===== */
    const hb = box('🎆 ' + Core.gname('hanabi'), 'gm'); tog(hb, Core.t('applause'), 'applause');

    const cl = h('button', Core.t('close'), 'btn y'); cl.style.marginTop = '8px'; cl.onclick = () => { S.style.display = 'none'; }; S.appendChild(cl);
  }
  async function toggleRec(s) {
    if (rec && rec.id === s.id) { rec.mr.stop(); return; }
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true }); const mr = new MediaRecorder(st); const ch = [];
      mr.ondataavailable = e => e.data && e.data.size && ch.push(e.data);
      mr.onstop = async () => { st.getTracks().forEach(t => t.stop()); s.voice = new Blob(ch, { type: mr.mimeType || 'mp4' }); rec = null; await saveSlot(s); toast(Core.t('saved')); renderSet(); };
      rec = { id: s.id, mr }; mr.start(); setTimeout(() => { if (rec && rec.mr === mr && mr.state === 'recording') mr.stop(); }, 6000); renderSet();
    } catch (e) { rec = null; toast(Core.t('micNg')); renderSet(); }
  }
  const b2d = b => new Promise(res => { if (!b) return res(null); const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(b); });
  const d2b = d => d ? fetch(d).then(r => r.blob()).catch(() => null) : Promise.resolve(null);
  async function doExport() {
    try {
      const out = { app: 'button-play', v: 1, settings: Core.s, slots: [] };
      for (const s of Core.slots) out.slots.push({ id: s.id, name: s.name, photo: await b2d(s.photo), voice: await b2d(s.voice) });
      const blob = new Blob([JSON.stringify(out)], { type: 'application/json' }); const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'button-play-backup.json'; document.body.appendChild(a); a.click(); a.remove(); toast(Core.t('saved'));
    } catch (e) { toast(Core.t('exportNg')); }
  }
  async function doImport(file) {
    if (!file) return; try {
      const j = JSON.parse(await file.text()); if (j.app !== 'button-play') return;
      if (j.settings) { Object.assign(Core.s, j.settings); Core.saveS(); }
      for (const r of j.slots || []) { const s = Core.slots.find(x => x.id === r.id); if (!s) continue; s.name = r.name || ''; s.photo = await d2b(r.photo); s.voice = await d2b(r.voice); s.img = await mkImg(s.photo); await saveSlot(s); }
      toast(Core.t('imported')); loadS(); buildMenu(); renderSet();
    } catch (e) {}
  }

  /* ---------- helpers for games ---------- */
  Core.drawFaceImg = (g, img, cx, cy, r, a = 1) => {
    g.save(); g.globalAlpha = a; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.closePath(); g.clip(); g.drawImage(img, cx - r, cy - r, r * 2, r * 2); g.restore();
    g.save(); g.globalAlpha = a; g.lineWidth = Math.max(3, r * 0.06); g.strokeStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.restore();
  };
  Core.rand = (a, b) => a + Math.random() * (b - a);
  Core.pick = arr => arr[Math.floor(Math.random() * arr.length)];

  Core.boot = async function () {
    loadS(); fit(); await openDB(); await loadSlots(); buildMenu(); requestAnimationFrame(loop);
    try { if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
  };
})();
