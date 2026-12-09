#!/usr/bin/env node
/**
 * Convert one pre-migration guide article (guides/<cat>/<slug>.html) into the
 * structured Astro content model (astro-go/src/content/guides/<cat>/<slug>.json),
 * register its route in astro-go/routes.json and its intentional standard
 * deltas in tools/pilot-intentional-diffs.json.
 *
 * Usage: node tools/migrate-guide.mjs guides/dmv/dmv-permit-zenme-na.html
 * Stops loudly on any structure it does not recognise — no silent fallbacks.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { load } from 'cheerio';

const srcRel = process.argv[2];
if (!srcRel) throw new Error('usage: migrate-guide.mjs <guides/<cat>/<slug>.html>');
const root = process.cwd();
const html = fs.readFileSync(path.join(root, srcRel), 'utf8');
const $ = load(html);
const fail = (msg) => { throw new Error(srcRel + ': ' + msg); };

const title = $('title').text().trim() || fail('no title');
const meta = $('head meta').map((_, n) => ({ ...n.attribs })).get();
const canonical = $('link[rel="canonical"]').attr('href') || fail('no canonical');
const oldLd = $('script[type="application/ld+json"]').map((_, n) => { try { return JSON.parse($(n).text()); } catch { return null; } }).get().find(x => x && x['@type'] === 'Article');
const section = oldLd?.articleSection || fail('no Article JSON-LD articleSection');

const crumbsNav = $('.oa-crumbs').first();
if (!crumbsNav.length) fail('no .oa-crumbs');
const crumbs = crumbsNav.children().map((_, n) => n.tagName === 'a'
  ? { label: $(n).text().trim(), href: $(n).attr('href') }
  : { label: $(n).text().trim(), current: true }).get();

// CTA card is optional (the openaa category has none).
let callout;
const cta = $('.cta-card').first();
if (cta.length) {
  callout = {
    href: cta.attr('href'), ariaLabel: cta.attr('aria-label') || '',
    emoji: cta.find('.cta-emoji').text().trim(),
    title: cta.find('.cta-title').text().trim(),
    sub: cta.find('.cta-sub').text().trim(),
  };
}

const article = $('.article').first();
if (!article.length) fail('no .article');
const tag = article.find('> .tag').text().trim() || fail('no .tag');
const heading = article.find('> h1').text().trim() || fail('no h1');
const description = $('meta[name="description"]').attr('content') || fail('no description');
const leadHtml = article.find('> .intro').html()?.trim() ?? fail('no .intro');

// Category accent: body style attribute override, else a body{--accent} rule,
// else the brand default.
const bodyTag = html.match(/<body[^>]*>/)?.[0] || '';
const accentMatch = bodyTag.match(/--accent:\s*(#[0-9a-fA-F]{6})/) || html.match(/body\s*\{\s*--accent:\s*(#[0-9a-fA-F]{6})/);
const accent = accentMatch ? accentMatch[1].toLowerCase() : '#1a73e8';

const unwrapP = (h) => {
  const t = h.trim();
  return (t.startsWith('<p>') && t.endsWith('</p>') && (t.match(/<p>/g) || []).length === 1) ? t.slice(3, -4) : t;
};
const faqItems = (scope) => scope.find('details').map((_, d) => ({
  q: $(d).find('summary').text().trim(),
  a: unwrapP($(d).find('.a').html()?.trim() ?? ''),
})).get();

const blocks = [];
let updatedAt = null;
const pushList = (el, t) => blocks.push({ t, items: el.children('li').map((_, li) => $(li).html().trim()).get() });
function convertChildren(nodes, insideSection) {
  for (const node of nodes) {
    const el = $(node);
    const cls = (node.attribs?.class || '').split(' ')[0];
    const tagName = node.tagName.toLowerCase();
    if (tagName === 'span' && cls === 'tag') continue;
    if (tagName === 'h1') continue;
    if (tagName === 'p' && cls === 'desc') continue;
    if (tagName === 'div' && cls === 'intro') continue;
    if (tagName === 'nav' && cls === 'toc') {
      const tocTitle = el.find('.t').text().trim() || el.find('strong').text().trim() || '';
      blocks.push(tocTitle && tocTitle !== '📖 本文导读' ? { t: 'toc', title: tocTitle } : { t: 'toc' });
      continue;
    }
    if (tagName === 'section') {
      // openaa format: the section carries the anchor id, its h2 is plain.
      const sid = node.attribs.id || fail('section without id');
      if (cls === 'faq') { blocks.push({ t: 'faq', id: sid, items: faqItems(el) }); continue; }
      const h2 = el.children('h2').first();
      if (!h2.length) fail('section without h2');
      blocks.push({ t: 'h2', id: sid, text: h2.text().trim() });
      convertChildren(el.children().toArray().filter(n => n.tagName.toLowerCase() !== 'h2'), true);
      continue;
    }
    if (tagName === 'h2') { blocks.push({ t: 'h2', id: node.attribs.id || fail('h2 without id'), text: el.text().trim() }); continue; }
    if (tagName === 'p') { blocks.push({ t: 'p', html: el.html().trim() }); continue; }
    if (tagName === 'strong') { blocks.push({ t: 'p', html: $.html(node).trim() }); continue; }
    if (tagName === 'ul') { pushList(el, 'ul'); continue; }
    if (tagName === 'ol') { pushList(el, 'ol'); continue; }
    if (tagName === 'li') {
      const prev = blocks[blocks.length - 1];
      if (prev && prev.t === 'ul') prev.items.push(el.html().trim());
      else blocks.push({ t: 'ul', items: [el.html().trim()] });
      continue;
    }
    if (tagName === 'div' && cls === 'faq') { blocks.push({ t: 'faq', items: faqItems(el) }); continue; }
    if (tagName === 'div' && cls === 'sources') {
      const m = el.text().match(/内容更新：(\d{4}-\d{2}-\d{2})/);
      if (!m) fail('sources without 内容更新 date');
      updatedAt = m[1];
      blocks.push({ t: 'sources', links: el.find('a').map((_, a) => ({ href: $(a).attr('href'), label: $(a).text().trim() })).get(), disclaimer: '仅供参考，以官方为准。' });
      continue;
    }
    if (tagName === 'div' && cls === 'updated') {
      // openaa format: no source links, just the update line.
      const m = el.text().match(/内容更新：(\d{4}-\d{2}-\d{2})/);
      if (!m) fail('.updated without date');
      updatedAt = m[1];
      const rest = el.text().trim().replace(/内容更新：\d{4}-\d{2}-\d{2}。?/, '').trim();
      blocks.push({ t: 'sources', links: [], plain: rest });
      continue;
    }
    if (tagName === 'div' && cls === 'table-wrap') { blocks.push({ t: 'table', html: el.html().trim() }); continue; }
    if (tagName === 'div' && cls === '') { blocks.push({ t: 'note', html: el.html().trim() }); continue; }
    fail('unrecognised block: ' + tagName + '.' + cls + (insideSection ? ' (in section)' : ''));
  }
}
convertChildren(article.children().toArray(), false);
if (!updatedAt) fail('no sources/updated block');

const rel = $('.related').first();
if (!rel.length) fail('no .related');
const relLinks = rel.find('li a').length
  ? rel.find('li a').map((_, a) => ({ href: $(a).attr('href'), label: $(a).text().trim() })).get()
  : rel.children('a').map((_, a) => ({ href: $(a).attr('href'), label: $(a).text().trim() })).get();
const related = { heading: rel.find('h2').text().trim(), links: relLinks };
if (!related.links.length) fail('related without links');

const publishedAt = execFileSync('git', ['log', '--follow', '--format=%cs', '--', srcRel], { cwd: root, encoding: 'utf8' })
  .trim().split('\n').filter(Boolean).pop();
if (!/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)) fail('cannot derive publishedAt from git');

const relPath = srcRel.replace(/^guides\//, '').replace(/\.html$/, '');
const [categoryId, slug] = relPath.split('/');
const out = {
  title, meta, canonical,
  category: { id: categoryId, label: crumbs[crumbs.length - 1].label, section },
  tag, accent, heading, description, publishedAt, updatedAt,
  crumbs, ...(callout ? { callout } : {}), lead: leadHtml, blocks, related,
};
const outPath = path.join(root, 'astro-go', 'src', 'content', 'guides', categoryId, slug + '.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');

const routesPath = path.join(root, 'astro-go', 'routes.json');
const routes = JSON.parse(fs.readFileSync(routesPath, 'utf8'));
routes[`guides/${relPath}/index.html`] = srcRel;
fs.writeFileSync(routesPath, JSON.stringify(routes, null, 2) + '\n');

const intentPath = path.join(root, 'tools', 'pilot-intentional-diffs.json');
const intent = JSON.parse(fs.readFileSync(intentPath, 'utf8'));
intent.pages[srcRel] = {
  fields: ['json', 'text'],
  reason: 'ui 0.17.0 article standard adoption (batch migration): meta line (category, published, updated), merged single lead, solid brand-blue h2 bar, Article JSON-LD gains datePublished/dateModified, FAQPage JSON-LD added where the article has a FAQ. Title, description, canonical, links, images and anchors must still match the baseline exactly.',
  screenshot: false,
};
fs.writeFileSync(intentPath, JSON.stringify(intent, null, 2) + '\n');

console.log('migrated', srcRel, '| published', publishedAt, '| updated', updatedAt, '| blocks', blocks.map(b => b.t).join(','));
