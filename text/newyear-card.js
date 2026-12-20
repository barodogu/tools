/*!
 * 착착도구 · 2026 연말·2027 새해 인사 카드 만들기
 * 경로: text/newyear-card.js
 * ---------------------------------------------------------------------------
 * · 누구에게 보낼지(가족·친구·연인·직장·거래처·선생님·이웃)와 인사 종류
 *   (크리스마스·송년·새해·연말+새해)를 고르면 그에 맞는 문구를 골라 줍니다.
 * · 문구·받는 분·보내는 분을 다듬고 디자인 6가지·비율 2가지(1:1 / 9:16)를
 *   고르면 아래 미리보기에 인사 카드가 바로 그려집니다.
 * · 카톡으로 보낼 인사 문구 복사, 카톡·인스타에 올릴 카드 PNG 이미지 저장.
 * · 입력한 이름·문구는 브라우저 안에서만 그려지며 서버로 전송·저장되지 않습니다.
 * · 본문에 <div id="ncard-tool"></div> 를 넣고 이 스크립트를 불러오면 됩니다.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  var BRAND = '착착도구';
  var YEAR_OLD = 2026;
  var YEAR_NEW = 2027;
  var HOST_ID = 'ncard-tool';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function rgba(hex, a) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) return 'rgba(0,0,0,' + a + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ============================================================ 인사 대상 */

  var RECIPIENTS = [
    { id: 'family',   label: '가족 · 부모님',    to: '어머니, 아버지',      from: '아들 드림' },
    { id: 'friend',   label: '친구 · 동창',      to: '민수야',             from: '지훈이' },
    { id: 'couple',   label: '연인 · 배우자',    to: '사랑하는 내 사람',    from: '늘 네 편인 사람' },
    { id: 'work',     label: '직장 동료 · 상사', to: '팀장님, 팀원 여러분', from: '함께 일하는 동료' },
    { id: 'client',   label: '거래처 · 고객',    to: '대표님',             from: '담당자 드림' },
    { id: 'teacher',  label: '선생님 · 은사',    to: '선생님',             from: '제자 드림' },
    { id: 'neighbor', label: '이웃 · 지인',      to: '이웃 여러분',        from: '옆집 사람' }
  ];

  /* ============================================================ 인사 종류 */

  var OCCASIONS = [
    { id: 'xmas',    label: '크리스마스',  icon: '🎄', kicker: 'MERRY CHRISTMAS · ' + YEAR_OLD, big: '메리 크리스마스' },
    { id: 'yearend', label: '송년',        icon: '🎁', kicker: 'THANK YOU · ' + YEAR_OLD,        big: '한 해 동안 감사했습니다' },
    { id: 'newyear', label: '새해',        icon: '✨', kicker: 'HAPPY NEW YEAR · ' + YEAR_NEW,   big: '새해 복 많이 받으세요' },
    { id: 'both',    label: '연말 + 새해', icon: '🥂', kicker: YEAR_OLD + ' → ' + YEAR_NEW,       big: '연말·새해 인사' }
  ];
  function occById(id) {
    for (var i = 0; i < OCCASIONS.length; i++) if (OCCASIONS[i].id === id) return OCCASIONS[i];
    return OCCASIONS[2];
  }
  function recById(id) {
    for (var i = 0; i < RECIPIENTS.length; i++) if (RECIPIENTS[i].id === id) return RECIPIENTS[i];
    return RECIPIENTS[0];
  }

  /* ============================================================ 문구 모음 */

  var TEMPLATES = {
    family: {
      xmas: [
        '메리 크리스마스! 올 한 해도 건강하게 잘 지내주셔서 감사해요. 따뜻한 크리스마스 보내세요.',
        '크리스마스예요. 함께 나눈 식탁처럼 올겨울도 따뜻하게 지내세요. 많이 사랑합니다.'
      ],
      yearend: [
        YEAR_OLD + '년 한 해, 늘 곁에서 힘이 되어 주셔서 감사해요. 내년에도 건강하고 행복하세요.',
        '한 해 동안 고생 많으셨어요. 남은 날들도 따뜻하게, 새해엔 웃는 일만 가득하시길 바라요.'
      ],
      newyear: [
        YEAR_NEW + '년 새해 아침, 가장 먼저 떠오른 사람은 가족이었어요. 새해 복 많이 받으시고 건강하세요.',
        '새해 복 많이 받으세요! ' + YEAR_NEW + '년에도 늘 곁에 있겠습니다. 올해는 더 자주 뵐게요.'
      ],
      both: [
        '따뜻한 연말 보내시고, ' + YEAR_NEW + '년 새해에도 건강과 웃음이 가득하시길 바랍니다. 사랑해요.',
        YEAR_OLD + '년 한 해 감사했어요. 연말 잘 마무리하시고 새해에도 우리 가족 모두 행복합시다.'
      ]
    },
    friend: {
      xmas: [
        '메리 크리스마스! 올 한 해 고생 많았어. 따뜻하고 행복한 크리스마스 보내!',
        '크리스마스다! 다음엔 꼭 만나서 같이 맛있는 거 먹자. 메리 크리스마스!'
      ],
      yearend: [
        YEAR_OLD + '년, 니 덕분에 재미있는 일이 많았어. 고맙다! 남은 연말도 행복하게 보내.',
        '올 한 해 수고했어. 새해엔 하고 싶은 일 다 이루고, 좋은 일만 가득하자!'
      ],
      newyear: [
        '새해 복 많이 받아! ' + YEAR_NEW + '년에도 우리 우정 그대로, 자주 보고 많이 웃자.',
        YEAR_NEW + '년 새해엔 네가 원하는 거 다 이루어졌으면 좋겠다. 새해 복 많이 받아!'
      ],
      both: [
        '메리 크리스마스 & 해피 뉴 이어! 연말 잘 보내고, 새해엔 꼭 한 번 보자.',
        YEAR_OLD + '년 고마웠어! 연말도 즐겁게, ' + YEAR_NEW + '년도 우리답게 신나게 보내자.'
      ]
    },
    couple: {
      xmas: [
        '메리 크리스마스, 내 사람. 올겨울도 함께라서 따뜻해. 사랑해.',
        '크리스마스엔 늘 네가 생각나. 올 한 해도 고마웠고, 앞으로도 함께하자. 사랑해.'
      ],
      yearend: [
        YEAR_OLD + '년을 함께 보내줘서 고마워. 너와 함께여서 모든 계절이 좋았어. 사랑해.',
        '한 해 동안 수고 많았어. 남은 연말도, 내년도 내가 늘 곁에 있을게.'
      ],
      newyear: [
        YEAR_NEW + '년 새해에도 우리 함께하자. 새해 복 많이 받고, 올해는 더 많이 웃자. 사랑해.',
        '새해 첫눈처럼, 새해 첫날도 너와 함께. 해피 뉴 이어, 사랑하는 사람.'
      ],
      both: [
        '메리 크리스마스 & 해피 뉴 이어. ' + YEAR_OLD + '년도 고마웠고, ' + YEAR_NEW + '년도 잘 부탁해. 사랑해.',
        '따뜻한 연말 보내고, 새해엔 더 행복하자. 언제나 네 편이야. 사랑해.'
      ]
    },
    work: {
      xmas: [
        '메리 크리스마스! 한 해 동안 함께해 주셔서 감사했습니다. 따뜻한 연말 보내세요.',
        '크리스마스 잘 보내세요. 내년에도 즐겁게 일할 수 있으면 좋겠습니다.'
      ],
      yearend: [
        YEAR_OLD + '년 한 해 함께해 주셔서 감사합니다. 새해에도 건강하시고 좋은 일만 가득하시길 바랍니다.',
        '한 해 동안 고생 많으셨습니다. 남은 연말 따뜻하게 보내시고, 새해에도 잘 부탁드립니다.'
      ],
      newyear: [
        '새해 복 많이 받으세요. ' + YEAR_NEW + '년에도 함께 더 좋은 결과로 보답하겠습니다.',
        YEAR_NEW + '년 새해, 건강과 행복이 가득하시길 바랍니다. 올해도 잘 부탁드립니다.'
      ],
      both: [
        '연말 잘 보내시고 새해 복 많이 받으세요. ' + YEAR_NEW + '년에도 함께 좋은 일 만들어 갑시다.',
        '한 해 동안 감사했습니다. 따뜻한 연말과 행복한 새해 맞이하시길 바랍니다.'
      ]
    },
    client: {
      xmas: [
        '메리 크리스마스! 오늘 하루 따뜻하고 행복한 시간 보내시길 바랍니다.',
        '크리스마스를 맞아 늘 보내주신 성원에 감사드립니다. 행복한 연말 되세요.'
      ],
      yearend: [
        YEAR_OLD + '년 한 해 보내주신 관심과 성원에 진심으로 감사드립니다. 새해에도 기대에 보답하겠습니다.',
        '한 해 동안 함께해 주셔서 감사합니다. 따뜻한 연말 보내시고 새해 복 많이 받으세요.'
      ],
      newyear: [
        YEAR_NEW + '년 새해, 소망하시는 모든 일이 이루어지길 바랍니다. 새해 복 많이 받으세요.',
        '새해에도 변함없는 모습으로 찾아뵙겠습니다. ' + YEAR_NEW + '년에도 건강하시고 행복하세요.'
      ],
      both: [
        '따뜻한 연말 보내시고, ' + YEAR_NEW + '년 새해에는 더욱 번창하시길 바랍니다. 감사합니다.',
        YEAR_OLD + '년 한 해 감사했습니다. 연말 잘 마무리하시고 새해에도 좋은 인연 이어가요.'
      ]
    },
    teacher: {
      xmas: [
        '메리 크리스마스! 선생님의 가르침 덕분에 올 한 해도 잘 지냈습니다. 감사합니다.',
        '크리스마스를 맞아 선생님께 감사 인사 드립니다. 따뜻하고 행복한 연말 보내세요.'
      ],
      yearend: [
        YEAR_OLD + '년 한 해, 선생님 덕분에 많이 배우고 성장했습니다. 늘 감사하고 존경합니다.',
        '한 해 동안 베풀어 주신 가르침에 감사드립니다. 건강하게 새해 맞이하시길 바랍니다.'
      ],
      newyear: [
        YEAR_NEW + '년 새해에도 선생님의 건강과 행복을 빕니다. 새해 복 많이 받으세요.',
        '새해에도 잊지 않고 찾아뵙겠습니다. 선생님, 새해 복 많이 받으세요.'
      ],
      both: [
        '연말 잘 보내시고, 새해에는 더욱 건강하고 행복하시길 바랍니다. 항상 감사합니다.',
        YEAR_OLD + '년에도 가르침 감사했습니다. ' + YEAR_NEW + '년에도 평안하시길 바랍니다.'
      ]
    },
    neighbor: {
      xmas: [
        '메리 크리스마스! 늘 따뜻한 이웃이 되어 주셔서 감사해요. 행복한 연말 보내세요.',
        '크리스마스예요. 올겨울에도 건강하고 따뜻하게 지내세요.'
      ],
      yearend: [
        YEAR_OLD + '년 한 해, 신경 써 주셔서 감사합니다. 따뜻한 연말 끝나고 새해에도 평안하시길 바랍니다.',
        '한 해 동안 감사했습니다. 남은 연말 따뜻하게 보내고 새해 복 많이 받으세요.'
      ],
      newyear: [
        '새해 복 많이 받으세요. ' + YEAR_NEW + '년 한 해도 건강하고 행복하시길 바랍니다.',
        YEAR_NEW + '년 새해, 이웃이 되어 주셔서 늘 감사합니다. 올 한 해도 평안하시길 바랍니다.'
      ],
      both: [
        '연말 잘 보내시고 새해 복 많이 받으세요. ' + YEAR_NEW + '년에도 서로 자주 인사해요.',
        '한 해 동안 감사했습니다. 따뜻한 연말 보내시고 새해에도 좋은 일만 가득하세요.'
      ]
    }
  };

  function templatesFor(recId, occId) {
    var r = TEMPLATES[recId] || TEMPLATES.family;
    return r[occId] || r.newyear || [''];
  }

  /* ============================================================ 디자인 */

  var THEMES = [
    { id: 'pine',  name: '딥그린',     bg0: '#0c3b2e', bg1: '#17634a', accent: '#e8c170', text: '#f7f2e4', sub: '#bfe0cf', deco: 'snow',  sw: '#17634a' },
    { id: 'wine',  name: '버건디',     bg0: '#5b1024', bg1: '#8c1d34', accent: '#f0c987', text: '#fff5ea', sub: '#f4c9c2', deco: 'stars', sw: '#8c1d34' },
    { id: 'navy',  name: '미드나잇',   bg0: '#0e1b40', bg1: '#22356f', accent: '#f3d15c', text: '#f3f6ff', sub: '#b9c9ef', deco: 'stars', sw: '#22356f' },
    { id: 'cream', name: '크림·골드',  bg0: '#fbf4e6', bg1: '#efdfc2', accent: '#a9761f', text: '#2c2115', sub: '#7a653f', deco: 'snow',  sw: '#ead8b4' },
    { id: 'rose',  name: '블러시 핑크', bg0: '#fdeef1', bg1: '#f5cbd5', accent: '#b8324f', text: '#47202b', sub: '#96596a', deco: 'snow',  sw: '#f0b6c6' },
    { id: 'mint',  name: '겨울 민트',  bg0: '#e6f6f2', bg1: '#b9e4da', accent: '#17786a', text: '#0f3a34', sub: '#4e7b73', deco: 'stars', sw: '#a3dbcf' }
  ];
  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  var FORMATS = [
    { id: 'square', label: '정사각형 1:1', w: 1080, h: 1080, cap: '정사각형 1080×1080' },
    { id: 'story',  label: '세로 9:16',   w: 1080, h: 1920, cap: '세로 1080×1920 (스토리)' }
  ];
  function fmtById(id) {
    for (var i = 0; i < FORMATS.length; i++) if (FORMATS[i].id === id) return FORMATS[i];
    return FORMATS[0];
  }

  /* ============================================================ CSS */

  var CSS = (
    '#ncard-tool{background:#fff;border:1px solid #d9e9df;border-radius:16px;padding:16px;margin:14px 0 24px;font-size:15px;line-height:1.6;color:#14251f;font-family:inherit}' +
    '#ncard-tool *{box-sizing:border-box}' +
    '#ncard-tool .nc-head{background:linear-gradient(135deg,#0f5132 0%,#157a4a 100%);color:#fff;border-radius:14px;padding:15px 17px;margin:0 0 14px}' +
    '#ncard-tool .nc-badge{display:inline-block;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:700}' +
    '#ncard-tool .nc-title{margin:8px 0 4px;font-size:21px;line-height:1.35;color:#fff;font-weight:800;letter-spacing:-.01em}' +
    '#ncard-tool .nc-sub{margin:0;font-size:13px;color:#d9f3e4;line-height:1.65}' +
    '#ncard-tool .nc-card{border:1px solid #d9e9df;border-radius:14px;padding:13px 13px 12px;margin:0 0 11px;background:#fbfefc}' +
    '#ncard-tool .nc-sec-h{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:800;color:#0f5132;margin:0 0 6px}' +
    '#ncard-tool .nc-sec-h .nc-step{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#0f5132;color:#fff;font-size:12.5px;font-weight:700;flex:0 0 auto}' +
    '#ncard-tool .nc-lead{margin:0 0 9px;font-size:12.5px;color:#5b7769;line-height:1.6}' +
    '#ncard-tool .nc-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px 10px}' +
    '#ncard-tool .nc-field{display:flex;flex-direction:column;gap:4px;min-width:0}' +
    '#ncard-tool .nc-field label{font-size:12px;font-weight:700;color:#315243;line-height:1.45}' +
    '#ncard-tool .nc-field label small{font-weight:500;color:#7d9a8c}' +
    '#ncard-tool .nc-sel{width:100%;min-height:42px;border:1px solid #c9e0d4;border-radius:10px;background:#fff;padding:8px 9px;font:inherit;font-size:14.5px;font-weight:700;color:#132a20}' +
    '#ncard-tool .nc-in{display:flex;align-items:center;border:1px solid #c9e0d4;border-radius:10px;background:#fff;overflow:hidden;min-height:42px}' +
    '#ncard-tool .nc-in:focus-within{border-color:#157a4a;box-shadow:0 0 0 3px rgba(21,122,74,.12)}' +
    '#ncard-tool .nc-in input{flex:1 1 auto;min-width:0;width:100%;border:0;outline:0;background:transparent;padding:9px 10px;font:inherit;font-size:15px;font-weight:700;color:#132a20}' +
    '#ncard-tool .nc-in input::placeholder{font-weight:400;color:#a7bdb1}' +
    '#ncard-tool .nc-ta{width:100%;border:1px solid #c9e0d4;border-radius:10px;background:#fff;padding:10px 11px;font:inherit;font-size:15px;line-height:1.65;color:#132a20;resize:vertical;min-height:96px;display:block}' +
    '#ncard-tool .nc-ta:focus{outline:0;border-color:#157a4a;box-shadow:0 0 0 3px rgba(21,122,74,.12)}' +
    '#ncard-tool .nc-ta-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:7px 0 0}' +
    '#ncard-tool .nc-len{font-size:11.5px;color:#7d9a8c}' +
    '#ncard-tool .nc-chips{display:flex;flex-wrap:wrap;gap:7px}' +
    '#ncard-tool .nc-chip{border:1px solid #c9e0d4;background:#fff;color:#315243;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;line-height:1.2}' +
    '#ncard-tool .nc-chip:active{background:#e6f5ec}' +
    '#ncard-tool .nc-chip.on{background:#0f5132;border-color:#0f5132;color:#fff}' +
    '#ncard-tool .nc-chip .nc-dot{width:13px;height:13px;border-radius:50%;border:1px solid rgba(0,0,0,.18);display:inline-block;flex:0 0 auto}' +
    '#ncard-tool .nc-chip.on .nc-dot{border-color:rgba(255,255,255,.65)}' +
    '#ncard-tool .nc-quick{border:1px solid #c9e0d4;background:#fff;color:#157a4a;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}' +
    '#ncard-tool .nc-quick:active{background:#e6f5ec}' +
    '#ncard-tool .nc-stage{max-width:430px;margin:0 auto;background:#eef5f1;border-radius:16px;padding:10px}' +
    '#ncard-tool .nc-stage.tall{max-width:330px}' +
    '#ncard-tool .nc-stage canvas{display:block;width:100%;height:auto;border-radius:12px;box-shadow:0 6px 20px rgba(15,81,50,.16)}' +
    '#ncard-tool .nc-cap{margin:7px 0 0;text-align:center;font-size:12px;color:#6b897b}' +
    '#ncard-tool .nc-actions{display:flex;flex-wrap:wrap;gap:7px;margin:11px 0 0}' +
    '#ncard-tool .nc-btn{border:1px solid #0f5132;background:#0f5132;color:#fff;border-radius:10px;padding:10px 13px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;flex:1 1 auto}' +
    '#ncard-tool .nc-btn.sub{background:#fff;color:#0f5132}' +
    '#ncard-tool .nc-btn:active{opacity:.85}' +
    '#ncard-tool .nc-note{font-size:11.5px;color:#6b897b;line-height:1.65;background:#f3faf6;border-radius:10px;padding:8px 10px;margin:9px 0 0}' +
    '#ncard-tool .nc-foot{margin-top:11px;font-size:11px;color:#8aa79b;line-height:1.6}' +
    '@media(max-width:600px){' +
      '#ncard-tool{padding:12px;border-radius:14px}' +
      '#ncard-tool .nc-title{font-size:18.5px}' +
      '#ncard-tool .nc-grid{grid-template-columns:1fr}' +
      '#ncard-tool .nc-btn{flex:1 1 100%}' +
      '#ncard-tool .nc-stage{max-width:100%}' +
      '#ncard-tool .nc-stage.tall{max-width:300px}' +
    '}'
  );

  /* ============================================================ HTML */

  function buildHTML() {
    var recOpts = RECIPIENTS.map(function (r) {
      return '<option value="' + r.id + '">' + esc(r.label) + '</option>';
    }).join('');
    var occChips = OCCASIONS.map(function (o, i) {
      return '<button type="button" class="nc-chip' + (i === 2 ? ' on' : '') + '" data-occ="' + o.id + '">' + o.icon + ' ' + esc(o.label) + '</button>';
    }).join('');
    var themeChips = THEMES.map(function (t, i) {
      return '<button type="button" class="nc-chip' + (i === 0 ? ' on' : '') + '" data-theme="' + t.id + '" aria-label="디자인 ' + esc(t.name) + '"><span class="nc-dot" style="background:' + t.sw + '"></span>' + esc(t.name) + '</button>';
    }).join('');
    var fmtChips = FORMATS.map(function (f, i) {
      return '<button type="button" class="nc-chip' + (i === 0 ? ' on' : '') + '" data-fmt="' + f.id + '">' + esc(f.label) + '</button>';
    }).join('');

    return '' +
      '<style>' + CSS + '</style>' +
      '<div class="nc-head">' +
        '<span class="nc-badge">' + YEAR_OLD + ' → ' + YEAR_NEW + ' · 연말·새해 인사</span>' +
        '<div class="nc-title">연말·새해 인사 카드 만들기</div>' +
        '<p class="nc-sub">누구에게 보낼지 고르고 문구를 다듬으면, 카톡으로 보낼 문구와 카톡·인스타에 바로 올릴 인사 카드 이미지가 완성됩니다.</p>' +
      '</div>' +

      '<section class="nc-card">' +
        '<div class="nc-sec-h"><span class="nc-step">1</span> 누구에게 · 어떤 인사로</div>' +
        '<div class="nc-field" style="margin:0 0 9px"><label for="ncard-rec">받는 분</label>' +
          '<select class="nc-sel" id="ncard-rec">' + recOpts + '</select></div>' +
        '<div class="nc-chips" id="ncard-occ">' + occChips + '</div>' +
      '</section>' +

      '<section class="nc-card">' +
        '<div class="nc-sec-h"><span class="nc-step">2</span> 인사 문구</div>' +
        '<p class="nc-lead">받는 분과 인사 종류에 맞는 문구를 미리 채워 드립니다. 자유롭게 고쳐 써도 돼요.</p>' +
        '<textarea class="nc-ta" id="ncard-msg" rows="3" maxlength="240" aria-label="인사 문구"></textarea>' +
        '<div class="nc-ta-row"><span class="nc-len" id="ncard-len">0 / 240자</span>' +
          '<button type="button" class="nc-quick" id="ncard-shuffle">다른 문구 ↻</button></div>' +
      '</section>' +

      '<section class="nc-card">' +
        '<div class="nc-sec-h"><span class="nc-step">3</span> 이름 · 서명</div>' +
        '<p class="nc-lead">카드 위쪽에는 받는 분, 아래쪽에는 보내는 분 이름이 들어갑니다.</p>' +
        '<div class="nc-grid">' +
          '<div class="nc-field"><label for="ncard-to">받는 분 <small>(To)</small></label>' +
            '<div class="nc-in"><input id="ncard-to" type="text" maxlength="30" placeholder="어머니, 아버지" /></div></div>' +
          '<div class="nc-field"><label for="ncard-from">보내는 분 <small>(From)</small></label>' +
            '<div class="nc-in"><input id="ncard-from" type="text" maxlength="30" placeholder="아들 드림" /></div></div>' +
        '</div>' +
      '</section>' +

      '<section class="nc-card">' +
        '<div class="nc-sec-h"><span class="nc-step">4</span> 디자인 · 비율</div>' +
        '<p class="nc-lead">디자인은 여섯 가지, 비율은 카톡·인스타 피드용 <b>1:1</b>과 스토리용 <b>9:16</b> 중에 고르세요.</p>' +
        '<div class="nc-chips" id="ncard-themes" style="margin:0 0 9px">' + themeChips + '</div>' +
        '<div class="nc-chips" id="ncard-fmts">' + fmtChips + '</div>' +
      '</section>' +

      '<section class="nc-card">' +
        '<div class="nc-stage" id="ncard-stage"><canvas id="ncard-canvas" width="1080" height="1080" aria-label="인사 카드 미리보기"></canvas></div>' +
        '<p class="nc-cap" id="ncard-cap">미리보기 · 정사각형 1080×1080</p>' +
        '<div class="nc-actions">' +
          '<button type="button" class="nc-btn" id="ncard-save">이미지 저장 (PNG)</button>' +
          '<button type="button" class="nc-btn sub" id="ncard-copy">카톡 복사</button>' +
          '<button type="button" class="nc-btn sub" id="ncard-example">예시 값</button>' +
          '<button type="button" class="nc-btn sub" id="ncard-reset">초기화</button>' +
        '</div>' +
        '<div class="nc-note">🔒 받는 분 이름과 인사 문구는 <b>서버로 전송되지 않아요.</b> 카드 그리기와 이미지 저장 모두 지금 보고 계신 브라우저 안에서만 이루어지고, 창을 닫으면 남지 않습니다. 로그인·앱 설치도 필요 없습니다.</div>' +
        '<div class="nc-foot">' + BRAND + ' · 무료 생활 도구 · 브라우저에서만 처리</div>' +
      '</section>';
  }

  /* ============================================================ 캔버스 그리기 */

  var FAM = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Nanum Gothic",sans-serif';

  function roundRect(ctx, x, y, w, h, rad) {
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function seeded(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawFlake(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.6, r * 0.085);
    ctx.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.6);
      ctx.lineTo(r * 0.24, -r * 0.82);
      ctx.moveTo(0, -r * 0.6);
      ctx.lineTo(-r * 0.24, -r * 0.82);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSpark(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var ang = i * Math.PI / 4 - Math.PI / 2;
      var rad = (i % 2 === 0) ? r : r * 0.3;
      var px = x + Math.cos(ang) * rad;
      var py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDecor(ctx, th, W, H, tall, seedBase) {
    var rnd = seeded(seedBase);
    var s = tall ? 1.28 : 1;
    var i, x, y, r;
    if (th.deco === 'snow') {
      var fl = tall
        ? [[120, 210, 46], [960, 300, 34], [110, 760, 30], [975, 900, 52], [140, 1330, 40], [950, 1620, 44], [540, 120, 22], [90, 1740, 26]]
        : [[118, 150, 40], [962, 190, 30], [970, 920, 48], [92, 880, 28], [540, 92, 18], [860, 1010, 20]];
      for (i = 0; i < fl.length; i++) drawFlake(ctx, fl[i][0], fl[i][1], fl[i][2], th.accent, 0.34);
      for (i = 0; i < 46; i++) {
        x = rnd() * W; y = rnd() * H; r = (rnd() * 5 + 1.6) * s;
        ctx.save(); ctx.globalAlpha = 0.16 + rnd() * 0.26; ctx.fillStyle = (rnd() > 0.45 ? th.text : th.accent);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    } else {
      var st = tall
        ? [[130, 220, 30], [950, 250, 22], [100, 700, 20], [980, 880, 34], [150, 1300, 26], [930, 1600, 30], [540, 120, 15], [80, 1750, 18]]
        : [[120, 150, 28], [960, 180, 20], [975, 930, 34], [90, 900, 18], [540, 90, 13], [870, 1010, 14]];
      for (i = 0; i < st.length; i++) drawSpark(ctx, st[i][0], st[i][1], st[i][2], th.accent, 0.5);
      for (i = 0; i < 40; i++) {
        x = rnd() * W; y = rnd() * H; r = (rnd() * 4 + 1.4) * s;
        ctx.save(); ctx.globalAlpha = 0.2 + rnd() * 0.34; ctx.fillStyle = (rnd() > 0.5 ? th.accent : th.text);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
  }

  function drawTracked(ctx, text, cx, y, spacing) {
    var i, w = 0, widths = [];
    for (i = 0; i < text.length; i++) {
      var cw = ctx.measureText(text[i]).width;
      widths.push(cw);
      w += cw + (i < text.length - 1 ? spacing : 0);
    }
    var x = cx - w / 2;
    ctx.textAlign = 'left';
    for (i = 0; i < text.length; i++) {
      ctx.fillText(text[i], x, y);
      x += widths[i] + spacing;
    }
    return w;
  }

  function fitFont(ctx, text, maxW, base, min, weight) {
    var size = base;
    for (; size >= min; size -= 2) {
      ctx.font = weight + ' ' + size + 'px ' + FAM;
      if (ctx.measureText(text).width <= maxW) break;
    }
    return Math.max(size, min);
  }

  /* 줄바꿈: 공백 기준, 한 단어가 폭을 넘으면 글자 단위로 자름 */
  function wrapText(ctx, text, maxW) {
    var out = [];
    String(text == null ? '' : text).replace(/\r/g, '').split('\n').forEach(function (para) {
      para = para.replace(/\s+$/g, '').replace(/^\s+/g, '');
      if (!para) { out.push(''); return; }
      var words = para.split(/\s+/);
      var line = '';
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { line = test; continue; }
        if (line) { out.push(line); line = ''; }
        if (ctx.measureText(w).width <= maxW) { line = w; continue; }
        var cur = '';
        for (var j = 0; j < w.length; j++) {
          if (cur && ctx.measureText(cur + w[j]).width > maxW) { out.push(cur); cur = w[j]; }
          else cur += w[j];
        }
        line = cur;
      }
      if (line) out.push(line);
    });
    return out.length ? out : [''];
  }

  function drawCard(ctx, st) {
    var fmt = fmtById(st.format);
    var W = fmt.w, H = fmt.h;
    var tall = st.format === 'story';
    var th = themeById(st.theme);
    var oc = occById(st.occasion);

    /* 배경 그라디언트 */
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, th.bg0);
    bg.addColorStop(1, th.bg1);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* 은은한 빛무리 */
    var g1 = ctx.createRadialGradient(W * 0.86, H * 0.08, 0, W * 0.86, H * 0.08, W * 0.85);
    g1.addColorStop(0, rgba(th.accent, 0.26));
    g1.addColorStop(1, rgba(th.accent, 0));
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(W * 0.1, H * 0.92, 0, W * 0.1, H * 0.92, W * 0.8);
    g2.addColorStop(0, rgba(th.accent, 0.18));
    g2.addColorStop(1, rgba(th.accent, 0));
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    /* 장식 */
    var seedBase = (st.theme.charCodeAt(0) * 131 + (tall ? 977 : 331)) >>> 0;
    drawDecor(ctx, th, W, H, tall, seedBase);

    /* 테두리 프레임 */
    ctx.strokeStyle = rgba(th.accent, 0.55);
    ctx.lineWidth = 3;
    roundRect(ctx, 46, 46, W - 92, H - 92, 46);
    ctx.stroke();
    ctx.strokeStyle = rgba(th.accent, 0.22);
    ctx.lineWidth = 1.5;
    roundRect(ctx, 62, 62, W - 124, H - 124, 36);
    ctx.stroke();

    /* 레이아웃 값 */
    var L = tall ? {
      kickerY: 232, kickerSize: 28, kickerSp: 9,
      titleY: 340, titleSize: 84, titleMax: 860,
      divY: 418, divHalf: 100,
      toY: 512,
      msgTop: 590, msgBottom: 1390, msgBase: 58, msgMin: 32, msgMaxW: 820,
      fromY: 1478,
      footY: 1824, footSize: 24
    } : {
      kickerY: 126, kickerSize: 24, kickerSp: 8,
      titleY: 208, titleSize: 68, titleMax: 860,
      divY: 262, divHalf: 84,
      toY: 322,
      msgTop: 378, msgBottom: 832, msgBase: 48, msgMin: 28, msgMaxW: 836,
      fromY: 880,
      footY: 1012, footSize: 21
    };
    var cx = W / 2;

    /* kicker */
    ctx.fillStyle = rgba(th.accent, 0.95);
    ctx.font = '700 ' + L.kickerSize + 'px ' + FAM;
    ctx.textBaseline = 'middle';
    drawTracked(ctx, oc.kicker, cx, L.kickerY, L.kickerSp);

    /* 큰 제목 */
    var ts = fitFont(ctx, oc.big, L.titleMax, L.titleSize, tall ? 46 : 40, '800');
    ctx.font = '800 ' + ts + 'px ' + FAM;
    ctx.fillStyle = th.text;
    ctx.textAlign = 'center';
    ctx.fillText(oc.big, cx, L.titleY);

    /* 구분선 */
    ctx.strokeStyle = rgba(th.accent, 0.7);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - L.divHalf, L.divY);
    ctx.lineTo(cx - 16, L.divY);
    ctx.moveTo(cx + 16, L.divY);
    ctx.lineTo(cx + L.divHalf, L.divY);
    ctx.stroke();
    drawSpark(ctx, cx, L.divY, 10, th.accent, 0.9);

    /* TO */
    var to = String(st.to || '').replace(/\s+/g, ' ').trim();
    var from = String(st.from || '').replace(/\s+/g, ' ').trim();
    var pad = 112;
    var toSize = tall ? 36 : 32, toLabel = tall ? 24 : 22;
    if (to) {
      ctx.textAlign = 'left';
      ctx.font = '700 ' + toLabel + 'px ' + FAM;
      ctx.fillStyle = rgba(th.accent, 0.95);
      var prefix = 'TO.  ';
      var pw = ctx.measureText(prefix).width;
      ctx.fillText('TO.', pad, L.toY);
      var maxToW = W - pad * 2 - pw;
      var tsz = toSize;
      ctx.font = '700 ' + tsz + 'px ' + FAM;
      while (tsz > 18 && ctx.measureText(to).width > maxToW) {
        tsz -= 2;
        ctx.font = '700 ' + tsz + 'px ' + FAM;
      }
      ctx.fillStyle = th.text;
      ctx.fillText(to, pad + pw, L.toY);
    }

    /* 본문 문구 */
    var msg = String(st.message || '').replace(/\r/g, '').trim();
    var areaH = L.msgBottom - L.msgTop;
    var fsize, lines, lh, totalH;
    for (fsize = L.msgBase; fsize >= L.msgMin; fsize -= 2) {
      ctx.font = '500 ' + fsize + 'px ' + FAM;
      lines = wrapText(ctx, msg, L.msgMaxW);
      lh = Math.round(fsize * 1.56);
      totalH = lines.length * lh;
      if (totalH <= areaH) break;
    }
    if (totalH > areaH) {
      var maxLines = Math.max(1, Math.floor(areaH / lh));
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1] || '';
      if (last.length > 1) lines[maxLines - 1] = last.slice(0, last.length - 1) + '…';
      totalH = lines.length * lh;
    }
    ctx.font = '500 ' + fsize + 'px ' + FAM;
    ctx.fillStyle = th.text;
    ctx.textAlign = 'center';
    var y0 = L.msgTop + (areaH - totalH) / 2 + lh / 2;
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], cx, y0 + i * lh);
    }

    /* FROM */
    if (from) {
      ctx.textAlign = 'left';
      var flabel = 'FROM.  ';
      ctx.font = '700 ' + toLabel + 'px ' + FAM;
      var fw = ctx.measureText(flabel).width;
      var fsz = toSize;
      ctx.font = '700 ' + fsz + 'px ' + FAM;
      while (fsz > 18 && ctx.measureText(from).width > W - pad * 2 - fw) {
        fsz -= 2;
        ctx.font = '700 ' + fsz + 'px ' + FAM;
      }
      var nameW = ctx.measureText(from).width;
      var startX = W - pad - (fw + nameW);
      ctx.font = '700 ' + toLabel + 'px ' + FAM;
      ctx.fillStyle = rgba(th.accent, 0.95);
      ctx.fillText('FROM.', startX, L.fromY);
      ctx.font = '700 ' + fsz + 'px ' + FAM;
      ctx.fillStyle = th.text;
      ctx.fillText(from, startX + fw, L.fromY);
    }

    /* 푸터 */
    ctx.textAlign = 'center';
    ctx.font = '500 ' + L.footSize + 'px ' + FAM;
    ctx.fillStyle = rgba(th.sub, 0.9);
    ctx.fillText(oc.big + ' · ' + BRAND, cx, L.footY);
  }

  /* ============================================================ 상태 읽기 */

  function readState() {
    var rec = $('#ncard-rec'), occ = $('#ncard-occ .nc-chip.on'), theme = $('#ncard-themes .nc-chip.on'), fmt = $('#ncard-fmts .nc-chip.on');
    return {
      recipient: rec ? rec.value : 'family',
      occasion: occ ? occ.getAttribute('data-occ') : 'newyear',
      theme: theme ? theme.getAttribute('data-theme') : 'pine',
      format: fmt ? fmt.getAttribute('data-fmt') : 'square',
      to: $('#ncard-to').value,
      from: $('#ncard-from').value,
      message: $('#ncard-msg').value
    };
  }

  function copyText(st) {
    var oc = occById(st.occasion);
    var to = String(st.to || '').trim();
    var from = String(st.from || '').trim();
    var msg = String(st.message || '').trim();
    var lines = [];
    if (to) lines.push('To. ' + to);
    lines.push(msg);
    if (from) lines.push('From. ' + from);
    lines.push('');
    lines.push('— ' + oc.label + ' 인사 카드 · ' + BRAND);
    return lines.join('\n');
  }

  /* ============================================================ 초기화 */

  function init() {
    var root = document.getElementById(HOST_ID);
    if (!root) return;
    root.innerHTML = buildHTML();

    var cv = $('#ncard-canvas');
    var ctx = cv.getContext ? cv.getContext('2d') : null;
    var shuffleIdx = 0;
    var lastRec = recById($('#ncard-rec').value);
    var lastToDef = lastRec.to, lastFromDef = lastRec.from;

    function fitStage(fmtId) {
      var stage = $('#ncard-stage');
      if (fmtId === 'story') stage.classList.add('tall'); else stage.classList.remove('tall');
      $('#ncard-cap').textContent = '미리보기 · ' + fmtById(fmtId).cap + ' PNG';
    }

    function draw() {
      var st = readState();
      var fmt = fmtById(st.format);
      if (cv.width !== fmt.w || cv.height !== fmt.h) { cv.width = fmt.w; cv.height = fmt.h; }
      if (ctx) {
        ctx.clearRect(0, 0, cv.width, cv.height);
        drawCard(ctx, st);
      }
      fitStage(st.format);
      var n = String(st.message || '').length;
      $('#ncard-len').textContent = n + ' / 240자';
    }

    function setChips(groupSel, activeBtn) {
      $$(groupSel + ' .nc-chip').forEach(function (b) { b.classList.toggle('on', b === activeBtn); });
    }

    function applyTemplate(resetShuffle) {
      var st = readState();
      var list = templatesFor(st.recipient, st.occasion);
      if (resetShuffle) shuffleIdx = 0;
      shuffleIdx = shuffleIdx % list.length;
      $('#ncard-msg').value = list[shuffleIdx];
      draw();
    }

    /* 1. 받는 분 / 인사 종류 */
    $('#ncard-rec').addEventListener('change', function () {
      var rec = recById(this.value);
      var toEl = $('#ncard-to'), fromEl = $('#ncard-from');
      if (toEl.value === lastToDef || !toEl.value.trim()) toEl.value = rec.to;
      if (fromEl.value === lastFromDef || !fromEl.value.trim()) fromEl.value = rec.from;
      lastToDef = rec.to; lastFromDef = rec.from;
      applyTemplate(true);
    });

    $$('#ncard-occ .nc-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setChips('#ncard-occ', btn);
        applyTemplate(true);
      });
    });

    /* 2. 문구 */
    $('#ncard-msg').addEventListener('input', draw);
    $('#ncard-shuffle').addEventListener('click', function () {
      shuffleIdx += 1;
      applyTemplate(false);
    });

    /* 3. 이름 */
    $('#ncard-to').addEventListener('input', draw);
    $('#ncard-from').addEventListener('input', draw);

    /* 4. 디자인·비율 */
    $$('#ncard-themes .nc-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setChips('#ncard-themes', btn);
        draw();
      });
    });
    $$('#ncard-fmts .nc-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setChips('#ncard-fmts', btn);
        draw();
      });
    });

    /* 예시 값 */
    $('#ncard-example').addEventListener('click', function () {
      $('#ncard-rec').value = 'family';
      var rec = recById('family');
      lastToDef = rec.to; lastFromDef = rec.from;
      $('#ncard-to').value = '어머니, 아버지';
      $('#ncard-from').value = '아들 준호 드림';
      var occBtn = $('#ncard-occ .nc-chip[data-occ="both"]');
      if (occBtn) setChips('#ncard-occ', occBtn);
      var thBtn = $('#ncard-themes .nc-chip[data-theme="pine"]');
      if (thBtn) setChips('#ncard-themes', thBtn);
      var fmtBtn = $('#ncard-fmts .nc-chip[data-fmt="square"]');
      if (fmtBtn) setChips('#ncard-fmts', fmtBtn);
      shuffleIdx = 0;
      $('#ncard-msg').value = templatesFor('family', 'both')[0];
      draw();
    });

    /* 초기화 */
    $('#ncard-reset').addEventListener('click', function () {
      $('#ncard-rec').value = 'friend';
      var rec = recById('friend');
      lastToDef = rec.to; lastFromDef = rec.from;
      $('#ncard-to').value = rec.to;
      $('#ncard-from').value = rec.from;
      setChips('#ncard-occ', $('#ncard-occ .nc-chip[data-occ="newyear"]'));
      setChips('#ncard-themes', $('#ncard-themes .nc-chip[data-theme="pine"]'));
      setChips('#ncard-fmts', $('#ncard-fmts .nc-chip[data-fmt="square"]'));
      shuffleIdx = 0;
      $('#ncard-msg').value = templatesFor('friend', 'newyear')[0];
      draw();
    });

    /* 카톡 복사 */
    $('#ncard-copy').addEventListener('click', function () {
      var btn = this;
      var text = copyText(readState());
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
    });

    /* 이미지 저장 */
    $('#ncard-save').addEventListener('click', function () {
      var st = readState();
      var fmt = fmtById(st.format);
      var name = 'newyear-card-' + YEAR_NEW + '-' + fmt.id + '.png';
      function download(url) {
        try {
          var a = document.createElement('a');
          a.href = url;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch (e) {
          try { window.open(url, '_blank'); } catch (e2) {}
        }
      }
      try {
        download(cv.toDataURL('image/png'));
      } catch (e) {
        try { window.open(cv.toDataURL('image/png'), '_blank'); } catch (e2) {}
      }
    });

    /* 첫 상태: 친구 · 새해 · 딥그린 · 1:1 */
    $('#ncard-rec').value = 'friend';
    lastRec = recById('friend');
    lastToDef = lastRec.to; lastFromDef = lastRec.from;
    $('#ncard-to').value = lastRec.to;
    $('#ncard-from').value = lastRec.from;
    $('#ncard-msg').value = templatesFor('friend', 'newyear')[0];
    draw();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
