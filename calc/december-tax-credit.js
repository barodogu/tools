/*!
 * 착착도구 · 12월 막차 세액공제 계산기 (연금저축·IRP·고향사랑기부금)
 * https://barodogu.blogspot.com  ·  GitHub: barodogu/tools  calc/december-tax-credit.js
 * v1.0 (2026-12-04) · 2026년 귀속 소득분 기준 (2027년 1월 연말정산)
 * ---------------------------------------------------------------------------
 * · 입력한 급여·납입액·기부액은 브라우저 안에서만 계산되며 서버로 전송되지 않습니다.
 * · 본문 마운트: <div id="dtc-tool"></div> 를 넣고 이 스크립트를 불러오면 됩니다.
 * · 근거: 소득세법 §59의3(연금계좌 세액공제), 조세특례제한법 §58(고향사랑기부금),
 *         같은 법 시행령 §5(답례품 30%), 지방세법(소득세 공제액의 10%)
 * · 매년 바뀌는 숫자(한도·공제율·구간)는 아래 상수에 모아 두었습니다.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  var YEAR = 2026;
  var HOST_ID = 'dtc-tool';

  /* =========================================================== 숫자·서식 */

  function num(v) {
    var n = parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    return isFinite(n) ? n : 0;
  }
  function won(n) {                        // 원 단위 금액 → "144,000원"
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }
  function man(v) {                        // 만원 단위 금액 → "1,234만 원"
    var n = Math.round(v * 10) / 10;
    return n.toLocaleString('ko-KR') + '만 원';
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

  /* ==================================================== 2026년 귀속 상수 */

  var PENSION_ONLY_LIMIT = 600;      // 연금저축 단독 공제 한도 (만원)
  var PENSION_IRP_LIMIT = 900;       // 연금저축+IRP 합산 공제 한도 (만원)
  var ISA_TARGET_RATE = 0.10;        // ISA 만기 전환액의 10%
  var ISA_TARGET_LIMIT = 300;        // ISA 추가 공제 대상 한도 (만원, 기본 한도와 별도)
  var SALARY_CUT = 5500;             // 총급여 5,500만 원 이하 / 초과
  var CREDIT_RATE_LOW = 0.165;       // 16.5% (소득세 15% + 지방소득세 1.5%)
  var CREDIT_RATE_HIGH = 0.132;      // 13.2% (소득세 12% + 지방소득세 1.2%)
  var HOME_LIMIT = 20000000;         // 고향사랑기부금 개인 연간 한도 (원)
  var HOME_TIER1 = 100000;           // 10만 원 이하 100/110
  var HOME_TIER2 = 200000;           // 10만~20만 원 구간 40%
  var HOME_RATE_MID = 0.40;          // 40% (지방세 포함 44%)
  var HOME_RATE_TOP = 0.15;          // 20만 원 초과 15% (지방세 포함 16.5%)
  var HOME_RATE_DISASTER = 0.30;     // 특별재난지역 30% (지방세 포함 33%)
  var GIFT_RATE = 0.30;              // 답례품 최대 30%
  var LOCAL_MULT = 1.1;              // 지방소득세 10%

  /* ================================================ 소득세 근사(결정세액) */

  // 근로소득공제 (만원 단위, 2026년 귀속)
  function laborDeduction(sal) {
    if (sal <= 0) return 0;
    if (sal <= 500) return sal * 0.7;
    if (sal <= 1500) return 350 + (sal - 500) * 0.4;
    if (sal <= 4500) return 750 + (sal - 1500) * 0.15;
    if (sal <= 10000) return 1200 + (sal - 4500) * 0.05;
    return 1475 + (sal - 10000) * 0.02;
  }

  var BRACKETS = [
    [1400, 0.06, 0], [5000, 0.15, 126], [8800, 0.24, 576], [15000, 0.35, 1544],
    [30000, 0.38, 1994], [50000, 0.40, 2594], [100000, 0.42, 3594], [Infinity, 0.45, 6594]
  ];
  function incomeTax(base) {
    if (base <= 0) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (base <= BRACKETS[i][0]) return Math.max(0, base * BRACKETS[i][1] - BRACKETS[i][2]);
    }
    return 0;
  }
  // 결정세액 근사: 총급여 − 근로소득공제 − 4대보험(9%) − 본인 기본공제 150만
  function estDeterminedTax(sal) {
    if (sal <= 0) return 0;
    var base = Math.max(0, sal - laborDeduction(sal) - sal * 0.09 - 150);
    return incomeTax(base);
  }

  function creditRate(sal) {
    return (sal > 0 && sal > SALARY_CUT) ? CREDIT_RATE_HIGH : CREDIT_RATE_LOW;
  }

  /* ============================================================ 연금 계산 */

  function pensionState(sal, pension, irp) {
    var pUsed = Math.min(Math.max(0, pension), PENSION_ONLY_LIMIT);
    var iUsed = Math.min(Math.max(0, irp), Math.max(0, PENSION_IRP_LIMIT - pUsed));
    var eligible = pUsed + iUsed;
    return {
      rate: creditRate(sal),
      pensionInput: pension,
      irpInput: irp,
      pensionUsed: pUsed,          // 공제 대상에 들어간 연금저축 납입액
      irpUsed: iUsed,              // 공제 대상에 들어간 IRP 납입액
      eligible: eligible,          // 지금까지 공제 대상 납입액
      pensionRoom: Math.max(0, PENSION_ONLY_LIMIT - pUsed),   // 연금저축만으로 남은 여유
      irpRoom: Math.max(0, PENSION_IRP_LIMIT - eligible),     // 합산 기준 남은 여유
      room: Math.max(0, PENSION_IRP_LIMIT - eligible),
      pensionOver: Math.max(0, pension - PENSION_ONLY_LIMIT)  // 연금저축 한도 초과분
    };
  }

  function allocate(add, pRoom, room, order) {
    var p = 0, i = 0, rest = Math.max(0, add);
    var pCap = Math.min(pRoom, room);
    if (order === 'irp') {
      i = Math.min(rest, room); rest -= i;
      p = Math.min(rest, pCap); rest -= p;
    } else {
      p = Math.min(rest, pCap); rest -= p;
      i = Math.min(rest, room - p); rest -= i;
    }
    return { pension: p, irp: i, eligible: p + i, overflow: Math.max(0, rest) };
  }

  function isaCalc(sal, isa) {
    var target = Math.min(Math.max(0, isa) * ISA_TARGET_RATE, ISA_TARGET_LIMIT);
    return { amount: Math.max(0, isa), target: target, credit: target * creditRate(sal) };
  }

  /* ======================================================== 고향사랑기부금 */

  // 기부액(원) → 구간별 세액공제 (소득세 + 지방소득세 10%)
  function hometownCredit(amount, disaster) {
    var a = Math.max(0, Math.min(amount, HOME_LIMIT));
    var tier = [];
    var taxT1 = 0, taxT2 = 0, taxT3 = 0, topRate = disaster ? HOME_RATE_DISASTER : HOME_RATE_TOP;

    var t1 = Math.min(a, HOME_TIER1);
    if (t1 > 0) { taxT1 = t1 * 100 / 110; tier.push({ label: '10만 원 이하', base: t1, rate: '100%', tax: taxT1 }); }

    var t2 = Math.min(Math.max(a - HOME_TIER1, 0), HOME_TIER2 - HOME_TIER1);
    if (t2 > 0) { taxT2 = t2 * HOME_RATE_MID; tier.push({ label: '10만~20만 원', base: t2, rate: '40%', tax: taxT2 }); }

    var t3 = Math.max(a - HOME_TIER2, 0);
    if (t3 > 0) { taxT3 = t3 * topRate; tier.push({ label: '20만 원 초과', base: t3, rate: disaster ? '30%' : '15%', tax: taxT3 }); }

    var tax = taxT1 + taxT2 + taxT3;
    var total = tax * LOCAL_MULT;
    var gift = a * GIFT_RATE;
    return {
      amount: a,
      over: Math.max(0, amount - HOME_LIMIT),
      tier: tier,
      tax: tax,
      credit: total,          // 지방소득세 포함
      gift: gift,             // 답례품 최대 30%
      benefit: total + gift,  // 체감 혜택
      net: a - (total + gift),
      topRate: topRate
    };
  }

  /* ================================================================ CSS */

  var CSS =
    '#dtc-tool{background:#fff;border:1px solid #dfe9e4;border-radius:16px;padding:18px;margin:14px 0 24px;font-size:15px;color:#14251f;line-height:1.6;font-family:inherit}' +
    '#dtc-tool *{box-sizing:border-box}' +
    '#dtc-tool .dtc-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}' +
    '#dtc-tool .dtc-tab{flex:1 1 160px;min-width:0;padding:11px 12px;border:1px solid #cfe0d8;border-radius:11px;background:#f7fbf9;color:#3c554c;font:inherit;font-size:14px;font-weight:700;cursor:pointer;line-height:1.35;text-align:left}' +
    '#dtc-tool .dtc-tab .dtc-tab-n{display:block;font-size:12px;font-weight:600;color:#8aa79b;margin-bottom:2px}' +
    '#dtc-tool .dtc-tab.on{background:#0f6b57;border-color:#0f6b57;color:#fff}' +
    '#dtc-tool .dtc-tab.on .dtc-tab-n{color:#a7e0cd}' +
    '#dtc-tool .dtc-salary{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:#f2faf6;border:1px solid #b9e2d1;border-radius:12px;padding:12px 14px;margin:0 0 16px}' +
    '#dtc-tool .dtc-salary label{font-weight:700;font-size:14px;color:#0f4a3d;flex:0 0 auto}' +
    '#dtc-tool .dtc-salary input{width:130px;max-width:100%;height:42px;border:1px solid #b9e2d1;border-radius:9px;background:#fff;padding:0 11px;font-size:15px;font-weight:700;color:#14251f;text-align:right}' +
    '#dtc-tool .dtc-salary .dtc-hint{font-size:12.5px;color:#4d7568;flex:1 1 180px}' +
    '#dtc-tool .dtc-rate{flex:0 0 auto;background:#0f6b57;color:#fff;border-radius:999px;padding:5px 12px;font-size:12.5px;font-weight:800;white-space:nowrap}' +
    '#dtc-tool .dtc-rate.high{background:#8a5a12}' +
    '#dtc-tool .dtc-tab .dtc-short{display:none}' +
    '#dtc-tool .dtc-panel{display:none}' +
    '#dtc-tool .dtc-panel.on{display:block}' +
    '#dtc-tool h3.dtc-h{margin:0 0 6px;font-size:17px;color:#0f4a3d}' +
    '#dtc-tool p.dtc-lead{margin:0 0 14px;font-size:14px;color:#4b5f57}' +
    '#dtc-tool .dtc-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}' +
    '#dtc-tool .dtc-field{min-width:0;margin-bottom:10px}' +
    '#dtc-tool .dtc-field label{display:block;font-size:13px;font-weight:700;color:#3c554c;margin-bottom:4px}' +
    '#dtc-tool .dtc-field input,#dtc-tool .dtc-field select{width:100%;height:42px;border:1px solid #cfe0d8;border-radius:9px;padding:0 11px;font:inherit;font-size:15px;text-align:right;background:#fff;color:#14251f}' +
    '#dtc-tool .dtc-field select{text-align:left;font-size:14px}' +
    '#dtc-tool .dtc-field .dtc-unit{font-size:12px;color:#8aa79b;font-weight:600}' +
    '#dtc-tool .dtc-field input:focus,#dtc-tool .dtc-salary input:focus,#dtc-tool .dtc-field select:focus{outline:none;border-color:#0f6b57;box-shadow:0 0 0 3px rgba(15,107,87,.14)}' +
    '#dtc-tool .dtc-sub2{font-size:12px;color:#6b7f77;margin-top:3px;line-height:1.45}' +
    '#dtc-tool .dtc-quick{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}' +
    '#dtc-tool .dtc-quick button{border:1px solid #cfe0d8;background:#fff;color:#0f6b57;font:inherit;font-size:13px;font-weight:700;border-radius:999px;padding:6px 12px;cursor:pointer}' +
    '#dtc-tool .dtc-quick button:hover{background:#f2faf6;border-color:#7fc7ae}' +
    '#dtc-tool .dtc-gauge{border:1px solid #dfe9e4;border-radius:12px;padding:12px 13px;margin:0 0 12px;background:#fbfdfc}' +
    '#dtc-tool .dtc-gauge .dtc-gtop{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:13px;font-weight:700;color:#3c554c;margin-bottom:6px}' +
    '#dtc-tool .dtc-gauge .dtc-gtop b{font-size:15px;color:#0f4a3d}' +
    '#dtc-tool .dtc-bar{height:10px;border-radius:999px;background:#e6efe9;overflow:hidden}' +
    '#dtc-tool .dtc-bar span{display:block;height:100%;background:linear-gradient(90deg,#7fc7ae,#0f6b57);border-radius:999px}' +
    '#dtc-tool .dtc-gsub{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:#6b7f77;margin-top:7px}' +
    '#dtc-tool .dtc-gsub b{color:#0f6b57}' +
    '#dtc-tool details.dtc-opt{border:1px dashed #cfe0d8;border-radius:11px;padding:10px 12px;margin:4px 0 12px;background:#fbfdfc}' +
    '#dtc-tool details.dtc-opt summary{cursor:pointer;font-size:13.5px;font-weight:700;color:#0f6b57;list-style:none}' +
    '#dtc-tool details.dtc-opt summary::-webkit-details-marker{display:none}' +
    '#dtc-tool details.dtc-opt summary:before{content:"＋ ";font-weight:800}' +
    '#dtc-tool details.dtc-opt[open] summary:before{content:"－ "}' +
    '#dtc-tool details.dtc-opt .dtc-field{margin:10px 0 0}' +
    '#dtc-tool .dtc-check{display:flex;align-items:flex-start;gap:8px;font-size:13.5px;line-height:1.55;background:#fffdf6;border:1px solid #f0e2bd;border-radius:11px;padding:11px 12px;margin:0 0 12px;cursor:pointer;color:#5c4515}' +
    '#dtc-tool .dtc-check input{margin:3px 0 0;width:16px;height:16px;flex:0 0 auto}' +
    '#dtc-tool .dtc-btns{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}' +
    '#dtc-tool .dtc-btn-main{flex:1 1 190px;height:48px;border:0;border-radius:11px;background:#0f6b57;color:#fff;font:inherit;font-size:15px;font-weight:700;cursor:pointer}' +
    '#dtc-tool .dtc-btn-main:hover{background:#0b5747}' +
    '#dtc-tool .dtc-btn-sub{flex:0 1 150px;height:48px;border:1px solid #cfe0d8;border-radius:11px;background:#fff;color:#3c554c;font:inherit;font-size:14px;font-weight:600;cursor:pointer}' +
    '#dtc-tool .dtc-btn-sub:hover{background:#f7fbf9}' +
    '#dtc-tool .dtc-res{display:none;margin-top:18px;border-top:1px solid #e6efe9;padding-top:16px}' +
    '#dtc-tool .dtc-res.on{display:block}' +
    '#dtc-tool .dtc-banner{background:#f2faf6;border:1px solid #b9e2d1;border-radius:12px;padding:13px 14px;color:#0f4a3d;font-weight:700;font-size:15px;line-height:1.55;margin-bottom:12px}' +
    '#dtc-tool .dtc-banner small{display:block;font-size:12.5px;font-weight:600;color:#417162;margin-top:3px}' +
    '#dtc-tool .dtc-banner.warn{background:#fff7ed;border-color:#fed7aa;color:#8a4212}' +
    '#dtc-tool .dtc-banner.warn small{color:#a16207}' +
    '#dtc-tool .dtc-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:12px}' +
    '#dtc-tool .dtc-kpi{border:1px solid #dfe9e4;border-radius:12px;padding:12px;background:#fff}' +
    '#dtc-tool .dtc-kpi span{display:block;font-size:12.5px;color:#6b7f77;font-weight:600;margin-bottom:4px}' +
    '#dtc-tool .dtc-kpi span small{display:block;font-size:11px;color:#8aa79b;font-weight:600;margin-top:1px}' +
    '#dtc-tool .dtc-kpi b{font-size:19px;font-weight:800;color:#14251f;letter-spacing:-.3px}' +
    '#dtc-tool .dtc-kpi.win{border:2px solid #0f6b57;background:#f6fdf9}' +
    '#dtc-tool .dtc-kpi.win b{color:#0f6b57}' +
    '#dtc-tool .dtc-list{list-style:none;margin:0 0 12px;padding:0;font-size:14px}' +
    '#dtc-tool .dtc-list li{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px dashed #e6efe9;line-height:1.5}' +
    '#dtc-tool .dtc-list li:last-child{border-bottom:0}' +
    '#dtc-tool .dtc-list li .dtc-sub{display:block;font-size:12px;color:#6b7f77;font-weight:500}' +
    '#dtc-tool .dtc-list li b{flex:0 0 auto;font-weight:700;color:#14251f}' +
    '#dtc-tool .dtc-table{width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:12px}' +
    '#dtc-tool .dtc-table th,#dtc-tool .dtc-table td{padding:9px 6px;border-bottom:1px solid #e6efe9;text-align:right;vertical-align:top}' +
    '#dtc-tool .dtc-table th{font-size:12.5px;color:#6b7f77;font-weight:700;border-bottom:2px solid #b9e2d1;white-space:nowrap}' +
    '#dtc-tool .dtc-table td:first-child,#dtc-tool .dtc-table th:first-child{text-align:left;padding-left:0}' +
    '#dtc-tool .dtc-table td .dtc-sub{display:block;font-size:11.5px;color:#8aa79b;font-weight:500}' +
    '#dtc-tool .dtc-table tfoot td{font-weight:800;border-bottom:0;border-top:2px solid #b9e2d1;color:#0f4a3d;font-size:14px}' +
    '#dtc-tool .dtc-table tr.dtc-hi td{background:#f6fdf9}' +
    '#dtc-tool .dtc-note{font-size:12.5px;color:#6b7f77;line-height:1.65;background:#f7fbf9;border-radius:10px;padding:11px 12px;margin:12px 0 0}' +
    '#dtc-tool .dtc-note b{color:#3c554c}' +
    '#dtc-tool .dtc-ck{border:1px solid #dfe9e4;border-radius:12px;padding:6px 14px 10px;margin:16px 0 0;background:#fbfdfc}' +
    '#dtc-tool .dtc-ck h4{margin:10px 0 6px;font-size:14.5px;color:#0f4a3d}' +
    '#dtc-tool .dtc-ck label{display:flex;align-items:flex-start;gap:9px;font-size:13.5px;line-height:1.6;padding:7px 0;border-bottom:1px dashed #e6efe9;cursor:pointer;color:#2f463d}' +
    '#dtc-tool .dtc-ck label:last-child{border-bottom:0}' +
    '#dtc-tool .dtc-ck label.done{color:#8aa79b;text-decoration:line-through}' +
    '#dtc-tool .dtc-ck input{margin:4px 0 0;width:16px;height:16px;flex:0 0 auto}' +
    '#dtc-tool .dtc-foot{margin-top:14px;font-size:12px;color:#8aa79b;line-height:1.6}' +
    '@media(max-width:600px){' +
      '#dtc-tool{padding:14px;border-radius:14px}' +
      '#dtc-tool .dtc-tab{flex:1 1 120px;font-size:13.5px;padding:9px 10px}' +
      '#dtc-tool .dtc-tab .dtc-long{display:none}' +
      '#dtc-tool .dtc-tab .dtc-short{display:inline}' +
      '#dtc-tool .dtc-grid2{grid-template-columns:1fr}' +
      '#dtc-tool .dtc-salary input{width:100%;flex:1 1 120px}' +
      '#dtc-tool .dtc-btn-main,#dtc-tool .dtc-btn-sub{flex:1 1 100%}' +
      '#dtc-tool .dtc-table{font-size:12.5px}' +
      '#dtc-tool .dtc-table th,#dtc-tool .dtc-table td{padding:8px 4px}' +
      '#dtc-tool .dtc-kpi b{font-size:17px}' +
    '}';

  /* =============================================================== HTML */

  var CHECKLIST = [
    '연금저축·IRP 계좌의 <b>12월 31일까지 입금</b> 여부 확인 — 12월 31일이 휴일이면 금융사별 입금 마감 안내를 먼저 보세요.',
    '기부는 <b>기부일 기준</b>이라, 12월 31일 접수분까지 2026년 귀속으로 들어갑니다. 무통장 입금은 당일 입금 확인서까지 받아 두세요.',
    '연금계좌 <b>중도해지</b>하면 그동안 받은 세액공제에 <b>기타소득세 16.5%</b>가 붙습니다. 12월에 넣기 전에 5년 안에 쓸 돈인지 먼저 점검하세요.',
    '부부가 함께 넣는다면 각자 <b>900만 원 한도</b>를 쓸 수 있습니다. 한 사람에게 몰아넣으면 한도가 남아도 넘치는 부분은 공제되지 않아요.',
    '고향사랑기부는 <b>주민등록지 지자체</b>에는 할 수 없습니다. 이사했다면 현재 주민등록 기준으로 고르세요.',
    '회사에 낼 서류는 1월에 나옵니다. 지금은 <b>납입 증빙(거래내역·기부 확인서)</b>만 모아 두면 충분해요.'
  ];

  var HTML =
    '<style>' + CSS + '</style>' +
    '<div class="dtc-tabs" role="tablist" aria-label="계산 종류">' +
      '<button type="button" class="dtc-tab on" data-tab="pension" role="tab" aria-selected="true"><span class="dtc-tab-n">STEP 1</span><span class="dtc-long">연금저축·IRP 남은 한도</span><span class="dtc-short">연금저축·IRP</span></button>' +
      '<button type="button" class="dtc-tab" data-tab="gift" role="tab" aria-selected="false"><span class="dtc-tab-n">STEP 2</span><span class="dtc-long">고향사랑기부금</span><span class="dtc-short">고향사랑</span></button>' +
      '<button type="button" class="dtc-tab" data-tab="wrap" role="tab" aria-selected="false"><span class="dtc-tab-n">STEP 3</span><span class="dtc-long">막차 요약·체크리스트</span><span class="dtc-short">막차 요약</span></button>' +
    '</div>' +

    '<div class="dtc-salary">' +
      '<label for="dtc-sal">내 총급여</label>' +
      '<input id="dtc-sal" type="number" inputmode="numeric" min="0" step="100" placeholder="예: 4800" />' +
      '<span class="dtc-hint">만원 단위 · 연봉에서 식대 등 비과세 소득을 뺀 금액</span>' +
      '<span class="dtc-rate" id="dtc-rate">공제율 16.5%</span>' +
    '</div>' +

    /* ---------------- STEP 1 ---------------- */
    '<section class="dtc-panel on" data-panel="pension">' +
      '<h3 class="dtc-h">1. 연금저축·IRP, 아직 남은 한도</h3>' +
      '<p class="dtc-lead">올해 넣은 금액을 알려주시면 12월에 더 넣을 수 있는 한도와, 그 한도를 채웠을 때 <b>돌려받는 세금</b>을 계산합니다. 금액은 모두 <b>만 원</b> 단위예요.</p>' +
      '<div class="dtc-grid2">' +
        '<div class="dtc-field"><label for="dtc-pension">연금저축 올해 납입액 <span class="dtc-unit">(단독 600만 원)</span></label><input id="dtc-pension" type="number" inputmode="numeric" min="0" step="10" placeholder="예: 300" /></div>' +
        '<div class="dtc-field"><label for="dtc-irp">IRP·DC형 올해 납입액 <span class="dtc-unit">(합산 900만 원)</span></label><input id="dtc-irp" type="number" inputmode="numeric" min="0" step="10" placeholder="예: 150" /></div>' +
      '</div>' +
      '<div class="dtc-gauge" id="dtc-gauge"></div>' +
      '<div class="dtc-field"><label for="dtc-add">12월에 더 넣을 금액</label><input id="dtc-add" type="number" inputmode="numeric" min="0" step="10" placeholder="예: 300" /></div>' +
      '<div class="dtc-quick" id="dtc-quick">' +
        '<button type="button" data-amt="100">100만</button>' +
        '<button type="button" data-amt="200">200만</button>' +
        '<button type="button" data-amt="300">300만</button>' +
        '<button type="button" data-amt="max">남은 한도 전부</button>' +
      '</div>' +
      '<div class="dtc-field"><label for="dtc-order">어디에 먼저 넣을까</label>' +
        '<select id="dtc-order">' +
          '<option value="pension">연금저축 먼저 — 중도 인출이 상대적으로 쉬움</option>' +
          '<option value="irp">IRP 먼저 — 퇴직금과 한 계좌에서 관리</option>' +
        '</select>' +
        '<div class="dtc-sub2">합산 한도 900만 원 안에서는 순서가 결과를 바꾸지 않아요. 한도가 모자랄 때만 차이가 납니다.</div>' +
      '</div>' +
      '<details class="dtc-opt">' +
        '<summary>ISA 만기 후 연금계좌로 옮긴 금액이 있어요</summary>' +
        '<div class="dtc-field"><label for="dtc-isa">전환한 금액 <span class="dtc-unit">(만원)</span></label><input id="dtc-isa" type="number" inputmode="numeric" min="0" step="100" placeholder="예: 3000" />' +
        '<div class="dtc-sub2">전환액의 10%, 최대 300만 원까지가 <b>추가 공제 대상</b>이 됩니다(연 900만 원 한도와 별도). 만기 후 60일 안에 넣어야 인정돼요.</div></div>' +
      '</details>' +
      '<div class="dtc-btns">' +
        '<button type="button" class="dtc-btn-main" id="dtc-pen-calc">남은 한도·환급액 계산</button>' +
        '<button type="button" class="dtc-btn-sub" id="dtc-pen-sample">예시로 채워보기</button>' +
      '</div>' +
      '<div class="dtc-res" id="dtc-pen-res"></div>' +
    '</section>' +

    /* ---------------- STEP 2 ---------------- */
    '<section class="dtc-panel" data-panel="gift">' +
      '<h3 class="dtc-h">2. 고향사랑기부금, 20만 원이 가장 남는 지점</h3>' +
      '<p class="dtc-lead">2026년에 기부한 금액부터 <b>10만 원 초과~20만 원 이하 구간의 공제율이 40%</b>(지방소득세 포함 44%)로 올랐어요. 금액은 <b>원</b> 단위로 넣어 주세요.</p>' +
      '<div class="dtc-field"><label for="dtc-gift">기부할 금액 (원)</label><input id="dtc-gift" type="number" inputmode="numeric" min="0" step="10000" placeholder="예: 200000" /></div>' +
      '<div class="dtc-quick" id="dtc-gift-quick">' +
        '<button type="button" data-amt="100000">10만</button>' +
        '<button type="button" data-amt="200000">20만</button>' +
        '<button type="button" data-amt="300000">30만</button>' +
        '<button type="button" data-amt="500000">50만</button>' +
        '<button type="button" data-amt="1000000">100만</button>' +
      '</div>' +
      '<label class="dtc-check"><input type="checkbox" id="dtc-disaster" /> 특별재난지역으로 선포된 지자체에 선포일부터 3개월 안에 기부했어요 <span style="opacity:.85">(20만 원 초과분 15% → 30%)</span></label>' +
      '<div class="dtc-btns">' +
        '<button type="button" class="dtc-btn-main" id="dtc-gift-calc">세액공제·답례품 계산</button>' +
        '<button type="button" class="dtc-btn-sub" id="dtc-gift-sample">예시로 채워보기</button>' +
      '</div>' +
      '<div class="dtc-res" id="dtc-gift-res"></div>' +
    '</section>' +

    /* ---------------- STEP 3 ---------------- */
    '<section class="dtc-panel" data-panel="wrap">' +
      '<h3 class="dtc-h">3. 12월 막차 요약</h3>' +
      '<p class="dtc-lead">앞에서 넣은 숫자를 그대로 모아 <b>올해 마지막 달에 돌려받는 돈</b>을 한 장으로 정리합니다. 구간별로 얼마씩 넣을 때 얼마가 돌아오는지도 함께 비교해 드려요.</p>' +
      '<div class="dtc-btns">' +
        '<button type="button" class="dtc-btn-main" id="dtc-wrap-calc">막차 요약 계산</button>' +
        '<button type="button" class="dtc-btn-sub" id="dtc-wrap-sample">예시로 채워보기</button>' +
      '</div>' +
      '<div class="dtc-res" id="dtc-wrap-res"></div>' +
      '<div class="dtc-ck">' +
        '<h4>12월 31일 전에 하나씩 지워 보세요</h4>' +
        CHECKLIST.map(function (t, i) {
          return '<label><input type="checkbox" data-ck="' + i + '" /> <span>' + t + '</span></label>';
        }).join('') +
      '</div>' +
    '</section>' +

    '<div class="dtc-foot">🔒 입력한 급여·납입액·기부액은 서버로 전송되지 않고 지금 보는 브라우저 안에서만 계산됩니다. 결과는 2026년 귀속 세법 기준 <b>모의 계산</b>이고, 세액공제는 결정세액을 넘을 수 없어 실제 환급액은 달라질 수 있어요.<br>대략 계산이에요 · 착착도구 barodogu.blogspot.com</div>';

  /* ========================================================== 결과 렌더 */

  function gaugeHTML(st) {
    var used = Math.min(100, (st.eligible / PENSION_IRP_LIMIT) * 100);
    return '<div class="dtc-gtop"><span>합산 한도 900만 원 중</span><b>' + man(st.eligible) + ' 사용</b></div>' +
      '<div class="dtc-bar"><span style="width:' + used.toFixed(1) + '%"></span></div>' +
      '<div class="dtc-gsub">' +
        '<span>남은 한도 <b>' + man(st.room) + '</b></span>' +
        '<span>연금저축만으로 <b>' + man(st.pensionRoom) + '</b></span>' +
        '<span>공제율 <b>' + pct(st.rate) + '</b></span>' +
      '</div>';
  }

  function renderPension(st, add, alloc, isa, cap) {
    var credit = alloc.eligible * st.rate;
    var isaCredit = isa.credit;
    var rawTotal = credit + isaCredit;
    var total = Math.min(rawTotal, cap);
    var capped = rawTotal > cap + 0.0001;
    var html = '';

    if (st.room <= 0 && st.pensionOver <= 0) {
      html += '<div class="dtc-banner">이미 올해 한도를 다 채웠어요 <small>900만 원을 넘는 납입은 세액공제 대상이 아니에요. 내년 1월 납입은 2027년 귀속으로 넘어갑니다.</small></div>';
    } else if (st.room <= 0) {
      html += '<div class="dtc-banner">합산 한도는 다 찼고, 연금저축 단독 600만 원도 넘었어요 <small>초과분 ' + man(st.pensionOver) + '은 세액공제 대상이 아닙니다.</small></div>';
    } else if (add <= 0) {
      html += '<div class="dtc-banner">12월에 더 넣을 수 있는 한도는 ' + man(st.room) + '이에요 <small>이 한도를 채우면 ' + won(st.room * st.rate * 10000) + ', 절반만 채우면 ' + won(st.room / 2 * st.rate * 10000) + '을 돌려받습니다.</small></div>';
    } else {
      html += '<div class="dtc-banner">' + man(alloc.eligible) + '을 더 넣으면 <b>' + won(total * 10000) + '</b>을 돌려받아요' +
        (alloc.overflow > 0 ? ' <small>넣으려는 금액 중 ' + man(alloc.overflow) + '은 한도를 넘어 공제되지 않습니다.</small>' : ' <small>지방소득세까지 포함한 금액입니다.</small>') +
        '</div>';
    }

    html += '<div class="dtc-kpis">' +
      '<div class="dtc-kpi"><span>지금까지 공제 대상</span><b>' + man(st.eligible) + '</b></div>' +
      '<div class="dtc-kpi"><span>남은 한도</span><b>' + man(st.room) + '</b></div>' +
      '<div class="dtc-kpi win"><span>추가 세액공제<small>지방소득세 포함</small></span><b>' + won(total * 10000) + '</b></div>' +
      (alloc.overflow > 0 ? '<div class="dtc-kpi"><span>한도 초과</span><b style="color:#8a4212">' + man(alloc.overflow) + '</b></div>' : '') +
      '</div>';

    html += '<ul class="dtc-list">';
    html += '<li><span>연금저축 납입<span class="dtc-sub">' + (st.pensionOver > 0 ? '600만 원까지만 공제 · 초과 ' + man(st.pensionOver) : '단독 한도 600만 원') + '</span></span><b>' + man(st.pensionUsed) + ' / 600만 원</b></li>';
    html += '<li><span>IRP·DC형 납입<span class="dtc-sub">연금저축과 합쳐 900만 원까지</span></span><b>' + man(st.irpUsed) + '</b></li>';
    if (add > 0) {
      html += '<li><span>12월 추가 납입 배분<span class="dtc-sub">' + (alloc.pension ? '연금저축 ' + man(alloc.pension) : '') + (alloc.pension && alloc.irp ? ' · ' : '') + (alloc.irp ? 'IRP ' + man(alloc.irp) : '') + '</span></span><b>' + man(alloc.eligible) + '</b></li>';
    }
    if (isa.amount > 0) {
      html += '<li><span>ISA 만기 전환<span class="dtc-sub">전환액의 10%, 최대 300만 원까지 추가 공제 대상</span></span><b>' + man(isa.target) + ' × ' + pct(st.rate) + ' = ' + won(isaCredit * 10000) + '</b></li>';
    }
    html += '</ul>';

    if (capped) {
      html += '<div class="dtc-banner warn">예상 결정세액(' + won(cap * 10000) + ')을 넘어 세액공제가 일부만 반영돼요<small>세액공제는 낼 세금보다 클 수 없습니다. 다른 소득공제·세액공제를 이미 받았다면 실제 반영액은 더 작아질 수 있어요.</small></div>';
    }

    html += '<div class="dtc-note">' +
      '공제율 ' + pct(st.rate) + '는 <b>총급여 5,500만 원 ' + (st.rate === CREDIT_RATE_LOW ? '이하' : '초과') + '</b> 기준(소득세 ' + pct(st.rate / LOCAL_MULT) + ' + 지방소득세)이에요. ' +
      '세액공제는 <b>넣은 돈이 그대로 돌아오는 게 아니라</b> 세금에서 빼주는 방식이라, 300만 원을 넣어도 49만 원 안팎이 돌아옵니다. ' +
      '연금계좌를 중도해지하면 받은 공제에 <b>기타소득세 16.5%</b>가 붙으니, 5년 안에 쓸 돈은 넣지 마세요.</div>';
    return html;
  }

  function renderGift(r, sal, cap) {
    var html = '';
    var capped = r.credit / 10000 > cap + 0.0001;
    var creditShown = capped ? cap * 10000 : r.credit;

    if (r.amount <= 0) {
      html += '<div class="dtc-banner warn">기부할 금액을 넣어 주세요 <small>10만 원과 20만 원 사이에서 혜택이 크게 달라집니다.</small></div>';
    } else {
      html += '<div class="dtc-banner">' + won(r.amount) + '을 기부하면 <b>' + won(creditShown) + '</b>을 돌려받고, 답례품까지 챙기면 체감 혜택은 <b>' + won(creditShown + r.gift) + '</b>이에요' +
        '<small>실제로 내 주머니에서 나가는 돈은 ' + won(Math.max(0, r.amount - creditShown - r.gift)) + (r.amount - creditShown - r.gift < 0 ? ' — 혜택이 기부액보다 커서 실질 부담이 없습니다' : ' 정도입니다') + '.</small></div>';
    }

    if (r.amount > 0) {
      html += '<table class="dtc-table"><thead><tr><th>구간</th><th>기부액</th><th>공제율</th><th>소득세 공제</th><th>지방세 포함</th></tr></thead><tbody>';
      r.tier.forEach(function (t) {
        html += '<tr><td>' + esc(t.label) + '</td><td>' + won(t.base) + '</td><td>' + esc(t.rate) + '</td><td>' + won(t.tax) + '</td><td>' + won(t.tax * LOCAL_MULT) + '</td></tr>';
      });
      html += '</tbody><tfoot><tr><td>합계</td><td>' + won(r.amount) + '</td><td>—</td><td>' + won(r.tax) + '</td><td>' + won(r.credit) + '</td></tr></tfoot></table>';
    }

    html += '<div class="dtc-kpis">' +
      '<div class="dtc-kpi win"><span>세액공제<small>지방소득세 포함</small></span><b>' + won(r.amount > 0 ? creditShown : 0) + '</b></div>' +
      '<div class="dtc-kpi"><span>답례품<small>기부액의 최대 30%</small></span><b>' + won(r.amount > 0 ? r.gift : 0) + '</b></div>' +
      '<div class="dtc-kpi"><span>체감 혜택 합계</span><b>' + won(r.amount > 0 ? creditShown + r.gift : 0) + '</b></div>' +
      '</div>';

    if (r.amount > 0 && r.amount < HOME_TIER2) {
      html += '<div class="dtc-note">여기서 <b>10만 원을 더 채우면</b> 그 10만 원에 44%가 붙어 ' + won(100000 * 0.40 * LOCAL_MULT) + '이 더 돌아옵니다. 20만 원까지만 채워도 체감 혜택이 ' + won(hometownCredit(HOME_TIER2, $('#dtc-disaster').checked).benefit) + '까지 올라가요.</div>';
    }
    if (r.over > 0) {
      html += '<div class="dtc-banner warn">연간 한도 2,000만 원을 넘는 ' + won(r.over) + '은 공제되지 않아요</div>';
    }
    if (capped) {
      html += '<div class="dtc-banner warn">예상 결정세액(' + won(cap * 10000) + ')을 넘어 일부만 반영했어요<small>낼 세금이 없으면 기부해도 돌려받을 세금이 없습니다.</small></div>';
    }

    html += '<div class="dtc-note">' +
      '고향사랑기부금은 일반 기부금과 <b>계산 칸이 따로</b>라서 다른 기부금 공제와 합산되지 않고, 쓰지 못한 공제액은 <b>다음 해로 넘어가지 않습니다</b>. ' +
      '개인 한도는 연 2,000만 원이고 <b>주민등록지 지자체에는 기부할 수 없어요</b>. 2026년 귀속으로 인정받으려면 <b>12월 31일</b>까지 기부해야 합니다.</div>';
    return html;
  }

  function renderWrap(sal, st, add, alloc, isa, giftR, cap) {
    var penCredit = Math.min(alloc.eligible * st.rate + isa.credit, cap);
    var giftCredit = Math.min(giftR.credit / 10000, Math.max(0, cap - penCredit));
    var totalCredit = penCredit + giftCredit;
    var totalIn = add + giftR.amount / 10000;
    var html = '';

    if (sal <= 0) {
      return '<div class="dtc-banner warn">총급여를 먼저 입력해 주세요. 공제율(16.5% / 13.2%)이 총급여로 갈립니다.</div>';
    }

    html += '<div class="dtc-kpis">' +
      '<div class="dtc-kpi"><span>막차 추가 납입·기부</span><b>' + man(totalIn) + '</b></div>' +
      '<div class="dtc-kpi win"><span>예상 추가 세액공제</span><b>' + won(totalCredit * 10000) + '</b></div>' +
      '<div class="dtc-kpi"><span>답례품 포함 체감</span><b>' + won((totalCredit + giftR.gift / 10000) * 10000) + '</b></div>' +
      '<div class="dtc-kpi"><span>예상 결정세액<small>공제 한도(근사)</small></span><b>' + won(cap * 10000) + '</b></div>' +
      '</div>';

    html += '<div class="dtc-banner">12월에 ' + man(totalIn) + '을 움직이면 세금에서 <b>' + won(totalCredit * 10000) + '</b>이 빠지고, 답례품 ' + won(giftR.gift) + '까지 더하면 체감 혜택은 <b>' + won((totalCredit + giftR.gift / 10000) * 10000) + '</b>입니다' +
      '<small>연금 ' + won(penCredit * 10000) + ' + 고향사랑 ' + won(giftCredit * 10000) + ' · 지방소득세 포함 기준</small></div>';

    /* ---- 시뮬레이션 1: 연금 추가 납입 구간별 ---- */
    var stepList = [];
    [100, 200, 300, 500, 700].forEach(function (v) { if (v < st.room) stepList.push(v); });
    if (st.room > 0) stepList.push(st.room);
    if (!stepList.length) stepList = [0];

    html += '<h4 style="margin:16px 0 8px;font-size:15px;color:#0f4a3d;">연금저축·IRP 추가 납입별</h4>';
    html += '<table class="dtc-table"><thead><tr><th>12월 추가 납입</th><th>공제 대상</th><th>세액공제</th><th>환급률</th></tr></thead><tbody>';
    stepList.forEach(function (v) {
      var a = allocate(v, st.pensionRoom, st.room, $('#dtc-order').value);
      var c = a.eligible * st.rate;
      var isCur = Math.abs(v - add) < 0.001;
      html += '<tr' + (isCur ? ' class="dtc-hi"' : '') + '><td>' + man(v) + (isCur ? ' <span class="dtc-sub">지금 입력값</span>' : '') + '</td><td>' + man(a.eligible) + '</td><td>' + won(c * 10000) + '</td><td>' + (a.eligible > 0 ? pct(st.rate) : '—') + '</td></tr>';
    });
    html += '</tbody></table>';

    /* ---- 시뮬레이션 2: 고향사랑기부금 구간별 ---- */
    var amounts = [100000, 150000, 200000, 300000, 500000];
    if (giftR.amount > 0 && amounts.indexOf(giftR.amount) === -1) amounts.push(giftR.amount);
    amounts.sort(function (a, b) { return a - b; });

    html += '<h4 style="margin:18px 0 8px;font-size:15px;color:#0f4a3d;">고향사랑기부금 구간별</h4>';
    html += '<table class="dtc-table"><thead><tr><th>기부액</th><th>세액공제</th><th>답례품</th><th>체감 혜택</th><th>실제 부담</th></tr></thead><tbody>';
    amounts.forEach(function (a) {
      var r = hometownCredit(a, $('#dtc-disaster').checked);
      var isCur = Math.abs(a - giftR.amount) < 1;
      html += '<tr' + (isCur ? ' class="dtc-hi"' : '') + '><td>' + won(a) + (isCur ? ' <span class="dtc-sub">지금 입력값</span>' : '') + '</td><td>' + won(r.credit) + '</td><td>' + won(r.gift) + '</td><td>' + won(r.benefit) + '</td><td>' + won(Math.max(0, r.net)) + (r.net < 0 ? ' <span class="dtc-sub">혜택이 더 큼</span>' : '') + '</td></tr>';
    });
    html += '</tbody></table>';

    html += '<div class="dtc-note">' +
      '두 표의 <b>세액공제</b>는 지방소득세까지 포함한 금액입니다. 연금 쪽 <b>환급률</b>은 넣은 돈 대비 돌려받는 비율이고, 고향사랑 쪽 <b>실제 부담</b>은 기부액에서 공제액과 답례품을 뺀 값입니다. ' +
      '연금은 5년 안에 찾으면 그만큼 다시 토해내야 하고, 고향사랑기부는 낼 세금이 없으면 공제 효과도 없어요. ' +
      '한도와 공제율이 매년 바뀌므로, 1월 연말정산 때 홈택스 간소화 자료로 최종 확인하세요.</div>';
    return html;
  }

  /* ============================================================ 초기화 */

  function init() {
    var root = document.getElementById(HOST_ID);
    if (!root) return;
    root.innerHTML = HTML;

    function salary() { return Math.max(0, num($('#dtc-sal').value)); }
    function cap() { return Math.max(0, estDeterminedTax(salary())); }

    function currentPension() {
      var st = pensionState(salary(), num($('#dtc-pension').value), num($('#dtc-irp').value));
      var add = Math.max(0, num($('#dtc-add').value));
      var alloc = allocate(add, st.pensionRoom, st.room, $('#dtc-order').value);
      return { st: st, add: add, alloc: alloc };
    }

    function refreshGauge() {
      var p = currentPension();
      $('#dtc-gauge').innerHTML = gaugeHTML(p.st);
      var r = $('#dtc-rate');
      var rate = creditRate(salary());
      r.textContent = '공제율 ' + pct(rate);
      r.className = 'dtc-rate' + (rate === CREDIT_RATE_HIGH ? ' high' : '');
    }

    /* 탭 */
    $$('#dtc-tool .dtc-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('#dtc-tool .dtc-tab').forEach(function (b) {
          b.classList.remove('on');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('on');
        btn.setAttribute('aria-selected', 'true');
        $$('#dtc-tool .dtc-panel').forEach(function (p) {
          p.classList.toggle('on', p.getAttribute('data-panel') === btn.getAttribute('data-tab'));
        });
      });
    });

    /* 입력 변화 → 게이지 갱신 */
    ['#dtc-sal', '#dtc-pension', '#dtc-irp', '#dtc-add'].forEach(function (sel) {
      $(sel).addEventListener('input', refreshGauge);
    });
    $('#dtc-order').addEventListener('change', refreshGauge);

    /* 빠른 금액 버튼 */
    $$('#dtc-quick button').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-amt');
        if (v === 'max') {
          var p = currentPension();
          $('#dtc-add').value = p.st.room > 0 ? String(Math.floor(p.st.room)) : '0';
        } else {
          $('#dtc-add').value = v;
        }
        refreshGauge();
      });
    });
    $$('#dtc-gift-quick button').forEach(function (b) {
      b.addEventListener('click', function () {
        $('#dtc-gift').value = b.getAttribute('data-amt');
      });
    });

    /* STEP 1 */
    $('#dtc-pen-sample').addEventListener('click', function () {
      $('#dtc-sal').value = 4800;
      $('#dtc-pension').value = 300;
      $('#dtc-irp').value = 150;
      $('#dtc-add').value = 300;
      $('#dtc-isa').value = '';
      $('#dtc-order').value = 'pension';
      refreshGauge();
      $('#dtc-pen-calc').click();
    });
    $('#dtc-pen-calc').addEventListener('click', function () {
      var p = currentPension();
      var isa = isaCalc(salary(), num($('#dtc-isa').value));
      var box = $('#dtc-pen-res');
      box.innerHTML = renderPension(p.st, p.add, p.alloc, isa, cap());
      box.classList.add('on');
    });

    /* STEP 2 */
    $('#dtc-gift-sample').addEventListener('click', function () {
      $('#dtc-gift').value = 200000;
      $('#dtc-disaster').checked = false;
      $('#dtc-gift-calc').click();
    });
    $('#dtc-gift-calc').addEventListener('click', function () {
      var r = hometownCredit(num($('#dtc-gift').value), $('#dtc-disaster').checked);
      var box = $('#dtc-gift-res');
      box.innerHTML = renderGift(r, salary(), cap());
      box.classList.add('on');
    });

    /* STEP 3 */
    $('#dtc-wrap-sample').addEventListener('click', function () {
      if (salary() <= 0) $('#dtc-sal').value = 4800;
      if (!num($('#dtc-pension').value) && !num($('#dtc-irp').value)) {
        $('#dtc-pension').value = 300;
        $('#dtc-irp').value = 150;
        $('#dtc-add').value = 300;
      }
      if (!num($('#dtc-gift').value)) $('#dtc-gift').value = 200000;
      refreshGauge();
      $('#dtc-wrap-calc').click();
    });
    $('#dtc-wrap-calc').addEventListener('click', function () {
      var p = currentPension();
      var isa = isaCalc(salary(), num($('#dtc-isa').value));
      var gr = hometownCredit(num($('#dtc-gift').value), $('#dtc-disaster').checked);
      var box = $('#dtc-wrap-res');
      box.innerHTML = renderWrap(salary(), p.st, p.add, p.alloc, isa, gr, cap());
      box.classList.add('on');
    });

    /* 체크리스트 줄긋기 */
    $$('#dtc-tool .dtc-ck input').forEach(function (cb) {
      cb.addEventListener('change', function () {
        cb.parentNode.classList.toggle('done', cb.checked);
      });
    });

    refreshGauge();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
