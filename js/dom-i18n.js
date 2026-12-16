// Translates texts that the page scripts write at runtime (calendar, gallery, forms, payment, confirmation)
// on the language pages (/es/, /fr/ …). Dictionary: /i18n/ui/<lang>.json, built by scripts/js_i18n.py.
(function () {
  var lang = document.documentElement.getAttribute("data-page-lang");
  if (!lang || !window.fetch || !window.MutationObserver) return;
  var X = {}, P = [], loc = document.documentElement.lang || lang, A = ["aria-label", "alt", "title", "placeholder"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function month(n) { var i = MONTHS.indexOf(n); if (i < 0) return n; try { return new Intl.DateTimeFormat(loc, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, i, 15))); } catch (e) { return n; } }
  function tr(s) {
    var k = s.trim(); if (!k || !/[A-Za-z]/.test(k)) return s;
    var v = X[k];
    if (v == null) for (var i = 0; i < P.length; i++) {
      var m = k.match(P[i][0]);
      if (m) { v = P[i][1].replace("{MY}", function () { var j = MONTHS.indexOf(m[1]); try { return new Intl.DateTimeFormat(loc, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(+m[2], j, 15))); } catch (e) { return m[1] + " " + m[2]; } }).replace(/\{(t|M)?(\d)\}/g, function (_, f, n) { var g = m[+n] || ""; return f === "t" ? (X[g] || g) : f === "M" ? month(g) : g; }); break; }
    }
    return v == null ? s : s.replace(k, v);
  }
  function skip(el) { return el.closest && el.closest("script,style,#langPop,.notranslate"); }
  function el(e) {
    if (skip(e)) return;
    for (var i = 0; i < A.length; i++) { var v = e.getAttribute(A[i]); if (v) { var t = tr(v); if (t !== v) e.setAttribute(A[i], t); } }
  }
  function txt(n) { if (n.parentElement && skip(n.parentElement)) return; var t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
  function scan(root) {
    if (root.nodeType === 3) return txt(root);
    if (root.nodeType !== 1) return;
    el(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) n.nodeType === 3 ? txt(n) : el(n);
  }
  fetch("/i18n/ui/" + lang + ".json").then(function (r) { return r.json(); }).then(function (d) {
    X = d.x || {}; P = (d.p || []).map(function (p) { return [new RegExp(p[0]), p[1]]; });
    scan(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "childList") m.addedNodes.forEach(scan);
        else if (m.type === "characterData") txt(m.target);
        else if (m.type === "attributes") el(m.target);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: A });
  }).catch(function () {});
})();
