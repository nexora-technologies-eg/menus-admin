/* NEXORA menus hub — the list of menus.
   ------------------------------------------------------------------
   To add a menu: copy one block below, change the values, save.
   Nothing else in the hub needs changing if the new menu stores its
   data the same way as an existing one (same `format` + `shape`).
   Every field is explained in README.md.

   The hub reads a menu's data file with a parser, never by running it.
   If a file holds anything other than plain data (a function call, an
   expression), the menu is marked canEdit:false and needs a one-time
   conversion to a data-only file.
   ------------------------------------------------------------------ */
window.NX_MENUS = [
  {
    id: 'mada',
    ar: 'مدى كوفي',
    en: 'MADA Coffee',
    repo: 'nexora-technologies-eg/mada-menu',
    live: 'https://nexora-technologies-eg.github.io/mada-menu/',
    file: 'data/menu.json',
    format: 'json',
    shape: 'mada',
    note: 'للتعديلات المتقدمة (الصور والألوان واللوجو) استخدم لوحة مدى القديمة: /admin.html'
  },
  {
    id: 'elbasha',
    ar: 'الباشا جريل',
    en: 'El Basha Grill',
    repo: 'nexora-technologies-eg/elbasha-menu',
    live: 'https://nexora-technologies-eg.github.io/elbasha-menu/',
    file: 'menu-data.js',
    format: 'js-global',
    varName: 'MENU',
    shape: 'sections',
    sectionsPath: '',
    groupsPath: 'groups',
    itemsPath: 'items',
    titleField: 'title',
    item: { name: 'n', price: 'p', desc: 'd', options: 's', optKind: 'pair' },
    canEdit: false,
    note: 'ملف بياناته فيه دوال (pizza / sand / smash) مش بيانات خالص، واللوحة مش بتشغّل كود. محتاج تحويل مرة واحدة لملف بيانات.'
  },
  {
    id: 'kababgi',
    ar: 'كبابجي أبو محمد',
    en: 'Kababgi Abu Mohamed',
    repo: 'nexora-technologies-eg/kababgi-menu',
    live: 'https://nexora-technologies-eg.github.io/kababgi-menu/',
    file: 'menu-data.js',
    format: 'js-global',
    varName: 'MENU',
    shape: 'sections',
    sectionsPath: '',
    groupsPath: 'groups',
    itemsPath: 'items',
    titleField: 'title',
    item: { name: 'n', price: 'p', desc: 'd', options: 's', optKind: 'pair' },
    canEdit: false,
    note: 'نفس حالة الباشا: ملف بياناته فيه دوال مش بيانات خالص، محتاج تحويل مرة واحدة.'
  },
  {
    id: 'zein',
    ar: 'مطعم زين',
    en: 'Zein Restaurant',
    repo: 'nexora-technologies-eg/zein-menu',
    live: 'https://nexora-technologies-eg.github.io/zein-menu/',
    file: 'menu-data.js',
    format: 'js-const',
    varName: 'MENU_DATA',
    shape: 'sections',
    sectionsPath: 'sections',
    groupsPath: 'groups',
    itemsPath: 'items',
    titleField: 'title',
    item: { name: 'name', price: 'price', desc: 'desc', options: 'sizes', optKind: 'obj' }
  },
  {
    id: 'elite',
    ar: 'إيليت كافيه',
    en: 'Elite Cafe',
    repo: 'nexora-technologies-eg/elite-cafe-menu',
    live: 'https://nexora-technologies-eg.github.io/elite-cafe-menu/',
    file: 'menu.js',
    format: 'js-global',
    varName: 'MENU',
    shape: 'elite',
    note: 'الأصناف مخزّنة كسطور: [عربي, إنجليزي, سعر]. السطور اللي بتبدأ بـ # هي عناوين مجموعات جوه القسم وبتتعدل من الاسم.'
  },
  {
    id: 'burger',
    ar: 'برجر هاوس',
    en: 'Burger House',
    repo: 'nexora-technologies-eg/burger-house-menu',
    live: 'https://nexora-technologies-eg.github.io/burger-house-menu/v2/',
    file: 'v2/js/data.js',
    format: 'js-const',
    varName: 'SECTIONS',
    shape: 'sections',
    sectionsPath: '',
    itemsPath: 'items',
    titleField: 'ar',
    item: { name: 'name', price: 'price', desc: 'desc', options: 'sizes', optKind: 'kv' }
  },
  {
    id: 'decaf',
    ar: 'ديكاف',
    en: 'De Caf',
    repo: 'nexora-technologies-eg/decaf-menu',
    live: 'https://nexora-technologies-eg.github.io/decaf-menu/',
    file: 'index.html',
    format: 'html-var',
    varName: 'DATA',
    shape: 'sections',
    sectionsPath: '',
    itemsPath: 'items',
    titleField: 'name',
    item: { name: 'n', price: 'p' },
    note: 'الأصناف هنا بالإنجليزي زي ما هي في المنيو المطبوع.'
  },
  {
    id: 'molo',
    ar: 'مولو',
    en: 'Molo',
    repo: 'nexora-technologies-eg/molo-menu',
    live: 'https://nexora-technologies-eg.github.io/molo-menu/',
    file: 'index.html',
    format: 'html-markup',
    shape: 'none',
    canEdit: false,
    note: 'المنيو ده الأصناف فيه مكتوبة جوه HTML نفسه (مش في ملف بيانات)، فمحتاج تحويل لملف بيانات الأول.'
  }
];
