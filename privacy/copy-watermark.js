/*!
 * 착착도구 · 사본 워터마크 넣기 v1.0.0
 * ---------------------------------------------------------------------------
 * · 사진(JPG·PNG·WEBP)과 PDF를 그대로 열어, 제출처·날짜가 들어간 문구를
 *   대각선으로 겹쳐 다시 JPG·PNG·PDF로 저장합니다. 사본임을 한눈에 보이게.
 * · PDF는 쪽마다 캔버스에 다시 그려 글자를 합성하므로 한글이 깨지지 않습니다.
 * · 파일은 서버로 전송되지 않습니다. 모든 처리는 이 브라우저 안에서만.
 * · 라이브러리는 필요할 때만 CDN에서 불러옵니다.
 *   pdf.js 3.11.174 (Apache-2.0), pdf-lib 1.17.1 (MIT), Noto Sans KR (OFL)
 * 사용법: 글에 <div id="wmb-copy-watermark"></div> 를 두고 이 스크립트를 불러오세요.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  var CFG = {
"step4": "저장하기",
"angleLbl": "기울기",
"opacityLbl": "진하기",
"sizeLbl": "글자 크기",
"colGray": "진회색",
"colRed": "빨강",
"colBlack": "검정",
"prev": "이전 쪽",
"next": "다음 쪽",
"remove": "빼기",
"tailText": "타 용도 사용 금지",
"phSuffix": "제출용",
"pdfWorking": "PDF를 만드는 중입니다…",
"pdfProgress": "PDF 만드는 중… {i}/{n}쪽",
"pdfDone": "PDF 저장 완료 · {n}쪽",
"pdfFail": "PDF를 만들지 못했습니다. 쪽 수를 줄이거나 다시 시도해 주세요.",
"imgWorking": "이미지를 만드는 중입니다…",
"imgDone": "이미지 저장 완료 · {kb}",
"imgFail": "이미지를 만들지 못했습니다. 다시 시도해 주세요.",
"reading": "파일을 여는 중입니다…",
"errBig": "한 번에 120MB가 넘는 파일은 다룰 수 없습니다. 나눠서 올려 주세요.",
"errPages": "한 번에 40쪽까지만 다룰 수 있습니다. 파일을 나눠서 올려 주세요.",
"loaded": "페이지 {n}쪽을 불러왔습니다. 문구와 배치를 바꾸면 미리보기에 바로 반영됩니다.",
"multiHint": "파일 {n}개",
"libErr": "PDF 처리 도구를 불러오지 못했습니다.\n· 인터넷 연결을 확인한 뒤 새로고침해 주세요.\n· 회사·학교 네트워크나 광고 차단 앱이 막고 있을 수 있습니다.",
"prefix": "wmb",
"rootId": "wmb-copy-watermark",
"api": "WMB",
"brand": "착착도구",
"title": "사본 워터마크 찍기",
"sub": "사진·PDF · 설치 없이",
"lock": "🔒 올린 서류는 이 브라우저에서만 열립니다. 워터마크를 얹은 파일도 서버를 거치지 않고 바로 내려받습니다.",
"step1": "사본이 될 파일 담기",
"dropT": "워터마크를 넣을 사진·PDF를 여기에 놓으세요",
"dropS": "JPG · PNG · WEBP · PDF · 한꺼번에 여러 개도 됩니다",
"pick": "내 파일 고르기",
"step2": "어떤 사본인지 적기",
"ownerLbl": "제출처",
"ownerPh": "예: ○○은행 / 부동산 계약 / ○○공단",
"dateLbl": "쓴 날",
"preBank": "은행·대출",
"preEstate": "부동산 계약",
"preGov": "관공서·회사",
"preFree": "내 문구 그대로",
"freePh": "예: 신분증 사본 · 2026.12.15 · 재발급용 아님",
"tailLbl": "뒤에 ‘타 용도 사용 금지’를 붙입니다",
"textLbl": "이 문구로 찍힙니다",
"step3": "찍히는 모양 맞추기",
"patGrid": "여러 줄로 빼곡히",
"patCenter": "가운데 크게 하나",
"pvEmpty": "아직 담은 파일이 없습니다",
"phText": "파일을 담으면 이 자리에 워터마크가 얹힌 결과가 나타납니다.",
"savePdf": "PDF 한 파일로 받기",
"saveImg": "이 장 JPG로 받기",
"saveJpg": "이 장 JPG로 받기",
"savePng": "이 장 PNG로 받기",
"saveNote": "PDF로 받으면 담은 파일이 쪽 순서 그대로 한 파일로 묶입니다. 사진 한 장이면 원래 형식(JPG·PNG)으로도 받을 수 있습니다.",
"nameBase": "barodogu-watermark",
"preBankOwner": "○○은행",
"preEstateOwner": "부동산 계약",
"preGovOwner": "관공서",
"errKind": "사진(JPG·PNG·WEBP)과 PDF만 담을 수 있습니다.",
"errPdf": "PDF를 열지 못했습니다. 다른 파일로 해보세요.",
"errPdfLock": "비밀번호가 걸린 PDF는 열 수 없습니다. 잠금을 먼저 풀어 주세요.",
"errImg": "이 사진을 열지 못했습니다. JPG나 PNG로 바꿔서 다시 담아 주세요.",
"pri": "#0b7285",
"priD": "#095c6b",
"soft": "#f2fbfc",
"tint": "#d7f2f6",
"line": "#cfe8ec"
};

  var R = CFG.prefix;
  var GUARD = '__' + R + 'Loaded';
  if (window[GUARD]) return;
  window[GUARD] = true;

  var ROOT_ID = CFG.rootId;
  var API = window[CFG.api] || (window[CFG.api] = {});
  var MAX_PAGES = 40;
  var MAX_BYTES = 120 * 1024 * 1024;
  var CDN = {
    pdfjs: ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
      'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js'],
    pdfjsWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
    cmap: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
    pdflib: [
      'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
      'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'
    ],
    font: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-kr@5.0.19/files/noto-sans-kr-korean-700-normal.woff2'
  };
  var FONT_NAME = R + 'WMKR';
  var FONT_STACK = '"' + FONT_NAME + '","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Nanum Gothic",sans-serif';
  var COLORS = { gray: '#4b5563', red: '#dc2626', black: '#111827' };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }
  function isoToday() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function isoToDot(v) {
    if (!v) return todayStr();
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    return m ? m[1] + '.' + m[2] + '.' + m[3] : todayStr();
  }
  function fmtSize(b) {
    if (b < 1024) return b + 'B';
    if (b < 1048576) return Math.round(b / 1024) + 'KB';
    return (b / 1048576).toFixed(1) + 'MB';
  }
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }

  /* ───────────────────────── 스타일 ───────────────────────── */
  var CSS = [
    '#R{--pri:' + CFG.pri + ';--pri-d:' + CFG.priD + ';--soft:' + CFG.soft + ';--tint:' + CFG.tint + ';--line:' + CFG.line + ';',
    '--fg:#1f2937;--sub:#6b7280;--ok:#0f766e;--err:#b91c1c;',
    'font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;color:var(--fg);line-height:1.5;margin:18px 0;-webkit-text-size-adjust:100%}',
    '#R *{box-sizing:border-box}',
    '#R .wm{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px;max-width:100%}',
    '#R .hd{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin-bottom:4px}',
    '#R .hd b{font-size:19px;letter-spacing:-.3px}',
    '#R .hd .v{font-size:12.5px;color:var(--sub)}',
    '#R .lock{font-size:13px;color:var(--ok);background:#f0fdfa;border-radius:10px;padding:8px 12px;margin:8px 0 14px;line-height:1.6}',
    '#R button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '#R input.file{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip:rect(0 0 0 0);pointer-events:none}',
    '#R input[type=text],#R input[type=date]{font:inherit;min-height:44px;width:100%;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--fg)}',
    '#R input[type=text]:focus,#R input[type=date]:focus{outline:2px solid var(--pri);outline-offset:-1px}',
    '#R .st{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700;margin:20px 0 10px;color:#111827}',
    '#R .st:first-of-type{margin-top:6px}',
    '#R .sn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--pri);color:#fff;font-size:13px;font-weight:700;flex:0 0 auto}',
    '#R .drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:140px;border:2px dashed #c3d4e8;border-radius:14px;background:var(--soft);text-align:center;cursor:pointer;padding:16px;transition:background .15s,border-color .15s}',
    '#R .drop.over{background:var(--tint);border-color:var(--pri)}',
    '#R .drop.armed{border-style:solid}',
    '#R .di{font-size:30px;line-height:1.2}',
    '#R .dt{font-size:16.5px;font-weight:700}',
    '#R .ds{font-size:13px;color:var(--sub)}',
    '#R .db{display:inline-flex;align-items:center;justify-content:center;min-height:40px;margin-top:6px;padding:7px 18px;border-radius:999px;background:var(--pri);color:#fff;font-size:14.5px;font-weight:700}',
    '#R .files{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}',
    '#R .fchip{display:inline-flex;align-items:center;gap:6px;max-width:100%;background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:5px 6px 5px 11px;font-size:13px;color:#374151}',
    '#R .fchip .nm{max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#R .fchip .pg{color:var(--sub);font-size:12px}',
    '#R .fchip .x{border:0;background:#e5e7eb;border-radius:50%;width:22px;height:22px;line-height:1;color:#4b5563;font-size:13px;padding:0;flex:0 0 auto}',
    '#R .fchip.on{border-color:var(--pri);background:var(--tint)}',
    '#R .row{display:flex;flex-wrap:wrap;gap:8px}',
    '#R .row>*{flex:1 1 150px}',
    '#R .fld{display:block;min-width:0}',
    '#R .fld span{display:block;font-size:12.5px;font-weight:600;color:var(--sub);margin-bottom:4px}',
    '#R .presets{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}',
    '#R .pc{min-height:38px;padding:6px 12px;border-radius:999px;border:1px solid var(--line);background:#fff;color:#374151;font-size:13.5px;font-weight:600}',
    '#R .pc.on{background:var(--pri);border-color:var(--pri);color:#fff}',
    '#R .txtline{margin:10px 0 0;font-size:13.5px;color:var(--sub);word-break:keep-all}',
    '#R .txtline b{display:block;margin-top:3px;font-size:15px;color:#111827;line-height:1.5;word-break:break-all}',
    '#R .chk{display:flex;align-items:center;gap:8px;margin:10px 0 0;font-size:13.5px;color:#374151;cursor:pointer}',
    '#R .chk input{width:18px;height:18px;accent-color:var(--pri)}',
    '#R .free{display:none;margin:10px 0 0}',
    '#R .free.on{display:block}',
    '#R .seg{display:flex;gap:6px;margin:0 0 10px}',
    '#R .sg{flex:1 1 0;min-height:42px;border-radius:11px;border:1px solid var(--line);background:#fff;color:#374151;font-size:14px;font-weight:600}',
    '#R .sg.on{background:var(--pri);border-color:var(--pri);color:#fff}',
    '#R .sl{margin:0 0 10px}',
    '#R .sl .lb{display:flex;justify-content:space-between;font-size:13px;color:var(--sub);font-weight:600}',
    '#R .sl .lb b{color:#111827}',
    '#R input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:26px;background:transparent;margin:0}',
    '#R input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:3px;background:#dbe4f0}',
    '#R input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;margin-top:-7.5px;border-radius:50%;background:var(--pri);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.25)}',
    '#R input[type=range]::-moz-range-track{height:5px;border-radius:3px;background:#dbe4f0}',
    '#R input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:var(--pri);border:2px solid #fff}',
    '#R .cols{display:flex;gap:6px;margin:2px 0 0}',
    '#R .cc{flex:1 1 0;min-height:40px;border-radius:10px;border:1px solid var(--line);background:#fff;font-size:13.5px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:5px}',
    '#R .cc i{width:13px;height:13px;border-radius:50%;display:inline-block}',
    '#R .cc.on{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}',
    '#R .pv{margin-top:12px}',
    '#R .pvbar{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--sub);margin-bottom:6px}',
    '#R .pvbar .pn{margin-right:auto;font-weight:600;color:#374151}',
    '#R .nav{min-width:34px;height:34px;border-radius:9px;border:1px solid var(--line);background:#fff;color:#374151;font-size:17px;line-height:1;padding:0 8px}',
    '#R .nav[disabled]{opacity:.35}',
    '#R .cvw{position:relative;background:#f1f5f9;border:1px solid var(--line);border-radius:12px;padding:8px;min-height:120px;display:flex;align-items:center;justify-content:center;overflow:hidden}',
    '#R canvas{display:block;max-width:100%;max-height:78vh;width:auto;height:auto;border-radius:6px;box-shadow:0 2px 10px rgba(15,23,42,.12)}',
    '#R canvas.hide{display:none}',
    '#R .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;font-size:13.5px;color:#94a3b8;line-height:1.7}',
    '#R .ph.hide{display:none}',
    '#R .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:50px;padding:10px 16px;border-radius:12px;border:1px solid var(--line);background:#fff;color:var(--fg);font-size:15.5px;font-weight:700;text-decoration:none}',
    '#R .btn:active{transform:translateY(1px)}',
    '#R .btn[disabled]{opacity:.4;cursor:not-allowed}',
    '#R .btn.pri{background:var(--pri);border-color:var(--pri);color:#fff}',
    '#R .btn.pri:hover{background:var(--pri-d)}',
    '#R .note{margin:10px 0 0;font-size:13px;color:var(--sub);line-height:1.7;word-break:keep-all}',
    '#R .msg{display:none;margin-top:10px;font-size:13.5px;border-radius:10px;padding:10px 12px;white-space:pre-line;line-height:1.65}',
    '#R .msg.on{display:block}',
    '#R .msg.info{background:#eff6ff;color:#1e40af}',
    '#R .msg.ok{background:#ecfdf5;color:#065f46}',
    '#R .msg.warn{background:#fffbeb;color:#92400e}',
    '#R .msg.err{background:#fef2f2;color:#991b1b}',
    '#R .busy{position:relative}',
    '#R .busy:after{content:"";position:absolute;inset:0;background:rgba(255,255,255,.55);border-radius:16px}',
    '@media(max-width:640px){',
    '#R .wm{padding:12px;border-radius:14px}',
    '#R .hd b{font-size:17.5px}',
    '#R .row>*{flex:1 1 100%}',
    '#R .btn{min-height:48px;font-size:15px}',
    '#R .cc{font-size:12.5px}',
    '#R .txtline b{font-size:14px}',
    '#R .cvw{padding:6px}',
    '}'
  ].join('').replace(/#R/g, '#' + ROOT_ID);

  /* ───────────────────────── 마크업 ───────────────────────── */
  var HTML = [
    '<div class="wm">',
    '<div class="hd"><b>' + CFG.title + '</b><span class="v">' + CFG.sub + '</span></div>',
    '<div class="lock">' + CFG.lock + '</div>',

    '<div class="st"><span class="sn">1</span>' + CFG.step1 + '</div>',
    '<div class="drop" role="button" tabindex="0" aria-label="' + CFG.pick + '">',
    '<div class="di">🖼️</div>',
    '<div class="dt">' + CFG.dropT + '</div>',
    '<div class="ds">' + CFG.dropS + '</div>',
    '<div class="db">' + CFG.pick + '</div>',
    '</div>',
    '<input class="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple tabindex="-1" aria-hidden="true">',
    '<div class="files"></div>',

    '<div class="st"><span class="sn">2</span>' + CFG.step2 + '</div>',
    '<div class="row">',
    '<label class="fld"><span>' + CFG.ownerLbl + '</span><input class="owner" type="text" maxlength="26" placeholder="' + CFG.ownerPh + '"></label>',
    '<label class="fld"><span>' + CFG.dateLbl + '</span><input class="date" type="date"></label>',
    '</div>',
    '<div class="presets">',
    '<button type="button" class="pc on" data-pre="bank">' + CFG.preBank + '</button>',
    '<button type="button" class="pc" data-pre="estate">' + CFG.preEstate + '</button>',
    '<button type="button" class="pc" data-pre="gov">' + CFG.preGov + '</button>',
    '<button type="button" class="pc" data-pre="free">' + CFG.preFree + '</button>',
    '</div>',
    '<div class="free"><input class="freetext" type="text" maxlength="70" placeholder="' + CFG.freePh + '"></div>',
    '<label class="chk"><input class="tail" type="checkbox" checked>' + CFG.tailLbl + '</label>',
    '<div class="txtline">' + CFG.textLbl + '<b class="txt"></b></div>',

    '<div class="st"><span class="sn">3</span>' + CFG.step3 + '</div>',
    '<div class="seg">',
    '<button type="button" class="sg on" data-pat="grid">' + CFG.patGrid + '</button>',
    '<button type="button" class="sg" data-pat="center">' + CFG.patCenter + '</button>',
    '</div>',
    '<div class="sl"><div class="lb"><span>' + CFG.angleLbl + '</span><b class="angleV">-30°</b></div>',
    '<input class="angle" type="range" min="-45" max="45" step="5" value="-30"></div>',
    '<div class="sl"><div class="lb"><span>' + CFG.opacityLbl + '</span><b class="opacityV">26%</b></div>',
    '<input class="opacity" type="range" min="10" max="60" step="1" value="26"></div>',
    '<div class="sl"><div class="lb"><span>' + CFG.sizeLbl + '</span><b class="sizeV">2.4%</b></div>',
    '<input class="size" type="range" min="12" max="70" step="2" value="24"></div>',
    '<div class="cols">',
    '<button type="button" class="cc on" data-col="gray"><i style="background:' + COLORS.gray + '"></i>' + CFG.colGray + '</button>',
    '<button type="button" class="cc" data-col="red"><i style="background:' + COLORS.red + '"></i>' + CFG.colRed + '</button>',
    '<button type="button" class="cc" data-col="black"><i style="background:' + COLORS.black + '"></i>' + CFG.colBlack + '</button>',
    '</div>',

    '<div class="pv">',
    '<div class="pvbar"><span class="pn">' + CFG.pvEmpty + '</span>',
    '<button type="button" class="nav prev" aria-label="' + CFG.prev + '" disabled>‹</button>',
    '<button type="button" class="nav next" aria-label="' + CFG.next + '" disabled>›</button></div>',
    '<div class="cvw"><canvas class="cv" width="4" height="4" style="display:none"></canvas>',
    '<div class="ph">' + CFG.phText + '</div></div>',
    '</div>',

    '<div class="st"><span class="sn">4</span>' + CFG.step4 + '</div>',
    '<div class="row">',
    '<button type="button" class="btn pri savePdf" disabled>' + CFG.savePdf + '</button>',
    '<button type="button" class="btn saveImg" disabled>' + CFG.saveImg + '</button>',
    '</div>',
    '<div class="note">' + CFG.saveNote + '</div>',
    '<div class="msg"></div>',
    '</div>'
  ].join('');

  /* ───────────────────────── 상태 ───────────────────────── */
  var root, ui = {};
  var S = {
    files: [], pages: [], cur: 0,
    owner: '○○', date: isoToday(), pre: 'bank', tail: true, free: '',
    pattern: 'grid', angle: -30, opacity: 26, size: 24, color: 'gray',
    busy: false, fontReady: false
  };

  /* ───────────────────────── 공통 ───────────────────────── */
  var msgTimer;
  function msg(text, type, keep) {
    if (!ui.msg) return;
    clearTimeout(msgTimer);
    ui.msg.className = 'msg' + (text ? ' on ' + (type || 'info') : '');
    ui.msg.textContent = text || '';
    if (text && !keep && type !== 'err') msgTimer = setTimeout(function () { msg(''); }, 7000);
  }
  function setBusy(b, text) {
    S.busy = b;
    ui.wrap.classList.toggle('busy', b);
    ui.wrap.setAttribute('aria-busy', b ? 'true' : 'false');
    if (b && text) msg(text, 'info', true);
  }

  var fontP = null;
  function ensureFont() {
    if (fontP) return fontP;
    fontP = new Promise(function (resolve) {
      var done = false;
      function finish(ok) { if (!done) { done = true; S.fontReady = ok; resolve(ok); } }
      try {
        if (!window.FontFace || !document.fonts) return finish(false);
        var ff = new FontFace(FONT_NAME, 'url(' + CDN.font + ')', { weight: '700', style: 'normal' });
        ff.load().then(function (f) { try { document.fonts.add(f); } catch (e) {} finish(true); })
          .catch(function () { finish(false); });
      } catch (e) { finish(false); }
      setTimeout(function () { finish(false); }, 5000);
    });
    return fontP;
  }

  var scriptCache = {};
  function loadScript(urls) {
    var list = [].concat(urls);
    if (scriptCache[list[0]]) return scriptCache[list[0]];
    var p = new Promise(function (resolve, reject) {
      var i = 0;
      function next() {
        if (i >= list.length) { reject(new Error('load')); return; }
        var s = document.createElement('script');
        var t = setTimeout(function () { s.remove(); i++; next(); }, 20000);
        s.src = list[i];
        s.async = true;
        s.crossOrigin = 'anonymous';
        s.onload = function () { clearTimeout(t); resolve(); };
        s.onerror = function () { clearTimeout(t); s.remove(); i++; next(); };
        document.head.appendChild(s);
      }
      next();
    });
    scriptCache[list[0]] = p.catch(function (e) { delete scriptCache[list[0]]; throw e; });
    return scriptCache[list[0]];
  }

  var LIBERR = CFG.libErr;
  function needPdfLib() {
    if (window.PDFLib && window.PDFLib.PDFDocument) return Promise.resolve(window.PDFLib);
    return loadScript(CDN.pdflib).then(function () {
      if (!window.PDFLib) throw new Error('nolib');
      return window.PDFLib;
    }).catch(function () { var e = new Error(LIBERR); e.user = true; throw e; });
  }
  var pdfjsP = null;
  function needPdfjs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsP) return pdfjsP;
    pdfjsP = loadScript(CDN.pdfjs).then(function () {
      var lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
      if (!lib) throw new Error('nopdfjs');
      try { lib.GlobalWorkerOptions.workerSrc = CDN.pdfjsWorker; } catch (e) {}
      return lib;
    }).catch(function () { pdfjsP = null; var e = new Error(LIBERR); e.user = true; throw e; });
    return pdfjsP;
  }

  /* ───────────────────────── 파일 넣기 ───────────────────────── */
  function kindOf(file) {
    var t = (file.type || '').toLowerCase();
    var n = (file.name || '').toLowerCase();
    if (t === 'application/pdf' || /\.pdf$/.test(n)) return 'pdf';
    if (/^image\//.test(t) || /\.(jpe?g|png|webp)$/.test(n)) {
      if (/svg/.test(t) || /\.svg$/.test(n)) return '';
      return 'image';
    }
    return '';
  }

  function addFiles(list) {
    var files = Array.prototype.slice.call(list || []);
    if (!files.length) return;
    var totalPages = S.pages.length;
    var totalBytes = S.files.reduce(function (a, f) { return a + (f.size || 0); }, 0);
    var queue = [];

    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var kind = kindOf(f);
      if (!kind) { msg(CFG.errKind, 'warn'); continue; }
      if (totalBytes + f.size > MAX_BYTES) { msg(CFG.errBig, 'err'); break; }
      if (totalPages >= MAX_PAGES) { msg(CFG.errPages, 'warn'); break; }
      totalBytes += f.size;
      totalPages += 1;
      queue.push({ file: f, kind: kind });
    }
    if (!queue.length) return;

    setBusy(true, CFG.reading);
    (async function () {
      var errMsg = '';
      for (var j = 0; j < queue.length; j++) {
        var item = queue[j];
        try {
          if (item.kind === 'image') await addImage(item.file);
          else await addPdf(item.file);
        } catch (e) {
          errMsg = (e && e.user) ? e.message : (item.kind === 'pdf' ? CFG.errPdf : CFG.errImg);
        }
        await tick();
      }
      S.cur = Math.max(0, S.pages.length - 1);
      setBusy(false);
      rebuildPageList();
      render();
      if (errMsg) msg(errMsg, 'err', true);
      else if (S.pages.length) msg(CFG.loaded.replace('{n}', S.pages.length), 'ok');
    })();
  }

  async function addImage(file) {
    if (S.pages.length >= MAX_PAGES) { var e = new Error(CFG.errPages); e.user = true; throw e; }
    var bmp = null;
    try {
      if (window.createImageBitmap) bmp = await createImageBitmap(file);
    } catch (err) { bmp = null; }
    if (!bmp) {
      bmp = await new Promise(function (resolve, reject) {
        var img = new Image();
        var url = URL.createObjectURL(file);
        img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
        img.src = url;
      });
    }
    var w = bmp.width || bmp.naturalWidth, h = bmp.height || bmp.naturalHeight;
    if (!w || !h) { var e2 = new Error(CFG.errImg); e2.user = true; throw e2; }
    var cap = 2600;
    var sc = Math.min(1, cap / Math.max(w, h));
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * sc));
    cv.height = Math.max(1, Math.round(h * sc));
    var cx = cv.getContext('2d');
    cx.fillStyle = '#fff';
    cx.fillRect(0, 0, cv.width, cv.height);
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(bmp, 0, 0, cv.width, cv.height);

    var fit = Math.min(595 / cv.width, 842 / cv.height);
    var fi = S.files.length;
    S.files.push({
      kind: 'image', name: file.name, size: file.size, type: (file.type || ''),
      pages: 1, base: cv
    });
    S.pages.push({
      fi: fi, pi: 0, w: cv.width, h: cv.height,
      ptW: +(cv.width * fit).toFixed(2), ptH: +(cv.height * fit).toFixed(2),
      base: cv
    });
  }

  async function addPdf(file) {
    var pdfjs = await needPdfjs();
    var data = new Uint8Array(await file.arrayBuffer());
    var doc;
    try {
      doc = await pdfjs.getDocument({
        data: data, isEvalSupported: false,
        cMapUrl: CDN.cmap, cMapPacked: true
      }).promise;
    } catch (err) {
      var e = new Error(CFG.errPdfLock); e.user = true; throw e;
    }
    var n = doc.numPages || 0;
    if (!n) { var e2 = new Error(CFG.errPdf); e2.user = true; throw e2; }
    var room = MAX_PAGES - S.pages.length;
    if (n > room) {
      msg(CFG.errPages, 'warn');
      n = room;
    }
    var fi = S.files.length;
    S.files.push({ kind: 'pdf', name: file.name, size: file.size, pages: n, doc: doc, base: null });

    for (var p = 1; p <= n; p++) {
      var page = await doc.getPage(p);
      var vp1 = page.getViewport({ scale: 1 });
      var sc = Math.min(2.4, 1800 / Math.max(vp1.width, vp1.height));
      var vp = page.getViewport({ scale: sc });
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(vp.width));
      cv.height = Math.max(1, Math.round(vp.height));
      var cx = cv.getContext('2d');
      cx.fillStyle = '#fff';
      cx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: cx, viewport: vp }).promise;
      page.cleanup();
      S.pages.push({
        fi: fi, pi: p - 1, w: cv.width, h: cv.height,
        ptW: +vp1.width.toFixed(2), ptH: +vp1.height.toFixed(2), base: cv
      });
      await tick();
    }
  }

  function rebuildPageList() {
    ui.files.innerHTML = '';
    S.files.forEach(function (f, i) {
      var chip = document.createElement('span');
      chip.className = 'fchip' + (S.pages[S.cur] && S.pages[S.cur].fi === i ? ' on' : '');
      chip.innerHTML = '<span class="nm"></span><span class="pg"></span>';
      $('.nm', chip).textContent = f.name;
      $('.pg', chip).textContent = f.kind === 'pdf' ? f.pages + '쪽 · ' + fmtSize(f.size) : fmtSize(f.size);
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'x';
      x.setAttribute('aria-label', CFG.remove + ' ' + f.name);
      x.textContent = '✕';
      x.onclick = function (ev) { ev.stopPropagation(); removeFile(i); };
      chip.appendChild(x);
      chip.onclick = function () { jumpToFile(i); };
      ui.files.appendChild(chip);
    });
    var max = S.pages.length;
    ui.prev.disabled = max < 2 || S.cur <= 0;
    ui.next.disabled = max < 2 || S.cur >= max - 1;
    ui.pn.textContent = max ? (S.cur + 1) + ' / ' + max + (S.files.length > 1 ? ' · ' + CFG.multiHint.replace('{n}', S.files.length) : '') : CFG.pvEmpty;
    var cur = S.pages[S.cur];
    var isImg = cur && S.files[cur.fi] && S.files[cur.fi].kind === 'image';
    ui.savePdf.disabled = !max || S.busy;
    ui.saveImg.disabled = !isImg || S.busy;
    ui.saveImg.textContent = cur ? (S.files[cur.fi].type === 'image/png' ? CFG.savePng : CFG.saveJpg) : CFG.saveImg;
  }

  function removeFile(idx) {
    var f = S.files[idx];
    if (!f) return;
    if (f.doc && f.doc.destroy) { try { f.doc.destroy(); } catch (e) {} }
    S.files.splice(idx, 1);
    S.pages = S.pages.filter(function (p) { return p.fi !== idx; });
    S.pages.forEach(function (p) { if (p.fi > idx) p.fi -= 1; });
    if (S.cur >= S.pages.length) S.cur = Math.max(0, S.pages.length - 1);
    rebuildPageList();
    render();
    if (!S.pages.length) msg('');
  }

  function jumpToFile(idx) {
    for (var i = 0; i < S.pages.length; i++) {
      if (S.pages[i].fi === idx) { S.cur = i; break; }
    }
    rebuildPageList();
    render();
  }

  /* ───────────────────────── 문구 ───────────────────────── */
  function currentText() {
    if (S.pre === 'free') {
      var t = (S.free || '').trim();
      return t || (S.owner || '○○') + ' 제출용';
    }
    var owner = (S.owner || '').trim() || '○○';
    var tail = S.tail ? ' · ' + CFG.tailText : '';
    return owner + ' ' + CFG.phSuffix + ' · ' + isoToDot(S.date) + tail;
  }

  function applyPreset(key) {
    var prevText = currentText();
    S.pre = key;
    $$('.pc', root).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-pre') === key); });
    if (key === 'bank') { S.owner = CFG.preBankOwner; S.color = 'red'; }
    else if (key === 'estate') { S.owner = CFG.preEstateOwner; S.color = 'gray'; }
    else if (key === 'gov') { S.owner = CFG.preGovOwner; S.color = 'black'; }
    ui.free.classList.toggle('on', key === 'free');
    ui.owner.value = S.owner;
    if (key === 'free' && !ui.freetext.value) ui.freetext.value = prevText;
    if (key !== 'free') ui.freetext.value = '';
    syncControls();
    render();
  }

  /* ───────────────────────── 그리기 ───────────────────────── */
  function drawWatermark(cx, w, h) {
    var text = currentText();
    if (!text) return;
    var base = Math.max(10, w * S.size / 1000);      // size slider 12..70 → 1.2%..7.0%
    cx.save();
    cx.globalAlpha = Math.max(0.05, Math.min(0.85, S.opacity / 100));
    cx.fillStyle = COLORS[S.color] || COLORS.gray;
    cx.textBaseline = 'middle';
    cx.textAlign = 'left';
    var ang = (S.angle || 0) * Math.PI / 180;

    if (S.pattern === 'center') {
      var segs = text.split(' · ');
      var main = segs[0] || text;
      var sub = segs.slice(1).join(' · ');
      var fs = base * 2.5;
      var limit = w * 0.86;
      cx.font = '700 ' + fs.toFixed(1) + 'px ' + FONT_STACK;
      var mw = cx.measureText(main).width;
      if (mw > limit && mw > 0) {
        fs = fs * (limit / mw);
        cx.font = '700 ' + fs.toFixed(1) + 'px ' + FONT_STACK;
      }
      var fs2 = fs * 0.58;
      if (sub) {
        cx.font = '700 ' + fs2.toFixed(1) + 'px ' + FONT_STACK;
        var sw = cx.measureText(sub).width;
        if (sw > limit && sw > 0) {
          fs2 = fs2 * (limit / sw);
        }
      }
      cx.translate(w / 2, h / 2);
      cx.rotate(ang);
      cx.textAlign = 'center';
      cx.font = '700 ' + fs.toFixed(1) + 'px ' + FONT_STACK;
      cx.fillText(main, 0, sub ? -fs * 0.6 : 0);
      if (sub) {
        cx.font = '700 ' + fs2.toFixed(1) + 'px ' + FONT_STACK;
        cx.fillText(sub, 0, fs * 0.75);
      }
      cx.restore();
      return;
    }

    // 격자 반복
    cx.font = '700 ' + base.toFixed(1) + 'px ' + FONT_STACK;
    var tw = cx.measureText(text).width;
    var hardLimit = w * 0.62;
    if (tw > hardLimit && tw > 0) {
      var k = hardLimit / tw;
      base = base * k;
      cx.font = '700 ' + base.toFixed(1) + 'px ' + FONT_STACK;
      tw = cx.measureText(text).width;
    }
    var gapX = tw + Math.max(base * 1.6, w * 0.05);
    var gapY = Math.max(base * 5.2, h * 0.13);
    var diag = Math.sqrt(w * w + h * h) + tw;
    cx.translate(w / 2, h / 2);
    cx.rotate(ang);
    var row = 0;
    for (var y = -diag / 2; y <= diag / 2; y += gapY) {
      var shift = (row % 2) ? gapX / 2 : 0;
      for (var x = -diag / 2 - shift; x <= diag / 2; x += gapX) {
        cx.fillText(text, x, y);
      }
      row++;
    }
    cx.restore();
  }

  var compCache = null;
  function composite(page) {
    if (!page) return null;
    if (compCache && compCache.page === page && compCache.key === styleKey()) return compCache.canvas;
    var cv = document.createElement('canvas');
    cv.width = page.w;
    cv.height = page.h;
    var cx = cv.getContext('2d');
    cx.drawImage(page.base, 0, 0);
    drawWatermark(cx, cv.width, cv.height);
    compCache = { page: page, key: styleKey(), canvas: cv };
    return cv;
  }
  function styleKey() {
    return [currentText(), S.pattern, S.angle, S.opacity, S.size, S.color, S.fontReady].join('|');
  }

  var renderToken = 0;
  function render() {
    var page = S.pages[S.cur];
    var token = ++renderToken;
    if (!page) {
      ui.cv.style.display = 'none';
      ui.ph.classList.remove('hide');
      ui.ph.textContent = CFG.phText;
      return;
    }
    ensureFont().then(function () {
      if (token !== renderToken) return;
      var cv = composite(page);
      if (!cv) return;
      ui.cv.width = cv.width;
      ui.cv.height = cv.height;
      var cx = ui.cv.getContext('2d');
      cx.clearRect(0, 0, cv.width, cv.height);
      cx.drawImage(cv, 0, 0);
      ui.cv.style.display = 'block';
      ui.ph.classList.add('hide');
      ui.txt.textContent = currentText();
    });
  }

  /* ───────────────────────── 저장 ───────────────────────── */
  function stamp() {
    var d = new Date();
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  }
  function fileName(ext) {
    return CFG.nameBase + '-' + stamp() + '.' + ext;
  }
  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 8000);
  }
  function dataUrlBytes(url) {
    var b = atob(url.split(',')[1]);
    var arr = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) arr[i] = b.charCodeAt(i);
    return arr;
  }
  function toBlob(cv, type, q) {
    return new Promise(function (res) {
      if (cv.toBlob) cv.toBlob(function (b) { res(b); }, type, q);
      else res(null);
    });
  }

  async function savePdf() {
    if (!S.pages.length || S.busy) return;
    setBusy(true, CFG.pdfWorking);
    try {
      var PDFLib = await needPdfLib();
      await ensureFont();
      var doc = await PDFLib.PDFDocument.create();
      for (var i = 0; i < S.pages.length; i++) {
        var pg = S.pages[i];
        if (!pg.base) continue;
        var cv = composite(pg);
        var bytes = dataUrlBytes(cv.toDataURL('image/jpeg', 0.92));
        var img = await doc.embedJpg(bytes);
        var page = doc.addPage([pg.ptW, pg.ptH]);
        page.drawImage(img, { x: 0, y: 0, width: pg.ptW, height: pg.ptH });
        msg(CFG.pdfProgress.replace('{i}', i + 1).replace('{n}', S.pages.length), 'info', true);
        await tick();
      }
      var out = await doc.save();
      downloadBlob(new Blob([out], { type: 'application/pdf' }), fileName('pdf'));
      msg(CFG.pdfDone.replace('{n}', S.pages.length), 'ok');
    } catch (e) {
      msg(e && e.user ? e.message : CFG.pdfFail, 'err');
    }
    setBusy(false);
    rebuildPageList();
  }

  async function saveImage() {
    var pg = S.pages[S.cur];
    if (!pg || S.busy) return;
    var f = S.files[pg.fi];
    if (!f || f.kind !== 'image') return;
    setBusy(true, CFG.imgWorking);
    try {
      await ensureFont();
      var cv = composite(pg);
      var isPng = (f.type === 'image/png');
      var blob = await toBlob(cv, isPng ? 'image/png' : 'image/jpeg', 0.92);
      if (!blob) throw new Error('blob');
      downloadBlob(blob, fileName(isPng ? 'png' : 'jpg'));
      msg(CFG.imgDone.replace('{kb}', fmtSize(blob.size)), 'ok');
    } catch (e) {
      msg(CFG.imgFail, 'err');
    }
    setBusy(false);
    rebuildPageList();
  }

  /* ───────────────────────── 컨트롤 연결 ───────────────────────── */
  function syncControls() {
    ui.angle.value = S.angle;
    ui.opacity.value = S.opacity;
    ui.size.value = S.size;
    $('.angleV', root).textContent = (S.angle > 0 ? '+' : '') + S.angle + '°';
    $('.opacityV', root).textContent = S.opacity + '%';
    $('.sizeV', root).textContent = (S.size / 10).toFixed(1) + '%';
    $$('.sg', root).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-pat') === S.pattern); });
    $$('.cc', root).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-col') === S.color); });
    ui.txt.textContent = currentText();
  }

  function init() {
    root = document.getElementById(ROOT_ID);
    if (!root) return;
    root.innerHTML = '<style>' + CSS + '</style>' + HTML;

    ui = {
      wrap: $('.wm', root),
      drop: $('.drop', root),
      input: $('.file', root),
      files: $('.files', root),
      owner: $('.owner', root),
      date: $('.date', root),
      free: $('.free', root),
      freetext: $('.freetext', root),
      tail: $('.tail', root),
      txt: $('.txt', root),
      angle: $('.angle', root),
      opacity: $('.opacity', root),
      size: $('.size', root),
      cv: $('.cv', root),
      ph: $('.ph', root),
      pn: $('.pn', root),
      prev: $('.prev', root),
      next: $('.next', root),
      savePdf: $('.savePdf', root),
      saveImg: $('.saveImg', root),
      msg: $('.msg', root)
    };

    ui.date.value = S.date;
    applyPreset('bank');

    ui.drop.addEventListener('click', function () { if (!S.busy) ui.input.click(); });
    ui.drop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ui.input.click(); }
    });
    ui.input.addEventListener('change', function () {
      addFiles(ui.input.files);
      ui.input.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      ui.drop.addEventListener(ev, function (e) { e.preventDefault(); ui.drop.classList.add('over'); });
    });
    ['dragleave', 'dragend'].forEach(function (ev) {
      ui.drop.addEventListener(ev, function () { ui.drop.classList.remove('over'); });
    });
    ui.drop.addEventListener('drop', function (e) {
      e.preventDefault();
      ui.drop.classList.remove('over');
      if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
    });
    document.addEventListener('dragover', function (e) { e.preventDefault(); });
    document.addEventListener('drop', function (e) {
      if (e.target === ui.drop || ui.drop.contains(e.target)) return;
      e.preventDefault();
    });

    ui.owner.addEventListener('input', function () {
      S.owner = ui.owner.value;
      if (S.pre === 'free') return;
      render();
    });
    ui.date.addEventListener('change', function () { S.date = ui.date.value; syncControls(); render(); });
    ui.tail.addEventListener('change', function () { S.tail = ui.tail.checked; syncControls(); render(); });
    ui.freetext.addEventListener('input', function () { S.free = ui.freetext.value; S.pre = 'free'; syncControls(); render(); });

    $$('.pc', root).forEach(function (b) {
      b.addEventListener('click', function () { applyPreset(b.getAttribute('data-pre')); });
    });
    $$('.sg', root).forEach(function (b) {
      b.addEventListener('click', function () {
        S.pattern = b.getAttribute('data-pat');
        syncControls();
        render();
      });
    });
    $$('.cc', root).forEach(function (b) {
      b.addEventListener('click', function () {
        S.color = b.getAttribute('data-col');
        syncControls();
        render();
      });
    });
    ui.angle.addEventListener('input', function () { S.angle = +ui.angle.value; syncControls(); render(); });
    ui.opacity.addEventListener('input', function () { S.opacity = +ui.opacity.value; syncControls(); render(); });
    ui.size.addEventListener('input', function () { S.size = +ui.size.value; syncControls(); render(); });

    ui.prev.addEventListener('click', function () { if (S.cur > 0) { S.cur--; rebuildPageList(); render(); } });
    ui.next.addEventListener('click', function () { if (S.cur < S.pages.length - 1) { S.cur++; rebuildPageList(); render(); } });
    ui.savePdf.addEventListener('click', savePdf);
    ui.saveImg.addEventListener('click', saveImage);

    syncControls();
    rebuildPageList();

    API.state = S;
    API.render = render;
    API.setFiles = function (files) { addFiles(files); };
    API.text = currentText;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
