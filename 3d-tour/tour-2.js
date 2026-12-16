{
/* ================= TOUR CONFIG =================
   Three routes share one set of scenes:
     ?route=hammersmith  – arriving on foot from Hammersmith
     ?route=barons       – arriving from Barons Court (front of the estate, where taxis stop)
     ?route=inside       – inside the flat only
   x / y = position in the photo as 0..1 (left→right, top→bottom); converted to yaw/pitch.
   go   = walk arrow; to:"@lobby" means "the ground-floor lobby of the route you came by".
   info = "+" button with close-up photos.
   t = title, d = directions, n = what to look for next (shown in the card, top right). */
const P = "img/route/", PH = "img/route/ph/", I = "img/";
const S = [
 /* ---- Hammersmith side ---- */
 {id:"h-street", t:"YourLondonStay – Hammersmith side", look:.6,
  d:"Coming on foot from Hammersmith station you arrive in this brick-paved square. The tall yellow-brick block ahead is our building.",
  n:"Walk towards the tall block and follow the road along its side.",
  go:[{x:.62,y:.52,to:"h-road",l:"Walk to the tall block"}]},
 {id:"h-road", t:"Road beside the building", look:.2,
  d:"The tall block is on your left, a low brick hall with a pointed roof in front of you.",
  n:"Keep left, along the building, to the paved walkway with railings.",
  go:[{x:.17,y:.6,to:"h-passage",l:"Keep left"},{x:.66,y:.62,to:"h-street",l:"Back"}]},
 {id:"h-passage", t:"Walkway to the covered passage", look:.12,
  d:"On your left there is a covered passage going under the building, with a few steps.",
  n:"Go through the covered passage and up the steps.",
  go:[{x:.1,y:.52,to:"h-deck",l:"Through the passage"},{x:.72,y:.6,to:"h-road",l:"Back"}]},
 {id:"h-deck", t:"Under the building", look:.85,
  d:"You are now under the building. On your right is a green sign: “Main Entrance”.",
  n:"Turn right and walk to the glass doors under the green sign.",
  go:[{x:.86,y:.55,to:"h-entrance",l:"Main Entrance"},{x:.1,y:.6,to:"h-passage",l:"Back"}]},
 {id:"h-entrance", t:"Main Entrance", look:.1,
  d:"These brown glass doors are the main entrance. The entry panel is on the right of the door.",
  n:"Open the door with the entry code from your check-in message, then go in to the lifts.",
  go:[{x:.04,y:.5,to:"h-lobby",l:"Go in"},{x:.45,y:.55,to:"h-deck",l:"Back"}],
  info:[{x:.1,y:.38,l:"Entry panel",d:"Door and entry panel at the main entrance.",p:[PH+"ph-main-door.jpg",PH+"ph-entry-panel.jpg"]}]},
 {id:"h-lobby", t:"Lift lobby (ground floor)", look:.6,
  d:"Inside the lobby there are two lifts.",
  n:"Take a lift and press 4 – the flat is on the 4th floor.",
  go:[{x:.6,y:.52,to:"f4-lifts",l:"Lift to floor 4"},{x:.12,y:.55,to:"h-entrance",l:"Back outside"}],
  info:[{x:.68,y:.66,l:"Press 4",d:"In the lift, press 4.",p:[PH+"ph-lifts.jpg",PH+"ph-lift-4.jpg"]}]},

 /* ---- Barons Court side (front, taxi drop-off) ---- */
 {id:"b-street", t:"YourLondonStay – Barons Court side", look:.72,
  d:"Arriving from Barons Court station, or by taxi, you reach this corner with the estate name sign. The estate starts behind the sign.",
  n:"Walk into the estate along the road on the right, past the “Home Zone” marking.",
  go:[{x:.76,y:.56,to:"b-garages",l:"Into the estate"}],
  info:[{x:.03,y:.35,l:"Estate sign",d:"Look for the estate name sign on the corner.",p:[]}]},
 {id:"b-garages", t:"Road with garages", look:.53,
  d:"The road runs along a row of garages under the building.",
  n:"Keep straight on and look for the archway under the building.",
  go:[{x:.53,y:.6,to:"b-arch",l:"Straight on"},{x:.08,y:.6,to:"b-street",l:"Back"}]},
 {id:"b-arch", t:"Archway", look:.35,
  d:"Here the building bridges over the road like an arch.",
  n:"Go under the archway.",
  go:[{x:.35,y:.55,to:"b-undercroft",l:"Under the arch"},{x:.08,y:.6,to:"b-garages",l:"Back"}]},
 {id:"b-undercroft", t:"Covered area with the bins", look:.7,
  d:"On your right is a covered area with large bins and a concrete pillar.",
  n:"Walk into the covered area – the Main Entrance is inside it.",
  go:[{x:.7,y:.56,to:"b-entrance",l:"Covered area"},{x:.15,y:.6,to:"b-arch",l:"Back"}]},
 {id:"b-entrance", t:"Main Entrance", look:.62,
  d:"The glass door with the green “Main Entrance” sign. The entry panel is on the right of the door.",
  n:"Open the door with the entry code from your check-in message, then go in to the lifts.",
  go:[{x:.6,y:.48,to:"b-lobby",l:"Go in"},{x:.1,y:.6,to:"b-undercroft",l:"Back"}],
  info:[{x:.67,y:.42,l:"Entry panel",d:"Door and entry panel at the main entrance.",p:[PH+"ph-main-door-b.jpg",PH+"ph-entry-panel-b.jpg"]}]},
 {id:"b-lobby", t:"Lift lobby (ground floor)", look:.6,
  d:"Inside the lobby there are two lifts.",
  n:"Take a lift and press 4 – the flat is on the 4th floor.",
  go:[{x:.57,y:.52,to:"f4-lifts",l:"Lift to floor 4"},{x:.13,y:.55,to:"b-entrance",l:"Back outside"}],
  info:[{x:.64,y:.66,l:"Press 4",d:"In the lift, press 4.",p:[PH+"ph-lifts-b.jpg",PH+"ph-lift-4.jpg"]}]},

 /* ---- 4th floor, shared by both routes ---- */
 {id:"f4-lifts", t:"4th floor – out of the lift", look:.12,
  d:"You are on the 4th floor. Daylight comes in from the open walkway on the left.",
  n:"Walk out to the open-air walkway.",
  go:[{x:.12,y:.52,to:"f4-walkway",l:"To the walkway"},{x:.58,y:.56,to:"@lobby",l:"Lift down"}]},
 {id:"f4-walkway", t:"4th floor walkway", look:.8,
  d:"An open walkway with glass railings and a view over London.",
  n:"Walk along the walkway (right) to the white door number 43.",
  go:[{x:.8,y:.62,to:"f4-door",l:"To door 43"},{x:.08,y:.6,to:"f4-lifts",l:"Back to lifts"}],
  info:[{x:.86,y:.45,l:"Walkway",d:"Follow the walkway to number 43.",p:[PH+"ph-walkway.jpg"]}]},
 {id:"f4-door", t:"Door 43 and the key box", look:.7,
  d:"This is your front door, number 43. The black key box is on the wall just left of the door, under the doorbell camera.",
  n:"Open the key box with your code, take the keys and open door 43.",
  go:[{x:.77,y:.5,to:"f4-door-open",l:"Open door 43"},{x:.1,y:.6,to:"f4-walkway",l:"Back"}],
  info:[{x:.665,y:.47,l:"Key box",d:"Enter your code on the key box, then lift the cover to take the keys. Please put the keys back and close it when you leave.",p:[PH+"ph-flat-43.jpg",PH+"ph-keybox-closed.jpg",PH+"ph-keybox-open.jpg"]}]},
 {id:"f4-door-open", t:"Welcome!", look:.72,
  d:"The door is open – you can see the hallway and the stairs inside.",
  n:"Step inside. The stairs lead up to the rooms.",
  go:[{x:.72,y:.55,to:"in-hall",l:"Go inside"},{x:.1,y:.6,to:"f4-walkway",l:"Walkway"}],
  info:[{x:.655,y:.53,l:"Key box",d:"The key box next to the door.",p:[PH+"ph-keybox-open.jpg",PH+"ph-door-open.jpg"]}]},

 /* ---- Inside the flat ---- */
 {id:"in-hall", t:"Entrance hall", look:.4,
  d:"Your private entrance hall: a chest of drawers, umbrellas and the front door behind you.",
  n:"Go up the stairs on the left to the rooms.",
  go:[{x:.11,y:.55,to:"in-landing",l:"Up the stairs"},{x:.68,y:.55,to:"f4-door-open",l:"Front door",arrive:1}]},
 {id:"in-landing", t:"Top of the stairs", look:.3,
  d:"Upstairs. The kitchen corner with the washing machine is on your left.",
  n:"Go along the hallway to the living room, bedroom and bathroom.",
  go:[{x:.3,y:.52,to:"in-corridor",l:"Hallway"},{x:.16,y:.62,to:"in-kitchen",l:"Kitchen"},{x:.9,y:.75,to:"in-hall",l:"Stairs down"}]},
 {id:"in-corridor", t:"Upstairs hallway", look:.6,
  d:"The living room is straight ahead, the bathroom on the right, the bedroom behind you on the left.",
  n:"Choose a room.",
  go:[{x:.67,y:.55,to:"in-living",l:"Living room"},{x:.87,y:.55,to:"in-bathroom",l:"Bathroom"},
      {x:.1,y:.55,to:"in-bedroom",l:"Bedroom"},{x:.17,y:.62,to:"in-landing",l:"Stairs & kitchen"}],
  info:[{x:.4,y:.45,l:"Storage",d:"Built-in cupboards – room for luggage.",p:[I+"storage.jpg",I+"storage-2.jpg"]}]},
 {id:"in-living", t:"Living room", look:.3,
  d:"Bright lounge with a large smart TV and a double sofa bed.",
  n:"Tap + for a closer look, or go back to the hallway.",
  go:[{x:.85,y:.55,to:"in-corridor",l:"Hallway"}],
  info:[{x:.21,y:.33,l:"Smart TV",d:"Large wall-mounted smart TV.",p:[I+"d-living-tv.jpg",I+"d-living.jpg"]},
        {x:.45,y:.62,l:"Sofa bed",d:"Opens into a comfortable double bed.",p:[I+"d-sofabed.jpg",I+"d-sofabed-2.jpg"]},
        {x:.33,y:.3,l:"Window",d:"Big windows with sheer and blackout curtains.",p:[I+"living-window.jpg"]}]},
 {id:"in-kitchen", t:"Kitchen", look:.3,
  d:"Fully equipped: oven, hob, kettle, toaster and washing machine.",
  n:"Tap + for a closer look, or go back to the hallway.",
  go:[{x:.82,y:.55,to:"in-corridor",l:"Hallway"}],
  info:[{x:.1,y:.33,l:"Oven",d:"Mini oven, pots and pans.",p:[I+"kitchen-oven.jpg",I+"kitchen-cupboard-pans.jpg"]},
        {x:.27,y:.72,l:"Sink",d:"Sink with drying rack.",p:[I+"kitchen-sink.jpg",I+"d-kitchen.jpg"]},
        {x:.1,y:.75,l:"Tea & coffee",d:"Kettle, toaster, tea and basics.",p:[I+"kitchen-tea.jpg"]},
        {x:.3,y:.28,l:"Cupboards",d:"Plates, bowls, glasses and mugs.",p:[I+"kitchen-cupboard-plates.jpg",I+"kitchen-cupboard-bowls.jpg",I+"kitchen-cupboard-glasses.jpg"]},
        {x:.45,y:.75,l:"Hob, washer & fridge",d:"Induction hob, washing machine and fridge.",p:[I+"d-kitchen-hob.jpg",I+"kitchen-fridge.jpg"]}]},
 {id:"in-bedroom", t:"Bedroom", look:.45,
  d:"Double bed, work desk and a large mirrored wardrobe.",
  n:"Tap + for a closer look, or go back to the hallway.",
  go:[{x:.1,y:.55,to:"in-corridor",l:"Hallway"}],
  info:[{x:.25,y:.78,l:"Double bed",d:"Comfortable double bed by the window.",p:[I+"bedroom-bed.jpg",I+"bedroom-bed-2.jpg",I+"bedroom.jpg"]},
        {x:.5,y:.35,l:"Window",d:"Bright room with blackout curtains.",p:[I+"bedroom-window.jpg"]},
        {x:.8,y:.8,l:"Desk",d:"Work desk with shelves.",p:[I+"bedroom-desk.jpg"]},
        {x:.94,y:.55,l:"Wardrobe",d:"Mirrored sliding wardrobe.",p:[I+"bedroom-wardrobe.jpg"]}]},
 {id:"in-bathroom", t:"Bathroom", look:.4,
  d:"Marble shower room with rainfall shower. Towels provided.",
  n:"Tap + for a closer look, or go back to the hallway.",
  go:[{x:.85,y:.6,to:"in-corridor",l:"Hallway"}],
  info:[{x:.07,y:.35,l:"Towels",d:"Fresh towels, toilet paper and a hairdryer.",p:[I+"bathroom-towels.jpg"]},
        {x:.33,y:.55,l:"Sink & mirror",d:"Basin, mirror and shelves.",p:[I+"bathroom.jpg",I+"bathroom-2.jpg"]},
        {x:.55,y:.45,l:"Shower",d:"Rainfall shower with shampoo, conditioner and body wash.",p:[I+"bathroom-shower.jpg"]}]}
];
const INSIDE = ["in-hall","in-landing","in-corridor","in-living","in-kitchen","in-bedroom","in-bathroom"];
const ROUTES = {
  hammersmith:{n:"Arriving from Hammersmith", lobby:"h-lobby",
    s:["h-street","h-road","h-passage","h-deck","h-entrance","h-lobby","f4-lifts","f4-walkway","f4-door","f4-door-open",...INSIDE]},
  barons:{n:"Arriving from Barons Court", lobby:"b-lobby",
    s:["b-street","b-garages","b-arch","b-undercroft","b-entrance","b-lobby","f4-lifts","f4-walkway","f4-door","f4-door-open",...INSIDE]},
  inside:{n:"Inside the flat", lobby:null, s:INSIDE}
};
/* ---------- translations (3d-tour/i18n/<lang>.js, built by scripts/js_i18n.py) ---------- */
const LANG=window.TOUR_LANG||"", TT=window.TOUR_T||{}, tr=x=>TT[x]||x;
if(LANG){
  S.forEach(r=>{r.t=tr(r.t);r.d=tr(r.d);r.n=tr(r.n);(r.go||[]).forEach(g=>g.l=tr(g.l));(r.info||[]).forEach(h=>{h.l=tr(h.l);h.d=tr(h.d);});});
  Object.values(ROUTES).forEach(o=>o.n=tr(o.n));
  const H=document.documentElement; H.lang=LANG==="zh"?"zh-CN":LANG; if(LANG==="ar")H.dir="rtl";
  document.title=tr(document.title);
  document.querySelectorAll("h1,.sub,.hint,.nx b,#prev,#next,.cta b,.cta a").forEach(e=>e.textContent=tr(e.textContent));
  const c=document.querySelector(".cta div"); if(c&&c.lastChild&&c.lastChild.nodeType===3)c.lastChild.nodeValue=" "+tr(c.lastChild.nodeValue.trim());
  const a=document.querySelector(".cta a"); if(a)a.href="/"+LANG+"/#book";
  document.querySelectorAll("[aria-label]").forEach(e=>e.setAttribute("aria-label",tr(e.getAttribute("aria-label"))));
}
const stepTxt=(n,i,t)=>tr("{r} · step {i} of {n}").replace("{r}",n).replace("{i}",i).replace("{n}",t);
/* ============================================== */
const $=id=>document.getElementById(id), byId={};
S.forEach(r=>byId[r.id]=r);
const qs=new URLSearchParams(location.search);
const RK=ROUTES[qs.get("route")]?qs.get("route"):"hammersmith", R=ROUTES[RK];
const LIST=R.s.map(id=>byId[id]);

/* HD panoramas only where the graphics card can hold them */
let HD=false;
try{const c=document.createElement("canvas"),gl=c.getContext("webgl")||c.getContext("experimental-webgl");
  HD=!!gl&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=8192&&Math.min(screen.width,screen.height)>=700;}catch(e){}
const src=r=>P+(HD?"hd/":"")+r.id+".jpg";

const VFOV=70; // vertical field covered by a phone panorama (approx.)
const AR={"b-arch": 3.23, "b-entrance": 3.433, "b-garages": 3.314, "b-lobby": 3.391, "b-street": 3.29, "b-undercroft": 3.442, "f4-door": 3.593, "f4-door-open": 3.782, "f4-lifts": 3.251, "f4-walkway": 4.289, "h-deck": 3.241, "h-entrance": 3.382, "h-lobby": 3.346, "h-passage": 3.282, "h-road": 3.341, "h-street": 3.568, "in-bathroom": 3.333, "in-bedroom": 3.973, "in-corridor": 3.319, "in-hall": 3.703, "in-kitchen": 3.782, "in-landing": 3.584, "in-living": 3.293}; // width/height of each panorama
const dims={}; Object.keys(AR).forEach(k=>dims[k]={w:AR[k],h:1});
const fov=r=>{const d=dims[r.id]; if(r.hfov) return {h:r.hfov,v:r.vfov}; return {h:Math.min(360,VFOV*d.w/d.h),v:VFOV};};
const yaw=(r,x)=>(x-.5)*fov(r).h, pitch=(r,y)=>(.5-y)*fov(r).v;
const target=g=>g.to==="@lobby"?R.lobby:g.to;

function tip(div,a){ div.classList.add("hs",a.k); div.innerHTML=`<span class="b"><span class="r">${a.k==="info"?"+":"➜"}</span><span class="l"></span></span>`;
  div.querySelector(".l").textContent=a.l; div.setAttribute("role","button"); div.setAttribute("aria-label",tr(a.k==="info"?"Photos: ":"Walk to ")+a.l); }

function build(){
  const scenes={};
  LIST.forEach(r=>{
    const f=fov(r), full=f.h>=359;
    const gos=(r.go||[]).filter(g=>{const t=target(g); return t&&R.s.includes(t);});
    scenes[r.id]={type:"equirectangular", panorama:src(r), haov:f.h, vaov:f.v, vOffset:0,
      yaw:yaw(r,r.look??.5), pitch:0, hfov:Math.min(90,f.h), minHfov:35, maxHfov:Math.min(110,f.h), avoidShowingBackground:true,
      minYaw:full?-180:-f.h/2, maxYaw:full?180:f.h/2, minPitch:-f.v/2, maxPitch:f.v/2, title:"",
      hotSpots:[
        ...gos.map(g=>{const t=byId[target(g)]; return {type:"scene",sceneId:t.id,yaw:yaw(r,g.x),pitch:pitch(r,g.y),
           targetYaw:yaw(t,t.look??.5),targetPitch:0,cssClass:"hs",createTooltipFunc:tip,createTooltipArgs:{k:"go",l:g.l}};}),
        ...(r.info||[]).filter(h=>h.p.length).map(h=>({type:"info",yaw:yaw(r,h.x),pitch:pitch(r,h.y),cssClass:"hs",
           createTooltipFunc:tip,createTooltipArgs:{k:"info",l:h.l},clickHandlerFunc:()=>openLb(h),clickHandlerArgs:h}))]};
  });
  const start=(location.hash.match(/^#([\w-]+)/)||[])[1];
  const v=pannellum.viewer("pano",{default:{firstScene:R.s.includes(start)?start:R.s[0],autoLoad:true,sceneFadeDuration:900,showControls:true,
    showFullscreenCtrl:true,compass:false,mouseZoom:"fullscreenonly",strings:{loadingLabel:tr("Loading...")}},scenes});
  v.on("scenechange",show); show(v.getScene()); window.tour=v;
  v.on("mousedown",()=>$("hint").style.opacity=0); v.on("touchstart",()=>$("hint").style.opacity=0);
}
function show(id){
  const r=byId[id], i=R.s.indexOf(id);
  $("cs").textContent=stepTxt(R.n,i+1,R.s.length);
  $("ct").textContent=r.t; $("cd").textContent=r.d; $("cn").textContent=r.n;
  $("prev").disabled=i<=0; $("next").disabled=i>=R.s.length-1;
  [...$("strip").children].forEach(b=>{const on=b.dataset.id===id; b.classList.toggle("on",on); b.setAttribute("aria-current",on?"true":"false"); if(on){const st=b.parentElement;const l=b.offsetLeft-st.offsetLeft,rr=l+b.offsetWidth;if(l<st.scrollLeft)st.scrollLeft=l;else if(rr>st.scrollLeft+st.clientWidth)st.scrollLeft=rr-st.clientWidth;}});
  try{history.replaceState(null,"",location.pathname+location.search+"#"+id);}catch(e){}
}
const step=d=>{const i=R.s.indexOf(window.tour.getScene())+d; if(i>=0&&i<R.s.length) window.tour.loadScene(R.s[i]);};
$("prev").onclick=()=>step(-1); $("next").onclick=()=>step(1);
$("cx").onclick=()=>$("card").classList.toggle("min");
LIST.forEach((r,i)=>{const b=document.createElement("button"); b.dataset.id=r.id; b.textContent=`${i+1}. ${r.t}`; b.onclick=()=>window.tour.loadScene(r.id); $("strip").appendChild(b);});
/* route tabs (standalone page) */
Object.entries(ROUTES).forEach(([k,o])=>{const a=document.createElement("a"); a.href="?route="+k+(LANG?"&lang="+LANG:""); a.textContent=o.n; if(k===RK){a.className="on";a.setAttribute("aria-current","page");} $("tabs").appendChild(a);});

/* lightbox */
let set=null,ix=0;
function openLb(h){set=h;ix=0;draw();$("lb").classList.add("open");$("lx").focus();}
function draw(){const p=set.p; $("li").src=p[ix]; $("li").alt=set.l; $("lt").textContent=set.l; $("ld").textContent=set.d||"";
  $("ln").textContent=p.length>1?`${ix+1} / ${p.length}`:""; $("lp").style.display=$("lnx").style.display=p.length>1?"":"none";}
const close=()=>$("lb").classList.remove("open");
$("lx").onclick=close; $("lb").addEventListener("click",e=>{if(e.target.id==="lb")close();});
$("lp").onclick=()=>{ix=(ix-1+set.p.length)%set.p.length;draw();}; $("lnx").onclick=()=>{ix=(ix+1)%set.p.length;draw();};
document.addEventListener("keydown",e=>{if(!$("lb").classList.contains("open"))return; if(e.key==="Escape")close(); if(e.key==="ArrowRight")$("lnx").click(); if(e.key==="ArrowLeft")$("lp").click();});

build();
setTimeout(()=>$("hint").style.opacity=0,7000);
}
