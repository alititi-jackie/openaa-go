if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw-go.js").catch(()=>{});
  /* OpenAA 家族站点下拉菜单 */
  var sitesBtn = document.querySelector("[data-sites-btn]");
  var sitesMenu = document.getElementById("sitesMenu");
  if (sitesBtn && sitesMenu) {
    var closeSites = function () {
      sitesMenu.hidden = true;
      sitesBtn.setAttribute("aria-expanded", "false");
    };
    sitesBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = sitesMenu.hidden;
      sitesMenu.hidden = !open;
      sitesBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", function (e) {
      if (!sitesMenu.hidden && !sitesMenu.contains(e.target)) closeSites();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeSites();
    });
    sitesMenu.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeSites();
    });
  }

