import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';


// Dimensions in millimetres. The Sony PS-LX3BT top plate is the y=0 datum.
export function makeDeck(){
 const deck=new T.Group(), rotor=new T.Group();deck.add(rotor);rotor.position.set(-48,-11,-12);
 const tau=2*Math.PI;
 const metal=(color,metalness=.76,roughness=.29,options={})=>new T.MeshStandardMaterial({color,metalness,roughness,...options});
 const black=metal(0x161619,.24,.54),rubber=metal(0x19191a,.02,.86),chrome=metal(0xd2d1cd,.94,.18),steel=metal(0xbdbbb4,.72,.31),ink=metal(0x242426,.38,.32),dark=metal(0x080809,.32,.4);
 function mesh(p,g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 function box(x,y,z,w,h,d,m,r=0,p=deck){return mesh(p,r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m,x,y,z)}
 function cyl(x,y,z,r,h,m,p=deck){return mesh(p,new T.CylinderGeometry(r,r,h,r>70?192:48),m,x,y,z)}
 function texture(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 function plane(p,x,y,z,w,d,m){const o=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=false;return o}
 const shadow=texture(512,512,c=>{const g=c.createRadialGradient(256,256,0,256,256,256);for(const [s,a] of [[0,.9],[.55,.73],[.8,.44],[1,0]])g.addColorStop(s,`rgba(28,23,22,${a})`);c.fillStyle=g;c.fillRect(0,0,512,512)});
 function shade(x,y,z,w,d,opacity){const o=plane(deck,x,y,z,w,d,new T.MeshBasicMaterial({map:shadow,transparent:true,opacity,depthWrite:false,toneMapped:false}));o.receiveShadow=false;return o}

 // Matt graphite cabinet, inset lower shell and floating rubber isolators.
 const graphite=metal(0x424345,.34,.47), satin=metal(0x393a3d,.59,.32);
 const surface=texture(1024,1024,c=>{
  c.fillStyle='#46474a';c.fillRect(0,0,1024,1024);
  for(let n=0;n<135000;n++){c.fillStyle=n%2?'#ffffff0b':'#00000012';c.fillRect(Math.random()*1024,Math.random()*1024,1,1)}
 });
 box(0,-19,0,430,38,363,metal(0xffffff,.32,.46,{map:surface,bumpMap:surface,bumpScale:.035}),1.6);
 box(0,-39,0,426,3,358,dark,1);box(0,-43,0,416,7,349,black,2);
 const floor=[shade(0,-59,0,690,531,.30),shade(0,-58.9,0,565,465,.65)];
 for(const x of [-173,173])for(const z of [-137,137]){
  cyl(x,-49,z,26,9,ink);cyl(x,-55,z,24,7,rubber);
  floor.push(shade(x,-58.7,z,104,97,.60));
  for(const dx of [-15,15]){cyl(x+dx,-46.6,z+28,3,.5,ink);box(x+dx,-47,z+28,3,.4,.7,dark)}
 }
 function print(p,x,y,z,w,h,str,front=false,logo=false){
  const map=texture(640,144,c=>{c.fillStyle='#eeeeea';c.textAlign='center';c.textBaseline='middle';c.font=logo?'900 133px Georgia':'600 91px Arial';c.fillText(str,320,77,625)});
  const text=plane(p,x,y,z,w,h,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  if(front)text.rotation.x=0;
 }
 print(deck,-175,-17,181.65,47,12,'SONY',true,true);
 print(deck,149,-21,181.65,81,5,'STEREO TURNTABLE SYSTEM    PS-LX3BT',true);
 // Socket recess, output and gain switches at the back.
 box(15,-20,-181.6,149,25,2,dark,1);
 for(const x of [-39,-8]){box(x,-20,-183,23,8,2,black);box(x-4,-20,-185,10,6,5,graphite,.8)}
 for(const x of [25,47,75]){cyl(x,-20,-184,5,5,ink).rotation.x=Math.PI/2;cyl(x,-20,-187,3.2,1,dark).rotation.x=Math.PI/2}
 shade(-48,.08,-12,353,353,.96);
 cyl(-48,1,-12,149,2,dark);
 for(const [r,y,h,m] of [[148,18,10,satin],[148,22.5,1,graphite],[146,24,3,rubber],[150,26.75,2.5,dark]])cyl(0,y,0,r,h,m,rotor);
 const setAlbum=fitRecord({rotor,mesh,cyl,texture,chrome,steel});
 // Automatic straight arm. The entire bearing rotates around the post.
 const arm=new T.Group();arm.position.set(145,0,-103);deck.add(arm);
 shade(145,.12,-103,94,94,.9);
 for(const [r,y,h,m] of [[34,2,4,black],[31,5,4,satin],[28,9,5,ink],[22,15,8,black],[18,21,6,satin]])cyl(145,y,-103,r,h,m);
 cyl(0,27,0,16,14,ink,arm);cyl(0,35,0,14,3,satin,arm);
 box(0,33,0,26,16,33,black,3,arm);
 for(const x of [-14,14]){
  cyl(x,34,0,6.4,3,satin,arm).rotation.z=Math.PI/2;
  cyl(x*1.14,34,0,2,1,chrome,arm).rotation.z=Math.PI/2;
 }
 function shaft(z,r,len,m){cyl(0,34,z,r,len,m,arm).rotation.x=Math.PI/2}
 shaft(-24,6,20,satin);shaft(-38,13,23,black);shaft(-48,13.2,2,graphite);
 shaft(96,4.2,174,metal(0x9b9b99,.88,.24));shaft(21,5.1,14,ink);shaft(179,5.3,15,black);
 const head=new T.Group();head.position.set(0,34,184);head.rotation.y=-.36;arm.add(head);
 box(0,0,13,16,9,36,ink,2,head);box(0,-7,14,13,8,24,black,1,head);
 box(0,-12,20,12,4,16,graphite,1,head);box(0,-14,23,8,2,7,steel,.4,head);
 cyl(0,-15.8,23,.45,2,chrome,head);box(12,2,6,13,1.6,5,satin,.6,head).rotation.z=.2;
 for(const x of [-4,4])cyl(x,4.7,13,1.5,.65,steel,head);
 cyl(145,3,35,9,6,ink);cyl(145,15,35,3,24,black);box(145,28,35,16,4,7,ink,1);
 for(const x of [138,152])box(x,32,35,2,9,6,black,.7);
 const switches=[],orange=metal(0x2396ff,.12,.23,{emissive:0x269aff});
 for(const [i,name] of ['START','STOP','UP/DOWN'].entries()){
  const x=98+i*40;
  box(x,.4,164,39.5,1.5,17,dark,1);
  const key=box(x,1.6,164,38,2.8,15.5,satin,.7);switches.push(key);print(deck,x,3.07,164,26,5.5,name);
 }
 for(const [z,s] of [[43,'33   SPEED   45'],[95,'12    SIZE    7']]){
  cyl(185,1,z,13,2,dark);cyl(185,5,z,12,7,satin);cyl(185,8.7,z,11.5,.6,graphite);
  box(181,9.2,z-6,.9,.45,6,steel).rotation.y=.54;print(deck,185,.16,z-16,34,5,s);
 }
 cyl(-185,1,126,9,2,dark);cyl(-185,2.1,126,8,1.7,satin);cyl(-171,.6,126,1.5,1,orange);
 print(deck,-185,.15,142,35,5,'BLUETOOTH');
 cyl(-182,1,-138,19,2,dark);cyl(-182,4,-138,16,5,ink);cyl(-182,7,-138,4,1,black);
 // Hinged, lightly smoked acrylic canopy. The exposed front strip keeps the keys accessible.
 const lid=new T.Group();lid.position.set(0,1,-177);deck.add(lid);
 for(const x of [-137,137]){
  box(x,-8,-178,35,17,10,black,1.6);box(x,9,2,28,17,6,ink,1,lid);
  cyl(x,1,-177,5,38,satin).rotation.z=Math.PI/2;
 }
 const glass=new T.MeshPhysicalMaterial({color:0x8996a4,transparent:true,opacity:.085,metalness:.18,roughness:.14,clearcoat:1,depthWrite:false,side:T.FrontSide});
 const rim=new T.LineBasicMaterial({color:0x788491,transparent:true,opacity:.46,depthWrite:false});
 function pane(x,y,z,w,h,d){
  const o=box(x,y,z,w,h,d,glass,.85,lid);o.castShadow=o.receiveShadow=false;o.renderOrder=2;
  const edge=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,d)),rim);edge.position.copy(o.position);edge.renderOrder=3;lid.add(edge);
 }
 pane(0,56,163,426,2,326);pane(0,27.5,325,426,55,2);pane(0,27.5,1,426,55,2);
 for(const x of [-212,212])pane(x,27.5,163,2,55,322);
 return {deck,rotor,arm,floor,switches,orange,lid,setAlbum};
}

// Both variants use the same LP, album-selection lifecycle and spindle.
export function fitRecord({rotor,mesh,cyl,texture,chrome,steel},pressing=null){
 const tau=Math.PI*2;
 // View-dependent radial sheen, groove modulation and quiet bands between tracks.
 const vinyl=new T.ShaderMaterial({vertexShader:`varying vec3 p;void main(){vec4 world=modelMatrix*vec4(position,1.);p=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
 fragmentShader:`varying vec3 p;void main(){vec2 uv=p.xz+vec2(48.,12.);float r=length(uv);float a=atan(uv.y,uv.x);vec3 v=normalize(cameraPosition-p);
 float lobe=pow(abs(cos(a+0.72+v.x*.9)),8.)*.095+pow(abs(cos(a-.93+v.x*.6)),18.)*.033;
 float lines=.62+.24*sin(r*23.)+.14*sin(r*9.5);float w=1.-smoothstep(.18,1.2,fwidth(r));lines=mix(.72+.12*sin(r*5.),lines,w);
 float bands=smoothstep(.15,.85,abs(mod(r-58.,17.7)-.9));float b=.006+lobe*(.36+lines*.86)*(.58+.42*bands)+.004*lines;
 if(r<58.||r>146.) b*=.53; if(r>149.)b+=.032;
 gl_FragColor=vec4(vec3(.92,.95,1.)*b,1.);
 #include <colorspace_fragment>
 }`});
 const lp=mesh(rotor,new T.CircleGeometry(150,256),pressing||vinyl,0,28.1,0);lp.rotation.x=-Math.PI/2;lp.castShadow=!pressing;lp.receiveShadow=true;lp.renderOrder=1;
 const label=texture(768,768,c=>{c.fillStyle='#111214';c.fillRect(0,0,768,768);c.translate(384,384);for(const [r,w,col] of [[380,6,'#0008'],[375,2,'#ffffff12'],[138,3,'#0006'],[135,2,'#ffffff10'],[42,3,'#0008']]){c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke()}});
 const paperBump=texture(512,512,c=>{c.fillStyle='#808080';c.fillRect(0,0,512,512);c.translate(256,256);for(const [r,w,col] of [[92,6,'#585858'],[96,4,'#aaaaaa'],[244,6,'#626262'],[28,5,'#484848']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}});
 const stock=label.image;
 const printed=texture(768,768,c=>c.drawImage(stock,0,0));
 const paper=mesh(rotor,new T.CircleGeometry(49.5,192),new T.MeshStandardMaterial({color:0xa8a5a0,map:printed,bumpMap:paperBump,bumpScale:.12,roughness:.92,metalness:0,envMapIntensity:.14}),0,28.4,0);
 paper.rotation.x=-Math.PI/2;paper.receiveShadow=true;
 let revision=0,loadedUrl='';
 function setAlbum(title,artist,url){
  paper.name=`Vinyl label: ${title} — ${artist}`;
  if(!url)return;
  if(url===loadedUrl)return;
  const request=++revision;
  const ctx=printed.image.getContext('2d');
  const art=new Image();art.crossOrigin='anonymous';
  art.onload=()=>{
   if(request!==revision)return;
   loadedUrl=url;
   const edge=Math.min(art.naturalWidth,art.naturalHeight);
   ctx.save();ctx.filter='contrast(1.10) saturate(1.18)';
   ctx.drawImage(art,(art.naturalWidth-edge)/2,(art.naturalHeight-edge)/2,edge,edge,0,0,768,768);
   ctx.restore();
   // A fine pressed edge and concentric spindle ring catch the light.
   for(const [radius,width,colour] of [[380,8,'#10101288'],[375,2,'#fff8'],[138,3,'#0004'],[135,2,'#fff5'],[42,3,'#0006']]){
    ctx.beginPath();ctx.arc(384,384,radius,0,tau);ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke();
   }
   printed.needsUpdate=true;window.dispatchEvent(new Event('texture-loaded'));
  };
  art.src=url;
 }
 setAlbum('Rumours','Fleetwood Mac','https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0257df7ce0eac715cf70e519a7');
 cyl(0,28.8,0,6.2,.9,steel,rotor);cyl(0,29.5,0,5.1,1.1,chrome,rotor);cyl(0,35.4,0,3.6,12.2,chrome,rotor);
 mesh(rotor,new T.CylinderGeometry(2.1,3.6,2.1,48),chrome,0,42.5,0);
 mesh(rotor,new T.SphereGeometry(2.1,32,16,0,tau,0,Math.PI/2),chrome,0,43.5,0);
 return setAlbum;
}
