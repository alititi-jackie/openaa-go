
(function(){
  var button=document.getElementById("share-page");
  if(!button||button.dataset.shareBound==="true") return;
  button.dataset.shareBound="true";
  function show(message){if(window.OpenAAUI&&window.OpenAAUI.toast)window.OpenAAUI.toast(message)}
  function fallback(url){var field=document.createElement("textarea");field.value=url;field.setAttribute("readonly","");field.style.position="fixed";field.style.left="-9999px";document.body.appendChild(field);field.focus();field.select();var copied=false;try{copied=document.execCommand("copy")}catch(error){}field.remove();show(copied?"页面链接已复制":"请复制浏览器地址栏中的链接")}
  async function copy(url){if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(url);show("页面链接已复制");return}catch(error){}}fallback(url)}
  button.addEventListener("click",async function(){var url=window.location.href;if(typeof navigator.share==="function"){try{await navigator.share({title:document.title,url:url});return}catch(error){if(error&&error.name==="AbortError")return}}await copy(url)});
})();
