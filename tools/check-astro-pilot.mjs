import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {load} from 'cheerio';
import {chromium} from 'playwright';

const before=process.argv[2], after='dist';
const routes=['guides/index.html','guides/dmv/dmv-6dian-shenfen.html'];
const files=dir=>fs.readdirSync(dir,{recursive:true}).filter(p=>p.endsWith('.html')).sort();
assert.deepEqual(files(after),files(before));
for(const name of ['sitemap.xml','guides/sitemap.xml','search-index.json'])
 assert.equal(fs.readFileSync(join(after,name),'utf8'),fs.readFileSync(join(before,name),'utf8'),name);
function snapshot(file){
 const $=load(fs.readFileSync(file,'utf8'));
 const json=$('script[type="application/ld+json"]').map((_,n)=>JSON.stringify(JSON.parse($(n).text()))).get();
 $('script,style').remove();
 return {title:$('title').text(),description:$('meta[name=description]').attr('content'),canonical:$('link[rel=canonical]').attr('href'),json,
 text:$('body').text().replace(/\s+/g,''),links:$('body a').map((_,n)=>$(n).attr('href')).get(),
 images:$('img').map((_,n)=>[$(n).attr('src'),$(n).attr('alt')]).get(),anchors:$('[id]').map((_,n)=>$(n).attr('id')).get()};
}
for(const p of files(before)) assert.deepEqual(snapshot(join(after,p)),snapshot(join(before,p)),p);
const servers=[before,after].map((dir,i)=>spawn('python3',['-m','http.server',String(8110+i),'--bind','127.0.0.1','--directory',dir],{stdio:'ignore'}));
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [390,768,1024,1440]){
  for(const route of routes){
   const captures=[];
   for(const port of [8110,8111]){
    const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,serviceWorkers:'block'});
    await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
    await page.goto('http://127.0.0.1:'+port+'/'+route);
    await page.locator('#sitesMenu').waitFor({state:'attached'});
    if(route===routes[0])await page.locator('#dmv h2').click();
    captures.push(await page.screenshot({animations:'disabled',fullPage:true}));
    await page.close();
   }
   for(const [i,name] of ['baseline','astro'].entries()) {
    const id=route.includes('/dmv/')?'article':'hub';
    fs.writeFileSync('screens/'+id+'-'+width+'-'+name+'.png',captures[i]);
   }
   assert(captures[0].equals(captures[1]),'Rendered pixels differ: '+route+' at '+width);
  }
 }
 console.log('URL, content and SEO comparison passed for '+files(after).length+' documents. Pilot screenshots match.');
}finally{await browser.close();servers.forEach(s=>s.kill())}
