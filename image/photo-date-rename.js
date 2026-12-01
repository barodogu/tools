/*!
 * ============================================================
 * 모듈명   : barodogu.photoDateRename — 사진 파일명 촬영일자로 일괄 변경
 * 파일     : image/photo-date-rename.js
 * 저장소   : https://github.com/barodogu/tools
 * CDN      : https://cdn.jsdelivr.net/gh/barodogu/tools@main/image/photo-date-rename.js
 * 사용 블로그: https://barodogu.blogspot.com/
 * 용도     : 사진·동영상의 촬영일시(EXIF 등)를 읽어 IMG_1234.JPG → 2024-05-03_142531.jpg 형식으로
 *            파일명을 한 번에 변경
 *            - PC(크롬·엣지): 폴더 선택 → 하위 폴더 포함 스캔 → 미리보기 → 이름 변경 실행 / 실행 취소
 *            - 폰·사파리·파이어폭스: 파일 선택·끌어다 놓기 → 이름 바뀐 파일만 ZIP 한 개로 다운로드
 *            - 촬영일자가 없는 파일은 건너뜀(수정일로 대체하지 않음)
 *            ※ 사진은 서버로 전송하지 않고 사용자 브라우저 안에서만 처리
 * 기준     : EXIF(JPEG APP1 / PNG eXIf / WebP EXIF / TIFF / HEIC Exif 항목), MP4·MOV·M4V·3GP 생성일시
 * 버전     : 1.0.0
 * 최종수정 : 2026-12-01
 * 사용법   : 블로그 글에 도구 UI(HTML)를 두고 이 스크립트를 불러오면 됩니다.
 * ============================================================
 */
/* \uCC29\uCC29\uB3C4\uAD6C - \uC0AC\uC9C4 \uD30C\uC77C\uBA85 \uCD2C\uC601\uC77C\uC790 \uBCC0\uD658 (\uD575\uC2EC \uB85C\uC9C1, \uC678\uBD80 \uB77C\uC774\uBE0C\uB7EC\uB9AC \uC5C6\uC74C) */
var PD = (function () {
  'use strict';

  var PHOTO_EXT = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp', 'tif', 'tiff', 'dng', 'cr2', 'cr3', 'nef', 'arw', 'raf', 'orf', 'rw2'];
  var VIDEO_EXT = ['mp4', 'mov', 'm4v', '3gp'];
  var ALL_EXT = PHOTO_EXT.concat(VIDEO_EXT);
  var TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

  function lower(s) { return String(s || '').toLowerCase(); }
  function getExt(name) {
    var i = String(name).lastIndexOf('.');
    return i < 0 ? '' : String(name).slice(i + 1).toLowerCase();
  }
  function extRaw(name) {
    var i = String(name).lastIndexOf('.');
    return i < 0 ? '' : String(name).slice(i);
  }
  function isSupported(name) { return ALL_EXT.indexOf(getExt(name)) >= 0; }

  // ---------- byte helpers ----------
  function u16be(b, o) { return (b[o] << 8) | b[o + 1]; }
  function u16le(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32be(b, o) { return ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3]; }
  function u32le(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | ((b[o + 3] << 24) >>> 0)) >>> 0; }
  function u64be(b, o) { return u32be(b, o) * 4294967296 + u32be(b, o + 4); }
  function readU(b, o, size) {
    if (!size) return 0;
    if (size === 1) return b[o];
    if (size === 2) return u16be(b, o);
    if (size === 3) return (b[o] << 16) + (b[o + 1] << 8) + b[o + 2];
    if (size === 4) return u32be(b, o);
    if (size === 8) return u64be(b, o);
    var v = 0;
    for (var i = 0; i < size; i++) v = v * 256 + b[o + i];
    return v;
  }
  function fourcc(b, o) { return String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]); }
  function startsWithStr(b, o, s) {
    if (o < 0 || o + s.length > b.length) return false;
    for (var i = 0; i < s.length; i++) if (b[o + i] !== s.charCodeAt(i)) return false;
    return true;
  }
  function findStr(b, s, from) {
    var start = from || 0, n = s.length, first = s.charCodeAt(0);
    var limit = b.length - n;
    for (var i = start; i <= limit; i++) {
      if (b[i] !== first) continue;
      var ok = true;
      for (var j = 1; j < n; j++) { if (b[i + j] !== s.charCodeAt(j)) { ok = false; break; } }
      if (ok) return i;
    }
    return -1;
  }
  function asciiText(b, from, to) {
    var s = '';
    var end = Math.min(to, b.length);
    for (var i = from; i < end; i++) { var c = b[i]; if (c === 0) break; s += String.fromCharCode(c); }
    return s;
  }

  // ---------- date parsing / formatting ----------
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }

  function parseDateText(input) {
    if (!input) return null;
    var s = String(input).replace(/\u0000/g, ' ').trim();
    if (!s) return null;
    var m = /(\d{4})[:\-\/.](\d{1,2})[:\-\/.](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?\s*(Z|[+\-]\d{2}:?\d{2})?/.exec(s);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var h = m[4] === undefined ? 0 : +m[4], mi = m[5] === undefined ? 0 : +m[5], se = m[6] === undefined ? 0 : +m[6];
    if (y < 1970 || y > 2100) return null;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || se > 59) return null;
    var tz = m[7];
    if (tz) {
      var offMin = 0;
      if (tz !== 'Z') {
        var sign = tz.charAt(0) === '-' ? -1 : 1;
        var oh = +tz.substr(1, 2), om = tz.length >= 6 ? +tz.substr(4, 2) : +tz.substr(3, 2);
        offMin = sign * (oh * 60 + (om || 0));
      }
      var ms = Date.UTC(y, mo - 1, d, h, mi, se) - offMin * 60000;
      var dt = new Date(ms);
      if (isNaN(dt.getTime())) return null;
      return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate(), H: dt.getHours(), M: dt.getMinutes(), S: dt.getSeconds() };
    }
    return { y: y, m: mo, d: d, H: h, M: mi, S: se };
  }

  function stamp(dt) {
    if (!dt) return '';
    return dt.y + '-' + pad(dt.m, 2) + '-' + pad(dt.d, 2) + '_' + pad(dt.H, 2) + pad(dt.M, 2) + pad(dt.S, 2);
  }

  // ---------- TIFF / EXIF ----------
  function tiffBase(u8, base) {
    if (!u8 || base < 0 || base + 8 > u8.length) return null;
    var le = u8[base] === 0x49 && u8[base + 1] === 0x49;
    var be = u8[base] === 0x4D && u8[base + 1] === 0x4D;
    if (!le && !be) return null;
    var first = le ? u32le(u8, base + 4) : u32be(u8, base + 4);
    if (first < 8 || base + first + 2 > u8.length) return null;
    return { le: le, base: base, first: first };
  }

  function tiffIfd(u8, t, absOff) {
    if (absOff < 0 || absOff + 2 > u8.length) return null;
    var n = t.le ? u16le(u8, absOff) : u16be(u8, absOff);
    if (n <= 0 || n > 512) return null;
    var list = [], p = absOff + 2;
    for (var i = 0; i < n; i++, p += 12) {
      if (p + 12 > u8.length) break;
      list.push({
        tag: t.le ? u16le(u8, p) : u16be(u8, p),
        type: t.le ? u16le(u8, p + 2) : u16be(u8, p + 2),
        count: t.le ? u32le(u8, p + 4) : u32be(u8, p + 4),
        field: p + 8
      });
    }
    return list.length ? list : null;
  }

  function tiffValueOffset(u8, t, e) {
    var size = TYPE_SIZE[e.type] || 1;
    var total = size * e.count;
    if (total <= 4) return e.field;
    var off = (t.le ? u32le(u8, e.field) : u32be(u8, e.field)) + t.base;
    if (off < 0 || off + total > u8.length) return null;
    return off;
  }

  function tiffAscii(u8, t, e) {
    var off = tiffValueOffset(u8, t, e);
    if (off == null) return null;
    var n = Math.min(e.count, u8.length - off), s = '';
    for (var i = 0; i < n; i++) { var c = u8[off + i]; if (c === 0) break; s += String.fromCharCode(c); }
    return s;
  }

  function tiffLong(u8, t, e) {
    var size = TYPE_SIZE[e.type] || 4;
    var off;
    if (size * e.count <= 4) off = e.field;
    else off = tiffValueOffset(u8, t, e);
    if (off == null || off + 4 > u8.length) return null;
    return t.le ? u32le(u8, off) : u32be(u8, off);
  }

  function tiffDate(u8, base) {
    var t = tiffBase(u8, base);
    if (!t) return null;
    var ifd0 = tiffIfd(u8, t, t.base + t.first);
    if (!ifd0) return null;
    var exifPtr = null, dtIfd0 = null, dtO0 = null, dtD0 = null;
    for (var i = 0; i < ifd0.length; i++) {
      var e = ifd0[i];
      if (e.tag === 0x8769 && exifPtr == null) exifPtr = tiffLong(u8, t, e);
      else if (e.tag === 0x0132 && !dtIfd0) dtIfd0 = tiffAscii(u8, t, e);
      else if (e.tag === 0x9003 && !dtO0) dtO0 = tiffAscii(u8, t, e);
      else if (e.tag === 0x9004 && !dtD0) dtD0 = tiffAscii(u8, t, e);
    }
    if (exifPtr) {
      var ex = tiffIfd(u8, t, t.base + exifPtr);
      var dtO = null, dtD = null;
      if (ex) {
        for (var j = 0; j < ex.length; j++) {
          if (ex[j].tag === 0x9003 && !dtO) dtO = tiffAscii(u8, t, ex[j]);
          else if (ex[j].tag === 0x9004 && !dtD) dtD = tiffAscii(u8, t, ex[j]);
        }
      }
      var dO = parseDateText(dtO), dD = parseDateText(dtD);
      if (dO) { dO.code = 'exif-original'; return dO; }
      if (dD) { dD.code = 'exif-digitized'; return dD; }
    }
    var dO0 = parseDateText(dtO0), dD0 = parseDateText(dtD0);
    if (dO0) { dO0.code = 'exif-original'; return dO0; }
    if (dD0) { dD0.code = 'exif-digitized'; return dD0; }
    var d = parseDateText(dtIfd0);
    if (d) { d.code = 'exif-datetime'; return d; }
    return null;
  }

  function dateFromXmp(text) {
    if (!text) return null;
    var pats = [
      /xmp:CreateDate\s*=\s*["']([^"']+)["']/i,
      /exif:DateTimeOriginal\s*=\s*["']([^"']+)["']/i,
      /photoshop:DateCreated\s*=\s*["']([^"']+)["']/i,
      /<xmp:CreateDate>([^<]+)</i,
      /<exif:DateTimeOriginal>([^<]+)</i,
      /<photoshop:DateCreated>([^<]+)</i
    ];
    for (var i = 0; i < pats.length; i++) {
      var m = pats[i].exec(text);
      if (m) {
        var d = parseDateText(m[1]);
        if (d) { d.code = 'xmp'; return d; }
      }
    }
    return null;
  }

  // ---------- JPEG ----------
  function jpegDateBuf(u8) {
    if (!(u8[0] === 0xFF && u8[1] === 0xD8)) return null;
    var i = 2, guard = 0;
    while (i + 4 <= u8.length && guard++ < 4096) {
      if (u8[i] !== 0xFF) { i++; continue; }
      var marker = u8[i + 1];
      if (marker === 0xFF) { i++; continue; }
      if (marker === 0x01 || (marker >= 0xD0 && marker <= 0xD8)) { i += 2; continue; }
      if (marker === 0xD9 || marker === 0xDA) break;
      var len = u16be(u8, i + 2);
      if (len < 2) break;
      var seg = i + 4, segEnd = i + 2 + len;
      if (segEnd > u8.length) segEnd = u8.length;
      if (marker === 0xE1) {
        if (startsWithStr(u8, seg, 'Exif\u0000\u0000')) {
          var d = tiffDate(u8, seg + 6);
          if (d) return d;
        } else if (startsWithStr(u8, seg, 'http://ns.adobe.com/xap/1.0/\u0000')) {
          var x = dateFromXmp(asciiText(u8, seg + 29, segEnd));
          if (x) return x;
        }
      }
      i = segEnd;
    }
    return null;
  }

  // ---------- PNG ----------
  function pngDateBuf(u8) {
    if (!(u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4E && u8[3] === 0x47)) return null;
    var i = 8, guard = 0;
    while (i + 12 <= u8.length && guard++ < 4096) {
      var len = u32be(u8, i), type = fourcc(u8, i + 4);
      var ds = i + 8, de = ds + len;
      if (len < 0 || de > u8.length) return null;
      if (type === 'eXIf') {
        var start = startsWithStr(u8, ds, 'Exif\u0000\u0000') ? ds + 6 : ds;
        var d = tiffDate(u8, start);
        if (d) return d;
      } else if (type === 'tEXt') {
        var key = asciiText(u8, ds, Math.min(ds + 80, de));
        var body = asciiText(u8, ds + key.length + 1, de);
        if (/creation time|date|time/i.test(key)) {
          var dd = parseDateText(body);
          if (dd) { dd.code = 'png-text'; return dd; }
        }
        var xx = dateFromXmp(body);
        if (xx) return xx;
      } else if (type === 'iTXt') {
        var key2 = asciiText(u8, ds, Math.min(ds + 80, de));
        var p2 = ds + key2.length + 1;
        if (p2 + 2 <= de && u8[p2] === 0) { // \uC555\uCD95\uB418\uC9C0 \uC54A\uC740 iTXt\uB9CC \uC77D\uB294\uB2E4
          p2 += 2;
          while (p2 < de && u8[p2] !== 0) p2++; // language tag
          p2++;
          while (p2 < de && u8[p2] !== 0) p2++; // translated keyword
          p2++;
          var body2 = asciiText(u8, p2, de);
          var dd2 = parseDateText(body2);
          if (dd2 && /creation time|date|time/i.test(key2)) { dd2.code = 'png-text'; return dd2; }
          var xx2 = dateFromXmp(body2);
          if (xx2) return xx2;
        }
      } else if (type === 'IEND') break;
      i = de + 4;
    }
    return null;
  }

  // ---------- WebP ----------
  function webpDateBuf(u8) {
    if (!startsWithStr(u8, 0, 'RIFF') || !startsWithStr(u8, 8, 'WEBP')) return null;
    var i = 12, guard = 0;
    while (i + 8 <= u8.length && guard++ < 4096) {
      var id = fourcc(u8, i), len = u32le(u8, i + 4);
      var ds = i + 8, de = ds + len;
      if (de > u8.length) de = u8.length;
      if (id === 'EXIF') {
        var d = tiffDate(u8, startsWithStr(u8, ds, 'Exif\u0000\u0000') ? ds + 6 : ds);
        if (d) return d;
      } else if (id === 'XMP ') {
        var x = dateFromXmp(asciiText(u8, ds, de));
        if (x) return x;
      }
      i = de + (len % 2);
    }
    return null;
  }

  // ---------- ISO BMFF boxes ----------
  function walkBoxes(u8, start, end, cb) {
    var i = start, guard = 0;
    var limit = Math.min(end, u8.length);
    while (i + 8 <= limit && guard++ < 100000) {
      var size = u32be(u8, i), type = fourcc(u8, i + 4), num = u32be(u8, i + 4);
      var hdr = 8;
      if (size === 1) {
        if (i + 16 > limit) break;
        size = u64be(u8, i + 8);
        hdr = 16;
      } else if (size === 0) {
        size = limit - i;
      }
      if (size < hdr) break;
      var box = { type: type, num: num, start: i + hdr, end: Math.min(i + size, limit), boxStart: i };
      if (cb(box) === false) return;
      i += size;
    }
  }

  function findBoxes(u8, start, end, want) {
    var list = [];
    walkBoxes(u8, start, end, function (b) { if (want.indexOf(b.type) >= 0) list.push(b); });
    return list;
  }

  function heifExifItemId(u8, iinf) {
    var p = iinf.start;
    if (p + 6 > iinf.end) return null;
    var ver = u8[p];
    var start = p + 4 + (ver === 0 ? 2 : 4);
    var id = null;
    walkBoxes(u8, start, iinf.end, function (b) {
      if (b.type !== 'infe') return;
      var v = u8[b.start], q = b.start + 4;
      if (v >= 2) {
        var itemId = (v === 2) ? u16be(u8, q) : u32be(u8, q);
        q += (v === 2) ? 2 : 4;
        q += 2; // protection index
        var typ = fourcc(u8, q);
        if (typ === 'Exif' && id == null) id = itemId;
      }
    });
    return id;
  }

  function heifIlocExtent(u8, iloc, itemId) {
    var p = iloc.start;
    if (p + 6 > iloc.end) return null;
    var ver = u8[p];
    var q = p + 4;
    var b0 = u8[q], b1 = u8[q + 1];
    q += 2;
    var offSize = b0 >> 4, lenSize = b0 & 15;
    var baseSize = b1 >> 4;
    var idxSize = (ver === 1 || ver === 2) ? (b1 & 15) : 0;
    var count = ver === 2 ? u32be(u8, q) : u16be(u8, q);
    q += ver === 2 ? 4 : 2;
    for (var i = 0; i < count; i++) {
      var id = ver === 2 ? u32be(u8, q) : u16be(u8, q);
      q += ver === 2 ? 4 : 2;
      var method = 0;
      if (ver === 1 || ver === 2) { method = u16be(u8, q) & 15; q += 2; }
      q += 2; // data reference index
      var baseOff = readU(u8, q, baseSize); q += baseSize;
      var extCount = u16be(u8, q); q += 2;
      for (var k = 0; k < extCount; k++) {
        if (idxSize > 0) q += idxSize;
        var eoff = readU(u8, q, offSize); q += offSize;
        var elen = readU(u8, q, lenSize); q += lenSize;
        if (id === itemId) return { offset: baseOff + eoff, length: elen, method: method };
      }
    }
    return null;
  }

  function exifItemDate(buf) {
    if (!buf || buf.length < 12) return null;
    var tries = [u32be(buf, 0), 0, 4, 8, 12];
    for (var i = 0; i < tries.length; i++) {
      var off = tries[i];
      if (off < 0 || off + 12 > buf.length) continue;
      if (startsWithStr(buf, off, 'Exif\u0000\u0000')) {
        var d = tiffDate(buf, off + 6);
        if (d) { d.code = 'heif-exif'; return d; }
      }
      var d2 = tiffDate(buf, off);
      if (d2) { d2.code = 'heif-exif'; return d2; }
    }
    var idx = findStr(buf, 'Exif\u0000\u0000', 0);
    if (idx >= 0) {
      var d3 = tiffDate(buf, idx + 6);
      if (d3) { d3.code = 'heif-exif'; return d3; }
    }
    for (var j = 0; j + 8 < buf.length; j++) {
      var ii = buf[j] === 0x49 && buf[j + 1] === 0x49 && buf[j + 2] === 0x2A && buf[j + 3] === 0x00;
      var mm = buf[j] === 0x4D && buf[j + 1] === 0x4D && buf[j + 2] === 0x00 && buf[j + 3] === 0x2A;
      if (ii || mm) {
        var d4 = tiffDate(buf, j);
        if (d4) { d4.code = 'heif-exif'; return d4; }
        j += 3;
      }
    }
    return null;
  }

  function mvhdDate(u8, b) {
    if (b.start + 8 > b.end) return null;
    var v = u8[b.start];
    var secs = v === 1 ? u64be(u8, b.start + 4) : u32be(u8, b.start + 4);
    if (!secs) return null;
    var ms = (secs - 2082844800) * 1000;
    if (ms <= 0) return null;
    var dt = new Date(ms);
    if (isNaN(dt.getTime()) || dt.getFullYear() < 1970) return null;
    return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate(), H: dt.getHours(), M: dt.getMinutes(), S: dt.getSeconds(), code: 'mvhd' };
  }

  function textBoxDate(u8, b) {
    var s = '';
    var end = Math.min(b.end, b.start + 512);
    for (var i = b.start; i < end; i++) {
      var c = u8[i];
      s += (c >= 0x20 && c < 0x7F) ? String.fromCharCode(c) : ' ';
    }
    return parseDateText(s);
  }

  function parseKeys(u8, b) {
    if (b.start + 8 > b.end) return null;
    var count = u32be(u8, b.start + 4);
    if (count > 2000) return null;
    var p = b.start + 8, map = {};
    for (var i = 0; i < count && p + 8 <= b.end; i++) {
      var size = u32be(u8, p);
      if (size < 8) break;
      var name = asciiText(u8, p + 8, Math.min(p + size, b.end));
      map[i + 1] = name;
      p += size;
    }
    return map;
  }

  function metaIlstDate(u8, meta) {
    var keysBox = null, ilst = null;
    walkBoxes(u8, meta.start + 4, meta.end, function (b) {
      if (b.type === 'keys') keysBox = b;
      else if (b.type === 'ilst') ilst = b;
    });
    if (ilst) {
      var keyNames = keysBox ? parseKeys(u8, keysBox) : null;
      var result = null;
      walkBoxes(u8, ilst.start, ilst.end, function (item) {
        var key = keyNames ? keyNames[item.num] : null;
        var isDay = key ? /creationdate|date|creation_date/i.test(key) : (item.type === '\u00A9day');
        if (!isDay) return;
        var dataBoxes = findBoxes(u8, item.start, item.end, ['data']);
        for (var i = 0; i < dataBoxes.length; i++) {
          var d = textBoxDate(u8, dataBoxes[i]);
          if (d) {
            d.code = key && /creationdate/i.test(key) ? 'quicktime-creationdate' : 'quicktime-day';
            result = d;
            return;
          }
        }
      });
      if (result) return result;
      if (keysBox && ilst) {
        // mdta \uD615\uC2DD\uC5D0\uC11C \uD0A4 \uC774\uB984\uC744 \uCC3E\uC9C0 \uBABB\uD574\uB3C4 \uAC12\uC5D0\uC11C \uB0A0\uC9DC\uB97C \uCC3E\uC544\uBCF8\uB2E4
        var loose = null;
        walkBoxes(u8, ilst.start, ilst.end, function (item) {
          if (loose) return false;
          var dataBoxes = findBoxes(u8, item.start, item.end, ['data']);
          for (var i = 0; i < dataBoxes.length; i++) {
            var d = textBoxDate(u8, dataBoxes[i]);
            if (d) { d.code = 'quicktime-creationdate'; loose = d; return; }
          }
        });
        if (loose) return loose;
      }
    }
    return null;
  }

  function moovDate(u8, moov) {
    var dayDate = null, mv = null;
    walkBoxes(u8, moov.start, moov.end, function (b) {
      if (b.type === 'mvhd' && !mv) mv = mvhdDate(u8, b);
      else if (b.type === 'udta') {
        walkBoxes(u8, b.start, b.end, function (c) {
          if (c.type === '\u00A9day') {
            var d = textBoxDate(u8, c);
            if (d && !dayDate) { d.code = 'quicktime-day'; dayDate = d; }
          } else if (c.type === 'meta') {
            var m = metaIlstDate(u8, c);
            if (m && !dayDate) dayDate = m;
          }
        });
      } else if (b.type === 'meta') {
        var m2 = metaIlstDate(u8, b);
        if (m2 && !dayDate) dayDate = m2;
      }
    });
    return dayDate || mv;
  }

  function cr3Date(u8) {
    var types = ['CMT2', 'CMT1'];
    for (var i = 0; i < types.length; i++) {
      var from = 0, pos, guard = 0;
      while (guard++ < 8 && (pos = findStr(u8, types[i], from)) >= 0) {
        var start = pos + 4;
        if (start + 8 <= u8.length && tiffBase(u8, start)) {
          var d = tiffDate(u8, start);
          if (d) { d.code = 'cr3-exif'; return d; }
        }
        from = pos + 4;
      }
    }
    return null;
  }

  function bmffImageDateBuf(u8) {
    var meta = null, moov = null;
    walkBoxes(u8, 0, u8.length, function (b) {
      if (b.type === 'meta' && !meta) meta = b;
      else if (b.type === 'moov' && !moov) moov = b;
    });
    if (meta) {
      var iinf = null, iloc = null, idat = null;
      walkBoxes(u8, meta.start + 4, meta.end, function (b) {
        if (b.type === 'iinf') iinf = b;
        else if (b.type === 'iloc') iloc = b;
        else if (b.type === 'idat') idat = b;
      });
      if (iinf && iloc) {
        var itemId = heifExifItemId(u8, iinf);
        if (itemId != null) {
          var ext = heifIlocExtent(u8, iloc, itemId);
          if (ext) {
            if (ext.method === 1 && idat) return { needRead: { offset: idat.start + ext.offset, length: ext.length }, code: 'heif-exif' };
            if (ext.method === 0) return { needRead: ext, code: 'heif-exif' };
          }
        }
      }
    }
    if (moov) {
      var cr = cr3Date(u8);
      if (cr) return cr;
      var d = moovDate(u8, moov);
      if (d) { d.code = d.code || 'mvhd'; return d; }
    }
    return null;
  }

  function movieDateBuf(u8) {
    var moovs = findBoxes(u8, 0, u8.length, ['moov']);
    for (var i = 0; i < moovs.length; i++) {
      var d = moovDate(u8, moovs[i]);
      if (d) return d;
    }
    if (startsWithStr(u8, 4, 'ftyp')) {
      var b = bmffImageDateBuf(u8);
      if (b && !b.needRead) return b;
    }
    return null;
  }

  // \uD30C\uC77C \uB05D\uBD80\uBD84\uC744 \uC77D\uC5C8\uC744 \uB54C\uB294 \uBC15\uC2A4 \uACBD\uACC4\uAC00 \uC544\uB2D0 \uC218 \uC788\uC73C\uBBC0\uB85C moov \uC11C\uBA85\uC744 \uCC3E\uC544 \uD06C\uAE30\uB97C \uC77D\uB294\uB2E4
  function moovInTail(u8) {
    var from = 0, guard = 0;
    while (guard++ < 64) {
      var pos = findStr(u8, 'moov', from);
      if (pos < 4) return null;
      var size = u32be(u8, pos - 4);
      var start = pos - 4;
      if (size === 1 && pos + 12 <= u8.length) {
        size = u64be(u8, pos + 4);
        start = pos - 4;
      }
      if (size >= 8 && start + size <= u8.length) {
        var d = moovDate(u8, { type: 'moov', start: pos + 4, end: start + size });
        if (d) return d;
      }
      from = pos + 4;
    }
    return null;
  }

  // ---------- reader API ----------
  function readerFromBytes(u8) {
    return {
      size: u8.length,
      read: function (start, len) {
        var s = Math.max(0, Math.min(start, u8.length));
        var e = Math.max(s, Math.min(u8.length, s + (len || 0)));
        return Promise.resolve(u8.subarray(s, e));
      }
    };
  }

  function sniffDate(u8) {
    if (u8[0] === 0xFF && u8[1] === 0xD8) return jpegDateBuf(u8);
    if (u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4E && u8[3] === 0x47) return pngDateBuf(u8);
    if (startsWithStr(u8, 0, 'RIFF') && startsWithStr(u8, 8, 'WEBP')) return webpDateBuf(u8);
    if (tiffBase(u8, 0)) return tiffDate(u8, 0);
    if (startsWithStr(u8, 4, 'ftyp')) {
      var b = bmffImageDateBuf(u8);
      if (b && b.needRead) return null;
      return b;
    }
    return null;
  }

  function sniffAsync(reader, u8) {
    if (u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4E && u8[3] === 0x47) return Promise.resolve(pngDateBuf(u8));
    if (startsWithStr(u8, 4, 'ftyp')) {
      var b = bmffImageDateBuf(u8);
      if (b && b.needRead) {
        var need = b.needRead;
        return reader.read(need.offset, Math.min(need.length || 262144, 524288)).then(function (p) {
          return exifItemDate(p) || movieDateBuf(u8);
        });
      }
      if (b) return Promise.resolve(b);
      return Promise.resolve(movieDateBuf(u8));
    }
    return Promise.resolve(sniffDate(u8));
  }

  function extractDate(reader, name) {
    var ext = getExt(name);
    var headSize = 1024 * 1024;
    return reader.read(0, Math.min(reader.size, headSize)).then(function (head) {
      if (ext === 'jpg' || ext === 'jpeg') return jpegDateBuf(head) || sniffAsync(reader, head);
      if (ext === 'png') return pngDateBuf(head) || sniffAsync(reader, head);
      if (ext === 'webp') return webpDateBuf(head) || sniffAsync(reader, head);
      if (ext === 'raf') {
        if (!startsWithStr(head, 0, 'FUJIFILM')) return sniffAsync(reader, head);
        var joff = u32be(head, 84), jlen = u32be(head, 88);
        if (!joff) return null;
        var inner = (joff + jlen <= head.length) ? Promise.resolve(head.subarray(joff, joff + jlen)) : reader.read(joff, Math.min(jlen || 262144, 262144));
        return inner.then(function (buf) { return jpegDateBuf(buf) || sniffAsync(reader, head); });
      }
      if (ext === 'tif' || ext === 'tiff' || ext === 'dng' || ext === 'cr2' || ext === 'nef' || ext === 'arw' || ext === 'orf' || ext === 'rw2') {
        var d = tiffDate(head, 0);
        if (d) return d;
        var idx = findStr(head, 'Exif\u0000\u0000', 0);
        if (idx >= 0) {
          var d2 = tiffDate(head, idx + 6);
          if (d2) return d2;
        }
        var j = findStr(head, '\u00FF\u00D8\u00FF', 0);
        if (j >= 0) {
          var d3 = jpegDateBuf(head.subarray(j));
          if (d3) return d3;
        }
        return sniffAsync(reader, head);
      }
      if (ext === 'heic' || ext === 'heif' || ext === 'cr3') {
        var r = bmffImageDateBuf(head);
        if (r && r.needRead) {
          var need = r.needRead;
          return reader.read(need.offset, Math.min(need.length || 262144, 524288)).then(function (payload) {
            var d5 = exifItemDate(payload);
            if (d5) return d5;
            var r2 = movieDateBuf(head);
            return r2 || sniffAsync(reader, head);
          });
        }
        if (r) return r;
        return movieDateBuf(head) || sniffAsync(reader, head);
      }
      if (ext === 'mp4' || ext === 'mov' || ext === 'm4v' || ext === '3gp') {
        var d4 = movieDateBuf(head);
        if (d4) return d4;
        if (reader.size > head.length) {
          var tailLen = Math.min(reader.size, 2 * 1024 * 1024);
          var tailStart = reader.size - tailLen;
          return reader.read(tailStart, tailLen).then(function (tail) {
            var d6 = movieDateBuf(tail) || moovInTail(tail);
            return d6 || sniffAsync(reader, head);
          });
        }
        return sniffAsync(reader, head);
      }
      return sniffAsync(reader, head);
    }).catch(function () { return null; });
  }

  // ---------- naming plan ----------
  function buildPlan(items, reservedByDir) {
    var reserved = {};
    if (reservedByDir) {
      for (var d in reservedByDir) {
        if (!Object.prototype.hasOwnProperty.call(reservedByDir, d)) continue;
        var names = reservedByDir[d] || [];
        for (var i = 0; i < names.length; i++) reserved[lower(d) + '/' + lower(names[i])] = 1;
      }
    }
    var used = {}, out = [];
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      var dirKey = lower(it.dir || '');
      var rec = { id: it.id, name: it.name, dir: it.dir || '', dt: it.dt || null, code: it.code || '', newName: '', status: 'skip', note: '' };
      if (!it.dt) {
        rec.note = '\uCD2C\uC601\uC77C\uC790 \uC5C6\uC74C';
        out.push(rec);
        continue;
      }
      var ext = extRaw(it.name);
      var base = stamp(it.dt);
      var cand = base + ext;
      if (lower(cand) === lower(it.name)) {
        rec.newName = it.name;
        rec.status = 'keep';
        rec.note = '\uC774\uBBF8 \uAC19\uC740 \uC774\uB984';
        used[dirKey + '/' + lower(it.name)] = 1;
        out.push(rec);
        continue;
      }
      var n = 0, name2 = cand;
      while (reserved[dirKey + '/' + lower(name2)] || used[dirKey + '/' + lower(name2)]) {
        n++;
        if (n > 99) break;
        name2 = base + '_' + pad(n, 2) + ext;
      }
      used[dirKey + '/' + lower(name2)] = 1;
      rec.newName = name2;
      rec.status = 'change';
      out.push(rec);
    }
    return out;
  }

  function summarize(plan) {
    var s = { total: plan.length, change: 0, keep: 0, skip: 0 };
    for (var i = 0; i < plan.length; i++) {
      if (plan[i].status === 'change') s.change++;
      else if (plan[i].status === 'keep') s.keep++;
      else s.skip++;
    }
    return s;
  }

  // ---------- ZIP (STORE) ----------
  var CRC_TABLE = (function () {
    var t = new Int32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c;
    }
    return t;
  })();

  function crc32(u8) {
    var c = 0 ^ (-1);
    for (var i = 0; i < u8.length; i++) c = (c >>> 8) ^ CRC_TABLE[(c ^ u8[i]) & 0xFF];
    return (c ^ (-1)) >>> 0;
  }

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
        out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }

  function dosDateTime(d) {
    var year = d.getFullYear();
    if (year < 1980) year = 1980;
    var time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds() / 2)) & 31);
    var date = (((year - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
    return { time: time, date: date };
  }

  function w16(arr, v) { arr.push(v & 0xFF, (v >> 8) & 0xFF); }
  function w32(arr, v) { arr.push(v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF); }

  function buildZip(files, now) {
    var d = dosDateTime(now || new Date());
    var local = [], central = [], offset = 0, count = 0;
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var nameBytes = utf8Bytes(f.name);
      var data = f.data;
      var crc = crc32(data);
      var head = [];
      w32(head, 0x04034b50); w16(head, 20); w16(head, 0x0800); w16(head, 0);
      w16(head, d.time); w16(head, d.date);
      w32(head, crc); w32(head, data.length); w32(head, data.length);
      w16(head, nameBytes.length); w16(head, 0);
      var headBuf = new Uint8Array(head);
      local.push(headBuf, nameBytes, data);

      var cd = [];
      w32(cd, 0x02014b50); w16(cd, 20); w16(cd, 20); w16(cd, 0x0800); w16(cd, 0);
      w16(cd, d.time); w16(cd, d.date);
      w32(cd, crc); w32(cd, data.length); w32(cd, data.length);
      w16(cd, nameBytes.length); w16(cd, 0); w16(cd, 0);
      w16(cd, 0); w16(cd, 0); w32(cd, 0); w32(cd, offset);
      central.push(new Uint8Array(cd), nameBytes);
      offset += headBuf.length + nameBytes.length + data.length;
      count++;
    }
    var cdSize = 0;
    for (var j = 0; j < central.length; j++) cdSize += central[j].length;
    var eocd = [];
    w32(eocd, 0x06054b50); w16(eocd, 0); w16(eocd, 0);
    w16(eocd, count); w16(eocd, count); w32(eocd, cdSize); w32(eocd, offset); w16(eocd, 0);
    var all = local.concat(central, [new Uint8Array(eocd)]);
    var total = 0;
    for (var k = 0; k < all.length; k++) total += all[k].length;
    var out = new Uint8Array(total), pos = 0;
    for (var m = 0; m < all.length; m++) { out.set(all[m], pos); pos += all[m].length; }
    return out;
  }

  return {
    PHOTO_EXT: PHOTO_EXT,
    VIDEO_EXT: VIDEO_EXT,
    isSupported: isSupported,
    getExt: getExt,
    extOf: getExt,
    extractDate: extractDate,
    readerFromBytes: readerFromBytes,
    parseDateText: parseDateText,
    stamp: stamp,
    buildPlan: buildPlan,
    summarize: summarize,
    buildZip: buildZip,
    crc32: crc32,
    _internal: { jpegDateBuf: jpegDateBuf, pngDateBuf: pngDateBuf, webpDateBuf: webpDateBuf, tiffDate: tiffDate, movieDateBuf: movieDateBuf, moovInTail: moovInTail, bmffImageDateBuf: bmffImageDateBuf, exifItemDate: exifItemDate, u32be: u32be }
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = PD; }

/* \uCC29\uCC29\uB3C4\uAD6C - \uC0AC\uC9C4 \uD30C\uC77C\uBA85 \uCD2C\uC601\uC77C\uC790 \uBCC0\uD658 (\uD654\uBA74 \uB3D9\uC791) */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var MAX_ROWS = 400;
  var SRC_LABEL = {
    'exif-original': 'EXIF \uCD2C\uC601\uC77C\uC2DC',
    'exif-digitized': 'EXIF \uB514\uC9C0\uD138\uD654',
    'exif-datetime': 'EXIF \uB0A0\uC9DC',
    'xmp': 'XMP \uAE30\uB85D',
    'png-text': 'PNG \uD14D\uC2A4\uD2B8',
    'heif-exif': 'HEIC EXIF',
    'quicktime-creationdate': '\uC544\uC774\uD3F0 \uCD2C\uC601\uC77C\uC2DC',
    'quicktime-day': '\uB3D9\uC601\uC0C1 \uCD2C\uC601\uC77C\uC2DC',
    'mvhd': '\uB3D9\uC601\uC0C1 \uC0DD\uC131\uC77C\uC2DC'
  };
  var STATE = { mode: 'folder', items: [], plan: [], undo: [], busy: false, dir: null };
  var canFolder = typeof window.showDirectoryPicker === 'function';

  function msg(text, kind) {
    var el = $('pdr-msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'pdr-msg' + (kind ? ' pdr-' + kind : '');
  }

  function progress(text) {
    var el = $('pdr-progress');
    if (!el) return;
    if (text) { el.hidden = false; el.textContent = text; }
    else { el.hidden = true; el.textContent = ''; }
  }

  function resetView() {
    STATE.items = [];
    STATE.plan = [];
    STATE.undo = [];
    var tb = $('pdr-tbody');
    if (tb) tb.textContent = '';
    $('pdr-summary').hidden = true;
    $('pdr-tablewrap').hidden = true;
    $('pdr-more').hidden = true;
    $('pdr-actions').hidden = true;
    $('pdr-undo').hidden = true;
    msg('');
  }

  function setMode(mode) {
    if (mode === 'folder' && !canFolder) return;
    STATE.mode = mode;
    $('pdr-tab-folder').className = 'pdr-tab' + (mode === 'folder' ? ' pdr-on' : '');
    $('pdr-tab-zip').className = 'pdr-tab' + (mode === 'zip' ? ' pdr-on' : '');
    $('pdr-pane-folder').hidden = mode !== 'folder';
    $('pdr-pane-zip').hidden = mode !== 'zip';
    resetView();
    progress('');
  }

  function fileReader(file) {
    return {
      size: file.size,
      read: function (start, len) {
        return file.slice(start, start + (len || 0)).arrayBuffer().then(function (buf) {
          return new Uint8Array(buf);
        });
      }
    };
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function nowStamp() {
    var d = new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '_' + pad(d.getHours()) + pad(d.getMinutes());
  }

  function dateText(dt) {
    return dt.y + '-' + pad(dt.m) + '-' + pad(dt.d) + ' ' + pad(dt.H) + ':' + pad(dt.M) + ':' + pad(dt.S);
  }

  // ---------- \uC2A4\uCE94 ----------
  function scanMeta(list, reserved) {
    var results = new Array(list.length);
    var idx = 0, done = 0, total = list.length;

    function worker() {
      if (idx >= total) return Promise.resolve();
      var i = idx++;
      var item = list[i];
      return Promise.resolve()
        .then(function () { return item.getFile(); })
        .then(function (file) { return PD.extractDate(fileReader(file), item.name); })
        .then(function (d) {
          if (d) results[i] = { dt: d, code: d.code || '' };
        })
        .catch(function () { })
        .then(function () {
          done++;
          if (done % 5 === 0 || done === total) {
            progress('\uCD2C\uC601\uC77C\uC790\uB97C \uD655\uC778\uD558\uB294 \uC911... ' + done + ' / ' + total);
          }
          return worker();
        });
    }

    var workers = [];
    for (var w = 0; w < 3; w++) workers.push(worker());
    return Promise.all(workers).then(function () {
      finishScan(list, reserved, results);
    }).catch(function (e) {
      STATE.busy = false;
      progress('');
      msg('\uC0AC\uC9C4\uC744 \uC77D\uB2E4\uAC00 \uBB38\uC81C\uAC00 \uC0DD\uACBC\uC5B4\uC694: ' + (e && e.message || e), 'warn');
    });
  }

  function finishScan(list, reserved, results) {
    var items = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var r = results[i] || {};
      items.push({
        id: i,
        name: it.name,
        dir: it.dir || '',
        dt: r.dt || null,
        code: r.code || '',
        handle: it.handle || null,
        parent: it.parent || null,
        getFile: it.getFile
      });
    }
    STATE.items = items;
    STATE.plan = PD.buildPlan(items, reserved || {});
    STATE.undo = [];
    STATE.busy = false;
    progress('');
    render();
  }

  async function listDir(dir, recursive, out, path) {
    var entries = dir.entries ? dir.entries() : null;
    if (!entries) return;
    for await (var pair of entries) {
      var name = pair[0], handle = pair[1];
      if (handle.kind === 'file') {
        out.push({
          name: name,
          dir: path,
          handle: handle,
          parent: dir,
          getFile: (function (h) { return function () { return h.getFile(); }; })(handle)
        });
      } else if (handle.kind === 'directory' && recursive) {
        await listDir(handle, true, out, path ? path + '/' + name : name);
      }
    }
  }

  async function pickFolder() {
    if (STATE.busy) return;
    var dir;
    try {
      dir = await window.showDirectoryPicker({ id: 'chakchak-photo-date', mode: 'readwrite' });
    } catch (e) {
      if (e && (e.name === 'AbortError' || e.name === 'NotAllowedError')) return;
      msg('\uD3F4\uB354\uB97C \uC5F4\uC9C0 \uBABB\uD588\uC5B4\uC694. \uD06C\uB86C\uC774\uB098 \uC5E3\uC9C0 \uCD5C\uC2E0 \uBC84\uC804\uC778\uC9C0 \uD655\uC778\uD574 \uC8FC\uC138\uC694. (' + (e && e.name || e) + ')', 'warn');
      return;
    }
    try {
      if (dir.queryPermission) {
        var perm = await dir.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted') perm = await dir.requestPermission({ mode: 'readwrite' });
        if (perm !== 'granted') { msg('\uD3F4\uB354\uC5D0 \uC774\uB984\uC744 \uC4F8 \uAD8C\uD55C\uC774 \uD544\uC694\uD574\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.', 'warn'); return; }
      }
    } catch (e2) { }
    STATE.dir = dir;
    scanFolderDir(dir);
  }

  async function scanFolderDir(dir) {
    if (STATE.busy) return;
    STATE.busy = true;
    resetView();
    progress('\uD3F4\uB354\uB97C \uC0B4\uD3B4\uBCF4\uB294 \uC911...');
    var all = [];
    try {
      await listDir(dir, $('pdr-recursive').checked, all, '');
    } catch (e3) {
      STATE.busy = false;
      progress('');
      msg('\uD3F4\uB354\uB97C \uC77D\uC9C0 \uBABB\uD588\uC5B4\uC694: ' + (e3 && e3.message || e3), 'warn');
      return;
    }
    var reserved = {}, list = [];
    for (var i = 0; i < all.length; i++) {
      var e4 = all[i];
      if (!reserved[e4.dir]) reserved[e4.dir] = [];
      reserved[e4.dir].push(e4.name);
      if (PD.isSupported(e4.name)) list.push(e4);
    }
    if (!list.length) {
      STATE.busy = false;
      progress('');
      msg('\uC774 \uD3F4\uB354\uC5D0\uB294 \uBC14\uAFC0 \uC218 \uC788\uB294 \uC0AC\uC9C4\u00B7\uB3D9\uC601\uC0C1\uC774 \uC5C6\uC5B4\uC694. (\uC9C0\uC6D0: JPG\u00B7PNG\u00B7HEIC\u00B7WebP\u00B7TIFF\u00B7RAW\u00B7MP4\u00B7MOV \uB4F1)', 'warn');
      return;
    }
    await scanMeta(list, reserved);
  }

  function scanZipList(list) {
    var reserved = {}, items = [];
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!reserved[e.dir]) reserved[e.dir] = [];
      reserved[e.dir].push(e.name);
      if (PD.isSupported(e.name)) items.push(e);
    }
    if (!items.length) {
      STATE.busy = false;
      progress('');
      msg('\uBC14\uAFC0 \uC218 \uC788\uB294 \uC0AC\uC9C4\u00B7\uB3D9\uC601\uC0C1\uC774 \uC5C6\uC5B4\uC694. (\uC9C0\uC6D0: JPG\u00B7PNG\u00B7HEIC\u00B7WebP\u00B7TIFF\u00B7RAW\u00B7MP4\u00B7MOV \uB4F1)', 'warn');
      return;
    }
    STATE.busy = true;
    progress('\uD30C\uC77C\uC744 \uD655\uC778\uD558\uB294 \uC911...');
    scanMeta(items, reserved);
  }

  function startFileList(files) {
    resetView();
    STATE.busy = true;
    var list = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      list.push({
        name: f.name,
        dir: '',
        file: f,
        getFile: (function (file) { return function () { return Promise.resolve(file); }; })(f)
      });
    }
    scanZipList(list);
  }

  function readEntry(entry, path, out) {
    if (entry.isFile) {
      return new Promise(function (resolve, reject) {
        entry.file(function (f) {
          out.push({
            name: f.name,
            dir: path,
            file: f,
            getFile: function () { return Promise.resolve(f); }
          });
          resolve();
        }, reject);
      });
    }
    if (entry.isDirectory) {
      var reader = entry.createReader();
      var next = function () {
        return new Promise(function (resolve, reject) { reader.readEntries(resolve, reject); })
          .then(function (batch) {
            if (!batch.length) return;
            var chain = Promise.resolve();
            batch.forEach(function (child) {
              chain = chain.then(function () {
                return readEntry(child, path ? path + '/' + entry.name : entry.name, out);
              });
            });
            return chain.then(next);
          });
      };
      return next();
    }
    return Promise.resolve();
  }

  async function startEntryList(entries) {
    resetView();
    STATE.busy = true;
    progress('\uD3F4\uB354 \uC548\uC758 \uD30C\uC77C\uC744 \uC138\uB294 \uC911...');
    var out = [];
    try {
      for (var i = 0; i < entries.length; i++) await readEntry(entries[i], '', out);
    } catch (e) {
      STATE.busy = false;
      progress('');
      msg('\uD3F4\uB354\uB97C \uC77D\uC9C0 \uBABB\uD588\uC5B4\uC694: ' + (e && e.message || e), 'warn');
      return;
    }
    scanZipList(out);
  }

  // ---------- \uD45C ----------
  function badge(status) {
    var map = {
      change: ['\uBCC0\uACBD \uC608\uC815', 'pdr-b-change'],
      keep: ['\uC720\uC9C0', 'pdr-b-keep'],
      skip: ['\uAC74\uB108\uB700', 'pdr-b-skip'],
      done: ['\uC644\uB8CC', 'pdr-b-done'],
      error: ['\uC2E4\uD328', 'pdr-b-error']
    };
    var m = map[status] || ['\u2014', ''];
    var span = document.createElement('span');
    span.className = 'pdr-badge ' + m[1];
    span.textContent = m[0];
    return span;
  }

  function rowEl(r) {
    var tr = document.createElement('tr');
    var td1 = document.createElement('td');
    td1.appendChild(badge(r.status));
    var td2 = document.createElement('td');
    td2.textContent = (r.dir ? r.dir + '/' : '') + r.name;
    var td3 = document.createElement('td');
    if (r.newName && r.status !== 'keep') {
      var b = document.createElement('span');
      b.className = 'pdr-new';
      b.textContent = r.newName;
      td3.appendChild(b);
    } else {
      td3.textContent = r.newName || '\u2014';
    }
    var td4 = document.createElement('td');
    if (r.dt) {
      td4.textContent = dateText(r.dt) + ' \u00B7 ' + (SRC_LABEL[r.code] || '\uCD2C\uC601\uC77C\uC2DC');
    } else {
      td4.textContent = r.note || '\uCD2C\uC601\uC77C\uC790 \uC5C6\uC74C';
    }
    tr.appendChild(td1);
    tr.appendChild(td2);
    tr.appendChild(td3);
    tr.appendChild(td4);
    return tr;
  }

  function render() {
    var plan = STATE.plan;
    var sum = PD.summarize(plan);
    $('pdr-summary').hidden = plan.length === 0;
    $('pdr-c-all').textContent = sum.total;
    $('pdr-c-change').textContent = sum.change;
    $('pdr-c-keep').textContent = sum.keep;
    $('pdr-c-skip').textContent = sum.skip;

    var tb = $('pdr-tbody');
    tb.textContent = '';
    var frag = document.createDocumentFragment();
    var shown = Math.min(plan.length, MAX_ROWS);
    for (var i = 0; i < shown; i++) frag.appendChild(rowEl(plan[i]));
    tb.appendChild(frag);

    $('pdr-tablewrap').hidden = plan.length === 0;
    $('pdr-more').hidden = plan.length <= MAX_ROWS;
    $('pdr-more').textContent = '\uD654\uBA74\uC5D0\uB294 ' + MAX_ROWS + '\uAC1C\uAE4C\uC9C0\uB9CC \uBCF4\uC5EC \uB4DC\uB824\uC694. \uB0A8\uC740 ' + (plan.length - MAX_ROWS) + '\uAC1C\uB3C4 \uD568\uAED8 \uBC14\uB01D\uB2C8\uB2E4.';
    $('pdr-actions').hidden = plan.length === 0;

    var run = $('pdr-run');
    run.textContent = STATE.mode === 'folder'
      ? ('\u270F\uFE0F \uC774\uB984 \uBCC0\uACBD \uC2E4\uD589 (' + sum.change + '\uAC1C)')
      : ('\uD83D\uDDDC\uFE0F \uC774\uB984 \uBC14\uB010 ZIP \uB0B4\uB824\uBC1B\uAE30 (' + sum.change + '\uAC1C)');
    run.disabled = sum.change === 0 || STATE.busy;
    $('pdr-undo').hidden = !(STATE.mode === 'folder' && STATE.undo.length > 0);
  }

  // ---------- \uC2E4\uD589 ----------
  async function renameEntry(parent, handle, oldName, newName) {
    if (handle && typeof handle.move === 'function') {
      try { await handle.move(newName); return; } catch (e) { }
    }
    // \uC0C8 \uC774\uB984\uC774 \uC774\uBBF8 \uC788\uC73C\uBA74 \uB2E4\uB978 \uD30C\uC77C\uC744 \uB36E\uC5B4\uC4F0\uC9C0 \uC54A\uACE0 \uC911\uB2E8\uD55C\uB2E4
    var exists = true;
    try { await parent.getFileHandle(newName); } catch (e) { exists = false; }
    if (exists) throw new Error('\uAC19\uC740 \uC774\uB984\uC758 \uD30C\uC77C\uC774 \uC774\uBBF8 \uC788\uC2B5\uB2C8\uB2E4');

    var file = await handle.getFile();
    var target = await parent.getFileHandle(newName, { create: true });
    var w = await target.createWritable();
    try {
      if (file.stream && typeof WritableStream !== 'undefined' && typeof w.getWriter === 'function') {
        await file.stream().pipeTo(w);
      } else {
        await w.write(await file.arrayBuffer());
        await w.close();
      }
    } catch (e2) {
      try { await w.abort(); } catch (e3) { }
      throw e2;
    }
    await parent.removeEntry(oldName);
  }

  async function runFolder() {
    if (STATE.busy) return;
    var targets = STATE.plan.filter(function (r) { return r.status === 'change'; });
    if (!targets.length) { msg('\uBC14\uAFC0 \uD30C\uC77C\uC774 \uC5C6\uC5B4\uC694. (\uC774\uBBF8 \uC815\uB9AC\uB418\uC5C8\uAC70\uB098 \uCD2C\uC601\uC77C\uC790\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4)', 'warn'); return; }
    if (!confirm(targets.length + '\uAC1C \uD30C\uC77C\uC758 \uC774\uB984\uC744 \uBC14\uAFC0\uAE4C\uC694?\n\uC774\uB984\uC744 \uBC14\uAFBC \uB4A4 \u300C\uC2E4\uD589 \uCDE8\uC18C\u300D\uB85C \uB418\uB3CC\uB9B4 \uC218 \uC788\uC2B5\uB2C8\uB2E4.')) return;

    STATE.busy = true;
    var ok = 0, fail = 0;
    for (var i = 0; i < targets.length; i++) {
      var r = targets[i];
      var it = STATE.items[r.id];
      progress('\uC774\uB984\uC744 \uBC14\uAFB8\uB294 \uC911... ' + (i + 1) + ' / ' + targets.length);
      try {
        await renameEntry(it.parent, it.handle, r.name, r.newName);
        STATE.undo.push({ parent: it.parent, from: r.newName, to: r.name });
        r.status = 'done';
        ok++;
      } catch (e) {
        r.status = 'error';
        r.note = '\uC2E4\uD328: ' + (e && e.name || e);
        fail++;
      }
      if ((i + 1) % 5 === 0) render();
    }
    STATE.busy = false;
    progress('');
    render();
    var m = ok + '\uAC1C \uD30C\uC77C\uC758 \uC774\uB984\uC744 \uBC14\uAFE8\uC5B4\uC694.';
    if (fail) m += ' ' + fail + '\uAC1C\uB294 \uC2E4\uD328\uD588\uC5B4\uC694(\uB2E4\uB978 \uD504\uB85C\uADF8\uB7A8\uC5D0\uC11C \uADF8 \uD30C\uC77C\uC744 \uC5F4\uACE0 \uC788\uC9C0 \uC54A\uC740\uC9C0 \uD655\uC778\uD574 \uC8FC\uC138\uC694).';
    if (ok) m += ' \uB418\uB3CC\uB9AC\uB824\uBA74 \u300C\u21A9\uFE0F \uC2E4\uD589 \uCDE8\uC18C\u300D\uB97C \uB204\uB974\uC138\uC694.';
    msg(m, fail ? 'warn' : 'ok');
  }

  async function runUndo() {
    if (STATE.busy || !STATE.undo.length) return;
    if (!confirm(STATE.undo.length + '\uAC1C \uD30C\uC77C\uC744 \uC6D0\uB798 \uC774\uB984\uC73C\uB85C \uB418\uB3CC\uB9B4\uAE4C\uC694?')) return;
    STATE.busy = true;
    var ok = 0, fail = 0;
    for (var i = STATE.undo.length - 1; i >= 0; i--) {
      var u = STATE.undo[i];
      progress('\uB418\uB3CC\uB9AC\uB294 \uC911... ' + (STATE.undo.length - i) + ' / ' + STATE.undo.length);
      try {
        var h = await u.parent.getFileHandle(u.from);
        await renameEntry(u.parent, h, u.from, u.to);
        for (var k = 0; k < STATE.plan.length; k++) {
          if (STATE.plan[k].newName === u.from && STATE.plan[k].status === 'done') {
            STATE.plan[k].status = 'change';
            break;
          }
        }
        STATE.undo.splice(i, 1);
        ok++;
      } catch (e) { fail++; }
    }
    STATE.busy = false;
    progress('');
    render();
    msg(ok + '\uAC1C \uD30C\uC77C\uC744 \uC6D0\uB798 \uC774\uB984\uC73C\uB85C \uB418\uB3CC\uB838\uC5B4\uC694.' + (fail ? ' ' + fail + '\uAC1C\uB294 \uB418\uB3CC\uB9AC\uC9C0 \uBABB\uD588\uC5B4\uC694.' : ''), fail ? 'warn' : 'ok');
  }

  async function runZip() {
    if (STATE.busy) return;
    var targets = STATE.plan.filter(function (r) { return r.status === 'change'; });
    if (!targets.length) { msg('\uBC14\uAFC0 \uD30C\uC77C\uC774 \uC5C6\uC5B4\uC694. (\uC774\uBBF8 \uC815\uB9AC\uB418\uC5C8\uAC70\uB098 \uCD2C\uC601\uC77C\uC790\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4)', 'warn'); return; }
    var bytes = 0;
    for (var s = 0; s < targets.length; s++) {
      var item = STATE.items[targets[s].id];
      if (item.file && item.file.size) bytes += item.file.size;
    }
    if (bytes > 1500 * 1024 * 1024) {
      if (!confirm('\uD30C\uC77C\uC774 \uC57D ' + Math.round(bytes / 1048576) + 'MB\uC608\uC694. ZIP\uC744 \uB9CC\uB4E4 \uB54C \uBA54\uBAA8\uB9AC\uB97C \uB9CE\uC774 \uC4F0\uB2C8 \uB098\uB220\uC11C \uD558\uB294 \uAC83\uC744 \uAD8C\uD569\uB2C8\uB2E4. \uACC4\uC18D\uD560\uAE4C\uC694?')) return;
    }
    STATE.busy = true;
    var files = [], ok = 0, fail = 0;
    for (var i = 0; i < targets.length; i++) {
      var r = targets[i];
      var it = STATE.items[r.id];
      progress('\uC774\uB984 \uBC14\uB010 \uD30C\uC77C\uC744 \uB2F4\uB294 \uC911... ' + (i + 1) + ' / ' + targets.length);
      try {
        var f = await it.getFile();
        var buf = new Uint8Array(await f.arrayBuffer());
        files.push({ name: r.newName, data: buf });
        r.status = 'done';
        ok++;
      } catch (e) {
        r.status = 'error';
        r.note = '\uC77D\uAE30 \uC2E4\uD328';
        fail++;
      }
      if ((i + 1) % 10 === 0) render();
    }
    if (!files.length) {
      STATE.busy = false;
      progress('');
      render();
      msg('\uD30C\uC77C\uC744 \uC77D\uC9C0 \uBABB\uD588\uC5B4\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.', 'warn');
      return;
    }
    progress('ZIP \uD30C\uC77C\uC744 \uB9CC\uB4DC\uB294 \uC911... (' + files.length + '\uAC1C)');
    try {
      var zip = PD.buildZip(files);
      var blob = new Blob([zip], { type: 'application/zip' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = '\uCD2C\uC601\uC77C\uC790_\uC774\uB984\uBCC0\uACBD_' + nowStamp() + '.zip';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(url);
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 60000);
      msg(files.length + '\uAC1C \uD30C\uC77C\uC744 ZIP\uC73C\uB85C \uB0B4\uB824\uBC1B\uC558\uC5B4\uC694. \uB2E4\uC6B4\uB85C\uB4DC \uD3F4\uB354\uC5D0\uC11C \uC555\uCD95\uC744 \uD480\uBA74 \uC774\uB984\uC774 \uBC14\uB010 \uC0AC\uC9C4\uC774 \uB098\uC635\uB2C8\uB2E4.' + (fail ? ' (' + fail + '\uAC1C\uB294 \uC77D\uC9C0 \uBABB\uD588\uC5B4\uC694)' : ''), fail ? 'warn' : 'ok');
    } catch (e2) {
      msg('ZIP\uC744 \uB9CC\uB4E4\uC9C0 \uBABB\uD588\uC5B4\uC694. \uD30C\uC77C \uC218\uB098 \uC6A9\uB7C9\uC744 \uC904\uC5EC\uC11C \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694. (' + (e2 && e2.message || e2) + ')', 'warn');
    }
    STATE.busy = false;
    progress('');
    render();
  }

  // ---------- \uC5F0\uACB0 ----------
  function init() {
    if (!$('bd-pdr')) return;

    if (!canFolder) {
      var tab = $('pdr-tab-folder');
      tab.disabled = true;
      tab.textContent = '\uD83D\uDCBB PC \uD3F4\uB354\uC5D0\uC11C \uBC14\uB85C \uBC14\uAFB8\uAE30 (\uD06C\uB86C\u00B7\uC5E3\uC9C0\uB9CC)';
      $('pdr-folder-tip').textContent = '\uC9C0\uAE08 \uC4F0\uB294 \uBE0C\uB77C\uC6B0\uC800\uB294 \uD3F4\uB354\uC5D0 \uC9C1\uC811 \uC4F8 \uC218 \uC5C6\uC5B4\uC694. \uC544\uB798 \u300C\uD30C\uC77C \uACE8\uB77C\uC11C ZIP\uC73C\uB85C \uBC1B\uAE30\u300D\uB97C \uC774\uC6A9\uD574 \uC8FC\uC138\uC694.';
      setMode('zip');
    }

    $('pdr-tab-folder').addEventListener('click', function () { setMode('folder'); });
    $('pdr-tab-zip').addEventListener('click', function () { setMode('zip'); });
    $('pdr-pickdir').addEventListener('click', function () { pickFolder(); });
    $('pdr-recursive').addEventListener('change', function () {
      if (STATE.dir) scanFolderDir(STATE.dir);
    });
    $('pdr-pickfiles').addEventListener('click', function () { $('pdr-file').click(); });
    $('pdr-file').addEventListener('change', function (ev) {
      if (ev.target.files && ev.target.files.length) startFileList(ev.target.files);
      ev.target.value = '';
    });
    $('pdr-run').addEventListener('click', function () {
      if (STATE.mode === 'folder') runFolder(); else runZip();
    });
    $('pdr-undo').addEventListener('click', function () { runUndo(); });

    var drop = $('pdr-drop');
    ['dragenter', 'dragover'].forEach(function (name) {
      drop.addEventListener(name, function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        drop.classList.add('pdr-over');
      });
    });
    ['dragleave', 'dragend'].forEach(function (name) {
      drop.addEventListener(name, function (ev) {
        ev.preventDefault();
        drop.classList.remove('pdr-over');
      });
    });
    drop.addEventListener('drop', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      drop.classList.remove('pdr-over');
      if (STATE.busy) return;
      var dt = ev.dataTransfer;
      if (!dt) return;
      var entries = [];
      var files = null;
      if (dt.items && dt.items.length) {
        for (var i = 0; i < dt.items.length; i++) {
          var item = dt.items[i];
          if (item.kind !== 'file') continue;
          var ent = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
          if (ent) entries.push(ent);
        }
      }
      if (entries.length) startEntryList(entries);
      else {
        files = dt.files;
        if (files && files.length) startFileList(files);
      }
    });
    drop.addEventListener('click', function (ev) {
      if (ev.target === drop || ev.target.tagName === 'P') $('pdr-pickfiles').click();
    });

  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
