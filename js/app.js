/* NEXORA menus hub — the screens. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MENUS = window.NX_MENUS || [];

  // This page holds a write credential in memory. Refuse to run inside a frame,
  // so another page on this host cannot embed it and read what is typed.
  if (window.top !== window.self) {
    document.documentElement.innerHTML = '<body style="font-family:sans-serif;padding:24px;background:#070c1a;color:#eef2ff">افتح اللوحة في تاب لوحدها.</body>';
    return;
  }
  const DRAFT = id => 'nx_draft_' + id;   // drafts are menu data, never credentials

  const S = { view: 'login', menu: null, root: null, original: '', baseSha: '', branch: 'main', dirty: false, vm: [], busy: false, user: '' };

  /* ---------- ui bits ---------- */
  function toast(msg, kind) {
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = msg;
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), kind === 'err' ? 9000 : 4200);
  }
  function header() {
    const inEditor = S.view === 'editor';
    $('#dirtyPill').hidden = !(inEditor && S.dirty);
    $('#publishBtn').hidden = !inEditor;
    $('#publishBtn').disabled = !S.dirty || S.busy;
    $('#publishBtn').textContent = S.busy ? 'جارٍ النشر…' : 'نشر التعديلات';
    $('#logoutBtn').hidden = S.view === 'login';
  }
  function markDirty() {
    S.dirty = true;
    try { sessionStorage.setItem(DRAFT(S.menu.id), JSON.stringify({ root: S.root, baseSha: S.baseSha })); } catch (e) {}
    header();
  }
  function clearDraft() { try { sessionStorage.removeItem(DRAFT(S.menu.id)); } catch (e) {} }

  /* ---------- login ---------- */
  function viewLogin() {
    S.view = 'login';
    header();
    $('#app').innerHTML = `
      <div class="login">
        <div class="card">
          <h2>ادخل مرة واحدة</h2>
          <p class="lead">حط توكن GitHub هنا مرة واحدة بس. بيتحفظ في المتصفح ده لوحده، وبيفتح كل المنيوهات من غير ما تكتبه تاني.</p>
          <label class="field"><span>توكن GitHub</span>
            <input id="tok" type="password" placeholder="github_pat_…" autocomplete="off" spellcheck="false">
          </label>
          <button class="btn primary" id="goLogin" style="width:100%;padding:12px">حفظ ودخول</button>
          <p class="hint">التوكن مش بيتبعت لأي حتة غير GitHub نفسه. لو ظهر إنه غلط أو انتهت صلاحيته، اعمل واحد جديد وحطه هنا.</p>
        </div>
      </div>`;
    $('#goLogin').addEventListener('click', doLogin);
    $('#tok').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  }

  async function doLogin() {
    const tok = $('#tok').value.trim();
    if (!tok) return toast('حط التوكن الأول', 'err');
    const btn = $('#goLogin');
    btn.disabled = true; btn.textContent = 'بيتحقق…';
    try {
      NX_GH.setToken(tok);
      const me = await NX_GH.whoami();
      NX_GH.setToken(tok);
      S.user = me.login || '';
      viewHome();
      $('#tok') && ($('#tok').value = '');
      toast('تم الدخول: ' + S.user, 'ok');
    } catch (e) {
      NX_GH.clearToken();
      toast(e.message, 'err');
    } finally {
      btn.disabled = false; btn.textContent = 'حفظ ودخول';
    }
  }

  /* ---------- home ---------- */
  function viewHome() {
    S.view = 'home'; S.menu = null; S.root = null;
    header();
    const cards = MENUS.map(m => `
      <div class="card menu-card">
        <div>
          <h3>${esc(m.ar)}</h3>
          <div class="en">${esc(m.en)}</div>
        </div>
        <div class="row">
          ${m.canEdit === false
            ? '<span class="pill warn">محتاج تحويل</span>'
            : '<span class="pill ok">جاهز للتعديل</span>'}
          <a class="btn sm ghost" href="${esc(m.live)}" target="_blank" rel="noopener">افتح المنيو ↗</a>
          ${m.canEdit === false
            ? ''
            : `<button class="btn sm primary" data-open="${esc(m.id)}">تعديل</button>`}
        </div>
        ${m.note ? `<div class="hint" style="margin:0">${esc(m.note)}</div>` : ''}
      </div>`).join('');

    $('#app').innerHTML = `
      <h2 style="font-size:22px">منيوهاتك</h2>
      <p class="lead">اختار منيو، عدّل الأسعار والأصناف، واضغط «نشر التعديلات» عشان تظهر على الموقع.
        ${S.user ? `<br><small>متصل كـ ${esc(S.user)}</small>` : ''}</p>
      <div class="grid">${cards}</div>
      <div class="card" style="margin-top:18px">
        <h3 style="font-size:15px">إضافة منيو جديد</h3>
        <p class="hint" style="margin-top:6px">ضيف بلوك جديد في ملف <code>js/menus.js</code> في مستودع اللوحة، بنفس طريقة أي منيو موجود. لو المنيو الجديد بيخزّن بياناته بنفس طريقة منيو موجود، مش هتحتاج أي كود تاني. التفاصيل في <code>README.md</code>.</p>
      </div>`;
  }

  /* ---------- editor ---------- */
  async function openMenu(id) {
    const m = MENUS.find(x => x.id === id);
    if (!m) return;
    if (m.canEdit === false) return toast(m.note || 'المنيو ده محتاج تحويل الأول.', 'err');
    toast('بيفتح ' + m.ar + '…');
    try {
      const info = await NX_GH.repoInfo(m.repo);
      S.branch = info.branch;
      if (!info.canPush) toast('التوكن شكله قراءة بس. لازم صلاحية كتابة.', 'err');
      const f = await NX_GH.getFile(m.repo, m.file, info.branch);
      S.menu = m;
      S.original = f.text;
      S.baseSha = f.sha;
      S.root = NX_SHAPE.FMT[m.format].parse(f.text, m);
      S.dirty = false;
      // restore an unpublished draft for this exact file version
      try {
        const d = JSON.parse(sessionStorage.getItem(DRAFT(m.id)) || 'null');
        if (d && d.baseSha === S.baseSha && d.root) {
          if (confirm('فيه تعديلات لسه مش منشورة على ' + m.ar + ' من مرة سابقة. تحب ترجعها؟')) {
            S.root = d.root; S.dirty = true;
          } else clearDraft();
        } else clearDraft();
      } catch (e) { clearDraft(); }
      viewEditor();
    } catch (e) {
      toast('مش قادر أفتح ' + m.ar + ': ' + e.message, 'err');
    }
  }

  function viewEditor() {
    S.view = 'editor';
    const m = S.menu, shape = NX_SHAPE.forMenu(m);
    S.vm = shape.sections(S.root).map(sec => ({ sec, items: shape.items(S.root, sec) }));
    header();

    const body = S.vm.map((g, si) => {
      const rows = g.items.map((it, ii) => {
        if (it.header) {
          return `<div class="item">
            <div class="item-main" style="grid-template-columns:1fr auto">
              <input type="text" data-s="${si}" data-i="${ii}" data-f="name" value="${esc(it.name)}" placeholder="عنوان مجموعة">
              <span class="pill">عنوان</span>
            </div>
          </div>`;
        }
        const alt = shape.supportsAlt
          ? `<input type="text" data-s="${si}" data-i="${ii}" data-f="alt" value="${esc(it.alt)}" placeholder="الاسم الإنجليزي">`
          : '';
        const opts = shape.supportsOptions && (it.options.length || true)
          ? `<div class="opts">
              <div class="opts-head"><span>${esc(shape.labelOptions || 'خيارات')}</span>
                <button class="btn link sm" data-opt-add="${si}:${ii}">+ خيار</button></div>
              ${it.options.map((o, oi) => `<div class="opt">
                  <input type="text" data-s="${si}" data-i="${ii}" data-o="${oi}" data-of="label" value="${esc(o.label)}" placeholder="اسم الخيار (وسط / كيلو)">
                  <input type="number" class="price" data-s="${si}" data-i="${ii}" data-o="${oi}" data-of="value" value="${o.value == null ? '' : esc(o.value)}" placeholder="السعر">
                  <button class="btn link sm" data-opt-del="${si}:${ii}:${oi}">✕</button>
                </div>`).join('')}
             </div>`
          : '';
        return `<div class="item">
          <div class="item-main">
            <input type="text" data-s="${si}" data-i="${ii}" data-f="name" value="${esc(it.name)}" placeholder="اسم الصنف">
            <input type="number" class="price" data-s="${si}" data-i="${ii}" data-f="price" value="${it.price == null ? '' : esc(it.price)}" placeholder="السعر">
          </div>
          ${alt ? `<div class="item-sub" style="grid-template-columns:1fr">${alt}</div>` : ''}
          ${shape.supportsOptions ? opts : ''}
          ${it.desc !== '' || true ? `<div class="item-sub">
            <textarea data-s="${si}" data-i="${ii}" data-f="desc" placeholder="وصف (اختياري)">${esc(it.desc)}</textarea>
            <div class="item-acts">
              <button class="btn link sm" data-move="up:${si}:${ii}" title="لأعلى">▲</button>
              <button class="btn link sm" data-move="down:${si}:${ii}" title="لأسفل">▼</button>
              <button class="btn link sm" data-del="${si}:${ii}" title="حذف">🗑</button>
            </div>
          </div>` : ''}
        </div>`;
      }).join('');
      return `<div class="sec">
        <div class="sec-h">
          <input type="text" data-sec="${si}" value="${esc(g.sec.title)}">
          <span class="cnt">${g.items.filter(i => !i.header).length} صنف</span>
        </div>
        <div class="items">${rows || '<div class="empty">مفيش أصناف في القسم ده</div>'}</div>
        <div class="addrow"><button class="btn sm" data-add="${si}">+ صنف جديد</button></div>
      </div>`;
    }).join('');

    $('#app').innerHTML = `
      <div class="editor-head">
        <button class="btn ghost sm" id="back">→ رجوع</button>
        <h2 style="margin:0">${esc(m.ar)}</h2>
        <a class="btn sm ghost" href="${esc(m.live)}" target="_blank" rel="noopener">افتح المنيو ↗</a>
        <button class="btn sm danger" id="discard" style="margin-inline-start:auto">إلغاء التعديلات</button>
      </div>
      ${m.note ? `<p class="hint">${esc(m.note)}</p>` : ''}
      <p class="hint">التعديلات بتتحفظ هنا كمسودة أول ما تكتب. عشان تظهر للناس على الموقع اضغط «نشر التعديلات» فوق.</p>
      ${body}`;

    $('#back').addEventListener('click', () => { if (!S.dirty || confirm('فيه تعديلات مش منشورة. تسيب الصفحة؟')) viewHome(); });
    $('#discard').addEventListener('click', discard);
  }

  async function discard() {
    if (!confirm('هيتم تجاهل كل التعديلات اللي مش منشورة وإعادة تحميل المنيو من GitHub. متابعة؟')) return;
    clearDraft();
    const id = S.menu.id;
    S.menu = null;
    await openMenu(id);
    toast('تمت إعادة التحميل من GitHub', 'ok');
  }

  /* ---------- publish ---------- */
  async function publish() {
    if (S.busy || !S.dirty || !S.menu) return;
    const m = S.menu;
    S.busy = true; header();
    try {
      const text = NX_SHAPE.FMT[m.format].write(S.root, m, S.original);
      // Safety net: never publish a file we can't read back with the parser.
      NX_SHAPE.FMT[m.format].parse(text, m);
      const latest = await NX_GH.getFile(m.repo, m.file, S.branch);
      if (latest.sha !== S.baseSha) {
        if (!confirm('الملف اتعدّل على GitHub بعد ما فتحته. أستبدل النسخة اللي على GitHub بالتعديلات اللي هنا؟')) {
          throw new Error('اتلغى النشر عشان محصلش استبدال تعديلات تانية.');
        }
      }
      const msg = 'تعديل منيو ' + m.ar + ' من لوحة Nexora — ' + new Date().toISOString().slice(0, 16).replace('T', ' ');
      const res = await NX_GH.putFile(m.repo, m.file, text, latest.sha, msg, S.branch);
      S.baseSha = res.content.sha;
      S.original = text;
      S.dirty = false;
      clearDraft();
      header();
      toast('تم النشر ✓ — التحديث يظهر على الموقع خلال دقيقة إلى دقيقتين.', 'ok');
    } catch (e) {
      toast('مش قادر أنشر: ' + e.message + ' — تعديلاتك لسه محفوظة هنا.', 'err');
    } finally {
      S.busy = false; header();
    }
  }

  /* ---------- events ---------- */
  function item(si, ii) { const g = S.vm[si]; return g ? g.items[ii] : null; }

  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-open],[data-add],[data-del],[data-move],[data-opt-add],[data-opt-del]');
    if (!t) return;
    const shape = S.menu ? NX_SHAPE.forMenu(S.menu) : null;
    try {
      if (t.dataset.open) return openMenu(t.dataset.open);
      if (t.dataset.add != null) {
        const si = +t.dataset.add;
        shape.addItem(S.root, S.vm[si].sec);
        markDirty(); viewEditor(); return;
      }
      if (t.dataset.del) {
        const [si, ii] = t.dataset.del.split(':').map(Number);
        const it = item(si, ii);
        if (!it) return;
        if (!confirm('حذف «' + (it.name || 'الصنف') + '» نهائياً من المنيو؟')) return;
        shape.removeItem(S.root, S.vm[si].sec, it);
        markDirty(); viewEditor(); return;
      }
      if (t.dataset.move) {
        const [dir, si, ii] = t.dataset.move.split(':');
        const it = item(+si, +ii);
        if (!it) return;
        shape.moveItem(S.root, S.vm[+si].sec, it, dir === 'up' ? -1 : 1);
        markDirty(); viewEditor(); return;
      }
      if (t.dataset.optAdd) {
        const [si, ii] = t.dataset.optAdd.split(':').map(Number);
        const it = item(si, ii);
        if (!it) return;
        shape.setOptions(it.node, it.options.concat([{ label: '', value: null }]));
        markDirty(); viewEditor(); return;
      }
      if (t.dataset.optDel) {
        const [si, ii, oi] = t.dataset.optDel.split(':').map(Number);
        const it = item(si, ii);
        if (!it) return;
        shape.setOptions(it.node, it.options.filter((_, k) => k !== oi));
        markDirty(); viewEditor(); return;
      }
    } catch (err) { toast(err.message, 'err'); }
  });

  document.addEventListener('input', e => {
    const el = e.target;
    if (!S.menu) return;
    const shape = NX_SHAPE.forMenu(S.menu);
    if (el.dataset.sec != null) {
      const g = S.vm[+el.dataset.sec];
      if (g) { shape.setSectionTitle(g.sec, el.value); markDirty(); }
      return;
    }
    if (el.dataset.i == null) return;
    const it = item(+el.dataset.s, +el.dataset.i);
    if (!it) return;
    if (el.dataset.o != null) {
      const opts = it.options.map(o => ({ ...o }));
      const o = opts[+el.dataset.o];
      if (!o) return;
      if (el.dataset.of === 'label') o.label = el.value;
      else o.value = el.value === '' ? null : Number(el.value);
      shape.setOptions(it.node, opts);
      it.options = opts;
      markDirty(); return;
    }
    if (el.dataset.f === 'name') { shape.setName(it.node, el.value, false); it.name = el.value; }
    else if (el.dataset.f === 'alt') { shape.setName(it.node, el.value, true); it.alt = el.value; }
    else if (el.dataset.f === 'price') { shape.setPrice(it.node, el.value); it.price = el.value === '' ? null : Number(el.value); }
    else if (el.dataset.f === 'desc') { shape.setDesc(it.node, el.value); it.desc = el.value; }
    markDirty();
  });

  $('#publishBtn').addEventListener('click', publish);
  $('#logoutBtn').addEventListener('click', () => {
    if (S.dirty && !confirm('فيه تعديلات مش منشورة هتضيع. خروج؟')) return;
    NX_GH.clearToken();
    S.user = '';
    try { Object.keys(sessionStorage).filter(k => k.startsWith('nx_draft_')).forEach(k => sessionStorage.removeItem(k)); } catch (e) {}
    S.dirty = false;
    viewLogin();
  });
  window.addEventListener('beforeunload', e => {
    if (S.dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------- boot ---------- */
  viewLogin();
})();
