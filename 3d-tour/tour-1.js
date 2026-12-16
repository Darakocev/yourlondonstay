if(window.self!==window.top)document.documentElement.classList.add("embed");
(function(){var L=["es","fr","de","pt","ru","zh","ja","ar","hi","id"],l=new URLSearchParams(location.search).get("lang");
try{if(!l&&window.self!==window.top)l=window.top.document.documentElement.getAttribute("data-page-lang");}catch(e){}
if(L.indexOf(l)>=0){window.TOUR_LANG=l;document.write('<script src="/3d-tour/i18n/'+l+'.js"><\/script>');}})();
