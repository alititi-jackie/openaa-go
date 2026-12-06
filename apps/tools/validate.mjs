#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
const root=process.cwd(), appsRoot=path.join(root,"apps");
const data=JSON.parse(fs.readFileSync(path.join(appsRoot,"data/apps.json"),"utf8"));
const fail=message=>{console.error("FAIL: "+message);process.exitCode=1};
if(!Array.isArray(data.apps)||!Array.isArray(data.categories)||!data.apps.length)fail("App data or categories are missing.");
const slugs=new Set(), ids=new Set();
for(const app of data.apps||[]){
 if(!/^[a-z0-9-]+$/.test(app.slug||""))fail("Invalid slug: "+app.slug);
 if(slugs.has(app.slug))fail("Duplicate app slug: "+app.slug);slugs.add(app.slug);
 for(const field of ["name","nameEn","category","aliases","description","official"])if(!app[field])fail("Missing "+field+" for "+app.slug);
 if(!data.categories.some(c=>c.id===app.category))fail("Unknown category for "+app.slug);
 if(!/^https:\/\//.test(app.official))fail("Official URL must use HTTPS: "+app.slug);
}
for(const c of data.categories||[]){if(ids.has(c.id))fail("Duplicate category: "+c.id);ids.add(c.id);if(!data.apps.some(a=>a.category===c.id))fail("Empty category: "+c.id)}
const expected=2+data.categories.length+data.apps.length;
let count=0;
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);if(entry.isDirectory()){if(!["assets","data","tools"].includes(entry.name)||dir!==appsRoot)walk(full)}else if(entry.isFile()&&entry.name==="index.html"){const html=fs.readFileSync(full,"utf8");const matches=[...html.matchAll(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/gi)];if(matches.length!==1)fail("Expected exactly one canonical in "+path.relative(root,full));if(!html.includes('href="/apps/assets/apps.css"')||!html.includes('src="/apps/assets/apps.js"'))fail("Missing app assets in "+path.relative(root,full));count++}}}
walk(appsRoot);
if(count!==expected)fail("Expected "+expected+" generated pages, found "+count);
if(!process.exitCode)console.log("Validated "+data.apps.length+" apps, "+data.categories.length+" categories and "+count+" static pages.");
