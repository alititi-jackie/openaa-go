/* OpenAA Go 首页两个悬浮操作按钮组件。仅由首页 index.html 加载。 */
(() => {
  "use strict";
  const style = document.createElement("style");
  style.textContent = `
    .topbar{min-height:0;display:flex;align-items:center;justify-content:flex-end;gap:4px;padding:0 24px;font-size:14px;white-space:nowrap;position:static;z-index:auto}
    .topbar>#sitesWrap,.topbar>.top-action{position:fixed;top:10px;z-index:1000}
    .topbar>#shareButton{right:24px}
    .topbar>#sitesWrap{right:68px}
    .top-action{width:40px;height:40px;min-height:40px;padding:0;border:0;border-radius:50%;background:transparent;color:#3c4043;cursor:pointer;display:grid;place-items:center}
    .top-action:hover,.top-action:focus-visible{background:var(--soft);outline:none}
    .top-action:disabled{color:#9aa0a6;cursor:default}
    .top-action svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .nav-wrap{position:relative}
    .nav-menu[hidden]{display:none}
    @media(max-width:680px){
      .topbar>#sitesWrap,.topbar>.top-action{top:7px}
      .topbar>#shareButton{right:16px}
      .topbar>#sitesWrap{right:56px}
      .top-action{width:38px;height:38px;min-height:38px}
    }
  `;
  document.head.appendChild(style);

  const shareButton=document.getElementById("shareButton");
  const sitesButton=document.getElementById("sitesButton");
  const sitesMenu=document.getElementById("sitesMenu");
  if(!shareButton||!sitesButton||!sitesMenu)return;

  window.OpenAAUI.bindMenu(sitesButton,sitesMenu);
  shareButton.addEventListener("click",()=>window.OpenAAUI.share({title:"OpenAA · 美国华人生活入口",text:"搜索网络，也搜索华人生活",url:location.href},ok=>{const m=ok?"链接已复制":"当前浏览器不支持分享，请手动复制地址栏链接。";if(window.OpenAAUI&&OpenAAUI.toast)OpenAAUI.toast(m);else alert(m)}));

})();
