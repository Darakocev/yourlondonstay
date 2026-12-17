{const pay=document.getElementById("qPay"),msg=document.getElementById("qPayMsg"),pBox=document.getElementById("qPromoBox"),pIn=document.getElementById("qPromo"),pBtn=document.getElementById("qPromoBtn"),pMsg=document.getElementById("qPromoMsg");
function say(t,bad){msg.hidden=false;msg.textContent=t;msg.classList.toggle("pay__msg--err",!!bad);}
function psay(t,cls){pMsg.hidden=!t;pMsg.textContent=t||"";pMsg.className="promo__msg"+(cls?" promo__msg--"+cls:"");}
const sp=new URLSearchParams(location.search),q=sp.get("booking"),sid=sp.get("session");
const tcode=null;try{sessionStorage.removeItem("ylsTestPay");}catch(e){}
let stripeOn=false;
/* Terms consent (DMCC/CCR): guest must tick before any payment. Version is sent to the server and stored with the booking. */
const TERMS_V="2026-12-17";
const tTxt={
en:['I agree to the <a href="/terms/" target="_blank" rel="noopener">Terms &amp; Conditions</a>, including the house rules and cancellation policy, and the <a href="#privacy">privacy notice</a>.','Please tick the box to accept the Terms & Conditions.'],
de:['Ich akzeptiere die <a href="/terms/" target="_blank" rel="noopener">AGB</a> einschließlich Hausordnung und Stornobedingungen sowie die <a href="#privacy">Datenschutzhinweise</a>.','Bitte bestätigen Sie die AGB, um fortzufahren.'],
es:['Acepto los <a href="/terms/" target="_blank" rel="noopener">Términos y condiciones</a>, incluidas las normas de la casa y la política de cancelación, y el <a href="#privacy">aviso de privacidad</a>.','Marca la casilla para aceptar los Términos y condiciones.'],
fr:['J’accepte les <a href="/terms/" target="_blank" rel="noopener">Conditions générales</a>, y compris le règlement intérieur et les conditions d’annulation, ainsi que la <a href="#privacy">politique de confidentialité</a>.','Veuillez cocher la case pour accepter les Conditions générales.'],
pt:['Aceito os <a href="/terms/" target="_blank" rel="noopener">Termos e Condições</a>, incluindo as regras da casa e a política de cancelamento, e o <a href="#privacy">aviso de privacidade</a>.','Marque a caixa para aceitar os Termos e Condições.'],
ru:['Я принимаю <a href="/terms/" target="_blank" rel="noopener">Условия бронирования</a>, включая правила проживания и условия отмены, а также <a href="#privacy">политику конфиденциальности</a>.','Отметьте флажок, чтобы принять Условия бронирования.'],
zh:['我同意<a href="/terms/" target="_blank" rel="noopener">条款与条件</a>（包括入住规则和取消政策）以及<a href="#privacy">隐私声明</a>。','请勾选以接受条款与条件。'],
ja:['<a href="/terms/" target="_blank" rel="noopener">利用規約</a>（ハウスルールとキャンセルポリシーを含む）および<a href="#privacy">プライバシーポリシー</a>に同意します。','続行するには利用規約に同意してください。'],
ar:['أوافق على <a href="/terms/" target="_blank" rel="noopener">الشروط والأحكام</a>، بما في ذلك قواعد السكن وسياسة الإلغاء، و<a href="#privacy">إشعار الخصوصية</a>.','يرجى تحديد المربع للموافقة على الشروط والأحكام.'],
hi:['मैं <a href="/terms/" target="_blank" rel="noopener">नियम और शर्तें</a> (घर के नियम और रद्दीकरण नीति सहित) और <a href="#privacy">गोपनीयता सूचना</a> से सहमत हूँ।','कृपया नियम और शर्तें स्वीकार करने के लिए बॉक्स पर टिक करें।'],
id:['Saya menyetujui <a href="/terms/" target="_blank" rel="noopener">Syarat &amp; Ketentuan</a>, termasuk aturan rumah dan kebijakan pembatalan, serta <a href="#privacy">pemberitahuan privasi</a>.','Centang kotak untuk menyetujui Syarat & Ketentuan.']};
const tL=tTxt[document.documentElement.getAttribute("data-page-lang")||"en"]||tTxt.en;
const tLab=document.createElement("label");tLab.className="check bk__terms";
const tIn=document.createElement("input");tIn.type="checkbox";tIn.id="qTerms";tIn.required=true;tIn.setAttribute("aria-describedby","qTermsErr");
const tSp=document.createElement("span");tSp.innerHTML=tL[0];tLab.appendChild(tIn);tLab.appendChild(tSp);
const tErr=document.createElement("p");tErr.id="qTermsErr";tErr.className="pay__msg pay__msg--err";tErr.setAttribute("role","alert");tErr.hidden=true;tErr.textContent=tL[1];
tLab.style.margin="4px 0 10px";pay.parentNode.insertBefore(tLab,pay);pay.parentNode.insertBefore(tErr,pay);
function syncTerms(){tLab.hidden=pay.hidden;if(pay.hidden)tErr.hidden=true;}
new MutationObserver(syncTerms).observe(pay,{attributes:true,attributeFilter:["hidden"]});syncTerms();
tIn.addEventListener("change",function(){if(tIn.checked)tErr.hidden=true;});
function termsOk(){if(tIn.checked)return true;tErr.hidden=false;tIn.focus();if(window.ylsT)ylsT("terms_missing",{});return false;}
function rerender(){const g=document.getElementById("qGuests");if(g)g.dispatchEvent(new Event("change"));}
fetch("/api/checkout"+(tcode?"?testpay="+encodeURIComponent(tcode):""),{cache:"no-store"}).then(function(r){return r.json();}).then(function(c){
  if(!c||!c.enabled)return;stripeOn=true;window.ylsPayOn=true;pay.hidden=false;pBox.hidden=false;
  if(sp.get("promo")){pIn.value=sp.get("promo");applyPromo();}
  const L=window.ylsQuote&&window.ylsQuote();pay.disabled=!L;
  document.getElementById("qDirect").hidden=true;
}).catch(function(){});
async function applyPromo(){
  const code=pIn.value.trim().toUpperCase();
  if(!code){window.ylsPromoInfo=null;psay("");rerender();return;}
  pBtn.disabled=true;
  try{const r=await fetch("/api/checkout?promo="+encodeURIComponent(code),{cache:"no-store"});const d=await r.json();
    if(d.valid){window.ylsPromoInfo={code:code,type:d.type,value:d.value,label:d.label};psay(__t("Code {c} applied: {l}.",{c:code,l:d.label}),"ok");if(window.ylsT)ylsT("clk",{t:"promo_ok"});}
    else{window.ylsPromoInfo=null;psay(__t("This code is not valid."),"err");}}
  catch(e){psay(__t("Could not check the code. Please try again."),"err");}
  pBtn.disabled=false;rerender();}
pBtn.addEventListener("click",applyPromo);
pIn.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();applyPromo();}});
if(q==="success"){
  const esc=function(t){return String(t==null?"":t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});};
  const fd=function(k){const t=Date.parse(k+"T00:00:00Z");return isNaN(t)?k:new Date(t).toLocaleDateString(window.__locale||"en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});};
  const copy=document.getElementById("heroCopy"),card=document.getElementById("heroCard");
  const lead="Your booking request and card hold are confirmed. Check your email; we'll confirm your dates shortly.";
  const paint=function(b){
    const name=b&&b.first_name?", "+esc(b.first_name):"";
    copy.innerHTML='<p class="eyebrow">Booking received'+(b&&b.ref?" · "+esc(b.ref):"")+'</p><h1 id="cfH" tabindex="-1">Thank you'+name+'<em>!</em></h1><p>'+lead+'</p><div class="btn-row"><a class="btn btn--light" href="https://wa.me/447848108122" target="_blank" rel="noopener">WhatsApp Darko</a><a class="btn btn--ghost" href="'+((document.documentElement.getAttribute("data-page-lang")&&"/"+document.documentElement.getAttribute("data-page-lang")+"/")||"/")+'">Back to the website</a></div>';
    if(b&&b.ok){card.setAttribute("aria-label","Your booking");
      card.innerHTML='<div class="card-q__price"><b>'+esc(b.amount)+'</b><span>held on your card</span></div><dl class="cf-dl"><dt>Reference</dt><dd>'+esc(b.ref)+'</dd><dt>Check-in</dt><dd>'+esc(fd(b.check_in))+'</dd><dt>Check-out</dt><dd>'+esc(fd(b.check_out))+'</dd><dt>Guests</dt><dd>'+esc(b.guests)+' · '+esc(b.nights)+(b.nights=="1"?" night":" nights")+'</dd>'+(b.code?'<dt>Code</dt><dd>'+esc(b.code)+'</dd>':'')+'</dl><p class="cf-next">Your card is only held. We confirm your dates by email or WhatsApp, usually within the hour, and only then take the payment. If we can\'t confirm, the hold is released.'+(b.email?' Confirmation sent to '+esc(b.email)+' (check spam).':'')+'</p>';}
  };
  paint(null);window.scrollTo(0,0);
  // Clean the address bar so a refresh shows the normal homepage again.
  try{history.replaceState(null,"",location.pathname);}catch(e){}const h0=document.getElementById("cfH");if(h0)h0.focus({preventScroll:true});
  if(window.ylsT)ylsT("booked",{});
  if(sid)fetch("/api/booking?session_id="+encodeURIComponent(sid),{cache:"no-store"}).then(function(r){return r.json();}).then(function(b){
    if(!b||!b.ok)return;paint(b);
    if(b.notify&&b.notify.to){let sent=false;try{sent=localStorage.getItem("ylsMail_"+sid)==="1";}catch(e){}
      if(!sent)fetch("https://formsubmit.co/ajax/"+encodeURIComponent(b.notify.to),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(b.notify.data)})
        .then(function(r){if(r.ok){try{localStorage.setItem("ylsMail_"+sid,"1");}catch(e){}}}).catch(function(){});}
  }).catch(function(){});
}
if(q==="cancelled"){say("Payment was cancelled. Your card has not been charged.",true);if(window.ylsT)ylsT("pay_cancel",{});
  window.addEventListener("load",function(){const b=document.getElementById("book");if(b)b.scrollIntoView();});}
const kd=function(t){return new Date(t).toISOString().slice(0,10);};
async function goStripe(btn){
  const L=window.ylsQuote&&window.ylsQuote();
  if(!L)return;
  if(!termsOk()){closeCx();return;}
  if(window.ylsT)ylsT("pay_click",{in:kd(L.cin),n:L.n,tot:L.tot});
  btn.disabled=true;const lbl=btn.textContent;btn.textContent="Opening secure payment…";
  try{const r=await fetch("/api/checkout",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({checkIn:kd(L.cin),checkOut:kd(L.cout),guests:L.g,promo:window.ylsPromoInfo?window.ylsPromoInfo.code:undefined,testCode:tcode||undefined,terms:tIn.checked?TERMS_V:undefined,lang:document.documentElement.getAttribute("data-page-lang")||undefined})});
    const d=await r.json();if(r.ok&&d.url){if(window.ylsT)ylsT("pay_redirect",{tot:L.tot});setTimeout(function(){location.href=d.url;},150);return;}const em=d.error||"Something went wrong. Please message us.";if(window.ylsT)ylsT("pay_err",{msg:em,st:r.status});closeCx();say(em,true);}
  catch(e){if(window.ylsT)ylsT("pay_err",{msg:"connection"});closeCx();say("Connection problem. Please try again or message us.",true);}
  btn.disabled=false;btn.textContent=lbl;}
/* Crypto payment (10% off): QR + address, guest uploads a screenshot of the transaction. Settings live in Netlify env (see netlify/functions/crypto.mjs). */
const cx=document.getElementById("cx"),cxE=function(i){return document.getElementById(i);};let cxCfg=null,cxLast=null,cxQ=null;
fetch("/api/crypto",{cache:"no-store"}).then(function(r){return r.json();}).then(function(c){
  if(!c||!c.enabled)return;cxCfg=c;pay.hidden=false;pBox.hidden=false;
  const L=window.ylsQuote&&window.ylsQuote();pay.disabled=!L;window.ylsPayOn=true;
  document.getElementById("qDirect").hidden=true;
}).catch(function(){});
function loadQr(cb){if(window.qrcode)return cb();const sc=document.createElement("script");sc.src="/js/qrcode.js";sc.onload=cb;sc.onerror=function(){cxE("cxQr").hidden=true;};document.head.appendChild(sc);}
function closeCx(){if(cx.hidden)return;cx.hidden=true;document.body.style.overflow="";if(cxLast)cxLast.focus();}
function cxErr(t){const m=cxE("cxMsg");m.hidden=!t;m.textContent=t||"";}
async function openCx(){
  const L=window.ylsQuote&&window.ylsQuote();if(!L)return;
  cxLast=document.activeElement;cxQ=L;cx.hidden=false;document.body.style.overflow="hidden";cxE("cxH").focus();
  cxE("cxSum").textContent=new Date(L.cin).toLocaleDateString(window.__locale||"en-GB",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"})+" to "+new Date(L.cout).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})+" · "+L.n+(L.n>1?" nights":" night")+" · "+L.g+(L.g>1?" guests":" guest");
  cxE("cxCard").hidden=!stripeOn;cxE("cxCardGbp").textContent="£"+(Math.round(L.tot*100)/100).toFixed(2);
  cxE("cxCH").textContent="Pay with crypto and save "+cxCfg.discount+"%";cxE("cxCoin").textContent=cxCfg.coin;cxE("cxNet").textContent=cxCfg.network;cxE("cxAddr").textContent=cxCfg.address;
  cxE("cxGbp").textContent="…";cxE("cxFull").textContent="";cxE("cxAmt").textContent="Calculating your crypto price…";cxErr("");
  loadQr(function(){try{const qr=qrcode(0,"M");qr.addData(cxCfg.address);qr.make();cxE("cxQr").innerHTML=qr.createSvgTag({cellSize:4,margin:0,scalable:true});}catch(e){cxE("cxQr").hidden=true;}});
  if(window.ylsT)ylsT("cx_open",{in:kd(L.cin),n:L.n});
  try{const pc=window.ylsPromoInfo?window.ylsPromoInfo.code:"";const r=await fetch("/api/crypto?checkIn="+kd(L.cin)+"&checkOut="+kd(L.cout)+"&guests="+L.g+(pc?"&promo="+encodeURIComponent(pc):""),{cache:"no-store"});const d=await r.json();
    if(!r.ok||d.error){cxE("cxGbp").textContent="";cxE("cxAmt").textContent=d.error||"Crypto price not available. Please pay by card or message us.";return;}
    cxE("cxGbp").textContent="£"+d.gbp;cxE("cxFull").textContent="£"+d.full;
    cxE("cxAmt").textContent=(d.amount?"Send about "+d.amount+" "+cxCfg.coin+" (today's rate), ":"Send the equivalent of £"+d.gbp+" in "+cxCfg.coin+", ")+cxCfg.discount+"% off the card price"+(pc?" (code "+pc+" included)":"")+".";}
  catch(e){cxE("cxAmt").textContent="Connection problem. Please try again.";}
}
cxE("cxClose").addEventListener("click",closeCx);
cx.addEventListener("click",function(e){if(e.target===cx)closeCx();});
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeCx();});
cxE("cxStripe").addEventListener("click",function(){goStripe(cxE("cxStripe"));});
cxE("cxCopy").addEventListener("click",function(){const b=cxE("cxCopy"),a=cxCfg.address;function sel(){const r=document.createRange();r.selectNodeContents(cxE("cxAddr"));const x=getSelection();x.removeAllRanges();x.addRange(r);b.textContent="Selected";}try{navigator.clipboard.writeText(a).then(function(){b.textContent="Copied";if(window.ylsT)ylsT("clk",{t:"cx_copy"});},sel);}catch(e){sel();}});
function shrink(file){return new Promise(function(res){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size<1.2e6)return res(file);
  const img=new Image(),u=URL.createObjectURL(file);
  img.onload=function(){try{const m=1800,sc=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(function(b){res(b&&b.size<file.size?new File([b],"screenshot.jpg",{type:"image/jpeg"}):file);},"image/jpeg",.85);}catch(e){res(file);}};
  img.onerror=function(){URL.revokeObjectURL(u);res(file);};img.src=u;});}
cxE("cxForm").addEventListener("submit",async function(e){
  e.preventDefault();const f=e.target,L=cxQ;if(!L)return;cxErr("");
  if(!tIn.checked){closeCx();termsOk();return;}
  if(f.name.value.trim().length<2)return cxErr("Please enter your full name.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()))return cxErr("Please enter a valid email address.");
  const file=cxE("cxFile").files[0];if(!file)return cxErr("Please attach a screenshot of your transaction.");
  const btn=cxE("cxSend");btn.disabled=true;btn.textContent="Sending…";
  try{const fd=new FormData(f);fd.set("screenshot",await shrink(file));fd.set("checkIn",kd(L.cin));fd.set("checkOut",kd(L.cout));fd.set("guests",String(L.g));fd.set("terms",TERMS_V);if(window.ylsPromoInfo)fd.set("promo",window.ylsPromoInfo.code);
    if(fd.get("screenshot").size>5e6){cxErr("The screenshot is too large. Please use a smaller image (under 5 MB).");throw 0;}
    const r=await fetch("/api/crypto",{method:"POST",body:fd});const d=await r.json();
    if(!r.ok||!d.ok){cxErr(d.error||"Something went wrong. Please try again or message us.");throw 0;}
    if(d.notify&&d.notify.to)fetch("https://formsubmit.co/ajax/"+encodeURIComponent(d.notify.to),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(d.notify.data)}).catch(function(){});
    if(window.ylsT)ylsT("cx_sent",{tot:+d.gbp});
    const st=cxE("cxStep");st.innerHTML="";const box=document.createElement("div");box.className="cx__done";
    const h=document.createElement("h3");h.textContent="Thank you! Payment confirmation received";box.appendChild(h);
    const dl=document.createElement("dl");[["Reference",d.ref],["Dates",d.check_in+" to "+d.check_out],["Guests",d.guests+" · "+d.nights+(d.nights=="1"?" night":" nights")],["Amount","£"+d.gbp+" in "+cxCfg.coin]].forEach(function(x){const t=document.createElement("dt");t.textContent=x[0];const v=document.createElement("dd");v.textContent=x[1];dl.appendChild(t);dl.appendChild(v);});box.appendChild(dl);
    const p=document.createElement("p");p.className="cx__note";p.textContent="We're checking your payment now and will confirm your dates by email or WhatsApp, usually within a few hours. A copy has been sent to "+d.email+" (check spam).";box.appendChild(p);
    const w=document.createElement("a");w.className="btn btn--wa";w.href="https://wa.me/447848108122?text="+encodeURIComponent("Hello Darko, I've paid for my booking "+d.ref+" with crypto.");w.target="_blank";w.rel="noopener";w.textContent="WhatsApp Darko";box.appendChild(w);
    st.appendChild(box);cxE("cxCard").hidden=true;return;
  }catch(x){if(x!==0){if(window.ylsT)ylsT("cx_err",{});cxErr("Connection problem. Please try again or message us.");}}
  btn.disabled=false;btn.textContent="Confirm my payment";});
pay.addEventListener("click",function(){if(!termsOk())return;if(cxCfg)openCx();else goStripe(pay);});}
