import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {fitRecord} from './deck.js?v=173';
import {anisotropicVinyl,walnutWood,lathedAluminium,canopyAcrylic,turntableShadow} from './teac-finish.js?v=144';

// Clear PVC above the exposed silver platter. The annular grooves scatter
// the studio reflections more than the uncut lead-in and run-out bands.
function clearPressing(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`varying vec3 world; varying vec2 radial;
 void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;radial=position.xy;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 world; varying vec2 radial;
 void main(){
  float r=length(radial); vec3 eye=normalize(cameraPosition-world);
  vec2 dir=normalize(world.xz+vec2(48.,12.));
  float a=atan(dir.y,dir.x), fres=pow(1.-abs(eye.y),3.);
  float beam=pow(abs(cos(a+.74+eye.x*.75)),9.);
  float strip=pow(abs(cos(a-.84+eye.x*.9)),32.);
  float bands=smoothstep(.18,.74,abs(mod(r-54.,15.2)-.93))*smoothstep(54.,56.,r)*(1.-smoothstep(145.,147.,r));
  float grooves=(sin(6.25*r)+.38*sin(12.6*r))*.11*bands/(1.+fwidth(r)*2.);
  float reflection=.12+beam*.67+strip*.69+fres*.44+grooves;
  float edge=smoothstep(147.5,150.,r);
  vec3 colour=mix(vec3(.14,.21,.23),vec3(.98,1.,1.),clamp(reflection,0.,1.));
  float opacity=.16+.18*bands+beam*.29+strip*.31+grooves+.24*fres;
  gl_FragColor=vec4(mix(colour,vec3(.95,1.,1.),edge),clamp(opacity+edge*.27,.06,.94));
  #include <colorspace_fragment>
 }`});
}

export function makeTeac(clear=false){
 const deck=new T.Group();deck.name='Sony • Walnut Turntable';
 const steel=lathedAluminium();
 const satin=new T.MeshStandardMaterial({color:0xd8dadf,metalness:.58,roughness:.65,envMapIntensity:.99});
 const chrome=new T.MeshPhysicalMaterial({color:0xf4f4f6,metalness:.76,roughness:.385,clearcoat:0,clearcoatRoughness:.46,envMapIntensity:1.01});
 const brass=new T.MeshStandardMaterial({color:0xd6b05c,metalness:.92,roughness:.63,envMapIntensity:.99});
 const black=new T.MeshStandardMaterial({color:0x07080a,metalness:.06,roughness:.70,envMapIntensity:.50});
 const dark=new T.MeshStandardMaterial({color:0x030305,metalness:.04,roughness:.58,envMapIntensity:.35});
 const rubber=new T.MeshStandardMaterial({color:0x050507,metalness:.01,roughness:.88,envMapIntensity:.3});
 const stylus=new T.MeshPhysicalMaterial({color:0xe85d1a,roughness:.585,metalness:.04,clearcoat:.08,clearcoatRoughness:.2,envMapIntensity:.69});
 const orange=new T.MeshStandardMaterial({color:0x2a76b8,emissive:0x3ea0ff,roughness:.18,metalness:.1});
 const group=(p,x,y,z)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
 function mesh(p,g,m,x,y,z){const part=new T.Mesh(g,m);p.add(part);part.position.set(x,y,z);part.castShadow=part.receiveShadow=!m.transparent;return part}
 const box=(p,x,y,z,w,h,d,m,r=.6)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);
 const cyl=(x,y,z,r,h,m,p=deck)=>mesh(p,new T.CylinderGeometry(r,r,h,r>60?224:56),m,x,y,z);
 function pipe(p,points,r,m){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),64,r,24),m,0,0,0)}
 function ring(p,x,y,z,r,t,m){const o=mesh(p,new T.TorusGeometry(r,t,12,r>50?256:64),m,x,y,z);o.rotation.x=Math.PI/2;return o}
 function texture(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex}
 function decal(x,y,z,w,h,map,opacity=1,p=deck){const m=new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,toneMapped:false});const o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=o.receiveShadow=false;return o}

 const shade=texture(256,256,c=>{const g=c.createRadialGradient(128,128,0,128,128,127);g.addColorStop(0,'#160802f0');g.addColorStop(.62,'#1608029a');g.addColorStop(1,'#16080200');c.fillStyle=g;c.fillRect(0,0,256,256)});
 const floor=[turntableShadow()]; deck.add(floor[0]);

 const walnut=new T.TextureLoader().load('walnut.jpg',()=>window.dispatchEvent(new Event('texture-loaded')));walnut.colorSpace=T.SRGBColorSpace;walnut.anisotropy=12;
 const wood=walnutWood(walnut);
 const plinth=box(deck,0,-12.5,0,420,25,348,wood,1.25);
 // Crop the veneer along the narrow vertical faces rather than squeezing it.
 const {uv,normal}=plinth.geometry.attributes;
 for(let i=0;i<uv.count;i++)if(Math.abs(normal.getY(i))<.7)uv.setY(i,.68+uv.getY(i)*.076);
 // Inset black steel sub-chassis and four turned aluminium + Sorbothane isolation feet.
 box(deck,0,-27.5,0,390,7,320,black,2.8);box(deck,0,-32.5,0,326,6,246,dark,2);
 for(const x of [-176,176])for(const z of [-140,140]){
  for(const [y,r,h,m] of [[-29,26.2,7.5,black],[-35,26,10.2,steel],[-40.3,25.2,1.1,chrome],[-43.8,22.4,5.8,rubber]])cyl(x,y,z,r,h,m);
  for(const gy of [-32.5,-35.5,-38.2])ring(deck,x,gy,z,26.05,.24,dark);
 }

 // Crisp inlaid warm satin champagne-bronze SONY serif wordmark on dark espresso walnut.
 const logo=texture(512,144,c=>{
  c.font='900 118px Georgia, "Times New Roman", serif';c.textAlign='center';c.textBaseline='middle';
  c.save();c.translate(256,74);c.scale(1.18,1);
  c.fillStyle='#160b06aa';c.fillText('SONY',0,3,410);
  c.fillStyle='#cbb69f';c.fillText('SONY',0,0,410);
  c.restore();
 });
 decal(-166,.16,149,34,8.2,logo);

 // Heavy die-cast lathed aluminium platter, recessed plinth shadow well, rubber mat & LP.
 const rotor=group(deck,-48,-5,-12);
 decal(-48,.09,-12,358,354,shade,.92);
 cyl(-48,1.2,-12,151.6,2.2,dark);ring(deck,-48,2.2,-12,151.4,.42,black);
 cyl(0,14.8,0,150,15.6,steel,rotor);
 ring(rotor,0,7.15,0,149.8,.58,chrome);ring(rotor,0,22.55,0,149.75,.64,chrome);
 if(clear){
  // Machining marks seen through the transparent disc give the record depth.
  const silver=texture(1536,1536,c=>{
   c.translate(768,768);const g=c.createConicGradient(.3,0,0);
   ['#97999b','#e4e2dc','#9c9e9d','#737678','#ccceca','#fcf8ec','#a5a9ac','#777779','#97999b'].forEach((v,i)=>g.addColorStop(i/8,v));
   c.fillStyle=g;c.fillRect(-768,-768,1536,1536);
   for(let i=235;i<768;i+=1.6){c.strokeStyle=i%3<1?'#ffffff30':'#201e2224';c.lineWidth=.6;c.beginPath();c.arc(0,0,i,0,Math.PI*2);c.stroke()}
  });
  cyl(0,23.4,0,148.6,1.7,new T.MeshStandardMaterial({map:silver,roughness:.42,metalness:.36}),rotor);
  const edge=new T.MeshPhysicalMaterial({color:0xcfe5e7,transparent:true,opacity:.49,depthWrite:false,roughness:.12,clearcoat:1});
  mesh(rotor,new T.CylinderGeometry(150,150,2.7,224,1,true),edge,0,26.72,0);
  for(const radius of [53,147.4,149.7])ring(rotor,0,28.08,0,radius,.24,edge);
 }else{
  cyl(0,23.9,0,148.6,2.8,rubber,rotor);
  cyl(0,26.75,0,150.1,2.45,dark,rotor);
  ring(rotor,0,28.0,0,149.7,.32,new T.MeshPhysicalMaterial({color:0x14151a,roughness:.16,clearcoat:.25,envMapIntensity:.22}));
 }
 const setAlbum=fitRecord({rotor,mesh,cyl,texture,chrome,steel:satin},clear?clearPressing():anisotropicVinyl());

 // Static-balanced S-shaped tonearm, gimbal tower, calibrated anti-skate & orange AT-VM95EN cartridge.
 const arm=group(deck,139,0,-99);
 decal(139,.11,-99,120,116,shade,.86);
 for(const [y,r,h,m] of [[1.1,46,2.2,dark],[4.2,44.5,5.2,steel],[7.1,43.5,.85,chrome],[11.5,20.5,8.5,satin],[19.5,16.4,12.2,steel],[26.4,14.2,3.2,chrome]])cyl(139,y,-99,r,h,m);
 // Three tiny countersunk flange screws around the machined tonearm base.
 for(const a of [0.35,2.45,4.55]){
  const sx=139+37.5*Math.cos(a),sz=-99+37.5*Math.sin(a);
  cyl(sx,7.2,sz,2.3,.9,chrome);cyl(sx,7.7,sz,1.2,.4,dark);
 }
 // Calibrated anti-skating dial (0 - 1 - 2 - 3) with knurled edge.
 cyl(168,11,-112,10.2,9.2,steel);cyl(168,15.8,-112,9.4,1.2,chrome);
 const antiDial=texture(256,256,c=>{
  c.fillStyle='#dadce0';c.fillRect(0,0,256,256);c.translate(128,128);
  c.strokeStyle='#22252b';c.fillStyle='#22252b';c.lineWidth=4;c.font='bold 34px Arial';c.textAlign='center';c.textBaseline='middle';
  for(let k=0;k<4;k++){
   const a=-Math.PI*.75+k*Math.PI*.48;
   c.beginPath();c.moveTo(64*Math.cos(a),64*Math.sin(a));c.lineTo(88*Math.cos(a),88*Math.sin(a));c.stroke();
   c.fillText(String(k),104*Math.cos(a),104*Math.sin(a));
  }
  c.beginPath();c.arc(0,0,42,0,Math.PI*2);c.lineWidth=3;c.stroke();
 });
 cyl(168,16.5,-112,8.8,.3,new T.MeshStandardMaterial({map:antiDial,metalness:.55,roughness:.32}));
 // Damped cueing lift platform + sculpted rubber-tipped cue lever.
 pipe(deck,[[114,27,-80],[125,27,-72],[140,27,-70],[150,27,-71]],2.3,rubber);
 cyl(133,17,-73,6.8,19.2,satin);cyl(162,13,-77,4.2,13.4,chrome);
 pipe(deck,[[162,18,-77],[169,23,-75],[179,23,-69]],1.8,chrome);
 box(deck,180.5,23,-68,5.5,3.2,8,rubber,.9);

 // Gimbal yoke, precision pivot bearings & calibrated counterweight.
 cyl(0,36,0,11.2,24,satin,arm);
 for(const sign of [-1,1]){
  box(arm,sign*14.2,42,0,5.6,28,18.2,satin,2);
  cyl(sign*17.2,43,0,5.2,2.2,chrome,arm).rotation.z=Math.PI/2;
  cyl(sign*18.5,43,0,2.8,.8,satin,arm).rotation.z=Math.PI/2;
  box(arm,sign*18.95,43,0,.6,1.1,5.2,dark,.15);
 }
 box(arm,0,55.2,0,31.4,6.2,18.2,satin,2);
 cyl(0,58.6,0,4.5,1.2,chrome,arm);box(arm,0,59.3,0,5.6,.5,1.1,dark,.1);
 function shaft(z,r,len,m){cyl(0,43,z,r,len,m,arm).rotation.x=Math.PI/2}
 for(const part of [[-28,5,63,chrome],[-47,16.1,25,steel],[-59.8,15.8,1.2,chrome],[-34,15.9,2.2,chrome],[-26,15.6,1.1,chrome],[4,10.2,17,satin],[15,7.2,7.2,chrome]])shaft(...part);
 // Printed tracking-force dial collar (0 · 0.5 · 1 · 1.5 · 2 · 2.5).
 const tfScale=texture(512,64,c=>{
  c.fillStyle='#191a1e';c.fillRect(0,0,512,64);c.fillStyle='#f0f1f4';c.font='bold 24px Arial';c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<16;i++){
   const x=i*32+16;c.fillRect(x-1,4,2,i%2?12:20);
   if(i%2===0)c.fillText(String((i/4).toFixed(i%4?1:0)),x,44);
  }
 });
 const tfCollar=mesh(arm,new T.CylinderGeometry(15.6,15.6,6.4,64,1,true),new T.MeshStandardMaterial({map:tfScale,roughness:.36,metalness:.2}),0,43,-30);
 tfCollar.rotation.x=Math.PI/2;
 for(let j=0;j<40;j++){const a=j*Math.PI/20;box(arm,16.15*Math.cos(a),43+16.15*Math.sin(a),-47,.42,.42,20,chrome,.08)}

 // Polished chrome S-shaped tonearm tube + knurled SME bayonet locking collar.
 pipe(arm,[[0,43,14],[0,43,61],[4,43,87],[15,43,113],[21,43,137],[18,43,155],[9,43,176]],4.4,chrome);
 const shell=group(arm,9,43,176);shell.rotation.y=-.44;
 for(const [z,r,h,m] of [[0,6.2,7.2,chrome],[5.2,5.3,3.2,dark],[11.2,5.9,10.2,satin]])cyl(0,0,z,r,h,m,shell).rotation.x=Math.PI/2;
 for(let k=0;k<16;k++){const a=k*Math.PI/8;box(shell,6.2*Math.cos(a),6.2*Math.sin(a),0,.45,.45,6.2,satin,.08)}

 // Slotted machined aluminium headshell, 4 colour-coded lead wires & orange AT-VM95EN cartridge.
 box(shell,0,1.2,33,18.2,4.2,42,satin,1);
 box(shell,0,-6.2,41,14.2,10.2,23,black,.9);
 box(shell,0,-14,47,12.2,6.1,15.2,stylus,.9);
 box(shell,0,-17.3,49,7.2,1.1,8.2,dark,.25);
 // Tapered aluminium cantilever + gleaming diamond stylus tip kissing the LP.
 pipe(shell,[[0,-17.1,46],[0,-20.1,52.6]],.38,chrome);
 mesh(shell,new T.ConeGeometry(.48,1.25,12),chrome,0,-20.5,52.8).rotation.x=Math.PI;
 // Four colour-coded tonearm cartridge lead wires (red, white, green, blue) tucked behind body.
 for(const [wx,col] of [[-4.2,0xd92b2b],[-1.5,0xf2f2ee],[1.5,0x279a4b],[4.2,0x2568d6]]){
  pipe(shell,[[wx,-4.8,29.5],[wx*1.12,-5.8,22.5],[wx*.72,-2.2,15.5]],.44,new T.MeshStandardMaterial({color:col,roughness:.42}));
 }
 for(const x of [-5.8,5.8]){
  box(shell,x,3.35,43,3,.35,14.2,dark,.15);
  cyl(x,4.15,44,2.0,1.5,chrome,shell);
  box(shell,x,4.94,44,3.0,.18,.6,dark,.05);
 }
 pipe(shell,[[8,1.1,30],[15,4.1,30],[23,5.2,30],[31.5,2.2,30]],1.3,chrome);

 // Tonearm rest pillar with spring-clip cradle.
 cyl(149,17,-1,4.2,33,satin);box(deck,149,36,-1,16.2,4.2,7.2,black,1);
 for(const x of [142,156])box(deck,x,40,-1,2.2,8.2,6.2,black,.7);

 // Two machined aluminium rotary selectors (OFF/ON & 33/45/78) with indicator notches.
 const switches=[];
 for(const [i,z] of [45,101].entries()){
  decal(175,.12,z,52,52,shade,.82);const knob=group(deck,175,0,z);
  cyl(0,1.1,0,17.4,2.2,chrome,knob);cyl(0,2.7,0,15.4,1.6,steel,knob);
  cyl(0,3.8,0,12.0,1.5,dark,knob);cyl(0,5.2,0,11.4,3.2,satin,knob);
  box(knob,0,10.2,0,22.4,10.8,5.2,satin,1.05);
  box(knob,6.2,15.7,0,7.5,.35,1.1,dark,.12);
  knob.rotation.y=i?.52:0;
  const mark=texture(512,160,c=>{c.fillStyle='#c9b59e';c.font='bold 56px Arial';c.textAlign='center';c.fillText(i?'33       45       78':'OFF          ON',256,108)});
  decal(175,.17,z+21,36,9,mark);switches.push(knob);
 }
 // Recessed jewel-lensed status LED in turned chrome bezel.
 cyl(195,.35,45,2.4,.7,chrome);cyl(195,.75,45,1.45,1.1,orange);

 // Detailed rear terminal plate: gold-plated RCA phono jacks, knurled brass ground post, EQ switch & DC port.
 box(deck,7,-13,-174.2,134,18.5,2.2,dark,.4);
 for(const [x,col] of [[0,0xf3f1ed],[18,0xc92a27]]){
  cyl(x,-13,-177.2,5.6,5.2,brass).rotation.x=Math.PI/2;
  cyl(x,-13,-180.2,4.2,2.0,new T.MeshStandardMaterial({color:col,roughness:.35})).rotation.x=Math.PI/2;
  cyl(x,-13,-181.2,2.1,1.1,dark).rotation.x=Math.PI/2;
  cyl(x,-13,-181.5,.7,.9,brass).rotation.x=Math.PI/2;
 }
 // Knurled brass GND post + PHONO EQ slide switch + DC 12V jack.
 cyl(-22,-13,-177.5,4.2,6.2,brass).rotation.x=Math.PI/2;
 cyl(-22,-13,-181.2,4.8,2.4,brass).rotation.x=Math.PI/2;
 box(deck,-44,-13,-176.2,14,6.4,3.4,black,.4);box(deck,-47,-13,-178.4,5.4,4.2,3.4,satin,.4);
 cyl(48,-13,-176.8,4.6,4.2,black).rotation.x=Math.PI/2;cyl(48,-13,-179.2,2.4,1.2,dark).rotation.x=Math.PI/2;cyl(48,-13,-179.0,.75,1.8,chrome).rotation.x=Math.PI/2;

 // Open-deck presentation without acrylic dust cover or rear hinge brackets.
 const lid=group(deck,0,1,-172);
 return {deck,rotor,arm,floor,switches,orange,lid,setAlbum};
}
