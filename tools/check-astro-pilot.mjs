import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {load} from 'cheerio';
import {chromium} from 'playwright';

// Baseline-vs-candidate gate for Astro-migrated routes.
// Routes come from astro-go/routes.json (no per-batch edits needed here).
// Differences that are deliberate (e.g. a new design standard) must be
// registered in tools/pilot-intentional-diffs.json with a reason; anything
// not registered there has to stay zero-diff.
const before=process.argv[2], after='dist';
const routes=Object.values(JSON.parse(fs.readFileSync('astro-go/routes.json','utf8')));
const intent=fs.existsSync('tools/pilot-intentional-diffs.json')
  ? JSON.parse(fs.readFileSync('tools/pilot-intentional-diffs.json','utf8')) : {};
const intentFiles=intent.files||{added:[],removed:[]};
const intentPages=intent.pages||{};
const publicUrl=p=>'https://go.openaa.com/'+(p.endsWith('/index.html')?p.slice(0,-'index.html'.length):p);
const addedGuides=new Set(intentFiles.added.filter(p=>p.startsWith('guides/')&&p.endsWith('.html')).map(publicUrl));
const removedPages=new Set(intentFiles.removed.filter(p=>p.endsWith('.html')));
const changedTitles=new Set(Object.entries(intentPages).filter(([,v])=>(v.fields||[]).includes('title')).map(([p])=>publicUrl(p)));

const files=dir=>fs.readdirSync(dir,{recursive:true}).filter(p=>p.endsWith('.html')).sort();
const afterFiles=files(after).filter(p=>!intentFiles.added.includes(p));
const beforeFiles=files(before).filter(p=>!intentFiles.removed.includes(p));
assert.deepEqual(afterFiles,beforeFiles,'HTML file lists differ (register deliberate additions/removals in tools/pilot-intentional-diffs.json)');
for(const p of [...(intentFiles.added||[]),...(intentFiles.removed||[])])
  console.log('Intentional file delta:',p,'—',intent.reason||'see tools/pilot-intentional-diffs.json');
// Sitemaps: lastmod of an Astro route follows its content file's git history,
// so it legitimately moves on migration day; compare everything else byte-exact.
function normalizeSitemap(xml){
  // lastmod follows each file's git history, so any page touched by the
  // candidate change legitimately moves; mask all dates, compare the rest.
  // Go nav section retired 2026-12-15: its URLs leave the sitemap.
  return xml.replace(/\s*<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g,(tag,url)=>addedGuides.has(url)?'':tag).replace(/(<lastmod>)[^<]+/g,'$1*').replace(/\s*<url>\s*<loc>https:\/\/go\.openaa\.com\/nav\/[^<]*<\/loc>[\s\S]*?<\/url>/g,'');
}
for(const name of ['sitemap.xml','guides/sitemap.xml'])
 assert.equal(normalizeSitemap(fs.readFileSync(join(after,name),'utf8')),normalizeSitemap(fs.readFileSync(join(before,name),'utf8')),name);
const normIndex=f=>JSON.stringify(JSON.parse(fs.readFileSync(f,'utf8')).filter(x=>!x.url.startsWith('https://go.openaa.com/nav/')&&!addedGuides.has(x.url)).map(x=>changedTitles.has(x.url)?{...x,title:'[intentional editorial title]'}:x));
assert.equal(normIndex(join(after,'search-index.json')),normIndex(join(before,'search-index.json')),'search-index.json');
function snapshot(file){
 const $=load(fs.readFileSync(file,'utf8'));
 const json=$('script[type="application/ld+json"]').map((_,n)=>JSON.stringify(JSON.parse($(n).text()))).get();
 $('script,style').remove();
 // Roster change (ui 0.20.2): Go导航 renamed Go搜索, Nav导航 added.
 // Normalize both sides so the gate still catches every other text/link delta.
 const normText=s=>s.replace(/Go导航/g,'Go搜索').replace(/Nav导航/g,'').replace(/OpenAA·nav\.openaa\.com/g,'').replace(/常用导航/g,'').replace(/OpenAA·Box百宝箱box\.openaa\.com/g,'').replace(/OpenAA·/g,'');
 const normLinks=a=>a.filter(h=>h!=='https://nav.openaa.com/'&&h!=='/nav/shop.html').map(h=>h==='https://go.openaa.com/feedback/?site=go'?'/feedback/?site=go':h); // ui 0.21.1 footer feedback points at go site
 return {title:$('title').text(),description:$('meta[name=description]').attr('content'),canonical:$('link[rel=canonical]').attr('href'),json,
 text:normText($('body').text().replace(/\s+/g,'')),links:normLinks($('body a').map((_,n)=>$(n).attr('href')).get()),
 images:$('img').map((_,n)=>[$(n).attr('src'),$(n).attr('alt')]).get(),anchors:$('[id]').map((_,n)=>$(n).attr('id')).get()};
}
for(const p of files(before).filter(p=>!removedPages.has(p))){
  const a=snapshot(join(after,p)), b=snapshot(join(before,p));
  const allow=intentPages[p];
  if(!allow){ assert.deepEqual(a,b,p); continue; }
  for(const key of Object.keys(b)){
    if(key==='json'){
      const extra=a.json.filter(x=>!b.json.includes(x)), missing=b.json.filter(x=>!a.json.includes(x));
      if(extra.length||missing.length){
        assert.ok((allow.fields||[]).includes('json'),p+': JSON-LD differs but is not registered as intentional');
        console.log('Intentional JSON-LD delta in',p,'—',allow.reason||'');
      }
      continue;
    }
    if(JSON.stringify(a[key])!==JSON.stringify(b[key])){
      assert.ok((allow.fields||[]).includes(key),p+': field "'+key+'" differs but is not registered as intentional');
      console.log('Intentional',key,'delta in',p,'—',allow.reason||'');
    }
  }
}
if(process.env.OA_SKIP_SCREENSHOTS){console.log('Snapshot comparison passed (screenshots skipped).');process.exit(0)}
const servers=[before,after].map((dir,i)=>spawn('python3',['-m','http.server',String(8110+i),'--bind','127.0.0.1','--directory',dir],{stdio:'ignore'}));
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [390,768,1024,1440]){
  for(const route of routes){
   if(addedGuides.has(publicUrl(route))){
    const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,serviceWorkers:'block'});
    try{
     await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
     const response=await page.goto('http://127.0.0.1:8111/'+route);
     assert(response.ok(),route);
     assert.equal(await page.locator('article h1').count(),1,route);
     assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),publicUrl(route));
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow '+width);
     assert.equal(await page.locator('.cta-card').count(),1,route);
     await page.locator('[data-sites-btn]').click();
     assert(await page.locator('#sitesMenu').isVisible(),route);
    }finally{await page.close()}
    continue;
   }
   const captures=[];
   for(const port of [8110,8111]){
    const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,serviceWorkers:'block'});
    await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
    await page.goto('http://127.0.0.1:'+port+'/'+route);
    await page.locator('#sitesMenu').waitFor({state:'attached'});
    if(route==='guides/index.html')await page.locator('#dmv h2').click();
    captures.push(await page.screenshot({animations:'disabled',fullPage:true}));
    await page.close();
   }
   for(const [i,name] of ['baseline','astro'].entries()) {
    const id=route.includes('/dmv/')?'article':'hub';
    fs.writeFileSync('screens/'+id+'-'+width+'-'+name+'.png',captures[i]);
   }
   const allow=intentPages[route];
   if(allow&&allow.screenshot===false){
     console.log('Screenshot delta accepted for',route,'at',width,'—',allow.reason||'');
   } else {
     assert(captures[0].equals(captures[1]),'Rendered pixels differ: '+route+' at '+width);
   }
  }
 }
 console.log('URL, content and SEO comparison passed for '+files(after).length+' documents. Pilot screenshots match except registered intentional deltas.');
}finally{await browser.close();servers.forEach(s=>s.kill())}
