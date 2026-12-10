// data/ の Markdown と static/ から dist/ を作る。日本語の URL は以前の Jekyll 版と同じで、英語は /en/ の下。
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import attrs from 'markdown-it-attrs';
import { parse as parseYaml } from 'yaml';
import { layout, esc, prefix, LANGS, SITE, SITE_URL } from '../sites/layout.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

// breaks: 日本語は本文中の改行をそのまま改行にする。{:target="_blank"} の書き方も使える
const md = new MarkdownIt({ html: true, breaks: true }).use(attrs, { leftDelimiter: '{:', rightDelimiter: '}' });

async function readMarkdown(file) {
  const src = await readFile(file, 'utf8');
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  return { meta: m ? parseYaml(m[1]) ?? {} : {}, text: m ? src.slice(m[0].length) : src };
}

// 書き出しの一部。単語の途中では切らない（英語）
function cut(text, max) {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  return `${head.includes(' ') && /[a-z]$/i.test(head) ? head.slice(0, head.lastIndexOf(' ')) : head}…`;
}

// 英語の記事は data/posts/en/ の同じ名前のファイル。なければ日本語の本文を出す
async function readPosts(lang) {
  const dir = join(ROOT, 'data/posts');
  const translated = new Set(lang === 'ja' ? [] : await readdir(join(dir, lang)));
  const posts = [];
  for (const name of (await readdir(dir)).filter((n) => n.endsWith('.md'))) {
    const m = name.match(/^(\d{4}-\d{2}-\d{2})-(.+)\.md$/);
    if (!m) throw new Error(`data/posts/${name}: ファイル名は YYYY-MM-DD-slug.md にする`);
    const own = translated.has(name);
    const { meta, text } = await readMarkdown(own ? join(dir, lang, name) : join(dir, name));
    const [, date, slug] = m;
    const plain = text
      .replace(/\{:[^}]*\}/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^#+ \d{4}-\d{2}-\d{2}$/gm, '')
      .replace(/[#|*]/g, '')
      .replace(/\s+/g, ' ').trim();
    posts.push({
      date,
      title: String(meta.title ?? slug),
      tags: [meta.tags ?? []].flat().map(String),
      path: `/${date}-${slug}/`,
      url: `${prefix(lang)}/${date}-${slug}/`,
      contentLang: own ? lang : 'ja',
      html: md.render(text),
      excerpt: cut(plain, lang === 'ja' || !own ? 80 : 160),
    });
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

const urls = [];
async function page(lang, path, options, file = join(prefix(lang), path, 'index.html')) {
  const out = join(DIST, file);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, layout({ lang, path, ...options }));
  if (file.endsWith('index.html')) urls.push(prefix(lang) + path);
}

const dot = (date) => date.replaceAll('-', '.');

const toc = (posts) => `<ul class="toc">
${posts.map((p) => `  <li><a href="${p.url}"><time class="toc-date" datetime="${p.date}">${dot(p.date)}</time><span class="toc-name">${esc(p.title)}</span><span class="toc-go" aria-hidden="true">→</span></a></li>`).join('\n')}
</ul>`;

const hero = (title) => `<header class="hero">
  <h1>${esc(title)}</h1>
</header>`;

const pageHead = (title) => `<header class="page-head">
  <h1>${esc(title)}</h1>
</header>`;

// トップ：写真は置かず、大きな見出しと一言（日本語は縦書き）。いちばん新しい記事を大きく、残りは細い一覧
const home = (meta, lead, [latest, ...rest]) => `<header class="masthead">
  <h1>${esc(meta.heading)}</h1>
  <p class="tate">${esc(lead)}</p>
</header>
${latest ? `<a class="latest" href="${latest.url}">
  <time datetime="${latest.date}">${dot(latest.date)}</time>
  <span class="latest-title">${esc(latest.title)}</span>
  <span class="latest-text">${esc(latest.excerpt)}</span>
</a>` : ''}
<ul class="index">
${rest.map((p) => `  <li><a href="${p.url}"><span class="index-title">${esc(p.title)}</span><time datetime="${p.date}">${dot(p.date)}</time></a></li>`).join('\n')}
</ul>`;

// about：左に写真、右に好きなことを一つずつ並べる（data/pages/aboutme.md の lead を / で区切る）
const about = (meta, lead) => `${pageHead(meta.heading)}
<div class="about">
  <img src="/images/yuyatinnefeld.png" alt="Yuya Tinnefeld">
  <div>
    <ul class="likes">
${lead.split('/').map((w) => `      <li>${esc(w)}</li>`).join('\n')}
    </ul>${meta.instagram ? `\n    <a class="about-link" href="https://www.instagram.com/${esc(meta.instagram)}">Instagram →</a>` : ''}
  </div>
</div>`;

await rm(DIST, { recursive: true, force: true });
await cp(join(ROOT, 'static'), DIST, { recursive: true, filter: (src) => !src.endsWith('.DS_Store') });
await mkdir(join(DIST, 'assets'), { recursive: true });
await cp(join(ROOT, 'sites/style.css'), join(DIST, 'assets/style.css'));

const projects = parseYaml(await readFile(join(ROOT, 'data/projects.yaml'), 'utf8'));
let count = 0;

for (const lang of LANGS) {
  // 英語版では name_en などがあればそれを使う
  const pick = (obj, key) => (lang === 'en' && obj[`${key}_en`]) || obj[key];
  const posts = await readPosts(lang);
  count = posts.length;

  // トップと about：見出しや一言は data/pages/ の front matter、本文があれば下に出す
  for (const [name, path, current] of [['home', '/', 'home'], ['aboutme', '/aboutme/', 'about']]) {
    const { meta, text } = await readMarkdown(join(ROOT, `data/pages/${name}.md`));
    const prose = text.trim() ? `\n<div class="prose">${md.render(text)}</div>` : '';
    const lead = pick(meta, 'lead');
    await page(lang, path, {
      title: name === 'home' ? SITE : `about · ${SITE}`,
      current,
      body: (name === 'home' ? home(meta, lead, posts) : about(meta, lead)) + prose,
    });
  }

  const tags = [...new Set(posts.flatMap((p) => p.tags))].sort();
  await page(lang, '/tags/', {
    title: `tags · ${SITE}`,
    body: `${hero('tags')}
<nav class="tags">${tags.map((t) => `<a href="#${esc(t)}">${esc(t)}</a>`).join('')}</nav>
${tags.map((t) => `<h2 class="rule" id="${esc(t)}">${esc(t)}</h2>\n${toc(posts.filter((p) => p.tags.includes(t)))}`).join('\n')}`,
  });

  for (const [i, p] of posts.entries()) {
    const prev = posts[i + 1];
    const next = posts[i - 1];
    await page(lang, p.path, {
      title: p.title,
      current: 'home',
      description: p.excerpt,
      type: 'article',
      body: `<article>
<header class="hero">
  <h1>${esc(p.title)}</h1>
  <p class="date"><time datetime="${p.date}">${dot(p.date)}</time></p>
</header>
<div class="prose" lang="${p.contentLang}">
${p.html}</div>
<nav class="tags">${p.tags.map((t) => `<a href="${prefix(lang)}/tags/#${esc(t)}">${esc(t)}</a>`).join('')}</nav>
</article>
<nav class="pager">
  ${prev ? `<a class="prev" href="${prev.url}">← ${esc(prev.title)}</a>` : ''}
  ${next ? `<a class="next" href="${next.url}">${esc(next.title)} →</a>` : ''}
</nav>`,
    });
  }

  await page(lang, '/project/', {
    title: `project · ${SITE}`,
    current: 'project',
    body: `${pageHead('project')}
<ul class="cards">
${projects.map((p) => `  <li><a href="${esc(pick(p, 'url'))}" target="_blank" rel="noopener" style="--card: ${esc(p.color)}; --card-text: ${esc(p.text)}">
    <span class="card-mark" aria-hidden="true">${esc(p.mark)}</span>
    <span class="card-name">${esc(pick(p, 'name'))}</span>
    <span class="card-copy">${esc(pick(p, 'copy'))}</span>
    <span class="card-go">${esc(new URL(p.url).host)} →</span>
  </a></li>`).join('\n')}
</ul>`,
  });
}

// GitHub Pages が使う 404 はいちばん上の1枚だけ
await page('ja', '/404.html', { title: `404 · ${SITE}`, alternate: false, body: '<header class="hero">\n  <h1>404</h1>\n  <p class="lead">無</p>\n</header>' }, '404.html');

await writeFile(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${SITE_URL}${encodeURI(u)}</loc></url>`).join('\n')}
</urlset>
`);
await writeFile(join(DIST, 'robots.txt'), `Sitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`dist/ を作りました（記事 ${count} 本 × ${LANGS.length} 言語）`);
