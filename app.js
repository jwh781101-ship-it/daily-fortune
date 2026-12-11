/* 오늘의 포춘쿠키 — app.js */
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

  var $ = function (id) { return document.getElementById(id); };

  var hero = $('hero'), cookieBtn = $('cookieBtn'), resultEl = $('result'),
      stage = $('stage'), shelf = $('shelf'), toastEl = $('toast');

  var state, todayKey, opening = false, cardBlob = null, countTimer = null, storageOK = true;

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
  function shortLabel(key) {
    var p = key.split('-');
    var wd = '일월화수목금토'[new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()];
    return p[0] + '.' + p[1] + '.' + p[2] + ' (' + wd + ')';
  }
  function msToMidnight() {
    var t = Date.now() + KST_MS;
    return 86400000 - (t % 86400000);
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

  /* ── 오늘의 쪽지 뽑기 ───────────────────────────── */
  function makeRecord(key) {
    var r = mulberry32(hashStr(key + '|' + state.uid));
    function pick(arr) { return arr && arr.length ? Math.floor(r() * arr.length) : 0; }
    var rec = {
      d: key,
      fi: pick(D), qi: pick(Q), ci: pick(C), ai: pick(A),
      mi: pick(L.money), li: pick(L.love), wi: pick(L.work), hi: pick(L.health),
      num: 1 + Math.floor(r() * 99),
      t: Date.now()
    };
    return rec;
  }

  function view(rec) {
    var f = D[rec.fi] || { t: '오늘의 쪽지', s: 3, d: '' };
    var q = Q[rec.qi] || { q: '', a: '', n: '' };
    var col = C[rec.ci] || { n: '—', c: '#dddddd' };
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
      action: A[rec.ai] || '오늘 하고 싶은 일 하나'
    };
  }

  /* ── 소리 ───────────────────────────────────────── */
  var ac = null;
  function audio() {
    if (!state.sound) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) ac = new AC();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function playCrack() {
    var a = audio(); if (!a) return;
    try {
      var dur = 0.26, sr = a.sampleRate;
      var buf = a.createBuffer(1, Math.floor(sr * dur), sr);
      var d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) {
        var t = i / d.length;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * 0.9;
      }
      var src = a.createBufferSource(); src.buffer = buf;
      var bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.7;
      var g = a.createGain(); g.gain.value = 0.16;
      src.connect(bp); bp.connect(g); g.connect(a.destination); src.start();
    } catch (e) {}
  }
  function playChime() {
    var a = audio(); if (!a) return;
    try {
      [880, 1320, 1760].forEach(function (f, i) {
        var o = a.createOscillator(), g = a.createGain();
        o.type = 'sine'; o.frequency.value = f;
        var start = a.currentTime + i * 0.045;
        g.gain.setValueAtTime(0, start);
        g.gain.linearRampToValueAtTime(0.055 / (i + 1), start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
        o.connect(g); g.connect(a.destination);
        o.start(start); o.stop(start + 0.95);
      });
    } catch (e) {}
  }

  /* ── 화면 채우기 ────────────────────────────────── */
  function starsHTML(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += '<span' + (i <= n ? '' : ' class="off"') + '>★</span>';
    return s;
  }

  function fill(rec) {
    var v = view(rec);
    $('resDate').textContent = shortLabel(rec.d);
    $('resTitle').textContent = v.title;
    var st = $('resStars');
    st.innerHTML = starsHTML(v.stars);
    st.setAttribute('aria-label', '오늘의 운세 지수 ' + v.stars + '점 (5점 만점)');
    $('resText').textContent = v.text;
    $('resMoney').textContent = v.money;
    $('resLove').textContent = v.love;
    $('resWork').textContent = v.work;
    $('resHealth').textContent = v.health;
    $('resQuote').textContent = v.quote;
    $('resAuthor').textContent = v.author ? '— ' + v.author : '';
    $('resNote').textContent = v.note;
    $('resColor').textContent = v.colorName;
    $('resSwatch').style.background = v.colorHex;
    $('resNumber').textContent = v.number;
    $('resAction').textContent = v.action;
    document.title = v.title + ' · 오늘의 포춘쿠키';
    return v;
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
    startCountdown();
    cardBlob = null;
    setTimeout(function () { buildCardBlob(rec); }, animate ? 900 : 120);
    window.scrollTo(0, 0);
  }

  /* ── 쿠키 깨뜨리기 ──────────────────────────────── */
  function reduceMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }

  function crack() {
    if (opening) return;
    opening = true;
    cookieBtn.disabled = true;

    var rec = state.days[todayKey];
    if (!rec) {
      rec = makeRecord(todayKey);
      state.days[todayKey] = rec;
      prune();
      saveState();
    }

    if (reduceMotion()) { showResult(rec, false); return; }

    playCrack();
    cookieBtn.classList.add('is-shaking');

    setTimeout(function () {
      cookieBtn.classList.remove('is-shaking');
      cookieBtn.classList.add('is-cracked');
      if (navigator.vibrate) { try { navigator.vibrate([12, 40, 18]); } catch (e) {} }
    }, 560);

    setTimeout(function () { cookieBtn.classList.add('is-flying'); }, 820);

    setTimeout(function () { hero.classList.add('is-leaving'); }, 1120);

    setTimeout(function () {
      showResult(rec, true);
      playChime();
    }, 1480);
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
    return '오늘의 포춘쿠키 🥠\n「' + v.title + '」\n' + v.quote + ' — ' + v.author + '\n' + SITE;
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function saveCard() {
    var rec = state.days[todayKey];
    if (!rec) return;
    var v = view(rec);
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

  /* ── 보관함 ─────────────────────────────────────── */
  function renderShelf() {
    var list = $('shelfList');
    var keys = Object.keys(state.days).sort().reverse();
    list.innerHTML = '';
    $('shelfEmpty').hidden = keys.length > 0;

    keys.forEach(function (k, i) {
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

    $('todayLabel').textContent = kstLong();
    var sBtn = $('soundBtn');
    var paintSound = function () {
      sBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
      $('soundIcon').textContent = state.sound ? '🔔' : '🔕';
      sBtn.setAttribute('aria-label', state.sound ? '효과음 끄기' : '효과음 켜기');
    };
    paintSound();
    sBtn.addEventListener('click', function () {
      state.sound = !state.sound;
      saveState();
      paintSound();
      if (state.sound) playChime();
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

    $('btnCard').addEventListener('click', saveCard);
    $('btnShare').addEventListener('click', shareResult);
    $('btnCopy').addEventListener('click', copyLink);
    $('btnShelf').addEventListener('click', openShelf);
    $('btnShelf2').addEventListener('click', openShelf);
    $('shelfClose').addEventListener('click', closeShelf);
    $('shelfCloseBtn').addEventListener('click', closeShelf);
    shelf.addEventListener('click', function (e) {
      if (e.target && e.target.getAttribute('data-close')) closeShelf();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !shelf.hidden) closeShelf();
    });

    /* 자정이 지나면 새 쿠키 */
    setInterval(function () {
      if (kstKey() !== todayKey) location.reload();
    }, 30000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
