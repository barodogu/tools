/*!
 * 착착도구 · 연말정산 의료비·부양가족 공제 계산기 (2026년 귀속 / 2027년 1월 정산)
 * https://barodogu.blogspot.com  ·  GitHub: barodogu/tools  calc/medical-dependent-tax.js
 * v1.0 (2026-12-03) · 2026년 귀속 소득분 기준
 * ---------------------------------------------------------------------------
 * · 입력한 총급여·가족·의료비는 브라우저 안에서만 계산되며 서버로 전송되지 않습니다.
 * · 본문 마운트: <div id="mdt-tool"></div> 를 넣고 이 스크립트를 불러오면 됩니다.
 * · 계산 기준: 소득세법 §50·§51·§59의2·§59의4, 같은 법 시행령 §118의5 (2026년 귀속)
 * · 매년 바뀌는 숫자(공제액·한도·공제율·세율구간)는 아래 상수에 모아 두었습니다.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  var YEAR = 2026;
  var HOST_ID = 'mdt-tool';

  /* ---------------------------------------------------------------- 숫자·세율 */

  function num(v) {
    var n = parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    return isFinite(n) ? n : 0;
  }
  function won(man) {                       // 만원 단위 → "1,234,000원"
    return Math.round(man * 10000).toLocaleString('ko-KR') + '원';
  }
  function man(v) {                         // 만원 단위 → "1,234만 원"
    var n = Math.round(v * 10) / 10;
    return n.toLocaleString('ko-KR') + '만 원';
  }
  function pct(r) { return Math.round(r * 100) + '%'; }

  // 근로소득공제 (만원 단위, 2026년 귀속)
  function laborDeduction(sal) {
    if (sal <= 0) return 0;
    if (sal <= 500) return sal * 0.7;
    if (sal <= 1500) return 350 + (sal - 500) * 0.4;
    if (sal <= 4500) return 750 + (sal - 1500) * 0.15;
    if (sal <= 10000) return 1200 + (sal - 4500) * 0.05;
    return 1475 + (sal - 10000) * 0.02;
  }

  // 종합소득 산출세액 (만원 단위) — 누진공제 반영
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
  function bracketRate(base) {
    if (base <= 0) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (base <= BRACKETS[i][0]) return BRACKETS[i][1];
    }
    return 0.45;
  }

  /* 4대보험 근로자 부담분을 총급여의 9%로 근사합니다(소득공제). */
  var INS_RATE = 0.09;

  function taxableBase(sal, personalDeduction) {
    return Math.max(0, sal - laborDeduction(sal) - sal * INS_RATE - personalDeduction);
  }

  /* --------------------------------------------------- 부양가족 인적공제 계산 */

  var REL_LABEL = {
    spouse: '배우자',
    parent: '직계존속',
    child: '자녀·손자녀',
    sibling: '형제자매'
  };

  function ageOf(birthYear) {
    if (!birthYear || birthYear < 1900 || birthYear > YEAR) return null;
    return YEAR - birthYear;               // 2026년 기준 만 나이(생일 무관 근사)
  }

  function ageRequirement(rel, age) {
    // 만 나이 기준: 배우자 없음, 직계존속 60세 이상, 직계비속 20세 이하, 형제자매 20세 이하 또는 60세 이상
    if (rel === 'spouse') return true;
    if (age === null) return true;
    if (rel === 'parent') return age >= 60;
    if (rel === 'child') return age <= 20;
    if (rel === 'sibling') return age <= 20 || age >= 60;
    return true;
  }

  /* rows: [{rel, by, dis, inc, born}] → 인적공제 항목 분해 */
  function analyzeFamily(rows, opts) {
    opts = opts || {};
    var res = {
      lines: [], excluded: [], baseCount: 0, baseSum: 0, seniorSum: 0,
      disabledSum: 0, femaleSum: 0, singleSum: 0, children: [], childBase: 0,
      childCreditCount: 0, childBirth: 0, childCredit: 0, extra: 0, total: 0
    };

    // 본인 기본공제
    res.baseCount = 1;
    res.baseSum = 150;
    res.lines.push({ label: '본인 기본공제', amount: 150, sub: '자동 포함' });

    rows.forEach(function (r) {
      var age = ageOf(r.by);
      var depEligible = r.inc && (r.dis || ageRequirement(r.rel, age));
      if (!depEligible) {
        var why = [];
        if (!r.inc) why.push('소득 요건 초과');
        if (!r.dis && !ageRequirement(r.rel, age)) {
          why.push(r.rel === 'parent' ? '만 60세 미만' : (r.rel === 'sibling' ? '나이 요건 밖' : '만 20세 초과'));
        }
        res.excluded.push({ label: REL_LABEL[r.rel], by: r.by, why: why.join(' · ') });
        return;
      }
      res.baseCount += 1;
      res.baseSum += 150;
      var parts = [];
      var add = 0;
      if (age !== null && age >= 70) { res.seniorSum += 100; add += 100; parts.push('경로우대 +100만'); }
      if (r.dis) { res.disabledSum += 200; add += 200; parts.push('장애인 +200만'); }
      res.lines.push({
        label: REL_LABEL[r.rel] + (r.by ? ' (' + r.by + '년생)' : ''),
        amount: 150 + add,
        sub: parts.length ? '기본 150만 · ' + parts.join(' · ') : '기본 150만'
      });
      if (r.rel === 'child') res.children.push(r);
    });

    // 부녀자·한부모 (한부모와 부녀자가 겹치면 한부모만 적용)
    if (opts.single) {
      res.singleSum = 100;
      res.lines.push({ label: '한부모 공제', amount: 100, sub: '종합소득 3,000만 원 이하' });
    } else if (opts.female) {
      res.femaleSum = 50;
      res.lines.push({ label: '부녀자 공제', amount: 50, sub: '종합소득 3,000만 원 이하' });
    }

    // 자녀세액공제 — 기본공제 대상 자녀·손자녀 중 2026년 귀속 기준 만 9세 이상(2016년생 이전)
    var creditKids = res.children.filter(function (r) {
      return r.by > 1900 && r.by <= YEAR - 9 && r.by !== 2017;
    });
    var n = creditKids.length;
    res.childCreditCount = n;
    res.childBase = n === 0 ? 0 : (n === 1 ? 25 : (n === 2 ? 55 : 55 + (n - 3) * 40));

    // 출산·입양 세액공제 — 2026년 출산·입양한 자녀를 출생 순서로 첫째 30 / 둘째 50 / 셋째 이상 70
    var born = res.children.slice().sort(function (a, b) { return a.by - b.by; });
    born.forEach(function (r, i) {
      if (!r.born) return;
      var rank = i + 1;
      res.childBirth += rank === 1 ? 30 : (rank === 2 ? 50 : 70);
    });

    res.childCredit = res.childBase + res.childBirth;
    res.extra = res.baseSum - 150 + res.seniorSum + res.disabledSum + res.femaleSum + res.singleSum;
    res.total = res.baseSum + res.seniorSum + res.disabledSum + res.femaleSum + res.singleSum;
    return res;
  }

  /* 인적공제를 한 사람이 받을 때의 예상 절세액 (지방소득세 10% 포함) */
  function familySaving(sal, extra) {
    if (sal <= 0) return { saving: 0, rate: 0, before: 0, after: 0 };
    var before = incomeTax(taxableBase(sal, 150));
    var after = incomeTax(taxableBase(sal, 150 + extra));
    return {
      saving: (before - after) * 1.1,
      rate: bracketRate(taxableBase(sal, 150 + extra)),
      before: before,
      after: after
    };
  }

  /* ------------------------------------------------------- 의료비 세액공제 계산 */

  var MED = {
    generalLimit: 700,     // 일반 부양가족 의료비 연 700만 원 한도
    glassesLimit: 50,      // 시력보정용 안경·콘택트렌즈 1인당 연 50만 원
    postpartumLimit: 200,  // 산후조리원 출산 1회당 200만 원
    rate: 0.15, rateImmature: 0.20, rateInfertility: 0.30
  };

  /*
   * v: {general, self, immature, infertility, glasses, glassesN, postpartum, deduct}
   * 문턱(총급여 3%) 차감 순서: 일반 → 본인·65세·6세·장애인 등 → 미숙아 → 난임 (소득세법 §59의4②)
   */
  function medicalCredit(sal, v) {
    var general = num(v.general);
    var self = num(v.self);
    var immature = num(v.immature);
    var infertility = num(v.infertility);
    var glasses = Math.min(num(v.glasses), MED.glassesLimit) * Math.max(0, num(v.glassesN));
    var postpartum = Math.min(num(v.postpartum), MED.postpartumLimit);

    general += glasses + postpartum;

    // 실손보험금·본인부담상한제 환급금은 일반 → 본인 순으로 차감
    var deduct = num(v.deduct);
    var d1 = Math.min(general, deduct); general -= d1; deduct -= d1;
    var d2 = Math.min(self, deduct); self -= d2; deduct -= d2;
    var d3 = Math.min(immature, deduct); immature -= d3; deduct -= d3;
    var d4 = Math.min(infertility, deduct); infertility -= d4;

    var threshold = Math.max(0, sal) * 0.03;
    var spend = general + self + immature + infertility;

    // 1) 일반: 문턱 초과분에 700만 원 한도
    var r1 = Math.min(MED.generalLimit, Math.max(0, general - threshold));
    var carry = Math.max(0, threshold - general);
    // 2) 본인·6세 이하·65세 이상·장애인·산정특례: 한도 없음
    var r2 = Math.max(0, self - carry);
    carry = Math.max(0, carry - self);
    // 3) 미숙아·선천성이상아: 20%, 한도 없음
    var r3 = Math.max(0, immature - carry);
    carry = Math.max(0, carry - immature);
    // 4) 난임시술비: 30%, 한도 없음
    var r4 = Math.max(0, infertility - carry);

    var credit = r1 * MED.rate + r2 * MED.rate + r3 * MED.rateImmature + r4 * MED.rateInfertility;

    return {
      threshold: threshold,
      spend: spend,
      glasses: glasses,
      postpartum: postpartum,
      rows: [
        { key: '일반 부양가족 의료비', spend: general, applied: r1, rate: MED.rate, note: '연 700만 원 한도' },
        { key: '본인·65세↑·6세↓·장애인·산정특례', spend: self, applied: r2, rate: MED.rate, note: '한도 없음' },
        { key: '미숙아·선천성이상아', spend: immature, applied: r3, rate: MED.rateImmature, note: '한도 없음' },
        { key: '난임시술비', spend: infertility, applied: r4, rate: MED.rateInfertility, note: '한도 없음' }
      ],
      credit: credit,
      creditWithLocal: credit * 1.1
    };
  }

  /* --------------------------------------------------------------- 돔 헬퍼 */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var ROW_TEMPLATE =
    '<div class="mdt-row">' +
      '<select class="mdt-rel" aria-label="관계">' +
        '<option value="spouse">배우자</option>' +
        '<option value="parent">부모·조부모</option>' +
        '<option value="child" selected>자녀·손자녀</option>' +
        '<option value="sibling">형제자매</option>' +
      '</select>' +
      '<input class="mdt-by" type="number" inputmode="numeric" min="1920" max="2026" value="2016" aria-label="출생연도" />' +
      '<label class="mdt-mini"><input type="checkbox" class="mdt-dis" /> 장애인</label>' +
      '<label class="mdt-mini"><input type="checkbox" class="mdt-inc" checked /> 소득 100만↓</label>' +
      '<label class="mdt-mini mdt-birth"><input type="checkbox" class="mdt-born" /> 2026 출산·입양</label>' +
      '<button type="button" class="mdt-del" aria-label="이 가족 삭제">×</button>' +
    '</div>';

  var CSS =
    '#mdt-tool{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:18px;margin:14px 0 24px;font-size:15px;color:#111827;line-height:1.6}' +
    '#mdt-tool *{box-sizing:border-box}' +
    '#mdt-tool .mdt-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}' +
    '#mdt-tool .mdt-tab{flex:1 1 160px;min-width:0;padding:11px 12px;border:1px solid #d1d5db;border-radius:11px;background:#f9fafb;color:#374151;font:inherit;font-size:14px;font-weight:700;cursor:pointer;line-height:1.35}' +
    '#mdt-tool .mdt-tab .mdt-tab-n{display:block;font-size:12px;font-weight:600;color:#9ca3af;margin-bottom:2px}' +
    '#mdt-tool .mdt-tab.on{background:#2563eb;border-color:#2563eb;color:#fff}' +
    '#mdt-tool .mdt-tab.on .mdt-tab-n{color:#bfdbfe}' +
    '#mdt-tool .mdt-salary{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:12px 14px;margin:0 0 16px}' +
    '#mdt-tool .mdt-salary label{font-weight:700;font-size:14px;color:#1e3a8a;flex:0 0 auto}' +
    '#mdt-tool .mdt-salary input{width:130px;max-width:100%;height:42px;border:1px solid #bfdbfe;border-radius:9px;background:#fff;padding:0 11px;font-size:15px;font-weight:700;color:#111827;text-align:right}' +
    '#mdt-tool .mdt-salary .mdt-hint{font-size:12.5px;color:#3b5f9e;flex:1 1 180px}' +
    '#mdt-tool .mdt-panel{display:none}' +
    '#mdt-tool .mdt-panel.on{display:block}' +
    '#mdt-tool h3.mdt-h{margin:0 0 6px;font-size:17px;color:#1e3a8a}' +
    '#mdt-tool p.mdt-lead{margin:0 0 14px;font-size:14px;color:#4b5563}' +
    '#mdt-tool .mdt-self{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:10px 12px;font-size:14px;font-weight:700;color:#0c4a6e;margin-bottom:10px}' +
    '#mdt-tool .mdt-self span{font-size:12px;font-weight:600;color:#0284c7}' +
    '#mdt-tool .mdt-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;border:1px solid #e5e7eb;border-radius:11px;padding:10px;margin-bottom:8px;background:#fcfcfd}' +
    '#mdt-tool .mdt-row select{flex:1 1 132px;min-width:0;height:40px;border:1px solid #d1d5db;border-radius:9px;background:#fff;padding:0 8px;font:inherit;font-size:14px}' +
    '#mdt-tool .mdt-row input.mdt-by{flex:0 1 92px;width:92px;height:40px;border:1px solid #d1d5db;border-radius:9px;padding:0 9px;font:inherit;font-size:14px;text-align:center;background:#fff}' +
    '#mdt-tool .mdt-mini{display:inline-flex;align-items:center;gap:5px;font-size:13px;color:#374151;white-space:nowrap;cursor:pointer;padding:6px 8px;border:1px solid #e5e7eb;border-radius:8px;background:#fff}' +
    '#mdt-tool .mdt-mini input{margin:0;width:15px;height:15px}' +
    '#mdt-tool .mdt-del{margin-left:auto;width:32px;height:32px;border:1px solid #fecaca;border-radius:8px;background:#fff;color:#dc2626;font-size:17px;line-height:1;cursor:pointer;flex:0 0 auto}' +
    '#mdt-tool .mdt-del:hover{background:#fef2f2}' +
    '#mdt-tool .mdt-add{width:100%;height:42px;border:1px dashed #93c5fd;border-radius:10px;background:#f8fbff;color:#2563eb;font:inherit;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:12px}' +
    '#mdt-tool .mdt-add:hover{background:#eff6ff}' +
    '#mdt-tool .mdt-checks{display:flex;flex-direction:column;gap:8px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:11px;padding:12px;margin-bottom:12px;font-size:13.5px}' +
    '#mdt-tool .mdt-checks label{display:flex;align-items:flex-start;gap:8px;cursor:pointer}' +
    '#mdt-tool .mdt-checks input{margin:3px 0 0;width:16px;height:16px;flex:0 0 auto}' +
    '#mdt-tool .mdt-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}' +
    '#mdt-tool .mdt-field{min-width:0}' +
    '#mdt-tool .mdt-field label{display:block;font-size:13px;font-weight:700;color:#374151;margin-bottom:4px}' +
    '#mdt-tool .mdt-field input{width:100%;height:42px;border:1px solid #d1d5db;border-radius:9px;padding:0 11px;font:inherit;font-size:15px;text-align:right;background:#fff}' +
    '#mdt-tool .mdt-field .mdt-unit{font-size:12px;color:#9ca3af;font-weight:600}' +
    '#mdt-tool .mdt-field input:focus,#mdt-tool .mdt-salary input:focus,#mdt-tool .mdt-row input:focus,#mdt-tool .mdt-row select:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.13)}' +
    '#mdt-tool .mdt-sub2{font-size:12px;color:#6b7280;margin-top:3px;line-height:1.45}' +
    '#mdt-tool .mdt-btns{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}' +
    '#mdt-tool .mdt-btn-main{flex:1 1 190px;height:48px;border:0;border-radius:11px;background:#2563eb;color:#fff;font:inherit;font-size:15px;font-weight:700;cursor:pointer}' +
    '#mdt-tool .mdt-btn-main:hover{background:#1d4ed8}' +
    '#mdt-tool .mdt-btn-sub{flex:0 1 150px;height:48px;border:1px solid #d1d5db;border-radius:11px;background:#fff;color:#374151;font:inherit;font-size:14px;font-weight:600;cursor:pointer}' +
    '#mdt-tool .mdt-btn-sub:hover{background:#f9fafb}' +
    '#mdt-tool .mdt-res{display:none;margin-top:18px;border-top:1px solid #e5e7eb;padding-top:16px}' +
    '#mdt-tool .mdt-res.on{display:block}' +
    '#mdt-tool .mdt-banner{background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:13px 14px;color:#1e3a8a;font-weight:700;font-size:15px;line-height:1.55;margin-bottom:12px}' +
    '#mdt-tool .mdt-banner small{display:block;font-size:12.5px;font-weight:600;color:#3b5f9e;margin-top:3px}' +
    '#mdt-tool .mdt-banner.warn{background:#fff7ed;border-color:#fed7aa;color:#9a3412}' +
    '#mdt-tool .mdt-banner.warn small{color:#b45309}' +
    '#mdt-tool .mdt-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}' +
    '#mdt-tool .mdt-kpi{border:1px solid #e5e7eb;border-radius:12px;padding:12px;background:#fff}' +
    '#mdt-tool .mdt-kpi span{display:block;font-size:12.5px;color:#6b7280;font-weight:600;margin-bottom:4px}' +
    '#mdt-tool .mdt-kpi span small{display:block;font-size:11px;color:#9ca3af;font-weight:600;margin-top:1px}' +
    '#mdt-tool .mdt-tab .mdt-short{display:none}' +
    '#mdt-tool .mdt-row .mdt-birth{display:none}' +
    '#mdt-tool .mdt-row.is-child .mdt-birth{display:inline-flex}' +
    '#mdt-tool .mdt-kpi b{font-size:19px;font-weight:800;color:#111827;letter-spacing:-.3px}' +
    '#mdt-tool .mdt-kpi.win{border:2px solid #2563eb;background:#f8fbff}' +
    '#mdt-tool .mdt-kpi.win b{color:#2563eb}' +
    '#mdt-tool .mdt-list{list-style:none;margin:0 0 12px;padding:0;font-size:14px}' +
    '#mdt-tool .mdt-list li{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px dashed #e5e7eb;line-height:1.5}' +
    '#mdt-tool .mdt-list li:last-child{border-bottom:0}' +
    '#mdt-tool .mdt-list li b{flex:0 0 auto;font-weight:700;color:#111827}' +
    '#mdt-tool .mdt-list li .mdt-sub{display:block;font-size:12px;color:#6b7280;font-weight:500}' +
    '#mdt-tool .mdt-list li.mdt-x{border-bottom:0;padding:4px 0;display:block;font-size:12.5px;color:#b45309;background:#fffbeb;border-radius:8px;padding:8px 10px;margin-top:6px}' +
    '#mdt-tool .mdt-mtable{width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:12px}' +
    '#mdt-tool .mdt-mtable th,#mdt-tool .mdt-mtable td{padding:9px 6px;border-bottom:1px solid #e5e7eb;text-align:right;vertical-align:top}' +
    '#mdt-tool .mdt-mtable th{font-size:12.5px;color:#6b7280;font-weight:700;border-bottom:2px solid #bfdbfe;white-space:nowrap}' +
    '#mdt-tool .mdt-mtable td:first-child,#mdt-tool .mdt-mtable th:first-child{text-align:left;padding-left:0}' +
    '#mdt-tool .mdt-mtable td .mdt-sub{display:block;font-size:11.5px;color:#9ca3af;font-weight:500}' +
    '#mdt-tool .mdt-mtable tfoot td{font-weight:800;border-bottom:0;border-top:2px solid #bfdbfe;color:#1e3a8a;font-size:14px}' +
    '#mdt-tool .mdt-note{font-size:12.5px;color:#6b7280;line-height:1.65;background:#f9fafb;border-radius:10px;padding:11px 12px;margin:12px 0 0}' +
    '#mdt-tool .mdt-note b{color:#374151}' +
    '#mdt-tool .mdt-couple{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '#mdt-tool .mdt-cc{border:1px solid #e5e7eb;border-radius:12px;padding:13px;background:#fff}' +
    '#mdt-tool .mdt-cc.win{border:2px solid #2563eb;background:#f8fbff}' +
    '#mdt-tool .mdt-cc h4{margin:0 0 8px;font-size:14px;color:#374151}' +
    '#mdt-tool .mdt-cc .mdt-big{font-size:20px;font-weight:800;color:#111827;letter-spacing:-.3px;margin-bottom:6px}' +
    '#mdt-tool .mdt-cc.win .mdt-big{color:#2563eb}' +
    '#mdt-tool .mdt-cc .mdt-sub{display:block;font-size:12.5px;color:#6b7280;line-height:1.5}' +
    '#mdt-tool .mdt-split{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}' +
    '#mdt-tool .mdt-foot{margin-top:14px;font-size:12px;color:#9ca3af;line-height:1.6}' +
    '@media(max-width:600px){' +
      '#mdt-tool{padding:14px;border-radius:14px}' +
      '#mdt-tool .mdt-tab{flex:1 1 120px;font-size:13.5px;padding:9px 10px}' +
      '#mdt-tool .mdt-tab .mdt-long{display:none}' +
      '#mdt-tool .mdt-tab .mdt-short{display:inline}' +
      '#mdt-tool .mdt-grid2,#mdt-tool .mdt-couple,#mdt-tool .mdt-split{grid-template-columns:1fr}' +
      '#mdt-tool .mdt-salary input{width:100%;flex:1 1 120px}' +
      '#mdt-tool .mdt-btn-main,#mdt-tool .mdt-btn-sub{flex:1 1 100%}' +
      '#mdt-tool .mdt-row select{flex:1 1 120px}' +
      '#mdt-tool .mdt-mtable{font-size:12.5px}' +
      '#mdt-tool .mdt-mtable th,#mdt-tool .mdt-mtable td{padding:8px 4px}' +
      '#mdt-tool .mdt-mtable th:nth-child(2),#mdt-tool .mdt-mtable td:nth-child(2){display:none}' +
    '}';

  var HTML =
    '<style>' + CSS + '</style>' +
    '<div class="mdt-tabs" role="tablist" aria-label="계산 종류">' +
      '<button type="button" class="mdt-tab on" data-tab="family" role="tab" aria-selected="true"><span class="mdt-tab-n">STEP 1</span><span class="mdt-long">부양가족 인적공제</span><span class="mdt-short">부양가족</span></button>' +
      '<button type="button" class="mdt-tab" data-tab="medical" role="tab" aria-selected="false"><span class="mdt-tab-n">STEP 2</span><span class="mdt-long">의료비 세액공제</span><span class="mdt-short">의료비</span></button>' +
      '<button type="button" class="mdt-tab" data-tab="couple" role="tab" aria-selected="false"><span class="mdt-tab-n">STEP 3</span><span class="mdt-long">맞벌이 몰아주기</span><span class="mdt-short">맞벌이</span></button>' +
    '</div>' +

    '<div class="mdt-salary">' +
      '<label for="mdt-sal">내 총급여</label>' +
      '<input id="mdt-sal" type="number" inputmode="numeric" min="0" step="100" placeholder="예: 4800" />' +
      '<span class="mdt-hint">만원 단위 · 연봉에서 식대 등 비과세 소득을 뺀 금액</span>' +
    '</div>' +

    /* ---------------- STEP 1 ---------------- */
    '<section class="mdt-panel on" data-panel="family">' +
      '<h3 class="mdt-h">1. 부양가족 인적공제</h3>' +
      '<p class="mdt-lead">본인 기본공제 150만 원은 자동으로 들어갑니다. 가족을 추가하고 출생연도와 소득 요건만 확인하세요.</p>' +
      '<div class="mdt-self">본인 기본공제 150만 원 <span>자동 포함</span></div>' +
      '<div id="mdt-rows"></div>' +
      '<button type="button" class="mdt-add" id="mdt-add">+ 가족 추가</button>' +
      '<div class="mdt-checks">' +
        '<label><input type="checkbox" id="mdt-female" /> 부녀자 공제 — 종합소득 3,000만 원 이하 여성 세대주, 50만 원</label>' +
        '<label><input type="checkbox" id="mdt-single" /> 한부모 공제 — 종합소득 3,000만 원 이하, 배우자 없이 자녀·입양자를 키우는 경우 100만 원 (부녀자와 겹치면 이쪽만)</label>' +
      '</div>' +
      '<div class="mdt-btns">' +
        '<button type="button" class="mdt-btn-main" id="mdt-fam-calc">인적공제·절세액 계산하기</button>' +
        '<button type="button" class="mdt-btn-sub" id="mdt-fam-sample">예시로 채워보기</button>' +
      '</div>' +
      '<div class="mdt-res" id="mdt-fam-res"></div>' +
    '</section>' +

    /* ---------------- STEP 2 ---------------- */
    '<section class="mdt-panel" data-panel="medical">' +
      '<h3 class="mdt-h">2. 의료비 세액공제</h3>' +
      '<p class="mdt-lead">지출한 의료비에서 실손보험금을 빼고, 총급여 3%를 넘는 금액에만 공제가 적용됩니다. 금액은 모두 <b>만원</b> 단위입니다.</p>' +
      '<div class="mdt-grid2">' +
        '<div class="mdt-field"><label for="mdt-m-general">일반 부양가족 의료비 <span class="mdt-unit">(700만 원 한도)</span></label><input id="mdt-m-general" type="number" inputmode="numeric" min="0" placeholder="예: 300" /></div>' +
        '<div class="mdt-field"><label for="mdt-m-self">본인·65세↑·6세↓·장애인·산정특례</label><input id="mdt-m-self" type="number" inputmode="numeric" min="0" placeholder="예: 150" /><div class="mdt-sub2">한도 없이 전액 공제 대상</div></div>' +
        '<div class="mdt-field"><label for="mdt-m-immature">미숙아·선천성이상아</label><input id="mdt-m-immature" type="number" inputmode="numeric" min="0" placeholder="없으면 비워두기" /><div class="mdt-sub2">공제율 20%</div></div>' +
        '<div class="mdt-field"><label for="mdt-m-infertility">난임시술비</label><input id="mdt-m-infertility" type="number" inputmode="numeric" min="0" placeholder="없으면 비워두기" /><div class="mdt-sub2">공제율 30%</div></div>' +
        '<div class="mdt-field"><label for="mdt-m-glasses">안경·콘택트렌즈 <span class="mdt-unit">(1인당 50만 원)</span></label><input id="mdt-m-glasses" type="number" inputmode="numeric" min="0" placeholder="예: 40" /></div>' +
        '<div class="mdt-field"><label for="mdt-m-glassesn">안경 구입 인원</label><input id="mdt-m-glassesn" type="number" inputmode="numeric" min="0" max="10" placeholder="예: 2" /></div>' +
        '<div class="mdt-field"><label for="mdt-m-postpartum">산후조리원 <span class="mdt-unit">(출산 1회 200만 원)</span></label><input id="mdt-m-postpartum" type="number" inputmode="numeric" min="0" placeholder="예: 250" /></div>' +
        '<div class="mdt-field"><label for="mdt-m-deduct">실손보험금+본인부담상한제 환급금</label><input id="mdt-m-deduct" type="number" inputmode="numeric" min="0" placeholder="받은 금액 합계" /><div class="mdt-sub2">의료비에서 먼저 차감</div></div>' +
      '</div>' +
      '<div class="mdt-btns">' +
        '<button type="button" class="mdt-btn-main" id="mdt-med-calc">의료비 세액공제 계산하기</button>' +
        '<button type="button" class="mdt-btn-sub" id="mdt-med-sample">예시로 채워보기</button>' +
      '</div>' +
      '<div class="mdt-res" id="mdt-med-res"></div>' +
    '</section>' +

    /* ---------------- STEP 3 ---------------- */
    '<section class="mdt-panel" data-panel="couple">' +
      '<h3 class="mdt-h">3. 맞벌이 몰아주기 비교</h3>' +
      '<p class="mdt-lead">배우자 총급여를 넣으면, 위에서 입력한 의료비와 부양가족을 <b>누구에게 몰아줄 때</b> 환급이 가장 큰지 숫자로 비교합니다.</p>' +
      '<div class="mdt-field" style="margin-bottom:12px"><label for="mdt-spouse-sal">배우자 총급여 (만원)</label><input id="mdt-spouse-sal" type="number" inputmode="numeric" min="0" step="100" placeholder="예: 3200" /></div>' +
      '<div class="mdt-btns">' +
        '<button type="button" class="mdt-btn-main" id="mdt-couple-calc">몰아주기 비교하기</button>' +
        '<button type="button" class="mdt-btn-sub" id="mdt-couple-sample">예시로 채워보기</button>' +
      '</div>' +
      '<div class="mdt-res" id="mdt-couple-res"></div>' +
      '<div class="mdt-note">부양가족 등록은 한쪽만 할 수 있어, 의료비와 인적공제를 서로 다른 사람에게 나눠 받으려면 그 가족을 <b>누구의 부양가족으로 올릴지</b> 먼저 정해야 합니다. 본인 의료비는 각자 따로 받습니다.</div>' +
    '</section>' +

    '<div class="mdt-foot">🔒 입력한 급여·가족·의료비는 서버로 전송되지 않고 지금 보는 브라우저 안에서만 계산됩니다. 결과는 2026년 귀속 세법 기준 <b>모의 계산</b>이며, 최종 금액은 홈택스 연말정산 간소화 자료와 회사 정산 결과로 확인하세요.<br>대략 계산이에요 · 착착도구 barodogu.blogspot.com</div>';

  /* ------------------------------------------------------------ 렌더·이벤트 */

  function salary() {
    var s = num($('#mdt-sal').value);
    return s > 0 ? s : 0;
  }

  function readRows() {
    return $$('#mdt-rows .mdt-row').map(function (r) {
      return {
        rel: $('.mdt-rel', r).value,
        by: parseInt($('.mdt-by', r).value, 10) || 0,
        dis: $('.mdt-dis', r).checked,
        inc: $('.mdt-inc', r).checked,
        born: $('.mdt-born', r).checked
      };
    });
  }

  function readMedical() {
    return {
      general: num($('#mdt-m-general').value),
      self: num($('#mdt-m-self').value),
      immature: num($('#mdt-m-immature').value),
      infertility: num($('#mdt-m-infertility').value),
      glasses: num($('#mdt-m-glasses').value),
      glassesN: num($('#mdt-m-glassesn').value),
      postpartum: num($('#mdt-m-postpartum').value),
      deduct: num($('#mdt-m-deduct').value)
    };
  }

  function renderFamily(res, sal) {
    var s = 0;
    if (sal > 0 && res.extra > 0) {
      s = familySaving(sal, res.extra).saving;
    }

    var html = '';
    html += '<div class="mdt-banner">인적공제 합계 ' + man(res.total) +
      '<small>기본공제 ' + res.baseCount + '명 ' + man(res.baseSum) +
      (res.seniorSum ? ' · 경로우대 ' + man(res.seniorSum) : '') +
      (res.disabledSum ? ' · 장애인 ' + man(res.disabledSum) : '') +
      (res.femaleSum ? ' · 부녀자 ' + man(res.femaleSum) : '') +
      (res.singleSum ? ' · 한부모 ' + man(res.singleSum) : '') + '</small></div>';

    html += '<ul class="mdt-list">';
    res.lines.forEach(function (l) {
      html += '<li><span>' + esc(l.label) + '<span class="mdt-sub">' + esc(l.sub) + '</span></span><b>' + man(l.amount) + '</b></li>';
    });
    res.excluded.forEach(function (x) {
      html += '<li class="mdt-x">' + esc(x.label) + (x.by ? ' (' + x.by + '년생)' : '') +
        ' — 기본공제 제외: ' + esc(x.why) + '. 이 가족의 의료비는 2번 탭에서 공제받을 수 있어요.</li>';
    });
    html += '</ul>';

    html += '<div class="mdt-kpis">';
    html += '<div class="mdt-kpi"><span>인적공제 합계</span><b>' + man(res.total) + '</b></div>';
    html += '<div class="mdt-kpi"><span>자녀세액공제</span><b>' + man(res.childCredit) + '</b></div>';
    if (sal > 0) {
      html += '<div class="mdt-kpi win"><span>인적공제 예상 절세액<small> (지방세 포함)</small></span><b>' + won(s) + '</b></div>';
    } else {
      html += '<div class="mdt-kpi"><span>인적공제 예상 절세액</span><b>총급여 입력 필요</b></div>';
    }
    html += '</div>';

    if (res.childCredit > 0) {
      html += '<div class="mdt-note">자녀세액공제 <b>' + man(res.childBase) + '</b>' +
        ' (세액공제 대상 자녀·손자녀 ' + res.childCreditCount + '명 기준)' +
        (res.childBirth ? ' + 출산·입양 ' + man(res.childBirth) : '') +
        ' — 세액공제라서 과세표준과 상관없이 세금에서 바로 빠집니다. 2026년 귀속은 <b>만 9세 이상(2016년생 이전)</b> 자녀부터 적용되고 2017년생은 빠집니다.</div>';
    }
    if (sal > 0) {
      var t = familySaving(sal, res.extra);
      html += '<div class="mdt-note">총급여 ' + man(sal) + ' 기준 한계세율 <b>' + pct(t.rate) +
        '</b>. 근로소득공제와 4대보험료(총급여의 9% 근사)를 반영한 과세표준 ' + man(taxableBase(sal, 150 + res.extra)) +
        '으로 계산했습니다. 다른 소득공제·세액공제는 반영하지 않은 근사치입니다.</div>';
    }
    return html;
  }

  function renderMedical(res, sal) {
    var html = '';
    if (sal <= 0) {
      return '<div class="mdt-banner warn">총급여를 먼저 입력해 주세요. 총급여의 3%가 공제 문턱이 됩니다.</div>';
    }
    html += '<div class="mdt-banner">' + (res.credit > 0
      ? '의료비 세액공제 ' + won(res.credit) + ' <small>지방소득세 포함하면 약 ' + won(res.creditWithLocal) + ' 환급 체감</small>'
      : (res.spend > 0
        ? '공제 문턱을 넘지 못해 세액공제가 없습니다 <small>문턱 ' + won(res.threshold) + '까지 약 ' + won(Math.max(0, res.threshold - res.spend)) + ' 남았어요</small>'
        : '의료비를 입력하면 세액공제액을 계산합니다 <small>총급여 3% 문턱 ' + won(res.threshold) + '</small>')) + '</div>';

    html += '<table class="mdt-mtable"><thead><tr><th>대상</th><th>지출(차감 후)</th><th>인정액</th><th>세액공제</th></tr></thead><tbody>';
    res.rows.forEach(function (r) {
      html += '<tr><td>' + esc(r.key) + '<span class="mdt-sub">' + pct(r.rate) + ' · ' + esc(r.note) + '</span></td>' +
        '<td>' + (r.spend ? man(r.spend) : '-') + '</td>' +
        '<td>' + (r.applied ? man(r.applied) : '-') + '</td>' +
        '<td>' + (r.applied ? man(r.applied * r.rate) : '-') + '</td></tr>';
    });
    html += '</tbody><tfoot><tr><td>합계</td><td>' + man(res.spend) + '</td><td>' + man(res.rows.reduce(function (a, r) { return a + r.applied; }, 0)) +
      '</td><td>' + man(res.credit) + '</td></tr></tfoot></table>';

    html += '<div class="mdt-kpis">' +
      '<div class="mdt-kpi"><span>총급여 3% 문턱</span><b>' + won(res.threshold) + '</b></div>' +
      '<div class="mdt-kpi"><span>세액공제</span><b>' + won(res.credit) + '</b></div>' +
      '<div class="mdt-kpi win"><span>지방세 포함 체감</span><b>' + won(res.creditWithLocal) + '</b></div>' +
      '</div>';

    html += '<div class="mdt-note">문턱 차감 순서는 소득세법 §59의4② 그대로 <b>일반 → 본인·65세·6세·장애인 등 → 미숙아 → 난임</b>입니다. ' +
      '안경·렌즈는 1인당 50만 원, 산후조리원은 출산 1회당 200만 원까지만 반영했고, 실손보험금·본인부담상한제 환급금은 일반 의료비부터 차감했습니다. ' +
      '부양가족이 아니어도 <b>나이·소득 제한 없이</b> 가족의 의료비를 공제받을 수 있습니다.</div>';
    return html;
  }

  function renderCouple(sal, spouseSal, med) {
    if (sal <= 0 || spouseSal <= 0) {
      return '<div class="mdt-banner warn">내 총급여와 배우자 총급여를 모두 입력해 주세요.</div>';
    }
    // 맞벌이는 배우자 기본공제를 서로 받을 수 없습니다.
    var rows = readRows().filter(function (r) { return r.rel !== 'spouse'; });
    var famCouple = analyzeFamily(rows, { female: $('#mdt-female').checked, single: $('#mdt-single').checked });
    var extra = famCouple.extra;

    var m1 = medicalCredit(sal, med);
    var m2 = medicalCredit(spouseSal, med);
    var f1 = familySaving(sal, extra);
    var f2 = familySaving(spouseSal, extra);

    var optA = m1.creditWithLocal + f1.saving;   // 본인에게 몰아주기 (만원)
    var optB = m2.creditWithLocal + f2.saving;   // 배우자에게 몰아주기
    var bestMed = Math.max(m1.creditWithLocal, m2.creditWithLocal);
    var bestFam = Math.max(f1.saving, f2.saving);
    var best = bestMed + bestFam;
    var winA = optA >= optB;

    var html = '<div class="mdt-banner">' + (winA ? '본인' : '배우자') + '에게 몰아주는 쪽이 약 ' +
      won(Math.abs(optA - optB)) + ' 더 유리해요<small>' +
      (best > Math.max(optA, optB) ? '나누면 최대 ' + won(best - Math.max(optA, optB)) + ' 더 아낄 수 있습니다' : '지금 조건에서는 한쪽으로 모으는 게 가장 큽니다') +
      '</small></div>';

    html += '<div class="mdt-couple">';
    html += '<div class="mdt-cc' + (winA ? ' win' : '') + '"><h4>본인에게 몰아주기</h4><div class="mdt-big">' + won(optA) + '</div>' +
      '<span class="mdt-sub">의료비 ' + won(m1.creditWithLocal) + ' + 인적공제 ' + won(f1.saving) + ' (한계세율 ' + pct(f1.rate) + ')</span></div>';
    html += '<div class="mdt-cc' + (!winA ? ' win' : '') + '"><h4>배우자에게 몰아주기</h4><div class="mdt-big">' + won(optB) + '</div>' +
      '<span class="mdt-sub">의료비 ' + won(m2.creditWithLocal) + ' + 인적공제 ' + won(f2.saving) + ' (한계세율 ' + pct(f2.rate) + ')</span></div>';
    html += '</div>';

    html += '<div class="mdt-list" style="margin-top:12px">';
    html += '<li><span>의료비 문턱 (총급여 3%)<span class="mdt-sub">본인 ' + won(sal * 0.03) + ' · 배우자 ' + won(spouseSal * 0.03) + '</span></span><b>' +
      (m1.creditWithLocal >= m2.creditWithLocal ? '본인 유리' : '배우자 유리') + '</b></li>';
    html += '<li><span>의료비 세액공제 차이<span class="mdt-sub">문턱이 낮은 쪽에 몰아주면 공제 대상 금액이 커집니다</span></span><b>' + won(Math.abs(m1.creditWithLocal - m2.creditWithLocal)) + '</b></li>';
    html += '<li><span>인적공제 절세액 차이<span class="mdt-sub">부양가족 공제 ' + man(extra) + ' × 한계세율</span></span><b>' + won(Math.abs(f1.saving - f2.saving)) + '</b></li>';
    html += '<li><span>자녀세액공제<span class="mdt-sub">누가 받아도 금액이 같습니다</span></span><b>' + man(famCouple.childCredit) + '</b></li>';
    html += '</div>';

    html += '<div class="mdt-note">나눠 받을 때의 최대치는 <b>의료비는 문턱이 낮은 쪽(' + (m1.creditWithLocal >= m2.creditWithLocal ? '본인' : '배우자') +
      ')</b>, <b>인적공제는 한계세율이 높은 쪽(' + (f1.saving >= f2.saving ? '본인' : '배우자') + ')</b>에 두는 조합입니다. ' +
      '다만 부양가족 등록은 한쪽만 가능하므로, 실제로는 그 가족을 누구 것으로 올릴지 정해야 합니다.</div>';
    return html;
  }

  /* ------------------------------------------------------------------- 초기화 */

  function init() {
    var root = document.getElementById(HOST_ID);
    if (!root) return;
    root.innerHTML = HTML;

    function addRow(preset) {
      var wrap = document.createElement('div');
      wrap.innerHTML = ROW_TEMPLATE;
      var row = wrap.firstChild;
      if (preset) {
        $('.mdt-rel', row).value = preset.rel || 'child';
        if (preset.by) $('.mdt-by', row).value = preset.by;
        if (preset.dis) $('.mdt-dis', row).checked = true;
        if (preset.born) $('.mdt-born', row).checked = true;
        if (preset.inc === false) $('.mdt-inc', row).checked = false;
      }
      row.classList.toggle('is-child', $('.mdt-rel', row).value === 'child');
      $('#mdt-rows').appendChild(row);
    }

    addRow({ rel: 'spouse', by: 1987 });
    addRow({ rel: 'child', by: 2016 });

    // 탭
    $$('#mdt-tool .mdt-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('#mdt-tool .mdt-tab').forEach(function (b) {
          b.classList.remove('on');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('on');
        btn.setAttribute('aria-selected', 'true');
        $$('#mdt-tool .mdt-panel').forEach(function (p) {
          p.classList.toggle('on', p.getAttribute('data-panel') === btn.getAttribute('data-tab'));
        });
      });
    });

    // 가족 추가·삭제
    $('#mdt-add').addEventListener('click', function () { addRow({ rel: 'child', by: 2013 }); });
    $('#mdt-rows').addEventListener('click', function (e) {
      var del = e.target.closest ? e.target.closest('.mdt-del') : null;
      if (del) {
        var row = del.closest('.mdt-row');
        if (row) row.parentNode.removeChild(row);
      }
    });
    $('#mdt-rows').addEventListener('change', function (e) {
      var sel = e.target;
      if (sel && sel.classList && sel.classList.contains('mdt-rel')) {
        var row = sel.closest('.mdt-row');
        if (row) row.classList.toggle('is-child', sel.value === 'child');
      }
    });

    // STEP 1
    $('#mdt-fam-sample').addEventListener('click', function () {
      $('#mdt-rows').innerHTML = '';
      addRow({ rel: 'spouse', by: 1987 });
      addRow({ rel: 'parent', by: 1952 });
      addRow({ rel: 'child', by: 2014 });
      addRow({ rel: 'child', by: 2019, born: true });
      $('#mdt-female').checked = false;
      $('#mdt-single').checked = false;
      $('#mdt-fam-calc').click();
    });
    $('#mdt-fam-calc').addEventListener('click', function () {
      var res = analyzeFamily(readRows(), { female: $('#mdt-female').checked, single: $('#mdt-single').checked });
      var box = $('#mdt-fam-res');
      box.innerHTML = renderFamily(res, salary());
      box.classList.add('on');
    });

    // STEP 2
    $('#mdt-med-sample').addEventListener('click', function () {
      $('#mdt-m-general').value = 210;
      $('#mdt-m-self').value = 180;
      $('#mdt-m-immature').value = '';
      $('#mdt-m-infertility').value = '';
      $('#mdt-m-glasses').value = 40;
      $('#mdt-m-glassesn').value = 2;
      $('#mdt-m-postpartum').value = '';
      $('#mdt-m-deduct').value = 90;
      $('#mdt-med-calc').click();
    });
    $('#mdt-med-calc').addEventListener('click', function () {
      var box = $('#mdt-med-res');
      box.innerHTML = renderMedical(medicalCredit(salary(), readMedical()), salary());
      box.classList.add('on');
    });

    // STEP 3
    $('#mdt-couple-sample').addEventListener('click', function () {
      $('#mdt-spouse-sal').value = 3200;
      if (!num($('#mdt-m-general').value) && !num($('#mdt-m-self').value)) {
        $('#mdt-m-general').value = 210;
        $('#mdt-m-self').value = 180;
        $('#mdt-m-deduct').value = 90;
      }
      $('#mdt-couple-calc').click();
    });
    $('#mdt-couple-calc').addEventListener('click', function () {
      var box = $('#mdt-couple-res');
      box.innerHTML = renderCouple(salary(), num($('#mdt-spouse-sal').value), readMedical());
      box.classList.add('on');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
