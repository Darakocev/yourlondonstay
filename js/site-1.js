try{if("scrollRestoration" in history)history.scrollRestoration="manual";}catch(e){}
window.addEventListener("load",function(){if(new URLSearchParams(location.search).get("booking"))return;var h=location.hash&&location.hash.length>1?document.getElementById(location.hash.slice(1)):null;if(h)h.scrollIntoView();else window.scrollTo(0,0);});
