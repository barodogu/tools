/*!
 * 착착도구 · 텍스트 개인정보 가리기
 * 경로: privacy/text-pii-mask.js
 * ---------------------------------------------------------------------------
 * · 글(문자·문서 발췌·게시글·이력서 등)을 붙여넣으면 주민등록번호·전화번호·
 *   계좌번호·카드번호·사업자등록번호·이메일·주소·이름·생년월일·차량번호·
 *   여권/운전면허번호를 찾아 ● 또는 [항목명]으로 가려 줍니다.
 * · 가림 방식 3가지(뒤만 ● · 전부 ● · [항목명]), 항목별 켜기/끄기,
 *   직접 가릴 단어(이름·회사명 등) 추가. 결과 복사 · TXT 저장.
 * · 입력한 글은 브라우저 안에서만 처리되며 서버로 전송·저장되지 않습니다.
 * · 본문에 <div id="pii-tool"></div> 를 넣고 이 스크립트를 불러오면 됩니다.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  var BRAND = '착착도구';
  var HOST_ID = 'pii-tool';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function rep(ch, n) {
    var s = '';
    for (var i = 0; i < n; i++) s += ch;
    return s;
  }

  /* ============================================================ 항목 정의 */

  var TYPES = [
    { id: 'rrn',     label: '주민등록번호',     short: '주민번호',  color: '#c2410c', bg: '#ffeadb' },
    { id: 'phone',   label: '전화번호',         short: '전화번호',  color: '#0e7490', bg: '#d9f3f9' },
    { id: 'account', label: '계좌번호',         short: '계좌번호',  color: '#6d28d9', bg: '#ece5ff' },
    { id: 'card',    label: '카드번호',         short: '카드번호',  color: '#be123c', bg: '#ffe0e8' },
    { id: 'biz',     label: '사업자등록번호',   short: '사업자번호', color: '#a16207', bg: '#fbeecb' },
    { id: 'email',   label: '이메일',           short: '이메일',    color: '#15803d', bg: '#d9f3e3' },
    { id: 'addr',    label: '주소',             short: '주소',      color: '#1d4ed8', bg: '#dce7ff' },
    { id: 'name',    label: '이름',             short: '이름',      color: '#9333ea', bg: '#f1e2ff' },
    { id: 'birth',   label: '생년월일',         short: '생년월일',  color: '#0f766e', bg: '#d3f3ee' },
    { id: 'car',     label: '차량번호',         short: '차량번호',  color: '#4d7c0f', bg: '#e8f5cf' },
    { id: 'idnum',   label: '여권·운전면허번호', short: '증번호',    color: '#475569', bg: '#e2e9f1' }
  ];
  var CUSTOM = { id: 'custom', label: '직접 가림', short: '직접 가림', color: '#b45309', bg: '#fef3c7' };

  function typeOf(id) {
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i];
    return CUSTOM;
  }

  /* ============================================================ 검증 도우미 */

  function luhnOk(d) {
    var s = 0, alt = false, i, n;
    for (i = d.length - 1; i >= 0; i--) {
      n = d.charCodeAt(i) - 48;
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      s += n;
      alt = !alt;
    }
    return s % 10 === 0;
  }

  function bizOk(d) {
    if (d.length !== 10) return false;
    var w = [1, 3, 7, 1, 3, 7, 1, 3, 5], s = 0, i;
    for (i = 0; i < 9; i++) s += (d.charCodeAt(i) - 48) * w[i];
    s += Math.floor((d.charCodeAt(8) - 48) * 5 / 10);
    return (10 - (s % 10)) % 10 === (d.charCodeAt(9) - 48);
  }

  function validYmd(y, m, d) {
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    var md = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    if (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) && m === 2) md = 29;
    return d <= md;
  }

  function overlapsAny(list, s, e) {
    for (var i = 0; i < list.length; i++) {
      if (s < list[i].end && e > list[i].start) return true;
    }
    return false;
  }

  /* ============================================================ 탐지기 */

  var PROV = '(?:서울(?:특별시)?|부산(?:광역시)?|대구(?:광역시)?|인천(?:광역시)?|광주(?:광역시)?|대전(?:광역시)?|울산(?:광역시)?|세종(?:특별자치시)?|경기(?:도)?|강원(?:특별자치도|도)?|충청북도|충북|충청남도|충남|전라북도|전북|전라남도|전남|경상북도|경북|경상남도|경남|제주(?:특별자치도|도)?)';

  var RE_PROV_ROAD = new RegExp('(' + PROV + ')\\s+(?:[가-힣]+(?:시|군|구)\\s+){1,3}[가-힣0-9]+(?:로|길)\\s?\\d{1,4}(?:-\\d{1,4})?(?:\\s?[가-힣0-9-]+(?:동|호|층|가|번지))?', 'g');
  var RE_PROV_JIBUN = new RegExp('(' + PROV + ')\\s+(?:[가-힣]+(?:시|군|구)\\s+){1,3}[가-힣]+(?:동|읍|면|가)\\s?\\d{1,4}(?:-\\d{1,4})?(?:\\s?[가-힣0-9-]+(?:호|층))?', 'g');

  var STOP_NIM = {};
  ('선생님 부모님 고객님 사장님 대표님 팀장님 과장님 차장님 부장님 실장님 원장님 ' +
   '선배님 후배님 어머님 아버님 기사님 직원님 회원님 방문자님 사용자님 담당자님 ' +
   '관계자님 여러분 교수님 목사님 신부님 감독님 코치님 작가님 박사님 회장님 이사님 ' +
   '조교님 형님 누나 언니 오빠 동생 이모 고모 삼촌 할머니 할아버지 친구님 사모님 ' +
   '하나님 부처님 고객 여러분들').split(' ').forEach(function (w) { STOP_NIM[w] = 1; });

  var DETECTORS = [
    /* 주민등록번호: 생년월일 6자리 + 하이픈 + 성별·뒤 6자리 */
    { id: 'rrn', fn: function (t) {
        var out = [], re = /(^|[^\d])(\d{6}\s?[-–]\s?[1-8]\d{6})(?!\d)/g, m;
        while ((m = re.exec(t))) {
          var tok = m[2], d = tok.replace(/\D/g, '');
          var mm = +d.slice(2, 4), dd = +d.slice(4, 6);
          if (mm < 1 || mm > 12 || dd < 1 || dd > 31) continue;
          var s = m.index + m[1].length;
          out.push({ start: s, end: s + tok.length });
        }
        return out;
      } },

    /* 사업자등록번호: 123-45-67890 (검증숫자 확인) */
    { id: 'biz', fn: function (t) {
        var out = [], re = /(^|[^\d])(\d{3})-(\d{2})-(\d{5})(?![\d-])/g, m;
        while ((m = re.exec(t))) {
          if (!bizOk(m[2] + m[3] + m[4])) continue;
          var s = m.index + m[1].length;
          out.push({ start: s, end: m.index + m[0].length });
        }
        return out;
      } },

    /* 카드번호: 16자리(4-4-4-4) 또는 15자리(4-6-5) + Luhn 검증 */
    { id: 'card', fn: function (t) {
        var out = [], re = /(^|[^\d])((?:\d{4}[-\s]?){3}\d{4}|\d{4}[-\s]?\d{6}[-\s]?\d{5})(?!\d)/g, m;
        while ((m = re.exec(t))) {
          var tok = m[2].replace(/[-\s]+$/, '');
          var d = tok.replace(/\D/g, '');
          if (d.length !== 16 && d.length !== 15) continue;
          if (!luhnOk(d)) continue;
          var s = m.index + m[1].length;
          out.push({ start: s, end: s + tok.length });
        }
        return out;
      } },

    /* 전화번호: 휴대폰(010…)·유선(02…) */
    { id: 'phone', fn: function (t) {
        var out = [], re = /(^|[^\d])((?:01[016789]|0[2-9]\d?))[-.\s]?(\d{3,4})[-.\s]?(\d{4})(?!\d)/g, m;
        while ((m = re.exec(t))) {
          var a = m[2], b = m[3], c = m[4];
          if (/^01/.test(a)) {
            if (b.length !== 4) continue;
            if ((a + b + c).length !== 11) continue;
          }
          var s = m.index + m[1].length;
          out.push({ start: s, end: m.index + m[0].length });
        }
        return out;
      } },

    /* 계좌번호: 은행명 뒤 숫자 또는 하이픈 2~3개 묶음(총 10~14자리) */
    { id: 'account', fn: function (t) {
        var out = [];
        var re1 = /(국민|KB|신한|우리|하나|NH|농협|IBK|기업|카카오뱅크|카카오|케이뱅크|K뱅크|토스뱅크|토스|우체국|새마을|수협|신협|부산|대구|광주|전북|경남|제주|SC제일|씨티)\s?(?:은행)?\s?[:：]?\s?(\d{2,6}(?:-\d{2,6}){1,2}(?:-\d{2,8})?|\d{10,14})(?![\d-])/g, m;
        while ((m = re1.exec(t))) {
          var num = m[2], d = num.replace(/\D/g, '');
          if (d.length < 10 || d.length > 14) continue;
          var s = m.index + m[0].lastIndexOf(num);
          out.push({ start: s, end: s + num.length });
        }
        var re2 = /(^|[^\d-])(\d{2,6}-\d{2,6}-\d{4,8})(?![\d-])/g;
        while ((m = re2.exec(t))) {
          var num2 = m[2], d2 = num2.replace(/\D/g, '');
          if (d2.length < 10 || d2.length > 14) continue;
          var s2 = m.index + m[1].length;
          if (!overlapsAny(out, s2, s2 + num2.length)) out.push({ start: s2, end: s2 + num2.length });
        }
        return out;
      } },

    /* 이메일 */
    { id: 'email', fn: function (t) {
        var out = [], re = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g, m;
        while ((m = re.exec(t))) {
          var tok = m[0], s = m.index;
          while (tok.length > 0 && /[._%+-]/.test(tok.charAt(0))) { tok = tok.slice(1); s++; }
          if (!tok) continue;
          out.push({ start: s, end: s + tok.length });
        }
        return out;
      } },

    /* 주소: 도/시가 앞에 있는 도로명·지번 주소, 도로명만 있는 주소 */
    { id: 'addr', fn: function (t) {
        var out = [], m;
        var pats = [RE_PROV_ROAD, RE_PROV_JIBUN];
        var i, j;
        for (i = 0; i < pats.length; i++) {
          pats[i].lastIndex = 0;
          while ((m = pats[i].exec(t))) {
            var s = m.index, e = m.index + m[0].length;
            if (!overlapsAny(out, s, e)) out.push({ start: s, end: e });
          }
        }
        var reShort = /(^|[^가-힣])([가-힣]{2,6}(?:로|길)\s?\d{1,4}(?:-\d{1,4})?)(\s?[가-힣0-9-]+(?:호|층))?/g;
        while ((m = reShort.exec(t))) {
          var s2 = m.index + m[1].length;
          var e2 = s2 + m[2].length + (m[3] ? m[3].length : 0);
          if (!overlapsAny(out, s2, e2)) out.push({ start: s2, end: e2 });
        }
        return out;
      } },

    /* 생년월일: 1990-01-01 / 1990.1.1 / 1990년 1월 1일 */
    { id: 'birth', fn: function (t) {
        var out = [], m;
        var re1 = /(^|[^\d])((?:19|20)\d{2})\s?([.\-\/])\s?(0?[1-9]|1[0-2])\s?\3\s?(0?[1-9]|[12]\d|3[01])(?!\d)/g;
        while ((m = re1.exec(t))) {
          var y = +m[2], mo = +m[4], da = +m[5];
          if (y < 1920 || y > 2012) continue;
          if (!validYmd(y, mo, da)) continue;
          var s = m.index + m[1].length;
          out.push({ start: s, end: m.index + m[0].length });
        }
        var re2 = /(^|[^\d])((?:19|20)\d{2})년\s?(0?[1-9]|1[0-2])월\s?(0?[1-9]|[12]\d|3[01])일/g;
        while ((m = re2.exec(t))) {
          var y2 = +m[2], mo2 = +m[3], da2 = +m[4];
          if (y2 < 1920 || y2 > 2012) continue;
          if (!validYmd(y2, mo2, da2)) continue;
          var s2 = m.index + m[1].length;
          if (!overlapsAny(out, s2, m.index + m[0].length)) out.push({ start: s2, end: m.index + m[0].length });
        }
        return out;
      } },

    /* 차량번호: 12가 3456 */
    { id: 'car', fn: function (t) {
        var out = [], re = /(^|[^가-힣0-9])(\d{2,3}[가-힣]\s?\d{4})(?!\d)/g, m;
        while ((m = re.exec(t))) {
          var s = m.index + m[1].length;
          out.push({ start: s, end: m.index + m[0].length });
        }
        return out;
      } },

    /* 운전면허번호(12-34-567890-12)·여권번호(대문자 1자 + 숫자 8자) */
    { id: 'idnum', fn: function (t) {
        var out = [], m;
        var reD = /(^|[^\d])(\d{2}-\d{2}-\d{6}-\d{2})(?!\d)/g;
        while ((m = reD.exec(t))) {
          var s = m.index + m[1].length;
          out.push({ start: s, end: m.index + m[0].length });
        }
        var reP = /(^|[^A-Za-z0-9])([MSROD]\d{8})(?![A-Za-z0-9])/g;
        while ((m = reP.exec(t))) {
          var s2 = m.index + m[1].length;
          if (!overlapsAny(out, s2, m.index + m[0].length)) out.push({ start: s2, end: m.index + m[0].length });
        }
        return out;
      } },

    /* 이름: '성명: 홍길동' 같은 표기, '홍길동님·홍길동 귀하' */
    { id: 'name', fn: function (t) {
        var out = [], m;
        var re1 = /(성명|이름|신청인|신청자|계약자|예금주|수령인|수령자|담당자|대표자|작성자|보호자|고객명|환자명|학생명|예약자|지원자|구매자|판매자|보내는\s?사람|받는\s?사람)\s*[:：]?\s*([가-힣]{2,4})(?=\s|$|[,.()\[\]\/·<]|님|씨|귀하)/g;
        while ((m = re1.exec(t))) {
          var nm = m[2];
          var s = m.index + m[0].length - nm.length;
          if (!overlapsAny(out, s, s + nm.length)) out.push({ start: s, end: s + nm.length });
        }
        var re2 = /(^|[^가-힣])([가-힣]{2,4})\s?(?:님|귀하)/g;
        while ((m = re2.exec(t))) {
          var cand = m[2];
          if (STOP_NIM[cand + '님'] || STOP_NIM[cand]) continue;
          var s2 = m.index + m[1].length;
          if (!overlapsAny(out, s2, s2 + cand.length)) out.push({ start: s2, end: s2 + cand.length });
        }
        return out;
      } }
  ];

  function findWord(text, w) {
    var out = [], low = text.toLowerCase(), lw = w.toLowerCase(), i = 0, p;
    if (!lw) return out;
    while ((p = low.indexOf(lw, i)) !== -1) {
      out.push({ start: p, end: p + w.length });
      i = p + lw.length;
    }
    return out;
  }

  function collect(text, st) {
    var all = [], i, k, arr, tk;
    for (i = 0; i < DETECTORS.length; i++) {
      var d = DETECTORS[i];
      if (!st.types[d.id]) continue;
      arr = d.fn(text) || [];
      for (k = 0; k < arr.length; k++) {
        tk = arr[k]; tk.type = d.id; tk.prio = i;
        all.push(tk);
      }
    }
    if (st.custom && st.custom.length) {
      for (i = 0; i < st.custom.length; i++) {
        arr = findWord(text, st.custom[i]);
        for (k = 0; k < arr.length; k++) {
          tk = arr[k]; tk.type = 'custom'; tk.prio = DETECTORS.length;
          all.push(tk);
        }
      }
    }
    all.sort(function (a, b) {
      if (a.start !== b.start) return a.start - b.start;
      if (a.prio !== b.prio) return a.prio - b.prio;
      return b.end - a.end;
    });
    var res = [], last = -1;
    for (i = 0; i < all.length; i++) {
      tk = all[i];
      if (tk.start >= last) { res.push(tk); last = tk.end; }
    }
    return res;
  }

  /* ============================================================ 가림 처리 */

  function maskCharwise(raw, keepFn) {
    var total = 0, i, ch, out = '', di = 0;
    for (i = 0; i < raw.length; i++) {
      ch = raw.charAt(i);
      if (ch >= '0' && ch <= '9') total++;
    }
    for (i = 0; i < raw.length; i++) {
      ch = raw.charAt(i);
      if (ch >= '0' && ch <= '9') {
        out += keepFn(di, total) ? ch : '●';
        di++;
      } else {
        out += ch;
      }
    }
    return out;
  }

  function maskFull(raw) {
    var out = '', i, ch;
    for (i = 0; i < raw.length; i++) {
      ch = raw.charAt(i);
      if (ch === ' ' || ch === '-' || ch === '–' || ch === '.' || ch === '@' || ch === '(' || ch === ')' || ch === ',') out += ch;
      else out += '●';
    }
    return out;
  }

  function maskPartial(type, raw) {
    var i, tokens, at, loc, keep, gs;
    if (type === 'rrn') return maskCharwise(raw, function (i2) { return i2 < 7; });
    if (type === 'biz') return maskCharwise(raw, function (i2) { return i2 < 5; });
    if (type === 'card') return maskCharwise(raw, function (i2, t) { return i2 < 6 || i2 >= t - 4; });
    if (type === 'phone') return maskCharwise(raw, function (i2, t) { return i2 < t - 4; });
    if (type === 'birth') return maskCharwise(raw, function (i2) { return i2 < 4; });
    if (type === 'car') return maskCharwise(raw, function (i2, t) { return i2 < t - 4; });
    if (type === 'idnum') {
      if (/^\d/.test(raw)) return maskCharwise(raw, function (i2) { return i2 < 4; });
      return raw.slice(0, 3) + rep('●', Math.max(1, raw.length - 3));
    }
    if (type === 'email') {
      at = raw.indexOf('@');
      if (at < 0) return maskFull(raw);
      loc = raw.slice(0, at);
      keep = loc.length > 2 ? loc.slice(0, 2) : loc.slice(0, 1);
      return keep + rep('●', Math.max(1, loc.length - keep.length)) + raw.slice(at);
    }
    if (type === 'addr') {
      tokens = raw.split(' ');
      var keepN = tokens.length >= 4 ? 2 : 1;
      for (i = 0; i < tokens.length; i++) {
        if (i < keepN) continue;
        tokens[i] = rep('●', tokens[i].length);
      }
      return tokens.join(' ');
    }
    if (type === 'name' || type === 'custom') {
      if (raw.length <= 1) return '●';
      if (raw.length === 2) return raw.charAt(0) + '●';
      return raw.charAt(0) + rep('●', raw.length - 2) + raw.charAt(raw.length - 1);
    }
    if (type === 'account') {
      gs = raw.split('-');
      if (gs.length === 1) return maskCharwise(raw, function (i2, t) { return i2 < 2 || i2 >= t - 2; });
      for (i = 1; i < gs.length; i++) {
        if (i === gs.length - 1) gs[i] = rep('●', Math.max(0, gs[i].length - 2)) + gs[i].slice(-2);
        else gs[i] = rep('●', gs[i].length);
      }
      return gs.join('-');
    }
    return maskFull(raw);
  }

  function render(text, st) {
    var tokens = collect(text, st);
    var stats = {}, outText = '', html = '', cur = 0, i, tk, raw, masked;
    for (i = 0; i < tokens.length; i++) {
      tk = tokens[i];
      raw = text.slice(tk.start, tk.end);
      if (st.style === 'label') masked = '[' + typeOf(tk.type).label + ']';
      else if (st.style === 'full') masked = maskFull(raw);
      else masked = maskPartial(tk.type, raw);
      outText += text.slice(cur, tk.start) + masked;
      html += esc(text.slice(cur, tk.start)) + '<mark class="pii-mk pii-k-' + tk.type + '">' + esc(masked) + '</mark>';
      cur = tk.end;
      stats[tk.type] = (stats[tk.type] || 0) + 1;
    }
    outText += text.slice(cur);
    html += esc(text.slice(cur));
    return { tokens: tokens, outText: outText, html: html, stats: stats };
  }

  /* ============================================================ 예시 */

  var SAMPLE = [
    '안녕하세요, 지원자: 홍길동',
    '주민등록번호 900101-1234567',
    '연락처 010-1234-5678 / 이메일 hong.gildong@naver.com',
    '주소: 서울특별시 강남구 테헤란로 123',
    '급여 계좌: 국민은행 123456-78-901234 (예금주 홍길동)',
    '결제 카드: 4321-1234-5678-9019 (사업자등록번호 123-45-67891)',
    '생년월일 1990년 1월 1일 · 차량 12가 3456 · 사무실 02-555-1234',
    '담당자 홍길동님이 확인했습니다.'
  ].join('\n');

  /* ============================================================ CSS */

  var CSS = (
    '#pii-tool{background:#fff;border:1px solid #d9e9df;border-radius:16px;padding:16px;margin:14px 0 24px;font-size:15px;line-height:1.6;color:#14251f;font-family:inherit}' +
    '#pii-tool *{box-sizing:border-box}' +
    '#pii-tool .pii-head{background:linear-gradient(135deg,#0f5132 0%,#157a4a 100%);color:#fff;border-radius:14px;padding:15px 17px;margin:0 0 14px}' +
    '#pii-tool .pii-badge{display:inline-block;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:700}' +
    '#pii-tool .pii-title{margin:8px 0 4px;font-size:21px;line-height:1.35;color:#fff;font-weight:800;letter-spacing:-.01em}' +
    '#pii-tool .pii-sub{margin:0;font-size:13px;color:#d9f3e4;line-height:1.65}' +
    '#pii-tool .pii-card{border:1px solid #d9e9df;border-radius:14px;padding:13px;margin:0 0 11px;background:#fbfefc}' +
    '#pii-tool .pii-sec-h{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:800;color:#0f5132;margin:0 0 8px}' +
    '#pii-tool .pii-step{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#0f5132;color:#fff;font-size:12.5px;font-weight:700;flex:0 0 auto}' +
    '#pii-tool .pii-lead{margin:0 0 9px;font-size:12.5px;color:#5b7769;line-height:1.6}' +
    '#pii-tool .pii-mini{font-size:11.5px;color:#7d9a8c;margin-left:auto;font-weight:600}' +
    '#pii-tool .pii-ta{width:100%;border:1px solid #c9e0d4;border-radius:10px;background:#fff;padding:10px 11px;font:inherit;font-size:14.5px;line-height:1.7;color:#132a20;resize:vertical;min-height:150px;display:block}' +
    '#pii-tool .pii-ta:focus{outline:0;border-color:#157a4a;box-shadow:0 0 0 3px rgba(21,122,74,.12)}' +
    '#pii-tool .pii-quickrow{display:flex;flex-wrap:wrap;gap:7px;margin:9px 0 0}' +
    '#pii-tool .pii-quick{border:1px solid #c9e0d4;background:#fff;color:#157a4a;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}' +
    '#pii-tool .pii-quick:active{background:#e6f5ec}' +
    '#pii-tool .pii-chips{display:flex;flex-wrap:wrap;gap:7px}' +
    '#pii-tool .pii-chip{border:1px solid #c9e0d4;background:#fff;color:#6b897b;border-radius:999px;padding:7px 11px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;line-height:1.2}' +
    '#pii-tool .pii-chip .pii-dot{width:8px;height:8px;border-radius:50%;display:inline-block;flex:0 0 auto;background:#fff;border:1.5px solid currentColor}' +
    '#pii-tool .pii-chip.on{background:#0f5132;border-color:#0f5132;color:#fff}' +
    '#pii-tool .pii-chip.on .pii-dot{background:#8ce6b8;border-color:#8ce6b8}' +
    '#pii-tool .pii-subh{font-size:12.5px;font-weight:700;color:#315243;margin:11px 0 6px}' +
    '#pii-tool .pii-subh small{font-weight:500;color:#7d9a8c}' +
    '#pii-tool .pii-in{display:flex;align-items:center;border:1px solid #c9e0d4;border-radius:10px;background:#fff;overflow:hidden;min-height:42px}' +
    '#pii-tool .pii-in:focus-within{border-color:#157a4a;box-shadow:0 0 0 3px rgba(21,122,74,.12)}' +
    '#pii-tool .pii-in input{flex:1 1 auto;min-width:0;width:100%;border:0;outline:0;background:transparent;padding:9px 10px;font:inherit;font-size:14.5px;color:#132a20}' +
    '#pii-tool .pii-in input::placeholder{color:#a7bdb1}' +
    '#pii-tool .pii-stats{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 9px;font-size:12.5px;color:#315243;min-height:10px}' +
    '#pii-tool .pii-total{font-weight:800;color:#0f5132;margin-right:2px}' +
    '#pii-tool .pii-cnt{display:inline-flex;align-items:center;gap:4px;background:#fff;border:1px solid #cfe2d7;border-radius:999px;padding:2px 8px;font-size:11.5px;font-weight:700}' +
    '#pii-tool .pii-cnt i{width:8px;height:8px;border-radius:50%;display:inline-block}' +
    '#pii-tool .pii-none{color:#b45309;font-size:12.5px;font-weight:600;line-height:1.6}' +
    '#pii-tool .pii-out{border:1px solid #c9e0d4;border-radius:10px;background:#fff;padding:11px 12px;font-size:14.5px;line-height:1.85;white-space:pre-wrap;word-break:break-word;min-height:90px;max-height:340px;overflow:auto;color:#132a20}' +
    '#pii-tool .pii-ph{color:#8aa79b;font-size:13px}' +
    '#pii-tool .pii-mk{border-radius:4px;padding:1px 3px;font-weight:700;color:#14251f;box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}' +
    '#pii-tool .pii-actions{display:flex;flex-wrap:wrap;gap:7px;margin:11px 0 0}' +
    '#pii-tool .pii-btn{border:1px solid #0f5132;background:#0f5132;color:#fff;border-radius:10px;padding:10px 13px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;flex:1 1 auto}' +
    '#pii-tool .pii-btn.sub{background:#fff;color:#0f5132}' +
    '#pii-tool .pii-btn:active{opacity:.85}' +
    '#pii-tool .pii-note{font-size:11.5px;color:#6b897b;line-height:1.65;background:#f3faf6;border-radius:10px;padding:8px 10px;margin:9px 0 0}' +
    '#pii-tool .pii-foot{margin-top:10px;font-size:11px;color:#8aa79b;line-height:1.6}' +
    '@media(max-width:600px){' +
      '#pii-tool{padding:12px;border-radius:14px}' +
      '#pii-tool .pii-title{font-size:18.5px}' +
      '#pii-tool .pii-btn{flex:1 1 100%}' +
      '#pii-tool .pii-chip{font-size:12px;padding:6px 9px}' +
      '#pii-tool .pii-out{font-size:14px;max-height:300px}' +
    '}' +
    TYPES.concat([CUSTOM]).map(function (t) {
      return '#pii-tool .pii-k-' + t.id + '{background:' + t.bg + ';box-shadow:inset 0 -2px 0 ' + t.color + '}';
    }).join('')
  );

  /* ============================================================ HTML */

  function buildHTML() {
    var typeChips = TYPES.map(function (t) {
      return '<button type="button" class="pii-chip on" data-type="' + t.id + '"><span class="pii-dot"></span>' + esc(t.label) + '</button>';
    }).join('');

    return '' +
      '<div class="pii-head">' +
        '<span class="pii-badge">100% 브라우저 처리 · 서버 전송 없음</span>' +
        '<div class="pii-title">🔒 텍스트 개인정보 가리기</div>' +
        '<p class="pii-sub">주민등록번호·전화번호·계좌·이메일·주소가 섞인 글을 붙여넣으면 찾아서 ●로 가려 줍니다. 설치·회원가입 없이 바로 쓰세요.</p>' +
      '</div>' +

      '<div class="pii-card">' +
        '<div class="pii-sec-h"><span class="pii-step">1</span>가릴 글이나 문서 붙여넣기<span class="pii-mini" id="pii-len">0자</span></div>' +
        '<textarea class="pii-ta" id="pii-in" rows="7" spellcheck="false" aria-label="가릴 글" placeholder="여기에 글을 붙여넣으세요. 예) 주민등록번호 900101-1234567 / 010-1234-5678 / hong@naver.com"></textarea>' +
        '<div class="pii-quickrow">' +
          '<button type="button" class="pii-quick" id="pii-example">예시 값 넣기</button>' +
          '<button type="button" class="pii-quick" id="pii-clear">입력 지우기</button>' +
        '</div>' +
      '</div>' +

      '<div class="pii-card">' +
        '<div class="pii-sec-h"><span class="pii-step">2</span>찾을 항목과 가림 방식</div>' +
        '<p class="pii-lead">가릴 항목을 눌러 켜고 끌 수 있어요. 기본값은 모두 켜짐입니다.</p>' +
        '<div class="pii-chips" id="pii-types">' + typeChips + '</div>' +
        '<div class="pii-subh">가림 방식</div>' +
        '<div class="pii-chips" id="pii-styles">' +
          '<button type="button" class="pii-chip on" data-style="partial"><span class="pii-dot"></span>뒤만 ●로</button>' +
          '<button type="button" class="pii-chip" data-style="full"><span class="pii-dot"></span>전부 ●로</button>' +
          '<button type="button" class="pii-chip" data-style="label"><span class="pii-dot"></span>[항목명]으로</button>' +
        '</div>' +
        '<div class="pii-subh">직접 추가로 가릴 단어 <small>(쉼표로 구분 · 이름·회사명 등)</small></div>' +
        '<div class="pii-in"><input id="pii-custom" type="text" placeholder="예: 홍길동, 우리회사, 프로젝트명" autocomplete="off" /></div>' +
      '</div>' +

      '<div class="pii-card">' +
        '<div class="pii-sec-h"><span class="pii-step">3</span>가린 결과</div>' +
        '<div class="pii-stats" id="pii-stats"></div>' +
        '<div class="pii-out" id="pii-out" aria-live="polite"><span class="pii-ph">붙여넣은 글이 여기에 가려진 결과로 나타납니다.</span></div>' +
        '<div class="pii-actions">' +
          '<button type="button" class="pii-btn" id="pii-copy">가린 결과 복사</button>' +
          '<button type="button" class="pii-btn sub" id="pii-save">TXT 파일 저장</button>' +
          '<button type="button" class="pii-btn sub" id="pii-reset">전체 초기화</button>' +
        '</div>' +
        '<p class="pii-note">🔒 붙여넣은 글은 이 브라우저 안에서만 처리되고 서버로 전송·저장되지 않습니다. 창을 닫으면 남지 않아요.</p>' +
      '</div>' +
      '<div class="pii-foot">© ' + BRAND + ' · 찾은 개인정보는 자동 판별이라 일부 빠지거나 넘칠 수 있으니, 올리기 전에 한 번 눈으로 확인하세요.</div>';
  }

  /* ============================================================ 초기화 */

  function init() {
    var root = document.getElementById(HOST_ID);
    if (!root) return;
    root.innerHTML = '<style>' + CSS + '</style>' + buildHTML();

    var st = { style: 'partial', types: {}, custom: [] };
    TYPES.forEach(function (t) { st.types[t.id] = true; });
    var lastText = '';

    var inEl = $('#pii-in', root);
    var customEl = $('#pii-custom', root);
    var outEl = $('#pii-out', root);
    var statsEl = $('#pii-stats', root);
    var lenEl = $('#pii-len', root);

    function readCustom() {
      return String(customEl.value || '').split(/[,，\n]/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length >= 1; });
    }

    function apply() {
      var text = inEl.value || '';
      lenEl.textContent = text.length.toLocaleString() + '자';
      st.custom = readCustom();
      if (!text.trim()) {
        lastText = '';
        outEl.innerHTML = '<span class="pii-ph">붙여넣은 글이 여기에 가려진 결과로 나타납니다.</span>';
        statsEl.innerHTML = '';
        return;
      }
      var r = render(text, st);
      lastText = r.outText;
      outEl.innerHTML = r.html;
      if (!r.tokens.length) {
        statsEl.innerHTML = '<span class="pii-none">찾은 개인정보가 없어요. 가릴 항목을 더 켜거나 ‘직접 추가로 가릴 단어’에 이름을 넣어 보세요.</span>';
        return;
      }
      var h = '<span class="pii-total">총 ' + r.tokens.length + '곳을 가렸어요</span>';
      TYPES.concat([CUSTOM]).forEach(function (t) {
        var n = r.stats[t.id] || 0;
        if (!n) return;
        h += '<span class="pii-cnt"><i style="background:' + t.color + '"></i>' + esc(t.short) + ' <b>' + n + '</b></span>';
      });
      statsEl.innerHTML = h;
    }

    var timer = null;
    function schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(apply, 60);
    }

    inEl.addEventListener('input', schedule);
    customEl.addEventListener('input', schedule);

    $$('#pii-types .pii-chip', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-type');
        st.types[id] = !st.types[id];
        btn.classList.toggle('on', !!st.types[id]);
        apply();
      });
    });

    $$('#pii-styles .pii-chip', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        st.style = btn.getAttribute('data-style');
        $$('#pii-styles .pii-chip', root).forEach(function (b) {
          b.classList.toggle('on', b === btn);
        });
        apply();
      });
    });

    $('#pii-example', root).addEventListener('click', function () {
      inEl.value = SAMPLE;
      apply();
    });

    $('#pii-clear', root).addEventListener('click', function () {
      inEl.value = '';
      apply();
      try { inEl.focus(); } catch (e) {}
    });

    $('#pii-reset', root).addEventListener('click', function () {
      inEl.value = '';
      customEl.value = '';
      st.style = 'partial';
      TYPES.forEach(function (t) { st.types[t.id] = true; });
      $$('#pii-types .pii-chip', root).forEach(function (b) { b.classList.add('on'); });
      $$('#pii-styles .pii-chip', root).forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-style') === 'partial');
      });
      apply();
    });

    $('#pii-copy', root).addEventListener('click', function () {
      var btn = this;
      if (!lastText) {
        var old0 = btn.textContent;
        btn.textContent = '가릴 내용이 없어요';
        setTimeout(function () { btn.textContent = old0; }, 1600);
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

    $('#pii-save', root).addEventListener('click', function () {
      if (!lastText) return;
      var name = 'privacy-masked.txt';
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

    apply();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
