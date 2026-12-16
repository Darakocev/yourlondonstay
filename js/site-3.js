(function(){
  /* ===== Settings (edit here) ===== */
  var CFG={
    updated:"2026-11-22",
    blocked:[["2026-11-20","2026-12-01"],["2026-12-02","2026-12-18"],["2026-12-22","2027-11-23"]], // unavailable nights [first night, end exclusive]
    lastDate:"2027-11-22",
    weekday:125, weekend:152, weekendNights:[5,6],      // Fri & Sat nights
    guestExtra:{3:38,4:53},                             // added per night for the 3rd and 4th guest
    discounts:[[28,0.28],[7,0.07]],                     // [min nights, discount]
    airbnb:"https://www.airbnb.co.uk/rooms/1245107111113572905",
    whatsapp:"447848108122",
    formEndpoint:"/"
  };
  var $=function(id){return document.getElementById(id);};
  var DAY=864e5, MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
  function key(t){var d=new Date(t);return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0");}
  function parse(k){var p=k.split("-");return Date.UTC(+p[0],+p[1]-1,+p[2]);}
  var FMTC={};function fmt(t,o){o=o||{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"};var k=JSON.stringify(o);return (FMTC[k]||(FMTC[k]=new Intl.DateTimeFormat(window.__locale||"en-GB",o))).format(new Date(t));}
  function long(t){return fmt(t,{weekday:"short",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});}
  function money(n){return "£"+(Math.round(n*100)/100).toLocaleString("en-GB",{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});}
  var now=new Date(), TODAY=Math.max(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()),parse(CFG.updated)), LAST=parse(CFG.lastDate);
  var blocked={};CFG.blocked.forEach(function(r){for(var t=parse(r[0]);t<parse(r[1]);t+=DAY)blocked[key(t)]=1;});
  function free(t){return t>=TODAY&&t<=LAST&&!blocked[key(t)]&&!dayO(t).closed;}
  function isWeekend(t){return CFG.weekendNights.indexOf(new Date(t).getUTCDay())>-1;}
  function extra(g){var e=0;for(var i=3;i<=g;i++)e+=CFG.guestExtra[i]||0;return e;}
  /* Owner prices from /admin (Prices) (loaded from /api/prices; falls back to CFG) */
  var RATES=null;
  function dayO(t){return (RATES&&RATES.days&&RATES.days[key(t)])||{};}
  function ex(g){var x=RATES?RATES.guestExtra:CFG.guestExtra,e=0;for(var i=3;i<=g;i++)e+=+(x&&x[i])||0;return e;}
  function base(t){var o=dayO(t);if(o.p!=null)return o.p;return RATES?RATES.weekday[new Date(t).getUTCDay()]:(isWeekend(t)?CFG.weekend:CFG.weekday);}
  function rate(t,g){return base(t)+ex(g);}
  function maxOut(t){while(free(t))t+=DAY;return t;}

  /* header & menu */
  var hdr=document.querySelector(".hdr");
  addEventListener("scroll",function(){hdr.classList.toggle("is-scrolled",scrollY>10);},{passive:true});
  $("burger").addEventListener("click",function(){var o=$("nav").classList.toggle("open");this.setAttribute("aria-expanded",o);});
  $("nav").addEventListener("click",function(e){if(e.target.tagName==="A"){$("nav").classList.remove("open");$("burger").setAttribute("aria-expanded","false");}});

  /* gallery */
  var PHOTOS=[
    ["hero","living","Living room with a cream corner sofa and full-length curtains"],["hero-m","living","Living room with a wall-mounted TV beside the sofa"],["host","living","Corner sofa with an orange throw by the window"],
    ["bedroom-detail","bedroom","Double bed beside the curtained window"],["bedroom","bedroom","Bedroom with a window and mirrored wardrobe"],["bedroom-desk","bedroom","Wooden desk with built-in shelving"],["bedroom-wardrobe","bedroom","Built-in sliding wardrobe with mirrored doors"],["bedroom-evening","bedroom","Bedroom window framed by full-length curtains"],
    ["kitchen","kitchen","Kitchen with dark cabinets, a sink and countertop appliances"],
    ["bath-vanity","bath","Bathroom with marble-effect tiles and a round mirror"],["bath-shower","bath","Walk-in glass rainfall shower"],["bath-overview","bath","View of the bathroom with the shower and vanity"],["bath-towels","bath","Towels and bathroom supplies on built-in shelves"],
    ["entrance-wide","home","Private front door on the fourth-floor walkway"],["entrance-2","home","Fourth-floor entrance seen from the walkway"],["hall-door","home","Hallway leading to the front door"],["hallway","home","Bright hallway with track lighting"],["bedroom-hallway","home","View of the hallway from the bedroom"],["hallway-2","home","Hallway leading to the bedroom"]
  ];
  var CDN={};
  function srcOf(n){return CDN[n]||("/img/"+n+".webp");}
  var shown=PHOTOS.slice(), cur=0;
  function drawGal(f){
    shown=PHOTOS.filter(function(p){return f==="all"||p[1]===f;});
    var g=$("gal");g.innerHTML="";g.classList.toggle("all",f==="all");
    shown.forEach(function(p,i){var b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Open photo: "+p[2]);var im=document.createElement("img");im.src=srcOf(p[0]);im.onerror=function(){var i=PHOTOS.indexOf(p);if(i>-1)PHOTOS.splice(i,1);b.remove();shown=shown.filter(function(x){return x!==p;});};im.alt=p[2];im.loading="lazy";b.appendChild(im);b.addEventListener("click",function(){openLb(i);});g.appendChild(b);});
  }
  $("galTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;[].forEach.call(this.children,function(x){x.setAttribute("aria-pressed",x===b);});drawGal(b.dataset.f);});
  var lastFocus=null;
  function showLb(){var p=shown[cur];$("lbImg").src=srcOf(p[0]);$("lbImg").alt=p[2];$("lbCap").textContent=(cur+1)+" / "+shown.length+"  ·  "+p[2];}
  function openLb(i){lastFocus=document.activeElement;cur=i;showLb();$("lb").hidden=false;document.body.style.overflow="hidden";$("lbClose").focus();}
  function closeLb(){$("lb").hidden=true;document.body.style.overflow="";if(lastFocus)lastFocus.focus();}
  $("lbClose").addEventListener("click",closeLb);
  $("lbPrev").addEventListener("click",function(){cur=(cur-1+shown.length)%shown.length;showLb();});
  $("lbNext").addEventListener("click",function(){cur=(cur+1)%shown.length;showLb();});
  $("lb").addEventListener("click",function(e){if(e.target===this||e.target.classList.contains("lb__stage"))closeLb();});
  addEventListener("keydown",function(e){if($("lb").hidden)return;if(e.key==="Escape")closeLb();if(e.key==="ArrowRight")$("lbNext").click();if(e.key==="ArrowLeft")$("lbPrev").click();});
  drawGal("all");

  /* calendar + quote */
  var s=new Date(TODAY),start={y:s.getUTCFullYear(),m:s.getUTCMonth()},view={y:start.y,m:start.m},cin=null,cout=null;
  function month(y,m){
    var w=document.createElement("div"),h=document.createElement("h3");h.className="cal__m";h.textContent=fmt(Date.UTC(y,m,15),{month:"long",year:"numeric",timeZone:"UTC"});w.appendChild(h);
    var g=document.createElement("div");g.className="cal__g";
    [0,1,2,3,4,5,6].map(function(i){return fmt(Date.UTC(2024,0,1+i),{weekday:"narrow",timeZone:"UTC"});}).forEach(function(d){var e=document.createElement("div");e.className="cal__dow";e.textContent=d;e.setAttribute("aria-hidden","true");g.appendChild(e);});
    var off=(new Date(Date.UTC(y,m,1)).getUTCDay()+6)%7;for(var i=0;i<off;i++)g.appendChild(document.createElement("span"));
    var dim=new Date(Date.UTC(y,m+1,0)).getUTCDate(),lim=cin&&!cout?maxOut(cin):null,gs=+$("qGuests").value;
    for(var d=1;d<=dim;d++){
      var t=Date.UTC(y,m,d),b=document.createElement("button"),lab=fmt(t,{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
      b.type="button";b.className="day";b.dataset.t=t;b.textContent=d;
      if(t<TODAY){b.classList.add("day--past");b.disabled=true;}
      else if(lim&&t>cin&&t<=lim){b.classList.add("day--out");lab+=", available for check-out";}
      else if(free(t)){b.classList.add("day--free");var sm=document.createElement("small");sm.textContent="£"+rate(t,gs);b.appendChild(sm);lab+=", available, "+money(rate(t,gs))+" per night";}
      else{b.classList.add("day--taken");b.disabled=true;lab+=", booked";}
      if(t===cin||t===cout)b.classList.add("day--sel");
      if(cin&&cout&&t>cin&&t<cout)b.classList.add("day--range");
      b.setAttribute("aria-label",lab);g.appendChild(b);
    }
    w.appendChild(g);return w;
  }
  function render(){
    var box=$("calMonths");box.innerHTML="";var y2=view.m===11?view.y+1:view.y,m2=(view.m+1)%12;
    box.appendChild(month(view.y,view.m));box.appendChild(month(y2,m2));
    $("calPrev").disabled=view.y===start.y&&view.m===start.m;
    var lastD=new Date(LAST);$("calNext").disabled=Date.UTC(y2,m2,1)>=Date.UTC(lastD.getUTCFullYear(),lastD.getUTCMonth(),1);
    quote();
  }
  function li(a,b,cls){var l=document.createElement("li");if(cls)l.className=cls;var x=document.createElement("span");x.textContent=a;var y=document.createElement("span");y.textContent=b;l.appendChild(x);l.appendChild(y);return l;}
  var last=null;
  function quote(){
    var g=+$("qGuests").value,n=cin&&cout?Math.round((cout-cin)/DAY):0,L=$("qLines");L.innerHTML="";
    $("qIn").textContent=cin?fmt(cin):__t("Add date");$("qOut").textContent=cout?fmt(cout):__t("Add date");
    var wk=RATES?RATES.weekday:null,wd=(wk?Math.min(wk[0],wk[1],wk[2],wk[3],wk[4]):CFG.weekday)+ex(g),we=(wk?Math.min(wk[5],wk[6]):CFG.weekend)+ex(g);
    if(!n){
      $("qRate").textContent="";$("qRateLbl").textContent=__t("Add your dates to see the price");
      $("qDirect").setAttribute("aria-disabled","true");$("qPay").disabled=true;$("qAirbnb").href=CFG.airbnb;
      $("qWa").href="https://wa.me/"+CFG.whatsapp+"?text="+encodeURIComponent("Hello Darko, I'd like to check availability at Your London Stay.");
      last=null;return;
    }
    var grp={},ord=[],sub=0,disc=0,dl="";for(var t=cin;t<cout;t+=DAY){var r=rate(t,g);sub+=r;if(!grp[r]){grp[r]=0;ord.push(r);}grp[r]++;}
    for(var i=0;i<CFG.discounts.length;i++){if(n>=CFG.discounts[i][0]){disc=Math.round(sub*CFG.discounts[i][1]*100)/100;dl=__t(n>=28?"Monthly discount":"Weekly discount")+" ("+Math.round(CFG.discounts[i][1]*100)+"%)";break;}}
    var tot=sub-disc;
    $("qRate").textContent=money(tot/n);$("qRateLbl").textContent=__t("average per night");
    ord.forEach(function(r){var c=grp[r];L.appendChild(li(money(r)+" × "+c+" "+__t(c>1?"nights":"night"),money(r*c)));});
    if(disc)L.appendChild(li(dl,"−"+money(disc),"disc"));
    var pr=window.ylsPromoInfo;if(pr){var pt=pr.type==="percent"?Math.round(tot*(100-pr.value))/100:Math.min(pr.value,tot);L.appendChild(li(__t("Code")+" "+pr.code+" ("+pr.label+")","−"+money(tot-pt),"disc"));tot=pt;}
    L.appendChild(li(__t("Total")+", "+n+" "+__t(n>1?"nights":"night"),money(tot),"tot"));
    $("qDirect").setAttribute("aria-disabled","false");$("qPay").disabled=!window.ylsPayOn;
    $("qAirbnb").href=CFG.airbnb+"?check_in="+key(cin)+"&check_out="+key(cout)+"&adults="+g;
    var txt="Hello Darko, I'd like to book Your London Stay from "+long(cin)+" to "+long(cout)+" ("+n+(n>1?" nights":" night")+", "+g+(g>1?" guests":" guest")+"). Website price: "+money(tot)+".";
    $("qWa").href="https://wa.me/"+CFG.whatsapp+"?text="+encodeURIComponent(txt);
    last={cin:cin,cout:cout,g:g,n:n,tot:tot};
    if(window.ylsT)ylsT("quote",{in:key(cin),out:key(cout),n:n,g:g,tot:tot},true);
  }
  $("calMonths").addEventListener("click",function(e){
    var b=e.target.closest(".day");if(!b||b.disabled)return;var t=+b.dataset.t,h=$("calHint");
    if(!cin||cout){if(!free(t))return;cin=t;cout=null;h.textContent=__t("Now select your check-out date.");if(window.ylsT)ylsT("cal_in",{in:key(t)});}
    else if(t>cin&&t<=maxOut(cin)){var ms=dayO(cin).minStay||1;if(Math.round((t-cin)/DAY)<ms){h.textContent=__t("The minimum stay from this check-in date is {n} nights.",{n:ms});return;}cout=t;h.textContent=__t("Your dates are set. Book now and pay securely, or message us on WhatsApp.");}
    else if(free(t)){cin=t;h.textContent=__t("Check-in updated. Now select your check-out date.");if(window.ylsT)ylsT("cal_in",{in:key(t)});}
    else return;
    render();
  });
  function navT(){if(!window.ylsT)return;var a=Date.UTC(view.y,view.m,1),z=Date.UTC(view.y,view.m+2,1),f=0;for(var t=a;t<z;t+=DAY)if(free(t))f++;var m=view.y+"-"+String(view.m+1).padStart(2,"0");ylsT("cal_nav",{m:m,free:f});if(!f)ylsT("cal_none",{m:m},true);}
  $("calPrev").addEventListener("click",function(){if(--view.m<0){view.m=11;view.y--;}render();navT();});
  $("calNext").addEventListener("click",function(){if(++view.m>11){view.m=0;view.y++;}render();navT();});
  window.ylsQuote=function(){return last;};
  $("qGuests").addEventListener("change",render);
  $("qDirect").addEventListener("click",function(){
    if(!last)return;
    $("fIn").value=key(last.cin);$("fOut").value=key(last.cout);$("fGuests").value=String(last.g);
    if(!$("fMsg").value)$("fMsg").value="I'd like to book "+long(last.cin)+" to "+long(last.cout)+" for "+last.g+(last.g>1?" guests":" guest")+" ("+last.n+(last.n>1?" nights":" night")+", website price "+money(last.tot)+").";
    setTimeout(function(){$("fName").focus({preventScroll:true});},600);
  });
  (function nextFree(){
    var runs=[],st=null,t=TODAY;for(;t<=LAST&&runs.length<3;t+=DAY){if(free(t)){if(st===null)st=t;}else if(st!==null){runs.push([st,t]);st=null;}}
    if(st!==null&&runs.length<3)runs.push([st,t]);
    var el=$("nextFree");
    if(!runs.length){el.textContent=__t("Fully booked for now. Message us to hear about cancellations.");$("heroNext").textContent=__t("Ask us");return;}
    el.appendChild(document.createTextNode(__t("Next free: ")));
    runs.forEach(function(r,i){var b=document.createElement("strong"),k=Math.round((r[1]-r[0])/DAY);b.textContent=fmt(r[0],{day:"numeric",month:"short",timeZone:"UTC"})+(k>1?"–"+fmt(r[1],{day:"numeric",month:"short",timeZone:"UTC"}):" (1 "+__t("night")+")");el.appendChild(b);if(i<runs.length-1)el.appendChild(document.createTextNode(" · "));});
    $("heroNext").textContent=fmt(runs[0][0],{day:"numeric",month:"short",timeZone:"UTC"});
  })();
  render();
  fetch("/api/prices",{cache:"no-store"}).then(function(r){return r.ok?r.json():null;}).then(function(r){if(r&&r.weekday&&r.weekday.length===7){RATES=r;render();}}).catch(function(){});

  /* contact form */
  $("cForm").addEventListener("submit",function(e){
    e.preventDefault();
    var err=$("fErr"),ok=true,f=this;err.hidden=true;
    ["fName","fEmail","fMsg"].forEach(function(id){var el=$(id),bad=!el.value.trim()||(id==="fEmail"&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));el.setAttribute("aria-invalid",bad);if(bad)ok=false;});
    if(!ok){err.textContent="Please add your name, a valid email address and a message.";err.hidden=false;return;}
    var di=$("fIn").value,dout=$("fOut").value;
    if(di||dout){
      var a=di?parse(di):null,z=dout?parse(dout):null,bad="";
      if(!a||!z)bad="Please add both a check-in and a check-out date, or leave both empty.";
      else if(z<=a)bad="Your check-out date needs to be after your check-in date.";
      else if(a<TODAY)bad="Your check-in date is in the past.";
      else{for(var t=a;t<z;t+=DAY){if(!free(t)){bad="Some of those nights are already booked. Please check the calendar above for free dates.";break;}}}
      if(bad){$("fIn").setAttribute("aria-invalid","true");$("fOut").setAttribute("aria-invalid","true");err.textContent=bad;err.hidden=false;return;}
      $("fIn").setAttribute("aria-invalid","false");$("fOut").setAttribute("aria-invalid","false");
    }
    if(!$("fOk").checked){err.textContent="Please tick the box so we can reply to you.";err.hidden=false;return;}
    if($("fHp").value)return;
    var data={name:$("fName").value.trim(),email:$("fEmail").value.trim(),phone:$("fPhone").value.trim(),check_in:$("fIn").value,check_out:$("fOut").value,guests:$("fGuests").value,message:$("fMsg").value.trim(),_subject:"Website enquiry: "+$("fName").value.trim()+($("fIn").value?" ("+$("fIn").value+" to "+$("fOut").value+")":""),_template:"table",_captcha:"false",_replyto:$("fEmail").value.trim()};
    var btn=$("fSend"),st=$("fStatus");btn.disabled=true;btn.textContent="Sending…";st.innerHTML="";
    var summary="Name: "+data.name+"\nEmail: "+data.email+(data.phone?"\nPhone: "+data.phone:"")+(data.check_in?"\nDates: "+data.check_in+" to "+data.check_out:"")+"\nGuests: "+data.guests+"\n\n"+data.message;
    var timer=new Promise(function(_,rej){setTimeout(function(){rej(new Error("timeout"));},12000);});
    Promise.race([fetch(CFG.formEndpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(Object.assign({"form-name":"contact"},data)).toString()}),timer])
    .then(function(r){if(!r.ok)throw new Error("http "+r.status);})
    .then(function(){if(window.ylsT)ylsT("form_ok",{dates:data.check_in?1:0});if($("fOffer").checked)fetch("/api/lead",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:data.email,name:data.name,sid:window.ylsSid||"",consent:true})}).catch(function(){});var d=document.createElement("div");d.className="status status--ok";d.textContent="Thank you, "+data.name.split(" ")[0]+". Your message is on its way to Darko, who usually replies within the hour.";st.appendChild(d);f.reset();})
    .catch(function(){
      if(window.ylsT)ylsT("form_err",{msg:"contact form failed"});
      var d=document.createElement("div");d.className="status status--warn";
      var p=document.createElement("p");p.textContent="We couldn't send the form from this page right now. Your message is ready below. Send it on WhatsApp in one tap, or copy it into an email to 4yourlondonstay@gmail.com.";d.appendChild(p);
      var pre=document.createElement("pre");pre.textContent=summary;d.appendChild(pre);
      var row=document.createElement("div");row.className="btn-row";
      var wa=document.createElement("a");wa.className="btn btn--wa";wa.href="https://wa.me/"+CFG.whatsapp+"?text="+encodeURIComponent(summary);wa.target="_blank";wa.rel="noopener";wa.textContent="Send on WhatsApp";row.appendChild(wa);
      var cp=document.createElement("button");cp.type="button";cp.className="btn btn--line";cp.textContent="Copy message";
      cp.addEventListener("click",function(){function sel(){var r=document.createRange();r.selectNodeContents(pre);var x=getSelection();x.removeAllRanges();x.addRange(r);cp.textContent="Selected, now copy";}try{navigator.clipboard.writeText(summary).then(function(){cp.textContent="Copied";},sel);}catch(e){sel();}});
      row.appendChild(cp);d.appendChild(row);st.appendChild(d);
    })
    .then(function(){btn.disabled=false;btn.textContent="Send message";});
  });
})();
