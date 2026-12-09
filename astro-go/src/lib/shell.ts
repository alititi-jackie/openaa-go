import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { load } from 'cheerio';

const directory = process.env.GO_SYNCED_DIST;
if (!directory) throw new Error('Run the repository build to synchronize pinned openaa-ui first');
const read = (file: string) => readFileSync(resolve(directory!, file), 'utf8');
const sites: {id:string;url:string;label:string}[] = JSON.parse(read('tools/sites.json'));
export const sections: {id:string;href:string;label:string;order:number|null}[] = JSON.parse(read('tools/sections.json'));
function familyLinks(currentClass: string) {
  const $ = load('<nav></nav>',null,false);
  for (const site of sites) {
    const link = $('<a>').attr('href',site.url).text(site.label);
    if (site.id === 'go') link.addClass(currentClass).attr('aria-current','page');
    else link.attr({target:'_blank',rel:'noopener noreferrer'});
    $('nav').append(link);
  }
  return $('nav').html()!;
}
export function renderHeader(section:string,label:string) {
  const $ = load(read('tools/header.tpl'),null,false);
  $('.oa-brand').attr('href',section);
  $('.oa-brand small').text(label);
  $('#sitesMenu').html(familyLinks('sites-self'));
  $('[data-sites-btn]').html(read('assets/openaa-ui/grid.svg'));
  $('#share-page').html(read('assets/openaa-ui/share.svg'));
  return $.html();
}
export function renderFooter() {
  const $ = load(read('tools/footer.tpl'),null,false);
  $('nav').first().html('<a href="/about/">关于本站</a><a href="/privacy/">隐私政策</a><a href="/feedback/?site=go">联系与反馈</a><button type="button" class="uft-install" data-install hidden>添加到桌面</button>');
  $('nav').last().html(familyLinks('uft-self-link'));
  $('p').text('© '+new Date().getUTCFullYear()+' OpenAA · Go导航 · 美国华人生活入口，网址导航与生活指南一站直达');
  return $.html();
}
