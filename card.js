/* 오늘의 포춘쿠키 — 오늘의 포춘 카드(1080×1350 PNG) 렌더러 · 깨발랄 팝 */
(function () {
  'use strict';

  var W = 1080, H = 1350;
  var POP = '"Jua","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
  var SANS = '"Noto Sans KR","Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",system-ui,sans-serif';
  var INK = '#2E2417';
  var INK2 = '#43331F';
  var INK3 = '#8E7C64';
  var BUTTER = '#FFD23F';

  function wrapText(ctx, text, maxW) {
    var out = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === '\n') { out.push(line); line = ''; continue; }
      var test = line + ch;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = ch; }
      else line = test;
    }
    if (line) out.push(line);
    return out;
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function card(ctx, x, y, w, h, r, fill, lw) {
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = lw || 6;
    ctx.strokeStyle = INK; ctx.stroke();
  }

  function starPath(ctx, cx, cy, R, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 === 0 ? R : r;
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function sparkle(ctx, cx, cy, s, color) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.quadraticCurveTo(cx, cy, cx + s, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + s);
    ctx.quadraticCurveTo(cx, cy, cx - s, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - s);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
  }

  function pill(ctx, cx, cy, text, font, padding, fill, textColor) {
    ctx.font = font;
    var tw = ctx.measureText(text).width;
    var w = tw + padding * 2, h = 56;
    card(ctx, cx - w / 2, cy - h / 2, w, h, h / 2, fill, 5);
    ctx.fillStyle = textColor || INK;
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, cy + 11);
    return w;
  }

  function draw(v, dateLabel) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var x = cv.getContext('2d');

    /* ── 배경 ── */
    var g = x.createLinearGradient(0, 0, W * 0.35, H);
    g.addColorStop(0, '#FFF7CE'); g.addColorStop(.42, '#FFF3E4'); g.addColorStop(.76, '#F2FBF2'); g.addColorStop(1, '#E6F9F4');
    x.fillStyle = g; x.fillRect(0, 0, W, H);

    var blob = function (cx, cy, r, c, a) {
      var rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.save(); x.globalAlpha = a; x.fillStyle = rg;
      x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.restore();
    };
    blob(140, 120, 320, '#FFD9A0', .55);
    blob(980, 330, 300, '#FFC5D6', .5);
    blob(120, 1140, 340, '#BDF3EA', .55);
    blob(920, 1180, 300, '#CFE6FF', .45);

    /* 점 패턴 */
    x.save(); x.fillStyle = 'rgba(46,36,23,.09)';
    for (var py = 60; py < H; py += 34) {
      for (var px = 60; px < W; px += 34) {
        x.beginPath(); x.arc(px, py, 1.8, 0, 7); x.fill();
      }
    }
    x.restore();

    /* 장식 조각 */
    var deco = [
      [86, 240, 13, '#FF6B8B'], [1000, 168, 10, '#3DD6C4'], [58, 700, 9, '#FFB703'],
      [1022, 720, 12, '#5AB0FF'], [98, 1210, 11, '#A78BFA'], [986, 1080, 9, '#FF6B8B'],
      [150, 430, 8, '#FFB703'], [930, 470, 8, '#3DD6C4']
    ];
    deco.forEach(function (d) { sparkle(x, d[0], d[1], d[2], d[3]); });

    /* ── 스티커 카드 ── */
    x.save();
    rr(x, 54, 66, W - 108, H - 132, 46);
    x.fillStyle = 'rgba(46,36,23,.16)';
    x.fill();
    x.restore();
    rr(x, 40, 40, W - 80, H - 80, 46);
    x.fillStyle = 'rgba(255,255,255,.86)'; x.fill();
    x.lineWidth = 10; x.strokeStyle = INK; x.stroke();

    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';

    /* ── 측정 ── */
    var tSize = 70, tLines;
    do {
      x.font = '400 ' + tSize + 'px ' + POP;
      tLines = wrapText(x, v.title, 800);
      if (tLines.length <= 2) break;
      tSize -= 5;
    } while (tSize > 44);
    var tH = tLines.length * tSize * 1.16;

    x.font = '500 31px ' + SANS;
    var bLines = wrapText(x, v.text, 780);
    if (bLines.length > 4) { bLines = bLines.slice(0, 4); bLines[3] = bLines[3].slice(0, -1) + '…'; }
    var bH = bLines.length * 46;

    var qSize = 38, qLines;
    do {
      x.font = '400 ' + qSize + 'px ' + POP;
      qLines = wrapText(x, '“' + v.quote + '”', 720);
      if (qLines.length <= 3) break;
      qSize -= 3;
    } while (qSize > 24);
    var qH = 78 + qLines.length * qSize * 1.28 + 46;

    var hasBadge = !!(v.zodiac && v.starSign);
    var badgeH = hasBadge ? 62 : 0;

    /* ── 블록 ── */
    var blocks = [
      { h: 58, draw: function (y) {   /* 상단 브랜드 · 날짜 */
          pill(x, 300, y + 26, '🥠 오늘의 포춘쿠키', '400 30px ' + POP, 26, BUTTER);
          x.fillStyle = INK3;
          x.font = '500 24px ' + SANS;
          x.textAlign = 'right';
          x.fillText(dateLabel, W - 132, y + 38);
          x.textAlign = 'center';
        } },

      { h: tH, draw: function (y) {
          x.fillStyle = INK;
          x.font = '400 ' + tSize + 'px ' + POP;
          tLines.forEach(function (ln, idx) {
            x.fillText(ln, W / 2, y + tSize * 0.92 + idx * tSize * 1.16);
          });
        } },

      { h: 34, draw: function (y) {
          var gap = 50, sx = W / 2 - gap * 2;
          for (var s = 1; s <= 5; s++) {
            starPath(x, sx + (s - 1) * gap, y + 17, 16, 6.6);
            x.fillStyle = s <= v.stars ? '#FF9F1C' : '#E7DCC8';
            x.fill();
            x.lineWidth = 2; x.strokeStyle = s <= v.stars ? '#C76A00' : '#D9CCB4';
            x.stroke();
          }
        } },

      { h: badgeH, draw: function (y) {
          if (!hasBadge) return;
          var zT = v.zodiac.e + ' ' + v.zodiac.n;
          var sT = v.starSign.e + ' ' + v.starSign.n;
          x.font = '400 28px ' + POP;
          var w1 = x.measureText(zT).width + 44;
          var w2 = x.measureText(sT).width + 44;
          var total = w1 + w2 + 18;
          var left = W / 2 - total / 2;
          card(x, left, y + 4, w1, 54, 27, BUTTER, 4.5);
          x.fillStyle = INK; x.fillText(zT, left + w1 / 2, y + 40);
          card(x, left + w1 + 18, y + 4, w2, 54, 27, '#FFD3E0', 4.5);
          x.fillStyle = INK; x.fillText(sT, left + w1 + 18 + w2 / 2, y + 40);
        } },

      { h: bH, draw: function (y) {
          x.fillStyle = INK2;
          x.font = '500 31px ' + SANS;
          bLines.forEach(function (ln, idx) { x.fillText(ln, W / 2, y + 30 + idx * 46); });
        } },

      { h: qH, draw: function (y) {
          card(x, 120, y, W - 240, qH, 30, '#FFF6C9', 6);
          /* 테이프 */
          x.fillStyle = 'rgba(255,255,255,.8)';
          rr(x, W / 2 - 46, y - 12, 92, 24, 5); x.fill();
          x.strokeStyle = 'rgba(46,36,23,.2)'; x.lineWidth = 2; x.stroke();

          x.fillStyle = '#B07E12';
          x.font = '400 23px ' + POP;
          x.fillText('오늘의 명언', W / 2, y + 40);

          x.fillStyle = '#3A2A12';
          x.font = '400 ' + qSize + 'px ' + POP;
          var startY = y + 78 + qSize * 0.78;
          qLines.forEach(function (ln, idx) { x.fillText(ln, W / 2, startY + idx * qSize * 1.28); });

          x.fillStyle = '#8A6A2A';
          x.font = '600 24px ' + SANS;
          x.fillText('— ' + v.author, W / 2, y + qH - 22);
        } },

      { h: 232, draw: function (y) {   /* 행운 포인트 */
          var cw = (W - 240 - 22) / 2;
          var cells = [
            { x: 120, label: '행운의 색', type: 'color' },
            { x: 120 + cw + 22, label: '행운의 숫자', type: 'num' }
          ];
          cells.forEach(function (c) {
            card(x, c.x, y, cw, 104, 22, '#FFFFFF', 5);
            x.fillStyle = INK3; x.font = '700 21px ' + SANS;
            x.fillText(c.label, c.x + cw / 2, y + 34);
            if (c.type === 'color') {
              x.font = '400 30px ' + POP;
              var txt = v.colorName;
              var tw = x.measureText(txt).width;
              var half = c.x + cw / 2, startX = half - (tw + 34) / 2;
              x.beginPath(); x.arc(startX + 12, y + 73, 12, 0, 7);
              x.fillStyle = v.colorHex; x.fill();
              x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
              x.fillStyle = INK; x.textAlign = 'left';
              x.fillText(txt, startX + 34, y + 83);
              x.textAlign = 'center';
            } else {
              x.fillStyle = '#F07C00';
              x.font = '400 46px ' + POP;
              x.fillText(String(v.number), c.x + cw / 2, y + 86);
            }
          });
          card(x, 120, y + 126, W - 240, 106, 22, '#FFFFFF', 5);
          x.fillStyle = INK3; x.font = '700 20px ' + SANS;
          x.fillText('오늘의 한 행동', W / 2, y + 154);
          x.font = '400 27px ' + SANS;
          x.fillStyle = INK2;
          x.fillText(v.action, W / 2, y + 200);
        } }
    ];

    var yStart = 128, yEnd = H - 118;
    var total = blocks.reduce(function (s, b) { return s + b.h; }, 0);
    var free = yEnd - yStart - total;
    var gap = blocks.length > 1 ? Math.max(10, Math.min(38, free / (blocks.length - 1))) : 0;
    var y = yStart + Math.max(0, (free - gap * (blocks.length - 1)) / 2);

    blocks.forEach(function (b) { b.draw(y); y += b.h + gap; });

    /* ── 푸터 ── */
    x.fillStyle = INK3;
    x.font = '400 25px ' + POP;
    x.fillText('매일 0시, 새로운 쿠키가 열려요', W / 2, H - 96);
    x.fillStyle = 'rgba(46,36,23,.55)';
    x.font = '500 19px ' + SANS;
    x.fillText('jwh781101-ship-it.github.io/daily-fortune', W / 2, H - 64);

    return cv;
  }

  window.renderFortuneCard = function (v, dateLabel) {
    var fonts = (document.fonts && document.fonts.load) ? Promise.all([
      document.fonts.load('400 60px "Jua"', '오늘의 포춘쿠키'),
      document.fonts.load('400 31px "Noto Sans KR"', '오늘의 운세'),
      document.fonts.load('500 31px "Noto Sans KR"', '오늘의 운세'),
      document.fonts.load('700 24px "Noto Sans KR"', '행운의 색'),
      document.fonts.load('500 24px "Noto Sans KR"', '2026년 12월 11일')
    ]).catch(function () {}) : Promise.resolve();

    return fonts.then(function () {
      var cv = draw(v, dateLabel);
      return new Promise(function (resolve) {
        try { cv.toBlob(function (b) { resolve(b); }, 'image/png'); }
        catch (e) { resolve(null); }
      });
    });
  };
})();
