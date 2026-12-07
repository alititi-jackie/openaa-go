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
