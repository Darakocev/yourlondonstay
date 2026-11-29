/* Gallery page: opened from the menu and "See the apartment", closed with ×, Esc or Back */
(function(){
  var g=document.getElementById("gallery");if(!g)return;var last=null,pushed=false;
  function open(){if(!g.hidden)return;last=document.activeElement;g.hidden=false;document.body.classList.add("gal-open");g.scrollTop=0;
    try{history.pushState({gal:1},"","#gallery");pushed=true;}catch(e){}
    var x=document.getElementById("galClose");if(x)x.focus({preventScroll:true});if(window.ylsT)ylsT("sec",{id:"gallery"},true);}
  function hide(){if(g.hidden)return;g.hidden=true;document.body.classList.remove("gal-open");if(last&&last.focus)last.focus({preventScroll:true});}
  function close(){if(g.hidden)return;if(pushed){pushed=false;history.back();}else{hide();try{history.replaceState(null,"",location.pathname+location.search);}catch(e){}}}
  document.addEventListener("click",function(e){var a=e.target.closest('a[href="#gallery"]');if(!a)return;e.preventDefault();
    var n=document.getElementById("nav");if(n&&n.classList.contains("open")){var bg=document.getElementById("burger");if(bg)bg.click();}open();});
  document.getElementById("galClose").addEventListener("click",close);
  document.addEventListener("keydown",function(e){var lb=document.getElementById("lb");if(e.key==="Escape"&&!g.hidden&&(!lb||lb.hidden))close();});
  addEventListener("popstate",function(){if(location.hash!=="#gallery")hide();});
  addEventListener("hashchange",function(){if(location.hash==="#gallery"){try{history.replaceState(null,"",location.pathname+location.search);}catch(e){}open();}});
  if(location.hash==="#gallery"){try{history.replaceState(null,"",location.pathname+location.search);}catch(e){}open();}
})();
