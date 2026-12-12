/* 오늘의 포춘쿠키 — app.js (깨발랄 리뉴얼 · 효과음 · 생년월일 맞춤) */
(function () {
  'use strict';

  var TZ = 'Asia/Seoul';
  var KST_MS = 9 * 60 * 60 * 1000;
  var STORE = 'dailyFortune.v2';
  var MAX_DAYS = 30;
  var SITE = 'https://jwh781101-ship-it.github.io/daily-fortune/';

  var D = window.FORTUNES || [];
  var L = window.FORTUNE_LINES || {};
  var C = window.LUCKY_COLORS || [];
  var A = window.LUCKY_ACTIONS || [];
  var Q = window.QUOTES || [];
  var ZODIAC = window.ZODIAC || [];
  var STARS = window.STAR_SIGNS || [];

  var $ = function (id) { return document.getElementById(id); };

  var hero = $('hero'), cookieBtn = $('cookieBtn'), resultEl = $('result'),
      stage = $('stage'), shelf = $('shelf'), birthSheet = $('birthSheet'), toastEl = $('toast');

  var state, todayKey, opening = false, cardBlob = null, countTimer = null, storageOK = true;
  var pendingBirth = '';

  /* ── 날짜 (KST) ─────────────────────────────────── */
  function kstKey(d) {
    d = d || new Date();
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    } catch (e) {
      var t = new Date(d.getTime() + KST_MS);
      return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate());
    }
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function kstLong(d) {
    d = d || new Date();
    try {
      return new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(d);
    } catch (e) {
      return shortLabel(kstKey(d));
    }
  }
  function kstCompact(d) {
    d = d || new Date();
    try {
      return new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, month: 'long', day: 'numeric', weekday: 'short' }).format(d);
    } catch (e) {
      return shortLabel(kstKey(d));
    }
  }
  function shortLabel(key) {
    var p = key.split('-');
    var wd = '일월화수목금토'[new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()];
    return p[0] + '.' + p[1] + '.' + p[2] + ' (' + wd + ')';
  }
  function msToMidnight() {
    var t = Date.now() + KST_MS;
    return 86400000 - (t % 86400000);
  }
  function daysInMonth(y, m) {
    if (!y) y = 2000;
    if (!m) return 31;
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  /* ── 시드 난수 ──────────────────────────────────── */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeUid() {
    var s = '';
    try {
      var buf = new Uint32Array(2);
      (window.crypto || window.msCrypto).getRandomValues(buf);
      s = buf[0].toString(36) + buf[1].toString(36);
    } catch (e) {
      s = Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    return s;
  }

  /* ── 저장 ───────────────────────────────────────── */
  function loadState() {
    var s = null;
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) s = JSON.parse(raw);
    } catch (e) { storageOK = false; }
    if (!s || typeof s !== 'object') s = {};
    if (!s.uid) s.uid = makeUid();
    if (!s.days || typeof s.days !== 'object') s.days = {};
    if (typeof s.sound !== 'boolean') s.sound = true;
    if (typeof s.birth !== 'string') s.birth = '';
    return s;
  }
  function saveState() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); }
    catch (e) { storageOK = false; }
  }
  function prune() {
    var keys = Object.keys(state.days).sort().reverse();
    keys.slice(MAX_DAYS).forEach(function (k) { delete state.days[k]; });
  }

  /* ── 띠 · 별자리 ────────────────────────────────── */
  function zodiacOf(year) {
    if (!ZODIAC.length) return null;
    var i = ((year - 1900) % 12 + 12) % 12;
    return ZODIAC[i] || null;
  }
  function starOf(m, d) {
    for (var i = 0; i < STARS.length; i++) {
      var st = STARS[i], f = st.f, t = st.t;
      var after = (m > f[0]) || (m === f[0] && d >= f[1]);
      var before = (m < t[0]) || (m === t[0] && d <= t[1]);
      if (f[0] <= t[0] ? (after && before) : (after || before)) return st;
    }
    return STARS[0] || null;
  }
  function birthInfo(birth) {
    if (!birth || birth.length < 10) return null;
    var y = +birth.slice(0, 4), m = +birth.slice(5, 7), d = +birth.slice(8, 10);
    if (!y || !m || !d) return null;
    return { y: y, m: m, d: d, z: zodiacOf(y), s: starOf(m, d), label: y + '년 ' + m + '월 ' + d + '일' };
  }
  function birthFromSelects(pre) {
    var y = $(pre + 'Year').value, m = $(pre + 'Month').value, d = $(pre + 'Day').value;
    if (!y || !m || !d) return '';
    return y + '-' + pad(+m) + '-' + pad(+d);
  }

  /* ── 오늘의 쪽지 뽑기 ───────────────────────────── */
  function makeRecord(key, birth) {
    birth = birth || '';
    var r = mulberry32(hashStr(key + '|' + birth + '|' + state.uid));
    function pick(arr) { return arr && arr.length ? Math.floor(r() * arr.length) : 0; }
    var rec = {
      d: key,
      fi: pick(D), qi: pick(Q), ci: pick(C), ai: pick(A),
      mi: pick(L.money), li: pick(L.love), wi: pick(L.work), hi: pick(L.health),
      num: 1 + Math.floor(r() * 99),
      b: birth,
      zl: Math.floor(r() * 3),
      sl: Math.floor(r() * 3),
      t: Date.now()
    };
    return rec;
  }

  function lineFor(sign, rec, which) {
    if (!sign || !sign.l || !sign.l.length) return '';
    var idx = which === 'z' ? rec.zl : rec.sl;
    if (typeof idx !== 'number' || !sign.l[idx]) {
      idx = hashStr(rec.d + '|' + (rec.b || '') + '|' + which) % sign.l.length;
    }
    return sign.l[idx % sign.l.length] || '';
  }

  function view(rec) {
    var f = D[rec.fi] || { t: '오늘의 쪽지', s: 3, d: '' };
    var q = Q[rec.qi] || { q: '', a: '', n: '' };
    var col = C[rec.ci] || { n: '—', c: '#dddddd' };
    var bd = birthInfo(rec.b);
    return {
      title: f.t || '오늘의 쪽지',
      stars: f.s || 3,
      text: f.d || '',
      money: (L.money || [])[rec.mi] || '',
      love: (L.love || [])[rec.li] || '',
      work: (L.work || [])[rec.wi] || '',
      health: (L.health || [])[rec.hi] || '',
      quote: q.q || '', author: q.a || '', note: q.n || '',
      colorName: col.n, colorHex: col.c,
      number: rec.num || 7,
      action: A[rec.ai] || '오늘 하고 싶은 일 하나',
      birth: rec.b || '',
      zodiac: bd ? bd.z : null,
      starSign: bd ? bd.s : null,
      zodiacLine: bd ? lineFor(bd.z, rec, 'z') : '',
      starLine: bd ? lineFor(bd.s, rec, 's') : '',
      zodiacName: bd && bd.z ? bd.z.e + ' ' + bd.z.n : '',
      starName: bd && bd.s ? bd.s.e + ' ' + bd.s.n : ''
    };
  }

  /* ── 소리 ───────────────────────────────────────── */
  var ac = null, master = null, primed = false, silentEl = null;
  var SILENT_WAV = 'data:audio/wav;base64,UklGRsQPAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAPAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';

  /* iOS는 벨소리 스위치(무음 모드)가 켜져 있으면 웹 오디오가 꺼져요.
     '재생' 오디오 세션으로 바꾸고, 소리 없는 오디오를 한 번 재생해 무음 모드에서도 들리게 합니다. */
  function mediaUnlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try {
      if (!silentEl) {
        silentEl = document.createElement('audio');
        silentEl.setAttribute('playsinline', '');
        silentEl.setAttribute('aria-hidden', 'true');
        silentEl.loop = true;
        silentEl.src = SILENT_WAV;
      }
      if (silentEl.paused) {
        var pr = silentEl.play();
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) {}
  }

  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = 1.6;
        var comp = ac.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6;
        comp.attack.value = 0.003; comp.release.value = 0.2;
        master.connect(comp); comp.connect(ac.destination);
      }
      if (ac.state !== 'running') {
        try { var p = ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      }
      mediaUnlock();
      return ac;
    } catch (e) { return null; }
  }
  /* 화면을 누를 때마다 오디오가 멈춰 있으면 다시 깨웁니다(iOS 'interrupted' 대비) */
  ['pointerdown', 'touchend', 'click'].forEach(function (ev) {
    window.addEventListener(ev, function () {
      if (state && state.sound && ac && ac.state !== 'running') unlockAudio();
    }, { passive: true });
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { try { if (silentEl) silentEl.pause(); } catch (e) {} }
    else if (state && state.sound && ac) unlockAudio();
  });
  function primeAudio() {
    if (primed || !state || !state.sound) return;
    var a = unlockAudio();
    if (!a) return;
    primed = true;
    try {
      var b = a.createBuffer(1, 1, a.sampleRate);
      var s = a.createBufferSource();
      s.buffer = b; s.connect(a.destination); s.start(0);
    } catch (e) {}
  }
  function noiseBuffer(a, dur) {
    var sr = a.sampleRate, n = Math.max(48, Math.floor(sr * dur));
    var buf = a.createBuffer(1, n, sr), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) {
      var t = i / n;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.4);
    }
    return buf;
  }
  function playCrack() {
    if (!state.sound) return;
    var a = unlockAudio(); if (!a) return;
    var t0 = a.currentTime + 0.01;
    /* 바삭! 여러 번 부서지는 소리 (폰 스피커에서도 들리도록 중고음 위주로 크게) */
    var bursts = [
      [0.000, 0.090, 2200, 0.95],
      [0.050, 0.075, 3200, 0.75],
      [0.105, 0.065, 1500, 0.60],
      [0.160, 0.050, 4300, 0.45],
      [0.215, 0.040, 2800, 0.30]
    ];
    bursts.forEach(function (b) {
      var src = a.createBufferSource(); src.buffer = noiseBuffer(a, b[1]);
      var bp = a.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = b[2]; bp.Q.value = 0.9;
      var g = a.createGain();
      var st = t0 + b[0];
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(b[3], st + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, st + b[1]);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(st); src.stop(st + b[1] + 0.02);
    });
    /* 톡! 몸통 울림 (스피커에서 들리게 400Hz대부터 내려와요) */
    var o = a.createOscillator(), g2 = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(420, t0);
    o.frequency.exponentialRampToValueAtTime(110, t0 + 0.12);
    g2.gain.setValueAtTime(0.7, t0);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    o.connect(g2); g2.connect(master); o.start(t0); o.stop(t0 + 0.18);
  }
  function playFanfare() {
    if (!state.sound) return;
    var a = unlockAudio(); if (!a) return;
    var t0 = a.currentTime + 0.02;
    var notes = [[523.25, 0], [659.25, 0.085], [783.99, 0.17], [1046.5, 0.255], [1318.5, 0.335]];
    notes.forEach(function (n) {
      var o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle'; o.frequency.value = n[0];
      var st = t0 + n[1];
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.13, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.55);
      o.connect(g); g.connect(master); o.start(st); o.stop(st + 0.6);
    });
    [1568, 2093].forEach(function (f, i) {
      var o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = f;
      var st = t0 + 0.36 + i * 0.05;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.045, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.5);
      o.connect(g); g.connect(master); o.start(st); o.stop(st + 0.55);
    });
  }
  function playPop() {
    if (!state.sound) return;
    var a = unlockAudio(); if (!a) return;
    var t0 = a.currentTime + 0.005;
    var o = a.createOscillator(), g = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(620, t0);
    o.frequency.exponentialRampToValueAtTime(1180, t0 + 0.09);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.12, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.16);
  }

  function playPaper() {
    if (!state.sound) return;
    var a = unlockAudio(); if (!a) return;
    var t0 = a.currentTime + 0.005;
    /* 종이가 스르륵 펼쳐지는 소리 */
    var src = a.createBufferSource(); src.buffer = noiseBuffer(a, 0.34);
    var bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(900, t0);
    bp.frequency.exponentialRampToValueAtTime(2900, t0 + 0.3);
    var g = a.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.075, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + 0.36);
    /* 반짝 */
    var o = a.createOscillator(), g2 = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(1480, t0 + 0.16);
    o.frequency.exponentialRampToValueAtTime(2340, t0 + 0.3);
    g2.gain.setValueAtTime(0.0001, t0 + 0.16);
    g2.gain.linearRampToValueAtTime(0.05, t0 + 0.19);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
    o.connect(g2); g2.connect(master); o.start(t0 + 0.16); o.stop(t0 + 0.44);
  }

  /* ── 콘페티 ─────────────────────────────────────── */
  var confettiCv = $('confetti'), confettiCtx = null, confettiRAF = 0, confettiParts = [];

  function reduceMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }

  function confettiBurst() {
    if (!confettiCv || reduceMotion()) return;
    var cv = confettiCv;
    var ctx = confettiCtx || (confettiCtx = cv.getContext('2d'));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth, H = window.innerHeight;
    cv.width = Math.floor(W * dpr);
    cv.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var colors = ['#FF5C8A', '#FFB703', '#3DD6C4', '#5AB0FF', '#A78BFA', '#FF9F1C', '#FFE066', '#FF8FB1', '#7CE0D3'];
    confettiParts = [];
    var origins = [
      { x: W * 0.5, y: H * 0.40, n: 66, vx: 0, spread: 12 },
      { x: W * 0.10, y: H * 0.55, n: 34, vx: 7.5, spread: 6 },
      { x: W * 0.90, y: H * 0.55, n: 34, vx: -7.5, spread: 6 }
    ];
    origins.forEach(function (o) {
      for (var i = 0; i < o.n; i++) {
        confettiParts.push({
          x: o.x + (Math.random() - 0.5) * 46,
          y: o.y + (Math.random() - 0.5) * 34,
          vx: o.vx + (Math.random() - 0.5) * o.spread,
          vy: -(5.5 + Math.random() * 9),
          w: 5 + Math.random() * 8,
          h: 7 + Math.random() * 10,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.42,
          c: colors[(Math.random() * colors.length) | 0],
          shape: (Math.random() * 3) | 0,
          life: 0,
          ttl: 1.9 + Math.random() * 1.1
        });
      }
    });

    cancelAnimationFrame(confettiRAF);
    function frame() {
      ctx.clearRect(0, 0, W, H);
      var alive = false;
      for (var i = 0; i < confettiParts.length; i++) {
        var p = confettiParts[i];
        p.life += 1 / 60;
        if (p.life > p.ttl) continue;
        p.vy += 0.42;
        p.vx *= 0.995;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y < H + 60) alive = true;
        var alpha = Math.max(0, 1 - p.life / p.ttl);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        if (p.shape === 0) ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        else if (p.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, p.w * 0.45, 0, 7); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -1.8, p.w, 3.6);
        ctx.restore();
      }
      if (alive) confettiRAF = requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, W, H); confettiParts = []; }
    }
    confettiRAF = requestAnimationFrame(frame);
  }

  /* ── 화면 채우기 ────────────────────────────────── */
  function starsHTML(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += '<span' + (i <= n ? '' : ' class="off"') + '>★</span>';
    return s;
  }
  function badgeHTML(bd) {
    if (!bd || !bd.z || !bd.s) return '';
    return '<span class="badge">' + esc(bd.z.e) + ' ' + esc(bd.z.n) + '</span>' +
           '<span class="badge b-star">' + esc(bd.s.e) + ' ' + esc(bd.s.n) + '</span>';
  }

  function fill(rec) {
    var v = view(rec);
    $('resDate').textContent = shortLabel(rec.d);
    $('resTitle').textContent = v.title;
    var st = $('resStars');
    st.innerHTML = starsHTML(v.stars);
    st.setAttribute('aria-label', '오늘의 운세 지수 ' + v.stars + '점 (5점 만점)');
    var rb = $('resBadges');
    var rbHTML = badgeHTML(birthInfo(rec.b));
    rb.innerHTML = rbHTML;
    rb.hidden = !rbHTML;
    $('resText').textContent = v.text;
    $('resMoney').textContent = v.money;
    $('resLove').textContent = v.love;
    $('resWork').textContent = v.work;
    $('resHealth').textContent = v.health;
    $('resQuote').textContent = v.quote;
    $('resAuthor').textContent = v.author ? '— ' + v.author : '';
    $('resNote').textContent = v.note;
    paintWho(v.author);
    $('resColor').textContent = v.colorName;
    $('resSwatch').style.background = v.colorHex;
    $('resNumber').textContent = v.number;
    $('resAction').textContent = v.action;
    document.title = v.title + ' · 오늘의 포춘쿠키';
    paintBirthBlock(rec);
    paintMusic(rec, v);
    return v;
  }

  /* ── 명언 인물 사진 ─────────────────────────────── */
  function paintWho(author) {
    var box = $('resWho'), credit = $('whoCredit');
    if (!box) return;
    var key = String(author || '').split(',')[0].trim();
    var P = (window.AUTHORS || {})[key];
    var E = (window.AUTHOR_EMBLEM || {})[key];
    var frame = box.querySelector('.who-frame');
    var img = $('resWhoImg');
    if (!key || (!P && !E)) { box.hidden = true; credit.hidden = true; return; }
    box.hidden = false;
    $('resWhoName').textContent = key.replace(/[《》]/g, '');
    if (P) {
      frame.classList.remove('emblem');
      img.onerror = function () { frame.classList.add('emblem'); $('resWhoEmblem').textContent = '💬'; credit.hidden = true; };
      img.src = './' + P.img;
      img.alt = key + ' 사진';
      box.href = P.wiki || '#';
      box.removeAttribute('aria-disabled');
      credit.hidden = false;
    } else {
      frame.classList.add('emblem');
      $('resWhoEmblem').textContent = E;
      img.removeAttribute('src');
      box.removeAttribute('href');
      box.setAttribute('aria-disabled', 'true');
      credit.hidden = true;
    }
  }

  /* ── 오늘의 추천 음악 ───────────────────────────── */
  var musicShift = 0;
  function moodOf(stars) { return stars >= 5 ? 'up' : stars === 4 ? 'bright' : stars === 3 ? 'calm' : 'comfort'; }
  function songURL(s) {
    return s.id ? 'https://www.youtube.com/watch?v=' + s.id
      : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(s.a + ' ' + s.t);
  }
  function songHTML(s, tagText, cls) {
    var thumb = s.id
      ? '<img src="https://i.ytimg.com/vi/' + s.id + '/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">'
      : '';
    return '<a class="song" href="' + songURL(s) + '" target="_blank" rel="noopener">' +
      '<span class="song-thumb">🎵' + thumb + '<i>▶ YouTube</i></span>' +
      '<span class="song-info"><span class="song-tag ' + cls + '">' + tagText + '</span>' +
      '<b>' + esc(s.t) + '</b><em>' + esc(s.a) + '</em><span class="song-go">▶ 유튜브에서 듣기</span></span></a>';
  }
  function paintMusic(rec, v) {
    var grid = $('musicGrid');
    if (!grid || !window.MUSIC) return;
    var mood = moodOf(v.stars), M = window.MUSIC[mood], info = (window.MUSIC_MOOD || {})[mood] || {};
    var base = hashStr(rec.d + '|' + rec.fi + '|' + (rec.b || '') + '|music');
    var k = M.k[(base + musicShift) % M.k.length];
    var p = M.p[(Math.floor(base / 7) + musicShift) % M.p.length];
    $('musicWhy').textContent = '「' + v.title + '」 ' + v.stars + '점 · ' + (info.icon || '') + ' ' + (info.name || '') + ' — ' + (info.why || '');
    grid.innerHTML = songHTML(k, '🇰🇷 K-POP', 'k') + songHTML(p, '🌎 POP', 'p');
  }

  function paintBirthBlock(rec) {
    var birth = state.birth || (rec && rec.b) || '';
    var bd = birthInfo(birth);
    var lines = $('birthLines'), empty = $('birthEmpty'), editBtn = $('btnBirthEdit');
    if (!bd) {
      lines.hidden = true;
      empty.hidden = false;
      editBtn.textContent = '🎂 생년월일 넣기';
      return;
    }
    lines.hidden = false;
    empty.hidden = true;
    editBtn.textContent = '🎂 생년월일 바꾸기';
    $('resZodiac').textContent = bd.z ? bd.z.e + ' ' + bd.z.n : '';
    $('resStar').textContent = bd.s ? bd.s.e + ' ' + bd.s.n : '';
    var zLine = '', sLine = '';
    if (rec && rec.b === birth) {
      zLine = lineFor(bd.z, rec, 'z');
      sLine = lineFor(bd.s, rec, 's');
    } else {
      var tmp = { d: todayKey, b: birth, zl: undefined, sl: undefined };
      zLine = lineFor(bd.z, tmp, 'z');
      sLine = lineFor(bd.s, tmp, 's');
    }
    $('resZodiacLine').textContent = zLine;
    $('resStarLine').textContent = sLine;
  }

  function updateRework() {
    var rec = state.days[todayKey];
    var differ = !!(rec && (rec.b || '') !== (state.birth || ''));
    var btn = $('btnRework');
    btn.hidden = !differ;
    if (differ) {
      btn.textContent = state.birth
        ? '🎂 생년월일 적용해서 다시 보기'
        : '🎂 생년월일 없이 오늘 운세 다시 보기';
    }
  }

  function showResult(rec, animate) {
    fill(rec);
    if (hero) hero.hidden = true;
    resultEl.hidden = false;
    resultEl.classList.remove('is-entering');
    if (animate) {
      void resultEl.offsetWidth;
      resultEl.classList.add('is-entering');
    }
    updateRework();
    startCountdown();
    cardBlob = null;
    setTimeout(function () { buildCardBlob(rec); }, animate ? 800 : 120);
    window.scrollTo(0, 0);
  }

  /* 구형 iOS(무음 스위치를 코드로 못 푸는 버전)에서만 한 번 알려 줘요 */
  function soundHint() {
    try {
      if (!state.sound || !isIOS() || navigator.audioSession) return;
      if (localStorage.getItem('df_sound_hint')) return;
      localStorage.setItem('df_sound_hint', '1');
      setTimeout(function () { toast('소리가 안 들리면 아이폰 옆면 무음 스위치를 확인해 주세요'); }, 900);
    } catch (e) {}
  }

  /* ── 쿠키 깨뜨리기 ──────────────────────────────── */
  function crack() {
    if (opening) return;
    opening = true;
    cookieBtn.disabled = true;
    unlockAudio();

    var rec = state.days[todayKey];
    if (!rec) {
      rec = makeRecord(todayKey, state.birth);
      state.days[todayKey] = rec;
      prune();
      saveState();
    }

    if (reduceMotion()) {
      cookieBtn.classList.add('is-cracked', 'is-unfold', 'is-flying');
      showResult(rec, false);
      opening = false;
      setTimeout(function () { playFanfare(); }, 120);
      return;
    }

    /* 1) 부르르 떨다가 */
    cookieBtn.classList.add('is-shaking');

    /* 2) 바삭! 왼쪽·오른쪽 조각으로 갈라지며 벌어짐 (+부스러기·번쩍) */
    setTimeout(function () {
      cookieBtn.classList.remove('is-shaking');
      cookieBtn.classList.add('is-cracked');
      playCrack();
      soundHint();
      confettiBurst();
      if (navigator.vibrate) { try { navigator.vibrate([14, 38, 22]); } catch (e) {} }
    }, 300);

    /* 3) 틈에서 접힌 종이쪽지가 솟아올랐다가 좌우로 펼쳐짐 */
    setTimeout(function () {
      cookieBtn.classList.add('is-unfold');
      playPaper();
    }, 680);

    /* 4) 쪽지가 떠오르며 결과 화면으로 */
    setTimeout(function () {
      cookieBtn.classList.add('is-flying');
      hero.classList.add('is-leaving');
    }, 1250);

    setTimeout(function () {
      showResult(rec, true);
      playFanfare();
      opening = false;
    }, 1370);
  }

  /* ── 남은 시간 ──────────────────────────────────── */
  function startCountdown() {
    if (countTimer) clearInterval(countTimer);
    var tick = function () {
      var ms = msToMidnight();
      var h = Math.floor(ms / 3600000),
          m = Math.floor(ms / 60000) % 60,
          s = Math.floor(ms / 1000) % 60;
      $('countdown').textContent = pad(h) + ':' + pad(m) + ':' + pad(s);
      if (kstKey() !== todayKey) { location.reload(); }
    };
    tick();
    countTimer = setInterval(tick, 1000);
  }

  /* ── 공유 · 저장 ────────────────────────────────── */
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function cardFileName() { return 'fortune-' + todayKey + '.png'; }

  function shareText(v) {
    return '오늘의 포춘쿠키 🥠\n「' + v.title + '」' +
      (v.zodiacName ? '\n' + v.zodiacName + ' · ' + v.starName : '') +
      '\n' + v.quote + ' — ' + v.author + '\n' + SITE;
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

  function saveCard() {
    var rec = state.days[todayKey];
    if (!rec) return;
    var go = function (blob) {
      var file;
      try { file = new File([blob], cardFileName(), { type: 'image/png' }); } catch (e) { file = null; }
      if (isIOS() && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(function () { download(blob, cardFileName()); });
        toast('공유 화면에서 “이미지 저장”을 눌러 주세요');
      } else {
        download(blob, cardFileName());
        toast('카드 이미지를 저장했어요');
      }
    };
    if (cardBlob) return go(cardBlob);
    toast('카드를 만드는 중이에요…');
    buildCardBlob(rec).then(function (b) { if (b) go(b); else toast('카드를 만들지 못했어요'); });
  }

  function shareResult() {
    var rec = state.days[todayKey];
    if (!rec) return;
    var v = view(rec);
    var payload = { title: '오늘의 포춘쿠키', text: shareText(v), url: SITE };
    if (navigator.share) {
      navigator.share(payload).catch(function () {});
      return;
    }
    copyLink();
  }

  function copyLink() {
    var done = function () { toast('링크를 복사했어요'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SITE).then(done, function () { legacyCopy(); });
    } else { legacyCopy(); }
    function legacyCopy() {
      var ta = document.createElement('textarea');
      ta.value = SITE; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('복사가 잘 안 됐어요. 주소를 길게 눌러 복사해 주세요'); }
      ta.remove();
    }
  }

  /* ── 카드 이미지 (1080×1350) ────────────────────── */
  function buildCardBlob(rec) {
    if (cardBlob) return Promise.resolve(cardBlob);
    if (!window.renderFortuneCard) return Promise.resolve(null);
    var v = view(rec);
    return window.renderFortuneCard(v, kstLong(new Date(rec.d + 'T12:00:00+09:00')))
      .then(function (b) { cardBlob = b; return b; })
      .catch(function () { return null; });
  }

  /* ── 생년월일 UI ────────────────────────────────── */
  function optionList(el, from, to, suffix, placeholder) {
    var html = '<option value="">' + placeholder + '</option>';
    for (var i = from; i <= to; i++) html += '<option value="' + i + '">' + i + suffix + '</option>';
    el.innerHTML = html;
  }
  function buildSelects(pre) {
    var nowY = +(kstKey().slice(0, 4));
    optionList($(pre + 'Year'), 1930, nowY, '년', '연도');
    optionList($(pre + 'Month'), 1, 12, '월', '월');
    optionList($(pre + 'Day'), 1, 31, '일', '일');
  }
  function syncDays(pre) {
    /* 일 목록은 항상 1~31일을 모두 보여 주고, 없는 날짜(예: 4월 31일)는 그 달의 마지막 날로 맞춰요 */
    var dayEl = $(pre + 'Day');
    if (!dayEl.options.length || dayEl.options.length < 32) optionList(dayEl, 1, 31, '일', '일');
    var max = daysInMonth(+($(pre + 'Year').value) || 2000, +($(pre + 'Month').value) || 0);
    if (dayEl.value && +dayEl.value > max) {
      dayEl.value = String(max);
      toast($(pre + 'Month').value + '월은 ' + max + '일까지라 ' + max + '일로 맞췄어요');
    }
  }
  function setSelects(pre, birth) {
    var b = birth ? birth.split('-') : ['', '', ''];
    $(pre + 'Year').value = b[0] ? String(+b[0]) : '';
    $(pre + 'Month').value = b[1] ? String(+b[1]) : '';
    syncDays(pre);
    $(pre + 'Day').value = b[2] ? String(+b[2]) : '';
    paintBadges($(pre === 'b' ? 'bBadges' : 'sheetBadges'), birth);
  }
  function paintBadges(el, birth) {
    if (!el) return;
    var bd = birthInfo(birth);
    var html = badgeHTML(bd);
    el.innerHTML = html;
    el.hidden = !html;
  }
  function paintHeroNote() {
    var note = $('birthNote');
    var bd = birthInfo(state.birth);
    if (bd) {
      note.classList.add('saved');
      note.textContent = bd.label + ' · ' + (bd.z ? bd.z.n : '') + ' · ' + (bd.s ? bd.s.n : '') + ' 저장됨';
    } else {
      note.classList.remove('saved');
      note.textContent = '비워 두면 기본 운세로 바로 깨져요';
    }
  }
  function applyBirth(birth, announce, sync) {
    var prev = state.birth;
    state.birth = birth || '';
    saveState();
    if (sync === false) paintBadges($('bBadges'), state.birth);
    else setSelects('b', state.birth);
    paintHeroNote();
    if (resultEl && !resultEl.hidden) {
      paintBirthBlock(state.days[todayKey]);
      updateRework();
    }
    if (announce && prev !== state.birth) {
      if (state.birth) {
        var bd = birthInfo(state.birth);
        toast(bd ? bd.label + ' 저장! 맞춤 운세 준비 완료' : '생년월일을 저장했어요');
      } else {
        toast('생년월일을 지웠어요');
      }
    }
  }
  function openBirthSheet() {
    pendingBirth = state.birth || '';
    setSelects('s', pendingBirth);
    $('sheetHint').textContent = pendingBirth ? '생년월일을 바꾸면 오늘 운세를 새로 볼 수 있어요' : '비워 두면 기본 운세로 볼 수 있어요';
    birthSheet.hidden = false;
    document.body.style.overflow = 'hidden';
    $('birthClose').focus();
  }
  function closeBirthSheet() {
    birthSheet.hidden = true;
    document.body.style.overflow = '';
  }
  function onSheetChange() {
    syncDays('s');
    pendingBirth = birthFromSelects('s');
    paintBadges($('sheetBadges'), pendingBirth);
    var bd = birthInfo(pendingBirth);
    $('sheetHint').textContent = bd
      ? bd.label + ' · ' + (bd.z ? bd.z.n : '') + ' · ' + (bd.s ? bd.s.n : '')
      : '비워 두면 기본 운세로 볼 수 있어요';
  }

  function rework() {
    if (opening) return;
    opening = true;
    var rec = makeRecord(todayKey, state.birth);
    state.days[todayKey] = rec;
    prune();
    saveState();
    cardBlob = null;
    showResult(rec, true);
    if (state.sound) { unlockAudio(); playFanfare(); }
    confettiBurst();
    toast('생년월일 맞춤 운세로 다시 봤어요');
    var b = $('btnRework');
    b.hidden = true;
    setTimeout(function () { opening = false; }, 600);
  }

  /* ── 보관함 ─────────────────────────────────────── */
  function renderShelf() {
    var list = $('shelfList');
    var keys = Object.keys(state.days).sort().reverse();
    list.innerHTML = '';
    $('shelfEmpty').hidden = keys.length > 0;

    keys.forEach(function (k) {
      var rec = state.days[k];
      var v = view(rec);
      var li = document.createElement('li');
      li.className = 'shelf-item';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shelf-row';
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML =
        '<span class="d">' + k.slice(5).replace('-', '.') + '</span>' +
        '<span class="t">' + esc(v.title) + (k === todayKey ? '<span class="shelf-today">오늘</span>' : '') + '</span>' +
        '<span class="s">' + '★★★★★'.slice(0, v.stars) + '</span>' +
        '<span class="chev" aria-hidden="true">▾</span>';

      var detail = document.createElement('div');
      detail.className = 'shelf-detail';
      detail.innerHTML =
        (v.zodiacName ? '<p class="meta">' + esc(v.zodiacName) + ' · ' + esc(v.starName) + '</p>' : '') +
        '<p>' + esc(v.text) + '</p>' +
        '<p class="q">“' + esc(v.quote) + '”</p>' +
        '<p class="meta">— ' + esc(v.author) + '</p>' +
        '<p class="meta">재물 ' + esc(v.money) + '</p>' +
        '<p class="meta">연애·대인 ' + esc(v.love) + '</p>' +
        '<p class="meta">일·공부 ' + esc(v.work) + '</p>' +
        '<p class="meta">건강 ' + esc(v.health) + '</p>' +
        '<p class="meta">행운의 색 ' + esc(v.colorName) + ' · 숫자 ' + v.number + ' · ' + esc(v.action) + '</p>';

      btn.addEventListener('click', function () {
        var open = li.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });

      li.appendChild(btn);
      li.appendChild(detail);
      list.appendChild(li);
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function openShelf() {
    toastEl.classList.remove('show');
    renderShelf();
    shelf.hidden = false;
    document.body.style.overflow = 'hidden';
    $('shelfClose').focus();
  }
  function closeShelf() {
    shelf.hidden = true;
    document.body.style.overflow = '';
  }

  /* ── 시작 ───────────────────────────────────────── */
  function init() {
    state = loadState();
    todayKey = kstKey();
    var before = Object.keys(state.days).length;
    prune();
    if (Object.keys(state.days).length !== before) saveState();

    $('todayLabel').textContent = kstCompact();

    var sBtn = $('soundBtn');
    var paintSound = function () {
      sBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
      $('soundIcon').textContent = state.sound ? '🔊' : '🔇';
      sBtn.setAttribute('aria-label', state.sound ? '효과음 끄기' : '효과음 켜기');
    };
    paintSound();
    sBtn.addEventListener('click', function () {
      state.sound = !state.sound;
      saveState();
      paintSound();
      if (state.sound) { unlockAudio(); playPop(); }
    });

    /* 생년월일 */
    buildSelects('b');
    buildSelects('s');
    setSelects('b', state.birth);
    paintHeroNote();

    ['bYear', 'bMonth', 'bDay'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        syncDays('b');
        applyBirth(birthFromSelects('b'), false, false);
      });
    });

    var rec = state.days[todayKey];
    if (rec) {
      showResult(rec, false);
      setTimeout(function () { resultEl.classList.add('is-entering'); }, 30);
    } else {
      resultEl.hidden = true;
      hero.hidden = false;
      cookieBtn.disabled = false;
      cookieBtn.addEventListener('click', crack);
    }

    /* 오디오 잠금 해제(첫 터치) */
    ['pointerdown', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, primeAudio, { once: true, passive: true });
    });

    var mb = $('btnMusicMore');
    if (mb) mb.addEventListener('click', function () {
      musicShift++;
      var r = state.days[todayKey];
      if (r) paintMusic(r, view(r));
    });

    $('btnCard').addEventListener('click', saveCard);
    $('btnShare').addEventListener('click', shareResult);
    $('btnCopy').addEventListener('click', copyLink);
    $('btnRework').addEventListener('click', rework);
    $('btnShelf').addEventListener('click', openShelf);
    $('btnShelf2').addEventListener('click', openShelf);
    $('shelfClose').addEventListener('click', closeShelf);
    $('shelfCloseBtn').addEventListener('click', closeShelf);
    shelf.addEventListener('click', function (e) {
      if (e.target && e.target.getAttribute('data-close')) closeShelf();
    });

    $('btnBirthEdit').addEventListener('click', openBirthSheet);
    $('birthClose').addEventListener('click', closeBirthSheet);
    birthSheet.addEventListener('click', function (e) {
      if (e.target && e.target.getAttribute('data-close')) closeBirthSheet();
    });
    ['sYear', 'sMonth', 'sDay'].forEach(function (id) {
      $(id).addEventListener('change', onSheetChange);
    });
    $('birthSave').addEventListener('click', function () {
      pendingBirth = birthFromSelects('s');
      applyBirth(pendingBirth, true);
      closeBirthSheet();
      if (state.birth && state.days[todayKey] && state.days[todayKey].b !== state.birth) {
        setTimeout(function () {
          var rw = $('btnRework');
          if (!rw.hidden) toast('아래 ‘생년월일 적용해서 다시 보기’를 눌러 보세요');
        }, 400);
      }
    });
    $('birthClear').addEventListener('click', function () {
      pendingBirth = '';
      setSelects('s', '');
      applyBirth('', true);
      $('sheetHint').textContent = '비워 두면 기본 운세로 볼 수 있어요';
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!shelf.hidden) closeShelf();
      if (!birthSheet.hidden) closeBirthSheet();
    });

    /* 자정이 지나면 새 쿠키 */
    setInterval(function () {
      if (kstKey() !== todayKey) location.reload();
    }, 30000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
