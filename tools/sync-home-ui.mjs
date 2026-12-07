import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
const revision='2267d968b06773490db2b9af9c9be799f7078f4b';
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
let inner=await fs.readFile('openaa-ui-inner.css','utf8');
const tokens=(await get('tokens.css')).toString().replaceAll(':root',scope);
inner=inner.replace(/^\/\*[^]*?\*\/\s*[^\n]*\n/, '/* Shared UI '+revision+'; inner pages only. */\n'+tokens+'\n');
inner=inner.replace('@media(max-width:1040px){'+scope+' body{box-shadow:none}}','');
inner=inner.replace('.shell{box-sizing:',scope+' .shell{box-sizing:');
inner=inner.replaceAll('{:is(.topbar > .in','{'+scope+' :is(.topbar > .in');
await fs.writeFile('openaa-ui-inner.css',inner);

await fs.writeFile('assets/openaa-ui/install.js',await get('scripts/install.js'));
await fs.writeFile('assets/openaa-ui/install.css',await get('install.css'));
async function walk(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(entry.name.startsWith('.')||entry.name==='node_modules')continue;const p=dir+'/'+entry.name;if(entry.isDirectory())await walk(p);else if(entry.name.endsWith('.html')){let s=await fs.readFile(p,'utf8');if(!s.includes('data-install'))continue;s=s.replace('</head>','<link rel="stylesheet" href="/assets/openaa-ui/install.css"><script defer src="/assets/openaa-ui/install.js"></script></head>');await fs.writeFile(p,s);}}}await walk('.');
