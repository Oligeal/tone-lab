import * as T from 'three';

// Wide curved multi-pleat liquid-glass refraction curtain matching consoles.jesperlandberg.com.
// Sweeps across the full viewport with luminous frosted glass ribs, organic optical bend,
// RGB chromatic dispersion, and smooth horizontal parallax glide.
function glassPass(){
 const view=document.createElement('canvas');view.id='curtain';view.setAttribute('aria-hidden','true');
 Object.assign(view.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:1});
 document.querySelector('main').append(view);view.hidden=true;
 const renderer=new T.WebGLRenderer({canvas:view,alpha:false,antialias:false});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const uniforms={leftView:{value:null},rightView:{value:null},fraction:{value:0},aspect:{value:1},dir:{value:1}};
 const shader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v;
  uniform sampler2D leftView,rightView;
  uniform float fraction,aspect,dir;
  vec3 sampleMix(vec2 pL,vec2 pR,float b){
   if(b<=0.001)return texture2D(leftView,pL).rgb;
   if(b>=0.999)return texture2D(rightView,pR).rgb;
   return mix(texture2D(leftView,pL).rgb,texture2D(rightView,pR).rgb,b);
  }
  void main(){
   float f=fraction;
   float strength=smoothstep(0.,.14,f)*smoothstep(0.,.14,1.-f);
   float y=v.y-.5;
   // Graceful C-curve arc bowing forward into the direction of sweep.
   float curve=(-(.25-y*y)*.34+y*.045)*dir*strength;
   float seam=mix(1.24,-.24,f)+curve;
   float halfW=clamp(.24/pow(max(aspect,.7),.22),.18,.26);
   float d=(v.x-seam)/halfW;
   float env=smoothstep(1.,0.,abs(d));
   float waveEnv=env*env*(3.-2.*env);
   float phase=d*11.2+(.25-y*y)*1.1*dir;
   float flute=sin(phase);
   float fluteSlope=cos(phase);
   float bendX=halfW*strength*waveEnv*(flute*.135-d*.18);
   float bendY=strength*waveEnv*(y*.014+flute*.0025);
   vec2 offL=vec2(f*.16+bendX,bendY);
   vec2 offR=vec2((f-1.)*.16+bendX,bendY);
   vec2 pL=clamp(v+offL,.001,.999);
   vec2 pR=clamp(v+offR,.001,.999);
   float blend=smoothstep(-.22,.22,d);
   vec3 rgb;
   if(waveEnv>.001){
    // Subtle optical frost + crisp editorial orange/cyan RGB chromatic edge dispersion.
    float blurAmt=.0052*waveEnv*strength;
    vec2 bStep=vec2(blurAmt,blurAmt*.2*dir);
    vec2 ca=vec2(.020*halfW*waveEnv*strength*(.55+.65*abs(fluteSlope)),0.);
    vec3 c0=sampleMix(pL,pR,blend);
    vec3 cP=sampleMix(clamp(pL+bStep,.001,.999),clamp(pR+bStep,.001,.999),blend);
    vec3 cM=sampleMix(clamp(pL-bStep,.001,.999),clamp(pR-bStep,.001,.999),blend);
    rgb=c0*.56+(cP+cM)*.22;
    rgb.r=sampleMix(clamp(pL+ca,.001,.999),clamp(pR+ca,.001,.999),blend).r;
    rgb.b=sampleMix(clamp(pL-ca,.001,.999),clamp(pR-ca,.001,.999),blend).b;
    // Crisp luminous curved fluted-glass specular ribbons & soft glass valleys.
    float crispRidge=pow(max(0.,sin(phase)),4.5)*waveEnv;
    float broadFold=pow(.5+.5*sin(phase-.55),1.8)*waveEnv;
    float valley=pow(.5-.5*sin(phase+.45),2.4)*waveEnv;
    float lum=dot(rgb,vec3(.2126,.7152,.0722));
    float glareScale=mix(.30,.52,smoothstep(.06,.72,lum));
    rgb*=1.-valley*.15*strength;
    float veil=clamp((crispRidge*.72+broadFold*.32+waveEnv*.07)*glareScale*strength,0.,.62);
    rgb=mix(rgb,vec3(1.),veil);
   }else{
    rgb=sampleMix(pL,pR,blend);
   }
   gl_FragColor=vec4(rgb,1.);
  }`});
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
 return {view,draw(a,b,f,dir=1){
  if(view.width!==a.image.width||view.height!==a.image.height)renderer.setSize(a.image.width,a.image.height,false);
  uniforms.aspect.value=view.width/view.height;uniforms.leftView.value=a;uniforms.rightView.value=b;
  uniforms.fraction.value=f;uniforms.dir.value=dir;renderer.render(scene,camera);view.hidden=false;
 }};
}

export function installCurtain({canvas,prepare,capture,resume,hitsModel,setDirection}){
 const pass=glassPass(),range=document.querySelector('#scale input'),number=document.querySelector('#position');
 const frames=new Map(),count=players.length,wrap=n=>((n%count)+count)%count;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let position=index,goal=index,last=0,raf=0,drag=null,scrubbing=false,sliderDownX=null,serial=0,busy=false;
 let tween=null,dir=1,startEra=index;
 const easeInOutCubic=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
 function beginTween(target){
  const dist=Math.abs(target-position);
  if(dist<.001){goal=target;tween=null;queue();return}
  const nextDir=target>=position?1:-1;
  if(nextDir!==dir&&frames.size){for(const tex of frames.values())tex.dispose();frames.clear()}
  dir=nextDir;
  setDirection?.(dir);
  if(!frames.size)startEra=index;
  goal=target;
  const dur=.64+Math.max(0,dist-1)*.16;
  tween={from:position,to:target,t:0,dur};
  window.uiSfx?.wipe();
  queue();
 }
 function snapshot(i,snapDir){
  const key=(i===startEra&&!frames.has(`${snapDir}:${i}`))?`cur:${i}`:`${snapDir}:${i}`;
  if(frames.has(key))return frames.get(key);
  const page=document.createElement('canvas'),scale=Math.min(1.5,devicePixelRatio,2200/Math.max(innerHeight,innerWidth));
  const w=innerWidth,h=innerHeight;page.width=Math.round(w*scale);page.height=Math.round(h*scale);
  const ctx=page.getContext('2d'),theme=themeFor(i);ctx.scale(scale,scale);
  ctx.fillStyle=theme.bg;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(w*.5,h*.43);ctx.scale(w*.5,h*.57);
  const grad=ctx.createRadialGradient(0,0,0,0,0,1.1);grad.addColorStop(0,'#ffffff12');grad.addColorStop(1,'#ffffff00');
  ctx.fillStyle=grad;ctx.fillRect(-2,-2,4,4);ctx.restore();
  window.drawBackdrop?.(ctx,i,w,h);
  const heading=document.querySelector('h1'),style=getComputedStyle(heading);
  const size=parseFloat(style.fontSize)||Math.min(w*.13,h*.18);
  const normalTop=matchMedia('(max-height:550px) and (orientation:landscape)').matches?.10:(w<=760||w<=h)?.19:.12;
  const titleTop=Number.isFinite(parseFloat(style.top))?parseFloat(style.top):h*normalTop;
  const ls=style.letterSpacing==='normal'?'0px':style.letterSpacing;
  ctx.font=`${style.fontWeight} ${size}px ${style.fontFamily}`;
  ctx.letterSpacing=ls;ctx.fillStyle=theme.display;
  const metrics=ctx.measureText('Hg');
  const baseline=(metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2||size*.345;
  const y=titleTop+size*.5+baseline,label=players[i][0],m=label.match(/^(\d{4})(s)$/);
  if(m){
   const sufSize=size*.69,gap=sufSize*.04;
   const w1=ctx.measureText(m[1]).width;
   ctx.font=`${style.fontWeight} ${sufSize}px ${style.fontFamily}`;ctx.letterSpacing='0px';
   const w2=ctx.measureText(m[2]).width;
   const startX=w/2-(w1+gap+w2)/2;
   ctx.textAlign='left';
   ctx.font=`${style.fontWeight} ${size}px ${style.fontFamily}`;ctx.letterSpacing=ls;
   ctx.fillText(m[1],startX,y);
   ctx.font=`${style.fontWeight} ${sufSize}px ${style.fontFamily}`;ctx.letterSpacing='0px';
   ctx.fillText(m[2],startX+w1+gap,y);
  }else{
   ctx.textAlign='center';
   ctx.fillText(label,w/2,y);
  }
  capture(i,ctx,snapDir);
  const texture=new T.CanvasTexture(page);texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  frames.set(key,texture);return texture;
 }
 function finish(){
  serial++;busy=false;cancelAnimationFrame(raf);raf=0;last=0;tween=null;
  position=goal=Math.round(goal);const to=wrap(goal);startEra=to;
  if(to!==index)commitPlayer(to);
  range.value=to;number.style.transform='';number.style.opacity='';
  for(const tex of frames.values())tex.dispose();frames.clear();
  document.body.classList.remove('wiping');pass.view.hidden=true;resume();
 }
 function queue(){if(!raf&&!busy)raf=requestAnimationFrame(tick)}
 async function tick(now){
  raf=0;const dt=last?Math.min(.055,(now-last)/1000):.016;last=now;
  if(!scrubbing&&drag?.axis!=='x'){
   if(tween){
    tween.t=Math.min(1,tween.t+dt/tween.dur);
    position=tween.from+(tween.to-tween.from)*easeInOutCubic(tween.t);
    if(tween.t>=1){position=tween.to;tween=null}
   }else{
    position+=(goal-position)*(1-Math.exp(-10*dt));
   }
  }
  if(reduce.matches||(!scrubbing&&drag?.axis!=='x'&&!tween&&Math.abs(goal-position)<.0008)){finish();return}
  const at=Math.floor(position),f=position-at,a=wrap(at),b=wrap(at+1),ticket=serial;
  busy=true;
  try{
   await Promise.all([prepare(a),prepare(b)]);
   if(ticket!==serial)return;
   document.body.classList.add('wiping');
   const left=snapshot(a,dir),right=snapshot(b,dir);
   pass.draw(left,right,f,dir);
   const nearest=Math.round(position),n=wrap(nearest);
   if(n!==index)commitPlayer(n);
   range.value=a===count-1?(f<.5?count-1:0):a+f;
   number.style.transform=`translateY(${(nearest-position)*90}%)`;
   number.style.opacity=1-Math.abs(nearest-position)*1.55;
  }catch(error){console.warn('Switching directly:',error);finish();return}
  finally{if(ticket===serial)busy=false}
  if((!scrubbing&&drag?.axis!=='x')||(position!==at+f&&ticket===serial))queue();
 }
 function step(delta){beginTween(Math.round(goal)+delta)}
 function seek(value){
  const target=Math.round((position-value)/count)*count+value;
  if(scrubbing){
   if(!frames.size)startEra=index;
   if(Math.abs(target-position)>.002){dir=target>=position?1:-1;setDirection?.(dir)}
   tween=null;goal=position=target;queue();
  }else{
   beginTween(Math.round(target));
  }
 }
 function jump(value){
  const to=wrap(Math.round(value));
  serial++;busy=false;cancelAnimationFrame(raf);raf=0;last=0;tween=null;
  position=goal=startEra=to;
  for(const tex of frames.values())tex.dispose();frames.clear();
  document.body.classList.remove('wiping');pass.view.hidden=true;
  if(to!==index)commitPlayer(to);
  range.value=to;number.style.transform='';number.style.opacity='';
 }
 window.stageMotion={step,seek,jump};
 range.step='0.001';
 range.onpointerdown=e=>{sliderDownX=e.clientX;scrubbing=false};
 window.addEventListener('pointermove',e=>{
  if(sliderDownX===null||scrubbing)return;
  if(Math.abs(e.clientX-sliderDownX)>8){scrubbing=true;tween=null}
 },true);
 range.oninput=()=>seek(+range.value);
 function snap(){
  sliderDownX=null;
  if(scrubbing){scrubbing=false;beginTween(Math.round(position))}
 }
 window.addEventListener('pointerup',snap,true);window.addEventListener('pointercancel',snap,true);
 range.onchange=snap;
 range.onkeydown=e=>{
  const delta={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
  if(delta||e.key==='Home'||e.key==='End'){
   e.preventDefault();
   const target=delta?T.MathUtils.clamp(Math.round(+range.value)+delta,0,count-1):e.key==='Home'?0:count-1;
   beginTween(Math.round((position-target)/count)*count+target);
  }
 };
 // Keep the full central stage (and the 3D model itself) free for 360° orbiting.
 // Only horizontal swipes starting in the narrow outer edge margins switch players.
 canvas.addEventListener('pointerdown',e=>{
  const edge=Math.min(140,Math.max(64,innerWidth*.11));
  const inEdge=e.clientX<=edge||e.clientX>=innerWidth-edge;
  if(!e.isPrimary||e.button!==0||zoom||reduce.matches||!inEdge||hitsModel?.(e)){drag=null;return}
  drag={x:e.clientX,y:e.clientY,at:position,prev:e.clientX,t:e.timeStamp,speed:0,id:e.pointerId};
 },true);
 canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
  if(!drag.axis){if(Math.hypot(dx,dy)<7){e.stopImmediatePropagation();return}drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y'}
  if(drag.axis!=='x')return;
  e.stopImmediatePropagation();
  if(!frames.size)startEra=index;
  drag.speed=.45*drag.speed+.55*(drag.prev-e.clientX)/Math.max(8,e.timeStamp-drag.t);
  drag.prev=e.clientX;drag.t=e.timeStamp;
  const nextPos=drag.at+dx/innerWidth;
  if(Math.abs(nextPos-position)>.001){dir=nextPos>=position?1:-1;setDirection?.(dir)}
  tween=null;position=nextPos;queue();
 },true);
 function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.axis==='x'){
   const speed=e.timeStamp-drag.t<100?drag.speed:0;
   const travel=position-drag.at;
   let target=Math.round(position+T.MathUtils.clamp(speed*180/innerWidth,-.65,.65));
   if(target===Math.round(drag.at)&&(Math.abs(travel)>.3||Math.abs(speed)>.48))target+=Math.sign(travel);
   if(e.type==='pointercancel')target=Math.round(drag.at);
   beginTween(target);
  }
  drag=null;
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release,true);
 function interrupt(){if(frames.size||busy||raf){drag=null;scrubbing=false;sliderDownX=null;tween=null;goal=Math.round(position);finish()}}
 window.addEventListener('resize',interrupt);
 document.addEventListener('pointerdown',e=>{if(e.target.closest('header,footer')&&!e.target.closest('#scale'))interrupt()},true);
}
