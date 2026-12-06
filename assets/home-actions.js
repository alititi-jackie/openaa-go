/* OpenAA Go 首页四个悬浮操作按钮组件。仅由首页 index.html 加载。 */
(() => {
  "use strict";
  const style = document.createElement("style");
  style.textContent = `
    .topbar{min-height:0;display:flex;align-items:center;justify-content:flex-end;gap:4px;padding:0 24px;font-size:14px;white-space:nowrap;position:static;z-index:auto}
    .topbar>#sitesWrap,.topbar>#navWrap,.topbar>.top-action{position:fixed;top:10px;z-index:1000}
    .topbar>#installButton{right:24px}
    .topbar>#navWrap{right:68px}
    .topbar>#shareButton{right:112px}
    .topbar>#sitesWrap{right:156px}
    .top-action{width:40px;height:40px;min-height:40px;padding:0;border:0;border-radius:50%;background:transparent;color:#3c4043;cursor:pointer;display:grid;place-items:center}
    .top-action:hover,.top-action:focus-visible{background:var(--soft);outline:none}
    .top-action:disabled{color:#9aa0a6;cursor:default}
    .top-action svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .nav-wrap{position:relative}
    #navMenu{position:absolute;right:0;top:44px;width:max-content;min-width:0;padding:6px;background:#fff;border:1px solid #e4e4e7;border-radius:12px;box-shadow:0 4px 14px rgba(32,33,36,.12);z-index:30;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei","Segoe UI",sans-serif}
    .nav-menu[hidden]{display:none}
    #navMenu a{display:flex;align-items:center;justify-content:flex-start;min-height:38px;padding:0 10px;border-radius:8px;color:#27272a;font-size:13px;line-height:1.4;text-decoration:none;white-space:nowrap}
    #navMenu a:hover,#navMenu a:focus-visible{background:#f4f4f5;outline:none}
    @media(max-width:680px){
      .topbar>#sitesWrap,.topbar>#navWrap,.topbar>.top-action{top:7px}
      .topbar>#installButton{right:16px}
      .topbar>#navWrap{right:56px}
      .topbar>#shareButton{right:96px}
      .topbar>#sitesWrap{right:136px}
      .top-action{width:38px;height:38px;min-height:38px}
      #navMenu{top:41px}
    }
  `;
  document.head.appendChild(style);

  const shareButton=document.getElementById("shareButton");
  const installButton=document.getElementById("installButton");
  const navButton=document.getElementById("navButton");
  const navMenu=document.getElementById("navMenu");
  const sitesButton=document.getElementById("sitesButton");
  const sitesMenu=document.getElementById("sitesMenu");
  if(!shareButton||!installButton||!navButton||!navMenu||!sitesButton||!sitesMenu)return;

  function closeNav(){navMenu.hidden=true;navButton.setAttribute("aria-expanded","false")}
  function closeSites(){sitesMenu.hidden=true;sitesButton.setAttribute("aria-expanded","false")}
  function closeMenus(){closeNav();closeSites()}
  navButton.addEventListener("click",e=>{e.stopPropagation();const open=navMenu.hidden;closeSites();navMenu.hidden=!open;navButton.setAttribute("aria-expanded",open?"true":"false")});
  sitesButton.addEventListener("click",e=>{e.stopPropagation();const open=sitesMenu.hidden;closeNav();sitesMenu.hidden=!open;sitesButton.setAttribute("aria-expanded",open?"true":"false")});
  navMenu.addEventListener("click",e=>e.stopPropagation());
  sitesMenu.addEventListener("click",e=>e.stopPropagation());
  document.addEventListener("click",closeMenus);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenus()});

  async function copyText(value){
    if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(value);return true}catch(_){}}
    const ta=document.createElement("textarea");ta.value=value;ta.setAttribute("readonly","");ta.style.position="fixed";ta.style.top="-9999px";document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand("copy")}catch(_){}ta.remove();return ok;
  }
  shareButton.addEventListener("click",async()=>{
    const data={title:"OpenAA · 美国华人生活入口",text:"搜索网络，也搜索华人生活",url:location.href};
    if(navigator.share){try{await navigator.share(data);return}catch(e){if(e&&e.name==="AbortError")return}}
    const ok=await copyText(location.href);alert(ok?"链接已复制":"当前浏览器不支持分享，请手动复制地址栏链接。");
  });

  let deferredInstallPrompt=null;
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstallPrompt=e});
  window.addEventListener("appinstalled",()=>{deferredInstallPrompt=null;installButton.disabled=true;installButton.title="已安装";installButton.setAttribute("aria-label","已安装")});
  installButton.addEventListener("click",async()=>{
    if(deferredInstallPrompt){const prompt=deferredInstallPrompt;deferredInstallPrompt=null;try{await prompt.prompt();await prompt.userChoice}catch(_){}return}
    if(/iPad|iPhone|iPod/.test(navigator.userAgent)){alert("iPhone / iPad：点浏览器的“分享”按钮，再选择“添加到主屏幕”。");return}
    if(window.matchMedia("(display-mode: standalone)").matches){alert("这个网页已经作为应用打开，无需再次安装。");return}
    alert("浏览器当前没有提供安装弹窗。请用 Chrome 或 Edge 打开此页，在地址栏点击安装图标；如果没有安装图标，打开浏览器菜单，选择“安装此网站”或“创建快捷方式”。");
  });
})();
