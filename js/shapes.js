/* NEXORA menus hub — reading and writing each menu's own data file.
   A menu's data stays in its own repo, in its own format. Nothing about the
   menu site changes: we only rewrite the data file, in the same shape. */
window.NX_SHAPE = (function () {
  'use strict';

  /* ---------- file formats ---------- */

  // Keep the comment block at the top of a data file (it explains the file to
  // whoever opens it on GitHub), and nothing else.
  const leadingComments = text => {
    const s = String(text);
    let i = 0;
    for (;;) {
      while (i < s.length && /\s/.test(s[i])) i++;
      if (s.startsWith('//', i)) {
        const nl = s.indexOf('\n', i);
        i = nl < 0 ? s.length : nl + 1;
        continue;
      }
      if (s.startsWith('/*', i)) {
        const end = s.indexOf('*/', i + 2);
        if (end < 0) return '';           // unterminated: don't try to keep it
        i = end + 2;
        continue;
      }
      break;
    }
    const head = s.slice(0, i).replace(/\s+$/, '');
    return head ? head + '\n' : '';
  };

  const stripComments = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  // Run a whole data script with a fake window and read the global it sets.
  function evalGlobal(text, name) {
    const w = {};
    new Function('window', text)(w);
    if (!(name in w)) throw new Error('مش لاقي ' + name + ' في الملف');
    return w[name];
  }

  // Evaluate a literal expression (object/array) taken out of a file.
  function evalLiteral(lit) {
    return new Function('return (' + lit + ')')();
  }

  // Find `var NAME = [...]` / `var NAME = {...}` inside an HTML file and
  // return the [start, end] offsets of the literal.
  function literalSpan(text, name) {
    const re = new RegExp('(var|let|const)\\s+' + name + '\\s*=\\s*');
    const m = re.exec(text);
    if (!m) throw new Error('مش لاقي بيانات المنيو (' + name + ') في الملف');
    let i = m.index + m[0].length;
    const open = text[i];
    if (open !== '[' && open !== '{') throw new Error('بيانات المنيو مش بصيغة معروفة');
    const close = open === '[' ? ']' : '}';
    let depth = 0, inStr = null, esc = false;
    for (let k = i; k < text.length; k++) {
      const c = text[k];
      if (inStr) {
        if (esc) esc = false;
        else if (c === '\\') esc = true;
        else if (c === inStr) inStr = null;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
      if (c === open) depth++;
      else if (c === close) { depth--; if (depth === 0) return [i, k + 1]; }
    }
    throw new Error('مش قادر أحدد آخر بيانات المنيو في الملف');
  }

  const FMT = {
    json: {
      parse: text => JSON.parse(text),
      write: root => JSON.stringify(root, null, 2) + '\n'
    },
    'js-global': {
      parse: (text, m) => evalGlobal(text, m.varName),
      write: (root, m, text) => leadingComments(text) + 'window.' + m.varName + ' = ' + JSON.stringify(root, null, 2) + ';\n'
    },
    'js-const': {
      parse: (text, m) => {
        const re = new RegExp('const\\s+' + m.varName + '\\s*=\\s*');
        const hit = re.exec(text);
        if (!hit) throw new Error('مش لاقي ' + m.varName + ' في الملف');
        const body = stripComments(text.slice(hit.index + hit[0].length)).trim().replace(/;\s*$/, '');
        return evalLiteral(body);
      },
      write: (root, m, text) => leadingComments(text) + 'const ' + m.varName + ' = ' + JSON.stringify(root, null, 2) + ';\n'
    },
    'html-var': {
      parse: (text, m) => {
        const [a, b] = literalSpan(text, m.varName);
        return evalLiteral(text.slice(a, b));
      },
      write: (root, m, text) => {
        const [a, b] = literalSpan(text, m.varName);
        return text.slice(0, a) + JSON.stringify(root, null, 2) + text.slice(b);
      }
    }
  };

  /* ---------- helpers ---------- */

  const arr = v => (Array.isArray(v) ? v : null);
  const num = v => {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return isFinite(n) ? n : null;
  };

  function pathGet(root, path) {
    if (!path) return root;
    return path.split('.').reduce((o, k) => (o == null ? o : o[k]), root);
  }

  /* ---------- shape: mada (categories + flat items with prices[]) ---------- */

  const mada = {
    supportsOptions: true,
    supportsAlt: true,
    labelOptions: 'الأسعار',
    sections(root) {
      return (root.categories || []).map(c => ({
        node: c,
        title: (c.name && (c.name.ar || c.name.en)) || '—',
        sub: (c.name && c.name.ar && c.name.en) || '',
        count: (root.items || []).filter(i => i.category === c.id).length
      }));
    },
    items(root, sec) {
      return (root.items || []).filter(i => i.category === sec.node.id).map(node => ({
        node,
        container: root.items,
        name: (node.name && (node.name.ar || node.name.en)) || '',
        alt: (node.name && node.name.en && node.name.ar) ? node.name.en : '',
        price: (node.prices || []).map(p => p.value).find(v => v !== null && v !== undefined) ?? null,
        desc: (node.desc && (node.desc.ar || node.desc.en)) || '',
        options: (node.prices || []).map(p => ({ label: (p.label && (p.label.ar || p.label.en)) || '', value: p.value })),
        header: false
      }));
    },
    setName(node, v, isAlt) {
      node.name = node.name || { en: '', ar: '' };
      if (isAlt) node.name.en = v; else node.name.ar = v;
    },
    setPrice(node, v) {
      node.prices = node.prices || [{ label: { en: '', ar: '' }, value: null }];
      if (!node.prices.length) node.prices.push({ label: { en: '', ar: '' }, value: null });
      node.prices[0].value = num(v);
    },
    setDesc(node, v) { node.desc = node.desc || { en: '', ar: '' }; node.desc.ar = v; },
    setOptions(node, opts) {
      node.prices = opts.map(o => ({
        label: { en: '', ar: o.label || '' },
        value: num(o.value)
      }));
    },
    setSectionTitle(sec, v) { sec.node.name = sec.node.name || { en: '', ar: '' }; sec.node.name.ar = v; },
    addItem(root, sec) {
      const id = 'item-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      root.items.push({
        id, category: sec.node.id,
        name: { en: '', ar: '' }, desc: { en: '', ar: '' },
        image: '', visible: true,
        prices: [{ label: { en: '', ar: '' }, value: null }]
      });
    },
    removeItem(root, sec, item) {
      const i = root.items.indexOf(item.node);
      if (i >= 0) root.items.splice(i, 1);
    },
    moveItem(root, sec, item, dir) {
      const list = (root.items || []).filter(i => i.category === sec.node.id);
      const at = list.indexOf(item.node);
      const to = at + dir;
      if (to < 0 || to >= list.length) return;
      const a = root.items.indexOf(item.node), b = root.items.indexOf(list[to]);
      root.items[a] = list[to]; root.items[b] = item.node;
    }
  };

  /* ---------- shape: sections (most menus) ---------- */

  function sectionsShape(m) {
    const f = m.item || {};
    const groupItems = (sec) => {
      const groups = m.groupsPath ? arr(sec[m.groupsPath]) : null;
      if (groups && groups.length) return groups.map(g => ({ arr: g[m.itemsPath] || [], group: g }));
      const direct = arr(sec[m.itemsPath]);
      return direct ? [{ arr: direct, group: null }] : [];
    };

    const optGet = (node) => {
      const raw = f.options ? node[f.options] : null;
      if (!Array.isArray(raw)) return [];
      if (f.optKind === 'pair') return raw.map(p => ({ label: Array.isArray(p) ? p[0] : '', value: Array.isArray(p) ? p[1] : null }));
      if (f.optKind === 'kv') return raw.map(o => ({ label: o.k || '', value: o.v ?? null }));
      return raw.map(o => ({ label: o.label || '', value: o.price ?? null }));
    };
    const optSet = (node, opts) => {
      if (!f.options) return;
      node[f.options] = opts.map(o => {
        if (f.optKind === 'pair') return [o.label || '', num(o.value)];
        if (f.optKind === 'kv') return { k: o.label || '', v: num(o.value) };
        return { label: o.label || '', price: num(o.value) };
      });
    };

    return {
      supportsOptions: !!f.options,
      supportsAlt: false,
      labelOptions: 'الأحجام / الأوزان',
      sections(root) {
        const list = arr(pathGet(root, m.sectionsPath));
        if (!list) throw new Error('مش لاقي أقسام المنيو في الملف');
        return list.map(node => ({
          node,
          title: String(node[m.titleField] || '—'),
          sub: m.titleEn ? String(node[m.titleEn] || '') : '',
          count: groupItems(node).reduce((n, c) => n + c.arr.length, 0)
        }));
      },
      items(root, sec) {
        const out = [];
        groupItems(sec.node).forEach(c => {
          c.arr.forEach(node => {
            out.push({
              node, container: c.arr, group: c.group,
              name: String(node[f.name] ?? ''),
              alt: '',
              price: node[f.price] ?? null,
              desc: f.desc ? String(node[f.desc] ?? '') : '',
              options: optGet(node),
              header: false
            });
          });
        });
        return out;
      },
      setName(node, v) { node[f.name] = v; },
      setPrice(node, v) { if (f.price) node[f.price] = num(v); },
      setDesc(node, v) { if (f.desc) node[f.desc] = v; },
      setOptions(node, opts) { optSet(node, opts); },
      setSectionTitle(sec, v) { sec.node[m.titleField] = v; },
      addItem(root, sec) {
        const containers = groupItems(sec.node);
        const target = containers.length ? containers[containers.length - 1].arr : null;
        if (!target) throw new Error('القسم ده مش عنده مكان للأصناف');
        const fresh = {};
        fresh[f.name] = '';
        if (f.price) fresh[f.price] = null;
        if (f.desc) fresh[f.desc] = '';
        target.push(fresh);
      },
      removeItem(root, sec, item) {
        const i = item.container.indexOf(item.node);
        if (i >= 0) item.container.splice(i, 1);
      },
      moveItem(root, sec, item, dir) {
        const list = item.container;
        const at = list.indexOf(item.node), to = at + dir;
        if (at < 0 || to < 0 || to >= list.length) return;
        list[at] = list[to]; list[to] = item.node;
      }
    };
  }

  /* ---------- shape: elite (rows are arrays) ---------- */

  const elite = {
    supportsOptions: false,
    supportsAlt: true,
    labelOptions: '',
    sections(root) {
      return (root.sections || []).map(node => ({
        node, title: String(node.t || '—'), sub: String(node.e || ''),
        count: (node.items || []).filter(r => Array.isArray(r) && r[0] !== '#').length
      }));
    },
    items(root, sec) {
      const list = arr(sec.node.items) || [];
      return list.map(node => {
        if (Array.isArray(node) && node[0] === '#') {
          return { node, container: list, name: String(node[1] ?? ''), alt: '', price: null, desc: '', options: [], header: true };
        }
        return {
          node, container: list,
          name: String(node[0] ?? ''), alt: String(node[1] ?? ''),
          price: node[2] ?? null,
          desc: node.length > 3 ? String(node[3] ?? '') : '',
          options: [], header: false
        };
      });
    },
    setName(node, v, isAlt) {
      if (node[0] === '#') { node[1] = v; return; }
      if (isAlt) node[1] = v; else node[0] = v;
    },
    setPrice(node, v) {
      if (node[0] === '#') return;
      while (node.length < 3) node.push('');
      node[2] = num(v);
    },
    setDesc(node, v) {
      if (node[0] === '#') return;
      while (node.length < 4) node.push('');
      node[3] = v;
    },
    setOptions() {},
    setSectionTitle(sec, v) { sec.node.t = v; },
    addItem(root, sec) {
      sec.node.items = arr(sec.node.items) || [];
      sec.node.items.push(['', '', null]);
    },
    removeItem(root, sec, item) {
      const i = item.container.indexOf(item.node);
      if (i >= 0) item.container.splice(i, 1);
    },
    moveItem(root, sec, item, dir) {
      const list = item.container, at = list.indexOf(item.node), to = at + dir;
      if (at < 0 || to < 0 || to >= list.length) return;
      list[at] = list[to]; list[to] = item.node;
    }
  };

  const cache = new Map();
  function forMenu(menu) {
    if (cache.has(menu.id)) return cache.get(menu.id);
    let shape;
    if (menu.shape === 'mada') shape = mada;
    else if (menu.shape === 'elite') shape = elite;
    else shape = sectionsShape(menu);
    cache.set(menu.id, shape);
    return shape;
  }

  return { FMT, forMenu, num };
})();
