/* Imperative three.js viewer (three r147 classic scripts loaded on demand from /public/lib).
   It drives the #v3 overlay rendered by <Viewer3D/>: plan-based 3D, the furnished A0-1 house and the residence model. */
import { REAL, typeName, floorArea as sho, asset } from "../lib/format.js";
const $ = (s) => document.querySelector(s);
let WALLS = null;
const H = { units: () => [], status: () => "dispo", onBloc: () => {}, onClose: () => {} };
export function configureViewer(h) { Object.assign(H, h); }
let T3=null;const V={};window.__V=V;
const addScript=(src,optional)=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=optional?res:rej;document.head.appendChild(s)});
function load3(){if(T3)return T3;let n=0;const tick=p=>p.then(r=>{n++;setLoad(null,.05+.4*n/11);return r});T3=tick(addScript(asset("lib/three.min.js"))).then(()=>Promise.all([tick(addScript(asset("lib/OrbitControls.js"))),tick(addScript(asset("lib/RoomEnvironment.js"),true)),tick(addScript(asset("lib/GLTFLoader.js"),true)),tick(addScript(asset("lib/DRACOLoader.js"),true)),tick(addScript(asset("lib/RoundedBoxGeometry.js"),true)),tick(addScript(asset("lib/BufferGeometryUtils.js"))),tick(addScript(asset("real3d.js")+"?v="+__BUILD__)),tick(addScript(asset("site3d.js")+"?v="+__BUILD__)),WALLS?0:fetch(asset("walls.json")).then(r=>r.json()).then(w=>{WALLS=w})])).catch(e=>{T3=null;throw e});return T3}
/* loading screen: progress line + status, fed by the scripts and by every model three.js loads */
let LP=0;
function showLoad(t,p){const el=$("#v3load");if(!el)return;el.style.display="grid";el.classList.remove("out","err");LP=0;setLoad(t,p||0)}
function setLoad(t,p){const el=$("#v3load");if(!el)return;if(p===-1){el.classList.add("err");const q=el.querySelector(".ld-t");if(q)q.textContent=t;return}if(t){const q=el.querySelector(".ld-t");if(q)q.textContent=t}if(p!=null){LP=Math.max(LP,Math.min(1,p));const b=el.querySelector(".ld-bar i");if(b)b.style.transform=`scaleX(${LP})`;const pc=el.querySelector(".ld-pc");if(pc)pc.textContent=String(Math.round(LP*100)).padStart(2,"0")+" %"}}
function hideLoad(){const el=$("#v3load");if(!el)return;setLoad(null,1);el.classList.add("out");setTimeout(()=>{el.style.display="none";el.classList.remove("out")},700)}
function hookLoading(a,b){const T=window.THREE;if(!T)return;T.DefaultLoadingManager.onProgress=(u,l,t)=>setLoad(null,a+(b-a)*l/Math.max(1,t))}
function v3ui(title,sub,modes,hint){
  $("#v3t").textContent=title;$("#v3s").textContent=sub;$("#v3h").textContent=hint;
  $("#v3modes").innerHTML=modes.map(m=>`<button class="tg" data-m="${m[0]}" aria-pressed="${!!m[2]}">${m[1]}</button>`).join("");
  $("#v3").classList.add("on");$("#v3").classList.remove("walk","realm");$("#v3labs").innerHTML="";document.body.style.overflow="hidden";
}
function v3init(){if(location.search.includes("debug3d"))window.__V=V;
  if(V.r)return;const T=THREE;const c=$("#v3c");
  V.r=new T.WebGLRenderer({canvas:c,antialias:true});V.r.setPixelRatio(Math.min(devicePixelRatio,2));
  V.r.shadowMap.enabled=true;V.r.shadowMap.type=T.PCFSoftShadowMap;V.r.outputEncoding=T.sRGBEncoding;V.r.toneMapping=T.ACESFilmicToneMapping;V.r.toneMappingExposure=.82;
  if(T.RoomEnvironment){try{const pm=new T.PMREMGenerator(V.r);V.env=pm.fromScene(new T.RoomEnvironment(),.04).texture}catch(e){V.env=null}}
  V.cam=new T.PerspectiveCamera(45,1,.05,800);V.ctl=new T.OrbitControls(V.cam,c);V.ctl.enableDamping=true;V.ctl.dampingFactor=.06;V.ctl.rotateSpeed=.55;V.ctl.zoomSpeed=.7;V.ctl.panSpeed=.6;V.ctl.maxPolarAngle=Math.PI/2.12;
  V.ctl.addEventListener("start",()=>{V.ctl.autoRotate=false;V.fly=null;V.idle=0});V.idle=0;
  const ro=new ResizeObserver(()=>{const w=c.clientWidth,h=c.clientHeight;if(!w)return;V.r.setSize(w,h,false);V.cam.aspect=w/h;V.cam.updateProjectionMatrix()});ro.observe(c);V.ro=ro;
  V.keys={};V.mv={};
  addEventListener("keydown",e=>{if($("#v3").classList.contains("on"))V.keys[e.key.toLowerCase()]=true});
  addEventListener("keyup",e=>{V.keys[e.key.toLowerCase()]=false});
  let drag=null;
  c.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};if(V.walk||V.touring){c.setPointerCapture(e.pointerId);V.dragging=true}});
  c.addEventListener("pointermove",e=>{if(V.site&&!drag)siteHover(e);if(!drag||!(V.walk||V.touring))return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(V.touring&&V.tour){V.tour.yo-=dx*.005;V.tour.po=Math.max(-1,Math.min(1,V.tour.po-dy*.005));return}V.yaw-=dx*.005;V.pitch=Math.max(-1.2,Math.min(1.2,V.pitch-dy*.005))});
  c.addEventListener("pointerup",e=>{V.dragging=false;if(drag&&V.site&&Math.abs(e.clientX-drag.sx)+Math.abs(e.clientY-drag.sy)<6)siteClick(e);drag=null});
  c.addEventListener("wheel",e=>{if(V.touring){e.preventDefault();V.wheel=(V.wheel||0)+Math.sign(e.deltaY)*.35}},{passive:false});
  document.querySelectorAll(".pad button").forEach(b=>{const k=b.dataset.mv;b.addEventListener("pointerdown",e=>{e.preventDefault();V.mv[k]=true});["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>{V.mv[k]=false}))});
}
function v3clear(){
  cancelAnimationFrame(V.raf);
  if(V.scene)V.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){[].concat(o.material).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});
  V.scene=new THREE.Scene();V.walk=false;V.touring=false;V.tour=null;$("#v3")&&$("#v3").classList.remove("touring");V.site=null;V.labels=[];V.fly=null;V.intro=null;V.podium=null;clearTimeout(V.introAuto);$("#v3")&&$("#v3").classList.remove("intro");V.mm=null;V.cardHide&&V.cardHide();const mm=$("#v3map");if(mm)mm.innerHTML="";V.real=null;V.eye=1.6;
}
function lights(span,sky){
  const T=THREE,s=V.scene;s.background=new T.Color(sky);
  s.add(new T.HemisphereLight(0xffffff,0xcfc8b8,.78));
  const d=new T.DirectionalLight(0xfff6e8,.85);d.position.set(span*.45,span*1.1,span*.35);d.castShadow=true;
  const sc=d.shadow.camera;sc.left=sc.bottom=-span;sc.right=sc.top=span;sc.near=.5;sc.far=span*4;d.shadow.mapSize.set(2048,2048);d.shadow.bias=-.0006;d.shadow.normalBias=.02;s.add(d);
}
function aoInit(){if(!window.makeAO||!V.site)return;try{V.ao&&V.ao.dispose();V.ao=window.makeAO(V.r,V.scene,V.cam);V.aoOn=!!V.ao}catch(e){console.warn("ao",e);V.ao=null;V.aoOn=false}}
function loop(){
  const T=THREE,clk=new T.Clock();
  const tick=()=>{V.raf=requestAnimationFrame(tick);const dtm=Math.min(clk.getDelta(),.05);
    if(V.intro)introStep(dtm);else if(V.fly)flyStep(dtm);else if(V.touring)tourStep(dtm);else if(V.walk)walkStep(dtm);else{V.ctl.update();if(V.site){V.idle+=dtm;if(V.idle>14&&!V.ctl.autoRotate){V.ctl.autoRotate=true;V.ctl.autoRotateSpeed=.35}}}
    if(V.site){siteLabels();siteMapCam();V.siteInfo&&V.siteInfo.update&&V.siteInfo.update(V.cam)}
    if(V.site&&V.ao&&V.aoOn)V.ao.render();else V.r.render(V.scene,V.cam)};tick();
}
async function open3D(u,src){
  v3ui(`${u.id} en 3D`,`${typeName(u.type)} · ${u.imgs.find(i=>i.src===src)?.label||""} · illustration d'après le plan, non contractuelle`,[["orbit","Maquette",true],["walk","Visite"]].concat(u.imgs.length>1?u.imgs.map(i=>["lv:"+i.src,i.label.replace("Rez-de-chaussée","RDC"),false]):[]),"Glissez pour tourner · pincez ou molette pour zoomer");
  showLoad("Chargement du logement",.05);
  try{await load3()}catch(e){setLoad("La 3D n'a pas pu se charger. Vérifiez la connexion internet.",-1);return}
  v3init();buildUnit(u,src);hideLoad();
}
function buildUnit(u,src){
  v3clear();const T=THREE,m=WALLS[src];if(!m){$("#v3load").style.display="grid";setLoad("Pas de modèle 3D pour ce plan.",-1);return}
  let x0=1e9,y0=1e9,x1=0,y1=0;m.r.forEach(r=>{x0=Math.min(x0,r[0]);y0=Math.min(y0,r[1]);x1=Math.max(x1,r[0]+r[2]);y1=Math.max(y1,r[1]+r[3])});
  const c=Math.sqrt(sho(u,src)/((x1-x0)*(y1-y0))),W=m.w*c,H=m.h*c,WH=2.7,span=Math.max(W,H);
  V.cell=c;V.W=W;V.H=H;V.gw=m.w;V.gh=m.h;V.ox=m.w/2;V.oz=m.h/2;V.cur={u,src};V.home=null;
  lights(span,0xe9eef0);
  const tex=new T.TextureLoader().load(asset("img/floor/"+src));tex.encoding=T.sRGBEncoding;tex.anisotropy=V.r.capabilities.getMaxAnisotropy();
  const fl=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map:tex,roughness:.92}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;V.scene.add(fl);
  const gr=new T.Mesh(new T.PlaneGeometry(span*6,span*6),new T.MeshStandardMaterial({color:0xe3ddd0,roughness:1}));gr.rotation.x=-Math.PI/2;gr.position.y=-.02;gr.receiveShadow=true;V.scene.add(gr);
  const box=new T.BoxGeometry(1,1,1),n=m.r.length;
  const wm=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:0xf5f2ec,roughness:.82}),n),cap=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:0x3a3160,roughness:.7}),n);
  const o=new T.Object3D();V.grid=new Uint8Array(m.w*m.h);
  m.r.forEach((r,i)=>{const cx=(r[0]+r[2]/2)*c-W/2,cz=(r[1]+r[3]/2)*c-H/2,sx=Math.max(r[2]*c,.06),sz=Math.max(r[3]*c,.06);
    o.position.set(cx,WH/2,cz);o.scale.set(sx,WH,sz);o.updateMatrix();wm.setMatrixAt(i,o.matrix);
    o.position.set(cx,WH+.006,cz);o.scale.set(sx+.002,.012,sz+.002);o.updateMatrix();cap.setMatrixAt(i,o.matrix);
    for(let y=r[1];y<r[1]+r[3];y++)for(let x=r[0];x<r[0]+r[2];x++)V.grid[y*m.w+x]=1});
  wm.castShadow=wm.receiveShadow=true;V.scene.add(wm,cap);
  V.cam.position.set(0,span*.95,span*.78);V.ctl.target.set(0,0,0);V.ctl.minDistance=2;V.ctl.maxDistance=span*3;V.ctl.enabled=true;V.ctl.autoRotate=false;V.ctl.update();
  // start point for the visit: free cell nearest the walls' centre
  const gx=Math.round((x0+x1)/2),gy=Math.round((y0+y1)/2);let best=null,bd=1e9;
  for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){if(!free(x*c-W/2,y*c-H/2))continue;const d=(x-gx)**2+(y-gy)**2;if(d<bd){bd=d;best=[x,y]}}
  V.start=best?[best[0]*c-W/2,best[1]*c-H/2]:[0,0];
  document.querySelectorAll("#v3modes .tg").forEach(b=>{const k=b.dataset.m;if(k.startsWith("lv:"))b.setAttribute("aria-pressed",k.slice(3)===src);else b.setAttribute("aria-pressed",k==="orbit")});
  $("#v3s").textContent=`${typeName(u.type)} · ${u.imgs.find(i=>i.src===src)?.label||""} · illustration d'après le plan, non contractuelle`;
  $("#v3h").textContent="Glissez pour tourner · pincez ou molette pour zoomer";
  loop();
}
function free(x,z){const c=V.cell,r=.22;for(const[dx,dz]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const gx=Math.floor((x+dx)/c+V.ox),gz=Math.floor((z+dz)/c+V.oz);if(gx<0||gz<0||gx>=V.gw||gz>=V.gh)return false;if(V.grid[gz*V.gw+gx])return false}return true}
function setWalk(on){
  if(on&&V.touring)setTour(false);if(!on&&V.touring){V.walk=false;return}
  V.walk=on;$("#v3").classList.toggle("walk",on);
  if(V.real){const lvl=V.rlv==="1"?1:0,s=V.real.starts[lvl];V.grid=V.real.grids[lvl];V.start=[s.x,s.z];V.eye=s.y+1.6;V.real.groups.roof.visible=on?lvl===1:V.rlv==="all";V.real.groups.L[1].visible=on?true:V.rlv!=="0"}
  if(on){V.ctl.enabled=false;V.pos=[...V.start];V.yaw=0;V.pitch=-.08;V.cam.fov=V.real?62:70;$("#v3h").textContent="Glissez pour regarder · flèches ou ZQSD pour marcher"}
  else{V.ctl.enabled=true;V.cam.fov=45;if(V.home){V.cam.position.copy(V.home[0]);V.ctl.target.copy(V.home[1])}else{const s=Math.max(V.W,V.H);V.cam.position.set(0,s*.95,s*.78);V.ctl.target.set(0,0,0)}$("#v3h").textContent="Glissez pour tourner · pincez ou molette pour zoomer"}
  V.cam.updateProjectionMatrix();
  document.querySelectorAll("#v3modes .tg").forEach(b=>{const m=b.dataset.m;if(m==="walk")b.setAttribute("aria-pressed",on);else if(m==="orbit")b.setAttribute("aria-pressed",!on);else if(m==="tour")b.setAttribute("aria-pressed",false)});
}
function walkStep(d){
  const k=V.keys,f=(k.arrowup||k.z||k.w||V.mv.f?1:0)-(k.arrowdown||k.s||V.mv.b?1:0),t=(k.arrowleft||k.q||k.a||V.mv.l?1:0)-(k.arrowright||k.d||V.mv.r?1:0);
  V.yaw+=t*d*1.6;const sp=1.5*d*f,nx=V.pos[0]-Math.sin(V.yaw)*sp,nz=V.pos[1]-Math.cos(V.yaw)*sp;
  if(free(nx,V.pos[1]))V.pos[0]=nx;if(free(V.pos[0],nz))V.pos[1]=nz;
  V.cam.position.set(V.pos[0],V.eye,V.pos[1]);V.cam.rotation.set(V.pitch,V.yaw,0,"YXZ");
}


/* guided tour of the furnished house: a route through every room, planned on the walk grid so it never crosses a wall.
   It plays on its own; drag to look around (pauses), wheel/arrows to move along it, room buttons to jump. */
const TOUR=[
  {n:"Entrée",l:0,p:[181,96],t:[150,128]},
  {n:"Séjour",l:0,p:[126,140],t:[156,102],ty:-.45},
  {n:"Cuisine",l:0,p:[188,112],t:[252,135]},
  {n:"Salle à manger",l:0,p:[178,204],t:[122,206],ty:-.35},
  {n:"Salon jardin",l:0,p:[192,244],t:[128,296],ty:-.5},
  {n:"Escalier",l:0,p:[222,262],t:[222,190],stair:true},
  {n:"Palier",l:1,p:[188,196],t:[140,206],tl:0,ty:-.6},
  {n:"Chambre 3",l:1,p:[164,268],t:[124,296],ty:-.75},
  {n:"Chambre parentale",l:1,p:[154,142],t:[130,108],ty:-.8},
  {n:"Chambre 2",l:1,p:[210,150],t:[246,120],ty:-.8},
];
function tourGrid(l){
  const R=V.real,g=R.grids[l],w=R.gw,h=R.gh,r=5,o=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(g[y*w+x]){for(let yy=Math.max(0,y-r);yy<=Math.min(h-1,y+r);yy++)for(let xx=Math.max(0,x-r);xx<=Math.min(w-1,x+r);xx++)o[yy*w+xx]=1}
  return o;
}
function nearFree(G,w,h,x,y){x=Math.round(x);y=Math.round(y);if(!G[y*w+x])return[x,y];for(let d=1;d<25;d++)for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<w&&Y<h&&!G[Y*w+X])return[X,Y]}return[x,y]}
function astar(G,w,h,a,b){
  const N=w*h,gs=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),open=[],cl=new Uint8Array(N),S=a[1]*w+a[0],E=b[1]*w+b[0];
  const hh=i=>Math.hypot(i%w-b[0],(i/w|0)-b[1]);gs[S]=0;open.push([hh(S),S]);
  const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  while(open.length){let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;const[,c]=open.splice(bi,1)[0];if(c===E)break;if(cl[c])continue;cl[c]=1;
    const cx=c%w,cy=c/w|0;for(const[dx,dy,dc]of D){const X=cx+dx,Y=cy+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const n=Y*w+X;if(G[n]||cl[n])continue;const ng=gs[c]+dc;if(ng<gs[n]){gs[n]=ng;from[n]=c;open.push([ng+hh(n),n])}}}
  if(from[E]<0&&S!==E)return[a,b];const p=[];for(let c=E;c>=0;c=from[c]){p.push([c%w,c/w|0]);if(c===S)break}return p.reverse();
}
function sight(G,w,a,b){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let i=1;i<n;i++){const x=Math.round(a[0]+(b[0]-a[0])*i/n),y=Math.round(a[1]+(b[1]-a[1])*i/n);if(G[y*w+x])return false}return true}
function pull(G,w,p){if(p.length<3)return p;const o=[p[0]];let i=0;while(i<p.length-1){let j=p.length-1;while(j>i+1&&!sight(G,w,p[i],p[j]))j--;o.push(p[j]);i=j}return o}
function buildTour(){
  const T=THREE,R=V.real,C=R.cell,wx=x=>(x-R.ox)*C,wz=y=>(y-R.oz)*C,lv=V.realM.levels,eye=l=>lv[l].y0+1.58;
  const G=[tourGrid(0),tourGrid(1)],w=R.gw,h=R.gh,pts=[],marks=[];
  const add=(x,y,l,yy)=>{const v=new T.Vector3(wx(x),yy??eye(l),wz(y));if(!pts.length||pts[pts.length-1].distanceTo(v)>.05)pts.push(v)};
  TOUR.forEach((st,i)=>{
    const prev=TOUR[i-1];
    if(prev&&prev.stair){const sx=V.realM.stairs,cx=sx.x+sx.w/2,top=sx.y-sx.len;add(cx,sx.y-4,0);add(cx,top+20,0,lv[1].y0*.7+1.58);add(cx,top-2,1)}
    if(!prev||prev.l!==st.l){const a=nearFree(G[st.l],w,h,...st.p);add(...a,st.l)}
    else{const a=nearFree(G[st.l],w,h,...prev.p),b=nearFree(G[st.l],w,h,...st.p);pull(G[st.l],w,astar(G[st.l],w,h,a,b)).slice(1).forEach(q=>add(q[0],q[1],st.l))}
    marks.push({i:pts.length-1,st});
  });
  const curve=new T.CatmullRomCurve3(pts,false,"centripetal",.5),L=curve.getLength(),us=curve.getUtoTmapping?null:null;
  // arc length of each stop: nearest curve sample to its point
  const N=Math.max(200,Math.round(L*40)),samp=[];for(let k=0;k<=N;k++)samp.push(curve.getPointAt(k/N));
  const stops=marks.map(m=>{const P=pts[m.i];let bk=0,bd=1e9;samp.forEach((q,k)=>{const d=q.distanceToSquared(P);if(d<bd){bd=d;bk=k}});
    return{n:m.st.n,l:m.st.l,s:bk/N*L,t:new T.Vector3(wx(m.st.t[0]),eye(m.st.tl??m.st.l)+(m.st.ty??-.25),wz(m.st.t[1]))}});
  V.tour={curve,L,stops,s:0,play:true,dwell:0,cur:0,yo:0,po:0,idle:0,sweep:0};
  tourUI();
}
function tourUI(){
  const el=$("#v3tour");if(!el)return;const t=V.tour;
  el.innerHTML=`<div class="tr-rooms">${t.stops.map((s,i)=>`<button data-i="${i}">${s.n}</button>`).join("")}</div>
  <div class="tr-ctl"><button class="tr-b" data-a="prev" aria-label="Pièce précédente">‹</button><button class="tr-b tr-p" data-a="play" aria-label="Lecture ou pause"></button><button class="tr-b" data-a="next" aria-label="Pièce suivante">›</button>
  <div class="tr-name"><small>Pièce</small><b></b></div><div class="tr-bar"><i></i>${t.stops.map(s=>`<em style="left:${s.s/t.L*100}%"></em>`).join("")}</div></div>`;
  el.onclick=e=>{const b=e.target.closest("button");if(!b)return;const T_=V.tour;
    if(b.dataset.i){T_.goto=+b.dataset.i;T_.play=true;T_.dwell=0}
    else if(b.dataset.a==="play"){T_.play=!T_.play;T_.idle=0}
    else if(b.dataset.a==="next"){T_.goto=Math.min(T_.stops.length-1,T_.cur+1);T_.play=true;T_.dwell=0}
    else if(b.dataset.a==="prev"){T_.goto=Math.max(0,T_.cur-1);T_.play=true;T_.dwell=0}};
  el.querySelector(".tr-bar").onclick=e=>{const r=e.currentTarget.getBoundingClientRect();V.tour.s=clamp01((e.clientX-r.left)/r.width)*V.tour.L;V.tour.goto=null;V.tour.dwell=0};
}
const clamp01=v=>Math.max(0,Math.min(1,v));
function tourStep(d){
  const t=V.tour,T=THREE;if(!t)return;
  const k=V.keys;let man=(k.arrowup||k.z||k.w?1:0)-(k.arrowdown||k.s?1:0);if(V.mv.f)man=1;if(V.mv.b)man=-1;
  if(V.wheel){man+=V.wheel;V.wheel=0}
  if(man){t.play=false;t.goto=null;t.s=Math.max(0,Math.min(t.L,t.s+man*d*1.4))}
  // current room: last stop passed
  let ci=0;t.stops.forEach((s,i)=>{if(t.s>=s.s-.3)ci=i});t.cur=ci;
  if(t.goto!=null){const g=t.stops[t.goto].s,dir=Math.sign(g-t.s),sp=Math.min(Math.abs(g-t.s),d*(Math.abs(g-t.s)>6?3:1.2));t.s+=dir*sp;if(Math.abs(g-t.s)<.01){t.s=g;t.goto=null;t.dwell=.001}}
  else if(t.play&&!V.dragging){
    if(t.dwell>0){t.dwell+=d;if(t.dwell>5.5){t.dwell=0;if(ci===t.stops.length-1)t.play=false;else t.s+=.02}}
    else{const nx=t.stops.find(s=>s.s>t.s+.02);const step=d*.75;if(nx&&t.s+step>=nx.s){t.s=nx.s;t.dwell=.001}else t.s=Math.min(t.L,t.s+step);if(t.s>=t.L)t.play=false}
  }
  const u=t.s/t.L,P=t.curve.getPointAt(u),A=t.curve.getPointAt(Math.min(1,u+1.2/t.L));
  let fw=A.clone().sub(P);if(fw.lengthSq()<1e-6)fw.set(0,0,-1);fw.normalize();
  // near a stop, turn toward what the room is about; while dwelling, sweep gently across it
  let nb=null,nd=1e9;t.stops.forEach(s=>{const dd=Math.abs(s.s-t.s);if(dd<nd){nd=dd;nb=s}});
  const wgt=1-Math.min(1,nd/1.8),wt=wgt*wgt*(3-2*wgt);
  const tg=nb.t.clone().sub(P).normalize(),dir=fw.clone().lerp(tg,wt).normalize();
  if(t.dwell>0)t.sweep+=d;else t.sweep*=Math.pow(.2,d);
  const sw=t.dwell>0?Math.sin(t.sweep*.55)*.38:0;
  let yaw=Math.atan2(-dir.x,-dir.z)+sw,pitch=Math.asin(Math.max(-.9,Math.min(.9,dir.y)));
  // user look offset, eased back once the tour moves again
  if(!V.dragging&&t.play){t.yo*=Math.pow(.25,d);t.po*=Math.pow(.25,d)}
  V.yawS=V.yawS==null?yaw:V.yawS+angDiff(yaw,V.yawS)*(1-Math.pow(.02,d));V.pitS=V.pitS==null?pitch:V.pitS+(pitch-V.pitS)*(1-Math.pow(.02,d));
  V.cam.position.copy(P);V.cam.rotation.set(Math.max(-1.3,Math.min(1.3,V.pitS+t.po)),V.yawS+t.yo,0,"YXZ");
  const onUp=P.y>V.realM.levels[1].y0+.5;V.real.groups.roof.visible=onUp;V.real.groups.L[1].visible=true;
  // UI
  const el=$("#v3tour");if(el){if(el._c!==ci){el._c=ci;el.querySelector(".tr-name b").textContent=t.stops[ci].n;el.querySelectorAll(".tr-rooms button").forEach((b,i)=>b.setAttribute("aria-pressed",i===ci))}
    el.querySelector(".tr-bar i").style.transform=`scaleX(${t.s/t.L})`;const pp=el.querySelector(".tr-p");const st=t.play?"pause":"play";if(pp._s!==st){pp._s=st;pp.innerHTML=t.play?'<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'}}
}
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d};
function setTour(on){
  V.touring=on;$("#v3").classList.toggle("touring",on);
  if(on){V.walk=false;$("#v3").classList.remove("walk");V.ctl.enabled=false;V.cam.fov=66;V.cam.updateProjectionMatrix();V.yawS=null;V.pitS=null;if(V.tour){V.tour.play=true}
    $("#v3h").textContent="Glissez pour regarder autour · molette ou flèches pour avancer";}
  document.querySelectorAll("#v3modes .tg").forEach(b=>{const m=b.dataset.m;if(m==="tour")b.setAttribute("aria-pressed",on);if(on&&(m==="walk"||m==="orbit"))b.setAttribute("aria-pressed",false)});
}

/* detailed furnished model */
async function openReal(u){
  V.home=null;V.rlv="all";
  v3ui(`${u.id} · maison meublée en 3D`,`${typeName(u.type)} · illustration d'après les plans, non contractuelle`,[["tour","Visite guidée",true],["walk","Visite libre"],["orbit","Maquette"],["rl:all","Maison",true],["rl:0","RDC"],["rl:1","Étage"]],"Glissez pour regarder autour · molette ou flèches pour avancer");
  showLoad("Chargement de la maison",.05);$("#v3").classList.add("realm");
  let M;try{await load3();M=await fetch(asset(REAL[u.id])).then(r=>r.json())}catch(e){setLoad("La 3D n'a pas pu se charger. Vérifiez la connexion internet.",-1);return}
  v3init();v3clear();const T=THREE,s=V.scene;
  {const c=document.createElement("canvas");c.width=4;c.height=256;const g=c.getContext("2d"),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,"#3c6aa3");gr.addColorStop(.4,"#8fa9c9");gr.addColorStop(.66,"#e9b892");gr.addColorStop(.86,"#f6a970");gr.addColorStop(1,"#f9c48c");g.fillStyle=gr;g.fillRect(0,0,4,256);const bt=new T.CanvasTexture(c);bt.encoding=T.sRGBEncoding;s.background=bt}
  s.fog=new T.Fog(0xf2c49a,55,165);V.r.toneMappingExposure=.92;if(V.env){s.environment=warmEnv()}
  s.add(new T.HemisphereLight(0xd9d6e2,0xb07a52,V.env?.28:.7));
  const sun=new T.DirectionalLight(0xff9a52,V.env?3.7:3);sun.position.set(-15,5.2,-7);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=sc.bottom=-16;sc.right=sc.top=16;sc.near=1;sc.far=60;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;s.add(sun);
  setLoad("Mise en place des meubles",.5);hookLoading(.5,.95);
  V.real=await window.REAL3D.build(T,s,V.r,M);
  s.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>{if(m&&"envMapIntensity"in m)m.envMapIntensity=Math.min(m.envMapIntensity??1,.4)})});
  V.cell=V.real.cell;V.gw=V.real.gw;V.gh=V.real.gh;V.ox=V.real.ox;V.oz=V.real.oz;V.grid=V.real.grids[0];
  V.real.groups.roof.visible=true;
  V.cam.fov=45;V.cam.updateProjectionMatrix();V.cam.position.set(-17,9,15);V.ctl.target.set(-1,2.5,0);V.ctl.minDistance=1.5;V.ctl.maxDistance=45;V.ctl.enabled=true;V.ctl.autoRotate=false;V.ctl.update();
  V.home=[V.cam.position.clone(),V.ctl.target.clone()];
  V.realM=M;try{buildTour()}catch(e){console.warn("tour",e)}
  realIntro(u);hideLoad();loop();
}
/* opening of the guided visit: the duplex shown whole, on a round podium in a studio light, the camera turning
   slowly around it — then a flight in through the garden to the first stop of the tour */
/* a sunset sky to light and reflect from: blue-grey zenith, orange horizon, warm ground, a bright low sun */
function warmEnv(){if(V.envWarm)return V.envWarm;const T=THREE,sc=new T.Scene(),g=new T.SphereGeometry(10,48,24),p=g.attributes.position,c=[],top=new T.Color(0xaab6cc),hor=new T.Color(0xffa866),bot=new T.Color(0x5e4030),col=new T.Color();for(let i=0;i<p.count;i++){const y=p.getY(i)/10;if(y>0)col.copy(hor).lerp(top,Math.pow(y,.5));else col.copy(hor).lerp(bot,Math.min(1,-y*3.5));c.push(col.r,col.g,col.b)}g.setAttribute("color",new T.Float32BufferAttribute(c,3));sc.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));const sd=new T.Mesh(new T.SphereGeometry(1.1,16,8),new T.MeshBasicMaterial({color:new T.Color(7,3.4,1.3)}));sd.position.set(-8.4,2.9,-3.9);sc.add(sd);const pm=new T.PMREMGenerator(V.r);V.envWarm=pm.fromScene(sc,.02).texture;pm.dispose();return V.envWarm}
function realIntro(u){
  const T=THREE,s=V.scene;V.podHide=[];V.real.groups.ground.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.width>=200){o.visible=false;V.podHide.push(o)}});const box=new T.Box3(),bb=new T.Box3();[V.real.groups.ground,...V.real.groups.L].forEach(g=>{g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh&&o.visible){bb.setFromObject(o);const d=bb.getSize(new T.Vector3());if(Math.hypot(d.x,d.z)<70)box.union(bb)}})});const c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3()),R=Math.hypot(sz.x,sz.z)/2*1.03;
  const g=new T.Group();g.position.set(c.x,0,c.z);s.add(g);V.podium=g;
  const mat=(o)=>new T.MeshStandardMaterial(o);
  const top=new T.Mesh(new T.CylinderGeometry(R,R*.995,.7,160),mat({color:0xf6f1e9,roughness:.55}));top.position.y=-.43;top.receiveShadow=true;g.add(top);
  const step=new T.Mesh(new T.CylinderGeometry(R*.94,R*.9,.5,160),mat({color:0xece4d8,roughness:.7}));step.position.y=-.95;g.add(step);
  const glow=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});const ring=new T.Mesh(new T.TorusGeometry(R*1.002,.03,10,260),glow);ring.rotation.x=Math.PI/2;ring.position.y=-.02;g.add(ring);
  const vio=new T.MeshBasicMaterial({color:0xb7a6ec,transparent:true,opacity:.85,toneMapped:false});const r2=new T.Mesh(new T.TorusGeometry(R*1.12,.018,8,260),vio);r2.rotation.x=Math.PI/2;r2.position.y=-.75;g.add(r2);V.podRing=r2;
  const r3=new T.Mesh(new T.TorusGeometry(R*1.24,.012,8,260),vio.clone());r3.material.opacity=.45;r3.rotation.x=Math.PI/2;r3.position.y=-1.4;g.add(r3);V.podRing2=r3;
  const sc=document.createElement("canvas");sc.width=sc.height=256;const sg=sc.getContext("2d"),gr=sg.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,"rgba(30,28,40,.42)");gr.addColorStop(.55,"rgba(30,28,40,.16)");gr.addColorStop(1,"rgba(30,28,40,0)");sg.fillStyle=gr;sg.fillRect(0,0,256,256);
  const sh=new T.Mesh(new T.PlaneGeometry(R*3.4,R*3.4),new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=-2.6;g.add(sh);
  const fl=new T.Mesh(new T.CircleGeometry(400,64),mat({color:0xe9dfd1,roughness:1}));fl.rotation.x=-Math.PI/2;fl.position.y=-2.62;g.add(fl);V.podFloor=fl;
  // studio light: soft gradient behind, matching haze
  V.skyBg=s.background;V.skyFog=s.fog;const bc=document.createElement("canvas");bc.width=4;bc.height=256;const bg=bc.getContext("2d"),bgr=bg.createLinearGradient(0,0,0,256);bgr.addColorStop(0,"#f6eee6");bgr.addColorStop(.55,"#f3e0cc");bgr.addColorStop(1,"#e9c9a8");bg.fillStyle=bgr;bg.fillRect(0,0,4,256);const bt=new T.CanvasTexture(bc);bt.encoding=T.sRGBEncoding;s.background=bt;s.fog=new T.Fog(0xedd3b8,R*4,R*9);
  V.intro={t:0,R,c,a0:-2.2};V.introC=c;V.ctl.enabled=false;$("#v3").classList.add("intro");
  const el=$("#v3intro");if(el){el.innerHTML=`<p class="k">Duplex ${u.id} · Jacaranda 1</p><h2>${u.id}</h2><dl><div><dt>Type</dt><dd>${typeName(u.type)}</dd></div><div><dt>Surface</dt><dd>${String(u.surf).replace(".",",")} m²</dd></div><div><dt>Jardin</dt><dd>${u.garden} m²</dd></div></dl><div class="a"><button class="go">Entrer dans la maison</button><button class="fr">Visite libre</button></div>`;el.classList.add("on");el.querySelector(".go").onclick=()=>introEnd(true);el.querySelector(".fr").onclick=()=>{introEnd(false);setWalk(true)}}
  V.introAuto=setTimeout(()=>V.intro&&introEnd(true),location.search.includes("nointro")?1e9:14000);
}
function introStep(dt){const I=V.intro;I.t+=dt;const a=I.a0+I.t*.16,D=I.R*2.3,H=I.R*.78+Math.sin(I.t*.35)*I.R*.06;V.cam.fov=40;V.cam.updateProjectionMatrix();V.cam.position.set(I.c.x+Math.cos(a)*D,H,I.c.z+Math.sin(a)*D);V.cam.lookAt(I.c.x,1.2,I.c.z);if(V.podRing){V.podRing.position.y=-.75+Math.sin(I.t*1.1)*.08;V.podRing2.position.y=-1.4+Math.sin(I.t*.9+1)*.1}}
function introEnd(tour){if(!V.intro)return;(V.podHide||[]).forEach(o=>o.visible=true);clearTimeout(V.introAuto);const el=$("#v3intro");if(el)el.classList.remove("on");$("#v3").classList.remove("intro");const s=V.scene;
  const swap=()=>{if(V.podium){s.remove(V.podium);V.podium=null}if(V.skyBg)s.background=V.skyBg;if(V.skyFog)s.fog=V.skyFog};
  V.intro=null;if(!tour){swap();return}
  const t=V.tour;if(!t){swap();setTour(true);return}
  const P=t.curve.getPointAt(0),A=t.curve.getPointAt(Math.min(1,1.2/t.L));{const I0=V.introC;if(I0)V.ctl.target.set(I0.x,1.2,I0.z)}
  // fly low over the garden to the door, then hand over to the tour
  const mid=[P.x+(V.cam.position.x-P.x)*.35,Math.max(3,P.y+2.5),P.z+(V.cam.position.z-P.z)*.35];
  flyTo(mid,[A.x,A.y,A.z],1.6,()=>{swap();flyTo([P.x,P.y,P.z],[A.x,A.y,A.z],1.4,()=>setTour(true))});
}
function realLevel(k){
  V.rlv=k;document.querySelectorAll("#v3modes .tg").forEach(b=>{if(b.dataset.m.startsWith("rl:"))b.setAttribute("aria-pressed",b.dataset.m==="rl:"+k)});
  const g=V.real.groups;g.L[1].visible=k!=="0";g.roof.visible=V.walk?k==="1":k==="all";
  if(V.walk)setWalk(true);
  else{const y=k==="1"?3.6:k==="0"?.6:1.2;V.ctl.target.set(0,y,0);V.ctl.update()}
}

/* site model */
const SITE={north:["A","D","E","H"],south:["B","C","F","G"]};
function facadeTex(cols){
  const T=THREE,cv=document.createElement("canvas");cv.width=1024;cv.height=512;const g=cv.getContext("2d");
  g.fillStyle="#f6f3ec";g.fillRect(0,0,1024,512);
  g.fillStyle="#e9e4d9";g.fillRect(0,236,1024,14);g.fillRect(0,0,1024,16);
  const w=1024/cols;for(let i=0;i<cols;i++){const x=i*w;for(const[y,h]of[[48,160],[288,190]]){
    g.fillStyle="#e2dccf";g.fillRect(x+w*.22-6,y-6,w*.56+12,h+12);
    const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,"#5f7686");gr.addColorStop(1,"#2c3a46");g.fillStyle=gr;g.fillRect(x+w*.22,y,w*.56,h);
    g.fillStyle="rgba(255,255,255,.55)";g.fillRect(x+w*.5-2,y,4,h);g.fillStyle="rgba(255,255,255,.18)";g.fillRect(x+w*.22,y,w*.56*.35,h)}}
  const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;
}
async function openSite(){
  v3ui("Résidence Jacaranda 1 en 3D","Maquette d'après le plan de masse du promoteur · disposition indicative",[["sv:corner","Angle",true],["sv:street","Rue"],["sv:facade","Façade"],["sv:park","Le patio"],["sv:air","Vue aérienne"],["dn",'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><span>Nuit</span>']],"Glissez pour tourner · touchez un bloc pour voir ses logements");
  showLoad("Construction de la résidence",.05);
  try{await load3()}catch(e){setLoad("La 3D n'a pas pu se charger. Vérifiez la connexion internet.",-1);return}
  v3init();v3clear();const T=THREE,s=V.scene;
  s.fog=new T.Fog(0xdde4e8,160,620);$("#v3").classList.add("realm");if(V.env)s.environment=V.env;
  const hemi=new T.HemisphereLight(0xcfe0f5,0x9c8f75,V.env?.18:.55);s.add(hemi);
  const sun=new T.DirectionalLight(0xffe6c4,V.env?2.9:2.3);sun.position.set(-130,95,70);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-135;sc.right=135;sc.top=135;sc.bottom=-135;sc.near=10;sc.far=420;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;s.add(sun);
  await new Promise(r=>setTimeout(r,30));
  const info=window.SITE3D.build(T,s,{});
  s.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>{if(m&&"envMapIntensity"in m&&m.envMapIntensity>=1&&m.metalness<.5)m.envMapIntensity=.3})});
  if(info.skyTexture&&!V.skyEnv){try{const pm=new T.PMREMGenerator(V.r),eq=info.skyTexture.clone();eq.mapping=T.EquirectangularReflectionMapping;eq.needsUpdate=true;V.skyEnv=pm.fromEquirectangular(eq).texture}catch(e){}}if(V.skyEnv)s.environment=V.skyEnv;V.site=info.hits;V.siteViews=info.views;loadCars(info,s);V.sunL=sun;V.hemiL=hemi;V.siteInfo=info;V.night=false;siteNight(false);
  $("#v3labs").innerHTML=V.site.map(o=>{const us=H.units().filter(u=>u.bloc===o.b),ok=us.filter(u=>H.status(u)==="dispo").length;return `<button class="lab" data-lb="${o.b}"><b>Bloc ${o.b}</b><small><i></i>${ok} dispo.</small></button>`}).join("");document.querySelectorAll("#v3labs .lab").forEach(l=>{l.onclick=()=>siteFocus(l.dataset.lb)});siteMap(info);
  V.cam.fov=50;V.cam.near=.1;V.cam.far=1500;V.cam.updateProjectionMatrix();V.ctl.minDistance=2;V.ctl.maxDistance=320;V.ctl.maxPolarAngle=Math.PI/2.03;V.ctl.enabled=true;
  {const v=info.views.corner;V.cam.position.set(-260,190,-330);V.ctl.target.set(0,0,0);V.ctl.update();setTimeout(()=>flyTo(v[0],v[1],4.2),200);document.querySelectorAll('#v3modes .tg[data-m="sv:corner"]').forEach(b=>b.setAttribute("aria-pressed",true))}
  V.ray=new T.Raycaster();V.hot=null;hideLoad();loop();
  // ambient occlusion so the mouldings read from every side (desktop, WebGL2); loaded after the scene is up
  if(!V.aoTried&&innerWidth>820){V.aoTried=true;Promise.all(["lib/post/CopyShader.js","lib/post/SSAOShader.js","lib/post/SimplexNoise.js"].map(u=>addScript(asset(u)))).then(()=>addScript(asset("lib/EffectComposer.js"))).then(()=>addScript(asset("lib/post/SSAOPass.js"))).then(()=>addScript(asset("ao.js")+"?v="+__BUILD__)).then(aoInit).catch(e=>console.warn("ao",e))}else aoInit();
}
async function loadCars(info,s){
  if(!THREE.GLTFLoader){info.fallbackCars();return}
  const ld=new THREE.GLTFLoader(),[p1,p2]=window.claude?["/_blob/d68195a515b3c99b75605232e2ac1bb8",asset("models/CarConcept.glb")]:[asset("models/CarConcept.glb"),"/_blob/d68195a515b3c99b75605232e2ac1bb8"],gl=await new Promise(r=>ld.load(p1,r,undefined,()=>ld.load(p2,r,undefined,()=>r(null))));
  if(!gl||!V.site){if(V.site)info.fallbackCars();return}
  const car=gl.scene,kill=[];car.traverse(o=>{if(o.isLight)kill.push(o);if(o.isMesh){o.castShadow=true;o.receiveShadow=true;const m=o.material;if(m&&m.transmission>0){m.transmission=0;m.transparent=true;m.opacity=.5;m.color.setHex(0x1b2126);m.roughness=.04;m.metalness=.3}}});kill.forEach(o=>o.parent.remove(o));
  car.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(car),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3()),along=sz.x>sz.z,k=4.7/Math.max(sz.x,sz.z);
  const paints={},paint=(m,col)=>{const key=m.uuid+col;if(!paints[key]){const p=m.clone();p.color.setHex(col);p.map=null;paints[key]=p}return paints[key]};
  info.cars.forEach(slot=>{const w=new THREE.Group(),k2=car.clone(true);k2.scale.setScalar(k);k2.position.set(-c.x*k,-bb.min.y*k,-c.z*k);w.add(k2);w.rotation.y=slot.r+(along?0:Math.PI/2);w.position.set(slot.x,0,slot.z);k2.traverse(o=>{if(o.isMesh&&o.material&&/^Paint/i.test(o.material.name))o.material=paint(o.material,slot.c)});s.add(w)});
}
function siteNight(n){
  const T=THREE,s=V.scene,i=V.siteInfo;if(!i||!i.setNight)return;V.night=n;i.setNight(n);
  s.fog.color.setHex(n?0x0d1424:0xdfe7ee);s.fog.near=n?190:230;s.fog.far=n?620:760;
  s.environment=n?null:(V.skyEnv||V.env||null);
  V.sunL.color.setHex(n?0x8ea6dc:0xffcf98);V.sunL.intensity=n?(V.env?.22:.18):(V.env?2.1:1.9);V.sunL.position.set(n?50:-115,n?70:58,n?-40:-115);
  V.hemiL.color.setHex(n?0x2c3c64:0xb9d0ee);V.hemiL.groundColor.setHex(n?0x141318:0x7d6d55);V.hemiL.intensity=n?.2:(V.env?.3:.55);
  V.r.toneMappingExposure=n?1.0:.68;if(V.ao)V.ao.strength=n?.6:.95;
  const b=document.querySelector('#v3modes [data-m="dn"]');if(b){b.setAttribute("aria-pressed",n);b.querySelector("span").textContent=n?"Jour":"Nuit";b.querySelector("svg").innerHTML=n?'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>':'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'}
}
const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function flyTo(pos,tgt,dur,then){const T=THREE;const a=V.cam.position.clone(),b=new T.Vector3(...pos),ta=V.ctl.target.clone(),tb=new T.Vector3(...tgt);const d=a.distanceTo(b);V.fly={a,b,ta,tb,t:0,dur:dur||Math.min(3.2,1.4+d/120),lift:Math.min(40,d*.18),then};V.ctl.autoRotate=false;V.idle=0;V.cardHide&&V.cardHide()}
function flyStep(dt){const f=V.fly;f.t+=dt/f.dur;const k=easeIO(Math.min(1,f.t));V.cam.position.lerpVectors(f.a,f.b,k);V.cam.position.y+=Math.sin(Math.PI*k)*f.lift;V.ctl.target.lerpVectors(f.ta,f.tb,easeIO(Math.min(1,f.t*1.08)));V.cam.lookAt(V.ctl.target);if(f.t>=1){V.fly=null;V.ctl.update();f.then&&f.then()}}
function siteView(k){const v=V.siteViews[k];if(!v)return;flyTo(v[0],v[1],null,()=>{if(k==="air"){V.ctl.autoRotate=true;V.ctl.autoRotateSpeed=.4}});document.querySelectorAll('#v3modes .tg[data-m^="sv:"]').forEach(b=>b.setAttribute("aria-pressed",b.dataset.m==="sv:"+k))}
function sitePick(e){const c=$("#v3c").getBoundingClientRect(),p=new THREE.Vector2((e.clientX-c.left)/c.width*2-1,-(e.clientY-c.top)/c.height*2+1);V.ray.setFromCamera(p,V.cam);const h=V.ray.intersectObjects(V.site.flatMap(o=>o.meshes))[0];return h?h.object.userData.bloc:null}
function siteHover(e){const b=sitePick(e);if(b===V.hot)return;$("#v3c").style.cursor=b?"pointer":"grab";siteHot(b)}
function siteClick(e){const b=sitePick(e);if(!b)return;siteFocus(b)}
function siteFocus(b){const o=V.site.find(q=>q.b===b);if(!o)return;const p=o.pos,s=o.side||Math.sign(p.x)||1;flyTo([p.x+s*30,18,p.z+(p.z<0?-17:17)],[p.x,3.5,p.z],2.2,()=>siteCard(b));document.querySelectorAll(".mm-b").forEach(r=>r.classList.toggle("on",r.dataset.b===b))}
function siteCard(b){const us=H.units().filter(u=>u.bloc===b),ok=us.filter(u=>H.status(u)==="dispo").length,types=[...new Set(us.map(u=>u.type.replace("DU ","Duplex ")))].join(" · ");const el=$("#v3card");if(!el)return;
  el.innerHTML=`<p class="k">Bloc ${b}</p><h4>Bloc ${b}</h4><dl><div><dt>Logements</dt><dd>${us.length}</dd></div><div><dt>Disponibles</dt><dd>${ok}</dd></div></dl><p class="ty">${types}</p><div class="a"><button class="go">Voir les logements</button><button class="no">Fermer</button></div>`;
  el.classList.add("on");el.querySelector(".go").onclick=()=>{close3D();H.onBloc(b)};el.querySelector(".no").onclick=()=>V.cardHide()}
V.cardHide=()=>{const el=$("#v3card");el&&el.classList.remove("on");document.querySelectorAll(".mm-b").forEach(r=>r.classList.remove("on"))};
function siteMap(info){const el=$("#v3map");if(!el||!info.plan){if(el)el.innerHTML="";return}const[X0,X1,Z0,Z1]=info.plan.lot,W=X1-X0,Hh=Z1-Z0,sx=v=>((v-X0)/W*100).toFixed(2),sz=v=>((v-Z0)/Hh*205).toFixed(2);const[OX,OZ,IX,IZ]=info.plan.ring;
  el.innerHTML=`<svg viewBox="-4 -14 108 228" aria-label="Plan de masse"><text x="50" y="-5" text-anchor="middle">RUE</text>${info.plan.poly?`<polygon class="mm-lot" points="${info.plan.poly.map(([x,z])=>sx(x)+","+sz(z)).join(" ")}"/>`:`<rect class="mm-lot" x="0" y="0" width="100" height="205"/>`}<rect class="mm-court" x="${sx(-IX)}" y="${sz(-IZ)}" width="${sx(IX)-sx(-IX)}" height="${sz(IZ)-sz(-IZ)}"/>${V.site.map(o=>o.rects.map(r=>`<rect class="mm-b" data-b="${o.b}" x="${sx(r[0])}" y="${sz(r[2])}" width="${(sx(r[1])-sx(r[0])).toFixed(2)}" height="${(sz(r[3])-sz(r[2])).toFixed(2)}"/>`).join("")+`<text class="mm-t" x="${sx(o.pos.x)}" y="${(+sz(o.pos.z)+2).toFixed(2)}" text-anchor="middle">${o.b}</text>`).join("")}<g id="mmcam"><path d="M0 0 L-7 -12 L7 -12 Z" class="mm-cone"/><circle r="2.4" class="mm-dot"/></g></svg>`;
  V.mm={sx:v=>(v-X0)/W*100,sz:v=>(v-Z0)/Hh*205};el.querySelectorAll(".mm-b").forEach(r=>{r.onclick=()=>siteFocus(r.dataset.b);r.onmouseenter=()=>siteHot(r.dataset.b);r.onmouseleave=()=>siteHot(null)})}
function siteMapCam(){const g=document.getElementById("mmcam");if(!g||!V.mm)return;const p=V.cam.position,t=V.ctl.target,a=Math.atan2(t.x-p.x,-(t.z-p.z))*180/Math.PI;const x=Math.max(-2,Math.min(102,V.mm.sx(p.x))),y=Math.max(-12,Math.min(212,V.mm.sz(p.z)));g.setAttribute("transform",`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a+180).toFixed(1)})`)}
function siteHot(b){V.hot=b;V.site.forEach(o=>o.meshes.forEach(m=>{m.material.opacity=o.b===b?.16:0}));document.querySelectorAll(".lab").forEach(l=>l.classList.toggle("hot",l.dataset.lb===b));document.querySelectorAll(".mm-b").forEach(r=>r.classList.toggle("hot",r.dataset.b===b))}
function siteLabels(){const c=$("#v3c"),w=c.clientWidth,h=c.clientHeight;V.site.forEach(o=>{const p=o.pos.clone().project(V.cam),el=document.querySelector(`.lab[data-lb="${o.b}"]`);if(!el)return;el.style.left=((p.x+1)/2*w)+"px";el.style.top=((1-p.y)/2*h)+"px";el.style.display=p.z<1?"block":"none"})}
function close3D(){$("#v3").classList.remove("on");cancelAnimationFrame(V.raf);H.onClose()}
export function handleModeClick(m){const k=m.dataset.m;if(V.intro){introEnd(k==="tour");if(k==="tour")return}if(k==="tour"){setTour(true)}else if(k==="walk"){setWalk(true)}else if(k==="orbit"){if(V.touring)setTour(false);setWalk(false)}else if(k.startsWith("rl:"))realLevel(k.slice(3));else if(k.startsWith("sv:"))siteView(k.slice(3));else if(k==="dn")siteNight(!V.night);else if(k.startsWith("lv:")){buildUnit(V.cur.u,k.slice(3))}}
export const isOpen=()=>!!$("#v3")?.classList.contains("on");
// warm the cache in idle time so the 3D opens fast: scripts, the A0-1 model and its furniture
export function prefetch3D(){try{load3().catch(()=>{});const low={priority:"low"};fetch(asset(REAL["A0-1"]),low).catch(()=>{});["GlamVelvetSofa","SheenChair","GlassVaseFlowers","LightsPunctualLamp","DiffuseTransmissionPlant","SheenWoodLeatherSofa"].forEach(n=>fetch(asset("models/"+n+".glb"),low).catch(()=>{}))}catch(e){}}
export { open3D, openReal, openSite, close3D, REAL, load3 };
