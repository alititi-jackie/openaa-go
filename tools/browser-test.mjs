import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn('python3',['-m','http.server','8095','--bind','127.0.0.1','--directory','dist']);
try{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,375,390,430,1280,1440]){
 const page=await browser.newPage({viewport:{width,height:860},serviceWorkers:'block'});
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8095/')?r.continue():r.abort());
 for(const path of ['/','/feedback/','/nav/apps.html','/guides/','/travel/','/places/']){
 const response=await page.goto('http://127.0.0.1:8095'+path);
 assert(response.ok(),path);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow '+width);
 if(path==='/')assert.equal(await page.locator('#sitesButton,#shareButton').count(),2);
 else {
 assert.equal(await page.locator('.oa-header + .oa-sitenav a').count(),5);
 await page.locator('[data-sites-btn]').click({timeout:3000});
 assert(await page.locator('#sitesMenu').isVisible(),path+' menu');
 await page.keyboard.press('Escape');
 }
 if(width===390||width===1440){await page.screenshot({path:'screens/'+width+'-'+path.replaceAll('/','_')+'.png'});}
 }
 await page.close();
 }
 }finally{await browser.close()}
}finally{server.kill()}
