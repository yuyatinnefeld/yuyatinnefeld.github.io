// 全ページ共通の外枠（ヘッダーのナビ・言語の切り替え・本文の幅・フッターのページ一覧）。
// 骨組みは監督帳・映画帳とそろえる。日本語は /、英語は /en/ の下。
export const SITE = 'notes';
export const SITE_URL = 'https://yuyatinnefeld.com';
export const LANGS = ['ja', 'en'];
export const prefix = (lang) => (lang === 'en' ? '/en' : '');

const T = {
  ja: { description: 'notes from wandering 日々の覚え書き', map: 'このサイトのページ', lang: '言語' },
  en: { description: 'notes from wandering — jottings from everyday life', map: 'Pages on this site', lang: 'Language' },
};

// [キー, 表示, リンク先]
const NAV = [
  ['home', SITE, '/'],
  ['about', 'about', '/aboutme/'],
  ['project', 'project', '/project/'],
];
const SITEMAP = [
  ...NAV.slice(1),
  ['tags', 'tags', '/tags/'],
  ['email', 'contact@yuyatinnefeld.com', 'mailto:contact@yuyatinnefeld.com'],
];

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// path: 言語を除いたこのページの URL（'/' や '/aboutme/'）、current: NAV のキー、alternate: 対になるページがあるか
export function layout({ lang, title, path, current, body, description, type = 'website', alternate = true }) {
  const t = T[lang];
  const href = (p) => (p.startsWith('/') ? prefix(lang) + p : p);
  const url = `${SITE_URL}${prefix(lang)}${path}`;
  const nav = NAV.map(([key, label, p]) =>
    `<a href="${href(p)}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('\n    ');
  const langs = LANGS.map((l) =>
    `<a href="${prefix(l)}${alternate ? path : '/'}" lang="${l}" data-lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${l === 'ja' ? 'JP' : 'EN'}</a>`).join('');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="author" content="Yuya Tinnefeld">
<meta name="description" content="${esc(description || t.description)}">
<link rel="canonical" href="${url}">
${alternate ? LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}${prefix(l)}${path}">`).join('\n') : ''}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${SITE}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description || t.description)}">
<meta property="og:url" content="${url}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;600&family=Noto+Sans+JP:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css">
</head>
<body>
<header class="top">
  <nav class="nav" aria-label="${SITE}">
    ${nav}
    <span class="lang" role="group" aria-label="${t.lang}">${langs}</span>
  </nav>
</header>
<main class="wrap">
${body}
</main>
<footer class="foot">
  <nav class="sitemap" aria-label="${t.map}">
    <p class="sitemap-h">${t.map}</p>
    <ul>
      ${SITEMAP.map(([, label, p]) => `<li><a href="${href(p)}">${label}</a></li>`).join('\n      ')}
    </ul>
  </nav>
  <p>© Yuya Tinnefeld</p>
</footer>
<script>
// 選んだ言語を覚えておき、トップ（/）に来たときだけ英語版へ案内する。保存できない環境では何もしない。
(function () {
  try {
    if (location.pathname === '/' && localStorage.getItem('lang') === 'en') location.replace('/en/' + location.hash);
    document.querySelectorAll('.lang a').forEach(function (a) {
      a.addEventListener('click', function () { try { localStorage.setItem('lang', a.dataset.lang); } catch (e) {} });
    });
  } catch (e) {}
})();
</script>
</body>
</html>
`;
}
