import fs from 'node:fs';
import {execFileSync as run} from 'node:child_process';
import {load} from 'cheerio';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=process.cwd(),read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(p,s);
const sections=JSON.parse(read('tools/sections.json'));
const files=run('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const nav=sections.filter(s=>s.order).sort((a,b)=>a.order-b.order);
const origin='https://go.openaa.com';
const links=(items,key)=>items.map(([label,url,id])=>'<a href="'+url+'"'+(id===key?' class="on" aria-current="page"':url.startsWith('https:')?' target="_blank" rel="noopener noreferrer"':'')+'>'+label+'</a>').join('');
function build(sync){
 process.chdir(root);fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');
 for(const p of files){
  if(/^(\.github\/|dist\/|node_modules\/)|\.md$/i.test(p))continue;
  if(sections.some(s=>s.build&&p.startsWith(s.id+'/')&&p.endsWith('.html')))continue;
  fs.cpSync(p,'dist/'+p);
 }
 process.chdir('dist');
 const node=p=>run(process.execPath,[p],{stdio:'inherit'});
 if(sync){node('tools/sync-home-ui.mjs');for(const p of ['assets/openaa-ui','tools/sites.json','tools/header.tpl','tools/footer.tpl','openaa-ui-inner.css','index.html','404.html'])fs.cpSync(p,'../.go-cache/'+p,{recursive:true});}
 else for(const p of ['assets/openaa-ui','tools/sites.json','tools/header.tpl','tools/footer.tpl','openaa-ui-inner.css','index.html','404.html'])fs.cpSync('../.go-cache/'+p,p,{recursive:true});

 for(const s of sections)if(s.build)node(s.build);
 node('travel/tools/validate.mjs');
 const home=load(read('index.html')),menu=home('#sitesMenu').html(),family=home('nav[aria-label="OpenAA 家族站点"].uft-row').html();
 assert(menu&&family);
 const index=[],targets=[],pages=fs.readdirSync('.',{recursive:true}).filter(p=>p.endsWith('.html')).sort();
 for(const p of pages){
  if(p==='404.html'||p==='baidu_verify_codeva-zLv4FfYxPB.html')continue;
  const s=sections.find(x=>x.id===(p==='index.html'?'home':p.split('/')[0]));
  assert(s,'Unregistered '+p);
  let html=read(p);
  const seen=new Set();
  html=html.replace(/<link\b[^>]*href="(\/assets\/openaa-ui\/[^"]+)"[^>]*>|<script\b[^>]*src="(\/assets\/openaa-ui\/[^"]+)"[^>]*><\/script>/gi,(tag,a,b)=>{const k=a||b;if(seen.has(k))return '';seen.add(k);return tag});
  if(s.id==='home'){
   html=html.replace('<html lang="zh-CN">','<html lang="zh-CN" data-oa-home>').replace('</head>','<link rel="stylesheet" href="/assets/openaa-ui/go-home.css"><script src="/assets/openaa-ui/config.js"></script><script src="/assets/openaa-ui/theme.js"></script></head>');
   /* /install.js retired: the home page registers its SW inline and binds its
      sites menu via assets/home-actions.js (OpenAAUI.bindMenu), so the legacy
      tag is dead weight here. Source index.html stays untouched. */
   html=html.replace(/<script src="\/install\.js" defer=""><\/script>|<script src="\/install\.js" defer><\/script>/,'');
   assert(html.includes('data-oa-home')&&!html.includes('const festivals='));
   assert(!html.includes('src="/install.js"')&&html.includes('serviceWorker')&&html.includes('home-actions.js'));
   write(p,html);continue
  }
  const $=load(html);
  if(!$('body [data-go-header]').length&&$('meta[http-equiv="refresh" i]').length)continue;
  $('html').addClass('oa-layout');
  assert.equal($('[data-go-header]').length,1,p);
  const brand=$('[data-go-header]'),label=brand.attr('data-label')||s.label;
  assert.equal($('[data-go-footer]').length,1,p);
  assert.equal($('.topbar,footer.uft,.oa-header,.oa-footer,nav[aria-label="全站导航"]').length,0,p);
  const header=load(read('tools/header.tpl'),null,false);
  header('a').attr('href',brand.attr('data-href')||s.href);header('small').text(label);
  header('#sitesMenu').html(menu);header('[data-sites-btn]').html(read('assets/openaa-ui/grid.svg'));header('#share-page').html(read('assets/openaa-ui/share.svg'));
  $('[data-go-header]').replaceWith(header.html());
  $('.oa-header').after('<nav class="oa-sitenav" aria-label="全站导航"><div class="oa-sitenav-in">'+links(nav.map(x=>[x.label,x.href,x.id]),s.id)+'</div></nav>');
  if(s.children){const sub=$('nav.nav-categories');assert.equal(sub.length,1,p);sub.attr('class','oa-subnav');sub.html('<div class="oa-subnav-in">'+links(s.children.map(([l,u])=>[l,u,u]),'/'+p)+'</div>');}
  const footer=load(read('tools/footer.tpl'),null,false);
  footer('nav').first().html('<a href="/about/">关于本站</a><a href="/privacy/">隐私政策</a><a href="/feedback/?site=go">联系与反馈</a><button type="button" class="uft-install" data-install hidden>添加到桌面</button>');
  footer('nav').last().html(family);
  footer('p').text('© '+new Date().getUTCFullYear()+' OpenAA · Go导航 · 美国华人生活入口，网址导航与生活指南一站直达');
  $('[data-go-footer]').replaceWith(footer.html());
  $('.crumbs,.breadcrumb,nav[aria-label="面包屑"]').addClass('oa-crumbs');
  $('link[href*="openaa-ui-inner.css"],link[href^="/assets/openaa-ui/"],script[src^="/assets/openaa-ui/"]:not([src$="actions.js"])').remove();
  /* Go-owned shell leftovers: inner pages take their frame/footer styles from
     openaa-ui-inner.css, so the legacy /footer.css link (whose @import would
     load inner.css a second time) is dropped here; the home page keeps it.
     /install.js is retired in favour of assets/go-shell.js below. */
  $('link[href="/footer.css"],script[src="/install.js"]').remove();
  $('head').append('<link rel="stylesheet" href="/openaa-ui-inner.css">');
  /* Go-owned frame trial: white surround + hairline pillar borders,
     overriding the shared frame locally (see assets/go-frame.css). */
  $('head').append('<link rel="stylesheet" href="/assets/go-frame.css">');
  if(process.env.OA_PREVIEW==='1')$('html').attr('data-oa-preview','');
  $('head').append('<link rel="stylesheet" href="/assets/openaa-ui/theme.css"><script src="/assets/openaa-ui/config.js"></script><script src="/assets/openaa-ui/theme.js"></script>');
  for(const name of ['install','floating-navigation','toast',...(['guides','travel'].includes(s.id)?['progress']:[])]){
   const base='/assets/openaa-ui/'+name;
   if(name!=='toast')$('head').append('<link rel="stylesheet" href="'+base+'.css">');
   $('head').append('<script defer src="'+base+'.js"></script>');
  }
  if(s.id==='nav')$('head').append('<link rel="stylesheet" href="/assets/openaa-ui/subnav.css">');
  if(s.id==='guides')$('head').append('<link rel="stylesheet" href="/assets/openaa-ui/progress-reading.css"><script defer src="/assets/openaa-ui/progress-reading.js"></script>');
  $('head').append('<script defer src="/assets/go-shell.js"></script>');
  for(const sel of ['.oa-header','.oa-footer','nav[aria-label="全站导航"]','#sitesMenu','#share-page'])assert.equal($(sel).length,1,p+' '+sel);
  const url=$('link[rel=canonical]').attr('href');
  if(s.search&&url&&!/noindex/i.test($('meta[name=robots]').attr('content')||''))index.push({url,title:$('title').text()});
  $('a[href],img[src],script[src],link[rel=stylesheet]').each((_,el)=>{
   const v=$(el).attr('href')||$(el).attr('src');if(!v||v.includes('{'))return;
   const u=new URL(v,origin+'/'+p);if(u.origin===origin)targets.push([p,decodeURIComponent(u.pathname.slice(1))]);
  });
  write(p,$.html());
 }
 node('tools/sitemap.mjs');node('guides/tools/check-links.mjs');
 write('search-index.json',JSON.stringify(index));
 for(const x of index)assert(read('sitemap.xml').includes('<loc>'+x.url+'</loc>'),x.url);
 for(const dir of ['tools',...sections.map(s=>s.id+'/tools')])fs.rmSync(dir,{recursive:true,force:true});
 for(const [p,t] of targets)assert(fs.existsSync(t||'index.html'),p+' missing '+t);
 const preview=load(read('index.html'));
 preview('html').attr('data-oa-preview','');
 preview('meta[name=robots],script[src*="analytics"],link[rel=manifest],script[src="/install.js"]').remove();
 preview('head').prepend('<meta name="robots" content="noindex,nofollow">');
 write('home-preview.html',preview.html().replace('if("serviceWorker" in navigator','if(false && "serviceWorker" in navigator'));
 const hash=createHash('sha256');
 for(const p of fs.readdirSync('.',{recursive:true}).sort())if(fs.statSync(p).isFile())hash.update(p).update(fs.readFileSync(p));
 console.log(pages.length+' pages, '+index.length+' search entries');return hash.digest('hex');
}
try{assert.equal(build(true),build(false),'Non-deterministic site')}finally{process.chdir(root);fs.rmSync('.go-cache',{recursive:true,force:true})}
