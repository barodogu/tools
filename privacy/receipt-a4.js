/*!
 * 착착도구 · 영수증·증빙 A4 모아찍기
 * https://barodogu.blogspot.com
 * 모든 처리는 브라우저 안에서만 이뤄지며 사진은 어디로도 전송되지 않습니다.
 * 글에 <div id="bd-receipt-a4"></div> 를 넣고 이 스크립트를 불러오세요.
 * 버전 1.0
 */
(function () {
  'use strict';
  var CFG = {
 "unit": "장",
 "portrait": "세로",
 "landscape": "가로",
 "portraitShort": "세로",
 "landscapeShort": "가로",
 "header": "DOC",
 "rootId": "bd-receipt-a4",
 "prefix": "rct",
 "site": "barodogu.blogspot.com",
 "brandDoc": "착착도구 · 영수증·증빙 A4 모아찍기",
 "title": "영수증·증빙 A4 모아찍기",
 "sub": "휴대폰으로 찍어 둔 영수증과 증빙 서류를 격자에 맞춰 A4로 묶고, 제출·보관용 PDF로 내려받습니다.",
 "lock": "🔒 올린 사진은 어디로도 전송되지 않고 이 브라우저에서만 처리됩니다",
 "step1": "증빙 사진 담기",
 "dropHint": "끌어다 놓거나 버튼으로 골라 주세요 · 최대 30장",
 "pick": "파일 고르기",
 "reverse": "순서 바꾸기",
 "clear": "모두 비우기",
 "countTxt": "담은 사진 {n}장 / A4 {p}쪽",
 "countEmpty": "담긴 사진이 없습니다.",
 "step2": "격자와 인쇄 설정",
 "gridLabel": "격자 (한 쪽에 들어갈 장수)",
 "orientLabel": "인쇄 방향",
 "colorLabel": "사진 처리",
 "colorOrig": "컬러 그대로",
 "colorBW": "흑백 또렷하게",
 "dividers": "칸 구분선(점선) 표시",
 "labelLabel": "사진 아래 글자",
 "labelNone": "없음",
 "labelFile": "파일 이름",
 "labelMemo": "메모",
 "memoPlaceholder": "예: 12월 법인카드",
 "sumTxt": "{grid} 격자 · {o} · {n}장이면 {p}쪽",
 "step3": "인쇄 미리보기",
 "step4": "내려받기",
 "pdf": "PDF로 내려받기",
 "jpg": "JPG로 내려받기",
 "jpgFirst": "첫 쪽만 JPG",
 "perPage": "쪽별 JPG",
 "pageWord": "쪽",
 "note": "PDF는 A4 용지 크기에 맞춰 저장되고, JPG는 300dpi로 저장됩니다. 쪽이 여러 장이면 PDF 한 파일에 담깁니다.",
 "pdfName": "barodogu-receipt-a4.pdf",
 "jpgName": "barodogu-receipt-a4",
 "pdfTitle": "영수증·증빙 A4 모아찍기 · 착착도구",
 "creator": "착착도구 barodogu.blogspot.com",
 "producer": "barodogu receipt-a4",
 "emptyCell": "빈칸",
 "emptyPrev": "사진을 담으면 인쇄 모양이 여기에 보입니다.",
 "pageCap": "{i}쪽 / 전체 {n}쪽",
 "notImage": "이미지 파일만 담을 수 있습니다.",
 "tooMany": "한 번에 30장까지만 담을 수 있습니다.",
 "working": "A4 쪽을 만들고 있습니다…",
 "pdfDone": "PDF를 내려받았습니다 · {p}쪽 · {kb}KB",
 "jpgDone": "JPG를 내려받았습니다.",
 "jpgMulti": "첫 쪽 JPG만 받았습니다. 다른 쪽은 아래 버튼으로 받으세요.",
 "pageSaved": "쪽 JPG를 내려받았습니다 (전체 {n}쪽)",
 "readFail": "장은 읽을 수 없어 건너뛰었습니다.",
 "fail": "내려받기에 실패했습니다. 사진 수를 줄이거나 다시 시도해 주세요.",
 "tUp": "위로",
 "tDown": "아래로",
 "tRot": "90° 회전",
 "tDel": "빼기",
 "primary": "#0b7285",
 "dark": "#0b4f5c",
 "soft": "#ecfeff",
 "soft2": "#d8f3f7",
 "border": "#cfe8ec",
 "border2": "#7cc4cf"
};
  var ROOT_ID = CFG.rootId;
  var P = CFG.prefix;
  var MAX_SRC = 1800;         // 원본 긴 변 최대 픽셀 (메모리 보호)
  var MAX_FILES = 30;
  var PREVIEW_DPI = 96;
  var PDF_DPI = 200;
  var JPG_DPI = 300;
  var A4 = { w: 210, h: 297 };            // mm
  var MARGIN_MM = 11, GAP_MM = 4.5, PAD_MM = 1.5, LABEL_MM = 7;

  var GRIDS = {
    '2x2': { cols: 2, rows: 2 },
    '2x3': { cols: 2, rows: 3 },
    '3x3': { cols: 3, rows: 3 }
  };

  function cls(n) { return P + '-' + n; }

  /* ---------------- 스타일 ---------------- */
  var CSS = [
    '.' + P + '{box-sizing:border-box;max-width:720px;margin:18px auto;padding:18px;border:1px solid ' + CFG.border + ';border-radius:18px;background:#fff;color:#1f2937;font-size:16px;line-height:1.55;-webkit-text-size-adjust:100%}',
    '.' + P + ' *,' + '.' + P + ' *:before,' + '.' + P + ' *:after{box-sizing:border-box}',
    '.' + P + ' h3.' + cls('title') + '{margin:0 0 4px;font-size:21px;line-height:1.3;color:' + CFG.dark + ';border:0;padding:0}',
    '.' + P + ' .' + cls('sub') + '{margin:0 0 12px;font-size:14px;color:#4b5563}',
    '.' + P + ' .' + cls('lock') + '{display:inline-block;margin:0 0 4px;padding:5px 11px;border-radius:999px;background:' + CFG.soft + ';color:' + CFG.dark + ';font-size:13px;font-weight:700}',
    '.' + P + ' button,' + '.' + P + ' summary,' + '.' + P + ' label{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '.' + P + ' .' + cls('step') + '{margin:14px 0 0;padding:14px;border:1px solid ' + CFG.border + ';border-radius:14px;background:#fcfdff}',
    '.' + P + ' .' + cls('h2') + '{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:16px;font-weight:800;color:' + CFG.dark + '}',
    '.' + P + ' .' + cls('h2') + ' b{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;border-radius:50%;background:' + CFG.primary + ';color:#fff;font-size:13px}',
    '.' + P + ' .' + cls('drop') + '{display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px 12px;border:2px dashed ' + CFG.border2 + ';border-radius:14px;background:' + CFG.soft + ';text-align:center;transition:background .15s,border-color .15s}',
    '.' + P + ' .' + cls('drop') + '.on{border-color:' + CFG.primary + ';background:' + CFG.soft2 + '}',
    '.' + P + ' .' + cls('drop') + ' .' + cls('ic') + '{font-size:30px;line-height:1}',
    '.' + P + ' .' + cls('drop') + ' p{margin:0;font-size:14px;color:#475569}',
    '.' + P + ' .' + cls('btn') + '{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:9px 16px;border-radius:11px;border:1px solid #cbd5e1;background:#fff;color:#1f2937;font:inherit;font-size:15px;font-weight:700}',
    '.' + P + ' .' + cls('btn') + ':active{transform:scale(.985)}',
    '.' + P + ' .' + cls('btn') + '[disabled]{opacity:.45;cursor:not-allowed;transform:none}',
    '.' + P + ' .' + cls('pri') + '{background:' + CFG.primary + ';border-color:' + CFG.primary + ';color:#fff}',
    '.' + P + ' .' + cls('row') + '{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}',
    '.' + P + ' .' + cls('row') + '>.' + cls('btn') + '{flex:1 1 150px}',
    '.' + P + ' .' + cls('count') + '{margin:10px 0 0;font-size:14px;color:#475569;font-weight:700}',
    '.' + P + ' .' + cls('items') + '{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px;margin:10px 0 0}',
    '.' + P + ' .' + cls('item') + '{position:relative;border:1px solid ' + CFG.border + ';border-radius:11px;background:#fff;padding:6px;min-width:0}',
    '.' + P + ' .' + cls('th') + '{position:relative;display:flex;align-items:center;justify-content:center;height:92px;border-radius:7px;background:#f1f5f9;overflow:hidden}',
    '.' + P + ' .' + cls('th') + ' img{max-width:100%;max-height:100%;display:block}',
    '.' + P + ' .' + cls('num') + '{position:absolute;top:3px;left:3px;min-width:20px;height:20px;padding:0 4px;border-radius:10px;background:rgba(15,23,42,.82);color:#fff;font-size:12px;font-weight:700;line-height:20px;text-align:center}',
    '.' + P + ' .' + cls('deg') + '{position:absolute;top:3px;right:3px;padding:1px 5px;border-radius:8px;background:rgba(15,23,42,.72);color:#fff;font-size:11px;font-weight:700}',
    '.' + P + ' .' + cls('nm') + '{margin:5px 0 4px;font-size:11px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.' + P + ' .' + cls('ctl') + '{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}',
    '.' + P + ' .' + cls('ctl') + ' button{height:30px;padding:0;border:1px solid #d7dee8;border-radius:7px;background:#f8fafc;color:#334155;font:inherit;font-size:13px;font-weight:700;line-height:1}',
    '.' + P + ' .' + cls('ctl') + ' button[data-act="del"]{color:#b91c1c}',
    '.' + P + ' .' + cls('field') + '{margin:10px 0 0}',
    '.' + P + ' .' + cls('lab') + '{display:block;margin:0 0 5px;font-size:13px;font-weight:700;color:#475569}',
    '.' + P + ' .' + cls('seg') + '{display:flex;gap:5px;padding:4px;border-radius:12px;background:#eef2f7}',
    '.' + P + ' .' + cls('seg') + ' button{flex:1;min-height:42px;padding:4px 2px;border:0;border-radius:9px;background:transparent;color:#475569;font:inherit;font-size:13.5px;font-weight:700;line-height:1.2}',
    '.' + P + ' .' + cls('seg') + ' button.on{background:#fff;color:' + CFG.dark + ';box-shadow:0 1px 4px rgba(0,0,0,.13)}',
    '.' + P + ' .' + cls('chk') + '{display:flex;align-items:center;gap:9px;min-height:42px;font-size:14.5px;font-weight:700;color:#334155}',
    '.' + P + ' .' + cls('chk') + ' input{width:20px;height:20px;flex:none;accent-color:' + CFG.primary + '}',
    '.' + P + ' .' + cls('in') + '{display:block;width:100%;min-height:44px;margin:6px 0 0;padding:8px 12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#111;font:inherit;font-size:16px}',
    '.' + P + ' .' + cls('sum') + '{margin:12px 0 0;padding:10px 12px;border-radius:11px;background:' + CFG.soft + ';color:' + CFG.dark + ';font-size:14px;font-weight:800}',
    '.' + P + ' .' + cls('prev') + '{display:flex;flex-direction:column;gap:12px}',
    '.' + P + ' .' + cls('page') + '{margin:0;padding:8px;border:1px solid ' + CFG.border + ';border-radius:11px;background:#f8fafc}',
    '.' + P + ' .' + cls('page') + ' canvas{display:block;width:100%;height:auto;border-radius:4px;background:#fff;box-shadow:0 1px 6px rgba(15,23,42,.13)}',
    '.' + P + ' .' + cls('cap') + '{margin:5px 0 0;font-size:12px;color:#64748b;text-align:center}',
    '.' + P + ' .' + cls('empty') + '{margin:14px 0 0;padding:22px 10px;border-radius:11px;background:#f8fafc;color:#94a3b8;font-size:14px;text-align:center}',
    '.' + P + ' .' + cls('msg') + '{margin:12px 0 0;padding:10px 12px;border-radius:10px;font-size:14px;display:none}',
    '.' + P + ' .' + cls('msg') + '.on{display:block}',
    '.' + P + ' .' + cls('msg') + '.info{background:' + CFG.soft + ';border-left:4px solid ' + CFG.primary + ';color:' + CFG.dark + '}',
    '.' + P + ' .' + cls('msg') + '.ok{background:#ecfdf5;border-left:4px solid #059669;color:#065f46}',
    '.' + P + ' .' + cls('msg') + '.err{background:#fef2f2;border-left:4px solid #dc2626;color:#991b1b}',
    '.' + P + ' .' + cls('note') + '{margin:10px 0 0;font-size:13px;color:#6b7280}',
    '.' + P + ' .' + cls('pages') + '{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}',
    '.' + P + ' .' + cls('pages') + ' button{min-height:40px;padding:6px 12px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:#334155;font:inherit;font-size:13px;font-weight:700}',
    '.' + P + ' input[type=file]{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip:rect(0 0 0 0)}',
    '@media (max-width:420px){.' + P + '{padding:13px;border-radius:14px;margin:12px auto}.' + P + ' .' + cls('title') + '{font-size:19px}.' + P + ' .' + cls('step') + '{padding:11px}.' + P + ' .' + cls('items') + '{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}.' + P + ' .' + cls('th') + '{height:78px}.' + P + ' .' + cls('btn') + '{font-size:14px;padding:9px 10px}.' + P + ' .' + cls('seg') + ' button{font-size:12.5px}}'
  ].join('\n');

  /* ---------------- 유틸 ---------------- */
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== false) e.setAttribute(k, attrs[k]);
    }
    if (html != null) e.innerHTML = html;
    return e;
  }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function mm2px(mm, dpi) { return mm / 25.4 * dpi; }

  function injectCSS() {
    if (document.getElementById(P + '-style')) return;
    var s = el('style', { id: P + '-style' });
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------------- 이미지 처리 ---------------- */
  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        var scale = Math.min(1, MAX_SRC / Math.max(w, h));
        var c = cv(w * scale, h * scale);
        var cx = c.getContext('2d');
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
        cx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('read')); };
      img.src = url;
    });
  }

  function rotateCanvas(src, deg) {
    deg = ((deg % 360) + 360) % 360;
    if (!deg) return src;
    var swap = deg === 90 || deg === 270;
    var c = cv(swap ? src.height : src.width, swap ? src.width : src.height);
    var x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    x.rotate(deg * Math.PI / 180);
    x.drawImage(src, -src.width / 2, -src.height / 2);
    return c;
  }

  /* 흑백 선명: 명도 → 2%·98% 분위수 대비 스트레치 → 종이 흰색 강조 */
  function toSharpGray(src) {
    var c = cv(src.width, src.height);
    var x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(src, 0, 0);
    var data;
    try { data = x.getImageData(0, 0, c.width, c.height); } catch (e) { return src; }
    var p = data.data, n = p.length, i;
    var hist = new Uint32Array(256);
    for (i = 0; i < n; i += 4) {
      var l = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) | 0;
      hist[l]++;
    }
    var total = n / 4, acc = 0, lo = 0, hi = 255, gotLo = false;
    for (i = 0; i < 256; i++) {
      acc += hist[i];
      if (!gotLo && acc > total * 0.02) { lo = i; gotLo = true; }
      if (acc > total * 0.985) { hi = i; break; }
    }
    if (hi - lo < 55) { lo = Math.max(0, lo - 26); hi = Math.min(255, hi + 26); }
    var span = Math.max(1, hi - lo);
    var lut = new Uint8Array(256);
    for (i = 0; i < 256; i++) {
      var t = (i - lo) / span;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      t = (t - 0.5) * 1.28 + 0.5;                    // 대비
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (t > 0.72) t = t + (t - 0.72) * 0.55;        // 종이를 더 하얗게
      t = t > 1 ? 1 : t;
      lut[i] = Math.round(t * 255);
    }
    for (i = 0; i < n; i += 4) {
      var g = lut[(p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) | 0];
      p[i] = p[i + 1] = p[i + 2] = g;
    }
    x.putImageData(data, 0, 0);
    return c;
  }

  /* ---------------- 상태 ---------------- */
  var state = {
    items: [],
    grid: '2x3',
    orient: 'portrait',
    bw: false,
    dividers: true,
    labelMode: 'none',
    memo: '',
    uid: 0,
    busy: false
  };
  var root, refs = {};

  function cells() { return GRIDS[state.grid].cols * GRIDS[state.grid].rows; }
  function pageCount() { return Math.max(1, Math.ceil(state.items.length / cells())); }

  function itemCanvas(it) { return rotateCanvas(it.src, it.rot); }

  function renderCanvas(it, bw) {
    var key = bw ? 'bw' : 'c';
    if (!it.cache) it.cache = {};
    var k = it.rot + '-' + key;
    if (it.cache[k]) return it.cache[k];
    var base = itemCanvas(it);
    var out = bw ? toSharpGray(base) : base;
    it.cache[k] = out;
    return out;
  }

  function dropCache(it) { it.cache = {}; }

  /* ---------------- 페이지 그리기 ---------------- */
  function drawPage(pageIndex, dpi, preview) {
    var g = GRIDS[state.grid];
    var portrait = state.orient === 'portrait';
    var pw = portrait ? A4.w : A4.h, ph = portrait ? A4.h : A4.w;
    var c = cv(mm2px(pw, dpi), mm2px(ph, dpi));
    var x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);

    var m = mm2px(MARGIN_MM, dpi), gap = mm2px(GAP_MM, dpi);
    var cw = (c.width - m * 2 - gap * (g.cols - 1)) / g.cols;
    var ch = (c.height - m * 2 - gap * (g.rows - 1)) / g.rows;
    var labelH = state.labelMode === 'none' ? 0 : mm2px(LABEL_MM, dpi);
    var pad = mm2px(PAD_MM, dpi);
    var start = pageIndex * g.cols * g.rows;

    for (var r = 0; r < g.rows; r++) {
      for (var col = 0; col < g.cols; col++) {
        var idx = start + r * g.cols + col;
        var cellX = m + col * (cw + gap), cellY = m + r * (ch + gap);
        var it = state.items[idx];
        if (!it) {
          if (preview) {
            x.save();
            x.setLineDash([mm2px(1.4, dpi), mm2px(1.4, dpi)]);
            x.strokeStyle = '#e2e8f0';
            x.lineWidth = Math.max(1, mm2px(0.3, dpi));
            x.strokeRect(cellX + pad, cellY + pad, cw - pad * 2, ch - pad * 2);
            x.restore();
            x.fillStyle = '#cbd5e1';
            x.font = Math.round(mm2px(3.4, dpi)) + 'px system-ui, sans-serif';
            x.textAlign = 'center'; x.textBaseline = 'middle';
            x.fillText(CFG.emptyCell, cellX + cw / 2, cellY + ch / 2);
            x.textAlign = 'start'; x.textBaseline = 'alphabetic';
          }
          continue;
        }
        var src = renderCanvas(it, state.bw);
        var availW = cw - pad * 2, availH = ch - pad * 2 - labelH;
        var scale = Math.min(availW / src.width, availH / src.height);
        var dw = src.width * scale, dh = src.height * scale;
        var dx = cellX + (cw - dw) / 2, dy = cellY + (ch - labelH - dh) / 2;
        if (dy < cellY + pad) dy = cellY + pad;
        x.drawImage(src, dx, dy, dw, dh);
        x.strokeStyle = 'rgba(100,116,139,.42)';
        x.lineWidth = Math.max(1, mm2px(0.22, dpi));
        x.strokeRect(dx, dy, dw, dh);

        if (labelH) {
          var text = state.labelMode === 'file' ? it.name : (state.memo ? state.memo + ' ' + (idx + 1) : '#' + (idx + 1));
          drawLabel(x, text, cellX, cellY + ch - labelH, cw, labelH, pad, dpi);
        }
      }
    }

    if (state.dividers) {
      x.save();
      x.strokeStyle = '#94a3b8';
      x.lineWidth = Math.max(1, mm2px(0.3, dpi));
      x.setLineDash([mm2px(1.6, dpi), mm2px(1.6, dpi)]);
      for (var i = 1; i < g.cols; i++) {
        var lx = m + i * (cw + gap) - gap / 2;
        x.beginPath(); x.moveTo(lx, m); x.lineTo(lx, c.height - m); x.stroke();
      }
      for (var j = 1; j < g.rows; j++) {
        var ly = m + j * (ch + gap) - gap / 2;
        x.beginPath(); x.moveTo(m, ly); x.lineTo(c.width - m, ly); x.stroke();
      }
      x.restore();
    }
    return c;
  }

  function drawLabel(x, text, cx, cy, cw, chh, pad, dpi) {
    var size = Math.round(mm2px(3.5, dpi));
    var maxW = cw - pad * 2;
    x.font = '600 ' + size + 'px system-ui,-apple-system,"Malgun Gothic",sans-serif';
    x.fillStyle = '#475569';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    var t = String(text);
    if (x.measureText(t).width > maxW) {
      while (t.length > 1 && x.measureText(t + '…').width > maxW) t = t.slice(0, -1);
      t = t + '…';
    }
    x.fillText(t, cx + cw / 2, cy + chh / 2 + size * 0.05);
    x.textAlign = 'start';
    x.textBaseline = 'alphabetic';
  }

  /* ---------------- 미니 PDF 작성 (JPEG 페이지 임베드) ---------------- */
  function strBytes(s) {
    var b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
    return b;
  }
  function b64ToBytes(b64) {
    var bin = atob(b64), n = bin.length, out = new Uint8Array(n);
    for (var i = 0; i < n; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function jpegBytes(canvas) {
    var url = canvas.toDataURL('image/jpeg', 0.86);
    return { bytes: b64ToBytes(url.slice(url.indexOf(',') + 1)), w: canvas.width, h: canvas.height };
  }
  function pad10(n) { var s = String(n); while (s.length < 10) s = '0' + s; return s; }

  function buildPdf(pages, meta) {
    var chunks = [], pos = 0;
    function push(x) { var b = typeof x === 'string' ? strBytes(x) : x; chunks.push(b); pos += b.length; }
    var offsets = {};
    function begin(id) { offsets[id] = pos; push(id + ' 0 obj\n'); }

    push('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');

    var kids = [], n = pages.length;
    for (var i = 0; i < n; i++) kids.push(3 + i * 3 + ' 0 R');

    begin(1);
    push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    begin(2);
    push('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>\nendobj\n');

    for (var p = 0; p < n; p++) {
      var pg = pages[p], id = 3 + p * 3;
      var wPt = (pg.wPt).toFixed(2), hPt = (pg.hPt).toFixed(2);

      begin(id);
      push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + wPt + ' ' + hPt + '] ' +
           '/Resources << /XObject << /Im0 ' + (id + 2) + ' 0 R >> /ProcSet [/PDF /ImageC] >> ' +
           '/Contents ' + (id + 1) + ' 0 R >>\nendobj\n');

      var content = 'q\n' + wPt + ' 0 0 ' + hPt + ' 0 0 cm\n/Im0 Do\nQ\n';
      begin(id + 1);
      push('<< /Length ' + content.length + ' >>\nstream\n');
      push(content);
      push('endstream\nendobj\n');

      begin(id + 2);
      push('<< /Type /XObject /Subtype /Image /Width ' + pg.w + ' /Height ' + pg.h +
           ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.bytes.length + ' >>\nstream\n');
      push(pg.bytes);
      push('\nendstream\nendobj\n');
    }

    var infoId = 3 + n * 3;
    var date = new Date();
    var pdfDate = 'D:' + date.getFullYear() + pad10(date.getMonth() + 1).slice(-2) + pad10(date.getDate()).slice(-2) +
      pad10(date.getHours()).slice(-2) + pad10(date.getMinutes()).slice(-2) + pad10(date.getSeconds()).slice(-2);
    function pdfStr(s) {
      var t = String(s), hex = '<FEFF';
      for (var q = 0; q < t.length; q++) {
        var cp = t.charCodeAt(q);
        if (cp > 0xffff) { cp -= 0x10000; var hi = 0xd800 + (cp >> 10), lo2 = 0xdc00 + (cp & 0x3ff);
          hex += ('0000' + hi.toString(16).toUpperCase()).slice(-4) + ('0000' + lo2.toString(16).toUpperCase()).slice(-4); }
        else hex += ('0000' + cp.toString(16).toUpperCase()).slice(-4);
      }
      return hex + '>';
    }
    begin(infoId);
    push('<< /Title ' + pdfStr(meta.title) + ' /Creator ' + pdfStr(meta.creator) +
         ' /Producer ' + pdfStr(meta.producer) + ' /CreationDate ' + pdfStr(pdfDate) + ' >>\nendobj\n');

    var maxId = infoId;
    var xrefPos = pos;
    var xref = 'xref\n0 ' + (maxId + 1) + '\n0000000000 65535 f \n';
    for (var k = 1; k <= maxId; k++) xref += pad10(offsets[k]) + ' 00000 n \n';
    xref += 'trailer\n<< /Size ' + (maxId + 1) + ' /Root 1 0 R /Info ' + infoId + ' 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
    push(xref);

    var total = 0, i2;
    for (i2 = 0; i2 < chunks.length; i2++) total += chunks[i2].length;
    var out = new Uint8Array(total), at = 0;
    for (i2 = 0; i2 < chunks.length; i2++) { out.set(chunks[i2], at); at += chunks[i2].length; }
    return out;
  }

  /* ---------------- 다운로드 ---------------- */
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: name, rel: 'noopener' });
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
  }

  function msg(kind, html) {
    var m = refs.msg;
    if (!m) return;
    m.className = cls('msg') + ' on ' + kind;
    m.innerHTML = html;
  }
  function clearMsg() { if (refs.msg) refs.msg.className = cls('msg'); }
  function setBusy(on) {
    state.busy = on;
    [refs.btnPdf, refs.btnJpg, refs.btnPick].forEach(function (b) { if (b) b.disabled = on; });
    if (refs.pdfPages) Array.prototype.forEach.call(refs.pdfPages.querySelectorAll('button'), function (b) { b.disabled = on; });
  }

  /* ---------------- UI ---------------- */
  function build() {
    injectCSS();
    root = document.getElementById(ROOT_ID);
    if (!root) {
      root = el('div', { id: ROOT_ID });
      var host = document.querySelector('.post-body, .entry-content, article') || document.body;
      host.appendChild(root);
    }
    root.className = P;
    root.innerHTML = '';

    root.appendChild(el('h3', { class: cls('title') }, CFG.title));
    root.appendChild(el('p', { class: cls('sub') }, CFG.sub));
    root.appendChild(el('div', { class: cls('lock') }, CFG.lock));

    /* 1단계 */
    var s1 = el('div', { class: cls('step') });
    s1.appendChild(el('div', { class: cls('h2') }, '<b>1</b>' + CFG.step1));
    var drop = el('div', { class: cls('drop'), role: 'button', tabindex: '0' });
    drop.appendChild(el('div', { class: cls('ic') }, '📄'));
    drop.appendChild(el('p', null, CFG.dropHint));
    var pick = el('button', { type: 'button', class: cls('btn') + ' ' + cls('pri') }, CFG.pick);
    drop.appendChild(pick);
    s1.appendChild(drop);
    var input = el('input', { type: 'file', accept: 'image/*', multiple: 'multiple', 'aria-label': CFG.pick });
    s1.appendChild(input);
    var count = el('div', { class: cls('count') }, '');
    s1.appendChild(count);
    var itemsBox = el('div', { class: cls('items') });
    s1.appendChild(itemsBox);
    var row1 = el('div', { class: cls('row') });
    var btnReverse = el('button', { type: 'button', class: cls('btn') }, CFG.reverse);
    var btnClear = el('button', { type: 'button', class: cls('btn') }, CFG.clear);
    row1.appendChild(btnReverse);
    row1.appendChild(btnClear);
    s1.appendChild(row1);
    root.appendChild(s1);

    /* 2단계 */
    var s2 = el('div', { class: cls('step') });
    s2.appendChild(el('div', { class: cls('h2') }, '<b>2</b>' + CFG.step2));

    var f1 = el('div', { class: cls('field') });
    f1.appendChild(el('span', { class: cls('lab') }, CFG.gridLabel));
    var segGrid = el('div', { class: cls('seg'), role: 'group' });
    [['2x2', '2×2 · 4' + CFG.unit], ['2x3', '2×3 · 6' + CFG.unit], ['3x3', '3×3 · 9' + CFG.unit]].forEach(function (o) {
      var b = el('button', { type: 'button', 'data-grid': o[0] }, o[1]);
      if (o[0] === state.grid) b.className = 'on';
      segGrid.appendChild(b);
    });
    f1.appendChild(segGrid);
    s2.appendChild(f1);

    var f2 = el('div', { class: cls('field') });
    f2.appendChild(el('span', { class: cls('lab') }, CFG.orientLabel));
    var segOrient = el('div', { class: cls('seg'), role: 'group' });
    [['portrait', CFG.portrait], ['landscape', CFG.landscape]].forEach(function (o) {
      var b = el('button', { type: 'button', 'data-orient': o[0] }, o[1]);
      if (o[0] === state.orient) b.className = 'on';
      segOrient.appendChild(b);
    });
    f2.appendChild(segOrient);
    s2.appendChild(f2);

    var f3 = el('div', { class: cls('field') });
    f3.appendChild(el('span', { class: cls('lab') }, CFG.colorLabel));
    var segColor = el('div', { class: cls('seg'), role: 'group' });
    [['color', CFG.colorOrig], ['bw', CFG.colorBW]].forEach(function (o) {
      var b = el('button', { type: 'button', 'data-color': o[0] }, o[1]);
      if ((o[0] === 'bw') === state.bw) b.className = 'on';
      segColor.appendChild(b);
    });
    f3.appendChild(segColor);
    s2.appendChild(f3);

    var chkDiv = el('label', { class: cls('chk') });
    var inpDiv = el('input', { type: 'checkbox' });
    inpDiv.checked = state.dividers;
    chkDiv.appendChild(inpDiv);
    chkDiv.appendChild(document.createTextNode(CFG.dividers));
    s2.appendChild(chkDiv);

    var f4 = el('div', { class: cls('field') });
    f4.appendChild(el('span', { class: cls('lab') }, CFG.labelLabel));
    var segLabel = el('div', { class: cls('seg'), role: 'group' });
    [['none', CFG.labelNone], ['file', CFG.labelFile], ['memo', CFG.labelMemo]].forEach(function (o) {
      var b = el('button', { type: 'button', 'data-label': o[0] }, o[1]);
      if (o[0] === state.labelMode) b.className = 'on';
      segLabel.appendChild(b);
    });
    f4.appendChild(segLabel);
    var memo = el('input', { type: 'text', class: cls('in'), placeholder: CFG.memoPlaceholder, maxlength: '30' });
    memo.style.display = state.labelMode === 'memo' ? 'block' : 'none';
    f4.appendChild(memo);
    s2.appendChild(f4);

    var sum = el('div', { class: cls('sum') }, '');
    s2.appendChild(sum);
    root.appendChild(s2);

    /* 3단계 */
    var s3 = el('div', { class: cls('step') });
    s3.appendChild(el('div', { class: cls('h2') }, '<b>3</b>' + CFG.step3));
    var prev = el('div', { class: cls('prev') });
    s3.appendChild(prev);
    root.appendChild(s3);

    /* 4단계 */
    var s4 = el('div', { class: cls('step') });
    s4.appendChild(el('div', { class: cls('h2') }, '<b>4</b>' + CFG.step4));
    var row2 = el('div', { class: cls('row') });
    var btnPdf = el('button', { type: 'button', class: cls('btn') + ' ' + cls('pri'), disabled: 'disabled' }, CFG.pdf);
    var btnJpg = el('button', { type: 'button', class: cls('btn'), disabled: 'disabled' }, CFG.jpg);
    row2.appendChild(btnPdf);
    row2.appendChild(btnJpg);
    s4.appendChild(row2);
    var pagesBox = el('div', { class: cls('pages') });
    s4.appendChild(pagesBox);
    var note = el('p', { class: cls('note') }, CFG.note);
    s4.appendChild(note);
    var msgBox = el('div', { class: cls('msg'), role: 'status', 'aria-live': 'polite' });
    s4.appendChild(msgBox);
    root.appendChild(s4);

    refs = {
      drop: drop, input: input, pick: pick, count: count, items: itemsBox,
      segGrid: segGrid, segOrient: segOrient, segColor: segColor, segLabel: segLabel,
      memo: memo, sum: sum, prev: prev, btnPdf: btnPdf, btnJpg: btnJpg,
      pdfPages: pagesBox, msg: msgBox, chkDiv: inpDiv
    };

    /* 이벤트 */
    drop.addEventListener('click', function () { input.click(); });
    pick.addEventListener('click', function (e) { e.stopPropagation(); input.click(); });
    drop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });
    input.addEventListener('change', function () {
      if (input.files && input.files.length) addFiles(input.files);
      input.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (t) {
      drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('on'); });
    });
    ['dragleave', 'dragend'].forEach(function (t) {
      drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('on'); });
    });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); drop.classList.remove('on');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    });
    root.addEventListener('dragover', function (e) { e.preventDefault(); });
    root.addEventListener('drop', function (e) { e.preventDefault(); });

    itemsBox.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!b) return;
      var card = b.closest('.' + cls('item'));
      var id = Number(card.getAttribute('data-id'));
      var idx = state.items.findIndex(function (it) { return it.id === id; });
      if (idx < 0) return;
      var act = b.getAttribute('data-act');
      if (act === 'del') { state.items.splice(idx, 1); refresh(); }
      else if (act === 'rot') {
        var it = state.items[idx];
        it.rot = (it.rot + 90) % 360;
        dropCache(it);
        refresh();
      } else if (act === 'up' && idx > 0) {
        var t = state.items[idx - 1]; state.items[idx - 1] = state.items[idx]; state.items[idx] = t; refresh();
      } else if (act === 'down' && idx < state.items.length - 1) {
        var t2 = state.items[idx + 1]; state.items[idx + 1] = state.items[idx]; state.items[idx] = t2; refresh();
      }
    });

    btnClear.addEventListener('click', function () {
      if (!state.items.length) return;
      state.items = [];
      clearMsg();
      refresh();
    });
    btnReverse.addEventListener('click', function () {
      if (state.items.length < 2) return;
      state.items.reverse();
      refresh();
    });

    segGrid.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-grid]'); if (!b) return;
      state.grid = b.getAttribute('data-grid');
      setOn(segGrid, b); refresh();
    });
    segOrient.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-orient]'); if (!b) return;
      state.orient = b.getAttribute('data-orient');
      setOn(segOrient, b); refresh();
    });
    segColor.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-color]'); if (!b) return;
      state.bw = b.getAttribute('data-color') === 'bw';
      setOn(segColor, b); refresh(true);
    });
    segLabel.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-label]'); if (!b) return;
      state.labelMode = b.getAttribute('data-label');
      setOn(segLabel, b);
      memo.style.display = state.labelMode === 'memo' ? 'block' : 'none';
      if (state.labelMode === 'memo') memo.focus();
      refresh();
    });
    chkDiv.addEventListener('change', function () { state.dividers = !!inpDiv.checked; refresh(); });
    memo.addEventListener('input', function () { state.memo = memo.value.trim(); refresh(); });

    btnPdf.addEventListener('click', exportPdf);
    btnJpg.addEventListener('click', function () { exportJpg(true); });

    refresh();
  }

  function setOn(box, btn) {
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) { b.className = ''; });
    btn.className = 'on';
  }

  /* ---------------- 파일 추가 ---------------- */
  function addFiles(list) {
    var files = Array.prototype.slice.call(list).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|hei[cf])$/i.test(f.name); });
    if (!files.length) { msg('err', CFG.notImage); return; }
    var room = MAX_FILES - state.items.length;
    var skipped = 0;
    if (files.length > room) { skipped = files.length - room; files = files.slice(0, Math.max(0, room)); }
    if (!files.length) { msg('err', CFG.tooMany); return; }
    setBusy(true);
    var chain = Promise.resolve();
    files.forEach(function (f) {
      chain = chain.then(function () {
        return loadImage(f).then(function (c) {
          state.items.push({ id: ++state.uid, name: f.name || ('사진' + state.uid), src: c, rot: 0, cache: {} });
        }).catch(function () {
          skipped++;
        });
      });
    });
    chain.then(function () {
      setBusy(false);
      clearMsg();
      if (skipped) msg('err', skipped + CFG.readFail);
      refresh();
    });
  }

  /* ---------------- 렌더 ---------------- */
  var rafId = 0;
  function refresh(full) {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function () {
      rafId = 0;
      paint(full);
    });
  }

  function paint() {
    var n = state.items.length;
    var per = cells(), pages = pageCount();

    /* 목록 */
    refs.items.innerHTML = '';
    state.items.forEach(function (it, i) {
      var card = el('div', { class: cls('item'), 'data-id': it.id });
      var th = el('div', { class: cls('th') });
      var thumb = itemCanvas(it);
      var scale = Math.min(88 / thumb.width, 88 / thumb.height, 1);
      var im = el('img', {
        src: thumb.toDataURL('image/jpeg', 0.72),
        alt: '',
        width: Math.round(thumb.width * scale),
        height: Math.round(thumb.height * scale)
      });
      th.appendChild(im);
      th.appendChild(el('span', { class: cls('num') }, String(i + 1)));
      if (it.rot) th.appendChild(el('span', { class: cls('deg') }, it.rot + '°'));
      card.appendChild(th);
      card.appendChild(el('div', { class: cls('nm') }, it.name));
      var ctl = el('div', { class: cls('ctl') });
      ctl.appendChild(el('button', { type: 'button', 'data-act': 'up', title: CFG.tUp, 'aria-label': CFG.tUp, disabled: i === 0 ? 'disabled' : null }, '↑'));
      ctl.appendChild(el('button', { type: 'button', 'data-act': 'down', title: CFG.tDown, 'aria-label': CFG.tDown, disabled: i === n - 1 ? 'disabled' : null }, '↓'));
      ctl.appendChild(el('button', { type: 'button', 'data-act': 'rot', title: CFG.tRot, 'aria-label': CFG.tRot }, '⟳'));
      ctl.appendChild(el('button', { type: 'button', 'data-act': 'del', title: CFG.tDel, 'aria-label': CFG.tDel }, '✕'));
      card.appendChild(ctl);
      refs.items.appendChild(card);
    });

    refs.count.textContent = n ? CFG.countTxt.replace('{n}', n).replace('{p}', pages) : CFG.countEmpty;

    /* 배치 요약 */
    var g = GRIDS[state.grid];
    refs.sum.textContent = CFG.sumTxt
      .replace('{grid}', g.cols + '×' + g.rows)
      .replace('{n}', n)
      .replace('{p}', pages)
      .replace('{o}', state.orient === 'portrait' ? CFG.portraitShort : CFG.landscapeShort);

    /* 미리보기 */
    refs.prev.innerHTML = '';
    if (!n) {
      refs.prev.appendChild(el('div', { class: cls('empty') }, CFG.emptyPrev));
    } else {
      var build = pages;
      for (var p = 0; p < build; p++) {
        var fig = el('figure', { class: cls('page') });
        var c = drawPage(p, PREVIEW_DPI, true);
        c.style.width = '100%';
        fig.appendChild(c);
        fig.appendChild(el('figcaption', { class: cls('cap') }, CFG.pageCap.replace('{i}', p + 1).replace('{n}', pages)));
        refs.prev.appendChild(fig);
      }
    }

    /* 저장 버튼 */
    refs.btnPdf.disabled = !n;
    refs.btnJpg.disabled = !n;
    refs.pdfPages.innerHTML = '';
    if (n > 1) {
      refs.pdfPages.appendChild(el('span', { class: cls('lab') }, CFG.perPage));
      for (var q = 0; q < pages; q++) {
        (function (pi) {
          var b = el('button', { type: 'button' }, (pi + 1) + CFG.pageWord);
          b.addEventListener('click', function () { exportJpgPage(pi); });
          refs.pdfPages.appendChild(b);
        })(q);
      }
    }
    if (n && pages > 1) refs.btnJpg.textContent = CFG.jpgFirst;
    else refs.btnJpg.textContent = CFG.jpg;
  }

  /* ---------------- 내보내기 ---------------- */
  function renderPages(dpi) {
    var out = [], pages = pageCount();
    for (var i = 0; i < pages; i++) out.push(drawPage(i, dpi, false));
    return out;
  }

  function exportPdf() {
    if (!state.items.length || state.busy) return;
    setBusy(true);
    msg('info', CFG.working);
    setTimeout(function () {
      try {
        var pages = pageCount();
        var canvases = renderPages(PDF_DPI);
        var list = canvases.map(function (c) {
          var j = jpegBytes(c);
          var portrait = state.orient === 'portrait';
          var pw = portrait ? A4.w : A4.h, ph = portrait ? A4.h : A4.w;
          j.wPt = mm2px(pw, 72); j.hPt = mm2px(ph, 72);
          return j;
        });
        var bytes = buildPdf(list, { title: CFG.pdfTitle, creator: CFG.creator, producer: CFG.producer });
        download(new Blob([bytes], { type: 'application/pdf' }), CFG.pdfName);
        msg('ok', CFG.pdfDone.replace('{p}', pages).replace('{kb}', Math.max(1, Math.round(bytes.length / 1024))));
      } catch (e) {
        msg('err', CFG.fail + (e && e.message ? ' (' + e.message + ')' : ''));
      } finally {
        setBusy(false);
      }
    }, 30);
  }

  function exportJpg(all) {
    if (!state.items.length || state.busy) return;
    setBusy(true);
    msg('info', CFG.working);
    setTimeout(function () {
      try {
        var pages = pageCount();
        var canvases = renderPages(JPG_DPI);
        canvases.forEach(function (c, i) {
          var name = CFG.jpgName + (pages > 1 ? '-' + (i + 1) : '') + '.jpg';
          if (i === 0) {
            c.toBlob(function (blob) {
              if (blob) download(blob, name);
            }, 'image/jpeg', 0.92);
          }
        });
        if (pages > 1) msg('info', CFG.jpgMulti.replace('{n}', pages));
        else msg('ok', CFG.jpgDone);
        void all;
      } catch (e) {
        msg('err', CFG.fail);
      } finally {
        setBusy(false);
      }
    }, 30);
  }

  function exportJpgPage(pi) {
    if (state.busy) return;
    setBusy(true);
    setTimeout(function () {
      try {
        var c = drawPage(pi, JPG_DPI, false);
        var pages = pageCount();
        c.toBlob(function (blob) {
          if (blob) download(blob, CFG.jpgName + '-' + (pi + 1) + '.jpg');
        }, 'image/jpeg', 0.92);
        msg('ok', (pi + 1) + CFG.pageSaved.replace('{n}', pages));
      } catch (e) { msg('err', CFG.fail); }
      finally { setBusy(false); }
    }, 20);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
