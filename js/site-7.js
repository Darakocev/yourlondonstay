/* Pop-up calendar for the hero booking box */
(function(){
  var pop=document.getElementById("calPop");if(!pop)return;
  var bIn=document.getElementById("qInBtn"),bOut=document.getElementById("qOutBtn"),card=document.getElementById("heroCard"),seen=false;
  function set(v){pop.hidden=!v;bIn.setAttribute("aria-expanded",v);bOut.setAttribute("aria-expanded",v);document.body.classList.toggle("cal-open",v);}
  function open(){set(true);if(!seen&&window.ylsT){seen=true;ylsT("sec",{id:"book"},true);}}
  function close(){if(!pop.hidden)set(false);}
  bIn.addEventListener("click",function(){pop.hidden?open():close();});
  bOut.addEventListener("click",open);
  document.getElementById("calClose").addEventListener("click",function(){close();bIn.focus();});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!pop.hidden){close();bIn.focus();}});
  document.addEventListener("click",function(e){if(pop.hidden)return;var path=e.composedPath?e.composedPath():[];if(path.indexOf(pop)>-1||path.indexOf(bIn)>-1||path.indexOf(bOut)>-1)return;close();});
  var out=document.getElementById("qOut");
  new MutationObserver(function(){if(out.textContent!==__t("Add date")&&!pop.hidden)setTimeout(close,450);}).observe(out,{childList:true,characterData:true,subtree:true});
  /* Every "Check availability" link goes to the box at the top and opens the calendar */
  document.addEventListener("click",function(e){var a=e.target.closest('a[href="#book"]');if(!a||!card.contains(bIn))return;e.preventDefault();
    var nav=document.getElementById("nav");if(nav)nav.classList.remove("open");
    var r=window.matchMedia("(prefers-reduced-motion: reduce)").matches,top=card.getBoundingClientRect().top+scrollY-100;
    window.scrollTo({top:Math.max(0,top),behavior:r?"auto":"smooth"});setTimeout(open,r?0:450);});
})();
