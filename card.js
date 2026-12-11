/* 오늘의 포춘쿠키 — 오늘의 포춘 카드(1080×1350 PNG) 렌더러 */
(function () {
  'use strict';

  var W = 1080, H = 1350;
  var SERIF = '"Gowun Batang","AppleMyungjo","Nanum Myeongjo","Noto Serif CJK KR",serif';
  var SANS = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",system-ui,sans-serif';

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

  function draw(v, dateLabel) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var x = cv.getContext('2d');

    /* ── 배경 ── */
    var g = x.createLinearGradient(0, 0, W * 0.45, H);
    g.addColorStop(0, '#FDF8EC'); g.addColorStop(0.55, '#F8EDD8'); g.addColorStop(1, '#EFDDC0');
    x.fillStyle = g; x.fillRect(0, 0, W, H);

    var rg = x.createRadialGradient(W / 2, -H * 0.08, 0, W / 2, -H * 0.08, W * 0.95);
    rg.addColorStop(0, 'rgba(255,216,140,.42)'); rg.addColorStop(1, 'rgba(255,216,140,0)');
    x.fillStyle = rg; x.fillRect(0, 0, W, H);

    x.save(); x.globalAlpha = 0.05; x.fillStyle = '#8A5A12';
    for (var i = 0; i < 2200; i++) {
      x.beginPath();
      x.arc(Math.random() * W, Math.random() * H, Math.random() * 1.5 + 0.3, 0, 7);
      x.fill();
    }
    x.restore();

    /* ── 테두리 ── */
    x.strokeStyle = 'rgba(174,124,40,.42)'; x.lineWidth = 3;
    rr(x, 52, 52, W - 104, H - 104, 32); x.stroke();
    x.strokeStyle = 'rgba(174,124,40,.18)'; x.lineWidth = 1.5;
    rr(x, 70, 70, W - 140, H - 140, 24); x.stroke();
    x.fillStyle = 'rgba(174,124,40,.5)';
    [[52, 52], [W - 52, 52], [52, H - 52], [W - 52, H - 52]].forEach(function (p) {
      starPath(x, p[0], p[1], 9, 3.4); x.fill();
    });

    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';

    /* ── 측정 ── */
    var tSize = 74, tLines;
    do {
      x.font = '700 ' + tSize + 'px ' + SERIF;
      tLines = wrapText(x, v.title, 820);
      if (tLines.length <= 2) break;
      tSize -= 5;
    } while (tSize > 44);
    var tH = tLines.length * tSize * 1.25;

    x.font = '33px ' + SANS;
    var bLines = wrapText(x, v.text, 790);
    if (bLines.length > 4) { bLines = bLines.slice(0, 4); bLines[3] = bLines[3].slice(0, -1) + '…'; }
    var bH = bLines.length * 50;

    var qSize = 40, qLines;
    do {
      x.font = qSize + 'px ' + SERIF;
      qLines = wrapText(x, '“' + v.quote + '”', 730);
      if (qLines.length <= 3) break;
      qSize -= 3;
    } while (qSize > 24);
    var qH = 84 + qLines.length * qSize * 1.45 + 44;

    x.font = '28px ' + SANS;
    var aLines = wrapText(x, v.action, 700).slice(0, 2);
    var aH = 30 + aLines.length * 38;

    /* ── 블록 ── */
    var blocks = [
      { h: 120, draw: function (y) {
          x.fillStyle = '#AE7C28';
          try { x.letterSpacing = '12px'; } catch (e) {}
          x.font = '600 29px ' + SERIF;
          x.fillText('오늘의 포춘쿠키', W / 2, y + 32);
          try { x.letterSpacing = '0px'; } catch (e) {}
          x.fillStyle = '#8E7A60';
          x.font = '25px ' + SERIF;
          x.fillText(dateLabel, W / 2, y + 76);
          x.strokeStyle = 'rgba(174,124,40,.4)'; x.lineWidth = 1.4;
          x.beginPath(); x.moveTo(190, y + 110); x.lineTo(492, y + 110); x.stroke();
          x.beginPath(); x.moveTo(588, y + 110); x.lineTo(890, y + 110); x.stroke();
          x.save(); x.translate(W / 2, y + 110); x.rotate(Math.PI / 4);
          x.fillStyle = '#AE7C28'; x.fillRect(-6.5, -6.5, 13, 13); x.restore();
        } },

      { h: tH, draw: function (y) {
          x.fillStyle = '#332718';
          x.font = '700 ' + tSize + 'px ' + SERIF;
          tLines.forEach(function (ln, idx) {
            x.fillText(ln, W / 2, y + tSize * 0.9 + idx * tSize * 1.25);
          });
        } },

      { h: 34, draw: function (y) {
          var gap = 52, sx = W / 2 - gap * 2;
          for (var s = 1; s <= 5; s++) {
            x.fillStyle = s <= v.stars ? '#D2A44E' : 'rgba(174,124,40,.17)';
            starPath(x, sx + (s - 1) * gap, y + 17, 17, 6.8); x.fill();
          }
        } },

      { h: bH, draw: function (y) {
          x.fillStyle = '#5A4934';
          x.font = '33px ' + SANS;
          bLines.forEach(function (ln, idx) { x.fillText(ln, W / 2, y + 30 + idx * 50); });
        } },

      { h: qH, draw: function (y) {
          x.fillStyle = 'rgba(255,255,255,.55)';
          rr(x, 130, y, W - 260, qH, 22); x.fill();
          x.strokeStyle = 'rgba(174,124,40,.26)'; x.lineWidth = 1.4;
          rr(x, 130, y, W - 260, qH, 22); x.stroke();

          x.fillStyle = '#AE7C28';
          try { x.letterSpacing = '8px'; } catch (e) {}
          x.font = '600 21px ' + SANS;
          x.fillText('오늘의 명언', W / 2, y + 38);
          try { x.letterSpacing = '0px'; } catch (e) {}

          x.fillStyle = '#3A2D1D';
          x.font = qSize + 'px ' + SERIF;
          var startY = y + 38 + 30 + qSize * 0.82;
          qLines.forEach(function (ln, idx) { x.fillText(ln, W / 2, startY + idx * qSize * 1.45); });

          x.fillStyle = '#8A6A34';
          x.font = '25px ' + SANS;
          x.fillText('— ' + v.author, W / 2, y + qH - 24);
        } },

      { h: 116, draw: function (y) {
          var cw = (W - 260 - 22) / 2;
          [[130, '행운의 색'], [130 + cw + 22, '행운의 숫자']].forEach(function (c) {
            x.fillStyle = 'rgba(255,255,255,.5)';
            rr(x, c[0], y, cw, 116, 16); x.fill();
            x.strokeStyle = 'rgba(174,124,40,.2)'; x.lineWidth = 1.2;
            rr(x, c[0], y, cw, 116, 16); x.stroke();
            x.fillStyle = '#94805F';
            x.font = '21px ' + SANS;
            x.fillText(c[1], c[0] + cw / 2, y + 38);
          });

          /* 색 */
          var cellC = 130, half = cellC + cw / 2;
          x.font = '600 30px ' + SANS;
          var nameW = x.measureText(v.colorName).width;
          var totalW = nameW + 26;
          x.beginPath(); x.arc(half - totalW / 2 + 11, y + 76, 11, 0, 7);
          x.fillStyle = v.colorHex; x.fill();
          x.strokeStyle = 'rgba(90,60,20,.22)'; x.lineWidth = 1.4; x.stroke();
          x.fillStyle = '#3B2E20';
          x.fillText(v.colorName, half + 15, y + 86);

          /* 숫자 */
          x.fillStyle = '#8A5F17';
          x.font = '700 42px ' + SERIF;
          x.fillText(String(v.number), 130 + cw + 22 + cw / 2, y + 88);
        } },

      { h: aH, draw: function (y) {
          x.fillStyle = '#94805F';
          x.font = '21px ' + SANS;
          x.fillText('오늘의 한 행동', W / 2, y + 22);
          x.fillStyle = '#4F4030';
          x.font = '28px ' + SANS;
          aLines.forEach(function (ln, idx) { x.fillText(ln, W / 2, y + 62 + idx * 38); });
        } }
    ];

    var yStart = 148, yEnd = H - 150;
    var total = blocks.reduce(function (s, b) { return s + b.h; }, 0);
    var free = yEnd - yStart - total;
    var gap = blocks.length > 1 ? Math.max(14, Math.min(48, free / (blocks.length - 1))) : 0;
    var y = yStart + Math.max(0, (free - gap * (blocks.length - 1)) / 2);

    blocks.forEach(function (b) { b.draw(y); y += b.h + gap; });

    /* ── 푸터 ── */
    x.fillStyle = '#A08A66';
    x.font = '24px ' + SERIF;
    x.fillText('매일 0시, 새로운 쿠키가 열려요', W / 2, H - 112);
    x.fillStyle = 'rgba(140,116,80,.85)';
    x.font = '20px ' + SANS;
    x.fillText('jwh781101-ship-it.github.io/daily-fortune', W / 2, H - 76);

    return cv;
  }

  window.renderFortuneCard = function (v, dateLabel) {
    var fonts = (document.fonts && document.fonts.load) ? Promise.all([
      document.fonts.load('700 60px "Gowun Batang"', '오늘의 포춘쿠키'),
      document.fonts.load('400 40px "Gowun Batang"', '오늘의 명언')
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
