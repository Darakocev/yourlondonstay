// Replaces inline on* attributes so the CSP can forbid inline scripts.
(function () {
  function hide(img) { var f = img.closest("figure"); if (f) f.style.display = "none"; }
  // Image errors don't bubble, so listen in the capture phase.
  document.addEventListener("error", function (e) {
    var t = e.target; if (t && t.tagName === "IMG" && t.hasAttribute("data-hide-fig")) hide(t);
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#rvMore"); if (!b) return;
    var g = document.getElementById("rvAirbnb"); if (g) g.classList.remove("is-collapsed");
    b.parentNode.remove();
  });
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("img[data-hide-fig]").forEach(function (i) { if (i.complete && !i.naturalWidth) hide(i); });
  });
})();
