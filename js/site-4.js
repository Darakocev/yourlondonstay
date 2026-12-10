(function(){
  var b=document.getElementById("toTop");
  function t(){b.classList.toggle("on",window.scrollY>600);}
  window.addEventListener("scroll",t,{passive:true});t();
  b.addEventListener("click",function(){var r=window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.scrollTo({top:0,behavior:r?"auto":"smooth"});var l=document.querySelector(".logo");if(l)l.focus({preventScroll:true});});
})();
(function(){
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  var M=["January","February","March","April","May","June","July","August","September","October","November","December"];
  fetch("/api/reviews").then(function(r){return r.ok?r.json():[];}).then(function(list){
    if(!list||!list.length)return;
    var box=document.getElementById("rvLive");
    list.slice(0,12).forEach(function(v){
      var f=el("figure","rv");f.appendChild(el("div","rv-stars","★★★★★".slice(0,v.rating)+"☆☆☆☆☆".slice(0,5-v.rating)));
      f.lastChild.setAttribute("aria-label",v.rating+" out of 5");
      f.appendChild(el("blockquote",null,"“"+v.text+"”"));
      var c=el("figcaption");c.appendChild(el("b",null,v.name));var p=(v.stay||"").split("-");c.appendChild(document.createTextNode((p[1]?M[+p[1]-1]+" "+p[0]:"")+" · Verified guest"));f.appendChild(c);
      if(v.reply){f.appendChild(el("p","small muted","Reply from Darko: "+v.reply));}
      box.appendChild(f);
    });
    document.getElementById("rvLiveWrap").hidden=false;
  }).catch(function(){});
  var q=new URLSearchParams(location.search);if(q.get("review")){document.getElementById("rvRef").value=q.get("review").slice(0,40);}
  var f=document.getElementById("rvForm");
  f.addEventListener("submit",function(e){
    e.preventDefault();var err=document.getElementById("rvErr");err.hidden=true;
    if(!f.checkValidity()||!document.getElementById("rvOk").checked){err.textContent="Please fill in every field, choose a rating, write at least a couple of sentences and tick the box.";err.hidden=false;return;}
    var btn=document.getElementById("rvSend"),st=document.getElementById("rvStatus");btn.disabled=true;btn.textContent="Sending…";
    /* 1) /api/reviews keeps the review for moderation in /admin (Reviews); 2) the Netlify form emails the owner.
       If the API is not available, the Netlify form alone is used, as before. */
    var fd=new FormData(f),payload={name:fd.get("name"),stay_month:fd.get("stay_month"),booking_ref:fd.get("booking_ref"),email:fd.get("email"),rating:fd.get("rating"),review:fd.get("review"),hp:fd.get("bot-field"),consent:document.getElementById("rvOk").checked===true};
    var netlify=function(){return fetch("/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(fd).toString()});};
    fetch("/api/reviews",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)})
    .then(function(r){
      if(r.ok){netlify().catch(function(){});return r;}
      if(r.status===400||r.status===429)return r.json().then(function(j){var x=new Error(j&&j.error||"");x.user=true;throw x;});
      return netlify();
    })
    .then(function(r){if(!r.ok)throw 0;st.innerHTML="";var d=el("div","status status--ok","Thank you! We'll check your review against our bookings and publish it within 3 working days.");st.appendChild(d);f.reset();})
    .catch(function(x){st.innerHTML="";st.appendChild(el("div","status status--warn",x&&x.user&&x.message?x.message:"Sorry, we couldn't send your review just now. Please try again in a moment, or email it to 4yourlondonstay@gmail.com."));})
    .then(function(){btn.disabled=false;btn.textContent="Send my review";});
  });
})();
