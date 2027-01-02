// Verify the final generated places pages, both search indexes and the root sitemap.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join, dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {load} from 'cheerio';
import {readPlaces, stateUrl, placeUrl} from './data.mjs';

const origin = 'https://go.openaa.com';
const read = p => readFileSync(p, 'utf8');
const json = p => JSON.parse(read(p));
function walk(dir) {
  return readdirSync(dir, {withFileTypes:true}).flatMap(e => {
    if (['data','tools'].includes(e.name)) return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.html') ? [p] : [];
  });
}
function uniqueMap(entries, label) {
  const map = new Map();
  for (const item of entries) {
    assert(item && typeof item.url === 'string', label + ' 缺 URL');
    assert(!map.has(item.url), label + ' 重复 URL: ' + item.url);
    map.set(item.url, item);
  }
  return map;
}
function sameKeys(actual, expected, label) {
  for (const key of expected.keys()) assert(actual.has(key), label + ' 缺少 ' + key);
  for (const key of actual.keys()) assert(expected.has(key), label + ' 无效 ' + key);
}
export function validateOutput(dist) {
  const root = join(dist, 'places');
  const {states, curated} = readPlaces(root);
  const expected = new Map([...states.map(s=>[stateUrl(s),s]), ...curated.map(p=>[placeUrl(p),p])]);
  const codes = new Map(states.map(s=>[s.usps,s]));
  const pages = new Map(), publicPages = new Map(), titles = new Set(), links = [];
  for (const file of walk(root)) {
    const path = '/places/' + relative(root,file).replace(/index\.html$/, '');
    const $ = load(read(file));
    const title = $('title').text().trim();
    assert(title && $('title').length === 1 && !titles.has(title), path + ' 缺少或重复 title: ' + title);
    titles.add(title);
    assert($('meta[name="description"]').attr('content')?.trim(), path + ' 缺 description');
    assert.equal($('h1').length, 1, path + ' h1 数量');
    assert.equal($('link[rel="canonical"]').length, 1, path + ' canonical 数量');
    const canonical = $('link[rel="canonical"]').attr('href');
    assert.equal(canonical, origin + path, path + ' canonical 错误或重复');
    pages.set(path, {url:canonical,title});
    const noindex = /noindex/i.test($('meta[name="robots"]').attr('content') || '');
    if (path === '/places/search/') assert(noindex, '地名搜索页必须 noindex');
    if (!noindex) publicPages.set(canonical, {url:canonical,title});
    $('a[href]').each((_,el) => {
      const href = new URL($(el).attr('href'), canonical);
      if (href.origin === origin && href.pathname.startsWith('/places/')) links.push([path,href.pathname]);
    });
  }
  for (const path of ['/places/','/places/states/','/places/chinese-names/','/places/search/','/places/faq/',...expected.keys()])
    assert(pages.has(path), '缺少地名页面: ' + path);
  for (const path of expected.keys()) assert(publicPages.has(origin+path), '地名详情被排除索引: ' + path);
  for (const [from,to] of links) assert(pages.has(to) || pages.has(to+'/'), '无效地名内链: ' + from + ' -> ' + to);

  const local = uniqueMap(json(join(root, 'search-index.json')), '地名搜索索引');
  sameKeys(local, expected, '地名搜索索引');
  for (const [url, p] of expected) {
    const item = local.get(url);
    const code = p.stateCode || p.usps;
    assert.equal(item.zh, p.chineseName, url + ' 中文名称');
    assert.equal(item.en, p.englishName, url + ' 英文名称');
    assert.equal(item.st, code, url + ' 州代码');
    assert.equal(item.stZh, codes.get(code).chineseName, url + ' 州名');
    assert.deepEqual(item.alias, p.aliases, url + ' 别名');
    assert.deepEqual(item.zip, p.zipCodes || [], url + ' ZIP');
    assert(typeof item.py === 'string' && (!p.chineseName || item.py.trim()), url + ' 拼音缺失');
    assert(typeof item.type === 'string' && item.type.trim() && Number.isFinite(item.pop), url + ' 无效分类或排序');
  }
  const xml = load(read(join(dist,'sitemap.xml')), {xmlMode:true});
  const sitemap = uniqueMap(xml('loc').map((_,el)=>({url:xml(el).text()})).get().filter(x=>x.url.startsWith(origin+'/places/')), '地名 sitemap');
  sameKeys(sitemap, publicPages, '地名 sitemap');
  const allIndex = uniqueMap(json(join(dist,'search-index.json')).filter(x=>typeof x.url==='string' && x.url.startsWith(origin+'/places/')), '全站地名索引');
  sameKeys(allIndex, publicPages, '全站地名索引');
  for (const [url,p] of publicPages) assert.equal(allIndex.get(url).title,p.title,url+' 全站索引标题');
  console.log('Places verified: '+pages.size+' pages, '+local.size+' place entries, '+publicPages.size+' indexed pages');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  validateOutput(process.argv[2] ? resolve(process.argv[2]) : join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
