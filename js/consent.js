/* Privacy choices for yourlondonstay.com (UK PECR and UK GDPR).
 *
 * - "stats": our own cookie-free website statistics (js/site-2.js), used only to count visits and improve the site.
 *   They run by default under the PECR exemption for statistical purposes (reg. 6 as amended by the Data (Use and
 *   Access) Act 2025). Visitors can object at any time ("Reject all" or Privacy settings), and a Global Privacy Control
 *   signal counts as an objection until the visitor makes their own choice here.
 * - "detail": optional visit details (the steps of one visit and the exact dates looked at), shown to the owner in
 *   /admin. Off unless the visitor opts in ("Accept all" or the switch in Privacy settings).
 * - "maps": the Google Maps embed, which lets Google set cookies. Loads only with consent: "Accept all",
 *   the switch in Privacy settings, or the "Show the map" button.
 *
 * The choice is kept in localStorage "yls_consent" for 12 months (strictly necessary to remember it).
 * Load this file in <head> without defer, before js/site-2.js.
 */
(function () {
  "use strict";
  var KEY = "yls_consent", VERSION = 2, TTL = 365 * 864e5;
  var gpc = false;
  try { gpc = navigator.globalPrivacyControl === true; } catch (e) {}

  function load() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || "null");
      if (c && c.v === VERSION && typeof c.at === "number" && Date.now() - c.at < TTL) return c;
    } catch (e) {}
    return null;
  }
  var state = load(), listeners = [], banner = null, dialog = null, padBefore = null;

  // stats: true / false = the visitor's own choice, null = not chosen (default applies)
  function save(stats, detail, maps) {
    var s = stats === true || stats === false ? stats : null;
    state = { v: VERSION, at: Date.now(), stats: s, detail: !!detail && s !== false, maps: !!maps };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    removeBanner();
    applyMaps();
    var now = api.get();
    listeners.forEach(function (f) { try { f(now); } catch (e) {} });
  }

  var api = window.ylsConsent = {
    // Statistics: on unless the visitor objected (their own choice wins over a browser GPC signal).
    stats: function () { return state && typeof state.stats === "boolean" ? state.stats : !gpc; },
    // Visit details: only with the visitor's opt-in.
    detail: function () { return api.stats() && !!(state && state.detail); },
    maps: function () { return !!(state && state.maps); },
    decided: function () { return !!state; },
    get: function () { return { stats: api.stats(), detail: api.detail(), maps: api.maps(), decided: !!state, gpc: gpc }; },
    acceptAll: function () { save(true, true, true); },
    rejectAll: function () { save(false, false, false); },
    set: function (o) { save(o && o.stats, o && o.detail, o && o.maps); },
    open: function () { openDialog(); },
    onChange: function (f) { if (typeof f === "function") listeners.push(f); }
  };

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function link(href, text) { return el("a", { href: href }, text); }

  /* ---------- Banner (first visit, until a choice is made) ---------- */
  function padForBanner() {
    // WCAG 2.4.11: keep focused elements from scrolling under the fixed banner
    if (!banner) return;
    document.documentElement.style.scrollPaddingBottom = (banner.offsetHeight + 24) + "px";
  }
  function showBanner() {
    if (banner || state) return;
    banner = el("section", { "class": "yls-cb", "aria-labelledby": "ylsCbH" });
    banner.appendChild(el("h2", { id: "ylsCbH" }, "Your privacy choices"));
    var p = el("p");
    p.appendChild(document.createTextNode("We count visits with our own statistics, without cookies, and use nothing for advertising. If you choose “Accept all”, we can also see the steps of your visit (not who you are), and Google Maps can load, which sets Google cookies. You can turn statistics off at any time in Privacy settings. "));
    p.appendChild(link("/cookies/", "Cookie Policy"));
    banner.appendChild(p);
    var row = el("div", { "class": "yls-cb__row" });
    var a = el("button", { type: "button", "class": "yls-b" }, "Accept all");
    var r = el("button", { type: "button", "class": "yls-b" }, "Reject all");
    var s = el("button", { type: "button", "class": "yls-l" }, "Settings");
    a.addEventListener("click", api.acceptAll);
    r.addEventListener("click", api.rejectAll);
    s.addEventListener("click", function () { openDialog(); });
    row.appendChild(a); row.appendChild(r); row.appendChild(s);
    banner.appendChild(row);
    document.body.appendChild(banner);
    padBefore = document.documentElement.style.scrollPaddingBottom;
    padForBanner();
    window.addEventListener("resize", padForBanner);
  }
  function removeBanner() {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    if (banner) { document.documentElement.style.scrollPaddingBottom = padBefore || ""; window.removeEventListener("resize", padForBanner); }
    banner = null;
  }

  /* ---------- Settings dialog ---------- */
  function option(id, label, help, checked, disabled) {
    var d = el("div", { "class": "opt" });
    var i = el("input", { type: "checkbox", id: id, "aria-describedby": id + "H" });
    i.checked = !!checked; if (disabled) i.disabled = true;
    d.appendChild(i);
    d.appendChild(el("label", { "for": id }, label));
    d.appendChild(el("p", { id: id + "H" }, help));
    return d;
  }
  function openDialog() {
    var opener = document.activeElement;
    if (typeof window.HTMLDialogElement !== "function") { // very old browsers: simple fallback
      if (window.confirm("Allow statistics, visit details and Google Maps on this website? Choose Cancel to turn them all off.")) api.acceptAll(); else api.rejectAll();
      return;
    }
    if (dialog && dialog.parentNode) dialog.parentNode.removeChild(dialog);
    dialog = el("dialog", { "class": "yls-cd", "aria-labelledby": "ylsCdH" });
    var f = el("form", { method: "dialog" });
    f.appendChild(el("h2", { id: "ylsCdH" }, "Privacy settings"));
    var intro = el("p");
    intro.appendChild(document.createTextNode("Choose what this website may use. More detail in our "));
    intro.appendChild(link("/cookies/", "Cookie Policy"));
    intro.appendChild(document.createTextNode(" and "));
    intro.appendChild(link("/privacy/", "Privacy Notice"));
    intro.appendChild(document.createTextNode("."));
    f.appendChild(intro);
    if (gpc && !(state && typeof state.stats === "boolean")) f.appendChild(el("p", null, "Your browser sends a Global Privacy Control signal, so statistics are off unless you switch them on here."));
    var fs = el("fieldset");
    fs.appendChild(el("legend", { "class": "sr-only" }, "Choices"));
    fs.appendChild(option("ylsOptNec", "Strictly necessary", "Remembers these choices and keeps bookings and forms working. Always on.", true, true));
    fs.appendChild(option("ylsOptStats", "Website statistics (no cookies)", "Counts of pages and sections viewed, clicks, approximate location (city) and device type, kept for 14 months. Never used for advertising.", api.stats(), false));
    fs.appendChild(option("ylsOptDetail", "Visit details (optional)", "Lets us see the steps of your visit, such as pages, clicks and the dates you look at, to find and fix problems. We cannot see who you are. Off unless you switch it on.", api.detail(), false));
    fs.appendChild(option("ylsOptMaps", "Google Maps", "Shows the interactive map of the area. Google receives your IP address and may set cookies.", api.maps(), false));
    f.appendChild(fs);
    var row = el("div", { "class": "yls-cb__row" });
    row.appendChild(el("button", { type: "submit", value: "save", "class": "yls-b" }, "Save my choices"));
    row.appendChild(el("button", { type: "submit", value: "all", "class": "yls-l" }, "Accept all"));
    row.appendChild(el("button", { type: "submit", value: "none", "class": "yls-l" }, "Reject all"));
    f.appendChild(row);
    dialog.appendChild(f);
    document.body.appendChild(dialog);
    var st = document.getElementById("ylsOptStats"), dt = document.getElementById("ylsOptDetail");
    st.addEventListener("change", function () { if (!st.checked) dt.checked = false; });
    dt.addEventListener("change", function () { if (dt.checked) st.checked = true; });
    dialog.addEventListener("close", function () {
      var v = dialog.returnValue;
      if (v === "all") api.acceptAll();
      else if (v === "none") api.rejectAll();
      else if (v === "save") save(st.checked, dt.checked, document.getElementById("ylsOptMaps").checked);
      if (dialog && dialog.parentNode) dialog.parentNode.removeChild(dialog);
      dialog = null;
      if (opener && opener.focus && document.contains(opener)) opener.focus();
    });
    dialog.showModal();
  }

  /* ---------- Google Maps: click-to-load ---------- */
  function placeholder(box) {
    var p = el("div", { "class": "yls-map", "data-map-placeholder": "" });
    p.appendChild(el("p", null, "The interactive map is provided by Google Maps. Loading it sends your IP address to Google and lets Google set cookies."));
    var b = el("button", { type: "button" }, "Show the map");
    b.addEventListener("click", function () {
      // Consent to the map only: statistics and visit-detail choices stay as they were.
      save(state ? state.stats : null, state ? state.detail : false, true);
      var fr = box.querySelector("iframe"); if (fr) fr.focus();
    });
    p.appendChild(b);
    var small = el("p");
    var out = link(box.getAttribute("data-map-link") || "https://www.google.com/maps", "Open the map on Google Maps");
    out.setAttribute("target", "_blank"); out.setAttribute("rel", "noopener");
    small.appendChild(out);
    small.appendChild(el("span", { "class": "sr-only" }, " (opens in a new tab)"));
    p.appendChild(small);
    return p;
  }
  function applyMaps() {
    var boxes = document.querySelectorAll("[data-consent-map]");
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i], frame = box.querySelector("iframe"), ph = box.querySelector("[data-map-placeholder]");
      if (api.maps()) {
        if (ph) box.removeChild(ph);
        if (!frame) {
          // Only the site's address is sent to Google as the referrer, never the page's query string.
          frame = el("iframe", { src: box.getAttribute("data-src"), title: box.getAttribute("data-title") || "Map", loading: "lazy", referrerpolicy: "strict-origin-when-cross-origin", allowfullscreen: "" });
          box.insertBefore(frame, box.firstChild);
        }
      } else {
        if (frame) box.removeChild(frame);
        if (!ph) box.insertBefore(placeholder(box), box.firstChild);
      }
    }
  }

  function init() {
    applyMaps();
    if (!state) showBanner();
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest && e.target.closest("[data-consent-open]");
      if (t) { e.preventDefault(); openDialog(); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
