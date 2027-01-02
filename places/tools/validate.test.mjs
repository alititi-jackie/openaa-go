import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readPlaces, validateData, placeUrl} from './data.mjs';
import {validateOutput} from './validate.mjs';

const {states, curated} = readPlaces('places');
const mutate = fn => {const s=structuredClone(states), p=structuredClone(curated);fn(s,p);return ()=>validateData(s,p)};
test('actual source passes; malformed source fails before generation', () => {
  validateData(states,curated);
  assert.throws(mutate((s,p)=>p.push({...p[0]})), /重复 地名 ID/);
  assert.throws(mutate((s,p)=>p.push({...p[0],id:'test-copy'})), /重复 地名 URL/);
  assert.throws(mutate((s,p)=>p[0].stateCode='XX'), /无效所属州/);
  assert.throws(mutate((s,p)=>p[0].latitude=91), /无效纬度/);
  assert.throws(mutate((s,p)=>p[0].slug='../bad'), /无效 slug/);
  assert.throws(mutate((s,p)=>p[0].zipCodes=['abcd']), /无效 ZIP/);
  assert.throws(mutate((s,p)=>s.pop()), /50 州和 DC/);
  assert.doesNotThrow(mutate((s,p)=>{delete p[0].aliases;delete p[0].zipCodes;}));
});
const read = p=>readFileSync(p,'utf8');
const editJson = (p,fn)=>{const data=JSON.parse(read(p));fn(data);writeFileSync(p,JSON.stringify(data));};
function corrupt(fn, match) {
  const dir=mkdtempSync(join(tmpdir(),'go-places-test-'));
  try {
    for (const f of ['places','sitemap.xml','search-index.json']) cpSync(join('dist',f),join(dir,f),{recursive:true});
    fn(dir);
    assert.throws(()=>validateOutput(dir),match);
  } finally {rmSync(dir,{recursive:true,force:true});}
}
test('actual build passes; faulty generated artifacts are rejected', () => {
  validateOutput('dist');
  corrupt(d=>editJson(join(d,'places/search-index.json'),a=>a.pop()),/缺少/);
  corrupt(d=>editJson(join(d,'places/search-index.json'),a=>a.push({...a[0]})),/重复 URL/);
  corrupt(d=>editJson(join(d,'places/search-index.json'),a=>a[0].url='/places/does-not-exist/'),/缺少|无效/);
  corrupt(d=>editJson(join(d,'search-index.json'),a=>a.splice(a.findIndex(x=>x.url.includes('/places/')),1)),/全站地名索引 缺少/);
  corrupt(d=>{
    const f=join(d,placeUrl(curated[0]).slice(1),'index.html');
    writeFileSync(f,read(f).replace(/rel="canonical" href="[^"]+"/,'rel="canonical" href="https://go.openaa.com/places/"'));
  },/canonical 错误或重复/);
  corrupt(d=>{
    const f=join(d,'sitemap.xml');
    writeFileSync(f,read(f).replace(/<url>\s*<loc>https:\/\/go\.openaa\.com\/places\/<\/loc>[\s\S]*?<\/url>/,''));
  },/sitemap 缺少/);
});
