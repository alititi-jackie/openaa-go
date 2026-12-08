import fs from 'node:fs';
import {load} from 'cheerio';
import assert from 'node:assert/strict';
const list=p=>fs.readdirSync(p,{recursive:true}).filter(x=>x.endsWith('.html')).sort();
assert.deepEqual(list('dist'),list('../before'));
function page(p){
 const $=load(fs.readFileSync(p,'utf8'));
 $('script:not([type="application/ld+json"]),style').remove();
 return [$('body').text().replace(/\s+/g,''),$('title').text(),$('link[rel=canonical]').attr('href'),$('meta[name=description]').attr('content'),$('script[type="application/ld+json"]').text(),$('a[href],img[src]').map((_,e)=>$(e).attr('href')||$(e).attr('src')).get()];
}
for(const p of list('dist')) assert.deepEqual(page('dist/'+p),page('../before/'+p),p);
console.log('Verified documents',list('dist').length);
