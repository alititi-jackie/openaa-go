/**
 * travel 栏目构建脚本
 * 用法: node travel/tools/build.mjs
 * 输出: travel/ 下全部静态 HTML
 *
 * 文章数据: travel/data/articles.json
 * 图片授权: travel/data/images.json
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = (p) => join(root, p);
const D = (p) => mkdirSync(join(root, p), { recursive: true });

const articles = JSON.parse(readFileSync(out('data/articles.json'), 'utf-8'));
const images = JSON.parse(readFileSync(out('data/images.json'), 'utf-8'));
const imgById = Object.fromEntries(images.map((i) => [i.id, i]));

/* 统一 HTML 转义 */
function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const CSS = `
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;background:#e2e8f0}
body{margin:0 auto;max-width:1040px;min-height:100dvh;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei","Segoe UI",sans-serif;color:#111827;background:#fff;line-height:1.8;box-shadow:0 0 40px rgba(15,23,42,.12)}
@media(max-width:1040px){body{box-shadow:none}}
a{color:#2563eb}.wrap{max-width:960px;margin:0 auto;padding:0 16px}
.topbar{position:sticky;top:0;z-index:100;isolation:isolate;background:rgba(255,255,255,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid #e5e7eb}
.topbar-in{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:#111827;font-weight:800;flex:none}
.brand img{width:34px;height:34px;border-radius:50%;flex:none;display:block}.brand-name{display:flex;align-items:center;gap:7px}.brand-name b{font-size:19px;color:#111;font-weight:800;letter-spacing:-.5px}.brand-name b em{font-style:normal;color:#2563eb}.brand-name .brand-dot{width:4px;height:4px;border-radius:50%;background:#9ca3af;flex:none}.brand-name small{font-size:13px;color:#6b7280;font-weight:400}
.subnav{display:flex;gap:4px;overflow-x:auto;padding:8px 0;margin:0 auto 2px}
.subnav a{white-space:nowrap;padding:6px 12px;border-radius:999px;text-decoration:none;color:#4b5563;font-size:14px}
.subnav a:hover,.subnav a.on{background:#eff6ff;color:#1d4ed8}
.sitenav{background:#fff;border-bottom:1px solid #e5e7eb}
.sitenav-in{max-width:960px;margin:0 auto;padding:0 16px;display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
.sitenav-in::-webkit-scrollbar{display:none}
.sitenav a{white-space:nowrap;padding:10px 11px;font-size:14px;font-weight:400;line-height:1.4;color:#4b5563;text-decoration:none;border-bottom:2px solid transparent}
.sitenav a:hover{color:#1d4ed8}
.sitenav a.on{color:#1d4ed8;font-weight:700;border-bottom-color:#2563eb}
.sitenav{top:57px}
@media(max-width:640px){.sitenav{top:57px}}
/* Unified sticky OpenAA header actions */
.header-actions{display:flex;align-items:center;gap:6px;flex:none}
.icon-action{width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:1px solid transparent;border-radius:10px;background:transparent;color:#52525b;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color .15s,border-color .15s}
.icon-action svg{width:20px;height:20px;display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.icon-action:hover{color:#2563eb;border-color:#e5e7eb}
.icon-action:focus{outline:none}
.icon-action:focus-visible{outline:2px solid #93c5fd;outline-offset:2px}
.share-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:120;max-width:calc(100vw - 32px);padding:10px 14px;border-radius:10px;background:#202124;color:#fff;font-size:14px;line-height:1.5;box-shadow:0 8px 28px rgba(0,0,0,.16);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .18s,visibility .18s}
.share-toast.is-visible{opacity:1;visibility:visible}
@media(max-width:640px){
.topbar-in{padding:8px 0}.brand{gap:8px}.brand img{width:32px;height:32px}.brand-name{gap:7px}.brand-name b{font-size:18px}.brand-name small{font-size:12px}.header-actions{gap:2px}
}
.hero{padding:28px 0 16px}.hero h1{font-size:26px;margin:0 0 8px}.hero .lede{color:#4b5563;font-size:16px;margin:0}
.article h1{font-size:26px;margin:20px 0 8px}.article .meta{color:#6b7280;font-size:13px;margin-bottom:16px}
.article h2{font-size:20px;margin:28px 0 12px;padding-bottom:6px;border-bottom:2px solid #eff6ff}
.article h3{font-size:17px;margin:20px 0 8px}
.article img.hero-img{width:100%;border-radius:12px;margin:12px 0}
.article .img-credit{font-size:12px;color:#9ca3af;margin:-6px 0 12px}
.infobox{background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;padding:14px 16px;margin:16px 0;font-size:15px}
.infobox strong{color:#1d4ed8}
.tips{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:14px 16px;margin:16px 0;font-size:15px}
.timeline{list-style:none;margin:16px 0;padding:0}
.timeline li{position:relative;padding:0 0 20px 28px;border-left:2px solid #bfdbfe;margin-left:8px}
.timeline li:last-child{border-left-color:transparent;padding-bottom:0}
.timeline li::before{content:"";position:absolute;left:-8px;top:4px;width:14px;height:14px;border-radius:50%;background:#2563eb}
.timeline .time{font-weight:700;color:#1d4ed8}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin:16px 0}
.card{border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;text-decoration:none;color:inherit;display:block}
.card:hover{border-color:#2563eb}.card img{width:100%;height:150px;object-fit:cover;display:block}
.card .pad{padding:12px 14px}.card .zh{font-weight:700;font-size:16px}.card .en{color:#6b7280;font-size:13px}
.card .desc{font-size:13px;color:#4b5563;margin-top:6px}
.breadcrumb{font-size:13px;color:#6b7280;margin:12px 0}.breadcrumb a{color:#6b7280;text-decoration:none}
.sources{font-size:13px;color:#6b7280;border-top:1px solid #e5e7eb;margin-top:32px;padding-top:12px}
.sources a{color:#6b7280}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media(max-width:640px){.hero h1,.article h1{font-size:22px}}
`;

function layout({ title, desc, canon, nav, body, jsonld }) {
  const t = escHtml(title), d = escHtml(desc);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<link rel="canonical" href="${canon}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:type" content="article">
<meta property="og:url" content="${canon}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.ico">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/footer.css">
<style>${CSS}</style>
${jsonld ? `<script type="application/ld+json">${jsonld.replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<header class="topbar"><div class="wrap"><div class="topbar-in">
<a class="brand" href="/travel/" aria-label="美国旅游攻略首页"><img src="/logo.png" width="34" height="34" alt="OpenAA"><span class="brand-name"><b><em>Open</em>AA</b><i class="brand-dot" aria-hidden="true"></i><small>美国旅游攻略</small></span></a>
<div class="header-actions">
<div class="sites-wrap"><button class="icon-action" type="button" data-sites-btn aria-label="OpenAA 家族站点" title="OpenAA 家族站点" aria-expanded="false" aria-controls="sitesMenu"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect></svg></button><nav class="sites-menu" id="sitesMenu" aria-label="OpenAA 家族站点" hidden><a href="https://openaa.com/" target="_blank" rel="noopener">OpenAA</a><a class="sites-self" href="https://go.openaa.com/" aria-current="page">Go导航</a><a href="https://en.openaa.com/" target="_blank" rel="noopener">EN英语</a><a href="https://dmv.openaa.com/" target="_blank" rel="noopener">DMV题库</a><a href="https://tools.openaa.com/" target="_blank" rel="noopener">Tools工具</a><a href="https://box.openaa.com/" target="_blank" rel="noopener">Box百宝箱</a><a href="https://number.openaa.com/" target="_blank" rel="noopener">Number手机靓号</a><a href="https://domains.openaa.com/" target="_blank" rel="noopener">Domains域名馆</a></nav></div>
<button class="icon-action" type="button" id="share-page" aria-label="分享当前页面" title="分享当前页面"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><path d="m8.7 10.7 6.6-4.4"></path><path d="m8.7 13.3 6.6 4.4"></path></svg></button>
</div></div></div></header>
<nav class="sitenav" aria-label="全站导航"><div class="sitenav-in"><a href="/">Go首页</a><a href="/guides/">生活指南</a><a href="/places/">美国中文地名</a><a href="/travel/" class="on" aria-current="page">美国旅游攻略</a><a href="/nav/shop.html">购物导航</a><a href="/nav/ai.html">AI工具</a><a href="/nav/bank.html">银行金融</a><a href="/nav/dmv.html">DMV官网</a></div></nav>
<div class="wrap"><nav class="subnav" aria-label="旅游栏目导航">
<a href="/travel/" class="${nav === 'home' ? 'on' : ''}">首页</a>
<a href="/travel/new-york/" class="${nav === 'ny' ? 'on' : ''}">纽约攻略</a>
</nav></div>
<main class="wrap">${body}</main>
<footer class="uft">
<nav class="uft-row" aria-label="页脚导航"><a href="/about/">关于本站</a><a href="/privacy/">隐私政策</a><a href="/feedback/?site=go">联系与反馈</a><button type="button" class="uft-install" data-install hidden>添加到桌面</button></nav>
<nav class="uft-row" aria-label="OpenAA 家族站点"><a href="https://openaa.com/" target="_blank" rel="noopener">OpenAA</a><a class="uft-self-link" href="https://go.openaa.com/" aria-current="page">Go导航</a><a href="https://en.openaa.com/" target="_blank" rel="noopener">EN英语</a><a href="https://dmv.openaa.com/" target="_blank" rel="noopener">DMV题库</a><a href="https://tools.openaa.com/" target="_blank" rel="noopener">Tools工具</a><a href="https://box.openaa.com/" target="_blank" rel="noopener">Box百宝箱</a><a href="https://number.openaa.com/" target="_blank" rel="noopener">Number手机靓号</a><a href="https://domains.openaa.com/" target="_blank" rel="noopener">Domains域名馆</a></nav>
<p class="uft-copy">© 2026 OpenAA · Go导航 · 美国华人生活入口，网址导航与生活指南一站直达</p>
</footer>

<div id="share-toast" class="share-toast" role="status" aria-live="polite"></div>
<script>
(function(){
  var button=document.getElementById('share-page');
  var toast=document.getElementById('share-toast');
  if(!button||!toast)return;
  var hideTimer;
  function showToast(message){toast.textContent=message;toast.classList.add('is-visible');clearTimeout(hideTimer);hideTimer=setTimeout(function(){toast.classList.remove('is-visible');},2200);}
  function fallbackCopy(url){
    var field=document.createElement('textarea');field.value=url;field.setAttribute('readonly','');
    field.style.position='fixed';field.style.left='-9999px';document.body.appendChild(field);
    field.focus();field.select();var copied=false;try{copied=document.execCommand('copy');}catch(e){}
    field.remove();showToast(copied?'页面链接已复制':'请复制浏览器地址栏中的链接');
  }
  async function copyCurrentUrl(){
    var url=window.location.href;
    if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(url);showToast('页面链接已复制');return;}catch(e){}}
    fallbackCopy(url);
  }
  button.addEventListener('click',async function(){
    if(typeof navigator.share==='function'){
      try{await navigator.share({title:document.title,url:window.location.href});return;}
      catch(error){if(error&&error.name==='AbortError')return;}
    }
    await copyCurrentUrl();
  });
})();
</script>
<script src="/install.js" defer></script>
</body>
</html>`;
}

const crumb = (items) =>
  `<nav class="breadcrumb" aria-label="面包屑">${items.map((x, i) =>
    i < items.length - 1 ? `<a href="${escHtml(x[1])}">${escHtml(x[0])}</a> &gt; ` : escHtml(x[0])).join('')}</nav>`;

function imgTag(id, cls) {
  const im = imgById[id];
  if (!im) return '';
  return `<img class="${cls || ''}" src="${escHtml(im.imageUrl)}" alt="${escHtml(im.alt)}" loading="lazy">\n<p class="img-credit">图片：${escHtml(im.photographer)} / ${escHtml(im.license)}${im.attribution ? ' · ' + escHtml(im.attribution) : ''}</p>`;
}

function renderArticle(a) {
  const img = imgById[a.imageId];
  const jsonld = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Article',
    headline: a.h1, description: a.desc,
    image: img ? img.imageUrl : undefined,
    mainEntityOfPage: `https://go.openaa.com/travel/new-york/${a.slug}/`,
    datePublished: a.datePublished, dateModified: a.lastUpdatedAt,
    author: { '@type': 'Organization', name: 'OpenAA' },
  });
  const body = `<article class="article">` +
    crumb([['旅游首页', '/travel/'], ['纽约旅游攻略', '/travel/new-york/'], [a.shortTitle, '']]) +
    `<h1>${escHtml(a.h1)}</h1>\n<p class="meta">内容更新：${escHtml(a.lastUpdatedAt)} · 阅读约 ${a.readMinutes} 分钟</p>\n` +
    (a.imageId ? imgTag(a.imageId, 'hero-img') : '') +
    `<p class="lede"><strong>${escHtml(a.lede)}</strong></p>\n` +
    a.sections.map((s) => {
      if (s.type === 'h2') return `<h2>${escHtml(s.text)}</h2>`;
      if (s.type === 'h3') return `<h3>${escHtml(s.text)}</h3>`;
      if (s.type === 'p') return `<p>${s.html}</p>`; // html 已在数据源转义核查
      if (s.type === 'infobox') return `<div class="infobox">${s.html}</div>`;
      if (s.type === 'tips') return `<div class="tips">💡 ${s.html}</div>`;
      if (s.type === 'timeline') return `<ol class="timeline">` + s.items.map((it) => typeof it === 'string' ? `<li>${it}</li>` : `<li>${it.time ? `<span class="time">${escHtml(it.time)}</span><br>` : ''}${it.html}</li>`).join('') + `</ol>`;
      if (s.type === 'list') return `<ul>` + s.items.map((it) => `<li>${typeof it === 'string' ? it : it.html}</li>`).join('') + `</ul>`;
      return '';
    }).join('\n') +
    (a.related && a.related.length ? `<h2>相关攻略</h2><ul>` + a.related.map((r) => {
      const ra = articles.find((x) => x.slug === r);
      return ra ? `<li><a href="/travel/new-york/${ra.slug}/">${escHtml(ra.shortTitle)}</a></li>` : '';
    }).join('') + `</ul>` : '') +
    `<div class="sources"><strong>官方资料与出行前查询</strong><br>` +
    a.sources.map((s) => `· <a href="${escHtml(s.url)}" target="_blank" rel="noopener">${escHtml(s.name)}</a>`).join('<br>') +
    `<br>出行前请以官方页面最新信息为准。</div>` +
    `</article>`;
  return layout({ title: a.seoTitle, desc: a.desc, canon: `https://go.openaa.com/travel/new-york/${a.slug}/`, nav: 'ny', body, jsonld });
}

/* ---------------- 构建 ---------------- */
D('new-york');
let sitemapUrls = ['https://go.openaa.com/travel/', 'https://go.openaa.com/travel/new-york/'];

// 旅游首页
{
  const cards = articles.map((a) => {
    const im = imgById[a.imageId];
    return `<a class="card" href="/travel/new-york/${a.slug}/">` +
      (im ? `<img src="${escHtml(im.imageUrl)}" alt="${escHtml(im.alt)}" loading="lazy">` : '') +
      `<div class="pad"><div class="zh">${escHtml(a.shortTitle)}</div><div class="desc">${escHtml(a.cardDesc)}</div></div></a>`;
  }).join('');
  const body = `<div class="hero"><h1>美国旅游攻略｜纽约一日游、景点路线与出行指南</h1>
<p class="lede">提供纽约及周边旅游路线、必去景点、交通方式、预算参考和实用旅行建议，帮助华人更轻松地安排美国旅行。</p>
<p style="margin-top:16px"><a href="/travel/new-york/" style="font-weight:700">浏览纽约旅游攻略 →</a> &nbsp; <a href="/travel/new-york/one-day-itinerary/">查看纽约一日游路线 →</a> &nbsp; <a href="https://tools.openaa.com/usa/nyc-attractions/" target="_blank" rel="noopener noreferrer">查找景点地址与地图导航 →</a></p></div>
<h2 style="font-size:20px;margin:24px 0 12px">纽约精选攻略</h2>
<div class="cards">${cards}</div>`;
  writeFileSync(out('index.html'), layout({
    title: '美国旅游攻略｜纽约一日游、景点路线与出行指南 - OpenAA',
    desc: '纽约旅游攻略：经典一日游路线、必去景点、免费景点、亲子游、交通、预算、拍照打卡及周边一日游，为华人提供实用出行指南。',
    canon: 'https://go.openaa.com/travel/', nav: 'home', body,
  }));
}

// 纽约主页
{
  const cards = articles.map((a) =>
    `<a class="card" href="/travel/new-york/${a.slug}/"><div class="pad"><div class="zh">${escHtml(a.shortTitle)}</div><div class="desc">${escHtml(a.cardDesc)}</div></div></a>`
  ).join('');
  const body = crumb([['旅游首页', '/travel/'], ['纽约旅游攻略', '']]) +
    `<div class="hero"><h1>纽约旅游攻略</h1><p class="lede">第一次来纽约？从经典一日游路线开始，按主题找攻略：免费景点、亲子游、雨天室内、交通、预算、拍照和周边一日游。</p></div>
<div class="cards">${cards}</div>`;
  writeFileSync(out('new-york/index.html'), layout({
    title: '纽约旅游攻略｜一日游路线、景点、交通、预算全指南 - OpenAA',
    desc: '纽约旅游全指南：经典一日游、必去景点、免费景点、亲子游、雨天室内活动、地铁交通、旅游预算、拍照打卡和周边一日游。',
    canon: 'https://go.openaa.com/travel/new-york/', nav: 'ny', body,
  }));
}

// 文章页
for (const a of articles) {
  D(`new-york/${a.slug}`);
  writeFileSync(out(`new-york/${a.slug}/index.html`), renderArticle(a));
  sitemapUrls.push(`https://go.openaa.com/travel/new-york/${a.slug}/`);
}

// sitemap（只写根目录）
{
  const today = new Date().toISOString().slice(0, 10);
  const mainSmPath = join(root, '..', 'sitemap.xml');
  let mainSm = readFileSync(mainSmPath, 'utf-8');
  mainSm = mainSm.replace(/  <url>\n    <loc>https:\/\/go\.openaa\.com\/travel\/[^<]*<\/loc>\n    <lastmod>[^<]*<\/lastmod>\n  <\/url>\n?/g, '');
  const entries = sitemapUrls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join('\n');
  mainSm = mainSm.replace('</urlset>', entries + '\n</urlset>');
  writeFileSync(mainSmPath, mainSm);
  console.log(`根 sitemap 已同步，共 ${sitemapUrls.length} 个 travel URL`);
}
console.log('构建完成');
