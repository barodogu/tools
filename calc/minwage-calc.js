/*!
 * 착착도구 · 2027 최저임금 계산기 (시급 · 주휴수당 · 월급 · 최저임금 미달 진단)
 * 경로: calc/minwage-calc.js
 * ---------------------------------------------------------------------------
 * · 2027년 1월 1일 ~ 12월 31일 적용 최저임금: 시간급 10,700원
 *   (고용노동부고시 제2026-60호, 2026.8.5. / 월 환산액 2,236,300원 · 209시간 기준)
 * · 시급과 1주 소정근로시간을 넣으면 최저임금 충족 여부, 주휴수당, 주급,
 *   월 환산 기준시간, 월급, 연봉을 계산합니다.
 * · 받고 있는 월급(세전)을 넣으면 시급으로 환산해 최저임금과 비교합니다.
 * · 입력한 값은 브라우저 안에서만 계산되며 서버로 전송·저장되지 않습니다.
 * · 본문에 <div id="mw-tool"></div> 를 넣고 이 스크립트를 불러오면 됩니다.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  var BRAND = '착착도구';
  var HOST_ID = 'mw-tool';

  /* ---------------------------------------------------------------- 기준값 */

  var RULES = {
    year: 2027,
    hourly: 10700,          // 2027년 최저임금 시간급 (원)
    prevHourly: 10320,      // 2026년 최저임금 시간급 (원)
    fullWeekly: 40,         // 주 소정근로 40시간
    fullMonthlyHours: 209,  // 주 40시간 · 주휴 8시간 포함 월 환산 기준시간
    dayHours: 8,            // 1일 소정근로 8시간
    minWeekly: 15,          // 주휴수당이 생기는 최소 주 소정근로시간
    weekFactor: 4.345       // 월 평균 주 수 (365 ÷ 12 ÷ 7)
  };

  /* ---------------------------------------------------------------- 도우미 */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function digits(v) { return String(v == null ? '' : v).replace(/[^\d]/g, ''); }
  function toInt(v) {
    var d = digits(v);
    return d === '' ? NaN : parseInt(d, 10);
  }
  function toNum(v) {
    var s = String(v == null ? '' : v).replace(/[^\d.]/g, '');
    if (s === '' || s === '.') return NaN;
    var n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  }
  function comma(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function won(n) { return comma(n) + '원'; }
  function round1(n) { return Math.round(n * 10 + 1e-9) / 10; }
  function pct(a, b) {
    if (!b) return '0';
    var p = (a / b) * 100;
    return (Math.round(p * 10) / 10).toLocaleString('ko-KR');
  }

  /* ---------------------------------------------------------------- 계산 */

  function compute(wage, weekly, monthly) {
    var valid = isFinite(wage) && isFinite(weekly) && wage >= 0 && weekly > 0;
    var r = {
      valid: valid, wage: wage, weekly: weekly, monthly: monthly,
      holidayOk: weekly >= RULES.minWeekly,
      holidayH: 0,
      monthHours: 0
    };
    if (!valid) return r;

    // 주휴시간: 주 15시간 이상이면 (주 소정근로 ÷ 40) × 8, 최대 8시간
    r.holidayH = r.holidayOk ? Math.min(RULES.dayHours, (weekly / RULES.fullWeekly) * RULES.dayHours) : 0;

    // 월 환산 기준시간: 주 40시간은 법정 209시간, 그 외는 (주 소정근로 + 주휴) × 4.345
    r.monthHours = Math.abs(weekly - RULES.fullWeekly) < 0.001
      ? RULES.fullMonthlyHours
      : Math.max(1, round1((weekly + r.holidayH) * RULES.weekFactor));

    r.weekBase = wage * weekly;             // 주 소정근로 임금
    r.holidayPay = wage * r.holidayH;       // 주휴수당 (주)
    r.weekTotal = r.weekBase + r.holidayPay;// 주급 합계
    r.monthlyPay = Math.round(wage * r.monthHours);       // 월급 (주휴 포함)
    r.yearlyPay = r.monthlyPay * 12;                      // 연봉 환산
    r.minMonthly = Math.round(RULES.hourly * r.monthHours); // 이 근무시간 기준 최저 월급
    r.gapHour = RULES.hourly - wage;        // 양수면 시급 부족
    r.gapMonth = r.minMonthly - r.monthlyPay; // 양수면 월 부족

    r.prevMonthly = Math.round(RULES.prevHourly * r.monthHours);
    r.riseMonth = r.minMonthly - r.prevMonthly; // 최저임금 인상분(이 근무시간 기준)

    if (monthly > 0) {
      r.hasMonthly = true;
      r.hourlyFromMonthly = monthly / r.monthHours;
      r.monthlyGap = r.minMonthly - monthly; // 양수면 월급 부족
    } else {
      r.hasMonthly = false;
    }

    r.hourlyOk = wage >= RULES.hourly;
    r.monthlyOk = !r.hasMonthly || monthly >= r.minMonthly;
    r.ok = r.hourlyOk && r.monthlyOk;
    return r;
  }

  /* ---------------------------------------------------------------- CSS */

  var CSS = (
    '#mw-tool{background:#fff;border:1px solid #d9e3f2;border-radius:16px;padding:16px;margin:14px 0 24px;font-size:15px;line-height:1.6;color:#16243a;font-family:inherit;max-width:100%;overflow-wrap:anywhere}' +
    '#mw-tool *{box-sizing:border-box}' +
    '#mw-tool .mw-head{background:linear-gradient(135deg,#153e8c 0%,#1e63c4 100%);color:#fff;border-radius:14px;padding:15px 17px;margin:0 0 14px}' +
    '#mw-tool .mw-badge{display:inline-block;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:700;line-height:1.5}' +
    '#mw-tool .mw-title{margin:8px 0 4px;font-size:21px;line-height:1.35;color:#fff;font-weight:800;letter-spacing:-.01em}' +
    '#mw-tool .mw-sub{margin:0;font-size:13px;color:#dbe9ff;line-height:1.65}' +
    '#mw-tool .mw-facts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 12px}' +
    '#mw-tool .mw-fact{display:flex;flex-direction:column;background:#f4f8ff;border:1px solid #d3e0f5;border-radius:12px;padding:10px 11px;min-width:0}' +
    '#mw-tool .mw-f-k{font-size:12px;font-weight:700;color:#425a7c;line-height:1.4}' +
    '#mw-tool .mw-f-v{font-size:20px;font-weight:800;color:#123a80;line-height:1.3;letter-spacing:-.02em;white-space:nowrap}' +
    '#mw-tool .mw-f-v small{font-size:12px;font-weight:700;margin-left:2px}' +
    '#mw-tool .mw-f-d{font-size:11px;color:#5c7393;line-height:1.45;margin-top:1px}' +
    '#mw-tool .mw-card{border:1px solid #d3e0f5;border-radius:14px;padding:13px;margin:0 0 11px;background:#fbfdff}' +
    '#mw-tool .mw-field{margin:0 0 12px}' +
    '#mw-tool .mw-field:last-of-type{margin-bottom:4px}' +
    '#mw-tool .mw-lab{display:flex;align-items:baseline;gap:6px;font-size:13.5px;font-weight:800;color:#1b3a66;margin:0 0 5px}' +
    '#mw-tool .mw-lab-r{font-size:11.5px;font-weight:600;color:#7d92ad}' +
    '#mw-tool .mw-in{display:flex;align-items:center;border:1px solid #c3d3ea;border-radius:10px;background:#fff;overflow:hidden;min-height:44px}' +
    '#mw-tool .mw-in:focus-within{border-color:#1e63c4;box-shadow:0 0 0 3px rgba(30,99,196,.13)}' +
    '#mw-tool .mw-in input{flex:1 1 auto;min-width:0;width:100%;border:0;outline:0;background:transparent;padding:10px 12px;font:inherit;font-size:16px;font-weight:700;color:#12233d}' +
    '#mw-tool .mw-in input::placeholder{color:#a5b6cc;font-weight:500}' +
    '#mw-tool .mw-unit{flex:0 0 auto;padding:0 12px 0 2px;font-size:13px;font-weight:700;color:#5c7393}' +
    '#mw-tool .mw-hint{margin:5px 0 0;font-size:12px;color:#63788f;line-height:1.55}' +
    '#mw-tool .mw-quick,#mw-tool .mw-chips{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0 0}' +
    '#mw-tool .mw-q{border:1px solid #c3d3ea;background:#fff;color:#1b4d9a;border-radius:999px;padding:6px 11px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;line-height:1.3}' +
    '#mw-tool .mw-q:active{background:#e8f0fd}' +
    '#mw-tool .mw-c{min-width:40px;border:1px solid #c3d3ea;background:#fff;color:#5c7393;border-radius:999px;padding:6px 11px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;line-height:1.3}' +
    '#mw-tool .mw-c.on{background:#153e8c;border-color:#153e8c;color:#fff}' +
    '#mw-tool .mw-tools{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 11px}' +
    '#mw-tool .mw-btn{border:1px solid #153e8c;background:#153e8c;color:#fff;border-radius:10px;padding:11px 13px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;flex:1 1 120px;line-height:1.3}' +
    '#mw-tool .mw-btn.ghost{background:#fff;color:#153e8c}' +
    '#mw-tool .mw-btn:active{opacity:.82}' +
    '#mw-tool .mw-verdict{border-radius:12px;padding:13px 15px;margin:0 0 11px;line-height:1.6}' +
    '#mw-tool .mw-verdict b{display:block;font-size:17px;font-weight:800;margin:0 0 3px}' +
    '#mw-tool .mw-verdict span{display:block;font-size:13.5px}' +
    '#mw-tool .mw-verdict.ok{background:#e9f9ef;border:1px solid #7dd3a0;color:#0c5131}' +
    '#mw-tool .mw-verdict.bad{background:#fff1ef;border:1px solid #f2a39a;color:#8f1d12}' +
    '#mw-tool .mw-verdict.wait{background:#f4f8ff;border:1px solid #d3e0f5;color:#425a7c}' +
    '#mw-tool .mw-res-h{font-size:15px;font-weight:800;color:#153e8c;margin:0 0 8px}' +
    '#mw-tool .mw-rows{display:flex;flex-direction:column}' +
    '#mw-tool .mw-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:8px 0;border-bottom:1px dashed #d8e3f2;font-size:13.5px;line-height:1.5}' +
    '#mw-tool .mw-row:last-child{border-bottom:0}' +
    '#mw-tool .mw-row .mw-rl{color:#425a7c;flex:1 1 auto;min-width:0}' +
    '#mw-tool .mw-row .mw-rv{font-weight:800;color:#12233d;text-align:right;white-space:nowrap;flex:0 0 auto}' +
    '#mw-tool .mw-row.big{background:#f4f8ff;border-bottom:0;border-radius:9px;padding:9px 10px;margin:4px 0}' +
    '#mw-tool .mw-row.big .mw-rl{font-weight:800;color:#153e8c}' +
    '#mw-tool .mw-row.big .mw-rv{font-size:17px;color:#153e8c}' +
    '#mw-tool .mw-row.neg .mw-rv{color:#b3311f}' +
    '#mw-tool .mw-row.pos .mw-rv{color:#0c7a43}' +
    '#mw-tool .mw-row small{display:block;font-weight:500;font-size:11.5px;color:#7d92ad;white-space:normal}' +
    '#mw-tool .mw-foot{margin:0;font-size:11.5px;color:#6d8199;line-height:1.6}' +
    '#mw-tool .mw-note{background:#fff8e8;border:1px solid #f0d79a;border-radius:10px;padding:10px 12px;font-size:12.5px;color:#6b4a07;line-height:1.65;margin:10px 0 0}' +
    '@media (max-width:560px){#mw-tool{padding:12px;border-radius:14px}' +
    '#mw-tool .mw-facts{grid-template-columns:repeat(2,minmax(0,1fr))}' +
    '#mw-tool .mw-f-v{font-size:18px}' +
    '#mw-tool .mw-title{font-size:19px}' +
    '#mw-tool .mw-row{font-size:13px}' +
    '#mw-tool .mw-btn{flex:1 1 100%}' +
    '#mw-tool .mw-q{font-size:11.5px;padding:6px 9px}' +
    '}'
  );

  /* ---------------------------------------------------------------- HTML */

  function hourChips() {
    var hs = [40, 35, 30, 25, 20, 15, 10], out = '', i;
    for (i = 0; i < hs.length; i++) {
      out += '<button type="button" class="mw-c" data-h="' + hs[i] + '">' + hs[i] + '시간</button>';
    }
    return out;
  }

  function buildHTML() {
    return '' +
      '<div class="mw-head">' +
        '<span class="mw-badge">' + RULES.year + '.1.1. ~ 12.31. 적용 · 고용노동부 고시 제2026-60호</span>' +
        '<div class="mw-title">' + RULES.year + ' 최저임금, 내 월급은 괜찮을까?</div>' +
        '<p class="mw-sub">시급과 1주 근무시간만 넣으면 최저임금 충족 여부·주휴수당·월급·연봉을 바로 계산해요. 입력한 값은 이 브라우저 안에서만 쓰이고 어디에도 전송되지 않아요.</p>' +
      '</div>' +

      '<div class="mw-facts">' +
        '<div class="mw-fact"><span class="mw-f-k">' + RULES.year + ' 최저 시급</span><span class="mw-f-v">10,700<small>원</small></span><span class="mw-f-d">2026년 10,320원보다 380원↑ (3.7%)</span></div>' +
        '<div class="mw-fact"><span class="mw-f-k">일급 (8시간)</span><span class="mw-f-v">85,600<small>원</small></span><span class="mw-f-d">하루 8시간 기준</span></div>' +
        '<div class="mw-fact"><span class="mw-f-k">월급 (209시간)</span><span class="mw-f-v">2,236,300<small>원</small></span><span class="mw-f-d">주 40시간 + 주휴 포함</span></div>' +
        '<div class="mw-fact"><span class="mw-f-k">연봉 환산</span><span class="mw-f-v">26,835,600<small>원</small></span><span class="mw-f-d">월급 × 12개월</span></div>' +
      '</div>' +

      '<div class="mw-card">' +
        '<div class="mw-field">' +
          '<label class="mw-lab" for="mw-wage">내 시급 <span class="mw-lab-r">세전</span></label>' +
          '<div class="mw-in"><input id="mw-wage" type="text" inputmode="numeric" autocomplete="off" value="10700" aria-label="내 시급(원)"><span class="mw-unit">원</span></div>' +
          '<div class="mw-quick">' +
            '<button type="button" class="mw-q" data-wage="10700">2027 최저시급 10,700원</button>' +
            '<button type="button" class="mw-q" data-wage="10320">2026 최저시급 10,320원</button>' +
          '</div>' +
        '</div>' +
        '<div class="mw-field">' +
          '<label class="mw-lab" for="mw-hours">1주 소정근로시간</label>' +
          '<div class="mw-in"><input id="mw-hours" type="text" inputmode="decimal" autocomplete="off" value="40" aria-label="1주 소정근로시간"><span class="mw-unit">시간</span></div>' +
          '<div class="mw-chips" id="mw-hourchips">' + hourChips() + '</div>' +
        '</div>' +
        '<div class="mw-field">' +
          '<label class="mw-lab" for="mw-monthly">받고 있는 월급 <span class="mw-lab-r">선택 · 세전</span></label>' +
          '<div class="mw-in"><input id="mw-monthly" type="text" inputmode="numeric" autocomplete="off" placeholder="예: 2200000" aria-label="받고 있는 월급(원)"><span class="mw-unit">원</span></div>' +
          '<p class="mw-hint">월급을 받고 있다면 넣어 보세요. 시급으로 환산해 최저임금과 비교해 드려요.</p>' +
        '</div>' +
        '<div class="mw-tools">' +
          '<button type="button" class="mw-btn ghost" id="mw-ex">예시 값</button>' +
          '<button type="button" class="mw-btn ghost" id="mw-re">초기화</button>' +
        '</div>' +
      '</div>' +

      '<div class="mw-verdict wait" id="mw-verdict" role="status" aria-live="polite"><b>—</b><span></span></div>' +

      '<div class="mw-card">' +
        '<div class="mw-res-h">계산 결과</div>' +
        '<div class="mw-rows" id="mw-rows"></div>' +
      '</div>' +

      '<div class="mw-tools">' +
        '<button type="button" class="mw-btn" id="mw-copy">요약 복사</button>' +
        '<button type="button" class="mw-btn" id="mw-save">TXT 저장</button>' +
      '</div>' +
      '<p class="mw-foot">금액은 모두 4대보험·소득세를 떼기 전 세전 기준이에요. 계산은 브라우저 안에서만 이루어지고, 페이지를 닫으면 남지 않아요.</p>';
  }

  /* ---------------------------------------------------------------- 렌더 */

  function init() {
    var root = document.getElementById(HOST_ID);
    if (!root || root.getAttribute('data-ready') === '1') return;
    root.setAttribute('data-ready', '1');
    root.innerHTML = '<style>' + CSS + '</style>' + buildHTML();

    var wageEl = $('#mw-wage', root);
    var hoursEl = $('#mw-hours', root);
    var monthlyEl = $('#mw-monthly', root);
    var verdictEl = $('#mw-verdict', root);
    var rowsEl = $('#mw-rows', root);
    var chipsWrap = $('#mw-hourchips', root);

    var lastText = '';

    function row(label, value, cls, sub) {
      return '<div class="mw-row' + (cls ? ' ' + cls : '') + '"><span class="mw-rl">' + label + '</span>' +
        '<span class="mw-rv">' + value + (sub ? '<small>' + sub + '</small>' : '') + '</span></div>';
    }

    function syncChips(h) {
      var cs = chipsWrap.querySelectorAll('.mw-c'), i;
      for (i = 0; i < cs.length; i++) cs[i].classList.toggle('on', parseFloat(cs[i].getAttribute('data-h')) === h);
    }

    function render() {
      var wage = toInt(wageEl.value);
      var weekly = toNum(hoursEl.value);
      var monthly = toInt(monthlyEl.value) || 0;
      var r = compute(wage, weekly, monthly);
      syncChips(weekly);

      if (!r.valid) {
        verdictEl.className = 'mw-verdict wait';
        verdictEl.innerHTML = '<b>시급과 근무시간을 입력해 주세요</b><span>1주 소정근로시간은 1시간 이상이어야 계산할 수 있어요.</span>';
        rowsEl.innerHTML = '<div class="mw-row"><span class="mw-rl">입력값을 채우면 결과가 여기에 나와요.</span><span class="mw-rv">—</span></div>';
        lastText = '';
        return;
      }

      /* 판정 */
      var vHtml, vCls;
      if (r.ok) {
        vCls = 'ok';
        if (r.wage === RULES.hourly) {
          vHtml = '<b>✅ 2027 최저임금 충족</b><span>내 시급 ' + won(r.wage) + '은 ' + RULES.year + '년 최저시급과 같아요. 이대로라면 최저임금 문제는 없어요.</span>';
        } else {
          vHtml = '<b>✅ 2027 최저임금 충족</b><span>내 시급 ' + won(r.wage) + '은 ' + RULES.year + '년 최저시급 ' + won(RULES.hourly) + '보다 시간당 ' + won(r.wage - RULES.hourly) + ' 높아요 (+' + pct(r.wage - RULES.hourly, RULES.hourly) + '%).</span>';
        }
        if (r.hasMonthly) {
          vHtml += '<span>받는 월급 ' + won(r.monthly) + '은 이 근무시간 기준 최저 월급 ' + won(r.minMonthly) + '보다 ' + won(r.monthly - r.minMonthly) + ' 많아요.</span>';
        }
      } else {
        vCls = 'bad';
        vHtml = '<b>⚠️ 2027 최저임금 미달</b>';
        if (!r.hourlyOk) {
          vHtml += '<span>시급이 ' + RULES.year + '년 최저시급 ' + won(RULES.hourly) + '보다 ' + won(r.gapHour) + ' 낮아요. 이 근무시간 기준으로 한 달에 ' + won(r.gapMonth) + ', 1년에 ' + won(r.gapMonth * 12) + ' 더 받아야 해요.</span>';
        }
        if (r.hasMonthly && !r.monthlyOk) {
          vHtml += '<span>받는 월급 ' + won(r.monthly) + '은 이 근무시간 기준 최저 월급 ' + won(r.minMonthly) + '보다 ' + won(r.monthlyGap) + ' 적어요 (월급 ÷ ' + r.monthHours + '시간 = 시급 ' + won(r.hourlyFromMonthly) + ').</span>';
        }
        vHtml += '<span>주휴수당은 최저임금에 넣어 계산하지 않아요. 시급 자체가 ' + won(RULES.hourly) + ' 이상이어야 해요.</span>';
      }
      verdictEl.className = 'mw-verdict ' + vCls;
      verdictEl.innerHTML = vHtml;

      /* 결과 표 */
      var rows = '';
      rows += row('주 소정근로 임금 <small>시급 × ' + weekly + '시간</small>', won(r.weekBase));
      if (r.holidayOk) {
        rows += row('주휴수당 <small>주 ' + (Math.round(r.holidayH * 100) / 100) + '시간분 · 주 15시간 이상</small>', won(r.holidayPay));
      } else {
        rows += row('주휴수당 <small>주 15시간 미만은 없어요</small>', '없음', 'neg');
      }
      rows += row('주급 합계 <small>주휴수당 포함</small>', won(r.weekTotal));
      rows += row('월 환산 기준시간', r.monthHours + '시간');
      rows += row('월급 <small>주휴 포함 · 세전</small>', won(r.monthlyPay), 'big');
      rows += row('연봉 환산 <small>월급 × 12개월</small>', won(r.yearlyPay));
      rows += row(RULES.year + ' 최저 월급 <small>이 근무시간 기준</small>', won(r.minMonthly));

      if (r.gapMonth > 0) {
        rows += row('최저임금과 차이 <small>한 달 기준</small>', '−' + won(r.gapMonth) + ' 부족', 'neg');
      } else if (r.gapMonth < 0) {
        rows += row('최저임금과 차이 <small>한 달 기준</small>', '+' + won(-r.gapMonth) + ' 여유', 'pos');
      } else {
        rows += row('최저임금과 차이 <small>한 달 기준</small>', '0원 · 딱 최저임금');
      }

      if (r.hasMonthly) {
        rows += row('받는 월급 → 시급 환산 <small>' + won(r.monthly) + ' ÷ ' + r.monthHours + '시간</small>', won(r.hourlyFromMonthly), r.monthlyOk ? 'pos' : 'neg');
        if (r.monthlyGap > 0) {
          rows += row('월급 기준 차이', '−' + won(r.monthlyGap) + ' 부족', 'neg');
        } else if (r.monthlyGap < 0) {
          rows += row('월급 기준 차이', '+' + won(-r.monthlyGap) + ' 여유', 'pos');
        } else {
          rows += row('월급 기준 차이', '0원 · 딱 최저임금');
        }
      }

      rows += '<div class="mw-note">같은 근무시간이면 ' + RULES.year + '년 최저임금 인상(' + won(RULES.hourly - RULES.prevHourly) + ' ↑)으로 한 달에 ' + won(r.riseMonth) + '이 더 늘어요. 2026년 기준 월급은 ' + won(r.prevMonthly) + '이었어요.</div>';
      rowsEl.innerHTML = rows;

      /* 복사용 텍스트 */
      var lines = [];
      lines.push('[' + RULES.year + ' 최저임금 계산 결과]');
      lines.push('· 내 시급: ' + won(r.wage) + ' (' + RULES.year + ' 최저시급 ' + won(RULES.hourly) + (r.gapHour > 0 ? ' · ' + won(r.gapHour) + ' 부족' : r.gapHour < 0 ? ' · ' + won(-r.gapHour) + ' 높음' : ' · 동일') + ')');
      lines.push('· 1주 소정근로시간: ' + weekly + '시간');
      lines.push('· 주휴수당: ' + (r.holidayOk ? won(r.holidayPay) + ' (주 ' + (Math.round(r.holidayH * 100) / 100) + '시간분)' : '없음 (주 15시간 미만)'));
      lines.push('· 주급 합계: ' + won(r.weekTotal));
      lines.push('· 월 환산 기준시간: ' + r.monthHours + '시간');
      lines.push('· 월급(주휴 포함): ' + won(r.monthlyPay));
      lines.push('· 연봉 환산: ' + won(r.yearlyPay));
      lines.push('· ' + RULES.year + ' 최저 월급(이 근무시간 기준): ' + won(r.minMonthly));
      lines.push('· 판정: ' + (r.ok ? '최저임금 충족' : '최저임금 미달' + (r.gapMonth > 0 ? ' — 월 ' + won(r.gapMonth) + ' 부족' : '') + (r.hasMonthly && r.monthlyGap > 0 ? ' (월급 기준 ' + won(r.monthlyGap) + ' 부족)' : '')));
      if (r.hasMonthly) lines.push('· 받는 월급: ' + won(r.monthly) + ' → 시급 환산 ' + won(r.hourlyFromMonthly));
      lines.push('— ' + BRAND + ' ' + RULES.year + ' 최저임금 계산기');
      lastText = lines.join('\n');
    }

    /* 이벤트 */
    wageEl.addEventListener('input', render);
    hoursEl.addEventListener('input', render);
    monthlyEl.addEventListener('input', render);

    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.getAttribute) return;
      var w = t.getAttribute('data-wage');
      if (w) { wageEl.value = w; render(); return; }
      var h = t.getAttribute('data-h');
      if (h) { hoursEl.value = h; render(); return; }
    });

    $('#mw-ex', root).addEventListener('click', function () {
      wageEl.value = '10000';
      hoursEl.value = '20';
      monthlyEl.value = '';
      render();
    });

    $('#mw-re', root).addEventListener('click', function () {
      wageEl.value = String(RULES.hourly);
      hoursEl.value = String(RULES.fullWeekly);
      monthlyEl.value = '';
      render();
    });

    $('#mw-copy', root).addEventListener('click', function () {
      var btn = this;
      if (!lastText) {
        var old0 = btn.textContent;
        btn.textContent = '먼저 시급·근무시간을 입력해 주세요';
        setTimeout(function () { btn.textContent = old0; }, 1800);
        return;
      }
      var old = btn.textContent;
      function done() {
        btn.textContent = '복사됨 ✓';
        setTimeout(function () { btn.textContent = old; }, 1800);
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = lastText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastText).then(done, fallback);
      } else {
        fallback();
      }
    });

    $('#mw-save', root).addEventListener('click', function () {
      if (!lastText) return;
      var name = '2027-minwage-summary.txt';
      try {
        var blob = new Blob(['\ufeff' + lastText], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
      } catch (e) {
        try {
          window.open('data:text/plain;charset=utf-8,' + encodeURIComponent(lastText), '_blank');
        } catch (e2) {}
      }
    });

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
