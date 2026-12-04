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

/* Top navigation progress bar (same spec as openaa.com): clicking a
   same-origin in-site link shows a 3px bar whose inner fill eases to 70%
   over 5s via a pure CSS transition. Static multi-page site: the bar never
   completes or fades out — the old page unloading ends it, and the landing
   page shows nothing. 10s safety timeout; reset on pageshow (bfcache);
   fully disabled under prefers-reduced-motion. */
(function () {
  if (
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }
  var bar = null;
  var inner = null;
  var hideTimer = null;

  function ensureBar() {
    if (bar) return;
    var style = document.createElement("style");
    style.textContent =
      /* The container stays rendered (transparent track, 0-width fill) even
         when idle: flipping display:none->block in the same style change as
         the width would suppress the transition entirely. Idle = invisible. */
      "#openaa-nav-progress{position:fixed;top:0;left:0;width:100%;height:3px;background:transparent;z-index:2147483647;pointer-events:none}" +
      "#openaa-nav-progress .np-inner{height:100%;width:0;background:#2563eb}" +
      "#openaa-nav-progress.on{background:rgba(37,99,235,0.15)}" +
      "#openaa-nav-progress.on .np-inner{width:70%;transition:width 5s cubic-bezier(0.1, 0.6, 0.2, 1)}";
    document.head.appendChild(style);
    bar = document.createElement("div");
    bar.id = "openaa-nav-progress";
    bar.setAttribute("aria-hidden", "true");
    inner = document.createElement("div");
    inner.className = "np-inner";
    bar.appendChild(inner);
    document.body.appendChild(bar);
  }

  function reset() {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    if (bar) bar.classList.remove("on");
  }

  /* Build the bar up front (hidden) so its width:0 starting style is the
     committed, painted state long before any click; creating it in the same
     task as the .on class would make the browser treat 70% as the initial
     value and skip the CSS transition. */
  if (document.body) {
    ensureBar();
  } else {
    document.addEventListener("DOMContentLoaded", ensureBar);
  }

  function start() {
    ensureBar();
    if (bar.classList.contains("on")) {
      bar.classList.remove("on");
      /* Force a reflow so the restart also begins from a committed 0. */
      void inner.offsetWidth;
    }
    bar.classList.add("on");
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(reset, 10000);
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented) return;
    if (e.button !== undefined && e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target;
    var a = t && t.closest ? t.closest("a") : null;
    if (!a) return;
    if (a.target && a.target !== "_self") return;
    if (a.hasAttribute("download")) return;
    var raw = a.getAttribute("href");
    if (!raw) return;
    if (/^(mailto|tel|javascript|data):/i.test(raw)) return;
    var url;
    try {
      url = new URL(a.href, window.location.href);
    } catch (err) {
      return;
    }
    if (url.origin !== window.location.origin) return;
    /* Pure anchors and same-page links do not navigate: no bar. */
    if (
      url.pathname === window.location.pathname &&
      url.search === window.location.search
    ) {
      return;
    }
    start();
  });

  window.addEventListener("pageshow", reset);
})();
