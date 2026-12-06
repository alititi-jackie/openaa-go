(function(){
"use strict";
var dataPromise=fetch("/apps/data/apps.json").then(function(r){if(!r.ok)throw new Error("data");return r.json()}).catch(function(){return {apps:[],categories:[]}});
var isAndroid=/Android/i.test(navigator.userAgent);
var isApple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
var storageKey="openaa-app-store";
var saved="";try{saved=localStorage.getItem(storageKey)||""}catch(e){}
var platform=saved==="apple"||saved==="android"?saved:(isAndroid?"android":"apple");
function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function appleSearch(q){return "https://apps.apple.com/us/search?term="+encodeURIComponent(q)}
function playSearch(q){return "https://play.google.com/store/search?q="+encodeURIComponent(q)+"&c=apps"}
function appleUrl(a){return a.appleId?"https://apps.apple.com/us/app/id"+a.appleId:appleSearch(a.nameEn)}
function playUrl(a){return a.androidPackage?"https://play.google.com/store/apps/details?id="+a.androidPackage:playSearch(a.nameEn)}
function setPlatform(next){platform=next;try{localStorage.setItem(storageKey,next)}catch(e){}document.querySelectorAll("[data-platform]").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.platform===platform))});document.querySelectorAll("[data-store-link]").forEach(function(a){var active=a.dataset.storeLink===platform;a.hidden=!active;a.href=active?(platform==="apple"?a.dataset.apple:a.dataset.android):"#";});}
document.querySelectorAll("[data-platform]").forEach(function(b){b.addEventListener("click",function(){setPlatform(b.dataset.platform)})});
dataPromise.then(function(data){
var apps=data.apps||[];
var input=document.getElementById("app-search"),results=document.getElementById("search-results"),meta=document.getElementById("search-meta"),clear=document.getElementById("clear-search");
function normalize(s){return String(s||"").toLowerCase().normalize("NFKC").replace(/[\s\-_.,，。/]+/g,"")}
function render(list,q){
 if(!results)return;
 var html=list.slice(0,12).map(function(a){return '<a class="app-card" href="/apps/'+encodeURIComponent(a.slug)+'/"><span class="app-icon">'+esc((a.nameEn||a.name).slice(0,1).toUpperCase())+'</span><span class="app-card-copy"><strong>'+esc(a.name)+'</strong><span class="app-en">'+esc(a.nameEn)+'</span><span class="app-desc">'+esc(a.description)+'</span></span><span class="card-arrow">›</span></a>'}).join("");
 if(!list.length){html='<div class="search-fallback">没有找到匹配的 App。你可以直接到当前选择的应用商店搜索“'+esc(q)+'”：<br><a href="'+(platform==="apple"?appleSearch(q):playSearch(q))+'" target="_blank" rel="noopener">在 '+(platform==="apple"?"Apple App Store":"Google Play")+' 搜索“'+esc(q)+'” ↗</a></div>'}
 else if(q){html+='<div class="search-fallback">没有找到想要的？<a href="'+(platform==="apple"?appleSearch(q):playSearch(q))+'" target="_blank" rel="noopener">去当前商店搜索“'+esc(q)+'” ↗</a></div>'}
 results.innerHTML=html;results.classList.add("open");meta.textContent=list.length?"找到 "+list.length+" 个相关应用":"暂未找到匹配结果";
}
if(input&&results){
 var params=new URLSearchParams(location.search),initial=params.get("q")||"";if(initial)input.value=initial;
 input.addEventListener("input",function(){var q=input.value.trim();clear.hidden=!q;if(!q){results.classList.remove("open");meta.textContent="支持中文、英文、拼音、简称和关键词搜索";return}
 var needle=normalize(q);var matches=apps.map(function(a){var fields=[a.name,a.nameEn,a.aliases,a.description,a.categoryLabel,a.slug].join(" ");var hay=normalize(fields);var score=hay===needle?100:hay.startsWith(needle)?50:hay.indexOf(needle)>=0?25:0;return {app:a,score:score}}).filter(function(x){return x.score>0}).sort(function(a,b){return b.score-a.score}).map(function(x){return x.app});
 render(matches,q);
 });
 clear.addEventListener("click",function(){input.value="";clear.hidden=true;results.classList.remove("open");meta.textContent="支持中文、英文、拼音、简称和关键词搜索";input.focus()});
 if(initial){input.dispatchEvent(new Event("input"))}
 document.addEventListener("click",function(e){if(!e.target.closest(".search-panel"))results.classList.remove("open")});
}
var path=location.pathname.replace(/\/+$/,"").split("/").pop();
var detail=apps.find(function(a){return a.slug===path});
if(detail){document.querySelectorAll('[data-store-link="apple"]').forEach(function(a){a.dataset.apple=appleUrl(detail)});document.querySelectorAll('[data-store-link="android"]').forEach(function(a){a.dataset.android=playUrl(detail)});setPlatform(platform)}
});
setPlatform(platform);
var siteBtn=document.querySelector("[data-sites-btn]"),menu=document.getElementById("sitesMenu");
if(siteBtn&&menu){siteBtn.addEventListener("click",function(){var open=menu.hidden;menu.hidden=!open;siteBtn.setAttribute("aria-expanded",String(open))});document.addEventListener("click",function(e){if(!e.target.closest(".sites-wrap")){menu.hidden=true;siteBtn.setAttribute("aria-expanded","false")}})}
var share=document.querySelector("[data-share]");if(share){share.addEventListener("click",function(){var url=location.href;if(navigator.share){navigator.share({title:document.title,url:url}).catch(function(){});return}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){toast("页面链接已复制")}).catch(function(){})}else{toast("请复制浏览器地址栏中的链接")}})}
function toast(s){var el=document.getElementById("toast");if(!el)return;el.textContent=s;el.classList.add("show");setTimeout(function(){el.classList.remove("show")},2200)}
})();