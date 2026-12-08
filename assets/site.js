(function () {
  var KEY = "kt-lang";
  var root = document.documentElement;

  // Language: ?lang= link, then saved choice, then browser language.
  function readSaved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function readParam() {
    var m = /[?&]lang=(en|es)\b/.exec(location.search);
    return m ? m[1] : null;
  }
  function setLang(lang) {
    root.lang = lang;
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.setLang === lang));
    });
    var title = document.querySelector("meta[name='title-" + lang + "']");
    if (title) document.title = title.content;
  }
  setLang(readParam() || readSaved() || ((navigator.language || "en").toLowerCase().indexOf("es") === 0 ? "es" : "en"));

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-set-lang]");
    if (b) setLang(b.dataset.setLang);
  });

  // Mobile menu.
  var menuBtn = document.querySelector(".menu-btn");
  var menu = menuBtn && document.getElementById(menuBtn.getAttribute("aria-controls"));
  function setMenu(open) {
    if (!menu) return;
    menuBtn.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
  }
  if (menu) {
    menuBtn.addEventListener("click", function () { setMenu(menu.hidden); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  }

  // Dropdowns (<details class="nav-menu">): one open at a time, close outside or on Esc.
  var menus = document.querySelectorAll("details.nav-menu");
  menus.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) menus.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
  document.addEventListener("click", function (e) {
    menus.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; });
    var link = e.target.closest("details.nav-menu .menu-panel a");
    if (link) link.closest("details").open = false;
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    menus.forEach(function (d) {
      if (d.open) { d.open = false; d.querySelector("summary").focus(); }
    });
    if (menu && !menu.hidden) { setMenu(false); menuBtn.focus(); }
  });

  // Copy buttons.
  var snackbar = document.querySelector(".snackbar");
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-copy]");
    if (!btn || !navigator.clipboard) return;
    navigator.clipboard.writeText(btn.dataset.copy).then(function () {
      if (!snackbar) return;
      snackbar.classList.add("show");
      clearTimeout(snackbar._t);
      snackbar._t = setTimeout(function () { snackbar.classList.remove("show"); }, 2200);
    }, function () {});
  });

  // Back to top.
  var toTop = document.querySelector(".to-top");
  if (toTop) {
    var onScroll = function () { toTop.classList.toggle("show", window.scrollY > 800); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Table of contents: collapsed below 1024 px, current section marked.
  var wide = window.matchMedia("(min-width: 1024px)");
  document.querySelectorAll("details.toc").forEach(function (toc) {
    var syncToc = function () { toc.open = wide.matches; };
    syncToc();
    if (wide.addEventListener) wide.addEventListener("change", syncToc);
    toc.addEventListener("click", function (e) { if (e.target.closest("a") && !wide.matches) toc.open = false; });
    var links = toc.querySelectorAll("a[href^='#']");
    var targets = [];
    links.forEach(function (a) {
      var t = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (t) targets.push({ el: t, a: a });
    });
    if (!targets.length || !("IntersectionObserver" in window)) return;
    var mark = function (a) { links.forEach(function (l) { l.removeAttribute("aria-current"); }); a.setAttribute("aria-current", "true"); };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        for (var i = 0; i < targets.length; i++) if (targets[i].el === en.target) mark(targets[i].a);
      });
    }, { rootMargin: "-140px 0px -65% 0px" });
    targets.forEach(function (t) { io.observe(t.el); });
    mark(targets[0].a);
  });

  // OS tabs inside guides.
  document.querySelectorAll(".os-tabs").forEach(function (box) {
    var tabs = box.querySelectorAll("[role='tab']");
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        var next = tabs[(i + d + tabs.length) % tabs.length];
        select(next); next.focus();
      });
    });
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    var pre = box.querySelector("[role='tab'][data-os='" + (mac ? "mac" : "windows") + "']");
    select(pre || tabs[0]);
  });

  // YouTube: shown only when data-yt holds an ID; loads YouTube only on click.
  document.querySelectorAll("[data-yt]").forEach(function (box) {
    var id = box.dataset.yt;
    if (!id) return;
    box.hidden = false;
    var link = box.querySelector("a.video");
    if (!link) return;
    link.href = "https://www.youtube.com/watch?v=" + id;
    link.addEventListener("click", function (e) {
      e.preventDefault();
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
      f.title = link.getAttribute("aria-label") || "Video";
      f.allow = "autoplay; encrypted-media; picture-in-picture";
      f.allowFullscreen = true;
      var frame = document.createElement("div");
      frame.className = "video";
      frame.appendChild(f);
      link.replaceWith(frame);
    });
  });

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
})();
