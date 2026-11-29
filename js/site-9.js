/* keep the highlights strip on the first screen: hero height follows the strip's real height */
(function(){var p=document.querySelector(".proof");if(!p)return;function f(){document.documentElement.style.setProperty("--proof-h",p.offsetHeight+"px");}f();addEventListener("resize",f);addEventListener("load",f);})();
