import * as T from 'three';

// A custom environment for the upright player. Flags between the light cards
// create alternating bright and dark reflections on narrow polished edges.
export function walkmanStudio(renderer,scene,key,front){
 const normalRoom=scene.environment;
 const rig=new T.Scene();rig.background=new T.Color(0x26252a);
 function bank(x,y,z,w,h,brightness,tint,roll=0){
  const colour=new T.Color(tint).multiplyScalar(brightness);
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:colour,side:T.DoubleSide}));
  panel.position.set(x,y,z);panel.lookAt(0,0,0);panel.rotateZ(roll);rig.add(panel);
 }
 // Large neutral key, narrow kicker, ceiling bounce and low warm reflector.
 bank(3.6,2.3,5,4.4,7,2.35,0xfff9f2,-.26);
 bank(5.4,.3,1.5,.85,9,4.4,0xedf6ff);
 bank(-5.2,1,1.3,1.4,10,1.45,0xe4efff);
 bank(-4,3,-4,2.35,7,4.2,0xf2faff,.1);
 bank(1,5.8,0,8,4,2.6,0xffffff);
 bank(-2,-3.7,4,8,2.2,.73,0xffe2c5);
 bank(2,-1,-6,5,6,1.25,0xf0eced);
 bank(-.9,1.2,6,.7,7,1.1,0xffffff,-.24);
 const pmrem=new T.PMREMGenerator(renderer);
 const reflection=pmrem.fromScene(rig,.012,.1,40).texture;
 pmrem.dispose();rig.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});
 const edge=new T.DirectionalLight(0xdce9ff,2.1);edge.position.set(-3.7,2,-3);edge.visible=false;scene.add(edge);
 const standard=key.position.clone();
 return i=>{
  const isDeck=i===0,isTape=i===1,isCd=i===2,isIpod=i===3,studio=isDeck||isTape||isCd||isIpod;
  scene.environment=studio?reflection:normalRoom;
  scene.environmentIntensity=isDeck?.52:isTape?.64:isCd?.96:isIpod?1.08:.74;
  front.visible=isIpod;
  front.intensity=isIpod?.85:1.85;
  edge.visible=studio;
  if(isDeck){
   key.position.set(-460,480,340);
   edge.position.set(420,300,-360);edge.intensity=.35;
   Object.assign(key.shadow.camera,{left:-270,right:270,bottom:-270,top:270});
   key.shadow.camera.updateProjectionMatrix();
  }else if(isTape){
   key.position.set(445,865,525);
   edge.position.set(-3.7,2,-3);edge.intensity=2.1;
  }else if(isCd){
   key.position.set(-480,740,420);
   edge.position.set(380,260,-340);edge.intensity=1.65;
  }else if(isIpod){
   key.position.set(-240,680,640);
   edge.position.set(-3.7,2,-3);edge.intensity=2.1;
  }else{
   key.position.copy(standard);
   Object.assign(key.shadow.camera,{left:-320,right:320,bottom:-320,top:320});
   key.shadow.camera.updateProjectionMatrix();
  }
  key.intensity=isDeck?2.10:isTape?2.8:isCd?2.35:isIpod?2.55:1.5;
  key.shadow.normalBias=isDeck?.18:studio?.12:.35;
  key.shadow.bias=isDeck?-.00009:studio?-.000045:-.00018;
 };
}

// Integrate a soft rectangular area source across the actual cabinet footprint.
// Each slice is wider and fainter as the casting edge gets farther from the floor.
// This is baked once; the contact remains anchored in object space during orbit.
export function floorShadow(){
 const c=document.createElement('canvas');c.width=1024;c.height=768;
 const ctx=c.getContext('2d');
 const px=3.2;
 function stamp(x,z,w,d,blur,opacity,radius){
  ctx.filter=`blur(${blur*px}px)`;
  ctx.fillStyle=`rgba(15,8,14,${opacity})`;
  ctx.beginPath();ctx.roundRect(512+(x-w/2)*px,384+(z-d/2)*px,w*px,d*px,radius*px);ctx.fill();
 }
 // Top of texture is back of stage; shadow projects back and to the left.
 for(let i=14;i>=0;i--){
  const t=i/14;stamp(26-70*t,32-82*t,87,30,2.1+t*12,.065-t*.032,3);
 }
 stamp(25,31,90,33,6,.36,4);stamp(26,32,87,29,1.35,.65,2);
 const map=new T.CanvasTexture(c);map.anisotropy=8;
 const mesh=new T.Mesh(new T.PlaneGeometry(320,240),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 mesh.rotation.x=-Math.PI/2;mesh.position.set(-26,-70.71,-32);
 return mesh;
}
