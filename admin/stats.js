(function(){
  var pw="",app=document.getElementById("app");
  function tok(){try{return sessionStorage.getItem("yls_admin")||"";}catch(e){return "";}}
  function headers(){var h={};if(tok())h.Authorization="Bearer "+tok();if(pw)h["x-stats-key"]=pw;return h;}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function rows(list,total,cls){var m=Math.max.apply(null,list.map(function(x){return x[1];}).concat(1));return "<table>"+list.map(function(x){return "<tr><td>"+esc(x[0])+"</td><td style='width:35%' class='"+(cls||"")+"'><div class='bar' style='width:"+(x[1]/m*100)+"%'></div></td><td class='n'>"+x[1]+(total?" · "+Math.round(x[1]/total*100)+"%":"")+"</td></tr>";}).join("")+"</table>"||"<p class=muted>No data yet</p>";}
  function card(t,body){return "<div class='card'><h2>"+t+"</h2>"+body+"</div>";}
  var FUN={visits:"Visits",saw_booking:"Reached booking calendar",picked_checkin:"Picked check-in date",got_price:"Got a full price",took_action:"Clicked Book / WhatsApp / Airbnb / form",opened_payment:"Opened Stripe payment",booked:"Booked & paid"};
  function draw(r){
    var T=r.totals,v=T.visits||0;
    var h="<div class='card kpis'>"+[["Visits",T.visits],["Unique visitors",T.visitors],["From Instagram",T.from_instagram],["Avg. time on site",T.avg_engaged_seconds+" s"],["Direct bookings",T.booked],["Conversion",T.conversion_pct+"%"],["Booked value","£"+T.booked_value_gbp],["Quoted but not booked","£"+T.lost_quoted_value_gbp]].map(function(k){return "<div class='kpi'><b>"+esc(k[1])+"</b><span>"+k[0]+"</span></div>";}).join("")+"</div>";
    var mx=Math.max.apply(null,r.by_day.map(function(d){return d[1];}).concat(1));
    h+=card("Visits per day","<div class='chart'>"+r.by_day.map(function(d){return "<div style='height:"+(d[1]/mx*100)+"%' title='"+d[0]+": "+d[1]+"'></div>";}).join("")+"</div>");
    h+="<div class='grid'>"+card("Booking funnel",rows(Object.keys(FUN).map(function(k){return [FUN[k],r.funnel[k]];}),v))+card("Why visitors did not book",rows(r.reasons.map(function(x){return [x.label,x.count];}),v,"bad"))+"</div>";
    h+="<div class='grid'>"+card("Countries",rows(r.by_country,v))+card("Cities",rows(r.by_city,v))+card("Where they came from",rows(r.by_source,v))+"</div>";
    h+="<div class='grid'>"+card("Devices",rows(r.by_device,v))+card("Sections viewed",rows(r.sections_reached,v))+card("Months people want (calendar)",rows(r.demand_months))+"</div>";
    h+=card("What they clicked",rows(r.top_clicks));
    h+=card("Errors",r.errors.length?"<table>"+r.errors.map(function(e){return "<tr><td>"+esc(e.t.slice(0,16).replace("T"," "))+"</td><td>"+esc(e.c)+"</td><td>"+esc(e.msg)+"</td></tr>";}).join("")+"</table>":"<p class='ok'>No errors</p>");
    h+=card("Latest visits","<table><tr><th>Time</th><th>From</th><th>Source</th><th>Device</th><th>Time / scroll</th><th>Dates & price</th><th>Outcome</th></tr>"+r.recent.map(function(s){return "<tr><td>"+esc(s.t.slice(5,16).replace("T"," "))+"</td><td>"+esc((s.city?s.city+", ":"")+s.country)+"</td><td>"+esc(s.src)+"</td><td>"+esc(s.dev)+"</td><td class='n'>"+s.secs+"s · "+s.scroll+"%</td><td>"+(s.quote?esc((s.quote.in?s.quote.in+" → "+s.quote.out:(s.quote.m||""))+" ("+s.quote.n+"n, "+s.quote.g+"g)"+(s.quote.tot?" £"+Math.round(s.quote.tot):"")):"—")+"</td><td>"+(s.outcome==="BOOKED"?"<span class=ok>BOOKED</span>":esc(s.outcome))+"</td></tr>";}).join("")+"</table>");
    h+="<p class='muted'>Updated "+esc(r.generated.slice(0,16).replace("T"," "))+" UTC · cookieless, no IP addresses stored · bots excluded · individual visits only for visitors who allowed visit details; booking values only from them</p>";
    app.innerHTML=h;
  }
  function load(){
    fetch("/api/stats?days="+document.getElementById("days").value,{headers:headers()}).then(function(r){return r.json().then(function(j){return [r.ok,j];});}).then(function(x){
      if(!x[0]){document.getElementById("lerr").textContent=x[1].error||"Error";document.getElementById("login").hidden=false;app.hidden=true;return;}
      document.getElementById("login").hidden=true;app.hidden=false;draw(x[1]);
    }).catch(function(){document.getElementById("lerr").textContent="Connection problem";});
  }
  document.getElementById("lf").addEventListener("submit",function(e){e.preventDefault();pw=document.getElementById("pw").value;load();});
  document.getElementById("reload").addEventListener("click",load);document.getElementById("days").addEventListener("change",load);
  if(tok())load();
})();
