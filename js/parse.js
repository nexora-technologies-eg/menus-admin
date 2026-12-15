/* NEXORA menus hub — safe reader for the menu data files.
   The hub never runs menu source. A data file is read by locating the literal
   that holds the data and parsing it with this small parser: strings, numbers,
   booleans, null, arrays, objects, comments and trailing commas. Anything else
   (a function call, an expression, a variable) is refused, and the menu is
   reported as needing conversion instead of being guessed at. */
window.NX_PARSE = (function () {
  'use strict';

  function fail(msg, at) {
    const e = new Error(msg);
    e.needsConversion = true;
    e.at = at;
    throw e;
  }

  // Parse one value starting at `start`. Returns { value, end }.
  function parseAt(src, start) {
    let i = start;
    const n = src.length;

    const ws = () => {
      for (;;) {
        const c = src[i];
        if (c === ' ' || c === '\n' || c === '\r' || c === '\t' || c === '\u00a0' || c === '\ufeff') { i++; continue; }
        if (c === '/' && src[i + 1] === '/') { const j = src.indexOf('\n', i); i = j < 0 ? n : j + 1; continue; }
        if (c === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); if (j < 0) fail('تعليق غير مغلق في الملف', i); i = j + 2; continue; }
        break;
      }
    };

    const str = () => {
      const q = src[i++];
      let out = '';
      for (;;) {
        if (i >= n) fail('نص غير مغلق', i);
        const c = src[i++];
        if (c === q) return out;
        if (c === '\n') fail('نص متعدد السطور', i);
        if (c !== '\\') { out += c; continue; }
        const e = src[i++];
        const map = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0', '\\': '\\', '"': '"', "'": "'", '/': '/' };
        if (e in map) { out += map[e]; continue; }
        if (e === 'u') {
          const h = src.substr(i, 4);
          if (!/^[0-9a-fA-F]{4}$/.test(h)) fail('رمز غير صالح في نص', i);
          out += String.fromCharCode(parseInt(h, 16)); i += 4; continue;
        }
        if (e === 'x') {
          const h = src.substr(i, 2);
          if (!/^[0-9a-fA-F]{2}$/.test(h)) fail('رمز غير صالح في نص', i);
          out += String.fromCharCode(parseInt(h, 16)); i += 2; continue;
        }
        if (e === '\n') continue;            // line continuation
        out += e;
      }
    };

    const num = () => {
      const m = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(src.slice(i, i + 48));
      if (!m) fail('رقم غير صالح', i);
      i += m[0].length;
      return Number(m[0]);
    };

    const ident = () => {
      const m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i, i + 80));
      if (!m) fail('حرف غير متوقع', i);
      i += m[0].length;
      return m[0];
    };

    const obj = () => {
      i++;                                        // {
      const out = {};
      for (;;) {
        ws();
        if (src[i] === '}') { i++; return out; }
        if (i >= n) fail('قوس غير مغلق', i);
        let key;
        if (src[i] === '"' || src[i] === "'") key = str();
        else if (/[A-Za-z_$]/.test(src[i])) key = ident();
        else if (/[0-9]/.test(src[i])) key = String(num());
        else fail('مفتاح غير صالح', i);
        ws();
        if (src[i] !== ':') fail('متوقع : بعد المفتاح', i);
        i++;
        out[key] = value();
        ws();
        if (src[i] === ',') { i++; continue; }
        if (src[i] === '}') { i++; return out; }
        fail('متوقع , أو } في الكائن', i);
      }
    };

    const arr = () => {
      i++;                                        // [
      const out = [];
      for (;;) {
        ws();
        if (src[i] === ']') { i++; return out; }
        if (i >= n) fail('قوس غير مغلق', i);
        out.push(value());
        ws();
        if (src[i] === ',') { i++; continue; }
        if (src[i] === ']') { i++; return out; }
        fail('متوقع , أو ] في المصفوفة', i);
      }
    };

    const value = () => {
      ws();
      const c = src[i];
      if (c === '{') return obj();
      if (c === '[') return arr();
      if (c === '"' || c === "'") return str();
      if (c === '-' || (c >= '0' && c <= '9')) return num();
      if (c && /[A-Za-z_$]/.test(c)) {
        const id = ident();
        if (id === 'true') return true;
        if (id === 'false') return false;
        if (id === 'null' || id === 'undefined') return null;
        ws();
        if (src[i] === '(') fail('الملف فيه دوال (' + id + ') مش بيانات بس', i);
        fail('قيمة غير معروفة: ' + id, i);
      }
      fail('محتوى غير متوقع', i);
    };

    const v = value();
    return { value: v, end: i };
  }

  // Find `prefix = <literal>` and parse the literal. `prefix` is a RegExp
  // without the global flag; the match must end right before the literal.
  function parseAfter(src, re) {
    const m = re.exec(src);
    if (!m) return null;
    const start = m.index + m[0].length;
    const r = parseAt(src, start);
    // The value must be followed by the end of the statement, not by more code
    // we do not understand.
    const tail = src.slice(r.end).replace(/^[\s;]+/, '');
    if (tail && !/^[)\]}]+[\s;]*$/.test(tail)) {
      fail('في كود زيادة بعد البيانات', r.end);
    }
    return r.value;
  }

  return { parseAt, parseAfter };
})();
