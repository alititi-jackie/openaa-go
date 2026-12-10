import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn('python3',['-m','http.server','8095','--bind','127.0.0.1','--directory','dist'],{stdio:'inherit'});
try{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,375,390,430,1280,1440]){
 const page=await browser.newPage({viewport:{width,height:860},serviceWorkers:'block'});
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8095/')?r.continue():r.abort());
 for(const path of ['/','/feedback/','/nav/apps.html','/guides/','/travel/','/places/']){
 const response=await page.goto('http://127.0.0.1:8095'+path);
 assert(response.ok(),path);
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) console.log(await page.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.tagName+'.'+e.className+' '+e.getBoundingClientRect().right).slice(0,30)));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow '+width);
 if(path==='/'){assert.equal(await page.locator('#sitesButton,#shareButton').count(),2);assert.equal(await page.locator('#navButton,#installButton').count(),0);}
 else {
 assert.equal(await page.locator('.oa-header + .oa-sitenav a').count(),5);
 await page.locator('[data-sites-btn]').click({timeout:3000});
 assert(await page.locator('#sitesMenu').isVisible(),path+' menu');
 await page.locator('[data-sites-btn]').click();
 if(path==='/nav/apps.html'){
 for(const store of ['google','apple']){
 await page.locator('[data-store='+store+']').click({timeout:3000});
 for(const q of ['Amazon','zzzz000xyz']){
 await page.fill('#search',q);
 await page.locator('#store-search-link').waitFor({state:'visible',timeout:3000});
 const url=new URL(await page.getAttribute('#store-search-link','href'));
 assert.equal(url.hostname,store==='google'?'play.google.com':'apps.apple.com');
 assert.equal(url.searchParams.get(store==='google'?'q':'term'),q);
 }
 }
 }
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
 // Cross-section content alignment: at the 768/1024 breakpoints the main
 // container's content left edge must sit at the same offset from the
 // pillar edge on every section (guides/places/travel/nav/feedback).
 for(const width of [768,1024]){
 const apage=await browser.newPage({viewport:{width,height:860},serviceWorkers:'block'});
 await apage.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8095/')?r.continue():r.abort());
 const sels={'/guides/':'.wrap','/places/':'.wrap','/travel/':'.wrap','/nav/apps.html':'.shell','/feedback/':'.wrap'};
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
