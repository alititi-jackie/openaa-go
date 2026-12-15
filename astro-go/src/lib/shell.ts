import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const directory = process.env.GO_SYNCED_DIST;
if (!directory) throw new Error('Run the repository build to synchronize pinned openaa-ui first');
// Build-time generator synced from openaa-ui 0.23.1 into the dist tree.
// @ts-ignore
const shell = await import(resolve(directory!, 'tools/openaa-ui/shell.mjs'));
export const sections: {id:string;href:string;label:string;order:number|null}[] =
  JSON.parse(readFileSync(resolve(directory!, 'tools/sections.json'), 'utf8'));
const site = {siteId:'go', siteName:'Go搜索', uiBase:'/assets/openaa-ui/', logo:'/logo.png'};
export function renderHeader(section:string, label:string) {
  return shell.renderHeader({...site, label, home:section});
}
export function renderFooter() {
  return shell.renderFooter({...site,
    description:'美国华人生活入口，网址导航与生活指南一站直达'});
}
export function renderSitenav(current:string) {
  return shell.renderSitenav(sections.filter(s=>s.order)
    .sort((a,b)=>a.order!-b.order!)
    .map(s=>({label:s.label, href:s.href, current:s.id===current})));
}
