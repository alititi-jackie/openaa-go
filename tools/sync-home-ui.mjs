import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
const revision='84b10f97db1feb29d2d15611664a17e33d974b88';
async function get(path){const r=await fetch('https://raw.githubusercontent.com/alititi-jackie/openaa-ui/'+revision+'/'+path);if(!r.ok)throw Error(path+': '+r.status);return Buffer.from(await r.arrayBuffer());}
await fs.mkdir('assets/openaa-ui',{recursive:true});
for(const name of ['logo.png','favicon.ico']){const bytes=await get('assets/brand/'+name);const old=await fs.readFile(name);if(!old.equals(bytes))throw Error('Brand mismatch: '+name);await fs.writeFile(name,bytes);}
await fs.writeFile('assets/openaa-ui/actions.js',await get('scripts/actions.js'));
const sites=JSON.parse(await get('sites.json'));
let html=await fs.readFile('index.html','utf8');
for(const [id,cls] of [['sitesMenu','sites-self'],['footer','uft-self-link']]){
 const links=sites.map(s=>s.id==='go'?'<a href="'+s.url+'" class="'+cls+'" aria-current="page">'+s.label+'</a>':'<a href="'+s.url+'" target="_blank" rel="noopener noreferrer">'+s.label+'</a>').join('');
 const re=id==='sitesMenu'?/(<nav[^>]*id="sitesMenu"[^>]*>)[\s\S]*?(<\/nav>)/:/(<nav class="uft-row" aria-label="OpenAA 家族站点">)[\s\S]*?(<\/nav>)/;
 if(!re.test(html))throw Error('Missing '+id);html=html.replace(re,(_,a,b)=>a+links+b);
}
for(const [id,name] of [['sitesButton','grid'],['shareButton','share']]){
 const svg=(await get('icons/'+name+'.svg')).toString().replace(/<svg[^>]*>/,'<svg viewBox="0 0 24 24" aria-hidden="true">');
 const re=new RegExp('(<button[^>]*id="'+id+'"[^>]*>)<svg[\\s\\S]*?<\\/svg>');if(!re.test(html))throw Error('Missing '+id);html=html.replace(re,(_,a)=>a+svg);
}
await fs.writeFile('index.html',html);
console.log('Go home shared UI synced: '+revision);

// Keep the legacy inner-page adapter scoped away from the homepage.
const scope='html:has(body .topbar .brand)';
const mapping={'.oa-header-inner':':is(.topbar > .in,.topbar > .topbar-in,.topbar > .wrap > .topbar-in)','.oa-header':'.topbar','.oa-brand-word':':is(.brand-word,.brand-name,.brand-tx)','.oa-brand':'.topbar .brand','.oa-dot':'.brand-dot','.oa-actions':'.topbar .header-actions','.oa-icon':'.topbar .icon-action','.oa-sites':'.topbar .sites-wrap','.oa-menu':'.topbar .sites-menu','.oa-footer-row':'.uft-row','.oa-footer-copy':'.uft-copy','.oa-footer':'.uft','.oa-wrap':'.shell'};
let inner='/* Shared UI '+revision+'; inner pages only. */\n';
for(const file of ['tokens.css','layout.css','header.css','footer.css','navigation.css','controls.css','content.css','feedback.css']){
 let css=(await get(file)).toString();
 css=css.replace(/([^{}]+)\{/g,(all,selector)=>{if(selector.trim().startsWith('@'))return all;return selector.split(',').map(s=>{s=s.trim();if(s===':root')return scope;if(s.startsWith('html.oa-layout'))return s.replace('html.oa-layout',scope);s=s.replace(/\.oa-[\w-]+/g,k=>mapping[k]||k);return scope+' '+s;}).join(',')+'{';});
 inner+=css+'\n';
}
await fs.writeFile('openaa-ui-inner.css',inner);

let install=(await get('scripts/install.js')).toString();
install=install.replace('b.hidden=standalone()','b.hidden=standalone()&&!b.hasAttribute("data-install-keep-visible")').replace('b.hidden=true','b.hidden=!b.hasAttribute("data-install-keep-visible")');
await fs.writeFile('assets/openaa-ui/install.js',install);
await fs.writeFile('assets/openaa-ui/install.css',await get('install.css'));
async function walk(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(entry.name.startsWith('.')||entry.name==='node_modules')continue;const p=dir+'/'+entry.name;if(entry.isDirectory())await walk(p);else if(entry.name.endsWith('.html')){let s=await fs.readFile(p,'utf8');if(!s.includes('data-install'))continue;s=s.replace('</head>','<link rel="stylesheet" href="/assets/openaa-ui/install.css"><script defer src="/assets/openaa-ui/install.js"></script></head>');await fs.writeFile(p,s);}}}await walk('.');

for(const name of ['floating-navigation.css','floating-navigation.js'])await fs.writeFile('assets/openaa-ui/'+name,await get(name));
async function addFloating(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(entry.name.startsWith('.')||entry.name==='node_modules')continue;const p=dir+'/'+entry.name;if(entry.isDirectory())await addFloating(p);else if(entry.name.endsWith('.html')){let s=await fs.readFile(p,'utf8');if(!s.includes('</head>')||s.includes('/assets/openaa-ui/floating-navigation.js'))continue;s=s.replace('</head>','<link rel="stylesheet" href="/assets/openaa-ui/floating-navigation.css"><script defer src="/assets/openaa-ui/floating-navigation.js"></script></head>');await fs.writeFile(p,s);}}}await addFloating('.');

for(const name of ['progress.css','progress.js'])await fs.writeFile('assets/openaa-ui/'+name,await get(name));
async function addProgress(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(entry.name.startsWith('.')||entry.name==='node_modules')continue;const p=dir+'/'+entry.name;if(entry.isDirectory())await addProgress(p);else if(entry.name.endsWith('.html')){let s=await fs.readFile(p,'utf8');if(!s.includes('</head>')||s.includes('/assets/openaa-ui/progress.js'))continue;s=s.replace('</head>','<link rel="stylesheet" href="/assets/openaa-ui/progress.css"><script defer src="/assets/openaa-ui/progress.js"></script></head>');await fs.writeFile(p,s);}}}await addProgress('.');

await fs.writeFile('assets/openaa-ui/toast.js',await get('toast.js'));
async function addToast(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(entry.name.startsWith('.')||entry.name==='node_modules')continue;const p=dir+'/'+entry.name;if(entry.isDirectory())await addToast(p);else if(entry.name.endsWith('.html')){let s=await fs.readFile(p,'utf8');if(!s.includes('</head>')||s.includes('/assets/openaa-ui/toast.js'))continue;s=s.replace('</head>','<script defer src="/assets/openaa-ui/toast.js"></script></head>');await fs.writeFile(p,s);}}}await addToast('.');
