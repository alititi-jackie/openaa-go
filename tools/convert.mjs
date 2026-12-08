import fs from 'node:fs';
import {execFileSync as run} from 'node:child_process';
import {load} from 'cheerio';
import css from 'postcss';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p,'utf8'),write=(p,v)=>fs.writeFileSync(p,v);
function clean(s){
 const root=css.parse(s);
 root.walkRules(r=>{if(!r.selector)return;
 const keep=r.selectors.filter(x=>!/(?:^|[\s>])\.(?:topbar|topbar-in|header-actions|brand-tx|icon-action|sites-wrap|sites-menu|guide-footer)(?![\w-])/.test(x));
 if(!keep.length)r.remove();else if(keep.length!==r.selectors.length)r.selectors=keep;
 });
 root.walkAtRules(r=>{if(r.nodes&&!r.nodes.length)r.remove()});
 return root.toString().replace(/\/\* Shared OpenAA guide header:.*?\*\//g,'')
}
const files=run('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
let count=0,share='';
for(const p of files){
 if(/^(places|travel)\/.*\.html$/.test(p)||/^assets\/openaa-ui\//.test(p)||['openaa-ui-inner.css','sitemap.xml','guides/sitemap.xml','places/search-index.json','guides/tools/unify-header.mjs'].includes(p)){
  if(p.endsWith('.html'))assert(fs.existsSync('dist/'+p),p);
  fs.unlinkSync(p);continue
 }
 if(!/^(guides|nav|feedback|about|privacy)\/.*\.html$/.test(p))continue;
 const $=load(read('dist/'+p));
 if(!$('header.oa-header').length){assert($('meta[http-equiv="refresh" i]').length,p);continue}
 const brand=$('header.oa-header .oa-brand');
 $('header.oa-header').replaceWith($('<div data-go-header></div>').attr('data-label',brand.find('small').text()).attr('data-href',brand.attr('href')));
 $('footer.oa-footer').replaceWith('<div data-go-footer></div>');
 $('nav[aria-label="全站导航"]').remove();
 $('nav.nav-categories').empty();
 $('link[href*="openaa-ui-inner.css"],link[href^="/assets/openaa-ui/"],script[src^="/assets/openaa-ui/"]:not([src$="actions.js"])').remove();
 $('style').each((_,e)=>$(e).html(clean($(e).html())));
 if(p.startsWith('guides/'))$('script:not([src])').each((_,e)=>{
  const code=$(e).html();if(!code.includes('button.dataset.shareBound'))return;
  if(share)assert.equal(share,code,p);share=code;$(e).replaceWith('<script src="/guides/share.js"></script>')
 });
 write(p,$.html());count++;
}
assert(count>110);assert(share);write('guides/share.js',share);
for(const id of ['travel','places']){
 const a=id+'/tools/';
 write(a+'build.mjs',read(a+'next.mjs').replace(/<style>([\s\S]*?)<\/style>/g,(_,s)=>'<style>'+clean(s)+'</style>'));
 fs.unlinkSync(a+'next.mjs');
}
fs.renameSync('tools/next-build.mjs','tools/build.mjs');
console.log('Migrated',count);
