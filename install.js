(function () {
  /* Register the pass-through service worker that makes the site installable. */
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw-go.js").catch(function () {});
  }

  var deferredPrompt = null;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  /* Always visible (family rule): the button shows everywhere; a tap either
     opens the native install prompt or an instruction card. Only hidden when
     the site is already installed (standalone mode). */
  function reveal() {
    if (standalone) return;
    var btns = document.querySelectorAll("[data-install]");
    for (var i = 0; i < btns.length; i++) btns[i].hidden = false;
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", reveal);
  } else {
    reveal();
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
  });
  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    var btns = document.querySelectorAll("[data-install]");
    for (var i = 0; i < btns.length; i++) btns[i].hidden = true;
  });

  var hintEl = null;
  function showHint() {
    if (!hintEl) {
      hintEl = document.createElement("div");
      hintEl.className = "install-hint";
      hintEl.hidden = true;
      hintEl.innerHTML =
        '<div class="install-hint-card" role="dialog" aria-label="添加到桌面说明">' +
        '<p class="install-hint-text"></p>' +
        '<button type="button" class="install-hint-close">知道了</button></div>';
      document.body.appendChild(hintEl);
      hintEl.addEventListener("click", function (e) {
        if (e.target === hintEl) hintEl.hidden = true;
      });
      hintEl
        .querySelector(".install-hint-close")
        .addEventListener("click", function () {
          hintEl.hidden = true;
        });
    }
    hintEl.querySelector(".install-hint-text").textContent = isIOS
      ? "在 Safari 里点底部的分享按钮，再选「添加到主屏幕」，桌面上就会多一个 OpenAA Go 图标，点开直达首页。"
      : "当前浏览器没有弹出安装框。可以打开浏览器菜单，选「添加到主屏幕」或「安装应用」，装好后桌面图标点开直达 OpenAA Go 首页。";
    hintEl.hidden = false;
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    var btn = t && t.closest ? t.closest("[data-install]") : null;
    if (!btn) return;
    if (deferredPrompt) {
      var p = deferredPrompt;
      deferredPrompt = null;
      try {
        p.prompt();
        if (p.userChoice) p.userChoice.catch(function () {});
      } catch (err) {
        showHint();
      }
      return;
    }
    showHint();
  });
})();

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
