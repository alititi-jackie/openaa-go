/* Go inner-page shell glue (replaces the retired /install.js).
   Two duties, both delegating to openaa-ui:
   1. Register the Go service worker — the family convention is a one-line
      registration in each site's own shell script (cf. EN ui.js, Number
      install.js); openaa-ui ships the install prompt, not registration.
   2. Bind the header sites menu via OpenAAUI.bindMenu from ui actions.js.
      actions.js is loaded on demand AFTER toast.js has run: actions.js
      replaces window.OpenAAUI with a frozen object, which would break the
      already-attached OpenAAUI.toast, so the toast reference is snapshotted
      first and merged back onto the actions object. */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw-go.js").catch(function () {});
(function () {
  var toast = window.OpenAAUI && window.OpenAAUI.toast;
  var s = document.createElement("script");
  s.src = "/assets/openaa-ui/actions.js";
  s.async = false;
  s.onload = function () {
    if (toast && window.OpenAAUI && !window.OpenAAUI.toast) {
      var merged = {};
      for (var k in window.OpenAAUI) merged[k] = window.OpenAAUI[k];
      merged.toast = toast;
      window.OpenAAUI = merged;
    }
    var btn = document.querySelector("[data-sites-btn]");
    var menu = document.getElementById("sitesMenu");
    if (btn && menu && window.OpenAAUI && window.OpenAAUI.bindMenu) window.OpenAAUI.bindMenu(btn, menu);
  };
  document.head.appendChild(s);
})();
