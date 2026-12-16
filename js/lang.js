// Language switcher: flag + native name list, Google Translate loads only after a guest picks a language.
// The choice is kept in the "googtrans" cookie, so the next visit opens in the same language.
(function () {
  // [Google Translate code, flag (ISO country), native name]
  var L = [
    ["en","gb","English"],["es","es","Español"],["fr","fr","Français"],["de","de","Deutsch"],["it","it","Italiano"],["pt","pt","Português"],
    ["nl","nl","Nederlands"],["pl","pl","Polski"],["ro","ro","Română"],["mk","mk","Македонски"],["bg","bg","Български"],["sr","rs","Српски"],
    ["hr","hr","Hrvatski"],["bs","ba","Bosanski"],["sl","si","Slovenščina"],["sq","al","Shqip"],["el","gr","Ελληνικά"],["tr","tr","Türkçe"],
    ["ru","ru","Русский"],["uk","ua","Українська"],["be","by","Беларуская"],["cs","cz","Čeština"],["sk","sk","Slovenčina"],["hu","hu","Magyar"],
    ["sv","se","Svenska"],["no","no","Norsk"],["da","dk","Dansk"],["fi","fi","Suomi"],["is","is","Íslenska"],["et","ee","Eesti"],
    ["lv","lv","Latviešu"],["lt","lt","Lietuvių"],["ga","ie","Gaeilge"],["cy","gb-wls","Cymraeg"],["gd","gb-sct","Gàidhlig"],["mt","mt","Malti"],
    ["lb","lu","Lëtzebuergesch"],["ca","es-ct","Català"],["eu","es-pv","Euskara"],["gl","es-ga","Galego"],["co","fr","Corsu"],["fy","nl","Frysk"],
    ["ar","sa","العربية"],["he","il","עברית"],["fa","ir","فارسی"],["ur","pk","اردو"],["ps","af","پښتو"],["ku","iq","Kurdî"],["ckb","iq","کوردی"],
    ["hi","in","हिन्दी"],["bn","bd","বাংলা"],["pa","in","ਪੰਜਾਬੀ"],["gu","in","ગુજરાતી"],["mr","in","मराठी"],["ta","in","தமிழ்"],["te","in","తెలుగు"],
    ["kn","in","ಕನ್ನಡ"],["ml","in","മലയാളം"],["or","in","ଓଡ଼ିଆ"],["ne","np","नेपाली"],["si","lk","සිංහල"],["sd","pk","سنڌي"],
    ["zh-CN","cn","中文 (简体)"],["zh-TW","tw","中文 (繁體)"],["ja","jp","日本語"],["ko","kr","한국어"],["mn","mn","Монгол"],
    ["vi","vn","Tiếng Việt"],["th","th","ไทย"],["lo","la","ລາວ"],["km","kh","ខ្មែរ"],["my","mm","မြန်မာ"],["id","id","Bahasa Indonesia"],
    ["ms","my","Bahasa Melayu"],["tl","ph","Filipino"],["jw","id","Basa Jawa"],["su","id","Basa Sunda"],["ceb","ph","Cebuano"],
    ["kk","kz","Қазақ"],["uz","uz","Oʻzbek"],["ky","kg","Кыргызча"],["tg","tj","Тоҷикӣ"],["tk","tm","Türkmen"],["az","az","Azərbaycan"],
    ["hy","am","Հայերեն"],["ka","ge","ქართული"],["tt","ru","Татар"],["sw","ke","Kiswahili"],["am","et","አማርኛ"],["so","so","Soomaali"],
    ["ha","ng","Hausa"],["yo","ng","Yorùbá"],["ig","ng","Igbo"],["zu","za","isiZulu"],["xh","za","isiXhosa"],["af","za","Afrikaans"],
    ["st","ls","Sesotho"],["sn","zw","chiShona"],["ny","mw","Chichewa"],["mg","mg","Malagasy"],["rw","rw","Kinyarwanda"],["lg","ug","Luganda"],
    ["ht","ht","Kreyòl Ayisyen"],["haw","us","ʻŌlelo Hawaiʻi"],["sm","ws","Gagana Samoa"],["mi","nz","Te Reo Māori"],["eo","eu","Esperanto"],["la","va","Latina"],
    ["yi","il","ייִדיש"],["ug","cn","ئۇيغۇرچە"],["dv","mv","ދިވެހި"],["qu","pe","Runa Simi"],["gn","py","Avañe'ẽ"],["ay","bo","Aymar aru"]
  ];
  var KEEP = { en: 1 };
  // Languages with their own, properly translated page (indexed by Google). Others use Google Translate on the English page.
  var STATIC = { es: "/es/", fr: "/fr/", de: "/de/", pt: "/pt/", ru: "/ru/", "zh-CN": "/zh/", ja: "/ja/", ar: "/ar/", hi: "/hi/", id: "/id/" };
  var PAGE = document.documentElement.getAttribute("data-page-lang");
  var PAGE_CODE = PAGE === "zh" ? "zh-CN" : PAGE;
  function cur() { if (PAGE_CODE) return PAGE_CODE; var m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/); return m ? decodeURIComponent(m[1]) : "en"; }
  function setCookie(code) {
    var v = code === "en" ? "" : "/en/" + code, exp = code === "en" ? "; expires=Thu, 01 Jan 1970 00:00:00 GMT" : "; max-age=31536000";
    var host = location.hostname, base = host.replace(/^www\./, "");
    document.cookie = "googtrans=" + v + "; path=/" + exp;
    document.cookie = "googtrans=" + v + "; path=/; domain=." + base + exp;
  }
  function flag(c) { return '<img src="/img/flags/' + c + '.webp" alt="" width="24" height="18" loading="lazy">'; }
  var DN = null; try { DN = new Intl.DisplayNames(["en"], { type: "language" }); } catch (e) {}
  function en(code) { try { var n = DN && DN.of(code === "jw" ? "jv" : code); return n && n !== code ? n : ""; } catch (e) { return ""; } }
  function find(code) { for (var i = 0; i < L.length; i++) if (L[i][0] === code) return L[i]; return L[0]; }

  var btn = document.getElementById("langBtn"), pop = document.getElementById("langPop"), list = document.getElementById("langList"), q = document.getElementById("langQ");
  if (!btn) return;
  function paintBtn() { var l = find(cur()); btn.innerHTML = flag(l[1]) + '<span>' + (l[0] === "zh-CN" || l[0] === "zh-TW" ? "ZH" : l[0].toUpperCase()) + '</span>'; var vis = (l[0] === "zh-CN" || l[0] === "zh-TW" ? "ZH" : l[0].toUpperCase()); btn.setAttribute("aria-label", vis + " – " + l[2]); }
  function fill(f) {
    f = (f || "").toLowerCase(); var c = cur(), h = "";
    L.forEach(function (l) { var e = en(l[0]); if (f && (l[2] + " " + e + " " + l[0]).toLowerCase().indexOf(f) < 0) return;
      h += '<li><button type="button" data-l="' + l[0] + '"' + (l[0] === c ? ' aria-current="true"' : "") + ">" + flag(l[1]) + '<span lang="' + l[0] + '">' + l[2] + "</span>" + (e && e !== l[2] ? "<small>" + e + "</small>" : "") + "</button></li>"; });
    list.innerHTML = h || '<li class="lang__none">No match</li>';
  }
  function open() { fill(""); pop.hidden = false; btn.setAttribute("aria-expanded", "true"); q.value = ""; setTimeout(function () { q.focus(); }, 30); }
  function close() { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", function () { pop.hidden ? open() : close(); });
  document.getElementById("langX").addEventListener("click", close);
  q.addEventListener("input", function () { fill(q.value); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { close(); btn.focus(); } });
  document.addEventListener("click", function (e) { if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) close(); });
  list.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-l]"); if (!b) return;
    var code = b.dataset.l; if (window.ylsT) try { ylsT("clk", { t: "lang_" + code }); } catch (x) {}
    var hash = location.hash || "";
    if (STATIC[code] || code === "en") { setCookie("en"); location.href = (STATIC[code] || "/") + hash; return; }
    setCookie(code);
    if (PAGE_CODE) location.href = "/" + hash; else location.reload();
  });

  // Load Google Translate only when a non-English language is chosen.
  var c = cur();
  if (!KEEP[c] && !PAGE_CODE) {
    window.googleTranslateElementInit = function () { new google.translate.TranslateElement({ pageLanguage: "en", autoDisplay: false }, "gtEl"); };
    var s = document.createElement("script"); s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"; s.async = true; document.body.appendChild(s);
    document.documentElement.classList.add("is-translated");
  }
  paintBtn();
})();
