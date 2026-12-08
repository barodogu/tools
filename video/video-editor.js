/*!
 * 착착도구 · 동영상 간편 편집기
 * https://barodogu.blogspot.com
 * 동영상과 사진은 브라우저 안에서만 처리되며 어디로도 전송되지 않습니다.
 * 글에 <div id="bd-video-editor"></div> 를 넣고 이 스크립트를 불러오세요.
 * 버전 1.0
 */
(function () {
  'use strict';

  var CFG = {
 "rootId": "bd-video-editor",
 "prefix": "vdb",
 "site": "barodogu.blogspot.com",
 "brandDoc": "착착도구 · 동영상 간편 편집기",
 "title": "동영상 간편 편집기",
 "sub": "찍어 둔 짧은 영상을 자르고, 움짤로 바꾸고, 원하는 장면만 사진으로 건지는 도구입니다.",
 "lock": "🔒 영상은 내 브라우저에서만 열리고 어디로도 올라가지 않습니다",
 "step1": "편집할 영상 담기",
 "dropHint": "파일을 끌어다 놓거나 ‘파일 고르기’를 눌러 주세요 · MP4·WebM·MOV",
 "pick": "파일 고르기",
 "metaLoad": "영상을 불러오고 있습니다…",
 "metaTpl": "{name} / {dur}{sec} / {w}×{h}",
 "sec": "초",
 "step2": "남길 구간 정하기",
 "placeholder": "영상을 담으면 이 자리에서 바로 볼 수 있습니다.",
 "play": "▶ 이 구간 보기",
 "pause": "⏸ 멈춤",
 "trimStart": "처음",
 "trimEnd": "끝",
 "trimNote": "막대를 옮기면 그 장면이 바로 보입니다. 남길 부분만 확인하고 넘어가세요.",
 "step3": "화면 다듬기",
 "ratioLabel": "남길 비율",
 "rOrig": "그대로",
 "turnLabel": "돌리기·뒤집기",
 "rotate": "90°씩 돌리기",
 "rotNow": "현재 {deg}°",
 "flipOn": "· 뒤집힘",
 "flip": "좌우 뒤집기",
 "outTpl": "저장될 크기 {w}×{h}px",
 "step4": "빠르기와 소리",
 "speedLabel": "재생 빠르기",
 "muteLabel": "소리 없애기",
 "step5": "저장하기",
 "fpsLabel": "움짤 부드러움",
 "fpsUnit": "fps",
 "widthLabel": "움짤 가로 크기",
 "gifBtn": "움짤(GIF)로 만들기",
 "vidBtn": "영상으로 내려받기",
 "pngBtn": "이 장면 PNG",
 "jpgBtn": "이 장면 JPG",
 "note": "모든 작업은 브라우저 안에서만 이뤄지고 영상은 서버로 가지 않습니다. 실시간으로 다시 그리는 방식이라 1분 안팎의 쇼츠·릴스·휴대폰 화면 녹화 클립을 다듬고 움짤을 만드는 데 알맞습니다. 영상 저장은 남긴 길이만큼 시간이 걸립니다.",
 "gifName": "barodogu-video",
 "vidName": "barodogu-video",
 "pngName": "barodogu-scene",
 "jpgName": "barodogu-scene",
 "gifWorking": "움짤 만드는 중… {i}/{n}장",
 "gifDone": "움짤 완성 · {n}장 · {kb}KB",
 "gifTooLong": "한 번에 {max}초({fps}fps)까지 움짤로 만들 수 있습니다. 구간을 줄이거나 부드러움을 낮춰 보세요.",
 "trimErr": "남길 구간을 0.2초보다 길게 잡아 주세요.",
 "vidWorking": "영상을 다시 그리는 중입니다…",
 "vidDone": "영상 저장 완료 · {ext} · {kb}KB",
 "noRec": "지금 브라우저에서는 영상 저장을 지원하지 않습니다. 움짤이나 장면 저장을 이용해 주세요.",
 "recFail": "영상 저장에 실패했습니다. 구간을 줄이거나 크롬·엣지에서 다시 시도해 주세요.",
 "imgFail": "장면을 저장하지 못했습니다. 다시 눌러 주세요.",
 "pngDone": "PNG 저장 완료 · {w}×{h} · {kb}KB",
 "jpgDone": "JPG 저장 완료 · {w}×{h} · {kb}KB",
 "badFile": "영상 파일만 담을 수 있습니다.",
 "loadFail": "이 영상을 읽지 못했습니다. MP4(H.264)나 WebM 파일로 다시 시도해 주세요.",
 "primary": "#0b7285",
 "dark": "#0b4f5c",
 "soft": "#ecfeff",
 "soft2": "#cff5fa",
 "border": "#cfe8ec",
 "border2": "#7cc4cf"
};
  var ROOT_ID = CFG.rootId;
  var P = CFG.prefix;
  var GIF_MAX_FRAMES = 240;   // GIF 최대 프레임 (약 24초 @10fps)
  var VID_MAX = 1280;         // 동영상 내보내기 긴 변
  var PREV_MAX = 720;         // 미리보기 긴 변
  var IMG_MAX = 1920;         // 장면 캡처 긴 변

  function cls(n) { return P + '-' + n; }

  /* ---------------- 스타일 ---------------- */
  var CSS = [
    '.' + P + '{box-sizing:border-box;max-width:760px;margin:18px auto;padding:18px;border:1px solid ' + CFG.border + ';border-radius:18px;background:#fff;color:#1f2937;font-size:16px;line-height:1.55;-webkit-text-size-adjust:100%}',
    '.' + P + ' *,' + '.' + P + ' *:before,' + '.' + P + ' *:after{box-sizing:border-box}',
    '.' + P + ' h3.' + cls('title') + '{margin:0 0 4px;font-size:21px;line-height:1.3;color:' + CFG.dark + ';border:0;padding:0}',
    '.' + P + ' .' + cls('sub') + '{margin:0 0 12px;font-size:14px;color:#4b5563}',
    '.' + P + ' .' + cls('lock') + '{display:inline-block;margin:0 0 2px;padding:5px 11px;border-radius:999px;background:' + CFG.soft + ';color:' + CFG.dark + ';font-size:13px;font-weight:700}',
    '.' + P + ' button,' + '.' + P + ' label,' + '.' + P + ' select{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '.' + P + ' .' + cls('step') + '{margin:14px 0 0;padding:14px;border:1px solid ' + CFG.border + ';border-radius:14px;background:#fcfdff;transition:opacity .2s}',
    '.' + P + ' .' + cls('step') + '.' + cls('off') + '{opacity:.5}',
    '.' + P + ' .' + cls('h2') + '{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:16px;font-weight:800;color:' + CFG.dark + '}',
    '.' + P + ' .' + cls('h2') + ' b{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;border-radius:50%;background:' + CFG.primary + ';color:#fff;font-size:13px}',
    '.' + P + ' .' + cls('drop') + '{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px 12px;border:2px dashed ' + CFG.border2 + ';border-radius:14px;background:' + CFG.soft + ';text-align:center;transition:background .15s,border-color .15s}',
    '.' + P + ' .' + cls('drop') + '.' + cls('on') + '{border-color:' + CFG.primary + ';background:' + CFG.soft2 + '}',
    '.' + P + ' .' + cls('drop') + ' .' + cls('ic') + '{font-size:30px;line-height:1}',
    '.' + P + ' .' + cls('drop') + ' p{margin:0;font-size:14px;color:#475569}',
    '.' + P + ' .' + cls('drop') + ' input[type=file]{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0}',
    '.' + P + ' .' + cls('btn') + '{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:9px 15px;border-radius:11px;border:1px solid #cbd5e1;background:#fff;color:#1f2937;font:inherit;font-size:15px;font-weight:700;line-height:1.2}',
    '.' + P + ' .' + cls('btn') + ':active{transform:scale(.985)}',
    '.' + P + ' .' + cls('btn') + '[disabled]{opacity:.45;cursor:not-allowed;transform:none}',
    '.' + P + ' .' + cls('btn') + '.' + cls('sel') + '{background:' + CFG.primary + ';border-color:' + CFG.primary + ';color:#fff}',
    '.' + P + ' .' + cls('pri') + '{background:' + CFG.primary + ';border-color:' + CFG.primary + ';color:#fff}',
    '.' + P + ' .' + cls('row') + '{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}',
    '.' + P + ' .' + cls('row') + '>.' + cls('btn') + '{flex:1 1 150px}',
    '.' + P + ' .' + cls('meta') + '{margin:10px 0 0;font-size:14px;color:#475569;font-weight:700;word-break:break-all}',
    '.' + P + ' .' + cls('stage') + '{position:relative;display:flex;align-items:center;justify-content:center;min-height:120px;padding:8px;border-radius:12px;background:#0f172a}',
    '.' + P + ' .' + cls('prev') + '{display:block;max-width:100%;max-height:52vh;width:auto;height:auto;border-radius:8px;background:#000}',
    '.' + P + ' .' + cls('ph') + '{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;padding:16px;color:#94a3b8;font-size:14px;text-align:center}',
    '.' + P + ' .' + cls('v') + '{position:absolute;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none}',
    '.' + P + ' .' + cls('trans') + '{display:flex;align-items:center;gap:10px;margin:10px 0 0}',
    '.' + P + ' .' + cls('time') + '{font-size:14px;font-weight:700;color:#475569;font-variant-numeric:tabular-nums}',
    '.' + P + ' .' + cls('trim') + '{margin:6px 0 0}',
    '.' + P + ' .' + cls('trow') + '{display:grid;grid-template-columns:52px 1fr 76px;align-items:center;gap:8px;margin:8px 0 0}',
    '.' + P + ' .' + cls('tl') + '{font-size:14px;font-weight:700;color:#334155}',
    '.' + P + ' input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:26px;background:transparent;margin:0}',
    '.' + P + ' input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:99px;background:' + CFG.soft2 + '}',
    '.' + P + ' input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:' + CFG.primary + ';border:2px solid #fff;box-shadow:0 1px 4px rgba(15,23,42,.35)}',
    '.' + P + ' input[type=range]::-moz-range-track{height:8px;border-radius:99px;background:' + CFG.soft2 + '}',
    '.' + P + ' input[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:' + CFG.primary + ';border:2px solid #fff}',
    '.' + P + ' .' + cls('num') + '{width:100%;min-height:38px;padding:4px 6px;border:1px solid ' + CFG.border + ';border-radius:9px;background:#fff;color:#1f2937;font:inherit;font-size:14px;font-weight:700;text-align:right}',
    '.' + P + ' .' + cls('seg') + '{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}',
    '.' + P + ' .' + cls('seg') + ' button{flex:1 1 auto;min-height:40px;padding:6px 10px;border:1px solid ' + CFG.border + ';border-radius:10px;background:#fff;color:#334155;font:inherit;font-size:14px;font-weight:700}',
    '.' + P + ' .' + cls('seg') + ' button.' + cls('sel') + '{background:' + CFG.primary + ';border-color:' + CFG.primary + ';color:#fff}',
    '.' + P + ' .' + cls('lab') + '{margin:12px 0 0;font-size:13px;font-weight:700;color:#475569}',
    '.' + P + ' .' + cls('chk') + '{display:flex;align-items:center;gap:8px;margin:12px 0 0;font-size:15px;font-weight:700;color:#334155}',
    '.' + P + ' .' + cls('chk') + ' input{width:20px;height:20px;accent-color:' + CFG.primary + '}',
    '.' + P + ' .' + cls('note') + '{margin:10px 0 0;font-size:13px;line-height:1.7;color:#64748b}',
    '.' + P + ' .' + cls('gifopt') + '{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.' + P + ' .' + cls('gifopt') + ' label{display:block;font-size:13px;font-weight:700;color:#475569}',
    '.' + P + ' .' + cls('gifopt') + ' select{display:block;width:100%;margin:4px 0 0;min-height:42px;padding:6px 8px;border:1px solid ' + CFG.border + ';border-radius:9px;background:#fff;color:#1f2937;font:inherit;font-size:15px;font-weight:700}',
    '.' + P + ' .' + cls('prog') + '{height:8px;margin:12px 0 0;border-radius:99px;background:' + CFG.soft2 + ';overflow:hidden;display:none}',
    '.' + P + ' .' + cls('prog') + '.' + cls('on') + '{display:block}',
    '.' + P + ' .' + cls('prog') + ' span{display:block;height:100%;width:0;background:' + CFG.primary + ';transition:width .12s linear}',
    '.' + P + ' .' + cls('msg') + '{display:none;margin:10px 0 0;padding:10px 12px;border-radius:10px;font-size:14px;font-weight:700;line-height:1.6}',
    '.' + P + ' .' + cls('msg') + '.' + cls('on') + '{display:block}',
    '.' + P + ' .' + cls('msg') + '.ok{background:#ecfdf5;color:#065f46}',
    '.' + P + ' .' + cls('msg') + '.err{background:#fef2f2;color:#991b1b}',
    '.' + P + ' .' + cls('msg') + '.info{background:' + CFG.soft + ';color:' + CFG.dark + '}',
    '@media(max-width:520px){.' + P + '{padding:14px;border-radius:14px}.' + P + ' .' + cls('trow') + '{grid-template-columns:44px 1fr 68px;gap:6px}.' + P + ' .' + cls('seg') + ' button{flex:1 1 44%;font-size:13.5px}.' + P + ' .' + cls('row') + '>.' + cls('btn') + '{flex:1 1 100%}}'
  ].join('');

  /* ---------------- 상태 ---------------- */
  var state = {
    url: null, dur: 0, vw: 0, vh: 0,
    start: 0, end: 0,
    rot: 0, flip: false, ratio: 'orig',
    speed: 1, mute: false,
    fps: 10, gifW: 480,
    playing: false, busy: false, ready: false
  };
  var root, refs = {};
  var rafId = 0, audioNodes = null;

  /* ---------------- 도우미 ---------------- */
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

  function injectCSS() {
    if (document.getElementById(P + '-style')) return;
    var s = el('style', { id: P + '-style' });
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  function fill(tpl, map) {
    return tpl.replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; });
  }

  function msg(kind, text) {
    var m = refs.msg;
    if (!m) return;
    m.className = cls('msg') + ' ' + cls('on') + ' ' + kind;
    m.textContent = text;
  }

  function clearMsg() { if (refs.msg) refs.msg.className = cls('msg'); }

  function progress(p) {
    var b = refs.prog;
    if (!b) return;
    if (p == null) { b.className = cls('prog'); b.firstChild.style.width = '0'; return; }
    b.className = cls('prog') + ' ' + cls('on');
    b.firstChild.style.width = Math.max(0, Math.min(100, Math.round(p * 100))) + '%';
  }

  function setBusy(on, label) {
    state.busy = on;
    [refs.play, refs.gif, refs.vid, refs.png, refs.jpg, refs.pick].forEach(function (b) {
      if (b) b.disabled = on;
    });
    if (!on) progress(null);
    if (label) msg('info', label);
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: name, rel: 'noopener' });
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 5000);
  }

  /* ---------------- 크기 계산 ---------------- */
  function rotDims() {
    var r = ((state.rot % 360) + 360) % 360;
    return (r === 90 || r === 270) ? { w: state.vh, h: state.vw } : { w: state.vw, h: state.vh };
  }

  function aspectOf() {
    if (state.ratio === '9:16') return 9 / 16;
    if (state.ratio === '16:9') return 16 / 9;
    if (state.ratio === '1:1') return 1;
    var d = rotDims();
    return d.h ? d.w / d.h : 16 / 9;
  }

  function cropSize() {
    var d = rotDims(), A = aspectOf();
    var cw = Math.min(d.w, d.h * A);
    var ch = cw / A;
    if (ch > d.h) { ch = d.h; cw = ch * A; }
    return { w: Math.max(1, cw), h: Math.max(1, ch) };
  }

  function even(n) { n = Math.round(n); return n - (n % 2); }

  function outSize(maxDim) {
    var c = cropSize();
    var s = Math.min(1, maxDim / Math.max(c.w, c.h));
    return { w: Math.max(2, even(c.w * s)), h: Math.max(2, even(c.h * s)) };
  }

  function sizeForWidth(wMax, hMax) {
    var c = cropSize();
    var s = Math.min(1, wMax / c.w);
    if (hMax && c.h * s > hMax) s = hMax / c.h;
    return { w: Math.max(2, even(c.w * s)), h: Math.max(2, even(c.h * s)) };
  }

  /* ---------------- 그리기 ---------------- */
  function drawFrame(g, w, h, v) {
    var c = cropSize();
    var s = w / c.w;
    var rad = state.rot * Math.PI / 180;
    g.save();
    g.translate(w / 2, h / 2);
    if (state.flip) g.scale(-1, 1);
    g.rotate(rad);
    g.drawImage(v, -(state.vw * s) / 2, -(state.vh * s) / 2, state.vw * s, state.vh * s);
    g.restore();
  }

  function paint(canvas, size, v) {
    canvas.width = size.w;
    canvas.height = size.h;
    var g = canvas.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, size.w, size.h);
    if (v && state.vw) drawFrame(g, size.w, size.h, v);
  }

  function renderPreview() {
    if (!refs.canvas || !state.ready) return;
    paint(refs.canvas, outSize(PREV_MAX), refs.v);
    if (refs.outLbl) refs.outLbl.textContent = outLabel();
  }

  /* ---------------- 영상 준비 ---------------- */
  function seekTo(t) {
    var v = refs.v;
    return new Promise(function (res) {
      if (!v || !state.ready) return res();
      t = Math.max(0, Math.min(t, Math.max(0, state.dur - 0.02)));
      if (Math.abs(v.currentTime - t) < 0.004 && v.readyState >= 2) return res();
      var done = false;
      function fin() {
        if (done) return;
        done = true;
        v.removeEventListener('seeked', fin);
        clearTimeout(to);
        res();
      }
      var to = setTimeout(fin, 4000);
      v.addEventListener('seeked', fin);
      try { v.currentTime = t; } catch (e) { fin(); }
    });
  }

  function loadFile(file) {
    if (!file) return;
    if (file.type && file.type.indexOf('video/') !== 0 && !/\.(mp4|webm|mov|m4v|ogv|avi|mkv)$/i.test(file.name)) {
      msg('err', CFG.badFile);
      return;
    }
    stopPreview();
    state.ready = false;
    if (state.url) URL.revokeObjectURL(state.url);
    state.url = URL.createObjectURL(file);
    state.fileName = file.name;
    refs.meta.textContent = CFG.metaLoad;
    refs.v.src = state.url;
    refs.v.load();
    clearMsg();
  }

  function onMeta() {
    var v = refs.v;
    state.vw = v.videoWidth || 0;
    state.vh = v.videoHeight || 0;
    state.dur = isFinite(v.duration) ? v.duration : 0;
    if (!state.vw || !state.vh || !state.dur) {
      msg('err', CFG.loadFail);
      return;
    }
    state.ready = true;
    state.start = 0;
    state.end = Math.round(state.dur * 10) / 10;
    state.rot = 0; state.flip = false; state.ratio = 'orig';
    syncControls();
    var durTxt = state.dur < 60 ? String(Math.round(state.dur * 10) / 10) : fmt(state.dur);
    refs.meta.textContent = fill(CFG.metaTpl, {
      name: state.fileName || 'video', dur: durTxt, sec: CFG.sec,
      w: state.vw, h: state.vh
    });
    refs.ph.style.display = 'none';
    [refs.s2, refs.s3, refs.s4, refs.s5].forEach(function (s) { if (s) s.className = cls('step'); });
    seekTo(state.start).then(function () { renderPreview(); updateTime(); });
  }

  /* ---------------- 컨트롤 동기화 ---------------- */
  function syncControls() {
    var d = Math.max(0.1, state.dur);
    [refs.startRg, refs.endRg].forEach(function (r) {
      if (r) { r.max = String(d); r.step = '0.05'; }
    });
    if (refs.startRg) refs.startRg.value = String(state.start);
    if (refs.endRg) refs.endRg.value = String(state.end);
    if (refs.startNb) { refs.startNb.max = String(d); refs.startNb.value = state.start.toFixed(1); }
    if (refs.endNb) { refs.endNb.max = String(d); refs.endNb.value = state.end.toFixed(1); }
    Array.prototype.forEach.call(refs.ratioBtns.children, function (b) {
      b.className = b.getAttribute('data-v') === state.ratio ? cls('sel') : '';
    });
    Array.prototype.forEach.call(refs.speedBtns.children, function (b) {
      b.className = Math.abs(parseFloat(b.getAttribute('data-v')) - state.speed) < 0.001 ? cls('sel') : '';
    });
    if (refs.flipBtn) refs.flipBtn.className = cls('btn') + (state.flip ? ' ' + cls('sel') : '');
    if (refs.outLbl) refs.outLbl.textContent = outLabel();
    if (refs.muteBox) refs.muteBox.checked = state.mute;
    if (refs.fpsSel) refs.fpsSel.value = String(state.fps);
    if (refs.wSel) refs.wSel.value = String(state.gifW);
  }

  function outLabel() {
    if (!state.ready) return '';
    return fill(CFG.outTpl, outSize(PREV_MAX)) + ' · ' +
      fill(CFG.rotNow, { deg: state.rot }) + (state.flip ? ' ' + CFG.flipOn : '');
  }

  function updateTime() {
    if (!refs.time) return;
    var now = refs.v ? refs.v.currentTime : 0;
    refs.time.textContent = fmt(now) + ' / ' + fmt(state.dur);
  }

  function setStart(t, fromRange) {
    t = Math.max(0, Math.min(t, state.end - 0.1));
    state.start = Math.round(t * 100) / 100;
    if (refs.startRg) refs.startRg.value = String(state.start);
    if (refs.startNb) refs.startNb.value = state.start.toFixed(1);
    if (!fromRange && state.ready) seekTo(state.start).then(function () { renderPreview(); updateTime(); });
    updateTime();
  }

  function setEnd(t, fromRange) {
    t = Math.min(state.dur, Math.max(t, state.start + 0.1));
    state.end = Math.round(t * 100) / 100;
    if (refs.endRg) refs.endRg.value = String(state.end);
    if (refs.endNb) refs.endNb.value = state.end.toFixed(1);
    updateTime();
  }

  /* ---------------- 재생 ---------------- */
  function stopPreview() {
    state.playing = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (refs.v) { try { refs.v.pause(); } catch (e) {} }
    if (refs.play) refs.play.textContent = CFG.play;
  }

  function playLoop() {
    if (!state.playing) return;
    renderPreview();
    updateTime();
    if (refs.v.currentTime >= state.end - 0.01 || refs.v.ended) {
      stopPreview();
      seekTo(state.start).then(function () { renderPreview(); updateTime(); });
      return;
    }
    rafId = requestAnimationFrame(playLoop);
  }

  function togglePlay() {
    if (!state.ready) return;
    if ($playing()) { stopPreview(); return; }
    function $playing() { return state.playing; }
    seekTo(state.start).then(function () {
      refs.v.playbackRate = state.speed;
      refs.v.muted = state.mute;
      state.playing = true;
      if (refs.play) refs.play.textContent = CFG.pause;
      var pr = refs.v.play();
      if (pr && pr.catch) pr.catch(function () { stopPreview(); });
      playLoop();
    });
  }

  /* ---------------- 오디오 ---------------- */
  function ensureAudio() {
    if (audioNodes) return audioNodes;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      var ctx = new AC();
      var src = ctx.createMediaElementSource(refs.v);
      var gain = ctx.createGain();
      var dest = ctx.createMediaStreamDestination();
      src.connect(gain);
      gain.connect(ctx.destination);
      src.connect(dest);
      audioNodes = { ctx: ctx, gain: gain, dest: dest };
    } catch (e) {
      audioNodes = null;
    }
    return audioNodes;
  }

  /* ---------------- 동영상 내보내기 ---------------- */
  function pickMime() {
    if (!window.MediaRecorder) return '';
    var list = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4'
    ];
    for (var i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return '';
  }

  function exportVideo() {
    if (state.busy || !state.ready) return;
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { msg('err', CFG.noRec); return; }
    stopPreview();
    setBusy(true, CFG.vidWorking);
    var size = outSize(VID_MAX);
    var c = document.createElement('canvas');
    var g = c.getContext('2d');
    paint(c, size, refs.v);

    seekTo(state.start).then(function () {
      var stream = null;
      try { stream = c.captureStream(30); } catch (e) { stream = null; }
      if (!stream) { setBusy(false); msg('err', CFG.recFail); return; }

      var tracks = stream.getVideoTracks().slice();
      var an = null;
      if (!state.mute) {
        an = ensureAudio();
        if (an) {
          try { if (an.ctx.state === 'suspended') an.ctx.resume(); } catch (e) {}
          an.gain.gain.value = 0;
          var at = an.dest.stream.getAudioTracks();
          if (at.length) tracks = tracks.concat(at);
        }
      }

      var mime = pickMime();
      var rec;
      try {
        var opt = { videoBitsPerSecond: 4000000 };
        if (mime) opt.mimeType = mime;
        rec = new MediaRecorder(new MediaStream(tracks), opt);
      } catch (e) {
        if (an) an.gain.gain.value = 1;
        setBusy(false);
        msg('err', CFG.recFail);
        return;
      }

      var chunks = [];
      var finished = false;
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        if (finished) return;
        finished = true;
        var type = (mime || 'video/webm').split(';')[0];
        var ext = type.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
        var blob = new Blob(chunks, { type: (mime || 'video/webm') });
        if (an) an.gain.gain.value = 1;
        refs.v.playbackRate = 1;
        setBusy(false);
        if (!blob.size) { msg('err', CFG.recFail); drawPreview2(); return; }
        download(blob, CFG.vidName + '.' + ext);
        msg('ok', fill(CFG.vidDone, { kb: Math.round(blob.size / 1024), ext: ext.toUpperCase() }));
        seekTo(state.start).then(function () { renderPreview(); updateTime(); });
      };

      function tick() {
        if (finished) return;
        drawFrame(g, c.width, c.height, refs.v);
        var span = Math.max(0.01, state.end - state.start);
        progress((refs.v.currentTime - state.start) / span * 0.97);
        if (refs.v.currentTime >= state.end - 0.01 || refs.v.ended) {
          try { refs.v.pause(); } catch (e) {}
          progress(0.99);
          setTimeout(function () { try { rec.stop(); } catch (e) {} }, 260);
          return;
        }
        requestAnimationFrame(tick);
      }

      refs.v.playbackRate = state.speed;
      refs.v.muted = false;
      refs.v.currentTime = state.start;
      var pr = refs.v.play();
      if (pr && pr.catch) {
        pr.catch(function () {
          if (an) an.gain.gain.value = 1;
          setBusy(false);
          msg('err', CFG.recFail);
        });
        pr.then(function () {
          try { rec.start(200); } catch (e) { return; }
          tick();
        });
      } else {
        try { rec.start(200); } catch (e) {}
        tick();
      }
    });
  }

  function drawPreview2() { renderPreview(); }

  /* ---------------- GIF 인코더 ---------------- */
  function ByteBuf(n) { this.a = new Uint8Array(n || 4096); this.n = 0; }
  ByteBuf.prototype.need = function (k) {
    if (this.n + k <= this.a.length) return;
    var s = this.a.length;
    while (s < this.n + k) s *= 2;
    var b = new Uint8Array(s);
    b.set(this.a.subarray(0, this.n));
    this.a = b;
  };
  ByteBuf.prototype.byte = function (v) { this.need(1); this.a[this.n++] = v & 255; };
  ByteBuf.prototype.put = function (arr) { this.need(arr.length); this.a.set(arr, this.n); this.n += arr.length; };
  ByteBuf.prototype.short = function (v) { this.byte(v & 255); this.byte((v >> 8) & 255); };
  ByteBuf.prototype.str = function (s) { for (var i = 0; i < s.length; i++) this.byte(s.charCodeAt(i)); };
  ByteBuf.prototype.out = function () { return this.a.subarray(0, this.n); };

  function lzw(indices, minCode) {
    var out = new ByteBuf(indices.length >> 1);
    var clear = 1 << minCode, eoi = clear + 1;
    var size = minCode + 1, next = eoi + 1;
    var dict = new Map();
    var acc = 0, bits = 0;
    function put(code, n) {
      acc |= code << bits;
      bits += n;
      while (bits >= 8) { out.byte(acc & 255); acc >>>= 8; bits -= 8; }
    }
    put(clear, size);
    var prefix = indices[0];
    for (var i = 1; i < indices.length; i++) {
      var k = indices[i];
      var key = (prefix << 8) | k;
      var code = dict.get(key);
      if (code !== undefined) { prefix = code; continue; }
      put(prefix, size);
      if (next < 4096) {
        dict.set(key, next++);
        if (next > (1 << size) && size < 12) size++;
      } else {
        put(clear, size);
        dict.clear();
        next = eoi + 1;
        size = minCode + 1;
      }
      prefix = k;
    }
    put(prefix, size);
    put(eoi, size);
    if (bits > 0) out.byte(acc & 255);
    return out.out();
  }

  function medianCut(pix, want) {
    function rng(box) {
      var r0 = 255, r1 = 0, g0 = 255, g1 = 0, b0 = 255, b1 = 0;
      for (var i = 0; i < box.length; i++) {
        var v = box[i], r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
        if (r < r0) r0 = r; if (r > r1) r1 = r;
        if (g < g0) g0 = g; if (g > g1) g1 = g;
        if (b < b0) b0 = b; if (b > b1) b1 = b;
      }
      var dr = r1 - r0, dg = g1 - g0, db = b1 - b0;
      var ch = 16, m = dr;
      if (dg > m) { m = dg; ch = 8; }
      if (db > m) { m = db; ch = 0; }
      return { m: m, ch: ch };
    }
    var boxes = [pix];
    while (boxes.length < want) {
      var bi = -1, best = -1;
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i].length < 2) continue;
        var r = rng(boxes[i]);
        var score = r.m * Math.log(boxes[i].length + 1);
        if (score > best) { best = score; bi = i; }
      }
      if (bi < 0) break;
      var bx = boxes[bi], ch = rng(bx).ch;
      bx.sort(function (a, b) { return ((a >> ch) & 255) - ((b >> ch) & 255); });
      var mid = bx.length >> 1;
      var A = bx.slice(0, mid), B = bx.slice(mid);
      if (!A.length || !B.length) break;
      boxes.splice(bi, 1, A, B);
    }
    return boxes.map(function (b) {
      var r = 0, g = 0, bl = 0;
      for (var i = 0; i < b.length; i++) { r += (b[i] >> 16) & 255; g += (b[i] >> 8) & 255; bl += b[i] & 255; }
      var n = b.length || 1;
      return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)];
    });
  }

  function buildLut(pal) {
    var lut = new Uint8Array(32768);
    for (var r = 0; r < 32; r++) {
      for (var g = 0; g < 32; g++) {
        for (var b = 0; b < 32; b++) {
          var R = r * 8 + 4, G = g * 8 + 4, B = b * 8 + 4;
          var bi = 0, bd = 1e9;
          for (var i = 0; i < pal.length; i++) {
            var dr = R - pal[i][0], dg = G - pal[i][1], db = B - pal[i][2];
            var d = dr * dr * 3 + dg * dg * 6 + db * db;
            if (d < bd) { bd = d; bi = i; }
          }
          lut[(r << 10) | (g << 5) | b] = bi;
        }
      }
    }
    return lut;
  }

  function gifHeader(w, h, pal) {
    var g = new ByteBuf(1024);
    g.str('GIF89a');
    g.short(w); g.short(h);
    g.byte(0xF7);           // GCT 256색, 8비트
    g.byte(0);              // 배경색 index
    g.byte(0);              // 픽셀 비율
    for (var i = 0; i < 256; i++) {
      var p = pal[i] || [0, 0, 0];
      g.byte(p[0]); g.byte(p[1]); g.byte(p[2]);
    }
    // NETSCAPE2.0 무한 반복
    g.byte(0x21); g.byte(0xFF); g.byte(0x0B);
    g.str('NETSCAPE2.0');
    g.byte(0x03); g.byte(0x01); g.short(0); g.byte(0x00);
    return g;
  }

  function gifFrame(g, indices, w, h, delayCs) {
    g.byte(0x21); g.byte(0xF9); g.byte(0x04);
    g.byte(0x04);            // disposal 1(그대로 두기)
    g.short(Math.max(2, delayCs));
    g.byte(0);               // 투명색 없음
    g.byte(0x00);
    g.byte(0x2C);
    g.short(0); g.short(0); g.short(w); g.short(h);
    g.byte(0x00);
    g.byte(8);               // LZW 최소 코드 크기
    var data = lzw(indices, 8);
    for (var i = 0; i < data.length; i += 255) {
      var n = Math.min(255, data.length - i);
      g.byte(n);
      g.put(data.subarray(i, i + n));
    }
    g.byte(0x00);
  }

  /* ---------------- GIF 내보내기 ---------------- */
  function exportGif() {
    if (state.busy || !state.ready) return;
    stopPreview();
    var span = state.end - state.start;
    if (span < 0.2) { msg('err', CFG.trimErr); return; }
    var fps = state.fps;
    var n = Math.round(span * fps);
    if (n > GIF_MAX_FRAMES) {
      msg('err', fill(CFG.gifTooLong, { max: Math.floor(GIF_MAX_FRAMES / fps), fps: fps }));
      return;
    }
    n = Math.max(2, n);
    setBusy(true, CFG.gifWorking.replace('{i}', 0).replace('{n}', n));
    progress(0.01);

    var size = sizeForWidth(state.gifW, 720);
    var c = document.createElement('canvas');
    c.width = size.w; c.height = size.h;
    var g2 = c.getContext('2d', { willReadFrequently: true });

    var sampleStep = Math.max(1, Math.floor(n / 18));
    var samples = [];
    var si = 0;

    function sampleNext() {
      if (si >= n) { return encodeNext(); }
      var t = state.start + (si / fps);
      if (t > state.end - 0.001) t = state.end - 0.001;
      seekTo(t).then(function () {
        paint(g2.canvas, size, refs.v);
        var d = g2.getImageData(0, 0, size.w, size.h).data;
        var px = size.w * size.h, stride = Math.max(1, Math.floor(px / 4000));
        for (var i = 0; i < px; i += stride) {
          var o = i * 4;
          samples.push((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]);
        }
        si += sampleStep;
        msg('info', CFG.gifWorking.replace('{i}', Math.min(si, n)).replace('{n}', n));
        progress(Math.min(28, Math.round((si / n) * 28)));
        sampleNext();
      });
    }

    var frame = 0, out = null, lut = null, pal = null, delay = Math.max(2, Math.round(100 / fps));

    function encodeNext() {
      if (!pal) {
        pal = medianCut(samples, 256);
        lut = buildLut(pal);
        out = gifHeader(size.w, size.h, pal);
      }
      if (frame >= n) {
        out.byte(0x3B);
        var blob = new Blob([out.out()], { type: 'image/gif' });
        setBusy(false);
        download(blob, CFG.gifName + '.gif');
        msg('ok', fill(CFG.gifDone, { n: n, kb: Math.round(blob.size / 1024) }));
        seekTo(state.start).then(function () { renderPreview(); updateTime(); });
        return;
      }
      var t = state.start + (frame / fps);
      if (t > state.end - 0.001) t = state.end - 0.001;
      seekTo(t).then(function () {
        paint(g2.canvas, size, refs.v);
        var d = g2.getImageData(0, 0, size.w, size.h).data;
        var idx = new Uint8Array(size.w * size.h);
        for (var i = 0, p = 0; i < idx.length; i++, p += 4) {
          idx[i] = lut[((d[p] >> 3) << 10) | ((d[p + 1] >> 3) << 5) | (d[p + 2] >> 3)];
        }
        gifFrame(out, idx, size.w, size.h, delay);
        frame++;
        progress(28 + (frame / n) * 71);
        msg('info', CFG.gifWorking.replace('{i}', frame).replace('{n}', n));
        setTimeout(encodeNext, 0);
      });
    }

    sampleNext();
  }

  /* ---------------- 장면 캡처 ---------------- */
  function capture(kind) {
    if (state.busy || !state.ready) return;
    stopPreview();
    var size = outSize(IMG_MAX);
    var c = document.createElement('canvas');
    paint(c, size, refs.v);
    var mime = kind === 'jpg' ? 'image/jpeg' : 'image/png';
    var name = (kind === 'jpg' ? CFG.jpgName : CFG.pngName) + '.' + kind;
    c.toBlob(function (blob) {
      if (!blob) { msg('err', CFG.imgFail); return; }
      download(blob, name);
      msg('ok', fill(kind === 'jpg' ? CFG.jpgDone : CFG.pngDone, { w: size.w, h: size.h, kb: Math.round(blob.size / 1024) }));
    }, mime, kind === 'jpg' ? 0.94 : undefined);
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
    drop.appendChild(el('div', { class: cls('ic') }, '🎬'));
    drop.appendChild(el('p', null, CFG.dropHint));
    var pick = el('button', { type: 'button', class: cls('btn') + ' ' + cls('pri') }, CFG.pick);
    drop.appendChild(pick);
    var input = el('input', { type: 'file', accept: 'video/*', 'aria-label': CFG.pick });
    drop.appendChild(input);
    s1.appendChild(drop);
    var meta = el('div', { class: cls('meta') }, '');
    s1.appendChild(meta);
    root.appendChild(s1);
    refs.s1 = s1; refs.input = input; refs.pick = pick; refs.drop = drop; refs.meta = meta;

    /* 2단계 */
    var s2 = el('div', { class: cls('step') + ' ' + cls('off') });
    s2.appendChild(el('div', { class: cls('h2') }, '<b>2</b>' + CFG.step2));
    var stage = el('div', { class: cls('stage') });
    var cv = el('canvas', { class: cls('prev'), width: '320', height: '180' });
    var ph = el('div', { class: cls('ph') }, CFG.placeholder);
    var v = el('video', { playsinline: 'playsinline', preload: 'auto' });
    v.className = cls('v');
    stage.appendChild(cv);
    stage.appendChild(v);
    stage.appendChild(ph);
    s2.appendChild(stage);

    var trans = el('div', { class: cls('trans') });
    var play = el('button', { type: 'button', class: cls('btn') + ' ' + cls('pri'), 'data-k': 'play' }, CFG.play);
    var timeLbl = el('span', { class: cls('time') }, '0:00.0 / 0:00.0');
    trans.appendChild(play);
    trans.appendChild(timeLbl);
    s2.appendChild(trans);

    var trim = el('div', { class: cls('trim') });
    function trow(label) {
      var r = el('div', { class: cls('trow') });
      r.appendChild(el('label', { class: cls('tl') }, label));
      var rg = el('input', { type: 'range', min: '0', max: '1', step: '0.05', value: '0' });
      var nb = el('input', { type: 'number', min: '0', max: '1', step: '0.1', value: '0', class: cls('num'), inputmode: 'decimal' });
      r.appendChild(rg);
      r.appendChild(nb);
      trim.appendChild(r);
      return { rg: rg, nb: nb };
    }
    var rs = trow(CFG.trimStart);
    var re = trow(CFG.trimEnd);
    s2.appendChild(trim);
    var note2 = el('p', { class: cls('note') }, CFG.trimNote);
    s2.appendChild(note2);
    root.appendChild(s2);
    refs.s2 = s2; refs.canvas = cv; refs.ph = ph; refs.v = v; refs.play = play; refs.time = timeLbl;
    refs.startRg = rs.rg; refs.startNb = rs.nb; refs.endRg = re.rg; refs.endNb = re.nb;

    /* 3단계 */
    var s3 = el('div', { class: cls('step') + ' ' + cls('off') });
    s3.appendChild(el('div', { class: cls('h2') }, '<b>3</b>' + CFG.step3));
    s3.appendChild(el('div', { class: cls('lab') }, CFG.ratioLabel));
    var ratios = el('div', { class: cls('seg') });
    [['orig', CFG.rOrig], ['9:16', '9:16'], ['16:9', '16:9'], ['1:1', '1:1']].forEach(function (r) {
      ratios.appendChild(el('button', { type: 'button', 'data-v': r[0], class: '' }, r[1]));
    });
    s3.appendChild(ratios);
    s3.appendChild(el('div', { class: cls('lab') }, CFG.turnLabel));
    var row3 = el('div', { class: cls('row') });
    var rotBtn = el('button', { type: 'button', class: cls('btn'), 'data-k': 'rot' }, CFG.rotate);
    var flipBtn = el('button', { type: 'button', class: cls('btn'), 'data-k': 'flip' }, CFG.flip);
    row3.appendChild(rotBtn);
    row3.appendChild(flipBtn);
    s3.appendChild(row3);
    var outLbl = el('p', { class: cls('note') }, '');
    s3.appendChild(outLbl);
    root.appendChild(s3);
    refs.s3 = s3; refs.ratioBtns = ratios; refs.rotBtn = rotBtn;
    refs.flipBtn = flipBtn; refs.outLbl = outLbl;

    /* 4단계 */
    var s4 = el('div', { class: cls('step') + ' ' + cls('off') });
    s4.appendChild(el('div', { class: cls('h2') }, '<b>4</b>' + CFG.step4));
    s4.appendChild(el('div', { class: cls('lab') }, CFG.speedLabel));
    var speeds = el('div', { class: cls('seg') });
    [0.5, 0.75, 1, 1.25, 1.5, 2].forEach(function (sp) {
      speeds.appendChild(el('button', { type: 'button', 'data-v': String(sp), class: '' }, sp + 'x'));
    });
    s4.appendChild(speeds);
    var chk = el('label', { class: cls('chk') });
    var muteBox = el('input', { type: 'checkbox' });
    chk.appendChild(muteBox);
    chk.appendChild(document.createTextNode(CFG.muteLabel));
    s4.appendChild(chk);
    root.appendChild(s4);
    refs.s4 = s4; refs.speedBtns = speeds; refs.muteBox = muteBox;

    /* 5단계 */
    var s5 = el('div', { class: cls('step') + ' ' + cls('off') });
    s5.appendChild(el('div', { class: cls('h2') }, '<b>5</b>' + CFG.step5));
    var gopt = el('div', { class: cls('gifopt') });
    var l1 = el('label', null, CFG.fpsLabel);
    var fpsSel = el('select', { 'aria-label': CFG.fpsLabel });
    [8, 10, 15].forEach(function (f) { fpsSel.appendChild(el('option', { value: String(f) }, f + CFG.fpsUnit)); });
    l1.appendChild(fpsSel);
    var l2 = el('label', null, CFG.widthLabel);
    var wSel = el('select', { 'aria-label': CFG.widthLabel });
    [360, 480, 640].forEach(function (w) { wSel.appendChild(el('option', { value: String(w) }, w + 'px')); });
    l2.appendChild(wSel);
    gopt.appendChild(l1);
    gopt.appendChild(l2);
    s5.appendChild(gopt);

    var rowGif = el('div', { class: cls('row') });
    var gifBtn = el('button', { type: 'button', class: cls('btn') + ' ' + cls('pri'), 'data-k': 'gif' }, CFG.gifBtn);
    rowGif.appendChild(gifBtn);
    s5.appendChild(rowGif);

    var rowVid = el('div', { class: cls('row') });
    var vidBtn = el('button', { type: 'button', class: cls('btn'), 'data-k': 'vid' }, CFG.vidBtn);
    rowVid.appendChild(vidBtn);
    s5.appendChild(rowVid);

    var rowImg = el('div', { class: cls('row') });
    var pngBtn = el('button', { type: 'button', class: cls('btn'), 'data-k': 'png' }, CFG.pngBtn);
    var jpgBtn = el('button', { type: 'button', class: cls('btn'), 'data-k': 'jpg' }, CFG.jpgBtn);
    rowImg.appendChild(pngBtn);
    rowImg.appendChild(jpgBtn);
    s5.appendChild(rowImg);

    var prog = el('div', { class: cls('prog') });
    prog.appendChild(el('span', null, ''));
    s5.appendChild(prog);
    var m = el('div', { class: cls('msg') }, '');
    s5.appendChild(m);
    s5.appendChild(el('p', { class: cls('note') }, CFG.note));
    root.appendChild(s5);
    refs.s5 = s5; refs.gif = gifBtn; refs.vid = vidBtn; refs.png = pngBtn; refs.jpg = jpgBtn;
    refs.fpsSel = fpsSel; refs.wSel = wSel; refs.prog = prog; refs.msg = m;

    /* ---------------- 이벤트 ---------------- */
    pick.addEventListener('click', function (e) { e.preventDefault(); input.click(); });
    drop.addEventListener('click', function (e) {
      if (e.target === pick || e.target === input) return;
      input.click();
    });
    drop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.className = cls('drop') + ' ' + cls('on'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.className = cls('drop'); });
    });
    drop.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
    });
    input.addEventListener('change', function () { if (input.files && input.files[0]) loadFile(input.files[0]); });

    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('error', function () { msg('err', CFG.loadFail); });

    play.addEventListener('click', togglePlay);

    rs.rg.addEventListener('input', function () { setStart(parseFloat(rs.rg.value), true); });
    rs.rg.addEventListener('change', function () { setStart(parseFloat(rs.rg.value)); });
    rs.nb.addEventListener('change', function () { setStart(parseFloat(rs.nb.value) || 0); });
    re.rg.addEventListener('input', function () { setEnd(parseFloat(re.rg.value), true); });
    re.rg.addEventListener('change', function () { setEnd(parseFloat(re.rg.value)); });
    re.nb.addEventListener('change', function () { setEnd(parseFloat(re.nb.value) || state.dur); });

    ratios.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : e.target;
      if (!b || !b.getAttribute('data-v')) return;
      state.ratio = b.getAttribute('data-v');
      syncControls();
      renderPreview();
    });
    rotBtn.addEventListener('click', function () {
      state.rot = (state.rot + 90) % 360;
      syncControls();
      renderPreview();
    });
    flipBtn.addEventListener('click', function () {
      state.flip = !state.flip;
      syncControls();
      renderPreview();
    });
    speeds.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : e.target;
      if (!b || !b.getAttribute('data-v')) return;
      state.speed = parseFloat(b.getAttribute('data-v'));
      syncControls();
      if (state.playing) { refs.v.playbackRate = state.speed; }
    });
    muteBox.addEventListener('change', function () {
      state.mute = muteBox.checked;
      refs.v.muted = state.mute;
    });

    fpsSel.addEventListener('change', function () { state.fps = parseInt(fpsSel.value, 10) || 10; });
    wSel.addEventListener('change', function () { state.gifW = parseInt(wSel.value, 10) || 480; });

    gifBtn.addEventListener('click', exportGif);
    vidBtn.addEventListener('click', exportVideo);
    pngBtn.addEventListener('click', function () { capture('png'); });
    jpgBtn.addEventListener('click', function () { capture('jpg'); });

    refs.v.addEventListener('seeked', function () {
      if (!state.playing) { renderPreview(); updateTime(); }
    });

    syncControls();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
