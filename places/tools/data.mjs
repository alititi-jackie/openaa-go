// Shared source validation and URL rules for the places generator and verifier.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const slugOf = en => en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const stateSlug = s => s.usps === 'DC' ? 'district-of-columbia' : slugOf(s.englishName);
export const stateUrl = s => '/places/states/' + stateSlug(s) + '/';
export const placeUrl = p => '/places/us/' + p.stateCode.toLowerCase() + '/' + p.slug + '/';
const stateCodes = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const types = new Set(['city','town','township','borough','neighborhood','nickname']);
const validText = v => typeof v === 'string' && v.trim().length > 0;
const unique = (set, v, label) => {
  assert(!set.has(v), '重复 ' + label + ': ' + v);
  set.add(v);
};
const stringList = (v, label) => assert(Array.isArray(v) && v.every(validText), label + ' 必须为非空字符串数组（允许空数组）');

export function validateData(states, curated) {
  assert(Array.isArray(states) && Array.isArray(curated), '地名数据必须是数组');
  const ids = new Set(), codes = new Set(), urls = new Set();
  const common = p => {
    assert(p && typeof p === 'object', '记录格式错误');
    assert(validText(p.id) && validText(p.englishName), '缺 id 或英文名称');
    unique(ids, p.id, '地名 ID');
    assert(typeof p.chineseName === 'string', p.id + ' 缺中文名称字段');
    stringList(p.aliases ?? [], p.id + ' aliases');
    assert(Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90, p.id + ' 无效纬度');
    assert(Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180, p.id + ' 无效经度');
  };
  for (const s of states) {
    common(s);
    assert(stateCodes.has(s.usps), s.id + ' 无效州代码');
    unique(codes, s.usps, '州代码');
    assert(validText(s.chineseName) && validText(s.capitalEn) && validText(s.capitalZh), s.id + ' 缺州名或首府');
    assert(stateSlug(s), s.id + ' 无效州路径');
    unique(urls, stateUrl(s), '地名 URL');
  }
  assert.equal(codes.size, stateCodes.size, '必须包含 50 州和 DC');
  for (const p of curated) {
    common(p);
    assert(codes.has(p.stateCode), p.id + ' 无效所属州');
    assert(typeof p.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug), p.id + ' 无效 slug');
    assert(types.has(p.geoType), p.id + ' 无效地理类型');
    assert(p.zipCodes == null || (Array.isArray(p.zipCodes) && p.zipCodes.every(z => typeof z === 'string' && /^\d{5}$/.test(z))), p.id + ' 无效 ZIP');
    unique(urls, placeUrl(p), '地名 URL');
  }
}

export function readPlaces(root) {
  const read = name => JSON.parse(readFileSync(join(root, 'data', name), 'utf8'));
  const states = read('geo-states.json'), curated = read('places-curated.json');
  validateData(states, curated);
  // Optional lists are normalized once, so page rendering and index generation agree.
  for (const p of [...states, ...curated]) p.aliases ??= [];
  return {states, curated};
}
