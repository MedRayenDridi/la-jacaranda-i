/* Imperative three.js viewer (three r147 classic scripts loaded on demand from /public/lib).
   It drives the #v3 overlay rendered by <Viewer3D/>: plan-based 3D, the furnished A0-1 house and the residence model. */
import { REAL, typeName, floorArea as sho, asset } from "../lib/format.js";
const $ = (s) => document.querySelector(s);
let WALLS = null;
const H = { units: () => [], status: () => "dispo", onBloc: () => {}, onClose: () => {} };
export function configureViewer(h) { Object.assign(H, h); }
let T3=null;const V={};window.__V=V;
const addScript=(src,optional)=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=optional?res:rej;document.head.appendChild(s)});
function load3(){if(T3)return T3;T3=addScript(asset("lib/three.min.js")).then(()=>Promise.all([addScript(asset("lib/OrbitControls.js")),addScript(asset("lib/RoomEnvironment.js"),true),addScript(asset("lib/GLTFLoader.js"),true),addScript(asset("lib/RoundedBoxGeometry.js"),true),addScript(asset("lib/BufferGeometryUtils.js")),addScript(asset("real3d.js")),addScript(asset("site3d.js")),WALLS?0:fetch(asset("walls.json")).then(r=>r.json()).then(w=>{WALLS=w})])).catch(e=>{T3=null;throw e});return T3}
function v3ui(title,sub,modes,hint){
  $("#v3t").textContent=title;$("#v3s").textContent=sub;$("#v3h").textContent=hint;
  $("#v3modes").innerHTML=modes.map(m=>`<button class="tg" data-m="${m[0]}" aria-pressed="${!!m[2]}">${m[1]}</button>`).join("");
  $("#v3").classList.add("on");$("#v3").classList.remove("walk","realm");$("#v3labs").innerHTML="";document.body.style.overflow="hidden";
}
function v3init(){
  if(V.r)return;const T=THREE;const c=$("#v3c");
  V.r=new T.WebGLRenderer({canvas:c,antialias:true});V.r.setPixelRatio(Math.min(devicePixelRatio,2));
  V.r.shadowMap.enabled=true;V.r.shadowMap.type=T.PCFSoftShadowMap;V.r.outputEncoding=T.sRGBEncoding;V.r.toneMapping=T.ACESFilmicToneMapping;V.r.toneMappingExposure=.82;
  if(T.RoomEnvironment){try{const pm=new T.PMREMGenerator(V.r);V.env=pm.fromScene(new T.RoomEnvironment(),.04).texture}catch(e){V.env=null}}
  V.cam=new T.PerspectiveCamera(45,1,.05,800);V.ctl=new T.OrbitControls(V.cam,c);V.ctl.enableDamping=true;V.ctl.maxPolarAngle=Math.PI/2.12;
  V.ctl.addEventListener("start",()=>{V.ctl.autoRotate=false});
  const ro=new ResizeObserver(()=>{const w=c.clientWidth,h=c.clientHeight;if(!w)return;V.r.setSize(w,h,false);V.cam.aspect=w/h;V.cam.updateProjectionMatrix()});ro.observe(c);V.ro=ro;
  V.keys={};V.mv={};
  addEventListener("keydown",e=>{if($("#v3").classList.contains("on"))V.keys[e.key.toLowerCase()]=true});
  addEventListener("keyup",e=>{V.keys[e.key.toLowerCase()]=false});
  let drag=null;
  c.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};if(V.walk)c.setPointerCapture(e.pointerId)});
  c.addEventListener("pointermove",e=>{if(V.site&&!drag)siteHover(e);if(!drag||!V.walk)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;V.yaw-=dx*.005;V.pitch=Math.max(-1.2,Math.min(1.2,V.pitch-dy*.005))});
  c.addEventListener("pointerup",e=>{if(drag&&V.site&&Math.abs(e.clientX-drag.sx)+Math.abs(e.clientY-drag.sy)<6)siteClick(e);drag=null});
  document.querySelectorAll(".pad button").forEach(b=>{const k=b.dataset.mv;b.addEventListener("pointerdown",e=>{e.preventDefault();V.mv[k]=true});["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>{V.mv[k]=false}))});
}
function v3clear(){
  cancelAnimationFrame(V.raf);
  if(V.scene)V.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){[].concat(o.material).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});
  V.scene=new THREE.Scene();V.walk=false;V.site=null;V.labels=[];V.real=null;V.eye=1.6;
}
function lights(span,sky){
  const T=THREE,s=V.scene;s.background=new T.Color(sky);
  s.add(new T.HemisphereLight(0xffffff,0xcfc8b8,.78));
  const d=new T.DirectionalLight(0xfff6e8,.85);d.position.set(span*.45,span*1.1,span*.35);d.castShadow=true;
  const sc=d.shadow.camera;sc.left=sc.bottom=-span;sc.right=sc.top=span;sc.near=.5;sc.far=span*4;d.shadow.mapSize.set(2048,2048);d.shadow.bias=-.0006;d.shadow.normalBias=.02;s.add(d);
}
function loop(){
  const T=THREE,clk=new T.Clock();
  const tick=()=>{V.raf=requestAnimationFrame(tick);const dtm=Math.min(clk.getDelta(),.05);
    if(V.walk)walkStep(dtm);else V.ctl.update();
    if(V.site)siteLabels();
    V.r.render(V.scene,V.cam)};tick();
}
async function open3D(u,src){
  v3ui(`${u.id} en 3D`,`${typeName(u.type)} · ${u.imgs.find(i=>i.src===src)?.label||""} · illustration d'après le plan, non contractuelle`,[["orbit","Maquette",true],["walk","Visite"]].concat(u.imgs.length>1?u.imgs.map(i=>["lv:"+i.src,i.label.replace("Rez-de-chaussée","RDC"),false]):[]),"Glissez pour tourner · pincez ou molette pour zoomer");
  $("#v3load").style.display="grid";
  try{await load3()}catch(e){$("#v3load").textContent="La 3D n'a pas pu se charger. Vérifiez la connexion internet.";return}
  v3init();buildUnit(u,src);$("#v3load").style.display="none";
}
function buildUnit(u,src){
  v3clear();const T=THREE,m=WALLS[src];if(!m){$("#v3load").style.display="grid";$("#v3load").textContent="Pas de modèle 3D pour ce plan.";return}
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
  V.walk=on;$("#v3").classList.toggle("walk",on);
  if(V.real){const lvl=V.rlv==="1"?1:0,s=V.real.starts[lvl];V.grid=V.real.grids[lvl];V.start=[s.x,s.z];V.eye=s.y+1.6;V.real.groups.roof.visible=on?lvl===1:V.rlv==="all";V.real.groups.L[1].visible=on?true:V.rlv!=="0"}
  if(on){V.ctl.enabled=false;V.pos=[...V.start];V.yaw=0;V.pitch=-.08;V.cam.fov=V.real?62:70;$("#v3h").textContent="Glissez pour regarder · flèches ou ZQSD pour marcher"}
  else{V.ctl.enabled=true;V.cam.fov=45;if(V.home){V.cam.position.copy(V.home[0]);V.ctl.target.copy(V.home[1])}else{const s=Math.max(V.W,V.H);V.cam.position.set(0,s*.95,s*.78);V.ctl.target.set(0,0,0)}$("#v3h").textContent="Glissez pour tourner · pincez ou molette pour zoomer"}
  V.cam.updateProjectionMatrix();
  document.querySelectorAll("#v3modes .tg").forEach(b=>{if(!b.dataset.m.startsWith("lv:"))b.setAttribute("aria-pressed",(b.dataset.m==="walk")===on)});
}
function walkStep(d){
  const k=V.keys,f=(k.arrowup||k.z||k.w||V.mv.f?1:0)-(k.arrowdown||k.s||V.mv.b?1:0),t=(k.arrowleft||k.q||k.a||V.mv.l?1:0)-(k.arrowright||k.d||V.mv.r?1:0);
  V.yaw+=t*d*1.6;const sp=1.5*d*f,nx=V.pos[0]-Math.sin(V.yaw)*sp,nz=V.pos[1]-Math.cos(V.yaw)*sp;
  if(free(nx,V.pos[1]))V.pos[0]=nx;if(free(V.pos[0],nz))V.pos[1]=nz;
  V.cam.position.set(V.pos[0],V.eye,V.pos[1]);V.cam.rotation.set(V.pitch,V.yaw,0,"YXZ");
}

/* detailed furnished model */
async function openReal(u){
  V.home=null;V.rlv="all";
  v3ui(`${u.id} · maison meublée en 3D`,`${typeName(u.type)} · illustration d'après les plans, non contractuelle`,[["orbit","Maquette",true],["walk","Visite"],["rl:all","Maison",true],["rl:0","RDC"],["rl:1","Étage"]],"Glissez pour tourner · pincez ou molette pour zoomer");
  $("#v3load").style.display="grid";$("#v3load").textContent="Chargement de la maison…";$("#v3").classList.add("realm");
  let M;try{await load3();M=await fetch(asset(REAL[u.id])).then(r=>r.json())}catch(e){$("#v3load").textContent="La 3D n'a pas pu se charger. Vérifiez la connexion internet.";return}
  v3init();v3clear();const T=THREE,s=V.scene;
  {const c=document.createElement("canvas");c.width=4;c.height=256;const g=c.getContext("2d"),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,"#7fb2de");gr.addColorStop(.55,"#bcd7ec");gr.addColorStop(1,"#eef2ef");g.fillStyle=gr;g.fillRect(0,0,4,256);const bt=new T.CanvasTexture(c);bt.encoding=T.sRGBEncoding;s.background=bt}
  s.fog=new T.Fog(0xe4ecee,70,170);if(V.env){s.environment=V.env}
  s.add(new T.HemisphereLight(0xdfeaf5,0xa89c84,V.env?.25:.6));
  const sun=new T.DirectionalLight(0xffeccc,V.env?1.7:1.5);sun.position.set(-9,15,8);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=sc.bottom=-14;sc.right=sc.top=14;sc.near=1;sc.far=50;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;s.add(sun);
  $("#v3load").textContent="Chargement des meubles…";
  V.real=await window.REAL3D.build(T,s,V.r,M);
  s.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>{if(m&&"envMapIntensity"in m)m.envMapIntensity=Math.min(m.envMapIntensity??1,.4)})});
  V.cell=V.real.cell;V.gw=V.real.gw;V.gh=V.real.gh;V.ox=V.real.ox;V.oz=V.real.oz;V.grid=V.real.grids[0];
  V.real.groups.roof.visible=true;
  V.cam.fov=45;V.cam.updateProjectionMatrix();V.cam.position.set(-17,9,15);V.ctl.target.set(-1,2.5,0);V.ctl.minDistance=1.5;V.ctl.maxDistance=45;V.ctl.enabled=true;V.ctl.autoRotate=false;V.ctl.update();
  V.home=[V.cam.position.clone(),V.ctl.target.clone()];
  $("#v3load").style.display="none";loop();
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
  v3ui("Résidence La Jacaranda I en 3D","Maquette d'après les perspectives du promoteur · disposition indicative",[["sv:corner","Angle",true],["sv:street","Rue"],["sv:facade","Façade"],["sv:park","Le parc"],["sv:air","Vue aérienne"],["dn",'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><span>Nuit</span>']],"Glissez pour tourner · touchez un bloc pour voir ses logements");
  $("#v3load").style.display="grid";$("#v3load").textContent="Construction de la résidence…";
  try{await load3()}catch(e){$("#v3load").textContent="La 3D n'a pas pu se charger. Vérifiez la connexion internet.";return}
  v3init();v3clear();const T=THREE,s=V.scene;
  s.fog=new T.Fog(0xe6ecee,95,300);$("#v3").classList.add("realm");if(V.env)s.environment=V.env;
  const hemi=new T.HemisphereLight(0xcfe0f5,0x9c8f75,V.env?.18:.55);s.add(hemi);
  const sun=new T.DirectionalLight(0xfff0d6,V.env?2.6:2.1);sun.position.set(-60,85,55);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-95;sc.right=95;sc.top=60;sc.bottom=-60;sc.near=10;sc.far=260;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;s.add(sun);
  await new Promise(r=>setTimeout(r,30));
  const info=window.SITE3D.build(T,s,{});
  s.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>{if(m&&"envMapIntensity"in m&&m.envMapIntensity>=1&&m.metalness<.5)m.envMapIntensity=.3})});
  if(info.skyTexture&&!V.skyEnv){try{const pm=new T.PMREMGenerator(V.r),eq=info.skyTexture.clone();eq.mapping=T.EquirectangularReflectionMapping;eq.needsUpdate=true;V.skyEnv=pm.fromEquirectangular(eq).texture}catch(e){}}if(V.skyEnv)s.environment=V.skyEnv;V.site=info.hits;V.siteViews=info.views;loadCars(info,s);V.sunL=sun;V.hemiL=hemi;V.siteInfo=info;V.night=false;info.setNight&&info.setNight(false);
  $("#v3labs").innerHTML=V.site.map(o=>{const us=H.units().filter(u=>u.bloc===o.b),ok=us.filter(u=>H.status(u)==="dispo").length;return `<div class="lab" data-lb="${o.b}">Bloc ${o.b}<small>${ok} disponible${ok>1?"s":""}</small></div>`}).join("");
  V.cam.fov=50;V.cam.near=.1;V.cam.far=1500;V.cam.updateProjectionMatrix();V.ctl.minDistance=2;V.ctl.maxDistance=320;V.ctl.maxPolarAngle=Math.PI/2.03;V.ctl.enabled=true;
  siteView("corner");
  V.ray=new T.Raycaster();V.hot=null;$("#v3load").style.display="none";loop();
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
  s.fog.color.setHex(n?0x0d1424:0xe6ecee);s.fog.near=n?60:95;s.fog.far=n?240:300;
  s.environment=n?null:(V.skyEnv||V.env||null);
  V.sunL.color.setHex(n?0x9fb4e6:0xfff0d6);V.sunL.intensity=n?(V.env?.38:.3):(V.env?2.6:2.1);V.sunL.position.set(n?50:-60,n?70:85,n?-40:55);
  V.hemiL.color.setHex(n?0x3a4c78:0xcfe0f5);V.hemiL.groundColor.setHex(n?0x1c1a20:0x9c8f75);V.hemiL.intensity=n?.55:(V.env?.18:.55);
  V.r.toneMappingExposure=n?1.05:.82;
  const b=document.querySelector('#v3modes [data-m="dn"]');if(b){b.setAttribute("aria-pressed",n);b.querySelector("span").textContent=n?"Jour":"Nuit";b.querySelector("svg").innerHTML=n?'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>':'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'}
}
function siteView(k){const v=V.siteViews[k];if(!v)return;V.cam.position.set(...v[0]);V.ctl.target.set(...v[1]);V.ctl.autoRotate=k==="air";V.ctl.autoRotateSpeed=.5;V.ctl.update();document.querySelectorAll('#v3modes .tg[data-m^="sv:"]').forEach(b=>b.setAttribute("aria-pressed",b.dataset.m==="sv:"+k))}
function sitePick(e){const c=$("#v3c").getBoundingClientRect(),p=new THREE.Vector2((e.clientX-c.left)/c.width*2-1,-(e.clientY-c.top)/c.height*2+1);V.ray.setFromCamera(p,V.cam);const h=V.ray.intersectObjects(V.site.flatMap(o=>o.meshes))[0];return h?h.object.userData.bloc:null}
function siteHover(e){const b=sitePick(e);if(b===V.hot)return;V.hot=b;$("#v3c").style.cursor=b?"pointer":"grab";V.site.forEach(o=>o.meshes.forEach(m=>{m.material.opacity=o.b===b?.16:0}));document.querySelectorAll(".lab").forEach(l=>l.classList.toggle("hot",l.dataset.lb===b))}
function siteClick(e){const b=sitePick(e);if(!b)return;close3D();H.onBloc(b)}
function siteLabels(){const c=$("#v3c"),w=c.clientWidth,h=c.clientHeight;V.site.forEach(o=>{const p=o.pos.clone().project(V.cam),el=document.querySelector(`.lab[data-lb="${o.b}"]`);if(!el)return;el.style.left=((p.x+1)/2*w)+"px";el.style.top=((1-p.y)/2*h)+"px";el.style.display=p.z<1?"block":"none"})}
function close3D(){$("#v3").classList.remove("on");cancelAnimationFrame(V.raf);H.onClose()}
export function handleModeClick(m){const k=m.dataset.m;if(k==="walk")setWalk(true);else if(k==="orbit")setWalk(false);else if(k.startsWith("rl:"))realLevel(k.slice(3));else if(k.startsWith("sv:"))siteView(k.slice(3));else if(k==="dn")siteNight(!V.night);else if(k.startsWith("lv:")){buildUnit(V.cur.u,k.slice(3))}}
export const isOpen=()=>!!$("#v3")?.classList.contains("on");
export { open3D, openReal, openSite, close3D, REAL, load3 };
