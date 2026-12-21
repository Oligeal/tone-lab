import {discShadow} from './discman-finish.js?v=47';
import {ipodShadow} from './ipod-finish.js?v=43';
import {walkmanStudio,floorShadow} from './walkman-light.js?v=95';
import {installCurtain} from './curtain.js?v=160';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeDeck} from './deck.js?v=173';
import {makeTeac} from './teac.js?v=173';
const teac=new URLSearchParams(location.search).get('deck')!=='sony';
const canvas=document.getElementById('turntable');
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
function notifyStageReady(){
 if(window.__stageReady)return;
 window.__stageReady=true;
 window.dispatchEvent(new Event('stage-ready'));
}
if(gl)mount();else{document.body.classList.add('fallback-2d');window.renderDevice?.(Number(document.body.dataset.index)||0);notifyStageReady();}
function mount(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,60,8000);
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 // Neutral studio with luminous cards reflected in the polished hardware.
 const room=new T.Scene();room.background=new T.Color(0x303137);
 function card(x,y,z,w,h,intensity){
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color().setScalar(intensity),side:T.DoubleSide}));
  panel.position.set(x,y,z);panel.lookAt(0,0,0);room.add(panel);
 }
 card(-4,5,2,6,7,3.8);card(4,2,-4,3,8,2.7);card(0,6,0,8,5,1.1);card(5,1,4,5,4,.75);card(0,-5,1,11,10,.35);card(-1,1,-5,8,1,4);card(-5,0,-2,.7,9,3);
 const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(room,.025,.1,40).texture;pmrem.dispose();scene.environmentIntensity=.74;
 const key=new T.DirectionalLight(0xfff8eb,1.5);key.position.set(-340,780,240);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-320,right:320,bottom:-320,top:320,near:50,far:1500});key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.35;key.shadow.bias=-.00018;
 scene.add(key,new T.HemisphereLight(0xfffcf8,0x24262e,.24));
 // Fill the upright satin face without changing the tabletop lighting.
 const walkmanFill=new T.DirectionalLight(0xfffaff,1.85);
 walkmanFill.position.set(.28,.32,1);walkmanFill.visible=false;scene.add(walkmanFill);
 const setBaseLights=walkmanStudio(renderer,scene,key,walkmanFill);
 const discEdge=new T.DirectionalLight(0xd3edff,1.48);
 discEdge.position.set(1,.39,-.7);discEdge.visible=false;scene.add(discEdge);
 function lighting(i){
  setBaseLights(i);discEdge.visible=i===2;
  renderer.toneMappingExposure=i===0?1.03:1.08;
 }
 let deckMounted=false, woodReady=!teac;
 function checkStageReady(){
  if(window.__stageReady||!deckMounted||!woodReady)return;
  requestAnimationFrame(()=>requestAnimationFrame(notifyStageReady));
 }
 if(teac)window.addEventListener('texture-loaded',()=>{woodReady=true;checkStageReady()},{once:true});
 const {deck,rotor,arm,floor,switches,orange,lid,setAlbum}=teac?makeTeac(new URLSearchParams(location.search).get('vinyl')==='clear'):makeDeck();
 let speed=0;const rates=[100/3,45,78];
 const focus=new T.Vector3(),direction=new T.Vector3();
 const orbit=new OrbitControls(camera,canvas);
 orbit.enablePan=false;orbit.enableDamping=true;orbit.dampingFactor=.12;orbit.rotateSpeed=.7;orbit.autoRotateSpeed=1.4;orbit.zoomSpeed=.7;
 orbit.minPolarAngle=.08;
 const polarLimit=i=>(i===0||i===2)?Math.PI*.445:Math.PI*.47;
 orbit.maxPolarAngle=polarLimit(0);
 const spin=document.querySelector('#spin'),rotate=document.querySelector('#rotate'),reset=document.querySelector('#reset'),zoomButton=document.querySelector('#zoom');
 const discIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M6 12a6 6 0 0 1 6-6m6 6a6 6 0 0 1-6 6"/></svg>';
 const ejectIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 15L12 5l9 10zM3 19h18"/></svg>';
 rotate.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 17c-9-2-8-10 4-10s13 9 0 10m3-4-4 4 4 4"/></svg>Rotate';
 const lidButton=document.getElementById('lid');
 const lidIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h18v4H3z"/><path class="flap" d="M3 14L19 7"/></svg>';
 let open=false,hinge=0;
 function openLid(next){
  if(active===1){
   model.setDoor(next);lidButton.ariaPressed=String(next);lidButton.innerHTML=lidIcon+(next?'Close':'Open');
   lidButton.setAttribute('aria-label',next?'Close cassette door':'Open cassette door');start();return;
  }
  open=next;lidButton.ariaPressed=String(open);lidButton.innerHTML=lidIcon+(open?'Close':'Lid');lidButton.setAttribute('aria-label',open?'Close dust cover':'Open dust cover');start()}
 lidButton.onclick=()=>openLid(lidButton.ariaPressed!=='true');
 const specs=[
  {view:teac?[-.22,.77,1]:[-.38,.91,1],action:['Spin','Stop']},
  {file:'walkman',view:[-.48,.235,1],height:147,action:['Reels','Stop']},
  {file:'discman',view:[.22,.94,1],height:126,action:['Open','Close']},
  {file:'ipod',view:[.28,.13,1],height:109},
  {file:'phone',view:[-.42,.22,1],height:148}
 ];
 const models=[{root:deck,floor,setAlbum}],actions=specs.map(()=>false);
 let active=-1,model,frame=0,prev=0,base=1500,dolly=0,lastPlaying=false,epoch=0,transitionDir=1;
 let arrival=null;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function heroSpherical(i){
  return new T.Spherical().setFromVector3(new T.Vector3().fromArray(specs[i].view).normalize());
 }
 function arrivalSpherical(i,dir=1){
  const s=heroSpherical(i);
  s.theta+=dir*.19;
  s.phi=T.MathUtils.clamp(s.phi-.075,orbit.minPolarAngle,polarLimit(i));
  return s;
 }
 function setCameraSpherical(s){
  camera.position.setFromSpherical(s).add(focus);
  orbit.target.copy(focus);
  orbit.enableDamping=false;orbit.update();orbit.enableDamping=true;
 }
 // Contact shadows are local to the product and disappear from underneath.
 const map=new T.CanvasTexture((()=>{
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128);
  for(const [stop,alpha] of [[0,.58],[.28,.46],[.65,.15],[1,0]])g.addColorStop(stop,`rgba(32,26,24,${alpha})`);
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256);return c;
 })());
 function prepare(m,i){
  m.update(0,0,0);
  const bounds=new T.Box3().setFromObject(m.root),dims=bounds.getSize(new T.Vector3());
  const group=new T.Group(),upright=i!==2;
  group.add(m.root);m.floor=[];
  if(i===1||i===2||i===3){
   const shadow=i===1?floorShadow():i===2?discShadow():ipodShadow();group.add(shadow);m.floor.push(shadow);
   m.group=group;return m;
  }
  for(const [scale,alpha] of [[1.85,.56],[1.17,.82]]){
   const g=new T.PlaneGeometry(dims.x*scale,Math.max(dims.z,dims.x*(upright?.53:1))*scale);
   const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:alpha,depthWrite:false,toneMapped:false});
   const shadow=new T.Mesh(g,mat);shadow.rotation.x=-Math.PI/2;shadow.position.y=bounds.min.y-.25;group.add(shadow);m.floor.push(shadow);
  }
  m.group=group;return m;
 }
 function layout(amount){
  if(!active)return;
  const holder=model.group;
  // Ease the framing out as the lid rises.
  const span=specs[active].height+(active===2?88:0)*amount;
  const scale=348/span;holder.scale.setScalar(scale);
  holder.position.set(0,active===2?-scale*65*amount:0,0);
  holder.rotation.y=0;
 }
 let swaying=false,swayOrigin=0,swayDir=1,swayPhase=0;
 const swayArc=T.MathUtils.degToRad(30),swaySpherical=new T.Spherical();
 function visible(){return model&&!document.hidden&&!document.querySelector('dialog[open]')}
 function start(){if(!frame&&visible())frame=requestAnimationFrame(paint)}
 function paint(now){
  frame=0;if(!visible())return;
  const dt=Math.min(.05,(now-prev)/1000);prev=now;
  if(arrival){
   if(arrival.waiting){
    if(!document.body.classList.contains('wiping'))arrival.waiting=false;
   }else{
    arrival.t=Math.min(1,arrival.t+dt/arrival.dur);
    const e=1-Math.pow(1-arrival.t,arrival.pow||3);
    const s=new T.Spherical(
     T.MathUtils.lerp(arrival.from.radius,arrival.to.radius,e),
     T.MathUtils.clamp(T.MathUtils.lerp(arrival.from.phi,arrival.to.phi,e),orbit.minPolarAngle,orbit.maxPolarAngle),
     T.MathUtils.lerp(arrival.from.theta,arrival.to.theta,e)
    );
    camera.position.setFromSpherical(s).add(focus);
    orbit.target.copy(focus);
    if(arrival.t>=1){
     arrival=null;
     if(swaying){
      swaySpherical.setFromVector3(camera.position.clone().sub(focus));
      swayOrigin=swaySpherical.theta;swayDir=swayOrigin>0?-1:1;swayPhase=0;
     }
    }
   }
  }
  if(dolly&&!arrival){const delta=camera.position.clone().sub(focus);const remaining=dolly-delta.length();delta.setLength(delta.length()+remaining*(1-Math.exp(-dt*11)));camera.position.copy(focus).add(delta);if(Math.abs(remaining)<.8)dolly=0}
  if(swaying&&!arrival){
   swayPhase+=dt*.52;
   swaySpherical.setFromVector3(camera.position.clone().sub(focus));
   swaySpherical.theta=swayOrigin+.5*(1-Math.cos(swayPhase))*swayArc*swayDir;
   swaySpherical.phi=T.MathUtils.clamp(swaySpherical.phi,orbit.minPolarAngle,orbit.maxPolarAngle);
   camera.position.setFromSpherical(swaySpherical).add(focus);
  }
  const moving=orbit.update(dt),target=Number(actions[active]);
  model.lift=T.MathUtils.clamp(model.lift+(target?1:-1)*dt*(active?1.48:.88),0,1);
  const amount=T.MathUtils.smoothstep(model.lift,0,1);
  model.time+=dt*amount;
  if(!active){
   hinge=T.MathUtils.clamp(hinge+(open?1:-1)*dt*1.18,0,1);
   const angle=T.MathUtils.smoothstep(hinge,0,1);
   lid.rotation.x=-angle*(teac?1.23:1.12);
   camera.zoom=1-(teac?.22:.25)*angle;
   const centerY=angle*(teac?82:74);
   camera.position.y+=centerY-orbit.target.y;orbit.target.y=focus.y=centerY;
   camera.updateProjectionMatrix();camera.lookAt(focus);
   rotor.rotation.y-=amount*dt*Math.PI*rates[speed]/30;
   if(teac){
    switches[0].rotation.y=-.42*amount;
    switches[1].rotation.y=.52-speed*.52;
   }
   arm.rotation.y=-.395*amount;arm.position.y=6*Math.sin(model.lift*Math.PI)+2*(1-model.lift);
   orange.emissiveIntensity=target?1.5:.15;
  }else{
   layout(amount);if(model.update(dt,amount,model.time,model.progress,lastPlaying))start();
  }
  for(const o of model.floor)o.visible=false;
  renderer.render(scene,camera);
  if((!active&&hinge!==Number(open))||moving||swaying||arrival||target||model.lift!==target||dolly)start();
 }
 function size(resetDistance=false){
  if(!canvas.clientWidth||!canvas.clientHeight||!model)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setSize(w,h,false);camera.aspect=w/h;
  if(active)camera.setViewOffset(w,h,0,-h*.026,w,h);else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  const prevDist=orbit.getDistance();
  const ratio=resetDistance||!prevDist||!Number.isFinite(prevDist/base)?1:T.MathUtils.clamp(prevDist/base,.38,1.45);
  const width=[588,360,480,320,300][active];
  base=Math.max(active?618:645,width/camera.aspect)/(2*Math.tan(T.MathUtils.degToRad(camera.fov*.5)));
  orbit.minDistance=base*.38;orbit.maxDistance=base*1.45;
  if(arrival){
   arrival.from.radius=base*(arrival.fromScale||1.07);
   arrival.to.radius=base;
   if(arrival.waiting)setCameraSpherical(arrival.from);
  }else{
   const off=camera.position.clone().sub(focus);
   if(off.lengthSq()<.001)off.copy(direction);
   camera.position.copy(focus).add(off.setLength(base*ratio));
   orbit.target.copy(focus);
   orbit.update();
  }
  if(visible())renderer.render(scene,camera);
  start();
 }
 function motor(on){
  actions[active]=on;spin.ariaPressed=String(on);
  if(specs[active].action)spin.innerHTML=(active===2?ejectIcon:discIcon)+specs[active].action[Number(on)];
  start();
 }
 function auto(on){
  swaying=on;
  if(on){
   swaySpherical.setFromVector3(camera.position.clone().sub(focus));
   swayOrigin=swaySpherical.theta;
   swayDir=swayOrigin>0?-1:1;
   swayPhase=0;
  }
  orbit.autoRotate=false;
  rotate.ariaPressed=String(on);
  start();
 }
 function home(){
  auto(false);dolly=0;arrival=null;
  if(active===1)openLid(false);
  if(!active){openLid(false);if(!actions[0])rotor.rotation.y=0;}
  orbit.enableDamping=false;orbit.update();orbit.enableDamping=true;
  orbit.target.copy(focus);camera.position.copy(direction).multiplyScalar(base).add(focus);orbit.update();start();
 }
 function updateDisplay(){
  if(!model?.setAlbum||typeof selected!=='function')return;
  const [title,artist,,id]=selected(),m=model;
  if(m.albumId===id)return;
  m.albumId=id;m.time=0;m.progress=null;
  m.setAlbum(title,artist);start();
  coverURL(id).then(url=>{if(m.albumId===id){m.setAlbum(title,artist,url);start()}});
 }
 window.addEventListener('texture-loaded',start);
 window.addEventListener('music-position',({detail})=>{
  if(active>=2&&active===detail.era&&model&&detail.duration>0&&Number.isFinite(detail.position)){
   model.progress=detail;start();
  }
 });
 window.addEventListener('album-change',e=>{if(active===e.detail.era)updateDisplay()});
 // Build each instrument once. A click during idle preparation shares the same promise.
 const loading=new Map();
 function preparePlayer(i){
  if(models[i])return Promise.resolve(models[i]);
  if(!loading.has(i)){
   const task=import(`./${specs[i].file}.js?v=148`)
    .then(({createModel})=>{
     const m=models[i]=prepare(createModel(),i);
     if(m.setAlbum&&typeof albums!=='undefined'&&albums[i]?.[0]){
      const [title,artist,,id]=albums[i][0];
      m.albumId=id;m.setAlbum(title,artist);
      if(typeof coverURL==='function')coverURL(id).then(url=>{if(m.albumId===id&&url){m.setAlbum(title,artist,url);start()}});
     }
     return m;
    })
    .finally(()=>loading.delete(i));
   loading.set(i,task);
  }
  return loading.get(i);
 }
 const queue=[1,4,2,3];
 function preload(){
  if(!queue.length)return;
  const run=()=>preparePlayer(queue.shift()).catch(()=>{}).finally(preload);
  if(window.requestIdleCallback)requestIdleCallback(run,{timeout:1800});else requestAnimationFrame(run);
 }
 async function swap(i){
  const ticket=++epoch;
  if(model)scene.remove(model.group||model.root);
  model=null;active=i;lighting(i);
  const info=specs[i];
  try{
   if(!models[i])await preparePlayer(i);
   if(ticket!==epoch)return;
   model=models[i];model.time??=0;model.lift??=0;for(const o of model.floor)o.visible=false;scene.add(model.group||model.root);
   camera.zoom=1;focus.set(0,0,0);direction.fromArray(info.view).normalize();
   orbit.maxPolarAngle=polarLimit(i);
   lastPlaying=document.body.dataset.playing==='true';
   if(i!==2)actions[i]=lastPlaying;
   document.body.classList.remove('fallback-2d');document.body.classList.add('model');
   canvas.setAttribute('aria-label',document.querySelector('h1').textContent+'. Drag anywhere to orbit in 3D, scroll to zoom, or swipe from the screen edges to switch players.');
   home();size(true);motor(actions[i]);updateDisplay();
   if(ticket===1){deckMounted=true;checkStageReady()}
   if(!reduce.matches){
    const to=heroSpherical(i);to.radius=base;
    if(ticket===1){
     const from=heroSpherical(i);
     from.theta-=.22;from.phi=T.MathUtils.clamp(from.phi-.28,orbit.minPolarAngle,polarLimit(i));from.radius=base*.78;
     arrival={from,to,t:0,dur:.92,pow:4,fromScale:.78,waiting:false};
     setCameraSpherical(from);
     canvas.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});
     const h1=document.querySelector('h1');
     h1?.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],{duration:680,easing:'cubic-bezier(.16,1,.3,1)'});
    }else{
     const from=arrivalSpherical(i,transitionDir);from.radius=base*1.07;
     arrival={from,to,t:0,dur:.56,pow:3,fromScale:1.07,waiting:document.body.classList.contains('wiping')};
     setCameraSpherical(from);
    }
    auto(true);
   }
  }catch(err){console.error('3D model unavailable',err);model=null;document.body.classList.remove('model');document.body.classList.add('fallback-2d');window.renderDevice?.(i);notifyStageReady()}
 }
 function sync(){
  const i=Number(document.body.dataset.index);
  if(i!==active){swap(i);return}
  const music=document.body.dataset.playing==='true';
  if(model&&lastPlaying!==music){lastPlaying=music;if(active!==2)motor(music)}
  start();
 }
 spin.onclick=()=>motor(!actions[active]);rotate.onclick=()=>auto(!swaying);
 const oldZoom=zoomButton.onclick,oldReset=reset.onclick;
 zoomButton.onclick=()=>{oldZoom();if(visible()){dolly=zoomButton.ariaPressed==='true'?base*.69:base;start()}};
 reset.onclick=()=>{oldReset();if(visible())home()};
 orbit.addEventListener('change',start);orbit.addEventListener('start',()=>{auto(false);dolly=0;arrival=null;start()});
 let down;canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
 canvas.addEventListener('click',e=>{
  if(document.body.classList.contains("wiping")||!down||!model||Math.hypot(down[0]-e.clientX,down[1]-e.clientY)>5)return;
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
  if(model.dial){
   const hit=ray.intersectObject(model.dial)[0];
   if(hit){model.tune((hit.uv.x-.5)*76);window.uiSfx?.tick(hit.uv.x);start();return}
  }
  const first=ray.intersectObject(model.root,true).find(hit=>!hit.object.material.transparent)?.object;
  if(!first)return;
  if(active===2&&first.parent?.userData.control){
   const control=first.parent.userData.control;
   model.press(control);window.uiSfx?.click();start();
   if(control==='play'||(control==='stop'&&lastPlaying))togglePlay();
   if(control==='next'||control==='previous'){
    skipArtist(control==='next'?1:-1);
   }
   return;
  }
  if(active===3){
   const key=first.userData.control;
   if(key==='center'){model.toggleView?.();window.uiSfx?.click();start();return}
   if(key==='menu'){window.uiSfx?.click();collection();return}
   if(key==='previous'||key==='next'){
    window.uiSfx?.click();skipArtist(key==='next'?1:-1);return;
   }
  }
  if(active>=3)document.getElementById('play').click();
  else if(active||first.parent===rotor){motor(!actions[active]);window.uiSfx?.[actions[active]?'on':'off']()}
  else if(teac&&first.parent===switches[0]){motor(!actions[0]);window.uiSfx?.[actions[0]?'on':'off']()}
  else if(teac&&first.parent===switches[1]){
   speed=(speed+1)%rates.length;
   spin.title=`${['33⅓','45','78'][speed]} rpm`;window.uiSfx?.click();start();
  }
  else if(first===switches[0]){motor(true);window.uiSfx?.on()}
  else if(first===switches[1]){motor(false);window.uiSfx?.off()}
  else if(first===switches[2]){motor(!actions[active]);window.uiSfx?.[actions[active]?'on':'off']()}
  else if(!active){openLid(!open);window.uiSfx?.[open?'on':'off']()}
 });
 canvas.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){
  e.stopPropagation();e.preventDefault();auto(false);arrival=null;
  const s=new T.Spherical().setFromVector3(camera.position.clone().sub(focus));
  s.theta+=e.key==='ArrowLeft'?-.18:e.key==='ArrowRight'?.18:0;
  s.phi=T.MathUtils.clamp(s.phi+(e.key==='ArrowUp'?-.15:.15),orbit.minPolarAngle,orbit.maxPolarAngle);
  camera.position.setFromSpherical(s.makeSafe()).add(focus);orbit.update();start();
 }};
 document.addEventListener('visibilitychange',start);canvas.addEventListener('webglcontextlost',()=>{document.body.classList.remove('model');document.body.classList.add('fallback-2d');window.renderDevice?.(active);});
 new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-index','data-playing','open']});
 // Render a pair of snapshots using the same lighting, objects and framing as
 // the live view. Only the compositing shader runs during a held swipe.
 function capture(i,ctx,dir=1){
  const next=models[i],node=next.group||next.root;
  const currentNode=model.group||model.root;
  const rect=canvas.getBoundingClientRect();
  const cam=camera.clone();
  cam.aspect=rect.width/rect.height;
  if(i!==active){
   transitionDir=dir;
   scene.remove(currentNode);scene.add(node);lighting(i);
   const tilt=T.MathUtils.smoothstep(next.lift||0,0,1);
   if(i){
    const scale=348/(specs[i].height+(i===2?88*tilt:0));
    node.scale.setScalar(scale);node.position.set(0,i===2?-scale*65*tilt:0,0);
    cam.setViewOffset(rect.width,rect.height,0,-rect.height*.026,rect.width,rect.height);
   }else cam.clearViewOffset();
   cam.zoom=1;cam.updateProjectionMatrix();
   const span=Math.max(i?618:645,[588,360,480,320,300][i]/cam.aspect);
   const dist=span/(2*Math.tan(T.MathUtils.degToRad(cam.fov*.5)));
   const s=reduce.matches?heroSpherical(i):arrivalSpherical(i,dir);
   s.radius=dist*(reduce.matches?1:1.07);
   cam.position.setFromSpherical(s);cam.lookAt(0,0,0);
   for(const o of next.floor)o.visible=false;
  }
  try{
   renderer.render(scene,cam);
   ctx.drawImage(canvas,rect.left,rect.top,rect.width,rect.height);
  }finally{
   if(i!==active){scene.remove(node);scene.add(currentNode);lighting(active)}
  }
 }
 function hitsModel(e){
  if(!model)return false;
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
  return ray.intersectObject(model.root,true).length>0;
 }
 new ResizeObserver(()=>size()).observe(canvas);window.addEventListener('resize',()=>size());sync();preload();
 installCurtain({canvas,prepare:preparePlayer,capture,hitsModel,setDirection:d=>{transitionDir=d},resume:()=>{
  if(arrival)arrival.waiting=false;
  prev=performance.now();
  sync();
  if(model){renderer.render(scene,camera);start()}
 }});
}
