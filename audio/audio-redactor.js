/*!
 * 착착도구 · 녹취 편집기
 * https://barodogu.blogspot.com
 * 음성 파일은 브라우저 안에서만 열리고 어디로도 전송되지 않습니다.
 * 글에 <div id="arb-audio-redactor"></div> 를 넣고 이 스크립트를 불러오세요.
 * 버전 1.0
 */
(function () {
  'use strict';

  var CFG = {
 "rootId": "arb-audio-redactor",
 "prefix": "arb",
 "api": "AUDB",
 "site": "barodogu.blogspot.com",
 "brandDoc": "착착도구 · 녹취 편집기",
 "title": "녹취 편집기",
 "sub": "통화 녹음이나 회의 파일에서 남에게 들리면 안 되는 대목만 골라 묵음·삐 소리로 덮고, 받아쓴 글까지 한 번에 건지는 도구입니다.",
 "lock": "🔒 녹음은 내 브라우저에서만 열리고 어디로도 올라가지 않습니다",
 "step1": "녹음 파일 담기",
 "dropHint": "파일을 끌어다 놓거나 ‘파일 고르기’를 눌러 주세요 · M4A·MP3·WAV·OGG·WEBM",
 "pick": "파일 고르기",
 "metaLoad": "녹음을 불러오고 있습니다…",
 "metaTpl": "{name} / {dur} / {rate}kHz / {ch}채널",
 "badFile": "오디오 파일만 담을 수 있습니다.",
 "bigFile": "300MB를 넘는 파일은 열 수 없습니다. 필요한 대목만 잘라서 담아 주세요.",
 "loadFail": "녹음을 읽지 못했습니다. M4A·MP3·WAV로 다시 시도해 주세요.",
 "tooLong": "1시간이 넘는 파일은 한 번에 열 수 없습니다. 나눠서 담아 주세요.",
 "step2": "파형에서 가릴 대목 집기",
 "placeholder": "녹음을 담으면 여기에 파형이 나옵니다.",
 "play": "▶ 듣기",
 "pause": "⏸ 멈춤",
 "back": "-5초",
 "fwd": "+5초",
 "listenOut": "가린 소리로 듣기",
 "listenOrig": "원래 소리로 듣기",
 "addMute": "이 대목 묵음",
 "addBeep": "이 대목 삐 소리",
 "selClear": "선택 지우기",
 "selInfo": "{a} ~ {b} 고름 ({len}초)",
 "selErr": "너무 짧습니다. 0.1초보다 길게 잡아 주세요.",
 "fromLbl": "처음",
 "toLbl": "끝",
 "secLbl": "초",
 "addByNumber": "이 시간대 가리기",
 "waveNote": "파형을 쓸어 긋면 구간이 잡히고, 톡 누르면 그 지점부터 들립니다. 초 단위로 맞추려면 숫자 칸에 넣으세요.",
 "waveHint": "← 쓸어서 가릴 대목 잡기",
 "step3": "가린 대목과 삐 소리 크기",
 "noRegions": "아직 가린 대목이 없습니다. 위 파형에서 먼저 잡아 주세요.",
 "regPlay": "들어보기",
 "regToggle": "묵음↔삐",
 "regDel": "빼기",
 "regAdd": "가리기",
 "segAdded": "{a} ~ {b}를 목록에 담았습니다.",
 "volLbl": "삐 소리 크기",
 "volNote": "1kHz 삐 소리로 목소리를 덮습니다. 30~50%면 말이 거의 안 들리고, 100%는 듣기 불편할 만큼 큽니다.",
 "step4": "가린 녹음 내려받기",
 "wavBtn": "WAV로 내려받기",
 "mp3Btn": "MP3로 내려받기",
 "wavName": "barodogu-redacted",
 "mp3Name": "barodogu-redacted",
 "wavDone": "WAV 저장 완료 · {kb}KB",
 "mp3Done": "MP3 저장 완료 · {kb}KB",
 "mp3Preparing": "MP3 인코더를 부르는 중입니다…",
 "mp3Fail": "MP3 인코더를 못 불러왔습니다. WAV로 받은 뒤 변환해 주세요.",
 "saveFail": "파일을 만들지 못했습니다. 대목을 줄이거나 다시 눌러 주세요.",
 "exNote": "WAV는 화질 손실이 없어 어디서나 열리고, MP3는 가벼워 카톡·메일로 보내기 좋습니다.",
 "step5": "받아쓰기와 녹취록",
 "aiNote": "버튼을 눌러야만 로컬 AI(Whisper)를 받아 이 브라우저에서 문장과 시각을 뽑습니다. 녹음은 서버로 가지 않습니다.",
 "aiBtn": "텍스트 뽑기 (내 브라우저에서)",
 "modelLbl": "AI 모델",
 "models": [
  {
   "id": "onnx-community/whisper-base",
   "label": "꼼꼼형 · 약 78MB"
  },
  {
   "id": "onnx-community/whisper-tiny",
   "label": "가벼운형 · 약 41MB"
  }
 ],
 "aiStart": "AI를 부르는 중입니다…",
 "aiModel": "모델을 받는 중입니다…",
 "aiDl": "모델 받는 중 {p}% · {f}",
 "aiRunning": "받아쓰는 중… {s}초 지남 (길수록 오래 걸립니다)",
 "aiDone": "문장 {n}개를 뽑았습니다. 문장을 누르면 그 시각으로 갑니다.",
 "aiFail": "받아쓰기에 실패했습니다. 조금 뒤 다시 누르거나 .txt·.srt를 불러와 주세요.",
 "aiNetFail": "AI 파일을 못 받았습니다(회사·학교 네트워크에서 막힐 수 있습니다). .srt·.txt를 불러오거나 직접 적어 주세요.",
 "aiNone": "목소리를 못 찾았습니다. 소리가 작거나 무음이 긴 녹음인지 살펴봐 주세요.",
 "modeMute": "묵음 처리",
 "modeBeep": "삐 소리 처리",
 "txtBtn": ".txt로 저장",
 "srtBtn": ".srt로 저장",
 "impBtn": ".txt/.srt 불러오기",
 "txtName": "barodogu-transcript",
 "txtDone": "녹취록을 .txt로 저장했습니다.",
 "srtDone": "자막(.srt)으로 저장했습니다.",
 "impDone": "문장 {n}개를 불러왔습니다.",
 "impFail": "자막 형식을 못 읽었습니다. .srt 파일인지 확인해 주세요.",
 "impMemo": "메모 칸에 넣었습니다. 시각이 붙은 줄은 문장으로 읽습니다.",
 "noText": "저장할 문장이나 메모가 없습니다.",
 "notesLbl": "직접 메모 (녹취록에 같이 저장됩니다)",
 "notesPh": "예: 두 번째 안건은 다음 주로 / 담당자 확인 필요",
 "footNote": "모든 작업은 브라우저 안에서 끝나고 녹음은 서버로 가지 않습니다. 창을 닫으면 담은 녹음과 편집 내용도 함께 사라지니, 필요한 파일은 먼저 내려받아 두세요.",
 "primary": "#0b7285",
 "dark": "#0b4f5c",
 "soft": "#ecfeff",
 "soft2": "#cff5fa",
 "border": "#cfe8ec",
 "border2": "#7cc4cf"
};
  var ROOT_ID = CFG.rootId;
  var P = CFG.prefix;
  var AI_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5';
  var LAME_URL = 'https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js';
  var MAX_SEC = 3600;        // 1시간 초과 파일은 안내 후 중단
  var MIN_REGION = 0.08;     // 구간 최소 길이(초)

  function cls(n) { return P + '-' + n; }

  /* ---------------- 스타일 ---------------- */
  var CSS = [
    '.' + P + '{box-sizing:border-box;max-width:780px;margin:18px auto;padding:18px;border:1px solid ' + CFG.border + ';border-radius:18px;background:#fff;color:#1f2937;font-size:16px;line-height:1.55;-webkit-text-size-adjust:100%}',
    '.' + P + ' *,' + '.' + P + ' *:before,' + '.' + P + ' *:after{box-sizing:border-box}',
    '.' + P + ' h3.' + cls('title') + '{margin:0 0 4px;font-size:21px;line-height:1.3;color:' + CFG.dark + ';border:0;padding:0}',
    '.' + P + ' .' + cls('sub') + '{margin:0 0 10px;font-size:14px;color:#4b5563}',
    '.' + P + ' .' + cls('lock') + '{display:inline-block;padding:5px 11px;border-radius:999px;background:' + CFG.soft + ';color:' + CFG.dark + ';font-size:13px;font-weight:700}',
    '.' + P + ' button,' + '.' + P + ' label,' + '.' + P + ' select,' + '.' + P + ' textarea{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '.' + P + ' .' + cls('step') + '{margin:14px 0 0;padding:14px;border:1px solid ' + CFG.border + ';border-radius:14px;background:#fcfdff;transition:opacity .2s}',
    '.' + P + ' .' + cls('step') + '.' + cls('off') + '{opacity:.45}',
    '.' + P + ' .' + cls('h2') + '{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:16px;font-weight:800;color:' + CFG.dark + '}',
    '.' + P + ' .' + cls('h2') + ' b{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;border-radius:50%;background:' + CFG.primary + ';color:#fff;font-size:13px}',
    '.' + P + ' .' + cls('drop') + '{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:18px 12px;border:2px dashed ' + CFG.border2 + ';border-radius:14px;background:' + CFG.soft + ';text-align:center;transition:background .15s,border-color .15s}',
    '.' + P + ' .' + cls('drop') + '.' + cls('on') + '{border-color:' + CFG.primary + ';background:' + CFG.soft2 + '}',
    '.' + P + ' .' + cls('drop') + ' .' + cls('ic') + '{font-size:30px;line-height:1}',
    '.' + P + ' .' + cls('drop') + ' p{margin:0;font-size:14px;color:#475569}',
    '.' + P + ' .' + cls('drop') + ' input[type=file]{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0}',
    '.' + P + ' .' + cls('btn') + '{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:8px 14px;border-radius:11px;border:1px solid #cbd5e1;background:#fff;color:#1f2937;font:inherit;font-size:15px;font-weight:700;line-height:1.2}',
    '.' + P + ' .' + cls('btn') + ':active{transform:scale(.985)}',
    '.' + P + ' .' + cls('btn') + '[disabled]{opacity:.45;cursor:not-allowed;transform:none}',
    '.' + P + ' .' + cls('pri') + '{background:' + CFG.primary + ';border-color:' + CFG.primary + ';color:#fff}',
    '.' + P + ' .' + cls('gh') + '{background:#fff;color:' + CFG.dark + ';border-color:' + CFG.border2 + '}',
    '.' + P + ' .' + cls('mini') + '{min-height:34px;padding:4px 10px;font-size:13px;border-radius:9px}',
    '.' + P + ' .' + cls('row') + '{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}',
    '.' + P + ' .' + cls('row') + '>.' + cls('btn') + '{flex:1 1 150px}',
    '.' + P + ' .' + cls('meta') + '{margin:10px 0 0;font-size:14px;color:#475569;font-weight:700;word-break:break-all}',
    '.' + P + ' .' + cls('wave') + '{position:relative;padding:8px 0 0}',
    '.' + P + ' canvas{display:block;width:100%;height:132px;border-radius:12px;background:#0f172a;touch-action:none}',
    '.' + P + ' .' + cls('ph') + '{position:absolute;left:0;right:0;top:8px;bottom:0;display:flex;align-items:center;justify-content:center;padding:16px;color:#94a3b8;font-size:14px;text-align:center;border-radius:12px;background:#0f172a}',
    '.' + P + ' .' + cls('trans') + '{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0 0}',
    '.' + P + ' .' + cls('time') + '{font-size:14px;font-weight:700;color:#475569;font-variant-numeric:tabular-nums;margin-right:auto}',
    '.' + P + ' .' + cls('seg') + '{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}',
    '.' + P + ' .' + cls('seg') + ' button{flex:1 1 auto;min-height:40px;padding:6px 10px;border:1px solid ' + CFG.border + ';border-radius:10px;background:#fff;color:#334155;font:inherit;font-size:14px;font-weight:700}',
    '.' + P + ' .' + cls('seg') + ' button.' + cls('sel') + '{background:' + CFG.primary + ';border-color:' + CFG.primary + ';color:#fff}',
    '.' + P + ' .' + cls('selbox') + '{background:' + CFG.soft + ';border:1px solid ' + CFG.border2 + ';border-radius:12px;padding:10px 12px;margin:10px 0 0;font-size:14px;font-weight:700;color:' + CFG.dark + '}',
    '.' + P + ' .' + cls('selbox') + ' .' + cls('srow') + '{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}',
    '.' + P + ' .' + cls('selbox') + ' .' + cls('srow') + ' button{flex:1 1 130px;min-height:40px;padding:6px 10px;border-radius:10px;border:1px solid ' + CFG.border2 + ';background:#fff;color:' + CFG.dark + ';font:inherit;font-size:14px;font-weight:700}',
    '.' + P + ' .' + cls('trow') + '{display:grid;grid-template-columns:34px 1fr 66px;align-items:center;gap:8px;margin:8px 0 0;font-size:14px;font-weight:700;color:#334155}',
    '.' + P + ' input[type=number]{width:100%;min-height:38px;padding:4px 6px;border:1px solid ' + CFG.border + ';border-radius:9px;background:#fff;color:#1f2937;font:inherit;font-size:15px;font-weight:700;text-align:center}',
    '.' + P + ' input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:26px;background:transparent;margin:0}',
    '.' + P + ' input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:99px;background:' + CFG.soft2 + '}',
    '.' + P + ' input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:' + CFG.primary + ';border:2px solid #fff;box-shadow:0 1px 4px rgba(15,23,42,.35)}',
    '.' + P + ' input[type=range]::-moz-range-track{height:8px;border-radius:99px;background:' + CFG.soft2 + '}',
    '.' + P + ' input[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:' + CFG.primary + ';border:2px solid #fff}',
    '.' + P + ' .' + cls('lab') + '{margin:12px 0 0;font-size:13px;font-weight:700;color:#475569}',
    '.' + P + ' .' + cls('lab') + ' b{color:' + CFG.primary + '}',
    '.' + P + ' .' + cls('regs') + '{margin:10px 0 0}',
    '.' + P + ' .' + cls('reg') + '{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:9px 11px;border:1px solid ' + CFG.border + ';border-radius:12px;background:#fff;margin:0 0 8px}',
    '.' + P + ' .' + cls('reg') + ' .' + cls('rn') + '{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:' + CFG.soft2 + ';color:' + CFG.dark + ';font-size:12px;font-weight:800}',
    '.' + P + ' .' + cls('reg') + ' .' + cls('rt') + '{font-variant-numeric:tabular-nums;font-size:14px;font-weight:700;color:#1f2937}',
    '.' + P + ' .' + cls('reg') + ' .' + cls('rk') + '{font-size:12px;font-weight:800;padding:2px 8px;border-radius:6px;background:' + CFG.soft + ';color:' + CFG.dark + '}',
    '.' + P + ' .' + cls('reg') + ' .' + cls('racts') + '{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}',
    '.' + P + ' .' + cls('reg') + ' .' + cls('acts') + '{display:flex;gap:6px;margin-left:auto}',
    '.' + P + ' .' + cls('empty') + '{margin:8px 0 0;font-size:14px;color:#94a3b8}',
    '.' + P + ' .' + cls('prog') + '{height:8px;margin:10px 0 0;border-radius:99px;background:' + CFG.soft2 + ';overflow:hidden;display:none}',
    '.' + P + ' .' + cls('prog') + '.' + cls('on') + '{display:block}',
    '.' + P + ' .' + cls('prog') + ' span{display:block;height:100%;width:0;background:' + CFG.primary + ';transition:width .12s linear}',
    '.' + P + ' .' + cls('msg') + '{display:none;margin:10px 0 0;padding:10px 12px;border-radius:10px;font-size:14px;font-weight:700;line-height:1.6}',
    '.' + P + ' .' + cls('msg') + '.' + cls('on') + '{display:block}',
    '.' + P + ' .' + cls('msg') + '.ok{background:#ecfdf5;color:#065f46}',
    '.' + P + ' .' + cls('msg') + '.err{background:#fef2f2;color:#991b1b}',
    '.' + P + ' .' + cls('msg') + '.info{background:' + CFG.soft + ';color:' + CFG.dark + '}',
    '.' + P + ' .' + cls('note') + '{margin:10px 0 0;font-size:13px;line-height:1.7;color:#64748b}',
    '.' + P + ' .' + cls('aibox') + '{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
    '.' + P + ' .' + cls('aibox') + ' button{flex:1 1 180px}',
    '.' + P + ' .' + cls('aibox') + ' select{flex:1 1 150px;min-height:44px;padding:6px 8px;border:1px solid ' + CFG.border + ';border-radius:10px;background:#fff;color:#1f2937;font:inherit;font-size:14px;font-weight:700}',
    '.' + P + ' .' + cls('list') + '{margin:10px 0 0;max-height:340px;overflow:auto;border:1px solid ' + CFG.border + ';border-radius:12px;background:#fff}',
    '.' + P + ' .' + cls('line') + '{display:flex;align-items:flex-start;gap:8px;padding:9px 11px;border-bottom:1px solid ' + CFG.border + ';font-size:15px}',
    '.' + P + ' .' + cls('line') + ':last-child{border-bottom:0}',
    '.' + P + ' .' + cls('line') + '.' + cls('cur') + '{background:' + CFG.soft + '}',
    '.' + P + ' .' + cls('line') + ' .' + cls('lt') + '{flex:none;min-width:52px;font-size:12.5px;font-weight:800;color:' + CFG.primary + ';font-variant-numeric:tabular-nums;padding-top:2px}',
    '.' + P + ' .' + cls('line') + ' .' + cls('lx') + '{flex:1 1 0;min-width:0;word-break:break-word;line-height:1.6}',
    '.' + P + ' .' + cls('line') + ' .' + cls('lb') + '{flex:none;min-height:30px;padding:2px 8px;font-size:12.5px;font-weight:800;border-radius:8px;border:1px solid ' + CFG.border2 + ';background:' + CFG.soft + ';color:' + CFG.dark + '}',
    '.' + P + ' textarea{display:block;width:100%;min-height:110px;margin:6px 0 0;padding:10px 12px;border:1px solid ' + CFG.border + ';border-radius:10px;background:#fff;color:#1f2937;font:inherit;font-size:15px;line-height:1.6;resize:vertical}',
    '.' + P + ' .' + cls('hint') + '{margin:8px 0 0;font-size:13px;color:#94a3b8}',
    '.' + P + ' .' + cls('sr') + '{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0}',
    '@media(max-width:520px){.' + P + '{padding:14px;border-radius:14px}.' + P + ' canvas{height:112px}.' + P + ' .' + cls('row') + '>.' + cls('btn') + '{flex:1 1 100%}.' + P + ' .' + cls('trow') + '{grid-template-columns:30px 1fr 58px;gap:6px}.' + P + ' .' + cls('line') + ' .' + cls('lt') + '{min-width:44px;font-size:12px}}'
  ].join('');

  /* ---------------- 상태 ---------------- */
  var S = {
    ctx: null, orig: null, out: null, name: '', duration: 0,
    regions: [], vol: 0.4, sel: null, mode: 'mute', listen: 'out',
    pos: 0, playing: false, src: null, startedAt: 0, raf: 0,
    peaks: null, peaksW: 0, peaksKey: '',
    segs: [], notes: '', ai: null, pipe: null, pipeModel: '', aiBusy: false,
    model: CFG.models[0].id
  };

  var el = {};
  function $(id) { return document.getElementById(P + '-' + id); }

  /* ---------------- 유틸 ---------------- */
  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    var ss = (s < 10 ? '0' : '') + s.toFixed(1);
    if (h) return h + ':' + (m < 10 ? '0' + m : m) + ':' + ss;
    return m + ':' + ss;
  }
  function fmtLong(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ':' + (s < 10 ? '0' + s : s);
  }
  function srtTime(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = Math.floor(t % 60), ms = Math.round((t - Math.floor(t)) * 1000);
    if (ms === 1000) { ms = 0; s += 1; }
    function p(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
    return p(h, 2) + ':' + p(m, 2) + ':' + p(s, 2) + ',' + p(ms, 3);
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function flash(id, text, kind) {
    var m = $(id);
    if (!m) return;
    m.textContent = text;
    m.className = cls('msg') + ' ' + cls('on') + ' ' + (kind || 'info');
  }
  function hideMsg(id) { var m = $(id); if (m) { m.className = cls('msg'); m.textContent = ''; } }
  function prog(id, pct) {
    var box = $(id);
    if (!box) return;
    if (pct === null) { box.className = cls('prog'); return; }
    box.className = cls('prog') + ' ' + cls('on');
    var bar = box.firstChild;
    if (pct >= 0) bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }
  function on(id, ev, fn) { var n = $(id); if (n) n.addEventListener(ev, fn); }

  /* ---------------- 마운트 ---------------- */
  function mount() {
    var root = document.getElementById(ROOT_ID);
    if (!root || root.getAttribute('data-' + P) === '1') return false;
    root.setAttribute('data-' + P, '1');

    var h = [];
    h.push('<style>' + CSS + '</style>');
    h.push('<div class="' + P + '">');
    h.push('<h3 class="' + cls('title') + '">' + CFG.title + '</h3>');
    h.push('<p class="' + cls('sub') + '">' + CFG.sub + '</p>');
    h.push('<span class="' + cls('lock') + '">' + CFG.lock + '</span>');

    /* 1. 파일 */
    h.push('<div class="' + cls('step') + '" id="' + P + '-step1">');
    h.push('<div class="' + cls('h2') + '"><b>1</b>' + CFG.step1 + '</div>');
    h.push('<div class="' + cls('drop') + '" id="' + P + '-drop">');
    h.push('<span class="' + cls('ic') + '">🎙️</span>');
    h.push('<p>' + CFG.dropHint + '</p>');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('pri') + '" id="' + P + '-pick">' + CFG.pick + '</button>');
    h.push('<input type="file" id="' + P + '-file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.oga,.opus,.webm,.aac,.flac,.mp4,.amr" />');
    h.push('</div>');
    h.push('<p class="' + cls('meta') + '" id="' + P + '-meta"></p>');
    h.push('<div class="' + cls('msg') + '" id="' + P + '-loadmsg"></div>');
    h.push('</div>');

    /* 2. 파형 */
    h.push('<div class="' + cls('step') + ' ' + cls('off') + '" id="' + P + '-step2">');
    h.push('<div class="' + cls('h2') + '"><b>2</b>' + CFG.step2 + '</div>');
    h.push('<div class="' + cls('wave') + '"><canvas id="' + P + '-cv"></canvas><div class="' + cls('ph') + '" id="' + P + '-ph">' + CFG.placeholder + '</div></div>');
    h.push('<div class="' + cls('trans') + '">');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('pri') + '" id="' + P + '-play">' + CFG.play + '</button>');
    h.push('<span class="' + cls('time') + '" id="' + P + '-time">0:00.0 / 0:00.0</span>');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('mini') + '" id="' + P + '-back">' + CFG.back + '</button>');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('mini') + '" id="' + P + '-fwd">' + CFG.fwd + '</button>');
    h.push('</div>');
    h.push('<div class="' + cls('seg') + '" id="' + P + '-listen">');
    h.push('<button type="button" id="' + P + '-lout" class="' + cls('sel') + '">' + CFG.listenOut + '</button>');
    h.push('<button type="button" id="' + P + '-lorig">' + CFG.listenOrig + '</button>');
    h.push('</div>');
    h.push('<div class="' + cls('selbox') + '" id="' + P + '-selbox" style="display:none">');
    h.push('<div class="' + cls('selinfo') + '" id="' + P + '-selinfo"></div>');
    h.push('<div class="' + cls('srow') + '">');
    h.push('<button type="button" id="' + P + '-selmute">' + CFG.addMute + '</button>');
    h.push('<button type="button" id="' + P + '-selbeep">' + CFG.addBeep + '</button>');
    h.push('<button type="button" id="' + P + '-selclear">' + CFG.selClear + '</button>');
    h.push('</div>');
    h.push('</div>');
    h.push('<div class="' + cls('trow') + '"><span>' + CFG.fromLbl + '</span><input type="number" id="' + P + '-from" min="0" step="0.1" value="0" /><span>' + CFG.secLbl + '</span></div>');
    h.push('<div class="' + cls('trow') + '"><span>' + CFG.toLbl + '</span><input type="number" id="' + P + '-to" min="0" step="0.1" value="0" /><span>' + CFG.secLbl + '</span></div>');
    h.push('<div class="' + cls('row') + '"><button type="button" class="' + cls('btn') + ' ' + cls('gh') + '" id="' + P + '-addnum">' + CFG.addByNumber + '</button></div>');
    h.push('<p class="' + cls('note') + '">' + CFG.waveNote + '</p>');
    h.push('<div class="' + cls('msg') + '" id="' + P + '-regmsg"></div>');
    h.push('</div>');

    /* 3. 목록 */
    h.push('<div class="' + cls('step') + ' ' + cls('off') + '" id="' + P + '-step3">');
    h.push('<div class="' + cls('h2') + '"><b>3</b>' + CFG.step3 + '</div>');
    h.push('<div class="' + cls('regs') + '" id="' + P + '-regs"></div>');
    h.push('<div class="' + cls('lab') + '">' + CFG.volLbl + ' <b id="' + P + '-volv">40%</b></div>');
    h.push('<input type="range" id="' + P + '-vol" min="5" max="100" step="1" value="40" />');
    h.push('<p class="' + cls('note') + '">' + CFG.volNote + '</p>');
    h.push('</div>');

    /* 4. 저장 */
    h.push('<div class="' + cls('step') + ' ' + cls('off') + '" id="' + P + '-step4">');
    h.push('<div class="' + cls('h2') + '"><b>4</b>' + CFG.step4 + '</div>');
    h.push('<div class="' + cls('row') + '">');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('pri') + '" id="' + P + '-wav">' + CFG.wavBtn + '</button>');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('gh') + '" id="' + P + '-mp3">' + CFG.mp3Btn + '</button>');
    h.push('</div>');
    h.push('<div class="' + cls('prog') + '" id="' + P + '-exprog"><span></span></div>');
    h.push('<div class="' + cls('msg') + '" id="' + P + '-exmsg"></div>');
    h.push('<p class="' + cls('note') + '">' + CFG.exNote + '</p>');
    h.push('</div>');

    /* 5. 녹취 */
    h.push('<div class="' + cls('step') + ' ' + cls('off') + '" id="' + P + '-step5">');
    h.push('<div class="' + cls('h2') + '"><b>5</b>' + CFG.step5 + '</div>');
    h.push('<p class="' + cls('note') + '" style="margin-top:0">' + CFG.aiNote + '</p>');
    h.push('<div class="' + cls('aibox') + '">');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('pri') + '" id="' + P + '-ai">' + CFG.aiBtn + '</button>');
    h.push('<select id="' + P + '-model" aria-label="' + CFG.modelLbl + '">');
    CFG.models.forEach(function (m) { h.push('<option value="' + m.id + '"' + (m.id === S.model ? ' selected' : '') + '>' + m.label + '</option>'); });
    h.push('</select>');
    h.push('</div>');
    h.push('<div class="' + cls('prog') + '" id="' + P + '-aiprog"><span></span></div>');
    h.push('<div class="' + cls('msg') + '" id="' + P + '-aimsg"></div>');
    h.push('<div class="' + cls('seg') + '" id="' + P + '-mode">');
    h.push('<button type="button" id="' + P + '-mmute" class="' + cls('sel') + '">' + CFG.modeMute + '</button>');
    h.push('<button type="button" id="' + P + '-mbeep">' + CFG.modeBeep + '</button>');
    h.push('</div>');
    h.push('<div class="' + cls('list') + '" id="' + P + '-tlist" style="display:none"></div>');
    h.push('<div class="' + cls('row') + '">');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('gh') + '" id="' + P + '-txt">' + CFG.txtBtn + '</button>');
    h.push('<button type="button" class="' + cls('btn') + ' ' + cls('gh') + '" id="' + P + '-srt">' + CFG.srtBtn + '</button>');
    h.push('<button type="button" class="' + cls('btn') + '" id="' + P + '-imp">' + CFG.impBtn + '</button>');
    h.push('<input type="file" class="' + cls('sr') + '" id="' + P + '-tfile" accept=".txt,.srt,text/plain" />');
    h.push('</div>');
    h.push('<div class="' + cls('lab') + '">' + CFG.notesLbl + '</div>');
    h.push('<textarea id="' + P + '-notes" placeholder="' + CFG.notesPh + '"></textarea>');
    h.push('<div class="' + cls('msg') + '" id="' + P + '-tmsg"></div>');
    h.push('</div>');

    h.push('<p class="' + cls('note') + '">' + CFG.footNote + '</p>');
    h.push('</div>');
    root.innerHTML = h.join('');

    el.cv = $('cv');
    bind();
    return true;
  }

  /* ---------------- 오디오 ---------------- */
  function ensureCtx() {
    if (!S.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      S.ctx = new AC();
    }
    if (S.ctx.state === 'suspended' && S.ctx.resume) S.ctx.resume();
    return S.ctx;
  }

  function loadFile(file) {
    if (!file) return;
    hideMsg('loadmsg');
    var okType = /^audio\//.test(file.type) || /\.(m4a|mp3|wav|ogg|oga|opus|webm|aac|flac|mp4|amr)$/i.test(file.name);
    if (!okType) { flash('loadmsg', CFG.badFile, 'err'); return; }
    if (typeof file.size === 'number' && file.size > 300 * 1024 * 1024) {
      flash('loadmsg', CFG.bigFile, 'err');
      return;
    }
    var ctx = ensureCtx();
    $('meta').textContent = CFG.metaLoad;
    var fr = new FileReader();
    fr.onload = function () {
      var buf = fr.result;
      var p = ctx.decodeAudioData(buf.slice(0));
      if (p && p.then) {
        p.then(onDecoded, onDecodeFail);
      } else {
        ctx.decodeAudioData(buf, onDecoded, onDecodeFail);
      }
    };
    fr.onerror = onDecodeFail;
    fr.readAsArrayBuffer(file);

    function onDecoded(dec) {
      if (dec.duration > MAX_SEC) {
        $('meta').textContent = '';
        flash('loadmsg', CFG.tooLong, 'err');
        return;
      }
      stopSrc();
      S.orig = dec;
      S.out = null;
      S.name = file.name || 'audio';
      S.duration = dec.duration;
      S.pos = 0;
      S.regions = [];
      S.sel = null;
      S.segs = [];
      S.peaks = null;
      S.notes = '';
      $('notes').value = '';
      $('tlist').style.display = 'none';
      $('tlist').innerHTML = '';
      hideMsg('aimsg'); hideMsg('exmsg'); hideMsg('regmsg');
      prog('aiprog', null); prog('exprog', null);
      $('meta').textContent = CFG.metaTpl.replace('{name}', S.name)
        .replace('{dur}', fmtLong(S.duration))
        .replace('{rate}', (dec.sampleRate / 1000).toFixed(1))
        .replace('{ch}', dec.numberOfChannels);
      ['step2', 'step3', 'step4', 'step5'].forEach(function (k) { $(k).className = cls('step'); });
      $('ph').style.display = 'none';
      $('from').max = S.duration.toFixed(1);
      $('to').max = S.duration.toFixed(1);
      $('to').value = Math.min(S.duration, 5).toFixed(1);
      buildOut();
      renderRegions();
      updateTime();
      draw();
    }

    function onDecodeFail(e) {
      $('meta').textContent = '';
      flash('loadmsg', CFG.loadFail, 'err');
    }
  }

  function buildOut() {
    if (!S.orig) return;
    var ch = S.orig.numberOfChannels, len = S.orig.length, sr = S.orig.sampleRate;
    var out = S.ctx.createBuffer(ch, len, sr);
    for (var c = 0; c < ch; c++) out.copyToChannel(S.orig.getChannelData(c), c);
    var rs = S.regions.slice().sort(function (a, b) { return a.start - b.start; });
    for (var k = 0; k < rs.length; k++) {
      var r = rs[k];
      var i0 = clamp(Math.round(r.start * sr), 0, len - 1);
      var i1 = clamp(Math.round(r.end * sr), i0 + 1, len);
      for (var ch2 = 0; ch2 < ch; ch2++) {
        var d = out.getChannelData(ch2);
        if (r.mode === 'mute') {
          d.fill(0, i0, i1);
        } else {
          var fade = Math.min(Math.floor(sr * 0.008), Math.floor((i1 - i0) / 2));
          for (var i = i0; i < i1; i++) {
            var t = (i - i0) / sr;
            var g = 1;
            var d1 = i - i0, d2 = i1 - 1 - i;
            if (fade > 0) {
              if (d1 < fade) g = d1 / fade;
              if (d2 < fade && d2 / fade < g) g = d2 / fade;
            }
            d[i] = Math.sin(2 * Math.PI * 1000 * t) * S.vol * g;
          }
        }
      }
    }
    S.out = out;
    S.peaks = null;
  }

  function activeBuffer() { return (S.listen === 'out' && S.out) ? S.out : S.orig; }

  /* ---------------- 파형 ---------------- */
  function calcPeaks(buf, w) {
    var ch = buf.numberOfChannels, len = buf.length;
    var d0 = buf.getChannelData(0), d1 = ch > 1 ? buf.getChannelData(1) : null;
    var step = len / w, peaks = new Float32Array(w);
    for (var x = 0; x < w; x++) {
      var a = Math.floor(x * step), b = Math.min(len, Math.floor((x + 1) * step));
      if (b <= a) b = Math.min(len, a + 1);
      var stride = Math.max(1, Math.floor((b - a) / 40));
      var m = 0;
      for (var i = a; i < b; i += stride) {
        var v = d0[i] < 0 ? -d0[i] : d0[i];
        if (d1) { var v2 = d1[i] < 0 ? -d1[i] : d1[i]; if (v2 > v) v = v2; }
        if (v > m) m = v;
      }
      peaks[x] = m;
    }
    return peaks;
  }

  function color(hex, a) {
    var n = parseInt(hex.replace('#', ''), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function draw() {
    var cv = el.cv;
    if (!cv || !S.orig) return;
    var box = cv.parentNode || cv;
    var cssW = box.clientWidth || 300;
    var cssH = window.innerWidth <= 520 ? 112 : 132;
    var dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)) {
      cv.width = Math.round(cssW * dpr);
      cv.height = Math.round(cssH * dpr);
    }
    cv.style.height = cssH + 'px';
    var g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssH);
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, cssW, cssH);

    var w = Math.max(40, Math.floor(cssW));
    var buf = activeBuffer();
    var key = (S.listen === 'out' ? 'o' : 'r') + buf.length;
    if (!S.peaks || S.peaksW !== w || S.peaksKey !== key) {
      S.peaks = calcPeaks(buf, w);
      S.peaksW = w;
      S.peaksKey = key;
    }
    var peaks = S.peaks;
    var mid = cssH / 2, amp = (cssH / 2) - 8;

    /* 초 눈금 */
    var dur = S.duration || 1;
    var stepSec = dur <= 30 ? 5 : dur <= 120 ? 15 : dur <= 600 ? 60 : 300;
    g.strokeStyle = 'rgba(148,163,184,.18)';
    g.lineWidth = 1;
    for (var t = stepSec; t < dur; t += stepSec) {
      var xx = Math.round(t / dur * cssW) + 0.5;
      g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, cssH); g.stroke();
    }

    /* 파형 */
    g.fillStyle = S.listen === 'out' ? color(CFG.primary, 0.95) : 'rgba(148,163,184,.85)';
    for (var x = 0; x < w; x++) {
      var v = peaks[x];
      var hh = Math.max(1, v * amp);
      g.fillRect(x, mid - hh, 1, hh * 2);
    }

    /* 가린 구간 */
    for (var k = 0; k < S.regions.length; k++) {
      var r = S.regions[k];
      var x0 = r.start / dur * cssW, x1 = r.end / dur * cssW;
      g.fillStyle = r.mode === 'mute' ? 'rgba(220,38,38,.22)' : 'rgba(245,158,11,.22)';
      g.fillRect(x0, 0, Math.max(1, x1 - x0), cssH);
      g.strokeStyle = r.mode === 'mute' ? '#f87171' : '#fbbf24';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x0 + 0.5, 0); g.lineTo(x0 + 0.5, cssH); g.stroke();
      g.beginPath(); g.moveTo(x1 - 0.5, 0); g.lineTo(x1 - 0.5, cssH); g.stroke();
    }

    /* 선택 */
    if (S.sel && S.sel.end > S.sel.start) {
      var sx0 = S.sel.start / dur * cssW, sx1 = S.sel.end / dur * cssW;
      g.fillStyle = 'rgba(255,255,255,.14)';
      g.fillRect(sx0, 0, Math.max(1, sx1 - sx0), cssH);
      g.strokeStyle = '#fff';
      g.setLineDash([5, 4]);
      g.lineWidth = 1.5;
      g.strokeRect(sx0 + 0.5, 0.5, Math.max(1, sx1 - sx0) - 1, cssH - 1);
      g.setLineDash([]);
    }

    /* 재생 위치 */
    var px = S.pos / dur * cssW;
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(px, 0); g.lineTo(px, cssH); g.stroke();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(px, 5, 3.2, 0, Math.PI * 2); g.fill();

    if (!S.regions.length) {
      g.fillStyle = 'rgba(226,232,240,.55)';
      g.font = '600 12px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif';
      g.fillText(CFG.waveHint, 10, cssH - 8);
    }
  }

  /* ---------------- 재생 ---------------- */
  function stopSrc() {
    if (S.src) {
      try { S.src.onended = null; S.src.stop(); } catch (e) { }
      try { S.src.disconnect(); } catch (e) { }
      S.src = null;
    }
    S.playing = false;
    cancelAnimationFrame(S.raf);
  }

  function play() {
    if (!S.orig) return;
    var ctx = ensureCtx();
    var buf = activeBuffer();
    var from = clamp(S.pos, 0, Math.max(0, buf.duration - 0.02));
    stopSrc();
    var src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0, from);
    S.src = src;
    S.offset = from;
    S.startedAt = ctx.currentTime;
    S.playing = true;
    src.onended = function () {
      if (S.src !== src) return;
      S.playing = false;
      S.pos = 0;
      updateTime();
      draw();
    };
    updateTime();
    tick();
  }

  function tick() {
    if (!S.playing) return;
    var ctx = S.ctx;
    var pos = S.offset + (ctx.currentTime - S.startedAt);
    if (pos >= S.duration) pos = S.duration;
    S.pos = pos;
    if (pos >= S.duration - 0.03) { stopSrc(); S.pos = 0; }
    updateTime();
    draw();
    if (S.playing) S.raf = requestAnimationFrame(tick);
  }

  function pause() {
    if (!S.playing) return;
    var pos = S.pos;
    stopSrc();
    S.pos = clamp(pos, 0, S.duration);
    updateTime();
    draw();
  }

  function seek(t) {
    S.pos = clamp(t, 0, S.duration);
    if (S.playing) { play(); } else { updateTime(); draw(); }
  }

  function playRange(a, b) {
    if (!S.orig) return;
    ensureCtx();
    stopSrc();
    var ctx = S.ctx;
    var buf = activeBuffer();
    a = clamp(a, 0, Math.max(0, buf.duration - 0.05));
    b = clamp(b, a + 0.05, buf.duration);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0, a, Math.max(0.05, b - a));
    S.src = src;
    S.offset = a;
    S.startedAt = ctx.currentTime;
    S.playing = true;
    src.onended = function () {
      if (S.src !== src) return;
      S.playing = false;
      updateTime(); draw();
    };
    updateTime();
    tick();
  }

  function updateTime() {
    var t = $('time');
    if (t) t.textContent = fmt(S.pos) + ' / ' + fmt(S.duration);
    var p = $('play');
    if (p) p.textContent = S.playing ? CFG.pause : CFG.play;
  }

  /* ---------------- 구간 ---------------- */
  function addRegion(a, b, mode) {
    if (!S.orig) return false;
    a = clamp(Number(a) || 0, 0, S.duration);
    b = clamp(Number(b) || 0, 0, S.duration);
    if (b < a) { var t = a; a = b; b = t; }
    if (b - a < MIN_REGION) { flash('regmsg', CFG.selErr, 'err'); return false; }
    var wasPlaying = S.playing, pos = S.pos;
    stopSrc();
    S.regions.push({ id: Date.now() + '_' + S.regions.length, start: a, end: b, mode: mode || S.mode });
    S.regions.sort(function (x, y) { return x.start - y.start; });
    buildOut();
    renderRegions();
    hideMsg('regmsg');
    S.pos = pos;
    updateTime();
    draw();
    if (wasPlaying) play();
    return true;
  }

  function renderRegions() {
    var box = $('regs');
    if (!box) return;
    if (!S.regions.length) {
      box.innerHTML = '<p class="' + cls('empty') + '">' + CFG.noRegions + '</p>';
      return;
    }
    var h = [];
    for (var i = 0; i < S.regions.length; i++) {
      var r = S.regions[i];
      h.push('<div class="' + cls('reg') + '" data-i="' + i + '">');
      h.push('<span class="' + cls('rn') + '">' + (i + 1) + '</span>');
      h.push('<span class="' + cls('rt') + '">' + fmt(r.start) + ' ~ ' + fmt(r.end) + '</span>');
      h.push('<span class="' + cls('rk') + '">' + (r.mode === 'mute' ? CFG.modeMute : CFG.modeBeep) + '</span>');
      h.push('<span class="' + cls('racts') + '">');
      h.push('<button type="button" class="' + cls('btn') + ' ' + cls('mini') + '" data-act="play" data-i="' + i + '">' + CFG.regPlay + '</button>');
      h.push('<button type="button" class="' + cls('btn') + ' ' + cls('mini') + '" data-act="mode" data-i="' + i + '">' + CFG.regToggle + '</button>');
      h.push('<button type="button" class="' + cls('btn') + ' ' + cls('mini') + '" data-act="del" data-i="' + i + '">' + CFG.regDel + '</button>');
      h.push('</span>');
      h.push('</div>');
    }
    box.innerHTML = h.join('');
    var btns = box.querySelectorAll('button[data-act]');
    for (var k = 0; k < btns.length; k++) {
      btns[k].addEventListener('click', function (ev) {
        var b = ev.currentTarget;
        var i = Number(b.getAttribute('data-i'));
        var act = b.getAttribute('data-act');
        var r = S.regions[i];
        if (!r) return;
        if (act === 'play') { playRange(r.start - 0.25, r.end + 0.45); return; }
        if (act === 'del') {
          var wasPlaying = S.playing, pos = S.pos;
          stopSrc();
          S.regions.splice(i, 1);
          buildOut(); renderRegions();
          S.pos = pos; updateTime(); draw();
          if (wasPlaying) play();
          return;
        }
        if (act === 'mode') {
          var wp = S.playing, pp = S.pos;
          stopSrc();
          r.mode = r.mode === 'mute' ? 'beep' : 'mute';
          buildOut(); renderRegions();
          S.pos = pp; updateTime(); draw();
          if (wp) play();
        }
      });
    }
  }

  function showSel(a, b) {
    if (b < a) { var t = a; a = b; b = t; }
    if (b - a < MIN_REGION) { S.sel = null; $('selbox').style.display = 'none'; draw(); return; }
    S.sel = { start: a, end: b };
    $('selbox').style.display = 'block';
    $('selinfo').textContent = CFG.selInfo.replace('{a}', fmt(a)).replace('{b}', fmt(b)).replace('{len}', (b - a).toFixed(1));
    $('from').value = a.toFixed(1);
    $('to').value = b.toFixed(1);
    draw();
  }

  function clearSel() {
    S.sel = null;
    var sb = $('selbox');
    if (sb) sb.style.display = 'none';
    draw();
  }

  /* ---------------- 내보내기 ---------------- */
  function stamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 4000);
  }

  function encodeWav(buf) {
    var ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
    var bytes = 44 + len * ch * 2;
    var ab = new ArrayBuffer(bytes);
    var v = new DataView(ab);
    function str(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); v.setUint32(4, bytes - 8, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, ch, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, len * ch * 2, true);
    var off = 44;
    var chans = [];
    for (var c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    for (var i = 0; i < len; i++) {
      for (var c2 = 0; c2 < ch; c2++) {
        var s = chans[c2][i];
        s = s < -1 ? -1 : (s > 1 ? 1 : s);
        v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        off += 2;
      }
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  function exportWav() {
    if (!S.out) return;
    try {
      var blob = encodeWav(S.out);
      download(blob, CFG.wavName + '-' + stamp() + '.wav');
      flash('exmsg', CFG.wavDone.replace('{kb}', Math.round(blob.size / 1024)), 'ok');
    } catch (e) {
      flash('exmsg', CFG.saveFail, 'err');
    }
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error('load')); };
      document.head.appendChild(s);
    });
  }

  function exportMp3() {
    if (!S.out) return Promise.resolve();
    if (S.mp3Busy) return;
    S.mp3Busy = true;
    hideMsg('exmsg');
    prog('exprog', 0);
    flash('exmsg', CFG.mp3Preparing, 'info');
    var go = window.lamejs ? Promise.resolve() : loadScript(LAME_URL);
    return go.then(function () {
      if (!window.lamejs || !window.lamejs.Mp3Encoder) throw new Error('nolame');
      var buf = S.out, ch = Math.min(2, buf.numberOfChannels), sr = buf.sampleRate;
      var enc = new window.lamejs.Mp3Encoder(ch, sr, 128);
      var n = buf.length, block = 1152, parts = [];
      var c0 = floatTo16(buf.getChannelData(0), n);
      var c1 = ch > 1 ? floatTo16(buf.getChannelData(1), n) : null;
      for (var i = 0; i < n; i += block) {
        var end = Math.min(n, i + block);
        var d0 = c0.subarray(i, end);
        var outBuf = ch > 1 ? enc.encodeBuffer(d0, c1.subarray(i, end)) : enc.encodeBuffer(d0);
        if (outBuf.length) parts.push(new Int8Array(outBuf));
        if ((i / block) % 60 === 0) prog('exprog', i / n * 100);
      }
      var last = enc.flush();
      if (last.length) parts.push(new Int8Array(last));
      var blob = new Blob(parts, { type: 'audio/mpeg' });
      download(blob, CFG.mp3Name + '-' + stamp() + '.mp3');
      prog('exprog', null);
      flash('exmsg', CFG.mp3Done.replace('{kb}', Math.round(blob.size / 1024)), 'ok');
    }).catch(function () {
      prog('exprog', null);
      flash('exmsg', CFG.mp3Fail, 'err');
    }).then(function () { S.mp3Busy = false; });
  }

  function floatTo16(arr, n) {
    var o = new Int16Array(n);
    for (var i = 0; i < n; i++) {
      var s = arr[i];
      s = s < -1 ? -1 : (s > 1 ? 1 : s);
      o[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return o;
  }

  /* ---------------- 녹취 ---------------- */
  function to16k(buf) {
    var len = Math.ceil(buf.duration * 16000);
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var oac = new OAC(1, len, 16000);
    var src = oac.createBufferSource();
    src.buffer = buf;
    src.connect(oac.destination);
    src.start();
    return oac.startRendering().then(function (r) { return r.getChannelData(0); });
  }

  function runAI() {
    if (!S.orig || S.aiBusy) return;
    S.aiBusy = true;
    var btn = $('ai');
    btn.disabled = true;
    hideMsg('aimsg');
    prog('aiprog', 0);
    flash('aimsg', CFG.aiStart, 'info');
    var t0 = Date.now();
    var phase = 'setup';
    var timer = setInterval(function () {
      if (!$('aimsg') || phase !== 'infer') return;
      var sec = Math.round((Date.now() - t0) / 1000);
      flash('aimsg', CFG.aiRunning.replace('{s}', sec), 'info');
    }, 1000);

    var p = Promise.resolve();
    if (!S.ai) {
      p = import(/* webpackIgnore: true */ AI_URL).then(function (mod) {
        mod.env.allowLocalModels = false;
        try { mod.env.useBrowserCache = (location.protocol === 'https:' && !!window.isSecureContext); } catch (e) { }
        S.ai = mod;
      });
    }
    p.then(function () {
      var model = S.model;
      if (S.pipe && S.pipeModel === model) return S.pipe;
      flash('aimsg', CFG.aiModel, 'info');
      return S.ai.pipeline('automatic-speech-recognition', model, {
        dtype: 'q8', device: 'wasm',
        progress_callback: function (info) {
          if (info && info.status === 'progress' && info.total) {
            var pct = Math.round(info.loaded / info.total * 100);
            prog('aiprog', pct);
            flash('aimsg', CFG.aiDl.replace('{p}', pct).replace('{f}', shortName(info.file)), 'info');
          }
        }
      }).then(function (pipe) {
        S.pipe = pipe; S.pipeModel = model;
        return pipe;
      });
    }).then(function (pipe) {
      phase = 'infer';
      prog('aiprog', 100);
      flash('aimsg', CFG.aiRunning.replace('{s}', 0), 'info');
      return to16k(S.orig).then(function (audio) {
        return pipe(audio, {
          language: 'korean', task: 'transcribe',
          return_timestamps: true, chunk_length_s: 30, stride_length_s: 5
        });
      });
    }).then(function (res) {
      var segs = [];
      if (res && res.chunks && res.chunks.length) {
        res.chunks.forEach(function (c) {
          var ts = c.timestamp || [0, 0];
          var a = ts[0] == null ? 0 : ts[0];
          var b = ts[1] == null ? Math.min(S.duration, a + 5) : ts[1];
          var txt = (c.text || '').trim();
          if (txt) segs.push({ start: a, end: clamp(b, a + 0.2, S.duration), text: txt });
        });
      } else if (res && res.text) {
        segs.push({ start: 0, end: S.duration, text: res.text.trim() });
      }
      S.segs = segs;
      renderTranscript();
      prog('aiprog', null);
      if (segs.length) flash('aimsg', CFG.aiDone.replace('{n}', segs.length), 'ok');
      else flash('aimsg', CFG.aiNone, 'err');
    }).catch(function (err) {
      prog('aiprog', null);
      var msg = String(err && err.message || err);
      flash('aimsg', /fetch|import|network|Failed/i.test(msg) ? CFG.aiNetFail : CFG.aiFail, 'err');
    }).then(function () {
      clearInterval(timer);
      btn.disabled = false;
      S.aiBusy = false;
    });
  }

  function shortName(f) {
    if (!f) return '';
    var p = String(f).split('/');
    return p[p.length - 1];
  }

  function renderTranscript() {
    var box = $('tlist');
    if (!box) return;
    if (!S.segs.length) {
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }
    box.style.display = 'block';
    var h = [];
    for (var i = 0; i < S.segs.length; i++) {
      var s = S.segs[i];
      h.push('<div class="' + cls('line') + '" data-i="' + i + '">');
      h.push('<span class="' + cls('lt') + '">' + fmtLong(s.start) + '</span>');
      h.push('<span class="' + cls('lx') + '" data-i="' + i + '">' + esc(s.text) + '</span>');
      h.push('<button type="button" class="' + cls('lb') + '" data-i="' + i + '">' + CFG.regAdd + '</button>');
      h.push('</div>');
    }
    box.innerHTML = h.join('');
    var xs = box.querySelectorAll('[data-i]');
    for (var k = 0; k < xs.length; k++) {
      xs[k].addEventListener('click', function (ev) {
        var i = Number(ev.currentTarget.getAttribute('data-i'));
        var s = S.segs[i];
        if (!s) return;
        if (ev.currentTarget.tagName === 'BUTTON') {
          addRegion(s.start, s.end, S.mode);
          flash('aimsg', CFG.segAdded.replace('{a}', fmt(s.start)).replace('{b}', fmt(s.end)), 'ok');
        } else if (!ev.currentTarget.isContentEditable) {
          seek(s.start);
        }
      });
    }
    /* 문장 두 번 누르면 그 자리에서 고쳐 쓸 수 있습니다 */
    var lxs = box.querySelectorAll('.' + cls('lx'));
    for (var j = 0; j < lxs.length; j++) {
      lxs[j].addEventListener('dblclick', function (ev) {
        var n = ev.currentTarget;
        n.setAttribute('contenteditable', 'true');
        n.focus();
      });
      lxs[j].addEventListener('blur', function (ev) {
        var n = ev.currentTarget;
        var i = Number(n.getAttribute('data-i'));
        if (S.segs[i]) S.segs[i].text = (n.textContent || '').trim();
        n.removeAttribute('contenteditable');
      });
    }
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function syncCurLine() {
    var box = $('tlist');
    if (!box || !S.segs.length) return;
    var idx = -1;
    for (var i = 0; i < S.segs.length; i++) if (S.pos >= S.segs[i].start && S.pos < S.segs[i].end) { idx = i; break; }
    var lines = box.querySelectorAll('.' + cls('line'));
    for (var k = 0; k < lines.length; k++) {
      var onNow = Number(lines[k].getAttribute('data-i')) === idx;
      if (onNow && lines[k].className.indexOf(cls('cur')) < 0) lines[k].className = cls('line') + ' ' + cls('cur');
      else if (!onNow && lines[k].className.indexOf(cls('cur')) >= 0) lines[k].className = cls('line');
    }
  }

  function transcriptText() {
    if (!S.segs.length) return (S.notes || '').trim() + '\n';
    var out = [];
    out.push('# ' + (S.name || '') + '  (' + fmtLong(S.duration) + ')');
    out.push('');
    S.segs.forEach(function (s) {
      out.push('[' + fmtLong(s.start) + '] ' + s.text);
    });
    if ((S.notes || '').trim()) { out.push(''); out.push('--- 메모 ---'); out.push(S.notes.trim()); }
    return out.join('\n') + '\n';
  }

  function srtText() {
    var out = [];
    S.segs.forEach(function (s, i) {
      out.push(String(i + 1));
      out.push(srtTime(s.start) + ' --> ' + srtTime(s.end));
      out.push(s.text);
      out.push('');
    });
    if (!S.segs.length && (S.notes || '').trim()) {
      out.push('1');
      out.push(srtTime(0) + ' --> ' + srtTime(S.duration));
      out.push(S.notes.trim());
      out.push('');
    }
    return out.join('\n');
  }

  function saveText(kind) {
    if (!S.segs.length && !(S.notes || '').trim()) {
      flash('tmsg', CFG.noText, 'err');
      return;
    }
    var base = CFG.txtName + '-' + stamp();
    if (kind === 'srt') download(new Blob([srtText()], { type: 'text/plain;charset=utf-8' }), base + '.srt');
    else download(new Blob([transcriptText()], { type: 'text/plain;charset=utf-8' }), base + '.txt');
    flash('tmsg', kind === 'srt' ? CFG.srtDone : CFG.txtDone, 'ok');
  }

  function importTranscript(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var text = String(fr.result || '');
      if (/\.srt$/i.test(file.name) || /\d\d:\d\d:\d\d[,.]\d\d\d\s*-->/.test(text)) {
        var segs = parseSrt(text);
        if (!segs.length) { flash('tmsg', CFG.impFail, 'err'); return; }
        S.segs = segs;
        renderTranscript();
        flash('tmsg', CFG.impDone.replace('{n}', segs.length), 'ok');
      } else {
        var lines = text.split(/\r?\n/);
        var segs2 = [];
        var rest = [];
        lines.forEach(function (ln) {
          var m = ln.match(/^\s*\[?(\d{1,2}):(\d{2})(?::(\d{2}))?\]?\s+(.+)$/);
          if (m) {
            var a = Number(m[1]) * 60 + Number(m[2]);
            if (m[3]) a = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
            segs2.push({ start: a, end: Math.min(S.duration || a + 6, a + 6), text: m[4].trim() });
          } else if (ln.trim()) rest.push(ln);
        });
        if (segs2.length) { S.segs = segs2; renderTranscript(); }
        if (rest.length) {
          S.notes = rest.join('\n');
          $('notes').value = S.notes;
        }
        if (segs2.length) flash('tmsg', CFG.impDone.replace('{n}', segs2.length), 'ok');
        else flash('tmsg', CFG.impMemo, 'ok');
      }
    };
    fr.readAsText(file, 'utf-8');
  }

  function parseSrt(text) {
    var segs = [];
    var blocks = text.replace(/\r/g, '').split(/\n\n+/);
    blocks.forEach(function (b) {
      var lines = b.split('\n').filter(function (l) { return l.trim() !== ''; });
      if (!lines.length) return;
      var ti = -1;
      for (var i = 0; i < lines.length; i++) if (lines[i].indexOf('-->') >= 0) { ti = i; break; }
      if (ti < 0) return;
      var m = lines[ti].match(/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/);
      if (!m) return;
      var a = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
      var e = Number(m[5]) * 3600 + Number(m[6]) * 60 + Number(m[7]) + Number(m[8]) / 1000;
      var txt = lines.slice(ti + 1).join(' ').trim();
      if (txt) segs.push({ start: a, end: e, text: txt });
    });
    return segs;
  }

  /* ---------------- 이벤트 ---------------- */
  function bind() {
    on('pick', 'click', function () { $('file').click(); });
    on('file', 'change', function (ev) {
      var f = ev.target.files && ev.target.files[0];
      loadFile(f);
      setTimeout(function () { try { ev.target.value = ''; } catch (e) { } }, 0);
    });

    var drop = $('drop');
    if (drop) {
      ['dragenter', 'dragover'].forEach(function (t) {
        drop.addEventListener(t, function (e) { e.preventDefault(); drop.className = cls('drop') + ' ' + cls('on'); });
      });
      ['dragleave', 'drop'].forEach(function (t) {
        drop.addEventListener(t, function (e) { e.preventDefault(); drop.className = cls('drop'); });
      });
      drop.addEventListener('drop', function (e) {
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        loadFile(f);
      });
    }

    on('play', 'click', function () { if (S.playing) pause(); else play(); });
    on('back', 'click', function () { seek(S.pos - 5); });
    on('fwd', 'click', function () { seek(S.pos + 5); });

    on('lout', 'click', function () { setListen('out'); });
    on('lorig', 'click', function () { setListen('orig'); });

    function setListen(v) {
      if (S.listen === v) return;
      var wasPlaying = S.playing, pos = S.pos;
      stopSrc();
      S.listen = v;
      S.peaks = null;
      $('lout').className = v === 'out' ? cls('sel') : '';
      $('lorig').className = v === 'orig' ? cls('sel') : '';
      S.pos = pos;
      updateTime();
      draw();
      if (wasPlaying) play();
    }

    on('selmute', 'click', function () { if (S.sel) { addRegion(S.sel.start, S.sel.end, 'mute'); clearSel(); } });
    on('selbeep', 'click', function () { if (S.sel) { addRegion(S.sel.start, S.sel.end, 'beep'); clearSel(); } });
    on('selclear', 'click', clearSel);

    on('addnum', 'click', function () {
      var a = Number($('from').value), b = Number($('to').value);
      addRegion(a, b, S.mode);
    });

    ['from', 'to'].forEach(function (k) {
      on(k, 'change', function () {
        var a = Number($('from').value), b = Number($('to').value);
        if (a >= 0 && b > a) showSel(a, b);
      });
    });

    on('vol', 'input', function (e) {
      S.vol = Number(e.target.value) / 100;
      $('volv').textContent = e.target.value + '%';
      var wasPlaying = S.playing, pos = S.pos;
      if (wasPlaying) stopSrc();
      buildOut();
      S.pos = pos;
      updateTime(); draw();
      if (wasPlaying) play();
    });

    on('wav', 'click', exportWav);
    on('mp3', 'click', exportMp3);

    on('ai', 'click', runAI);
    on('model', 'change', function (e) { S.model = e.target.value; });

    on('mmute', 'click', function () {
      S.mode = 'mute';
      $('mmute').className = cls('sel'); $('mbeep').className = '';
    });
    on('mbeep', 'click', function () {
      S.mode = 'beep';
      $('mbeep').className = cls('sel'); $('mmute').className = '';
    });

    on('txt', 'click', function () { saveText('txt'); });
    on('srt', 'click', function () { saveText('srt'); });
    on('imp', 'click', function () { $('tfile').click(); });
    on('tfile', 'change', function (e) { importTranscript(e.target.files && e.target.files[0]); e.target.value = ''; });
    on('notes', 'input', function (e) { S.notes = e.target.value; });

    bindCanvas();
    window.addEventListener('resize', function () { S.peaks = null; draw(); });
  }

  function bindCanvas() {
    var cv = el.cv;
    if (!cv) return;
    var dragging = false, anchor = 0, moved = false;
    function tAt(ev) {
      var r = cv.getBoundingClientRect();
      var x = (ev.clientX != null ? ev.clientX : 0) - r.left;
      return clamp(x / r.width, 0, 1) * S.duration;
    }
    function down(ev) {
      if (!S.orig) return;
      ev.preventDefault();
      dragging = true; moved = false;
      anchor = tAt(ev);
      try { cv.setPointerCapture(ev.pointerId); } catch (e) { }
    }
    function move(ev) {
      if (!dragging) return;
      ev.preventDefault();
      var t = tAt(ev);
      if (Math.abs(t - anchor) > 0.12) moved = true;
      if (moved) showSel(anchor, t);
    }
    function up(ev) {
      if (!dragging) return;
      dragging = false;
      var t = tAt(ev);
      if (moved && Math.abs(t - anchor) > 0.12) showSel(anchor, t);
      else { clearSel(); seek(anchor); }
    }
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', function () { dragging = false; });
  }

  /* ---------------- 테스트용 API ---------------- */
  window[CFG.api] = {
    state: function () {
      return {
        name: S.name, duration: S.duration, rate: S.orig ? S.orig.sampleRate : 0,
        channels: S.orig ? S.orig.numberOfChannels : 0,
        regions: S.regions.map(function (r) { return { start: +r.start.toFixed(3), end: +r.end.toFixed(3), mode: r.mode }; }),
        vol: S.vol, listen: S.listen, segs: S.segs.length, notes: S.notes,
        playing: S.playing, pos: +S.pos.toFixed(3)
      };
    },
    rms: function (a, b) {
      var buf = S.out || S.orig;
      if (!buf) return -1;
      var sr = buf.sampleRate, i0 = Math.round(a * sr), i1 = Math.round(b * sr);
      i0 = clamp(i0, 0, buf.length); i1 = clamp(i1, i0, buf.length);
      var sum = 0, n = 0;
      for (var c = 0; c < buf.numberOfChannels; c++) {
        var d = buf.getChannelData(c);
        for (var i = i0; i < i1; i++) { sum += d[i] * d[i]; n++; }
      }
      return n ? Math.sqrt(sum / n) : 0;
    },
    zeroRatio: function (a, b) {
      var buf = S.out; if (!buf) return -1;
      var sr = buf.sampleRate, i0 = clamp(Math.round(a * sr), 0, buf.length), i1 = clamp(Math.round(b * sr), i0, buf.length);
      var d = buf.getChannelData(0), z = 0, n = 0;
      for (var i = i0; i < i1; i++) { if (d[i] === 0) z++; n++; }
      return n ? z / n : 0;
    },
    beepFreq: function (a, b) {
      var buf = S.out; if (!buf) return 0;
      var sr = buf.sampleRate, i0 = Math.round(a * sr), i1 = Math.round(b * sr);
      var d = buf.getChannelData(0), cross = 0, prev = d[i0];
      for (var i = i0 + 1; i < i1; i++) { if (prev <= 0 && d[i] > 0) cross++; prev = d[i]; }
      return cross / Math.max(0.001, (i1 - i0) / sr);
    },
    seek: seek, play: play, pause: pause, addRegion: addRegion,
    exportWav: exportWav, exportMp3: exportMp3,
    transcriptText: transcriptText, srtText: srtText,
    loadFile: loadFile,
    setMode: function (m) { S.mode = m; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
