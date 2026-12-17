/*!
 * 착착도구 · 2026 연말정산 절세·공제 문턱 계산기
 * 2026년 귀속(2027년 1월 연말정산) · 12월 마감 대비
 * 경로: calc/yearend-tax-helper.js
 * ---------------------------------------------------------------------------
 * · 총급여와 올해 지출·납입액을 넣으면 아래 네 가지를 한 번에 계산합니다.
 *   1) 신용카드 등 소득공제 — 총급여 25% 문턱 통과 여부와 12월 체크카드 전환 효과
 *   2) 의료비 세액공제 — 총급여 3% 문턱 통과 여부와 공제 가능액
 *   3) 연금저축·IRP(합산 900만 원) — 12월 31일까지 추가 납입 시 절세액
 *   4) 고향사랑기부금(10만 원 전액·10~20만 원 44%) — 추가 기부 시 절세액
 *   → 총 예상 절세 요약 카드(요약 복사 / 이미지 저장)
 * · 입력값은 브라우저 안에서만 계산되며 서버로 전송·저장되지 않습니다.
 * · 본문에 <div id="yth-tool"></div> 를 넣고 이 스크립트를 불러오면 됩니다.
 * · 근거: 조세특례제한법 §126의2(신용카드 등 사용금액 소득공제),
 *         소득세법 §59의2(연금계좌 세액공제)·§59의4(의료비 세액공제),
 *         조세특례제한법 §58(고향사랑기부금), 2026년 귀속 기준.
 * · 매년 바뀌는 숫자(문턱·한도·공제율)는 아래 상수에 모아 두었습니다.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  var YEAR = 2026;
  var HOST_ID = 'yth-tool';

  /* ============================================================ 숫자·서식 */

  function num(v) {
    var n = parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    return isFinite(n) ? n : 0;
  }
  function won(n) {                        // 원 단위
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }
  function man(v) {                        // 만원 단위 → "1,234만 원"
    var n = Math.round(v * 10) / 10;
    return n.toLocaleString('ko-KR') + '만 원';
  }
  function manNum(v) {                     // 만원 단위 숫자만
    var n = Math.round(v * 10) / 10;
    return n.toLocaleString('ko-KR');
  }
  function pct(r) {
    var n = Math.round(r * 1000) / 10;
    return n.toLocaleString('ko-KR') + '%';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function todayText() {
    var d = new Date();
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '.' + mm + '.' + dd;
  }

  /* ======================================================= 2026년 귀속 상수 */

  var CARD = {
    thresholdRate: 0.25,                   // 총급여의 25%를 넘어야 소득공제 시작
    rate: { credit: 0.15, debit: 0.30, market: 0.40, transit: 0.40 },
    split: 7000,                           // 총급여 7,000만 원 기준 (만원)
    base: { low: 300, high: 250 },         // 기본 공제한도 (만원)
    childAdd: { low: 50, high: 25 },       // 자녀 1명당 기본한도 상향 (만원, 최대 2명)
    childMax: 2,
    extraLimit: { low: 300, high: 200 }    // 전통시장·대중교통 추가한도 (만원)
  };

  var MED = {
    thresholdRate: 0.03,                   // 총급여의 3%
    generalLimit: 700,                     // 일반 부양가족 연 700만 원 한도 (만원)
    rate: 0.15                             // 세액공제 15% (지방소득세 별도 10%)
  };

  var PENSION = {
    singleLimit: 600,                      // 연금저축 단독 한도 (만원)
    totalLimit: 900,                       // 연금저축+IRP 합산 한도 (만원)
    salaryCut: 5500,                       // 총급여 5,500만 원 이하 16.5% / 초과 13.2%
    rateLow: 0.165,
    rateHigh: 0.132
  };

  var HOME = {
    limit: 2000,                           // 개인 연간 한도 (만원)
    tier1: 10,                             // 10만 원 이하 100/110
    tier2: 20,                             // 10만~20만 원 40% (지방세 포함 44%)
    rateMid: 0.40,
    rateTop: 0.15,
    rateDisaster: 0.30,
    giftRate: 0.30,                        // 답례품 최대 30%
    localMult: 1.1                         // 지방소득세 10%
  };

  var LOCAL_MULT = 1.1;

  /* ============================================ 신용카드 등 소득공제 (만원) */

  function cardCompute(sal, kids, u) {
    sal = Math.max(0, sal);
    kids = Math.min(Math.max(kids | 0, 0), CARD.childMax);
    var low = sal <= CARD.split;
    var credit = Math.max(0, u.credit), debit = Math.max(0, u.debit);
    var market = Math.max(0, u.market), transit = Math.max(0, u.transit);
    var total = credit + debit + market + transit;
    var threshold = sal * CARD.thresholdRate;

    // 문턱(최저사용금액)은 공제율이 낮은 것부터 차감: 신용 → 체크·현금 → 전통시장 → 대중교통
    var rem = threshold;
    function take(v) { var t = Math.min(v, rem); rem -= t; return v - t; }
    var c = take(credit), d = take(debit), m = take(market), t = take(transit);

    var possible = c * CARD.rate.credit + d * CARD.rate.debit +
      m * CARD.rate.market + t * CARD.rate.transit;
    var baseLimit = (low ? CARD.base.low : CARD.base.high) +
      kids * (low ? CARD.childAdd.low : CARD.childAdd.high);
    var general = Math.min(possible, baseLimit);
    var over = Math.max(0, possible - baseLimit);
    var special = m * CARD.rate.market + t * CARD.rate.transit;
    var extraLimit = low ? CARD.extraLimit.low : CARD.extraLimit.high;
    var extra = Math.min(over, special, extraLimit);
    var deduction = general + extra;

    return {
      low: low, kids: kids, total: total, threshold: threshold,
      toThreshold: Math.max(0, threshold - total),
      overThreshold: Math.max(0, total - threshold),
      passed: total >= threshold && threshold > 0,
      after: { c: c, d: d, m: m, t: t },
      possible: possible, baseLimit: baseLimit, general: general,
      over: over, special: special, extraLimit: extraLimit, extra: extra,
      deduction: deduction, baseFull: possible >= baseLimit
    };
  }

  function cardWith(u, key, amt) {
    var n = { credit: u.credit, debit: u.debit, market: u.market, transit: u.transit };
    n[key] = (n[key] || 0) + Math.max(0, amt);
    return n;
  }

  /* ========================================================= 세금 근사(원) */

  var BRACKETS = [
    [14000000, 0.06, 0], [50000000, 0.15, 1260000], [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000], [300000000, 0.38, 19940000], [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000], [Infinity, 0.45, 65940000]
  ];

  function taxOn(base) {
    if (base <= 0) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (base <= BRACKETS[i][0]) return Math.max(0, base * BRACKETS[i][1] - BRACKETS[i][2]);
    }
    return 0;
  }
  function earnedIncomeDeduction(g) {
    var d;
    if (g <= 5000000) d = g * 0.7;
    else if (g <= 15000000) d = 3500000 + (g - 5000000) * 0.4;
    else if (g <= 45000000) d = 7500000 + (g - 15000000) * 0.15;
    else if (g <= 100000000) d = 12000000 + (g - 45000000) * 0.05;
    else d = 14750000 + (g - 100000000) * 0.02;
    return Math.min(d, 20000000);
  }
  function estTaxBase(grossWon) {
    return Math.max(0, grossWon - earnedIncomeDeduction(grossWon) - 1500000 - grossWon * 0.09);
  }
  // 소득공제 1원이 줄여 주는 세금(지방소득세 포함) — 총급여로 과세표준을 근사
  function deductionSaving(grossWon, deductionWon) {
    if (grossWon <= 0 || deductionWon <= 0) return 0;
    var base = estTaxBase(grossWon);
    return Math.max(0, Math.round((taxOn(base) - taxOn(Math.max(0, base - deductionWon))) * LOCAL_MULT));
  }

  /* ==================================================== 의료비 세액공제 (만원) */

  function medicalCompute(sal, general, special, refund) {
    var g = Math.max(0, general), s = Math.max(0, special), r = Math.max(0, refund);
    // 실손보험금·본인부담상한제 환급금은 일반 → 본인 순으로 차감
    var d1 = Math.min(g, r); g -= d1; r -= d1;
    var d2 = Math.min(s, r); s -= d2;
    var threshold = Math.max(0, sal) * MED.thresholdRate;
    var total = g + s;
    // 문턱 차감: 일반 부양가족 먼저 → 본인·65세 이상·6세 이하·장애인
    var r1 = Math.min(MED.generalLimit, Math.max(0, g - threshold));
    var carry = Math.max(0, threshold - g);
    var r2 = Math.max(0, s - carry);
    var credit = (r1 + r2) * MED.rate;             // 만원
    return {
      threshold: threshold, total: total, general: g, special: s,
      r1: r1, r2: r2, eligible: r1 + r2,
      credit: credit, creditLocal: credit * LOCAL_MULT,
      passed: total >= threshold && (r1 + r2) > 0,
      toThreshold: Math.max(0, threshold - total)
    };
  }

  /* ================================================ 연금저축·IRP (만원) */

  function pensionCompute(sal, pension, irp, add) {
    pension = Math.max(0, pension); irp = Math.max(0, irp); add = Math.max(0, add);
    var rate = sal > PENSION.salaryCut ? PENSION.rateHigh : PENSION.rateLow;
    var pUsed = Math.min(pension, PENSION.singleLimit);
    var iUsed = Math.min(irp, Math.max(0, PENSION.totalLimit - pUsed));
    var eligible = pUsed + iUsed;
    var room = Math.max(0, PENSION.totalLimit - eligible);
    var pRoom = Math.max(0, PENSION.singleLimit - pUsed);
    var addUse = Math.min(add, room);
    var overflow = Math.max(0, add - room);
    var pAdd = Math.min(addUse, pRoom);
    var iAdd = Math.max(0, addUse - pAdd);
    var saving = addUse * rate;                    // 만원 (지방소득세 포함 공제율)
    var fullSaving = room * rate;
    return {
      rate: rate, pUsed: pUsed, iUsed: iUsed, eligible: eligible,
      room: room, pRoom: pRoom, add: add, addUse: addUse, overflow: overflow,
      pAdd: pAdd, iAdd: iAdd, saving: saving, fullSaving: fullSaving,
      pensionOver: Math.max(0, pension - PENSION.singleLimit),
      irpOver: Math.max(0, irp - Math.max(0, PENSION.totalLimit - pUsed))
    };
  }

  /* ==================================================== 고향사랑기부금 (만원) */

  function homeCredit(amount, disaster) {
    var a = Math.max(0, Math.min(amount, HOME.limit));
    var over = Math.max(0, amount - HOME.limit);
    var t1 = Math.min(a, HOME.tier1);
    var t2 = Math.min(Math.max(a - HOME.tier1, 0), HOME.tier2 - HOME.tier1);
    var t3 = Math.max(a - HOME.tier2, 0);
    var tax = t1 * 100 / 110 + t2 * HOME.rateMid + t3 * (disaster ? HOME.rateDisaster : HOME.rateTop);
    var credit = tax * HOME.localMult;             // 만원 (지방소득세 포함)
    var gift = a * HOME.giftRate;
    return {
      amount: a, over: over, t1: t1, t2: t2, t3: t3,
      tax: tax, credit: credit, gift: gift,
      benefit: credit + gift
    };
  }

  /* ================================================================= CSS */

  var CSS = (
    '#yth-tool{background:#fff;border:1px solid #d9e9df;border-radius:16px;padding:16px;margin:14px 0 24px;font-size:15px;line-height:1.6;color:#14251f;font-family:inherit}' +
    '#yth-tool *{box-sizing:border-box}' +
    '#yth-tool .yth-head{background:linear-gradient(135deg,#0f5132 0%,#157a4a 100%);color:#fff;border-radius:14px;padding:15px 17px;margin:0 0 14px}' +
    '#yth-tool .yth-badge{display:inline-block;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:700}' +
    '#yth-tool .yth-title{margin:8px 0 4px;font-size:21px;line-height:1.35;color:#fff;font-weight:800;letter-spacing:-.01em}' +
    '#yth-tool .yth-sub{margin:0;font-size:13px;color:#d9f3e4;line-height:1.65}' +
    '#yth-tool .yth-clock{margin:9px 0 0;font-size:12.5px;color:#fff;background:rgba(0,0,0,.16);border-radius:9px;padding:7px 10px;line-height:1.55}' +
    '#yth-tool .yth-card{border:1px solid #d9e9df;border-radius:14px;padding:13px 13px 12px;margin:0 0 11px;background:#fbfefc}' +
    '#yth-tool .yth-sec-h{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:800;color:#0f5132;margin:0 0 3px}' +
    '#yth-tool .yth-sec-h .yth-step{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#0f5132;color:#fff;font-size:12.5px;font-weight:700;flex:0 0 auto}' +
    '#yth-tool .yth-lead{margin:0 0 9px;font-size:12.5px;color:#5b7769;line-height:1.6}' +
    '#yth-tool .yth-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px 10px}' +
    '#yth-tool .yth-field{display:flex;flex-direction:column;gap:4px;min-width:0}' +
    '#yth-tool .yth-field label{font-size:12px;font-weight:700;color:#315243;line-height:1.45}' +
    '#yth-tool .yth-field label small{font-weight:500;color:#7d9a8c}' +
    '#yth-tool .yth-in{display:flex;align-items:center;border:1px solid #c9e0d4;border-radius:10px;background:#fff;overflow:hidden;min-height:42px}' +
    '#yth-tool .yth-in:focus-within{border-color:#157a4a;box-shadow:0 0 0 3px rgba(21,122,74,.12)}' +
    '#yth-tool .yth-in input{flex:1 1 auto;min-width:0;width:100%;border:0;outline:0;background:transparent;padding:9px 10px;font:inherit;font-size:15.5px;font-weight:700;color:#132a20}' +
    '#yth-tool .yth-in input::placeholder{font-weight:400;color:#a7bdb1}' +
    '#yth-tool .yth-unit{flex:0 0 auto;padding:0 9px;font-size:11.5px;color:#6b897b;border-left:1px solid #e3efe8;line-height:40px;white-space:nowrap}' +
    '#yth-tool .yth-sel{width:100%;min-height:42px;border:1px solid #c9e0d4;border-radius:10px;background:#fff;padding:8px 9px;font:inherit;font-size:14px;font-weight:700;color:#132a20}' +
    '#yth-tool .yth-check{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#315243;margin:9px 0 0;cursor:pointer}' +
    '#yth-tool .yth-check input{width:17px;height:17px;margin:0}' +
    '#yth-tool .yth-quick{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0 0}' +
    '#yth-tool .yth-quick button{border:1px solid #c9e0d4;background:#fff;color:#157a4a;border-radius:999px;padding:5px 11px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}' +
    '#yth-tool .yth-quick button:active{background:#e6f5ec}' +
    '#yth-tool .yth-res{display:none;margin:12px 0 0}' +
    '#yth-tool .yth-res.on{display:block}' +
    '#yth-tool .yth-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:0 0 9px}' +
    '#yth-tool .yth-kpi{background:#fff;border:1px solid #d9e9df;border-radius:11px;padding:8px 9px;min-width:0}' +
    '#yth-tool .yth-kpi span{display:block;font-size:10.5px;color:#6b897b;font-weight:700;line-height:1.4}' +
    '#yth-tool .yth-kpi b{display:block;font-size:15px;color:#0f5132;margin-top:2px;line-height:1.35;word-break:keep-all}' +
    '#yth-tool .yth-kpi small{display:block;font-size:10.5px;color:#7d9a8c;margin-top:1px;line-height:1.4}' +
    '#yth-tool .yth-kpi.hi{background:#effaf3;border-color:#9fdcb8}' +
    '#yth-tool .yth-kpi.warn{background:#fff8ee;border-color:#fcd9a8}' +
    '#yth-tool .yth-kpi.warn b{color:#b45309}' +
    '#yth-tool .yth-bar{height:9px;background:#e8f2ec;border-radius:999px;overflow:hidden;margin:2px 0 8px}' +
    '#yth-tool .yth-bar i{display:block;height:100%;background:linear-gradient(90deg,#157a4a,#34a86b);border-radius:999px;transition:width .25s ease}' +
    '#yth-tool .yth-bar.over i{background:linear-gradient(90deg,#b45309,#f59e0b)}' +
    '#yth-tool .yth-lines{list-style:none;padding:0;margin:0 0 6px;font-size:12.5px;color:#2f4a3d}' +
    '#yth-tool .yth-lines li{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dashed #e3efe8;line-height:1.55}' +
    '#yth-tool .yth-lines li:last-child{border-bottom:0}' +
    '#yth-tool .yth-lines li span{min-width:0}' +
    '#yth-tool .yth-lines li b{flex:0 0 auto;text-align:right;white-space:nowrap}' +
    '#yth-tool .yth-lines li small{display:block;font-size:11px;color:#7d9a8c;font-weight:500}' +
    '#yth-tool .yth-good{background:#effaf3;border:1px solid #9fdcb8;border-radius:11px;padding:10px 12px;font-size:13px;color:#0f5132;line-height:1.65;margin:7px 0 0}' +
    '#yth-tool .yth-warn{background:#fff8ee;border:1px solid #fcd9a8;border-radius:11px;padding:10px 12px;font-size:13px;color:#8a4b08;line-height:1.65;margin:7px 0 0}' +
    '#yth-tool .yth-good b,#yth-tool .yth-warn b{font-weight:800}' +
    '#yth-tool .yth-note{font-size:11.5px;color:#6b897b;line-height:1.65;background:#f3faf6;border-radius:10px;padding:8px 10px;margin:8px 0 0}' +
    '#yth-tool .yth-summary{border:1px solid #a9d8bd;border-radius:16px;background:linear-gradient(180deg,#eefaf3 0%,#fff 70%);padding:15px 14px;margin:4px 0 0}' +
    '#yth-tool .yth-sum-head{font-size:17px;font-weight:800;color:#0f5132;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px}' +
    '#yth-tool .yth-sum-head small{font-size:11.5px;color:#6b897b;font-weight:600}' +
    '#yth-tool .yth-sum-total{margin:9px 0 9px;font-size:13px;color:#315243}' +
    '#yth-tool .yth-sum-total b{display:block;font-size:30px;line-height:1.2;color:#b45309;font-weight:800;letter-spacing:-.01em;margin-top:3px}' +
    '#yth-tool .yth-sum-list{list-style:none;padding:0;margin:0 0 4px;font-size:13px}' +
    '#yth-tool .yth-sum-list li{display:flex;justify-content:space-between;gap:10px;background:#fff;border:1px solid #d9e9df;border-radius:10px;padding:8px 10px;margin:0 0 6px;line-height:1.5}' +
    '#yth-tool .yth-sum-list li span{min-width:0}' +
    '#yth-tool .yth-sum-list li small{display:block;font-size:11px;color:#7d9a8c;margin-top:1px}' +
    '#yth-tool .yth-sum-list li b{flex:0 0 auto;white-space:nowrap;color:#0f5132}' +
    '#yth-tool .yth-actions{display:flex;flex-wrap:wrap;gap:7px;margin:11px 0 0}' +
    '#yth-tool .yth-btn{border:1px solid #0f5132;background:#0f5132;color:#fff;border-radius:10px;padding:10px 13px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;flex:1 1 auto}' +
    '#yth-tool .yth-btn.sub{background:#fff;color:#0f5132}' +
    '#yth-tool .yth-btn:active{opacity:.85}' +
    '#yth-tool .yth-foot{margin-top:12px;font-size:11px;color:#8aa79b;line-height:1.6}' +
    '#yth-tool .yth-msg{font-size:12.5px;color:#6b897b;background:#f3faf6;border-radius:10px;padding:10px 11px;line-height:1.6}' +
    '#yth-tool .yth-hidden{position:absolute;left:-9999px;top:0;width:1px;height:1px;opacity:0}' +
    '@media(max-width:600px){' +
      '#yth-tool{padding:12px;border-radius:14px}' +
      '#yth-tool .yth-title{font-size:18.5px}' +
      '#yth-tool .yth-grid{grid-template-columns:1fr}' +
      '#yth-tool .yth-kpis{grid-template-columns:1fr 1fr 1fr;gap:6px}' +
      '#yth-tool .yth-kpi b{font-size:13.5px}' +
      '#yth-tool .yth-sum-total b{font-size:26px}' +
      '#yth-tool .yth-btn{flex:1 1 100%}' +
    '}'
  );

  /* ================================================================= HTML */

  function field(id, label, unit, ph, extra) {
    return '<div class="yth-field"><label for="' + id + '">' + label + '</label>' +
      '<div class="yth-in"><input id="' + id + '" type="number" inputmode="decimal" min="0" step="' + (extra || '10') + '" placeholder="' + (ph || '') + '" aria-label="' + esc(label.replace(/<[^>]+>/g, '')) + '" />' +
      '<span class="yth-unit">' + unit + '</span></div></div>';
  }

  var HTML =
    '<style>' + CSS + '</style>' +
    '<div class="yth-head">' +
      '<span class="yth-badge">' + YEAR + '년 귀속 · 12월 마감 대비</span>' +
      '<div class="yth-title">2026 연말정산 절세·공제 문턱 계산기</div>' +
      '<p class="yth-sub">총급여와 올해 쓴 돈만 넣으면 신용카드 25%·의료비 3% 문턱 통과 여부와, 12월에 더 넣을 수 있는 연금·기부 절세액을 한 번에 확인합니다.</p>' +
      '<p class="yth-clock">⏰ <b>12월 18일</b> 홈택스 연말정산 미리보기 마감 · <b>12월 31일</b> 연금저축·IRP·고향사랑기부금 한도 마감</p>' +
    '</div>' +

    /* ---------------- 1. 기본 정보 ---------------- */
    '<section class="yth-card">' +
      '<div class="yth-sec-h"><span class="yth-step">1</span> 기본 정보</div>' +
      '<p class="yth-lead">금액은 모두 <b>만 원</b> 단위입니다. 총급여는 연봉에서 식대 등 비과세 소득을 뺀 금액이에요.</p>' +
      '<div class="yth-grid">' +
        field('yth-sal', '총급여 <small>(연봉 − 비과세)</small>', '만 원', '예: 4800', '100') +
        '<div class="yth-field"><label for="yth-kids">자녀 수 <small>(기본공제 대상 · 카드 한도 상향)</small></label>' +
          '<select class="yth-sel" id="yth-kids"><option value="0">0명</option><option value="1">1명</option><option value="2">2명 이상</option></select></div>' +
      '</div>' +
    '</section>' +

    /* ---------------- 2. 신용카드 ---------------- */
    '<section class="yth-card">' +
      '<div class="yth-sec-h"><span class="yth-step">2</span> 신용카드·체크카드 — 총급여 25% 문턱</div>' +
      '<p class="yth-lead">올해 카드·현금영수증 사용액입니다. 25% 문턱을 넘은 금액부터 소득공제가 시작돼요.</p>' +
      '<div class="yth-grid">' +
        field('yth-credit', '신용카드 사용액', '만 원', '예: 900', '10') +
        field('yth-debit', '체크카드·현금영수증 사용액', '만 원', '예: 300', '10') +
        field('yth-market', '전통시장 사용액 <small>(공제율 40%)</small>', '만 원', '예: 60', '10') +
        field('yth-transit', '대중교통 사용액 <small>(공제율 40%)</small>', '만 원', '예: 40', '10') +
        field('yth-decspend', '12월 남은 지출 <small>(체크카드로 낼 금액)</small>', '만 원', '예: 100', '10') +
      '</div>' +
      '<div class="yth-res" id="yth-card-res"></div>' +
    '</section>' +

    /* ---------------- 3. 의료비 ---------------- */
    '<section class="yth-card">' +
      '<div class="yth-sec-h"><span class="yth-step">3</span> 의료비 — 총급여 3% 문턱</div>' +
      '<p class="yth-lead">실손보험금을 빼고, 총급여의 3%를 넘는 의료비부터 세액공제(15%)가 적용돼요.</p>' +
      '<div class="yth-grid">' +
        field('yth-medg', '일반 부양가족 의료비 <small>(연 700만 원 한도)</small>', '만 원', '예: 300', '10') +
        field('yth-meds', '본인·65세↑·6세↓·장애인 의료비 <small>(한도 없음)</small>', '만 원', '예: 100', '10') +
        field('yth-medd', '실손보험금·환급금 <small>(받은 금액)</small>', '만 원', '예: 20', '10') +
      '</div>' +
      '<div class="yth-res" id="yth-med-res"></div>' +
    '</section>' +

    /* ---------------- 4. 연금·고향사랑 ---------------- */
    '<section class="yth-card">' +
      '<div class="yth-sec-h"><span class="yth-step">4</span> 연금저축·IRP — 12월 31일 마감</div>' +
      '<p class="yth-lead">연금저축 단독 600만 원, IRP까지 합산 900만 원까지 세액공제(총급여 5,500만 원 이하 16.5% / 초과 13.2%)됩니다.</p>' +
      '<div class="yth-grid">' +
        field('yth-pension', '연금저축 올해 납입액 <small>(단독 600만 원)</small>', '만 원', '예: 300', '10') +
        field('yth-irp', 'IRP·DC형 올해 납입액 <small>(합산 900만 원)</small>', '만 원', '예: 100', '10') +
        field('yth-pensionadd', '12월 추가 납입액', '만 원', '예: 200', '10') +
      '</div>' +
      '<div class="yth-quick"><button type="button" data-act="fill-pension">남은 한도 전부 채우기</button><button type="button" data-act="fill-pension-100">+100만</button></div>' +
      '<div class="yth-res" id="yth-pen-res"></div>' +
      '<div class="yth-sec-h" style="margin-top:16px"><span class="yth-step">5</span> 고향사랑기부금 — 12월 31일 마감</div>' +
      '<p class="yth-lead">10만 원까지는 전액(지방세 포함 110%), 10만~20만 원 구간은 44%, 20만 원 초과는 16.5%가 세액공제됩니다.</p>' +
      '<div class="yth-grid">' +
        field('yth-home', '올해 누적 기부액', '만 원', '예: 10', '1') +
        field('yth-homeadd', '12월 추가 기부액', '만 원', '예: 10', '1') +
      '</div>' +
      '<label class="yth-check"><input type="checkbox" id="yth-disaster" /> 특별재난지역에 기부 (20만 원 초과분 30% 적용)</label>' +
      '<div class="yth-quick"><button type="button" data-act="home-10">10만까지 채우기</button><button type="button" data-act="home-20">20만까지 채우기</button></div>' +
      '<div class="yth-res" id="yth-home-res"></div>' +
    '</section>' +

    /* ---------------- 5. 요약 ---------------- */
    '<section class="yth-summary" id="yth-summary">' +
      '<div class="yth-sum-head">총 예상 절세 요약 <small id="yth-sum-date"></small></div>' +
      '<div class="yth-sum-total">올해 챙길 수 있는 세금, 약<b id="yth-sum-total">0원</b></div>' +
      '<ul class="yth-sum-list" id="yth-sum-list"></ul>' +
      '<div class="yth-actions">' +
        '<button type="button" class="yth-btn" id="yth-copy">요약 복사</button>' +
        '<button type="button" class="yth-btn sub" id="yth-save">이미지로 저장</button>' +
        '<button type="button" class="yth-btn sub" id="yth-example">예시 값</button>' +
        '<button type="button" class="yth-btn sub" id="yth-reset">비우기</button>' +
      '</div>' +
      '<div class="yth-note">🔒 입력한 급여·지출·납입액은 <b>서버로 전송되지 않아요.</b> 모든 계산은 지금 보고 계신 브라우저 안에서만 이루어지고, 창을 닫으면 기록이 남지 않습니다. 결과는 ' + YEAR + '년 귀속 세법 기준 <b>모의 계산</b>이며, 최종 금액은 홈택스 연말정산 간소화 자료와 회사 정산 결과로 확인하세요.</div>' +
      '<div class="yth-foot">대략 계산이에요 · 착착도구 · 무료 생활 도구</div>' +
    '</section>' +
    '<canvas id="yth-canvas" class="yth-hidden" width="1080" height="1420" aria-hidden="true"></canvas>';

  /* ============================================================ 계산·렌더 */

  function readState() {
    var sal = Math.max(0, num($('#yth-sal').value));
    var kids = num($('#yth-kids').value);
    var cardU = {
      credit: Math.max(0, num($('#yth-credit').value)),
      debit: Math.max(0, num($('#yth-debit').value)),
      market: Math.max(0, num($('#yth-market').value)),
      transit: Math.max(0, num($('#yth-transit').value))
    };
    var dec = Math.max(0, num($('#yth-decspend').value));
    var med = {
      general: Math.max(0, num($('#yth-medg').value)),
      special: Math.max(0, num($('#yth-meds').value)),
      refund: Math.max(0, num($('#yth-medd').value))
    };
    var pen = {
      pension: Math.max(0, num($('#yth-pension').value)),
      irp: Math.max(0, num($('#yth-irp').value)),
      add: Math.max(0, num($('#yth-pensionadd').value))
    };
    var home = {
      amount: Math.max(0, num($('#yth-home').value)),
      add: Math.max(0, num($('#yth-homeadd').value)),
      disaster: !!($('#yth-disaster') && $('#yth-disaster').checked)
    };
    return { sal: sal, kids: kids, cardU: cardU, dec: dec, med: med, pen: pen, home: home };
  }

  function computeAll(st) {
    var card = cardCompute(st.sal, st.kids, st.cardU);
    var cardDebit = cardCompute(st.sal, st.kids, cardWith(st.cardU, 'debit', st.dec));
    var cardCredit = cardCompute(st.sal, st.kids, cardWith(st.cardU, 'credit', st.dec));
    var med = medicalCompute(st.sal, st.med.general, st.med.special, st.med.refund);
    var pen = pensionCompute(st.sal, st.pen.pension, st.pen.irp, st.pen.add);
    var homeNow = homeCredit(st.home.amount, st.home.disaster);
    var homeAfter = homeCredit(st.home.amount + st.home.add, st.home.disaster);
    var homeDelta = homeAfter.credit - homeNow.credit;

    var grossWon = st.sal * 10000;
    var cardSave = deductionSaving(grossWon, cardDebit.deduction * 10000);
    var medSave = med.creditLocal * 10000;
    var penSave = pen.saving * 10000;
    var homeSave = homeDelta * 10000;
    var totalSave = cardSave + medSave + penSave + homeSave;

    return {
      card: card, cardDebit: cardDebit, cardCredit: cardCredit,
      cardExtraDebit: Math.max(0, cardDebit.deduction - card.deduction),
      cardExtraCredit: Math.max(0, cardCredit.deduction - card.deduction),
      med: med, pen: pen, homeNow: homeNow, homeAfter: homeAfter, homeDelta: homeDelta,
      cardSave: cardSave, medSave: medSave, penSave: penSave, homeSave: homeSave,
      totalSave: totalSave
    };
  }

  /* ------------------------------------------------ 신용카드 결과 렌더 */

  function renderCard(st, r) {
    var c = r.card;
    if (st.sal <= 0) return '<div class="yth-msg">총급여를 먼저 입력해 주세요. 총급여의 25%가 카드 소득공제 문턱이 됩니다.</div>';
    var barPct = c.threshold > 0 ? Math.min(100, Math.round(c.total / c.threshold * 100)) : 0;
    var html = '';
    var passKpi = c.passed
      ? '<div class="yth-kpi hi"><span>25% 문턱</span><b>통과 ✓</b><small>문턱 초과 ' + man(c.overThreshold) + '</small></div>'
      : '<div class="yth-kpi warn"><span>25% 문턱</span><b>미달</b><small>문턱까지 ' + man(c.toThreshold) + '</small></div>';
    html += '<div class="yth-kpis">' +
      '<div class="yth-kpi"><span>총급여 25% 문턱</span><b>' + man(c.threshold) + '</b><small>사용 합계 ' + man(c.total) + '</small></div>' +
      passKpi +
      '<div class="yth-kpi ' + (c.deduction > 0 ? 'hi' : '') + '"><span>예상 소득공제</span><b>' + man(c.deduction) + '</b><small>기본한도 ' + man(c.baseLimit) + '</small></div>' +
      '</div>';
    html += '<div class="yth-bar' + (c.passed ? ' over' : '') + '"><i style="width:' + barPct + '%"></i></div>';

    html += '<ul class="yth-lines">' +
      '<li><span>신용카드 사용분<small>15% · 문턱 차감 후 ' + man(c.after.c) + '</small></span><b>' + man(st.cardU.credit) + '</b></li>' +
      '<li><span>체크카드·현금영수증<small>30% · 문턱 차감 후 ' + man(c.after.d) + '</small></span><b>' + man(st.cardU.debit) + '</b></li>' +
      '<li><span>전통시장 <small>40% · 문턱 차감 후 ' + man(c.after.m) + '</small></span><b>' + man(st.cardU.market) + '</b></li>' +
      '<li><span>대중교통 <small>40% · 문턱 차감 후 ' + man(c.after.t) + '</small></span><b>' + man(st.cardU.transit) + '</b></li>' +
      '<li><span>기본한도' + (st.kids > 0 ? ' <small>자녀 ' + Math.min(st.kids, 2) + '명 반영</small>' : '') + '</span><b>' + man(c.baseLimit) + '</b></li>' +
      '<li><span>한도 초과 추가공제 <small>전통시장·대중교통 · 한도 ' + man(c.extraLimit) + '</small></span><b>' + man(c.extra) + '</b></li>' +
      '<li><span>예상 세금 절감 <small>총급여 기준 근사</small></span><b>' + won(deductionSaving(st.sal * 10000, r.cardDebit.deduction * 10000)) + '</b></li>' +
      '</ul>';

    if (!c.passed && c.total > 0) {
      html += '<div class="yth-warn">⚠️ 아직 <b>총급여 25% 문턱</b>을 넘지 못했습니다. <b>' + man(c.toThreshold) + '</b>을 더 쓰면 그때부터 소득공제가 시작돼요. 같은 돈이면 공제율이 높은 <b>체크카드·현금영수증(30%)</b>이 유리합니다.</div>';
    } else if (c.baseFull) {
      html += '<div class="yth-good">✅ 기본한도(' + man(c.baseLimit) + ')을 모두 채웠어요.' + (c.extra < c.extraLimit ? ' 전통시장·대중교통 추가한도(' + man(c.extraLimit) + ')는 아직 ' + man(c.extraLimit - c.extra) + ' 남아 있어요.' : ' 추가한도까지 꽉 채웠습니다.') + '</div>';
    }

    if (st.dec > 0) {
      var dExtra = r.cardExtraDebit, cExtra = r.cardExtraCredit;
      var diff = dExtra - cExtra;
      if (st.sal > 0 && dExtra > 0) {
        var cmp = diff > 0
          ? ' → <b>체크카드가 ' + man(diff) + ' 더 유리</b>합니다.'
          : (diff < 0
            ? ' → 이 경우엔 <b>신용카드가 ' + man(-diff) + ' 더 유리</b>해요.'
            : ' → 이 경우엔 <b>두 결제수단의 공제액이 같아요</b>(문턱을 채우는 구간이라 차이가 없어요).');
        html += '<div class="yth-good">💳 12월에 <b>체크카드로 ' + man(st.dec) + '</b>을 더 쓰면 소득공제가 <b>+' + man(dExtra) + '</b> 늘어요. 같은 돈을 신용카드로 쓰면 +' + man(cExtra) + cmp + ' (세금 절감 약 ' + won(deductionSaving(st.sal * 10000, dExtra * 10000)) + ')</div>';
      } else {
        html += '<div class="yth-warn">12월에 ' + man(st.dec) + '을 더 써도 <b>공제 한도가 이미 차 있어</b> 소득공제는 늘지 않아요. 한도 밖 지출은 다른 절세 항목(연금·의료비·기부)으로 돌리는 편이 낫습니다.</div>';
      }
    }

    html += '<div class="yth-note">신용카드 등 사용금액 소득공제는 <b>소득에서 빼주는</b> 제도라, 실제 줄어드는 세금은 과세표준·세율에 따라 달라집니다. 위 ‘세금 절감’은 총급여로 추정한 근사치예요. 문화체육 사용분(30%)은 총급여 7,000만 원 이하만 적용됩니다.</div>';
    return html;
  }

  /* -------------------------------------------------- 의료비 결과 렌더 */

  function renderMed(st, r) {
    var m = r.med;
    if (st.sal <= 0) return '<div class="yth-msg">총급여를 먼저 입력해 주세요. 총급여의 3%가 의료비 세액공제 문턱이 됩니다.</div>';
    var barPct = m.threshold > 0 ? Math.min(100, Math.round(m.total / m.threshold * 100)) : 100;
    var html = '';
    html += '<div class="yth-kpis">' +
      '<div class="yth-kpi"><span>총급여 3% 문턱</span><b>' + man(m.threshold) + '</b><small>' + (m.passed ? '문턱 초과 ' + man(Math.max(0, m.total - m.threshold)) : '남은 ' + man(m.toThreshold)) + '</small></div>' +
      (m.passed
        ? '<div class="yth-kpi hi"><span>문턱</span><b>통과 ✓</b><small>공제 대상 ' + man(m.eligible) + '</small></div>'
        : '<div class="yth-kpi warn"><span>문턱</span><b>미달</b><small>아직 ' + man(m.toThreshold) + ' 남음</small></div>') +
      '<div class="yth-kpi ' + (m.passed ? 'hi' : '') + '"><span>의료비 세액공제</span><b>' + won(m.creditLocal * 10000) + '</b><small>지방세 포함</small></div>' +
      '</div>';
    html += '<div class="yth-bar' + (m.passed ? ' over' : '') + '"><i style="width:' + barPct + '%"></i></div>';
    html += '<ul class="yth-lines">' +
      '<li><span>의료비 지출 합계 <small>실손보험금 차감 후</small></span><b>' + man(m.total) + '</b></li>' +
      '<li><span>일반 부양가족 공제 대상 <small>연 700만 원 한도</small></span><b>' + man(m.r1) + '</b></li>' +
      '<li><span>본인·65세↑·6세↓·장애인 공제 대상 <small>한도 없음</small></span><b>' + man(m.r2) + '</b></li>' +
      '<li><span>세액공제 15% <small>지방소득세 10% 포함</small></span><b>' + won(m.creditLocal * 10000) + '</b></li>' +
      '</ul>';
    if (!m.passed) {
      html += '<div class="yth-warn">⚠️ 의료비 지출 합계가 <b>총급여 3% 문턱(' + man(m.threshold) + ')</b>을 넘어야 세액공제가 시작됩니다. 아직 <b>' + man(m.toThreshold) + '</b> 남았어요. 12월에 안경·콘택트렌즈(1인당 50만 원 한도), 산후조리원(출산 1회당 200만 원 한도) 지출도 의료비에 포함할 수 있습니다.</div>';
    } else {
      html += '<div class="yth-good">✅ 문턱을 넘어 <b>' + man(m.eligible) + '</b>이 공제 대상입니다. 공제율 15%를 적용하면 지방소득세 포함 <b>' + won(m.creditLocal * 10000) + '</b>을 돌려받아요.</div>';
    }
    html += '<div class="yth-note">의료비 세액공제는 소득세에서 직접 빼주는 제도라, 낼 세금이 없으면 공제되지 않습니다. 문턱 차감은 <b>일반 부양가족 → 본인·65세 이상·6세 이하·장애인</b> 순서로 적용했어요.</div>';
    return html;
  }

  /* -------------------------------------------------- 연금 결과 렌더 */

  function renderPension(st, r) {
    var p = r.pen;
    if (st.sal <= 0) return '<div class="yth-msg">총급여를 먼저 입력해 주세요. 총급여 5,500만 원을 기준으로 공제율(16.5% / 13.2%)이 정해집니다.</div>';
    var barPct = Math.min(100, Math.round(p.eligible / PENSION.totalLimit * 100));
    var html = '';
    html += '<div class="yth-kpis">' +
      '<div class="yth-kpi"><span>남은 합산 한도</span><b>' + man(p.room) + '</b><small>합산 900만 · 인정 ' + man(p.eligible) + '</small></div>' +
      '<div class="yth-kpi ' + (p.addUse > 0 ? 'hi' : '') + '"><span>12월 추가 인정액</span><b>' + man(p.addUse) + '</b><small>공제율 ' + pct(p.rate) + '</small></div>' +
      '<div class="yth-kpi ' + (p.saving > 0 ? 'hi' : '') + '"><span>추가 절세액</span><b>' + won(p.saving * 10000) + '</b><small>지방세 포함</small></div>' +
      '</div>';
    html += '<div class="yth-bar' + (p.room <= 0 ? ' over' : '') + '"><i style="width:' + barPct + '%"></i></div>';
    html += '<ul class="yth-lines">' +
      '<li><span>연금저축 납입 <small>단독 한도 600만 원 · 인정 ' + man(p.pUsed) + '</small></span><b>' + man(st.pen.pension) + '</b></li>' +
      '<li><span>IRP·DC형 납입 <small>합산 900만 원 한도 · 인정 ' + man(p.iUsed) + '</small></span><b>' + man(st.pen.irp) + '</b></li>' +
      '<li><span>지금까지 인정액</span><b>' + man(p.eligible) + ' / 900만 원</b></li>' +
      '<li><span>12월 추가 납입 배분 <small>' + (p.pAdd > 0 ? '연금저축 ' + man(p.pAdd) : '') + (p.pAdd > 0 && p.iAdd > 0 ? ' · ' : '') + (p.iAdd > 0 ? 'IRP ' + man(p.iAdd) : '') + (p.addUse === 0 ? '인정되지 않음' : '') + '</small></span><b>' + man(p.addUse) + '</b></li>' +
      '<li><span>남은 한도 끝까지 채우면</span><b>' + won(p.fullSaving * 10000) + '</b></li>' +
      '</ul>';
    if (p.room <= 0) {
      html += '<div class="yth-good">✅ 합산 한도 900만 원을 이미 채웠어요. 더 넣은 금액은 올해 세액공제 대상이 아닙니다.</div>';
    } else if (p.addUse > 0) {
      html += '<div class="yth-good">💰 12월 31일까지 <b>' + man(p.addUse) + '</b>을 더 넣으면 세액공제 <b>' + won(p.saving * 10000) + '</b>을 돌려받아요. 남은 한도(' + man(p.room) + ')을 끝까지 채우면 ' + won(p.fullSaving * 10000) + '입니다.</div>';
    }
    if (p.overflow > 0) {
      html += '<div class="yth-warn">입력한 추가 납입액 중 <b>' + man(p.overflow) + '</b>은 한도를 넘어 공제되지 않습니다.</div>';
    }
    if (p.pensionOver > 0) {
      html += '<div class="yth-warn">연금저축 단독 한도 600만 원을 넘은 <b>' + man(p.pensionOver) + '</b>은 IRP로 옮기면 합산 900만 원 한도 안에서 공제받을 수 있어요.</div>';
    }
    html += '<div class="yth-note">12월 31일까지 입금된 금액이 올해분입니다. 연금계좌를 5년 안에 중도 해지하면 받은 세액공제에 기타소득세 16.5%가 붙으니, 당장 쓸 돈은 넣지 마세요.</div>';
    return html;
  }

  /* -------------------------------------------------- 고향사랑 결과 렌더 */

  function renderHome(st, r) {
    var h = r.homeNow, a = r.homeAfter, delta = r.homeDelta;
    var totalAmt = st.home.amount + st.home.add;
    var html = '';
    html += '<div class="yth-kpis">' +
      '<div class="yth-kpi"><span>올해 기부 합계</span><b>' + man(totalAmt) + '</b><small>누적 ' + man(st.home.amount) + ' + 12월 ' + man(st.home.add) + '</small></div>' +
      '<div class="yth-kpi hi"><span>세액공제 (지방세 포함)</span><b>' + won(a.credit * 10000) + '</b><small>답례품 최대 ' + man(a.gift) + '</small></div>' +
      '<div class="yth-kpi ' + (delta > 0 ? 'hi' : '') + '"><span>12월 추가 절세</span><b>' + won(delta * 10000) + '</b><small>' + (st.home.add > 0 ? '추가 기부 ' + man(st.home.add) : '추가 기부 없음') + '</small></div>' +
      '</div>';
    html += '<ul class="yth-lines">' +
      '<li><span>10만 원 이하 <small>전액 공제 (지방세 포함 110%)</small></span><b>' + man(a.t1) + '</b></li>' +
      '<li><span>10만~20만 원 구간 <small>40% (지방세 포함 44%)</small></span><b>' + man(a.t2) + '</b></li>' +
      '<li><span>20만 원 초과 <small>' + (st.home.disaster ? '특별재난지역 30% (33%)' : '15% (16.5%)') + '</small></span><b>' + man(a.t3) + '</b></li>' +
      '<li><span>답례품 <small>기부액의 최대 30%</small></span><b>' + man(a.gift) + '</b></li>' +
      '<li><span>체감 혜택 <small>세액공제 + 답례품</small></span><b>' + won(a.benefit * 10000) + '</b></li>' +
      '</ul>';
    if (delta > 0) {
      html += '<div class="yth-good">🎁 12월에 <b>' + man(st.home.add) + '</b>을 더 기부하면 세액공제가 <b>+' + won(delta * 10000) + '</b> 늘어요. 12월 31일까지, 주민등록지가 아닌 다른 지자체에 기부해야 합니다.</div>';
    } else if (st.home.add > 0) {
      html += '<div class="yth-warn">추가 기부액이 계산에 반영되지 않았습니다. 금액을 확인해 주세요. (개인 연간 한도 2,000만 원)</div>';
    }
    if (st.home.amount < HOME.tier1 && st.home.add === 0) {
      html += '<div class="yth-note">아직 10만 원을 채우지 않았어요. 10만 원까지는 전액(지방세 포함) 돌려받으니, 낼 세금이 있다면 10만 원부터 채우는 것이 가장 남는 선택입니다.</div>';
    }
    if (totalAmt > HOME.limit) {
      html += '<div class="yth-warn">개인 연간 기부 한도 2,000만 원을 넘은 <b>' + man(totalAmt - HOME.limit) + '</b>은 공제되지 않습니다.</div>';
    }
    html += '<div class="yth-note">고향사랑기부금 세액공제는 <b>기부한 본인만</b> 받을 수 있고 이월공제가 없습니다. 결정세액이 0원이면 공제 효과가 없어요.</div>';
    return html;
  }

  /* -------------------------------------------------- 요약 렌더 */

  function summaryRows(st, r) {
    return [
      {
        label: '신용카드·체크카드 소득공제',
        sub: '예상 소득공제 ' + man(r.cardDebit.deduction) + (st.dec > 0 ? ' · 12월 체크카드 포함' : ''),
        amount: r.cardSave
      },
      {
        label: '의료비 세액공제',
        sub: r.med.passed ? '공제 대상 ' + man(r.med.eligible) + ' · 15%' : '문턱 미달 (공제 없음)',
        amount: r.medSave
      },
      {
        label: '연금저축·IRP 12월 추가 납입',
        sub: r.pen.addUse > 0 ? '추가 인정 ' + man(r.pen.addUse) + ' · 공제율 ' + pct(r.pen.rate) : '추가 납입 없음',
        amount: r.penSave
      },
      {
        label: '고향사랑기부금 12월 추가 기부',
        sub: st.home.add > 0 ? '추가 기부 ' + man(st.home.add) + ' · 세액공제 증가분' : '추가 기부 없음',
        amount: r.homeSave
      }
    ];
  }

  function renderSummary(st, r) {
    $('#yth-sum-date').textContent = todayText() + ' 기준 · 총급여 ' + (st.sal > 0 ? manNum(st.sal) + '만 원' : '미입력');
    $('#yth-sum-total').textContent = won(r.totalSave);
    var rows = summaryRows(st, r);
    var html = '';
    rows.forEach(function (row) {
      html += '<li><span>' + row.label + '<small>' + row.sub + '</small></span><b>' + won(row.amount) + '</b></li>';
    });
    $('#yth-sum-list').innerHTML = html;
  }

  /* -------------------------------------------------- 복사·이미지 */

  function summaryText(st, r) {
    var rows = summaryRows(st, r);
    var lines = [];
    lines.push('[' + YEAR + ' 연말정산 절세·공제 요약]');
    lines.push('총급여 ' + (st.sal > 0 ? manNum(st.sal) + '만 원' : '미입력') + ' 기준 · ' + todayText());
    rows.forEach(function (row) {
      lines.push('· ' + row.label + ': ' + won(row.amount) + ' (' + row.sub + ')');
    });
    lines.push('총 예상 절세: ' + won(r.totalSave));
    lines.push('※ 모의 계산 · 입력값은 브라우저에서만 처리 · 착착도구');
    return lines.join('\n');
  }

  function roundRect(ctx, x, y, w, h, rad) {
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawSummary(st, r) {
    var cv = $('#yth-canvas');
    if (!cv || !cv.getContext) return null;
    var W = 1080, H = 1420;
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var FAM = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

    // 배경
    ctx.fillStyle = '#f2faf6';
    ctx.fillRect(0, 0, W, H);

    // 상단 헤더
    var grad = ctx.createLinearGradient(0, 0, W, 360);
    grad.addColorStop(0, '#0f5132');
    grad.addColorStop(1, '#1a8a55');
    ctx.fillStyle = grad;
    roundRect(ctx, 44, 44, W - 88, 330, 36);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, 84, 84, 372, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px ' + FAM;
    ctx.textBaseline = 'middle';
    ctx.fillText(YEAR + '년 귀속 · 12월 마감 대비', 104, 111);

    ctx.font = '800 60px ' + FAM;
    ctx.fillText('연말정산 절세 요약', 84, 205);

    ctx.font = '500 28px ' + FAM;
    ctx.fillStyle = '#d7f3e3';
    ctx.fillText('총급여 ' + (st.sal > 0 ? manNum(st.sal) + '만 원' : '미입력') + ' 기준 · ' + todayText(), 84, 285);

    // 총액 카드
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 44, 404, W - 88, 230, 32);
    ctx.fill();
    ctx.strokeStyle = '#cfe7d9';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#5b7769';
    ctx.font = '600 30px ' + FAM;
    ctx.fillText('올해 챙길 수 있는 세금, 약', 88, 468);

    ctx.fillStyle = '#b45309';
    ctx.font = '800 86px ' + FAM;
    ctx.fillText(won(r.totalSave), 84, 560);

    // 항목 카드 4개
    var rows = summaryRows(st, r);
    var y = 672;
    rows.forEach(function (row) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 44, y, W - 88, 130, 26);
      ctx.fill();
      ctx.strokeStyle = '#d9e9df';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#14251f';
      ctx.font = '700 33px ' + FAM;
      ctx.textAlign = 'left';
      ctx.fillText(row.label, 84, y + 46);

      ctx.fillStyle = '#7d9a8c';
      ctx.font = '500 24px ' + FAM;
      ctx.fillText(row.sub, 84, y + 90);

      ctx.fillStyle = '#0f5132';
      ctx.font = '800 38px ' + FAM;
      ctx.textAlign = 'right';
      ctx.fillText(won(row.amount), W - 84, y + 66);
      ctx.textAlign = 'left';
      y += 150;
    });

    // 푸터
    ctx.fillStyle = '#6b897b';
    ctx.font = '500 24px ' + FAM;
    ctx.fillText('모의 계산입니다. 홈택스 연말정산 간소화 자료로 최종 확인하세요.', 60, y + 44);
    ctx.fillStyle = '#8aa79b';
    ctx.font = '600 24px ' + FAM;
    ctx.fillText('착착도구 · 무료 생활 도구 · 브라우저에서만 계산', 60, y + 92);

    return cv;
  }

  function saveImage(st, r) {
    var cv = drawSummary(st, r);
    if (!cv) return;
    var name = 'yearend-tax-summary-' + todayText().replace(/\./g, '') + '.png';
    try {
      var url = cv.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      try { window.open(cv.toDataURL('image/png'), '_blank'); } catch (e2) {}
    }
  }

  function copySummary(st, r, btn) {
    var text = summaryText(st, r);
    function done() {
      var old = btn.textContent;
      btn.textContent = '복사됨 ✓';
      setTimeout(function () { btn.textContent = old; }, 1800);
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  /* ============================================================ 초기화 */

  function init() {
    var root = document.getElementById(HOST_ID);
    if (!root) return;
    root.innerHTML = HTML;

    function refresh() {
      var st = readState();
      var r = computeAll(st);

      var cardBox = $('#yth-card-res');
      cardBox.innerHTML = renderCard(st, r);
      cardBox.classList.add('on');

      var medBox = $('#yth-med-res');
      medBox.innerHTML = renderMed(st, r);
      medBox.classList.add('on');

      var penBox = $('#yth-pen-res');
      penBox.innerHTML = renderPension(st, r);
      penBox.classList.add('on');

      var homeBox = $('#yth-home-res');
      homeBox.innerHTML = renderHome(st, r);
      homeBox.classList.add('on');

      renderSummary(st, r);
    }

    ['#yth-sal', '#yth-kids', '#yth-credit', '#yth-debit', '#yth-market', '#yth-transit',
      '#yth-decspend', '#yth-medg', '#yth-meds', '#yth-medd', '#yth-pension', '#yth-irp',
      '#yth-pensionadd', '#yth-home', '#yth-homeadd', '#yth-disaster'].forEach(function (sel) {
      var el = $(sel);
      if (!el) return;
      el.addEventListener('input', refresh);
      el.addEventListener('change', refresh);
    });

    // 빠른 채우기 버튼
    $$('#yth-tool .yth-quick button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-act');
        var st = readState();
        if (act === 'fill-pension') {
          var p = pensionCompute(st.sal, st.pen.pension, st.pen.irp, 0);
          $('#yth-pensionadd').value = p.room > 0 ? Math.round(p.room * 10) / 10 : '';
        } else if (act === 'fill-pension-100') {
          $('#yth-pensionadd').value = num($('#yth-pensionadd').value) + 100;
        } else if (act === 'home-10') {
          $('#yth-homeadd').value = Math.max(0, HOME.tier1 - st.home.amount);
        } else if (act === 'home-20') {
          $('#yth-homeadd').value = Math.max(0, HOME.tier2 - st.home.amount);
        }
        refresh();
      });
    });

    $('#yth-example').addEventListener('click', function () {
      $('#yth-sal').value = 4800;
      $('#yth-kids').value = '0';
      $('#yth-credit').value = 900;
      $('#yth-debit').value = 300;
      $('#yth-market').value = 60;
      $('#yth-transit').value = 40;
      $('#yth-decspend').value = 100;
      $('#yth-medg').value = 300;
      $('#yth-meds').value = 100;
      $('#yth-medd').value = 20;
      $('#yth-pension').value = 300;
      $('#yth-irp').value = 100;
      $('#yth-pensionadd').value = 200;
      $('#yth-home').value = 10;
      $('#yth-homeadd').value = 10;
      $('#yth-disaster').checked = false;
      refresh();
    });

    $('#yth-reset').addEventListener('click', function () {
      ['#yth-sal', '#yth-kids', '#yth-credit', '#yth-debit', '#yth-market', '#yth-transit',
        '#yth-decspend', '#yth-medg', '#yth-meds', '#yth-medd', '#yth-pension', '#yth-irp',
        '#yth-pensionadd', '#yth-home', '#yth-homeadd'].forEach(function (sel) {
        var el = $(sel);
        if (el) el.value = '';
      });
      $('#yth-disaster').checked = false;
      refresh();
    });

    $('#yth-copy').addEventListener('click', function () {
      var st = readState();
      copySummary(st, computeAll(st), this);
    });

    $('#yth-save').addEventListener('click', function () {
      var st = readState();
      saveImage(st, computeAll(st));
    });

    refresh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
