# NEXORA — لوحة المنيوهات

لوحة واحدة لكل منيوهاتك. تفتحها من المتصفح، تختار المنيو، تعدّل الأسعار والأصناف، وتضغط **نشر التعديلات** — والتعديل يظهر على موقع المنيو نفسه.

- اللوحة: https://nexora-technologies-eg.github.io/menus-admin/
- كل المنيوهات على GitHub Pages، من غير سيرفر ومن غير قاعدة بيانات ومن غير أي حساب مدفوع.
- الطلبات زي ما هي: من السلة على واتساب. اللوحة مش بتلمس أي حاجة في الطلبات — بتعدّل ملف بيانات المنيو بس.

## أول مرة

1. افتح اللوحة، والصق توكن GitHub في الخانة، واضغط **حفظ ودخول**.
2. التوكن بيتحفظ في المتصفح ده بس (localStorage) ومش بيتبعت لأي حتة غير `api.github.com`.

التوكن لازم يكون **fine-grained** وعليه صلاحية `Contents: Read and write` على مستودعات المنيوهات (و`Metadata: Read-only` بتيجي معاه تلقائي).

## إزاي اللوحة بتعدّل كل منيو

كل منيو بيفضل بملفه وبصيغته زي ما هو. اللوحة بتقرأ الملف، بتفكّ بياناته، بتعدّل، وبترجّع تكتبه بنفس الصيغة — عشان كده تصميم المنيو والطلبات مش بيتأثروا.

| المنيو | المستودع | ملف البيانات | الصيغة |
|---|---|---|---|
| مدى كوفي | `mada-menu` | `data/menu.json` | JSON |
| الباشا جريل | `elbasha-menu` | `menu-data.js` | `window.MENU = [...]` |
| كبابجي أبو محمد | `kababgi-menu` | `menu-data.js` | `window.MENU = [...]` |
| مطعم زين | `zein-menu` | `menu-data.js` | `const MENU_DATA = {...}` |
| إيليت كافيه | `elite-cafe-menu` | `menu.js` | `window.MENU = {...}` |
| برجر هاوس | `burger-house-menu` | `v2/js/data.js` | `const SECTIONS = [...]` |
| ديكاف | `decaf-menu` | `index.html` | `var DATA = [...]` جوه الصفحة |
| مولو | `molo-menu` | `index.html` | **محتاج تحويل** |

- **مولو**: الأصناف مكتوبة جوه HTML نفسه مش في ملف بيانات، فمحتاج تحويل لملف بيانات الأول (زي ديكاف) قبل ما يشتغل من اللوحة.
- **مدى**: اللوحة بتعدّل الأسعار والأصناف والأقسام. الصور والألوان واللوجو لسه من لوحة مدى القديمة: `mada-menu/admin.html`.

## إضافة منيو جديد

خطوة واحدة: افتح `js/menus.js` وضيف بلوك جديد في آخر القائمة:

```js
{
  id: 'newmenu',                                  // اسم مختصر بالإنجليزي، مفيش مسافات
  ar: 'اسم المطعم بالعربي',
  en: 'Restaurant Name',
  repo: 'nexora-technologies-eg/newmenu-menu',    // المستودع على GitHub
  live: 'https://nexora-technologies-eg.github.io/newmenu-menu/',
  file: 'menu-data.js',                           // ملف البيانات جوه المستودع
  format: 'js-global',                            // json | js-global | js-const | html-var
  varName: 'MENU',                                // اسم المتغير اللي فيه البيانات
  shape: 'sections',                              // sections | mada | elite
  sectionsPath: '',                               // '' لو الأقسام هي المصفوفة نفسها، أو 'sections'
  groupsPath: 'groups',                           // لو الأصناف جوه groups (سيبه فاضي لو مش موجود)
  itemsPath: 'items',
  titleField: 'title',                            // اسم حقل عنوان القسم
  item: { name: 'n', price: 'p', desc: 'd', options: 's', optKind: 'pair' }
}
```

الحقول اللي بتفرق:

- `format`: شكل الملف — `json` لملف JSON، `js-global` لـ `window.X = …`، `js-const` لـ `const X = …`، `html-var` لبيانات جوه صفحة HTML.
- `shape`: شكل البيانات — `sections` (أقسام فيها أصناف)، `mada` (أقسام + أصناف مسطّحة بأسعار متعددة)، `elite` (كل صنف سطر مصفوفة).
- `item`: أسماء حقول الصنف. `optKind`: `pair` = `[['وسط', 100]]`، `obj` = `[{label,price}]`، `kv` = `[{k,v}]`.

لو المنيو الجديد بيخزّن بياناته بنفس طريقة منيو موجود، مش هتحتاج أي كود تاني. لو شكل جديد خالص، ضيف shape جديد في `js/shapes.js` بنفس الواجهة (`sections`, `items`, `setName`, `setPrice`, `setDesc`, `setOptions`, `setSectionTitle`, `addItem`, `removeItem`, `moveItem`).

## ملفات اللوحة

```
index.html      الصفحة
css/app.css     التصميم
js/menus.js     قائمة المنيوهات (الملف اللي بتعدّله لما تضيف منيو)
js/github.js    الاتصال بـ GitHub (قراءة وكتابة الملفات)
js/shapes.js    قراءة وكتابة كل صيغة بيانات + محرّك الأقسام والأصناف
js/app.js       الشاشات
```

مفيش build ولا npm ولا سيرفر: الملفات بتشتغل زي ما هي على GitHub Pages.

## الأمان

- التوكن بيتخزن في المتصفح بس. مفيش أي نسخة منه في أي ملف في أي مستودع.
- كل حفظ بيتحقق الأول إن الملف ما اتغيّرش من مكان تاني، ولو اتغيّر بيسألك قبل ما يستبدل.
- اللوحة مالهاش أي صلاحية غير قراءة وكتابة ملفات المستودعات اللي التوكن مغطيها.
