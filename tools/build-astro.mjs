import {execFileSync} from 'node:child_process';
import {cpSync, readFileSync, rmSync} from 'node:fs';
import {resolve,join} from 'node:path';

const root=process.cwd();
const dist=resolve(root,'dist');
const project=resolve(root,'astro-go');
const output=resolve(project,'dist');
rmSync(output,{recursive:true,force:true});
execFileSync(process.execPath,[resolve(root,'node_modules/astro/astro.js'),'build'],{
  cwd:project,stdio:'inherit',env:{...process.env,GO_SYNCED_DIST:dist,ASTRO_TELEMETRY_DISABLED:'1'}
});
const routes=JSON.parse(readFileSync(join(project,'routes.json'),'utf8'));
for(const [generated,publicPath] of Object.entries(routes)) cpSync(join(output,generated),join(dist,publicPath));
cpSync(join(project,'src/styles/hub.css'),join(dist,'assets','guide-hub.css'));
cpSync(join(project,'src/styles/guide-article.css'),join(dist,'assets','guide-article.css'));
cpSync(join(project,'src/scripts/hub.js'),join(dist,'assets/guide-hub.js'));
