/* Below-fold sections skip layout until needed (content-visibility); turned off before any in-page jump so links land exactly. */
(function(){var h=document.documentElement,o=function(){h.classList.add("cv-off")};if(location.hash)o();document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href*='#']");if(a&&a.hash&&a.pathname===location.pathname)o()},true);addEventListener("hashchange",o);var s=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(){o();return s.apply(this,arguments)}})();
/* Visitor analytics: no cookies, nothing stored on your device. Sends anonymous page events to our own server. */
(function(){
  var sid=window.ylsSid=Math.random().toString(36).slice(2,12),q=[],t0=Date.now(),hid=0,hidAt=0,maxS=0,sent={};
  function flush(beacon){while(q.length){var b=JSON.stringify(q.splice(0,20));try{if(beacon&&navigator.sendBeacon){navigator.sendBeacon("/api/t",new Blob([b],{type:"text/plain"}));}else{fetch("/api/t",{method:"POST",body:b,keepalive:true,headers:{"content-type":"text/plain"}});}}catch(e){}}}
  var tm=null;
  window.ylsT=function(e,d,once){if(once){var k=e+JSON.stringify(d||{});if(sent[k])return;sent[k]=1;}q.push({e:e,sid:sid,d:d||{}});clearTimeout(tm);tm=setTimeout(flush,1500);if(q.length>=10)flush();};
  var u=new URLSearchParams(location.search),ref=document.referrer,rh="";try{rh=ref?new URL(ref).hostname.replace(/^www\./,""):"";}catch(e){}
  if(rh===location.hostname.replace(/^www\./,""))rh="";
  var ua=navigator.userAgent,src=(u.get("utm_source")||"").toLowerCase();
  if(!src){if(/Instagram/i.test(ua)||/instagram\.com$/.test(rh)||rh==="l.instagram.com")src="instagram";else if(/FBAN|FBAV/i.test(ua)||/facebook\.com$/.test(rh))src="facebook";else if(/google\./.test(rh))src="google";else if(/airbnb\./.test(rh))src="airbnb";else if(/bing\.|duckduckgo|yahoo/.test(rh))src="search-other";else if(/whatsapp|wa\.me/.test(rh))src="whatsapp";else src=rh||"(direct)";}
  ylsT("pv",{src:src,ref:rh,med:u.get("utm_medium"),camp:u.get("utm_campaign"),path:location.pathname+location.hash,lang:(navigator.language||"").slice(0,5),w:innerWidth,bk:u.get("booking")});
  addEventListener("scroll",function(){var h=document.documentElement,p=Math.round((scrollY+innerHeight)/h.scrollHeight*100);[25,50,75,100].forEach(function(m){if(p>=m-2&&maxS<m){maxS=m;ylsT("scroll",{p:m});}});},{passive:true});
  addEventListener("DOMContentLoaded",function(){
    if("IntersectionObserver"in window){var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){ylsT("sec",{id:x.target.id},true);io.unobserve(x.target);}});},{rootMargin:"-45% 0px -45% 0px"});document.querySelectorAll("section[id]").forEach(function(s){io.observe(s);});}
  });
  document.addEventListener("click",function(e){
    var a=e.target.closest("a,button");if(!a||a.closest("#calMonths"))return;
    var h=a.getAttribute("href")||"",l=(a.getAttribute("aria-label")||a.textContent||a.id||"").replace(/\s+/g," ").trim().slice(0,40);
    ylsT("clk",{l:(a.id?a.id+": ":"")+l,h:h.slice(0,60)});
    if(/wa\.me|whatsapp/i.test(h))ylsT("wa",{from:a.id||l});
    if(/airbnb\./i.test(h))ylsT("airbnb",{from:a.id||l});
  },true);
  var left=0;function leave(){if(left)return;left=1;ylsT("leave",{s:Math.round((Date.now()-t0-hid)/1000),scroll:maxS});flush(true);}
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden"){hidAt=Date.now();leave();}else if(hidAt){hid+=Date.now()-hidAt;hidAt=0;left=0;}});
  addEventListener("pagehide",leave);
})();
