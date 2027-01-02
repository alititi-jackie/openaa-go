import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const server=spawn('python3',['-m','http.server','8095','--bind','127.0.0.1','--directory','dist'],{stdio:'inherit'});
try{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,375,390,430,1280,1440]){
 const page=await browser.newPage({viewport:{width,height:860},serviceWorkers:'block'});
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8095/')?r.continue():r.abort());
 for(const path of ['/','/feedback/','/guides/','/travel/','/places/']){
 const response=await page.goto('http://127.0.0.1:8095'+path);
 assert(response.ok(),path);
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) console.log(await page.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.tagName+'.'+e.className+' '+e.getBoundingClientRect().right).slice(0,30)));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow '+width);
 if(path==='/'){
 assert.equal(await page.locator('#sitesButton,#shareButton').count(),2);
 assert.equal(await page.locator('#navButton,#installButton').count(),0);
 const wqta=page.locator('#shortcuts a[href="https://wqta.com/"]');
 const more=page.locator('#shortcuts .shortcut-more');
 assert.equal(await wqta.count(),1);
 assert.equal(await wqta.getAttribute('target'),'_blank');
 assert.equal(await wqta.isVisible(),false);
 await more.click();
 assert(await wqta.isVisible(), 'WQTA visible after expanding at '+width);
 assert.equal(await wqta.locator('.shortcut-label').innerText(),'WQTA');
 const icon=wqta.locator('.shortcut-icon');
 const firstIcon=page.locator('#shortcuts a .shortcut-icon').first();
 const visual=loc=>loc.evaluate(el=>{const r=el.getBoundingClientRect();return [r.width,r.height,getComputedStyle(el).backgroundColor,getComputedStyle(el).color]});
 assert.deepEqual(await visual(icon),await visual(firstIcon),'WQTA shortcut style '+width);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'expanded shortcuts overflow '+width);
 await more.click();
 assert.equal(await wqta.isVisible(),false);
 }
 else {
 assert.equal(await page.locator('.oa-header + .oa-sitenav a').count(),4);
 await page.locator('[data-sites-btn]').click({timeout:3000});
 assert(await page.locator('#sitesMenu').isVisible(),path+' menu');
 await page.locator('[data-sites-btn]').click();
 }
 if(width===390||width===1440){await page.screenshot({path:'screens/'+width+'-'+path.replaceAll('/','_')+'.png'});}
 }
 if(await page.locator('html[data-oa-preview]').count()) for(const mode of ['classic','minimal','dark']){
 for(const festival of ['none','spring','newyear','christmas']){
 await page.goto('http://127.0.0.1:8095/feedback/?theme='+mode+'&festival='+festival);
 assert.equal(await page.getAttribute('html','data-oa-theme'),mode);
 assert.equal(await page.getAttribute('html','data-oa-festival'),festival==='none'?null:festival);
 const icons=await page.locator('.oa-icon svg').evaluateAll(nodes=>nodes.map(n=>[getComputedStyle(n).fill,getComputedStyle(n).stroke!=='none',n.getAttribute('stroke-width'),n.getBoundingClientRect().width]));
 assert.deepEqual(icons,Array(2).fill(['none',true,'1.8',21]));
 if(width===390)await page.screenshot({path:'screens/'+mode+'-'+festival+'.png'});
 }
 }
 // Hold the randomized wordmark font and slogan constant across navigations.
 await page.addInitScript(()=>{localStorage.clear();sessionStorage.clear();Math.random=()=>0.25});
 await page.goto('http://127.0.0.1:8095/?theme=dark&festival=spring');
 const configured=await page.evaluate(()=>window.OpenAAThemeConfig.theme);
 assert.equal(await page.getAttribute('html','data-oa-theme'),configured);
 const geometry=()=>page.evaluate(()=>Array.from(document.querySelectorAll('.top-action,.brand-logo,.search-box,.engine-tab,.shortcut-icon'),el=>{
 const {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height].map(Math.round)}));
 const baseline=await geometry();
 assert(baseline.length>10);
 for(const query of ['theme=minimal&festival=none','theme=dark&festival=none','theme=classic&festival=spring','theme=dark&festival=christmas','theme=minimal&festival=newyear','date=2027-02-06']){
 await page.goto('http://127.0.0.1:8095/home-preview.html?'+query);
 assert.deepEqual(await geometry(),baseline,width+' '+query);
 if(query.includes('spring')||query.includes('date='))assert.match(await page.innerText('#brandTagline'),/新春/);
 if(width===390||width===1440)await page.screenshot({path:'screens/home-'+width+'-'+query+'.png'});
 }
 await page.close();
 }
 // Places search: real index for names; a test-only ZIP fixture for the optional ZIP field.
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:860},serviceWorkers:'block'});
  try{
   await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8095/')?r.continue():r.abort());
   const path='/places/us/ny/flushing/';
   const result=page.locator('#pres a[href="'+path+'"]');
   for(const q of ['法拉盛','Flushing','falasheng']){
    const response=await page.goto('http://127.0.0.1:8095/places/search/?q='+encodeURIComponent(q));
    assert(response.ok(),q);
    await result.waitFor({state:'visible'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),q+' overflow '+width);
   }
   await result.click();
   await page.waitForURL('**'+path);
   assert.match(await page.locator('main h1').innerText(),/法拉盛/);
   const index=JSON.parse(fs.readFileSync('dist/places/search-index.json','utf8'));
   // Do not add invented ZIP data to the published index.
   const fixture=index.map(entry=>entry.url===path?{...entry,zip:['11354']}:entry);
   await page.route('**/places/search-index.json',r=>r.fulfill({json:fixture}));
   await page.goto('http://127.0.0.1:8095/places/search/?q=11354');
   await result.waitFor({state:'visible'});
   await page.goto('http://127.0.0.1:8095/places/search/?q=nonexistent-test-place');
   await page.locator('#pres').getByText(/没有找到/).waitFor({state:'visible'});
  }finally{await page.close()}
 }
 // Editorial guides use the same existing shell, links, and metadata as the rest of Go.
 const editorial=JSON.parse(fs.readFileSync('tools/pilot-intentional-diffs.json','utf8')).editorialGuides||[];
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:860},serviceWorkers:'block'});
  try{
   await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8095/')?r.continue():r.abort());
   for(const route of editorial){
    const guide=JSON.parse(fs.readFileSync('astro-go/src/content/'+route.replace(/\.html$/,'.json'),'utf8'));
    const response=await page.goto('http://127.0.0.1:8095/'+route);
    assert(response.ok(),route);
    assert.equal(await page.locator('article h1').innerText(),guide.heading);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),guide.canonical);
    assert.equal(await page.locator('.cta-card').getAttribute('href'),guide.callout.href);
    assert.notEqual(await page.locator('.cta-card').getAttribute('target'),'_blank');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow '+width);
    const text=await page.locator('article').innerText();assert(text.includes('OpenAA')&&text.includes('华人'),route+' brand context');
    // The prepared family policy must keep approved family destinations in the current window.
    const badTargets=await page.locator('article a,.related a,.cta-card').evaluateAll(el=>el.filter(a=>['openaa.com','go.openaa.com','nav.openaa.com','dmv.openaa.com','en.openaa.com','tools.openaa.com','box.openaa.com','number.openaa.com'].includes(new URL(a.href).hostname)&&a.target==='_blank').map(a=>a.href));
    assert.deepEqual(badTargets,[],route+' family links');
    const ld=await page.locator('script[type="application/ld+json"]').evaluateAll(n=>n.map(n=>JSON.parse(n.textContent)));
    assert(ld.some(x=>x['@type']==='Article'&&x.headline===guide.heading&&x.datePublished===guide.publishedAt&&x.dateModified===guide.updatedAt),route+' structured metadata');
    await page.locator('[data-sites-btn]').click();assert(await page.locator('#sitesMenu').isVisible(),route);await page.locator('[data-sites-btn]').click();
   }
   await page.goto('http://127.0.0.1:8095/guides/');
   for(const route of editorial)assert.equal(await page.locator('a[href="'+route.slice('guides/'.length)+'"]').count(),1,route+' hub link');
  }finally{await page.close()}
 }
 // Cross-section content alignment: at the 768/1024 breakpoints the main
 // container's content left edge must sit at the same offset from the
 // pillar edge on every section (guides/places/travel/feedback).
 for(const width of [768,1024]){
 const apage=await browser.newPage({viewport:{width,height:860},serviceWorkers:'block'});
 await apage.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8095/')?r.continue():r.abort());
 const sels={'/guides/':'.wrap','/places/':'.wrap','/travel/':'.wrap','/feedback/':'.wrap'};
 const offsets={};
 for(const [path,sel] of Object.entries(sels)){
 await apage.goto('http://127.0.0.1:8095'+path);
 offsets[path]=await apage.evaluate(s=>{const el=document.querySelector(s);const bl=document.body.getBoundingClientRect().left;const r=el.getBoundingClientRect();return Math.round((r.left+parseFloat(getComputedStyle(el).paddingLeft)-bl)*10)/10},sel);
 }
 const vals=Object.values(offsets);
 assert(Math.max(...vals)-Math.min(...vals)<=2,'content left edges misaligned at '+width+': '+JSON.stringify(offsets));
 await apage.close();
 }
 }finally{await browser.close()}
}finally{server.kill()}
