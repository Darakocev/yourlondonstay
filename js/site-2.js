/* Visitor statistics: no cookies, nothing stored on your device. Sends page events to our own server, only for statistics.
   Runs under the PECR statistics exemption; stops as soon as the visitor objects (js/consent.js: Privacy settings, "Reject all" or GPC). */
(function(){
  function allowed(){try{return !window.ylsConsent||window.ylsConsent.stats();}catch(e){return false;}}
  /* Visit details (exact dates and totals, and the owner's view of this visit's steps) only with the visitor's opt-in. */
  function detail(){try{return !!(window.ylsConsent&&window.ylsConsent.detail());}catch(e){return false;}}
  function coarse(d){var o={};for(var k in d){if(k==="tot")continue;if(k==="in"||k==="out"){if(k==="in"&&typeof d[k]==="string")o.m=d[k].slice(0,7);continue;}o[k]=d[k];}return o;}
  var sid=Math.random().toString(36).slice(2,12),q=[],t0=Date.now(),hid=0,hidAt=0,maxS=0,sent={};
  function flush(beacon){if(!allowed()){q.length=0;return;}while(q.length){var b=JSON.stringify(q.splice(0,20));try{if(beacon&&navigator.sendBeacon){navigator.sendBeacon("/api/t",new Blob([b],{type:"text/plain"}));}else{fetch("/api/t",{method:"POST",body:b,keepalive:true,headers:{"content-type":"text/plain"}});}}catch(e){}}}
  var tm=null;
  window.ylsT=function(e,d,once){if(!allowed())return;if(once){var k=e+JSON.stringify(d||{});if(sent[k])return;sent[k]=1;}var dc=detail();q.push({e:e,sid:sid,d:dc?(d||{}):coarse(d||{}),dc:dc?1:0});clearTimeout(tm);tm=setTimeout(flush,1500);if(q.length>=10)flush();};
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
