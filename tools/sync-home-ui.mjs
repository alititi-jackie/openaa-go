import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
const revision='e191abc472bb7d1d46091f80f68c578b76dac822';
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
 const svg=(await get('icons/'+name+'.svg')).toString().trim();
 await fs.writeFile('assets/openaa-ui/'+name+'.svg',svg);
 const re=new RegExp('(<button[^>]*id="'+id+'"[^>]*>)<svg[\\s\\S]*?<\\/svg>');if(!re.test(html))throw Error('Missing '+id);html=html.replace(re,(_,a)=>a+svg);
}
await fs.writeFile('index.html',html);
console.log('Go home shared UI synced: '+revision);

await fs.writeFile('tools/sites.json',JSON.stringify(sites));
let css='';
for(const file of ['tokens.css','layout.css','header.css','footer.css','navigation.css','controls.css','content.css','feedback.css']) css+=(await get(file)).toString()+'\n';
await fs.writeFile('openaa-ui-inner.css',css);
let install=(await get('scripts/install.js')).toString();

await fs.writeFile('assets/openaa-ui/install.js',install);
await fs.writeFile('assets/openaa-ui/install.css',await get('install.css'));
for(const name of ['floating-navigation.css','floating-navigation.js','progress.css','progress.js','toast.js','subnav.css','progress-reading.css','progress-reading.js'])await fs.writeFile('assets/openaa-ui/'+name,await get(name));

let nf=(await get('templates/404.html')).toString().replaceAll('{{SITE_NAME}}','OpenAA Go');
nf=nf.replace('<a class="oa-404-btn" href="https://go.openaa.com/" target="_blank" rel="noopener">GO 首页</a>','<a class="oa-404-btn" href="/">GO 首页</a>');
await fs.writeFile('404.html',nf);

for(const path of ['templates/header.html','templates/footer.html','themes/go-home.css','themes/theme.css','themes/theme.js','themes/config.json']){
 const dest=path.startsWith('templates/')?'tools/'+path.split('/')[1].replace('.html','.tpl'):'assets/openaa-ui/'+path.split('/')[1];
 await fs.writeFile(dest,await get(path));
}
await fs.writeFile('assets/openaa-ui/config.js','window.OpenAAThemeConfig='+JSON.stringify(JSON.parse(await fs.readFile('assets/openaa-ui/config.json','utf8')))+';');
