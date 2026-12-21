import * as T from 'three';
import {satinAluminium,acrylic} from './walkman-finish.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The cassette is loaded vertically; all dimensions are in millimetres.
export function createModel() {
  const root = new T.Group(), pi = Math.PI;
  root.name = 'WM-F1';
  const finish = (color, metalness=.1, roughness=.48, options={}) => new T.MeshStandardMaterial({color,metalness,roughness,...options});
  const alloy=satinAluminium(), shell=finish(0xb9b3aa,.65,.36),
    silver=finish(0xd6d4cd,.8,.26), chrome=finish(0xeae9e5,.96,.14),
    pewter=finish(0x888b90,.82,.30), black=finish(0x07080a,.08,.44,{envMapIntensity:.55}),
    dark=finish(0x16171b,.18,.38,{envMapIntensity:.65}), rubber=finish(0x030406,0,.88,{envMapIntensity:.35}),
    ivory=finish(0xdceeff,.03,.41), orange=finish(0xe3231b,.03,.28),
    lamp=finish(0x651009,.15,.18,{emissive:0xff3003,emissiveIntensity:0});
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group(); parent.add(g);g.position.set(x,y,z);return g;
  };
  function mesh(g,geometry,m,x,y,z){
    const o=new T.Mesh(geometry,m);g.add(o);o.position.set(x,y,z);
    o.castShadow=!m.transparent;o.receiveShadow=true;return o;
  }
  function box(g,m,x,y,z,w,h,d,b=0){
    return mesh(g,b?new RoundedBoxGeometry(w,h,d,b>.5?3:1,b):new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  function disc(g,m,x,y,z,r,d){
    const c=mesh(g,new T.CylinderGeometry(r,r,d,r>4?64:28),m,x,y,z); c.rotation.x=pi/2;return c;
  }
  function ring(g,m,x,y,z,r,t){
    mesh(g,new T.TorusGeometry(r,t,8,r>4?64:32),m,x,y,z);
  }
  function screw(g,x,y,z,angle=0){
    disc(g,black,x,y,z,1.55,.1);disc(g,pewter,x,y,z+.08,1.26,.12);
    for(const a of [angle,angle+pi/2]) box(g,black,x,y,z+.155,1.7,.35,.04).rotation.z=a;
  }
  // Printing plates: use local mm coordinates, top left origin.
  function ink(g,x,y,z,w,h,draw,scale=18){
    const c=document.createElement('canvas');c.width=Math.ceil(w*scale);c.height=Math.ceil(h*scale);
    const p=c.getContext('2d');p.scale(c.width/w,c.height/h);
    function text(s,x,y,width,size,color='#181b21',font='bold',family='Arial, sans-serif'){
      p.save();p.font=`${font} ${size}px ${family}`;p.textBaseline='middle';p.fillStyle=color;
      p.translate(x,y);p.scale(width/p.measureText(s).width,1);p.fillText(s,0,0);p.restore();
    }
    draw(p,text);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const mat=finish(0xffffff,.12,.48,{map,transparent:true,depthWrite:false});
    return mesh(g,new T.PlaneGeometry(w,h),mat,x,y,z);
  }
  // Continuous aperture and milled edge rather than a window painted on the front.
  const wx=13.75,wy=18.1;
  const hinge=group(root,43.3,0,13.5),door=group(hinge,-43.3,0,-13.5);
  let doorOpen=false,doorPhase=0;
  function rect(path,x,y,w,h,r){
    const l=x-w/2,b=y-h/2,t=b+h,a=l+w;
    path.moveTo(l+r,b);path.lineTo(a-r,b);path.quadraticCurveTo(a,b,a,b+r);
    path.lineTo(a,t-r);path.quadraticCurveTo(a,t,a-r,t);path.lineTo(l+r,t);
    path.quadraticCurveTo(l,t,l,t-r);path.lineTo(l,b+r);path.quadraticCurveTo(l,b,l+r,b);
    return path;
  }
  function frame(mat,x,y,w,h,r,iw,ih,ir,z,depth,bevel){
    const s=rect(new T.Shape(),x,y,w,h,r);s.holes.push(rect(new T.Path(),wx,wy,iw,ih,ir));
    mesh(door,new T.ExtrudeGeometry(s,{depth,curveSegments:7,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3}),mat,0,0,z);
  }
  // Proportions traced from the 600px front view: (312,300) is the centre.
  // The cassette door spans x=204..476 and ends at y=438.
  box(root,alloy,0,0,-8.7,87.5,140,12,1.65);
  box(root,pewter,0,0,-2.75,86.9,139.4,.8,.28);
  // Recessed transport well, with the four walls stopping at the door seam.
  box(root,black,7,16.8,-1.83,72,106,1.4,.3);
  box(root,alloy,-36.32,0,3.7,14.86,140,13.8,.8);
  box(root,alloy,7,-53,3.7,73.4,34,13.8,.8);
  box(root,alloy,42.1,17,4.3,3.3,106,13.6,.6);
  box(root,alloy,6.5,68.7,4.3,69,2.6,13.6,.5);
  for(const y of [-23,54])mesh(root,new T.CylinderGeometry(1.2,1.2,14,24),shell,42.5,y,11.55);
  box(root,alloy,-36.32,0,11.75,14.86,140,5.85,1.05);
  box(root,alloy,6.98,-53.15,11.77,73.55,33.7,5.8,1.05);
  frame(alloy,7.38,16.87,71.05,104.9,.7,32.7,85.8,2.3,11.89,2.28,.53);
  frame(shell,wx,wy,31.65,84.72,1.85,30.72,83.86,1.65,11.78,2.46,.12);
  frame(dark,wx,wy,30.94,84.04,1.7,30.1,83.32,1.5,11.8,2.1,.08);
  // Join lines and pressure plate on the inside of the door.
  box(root,rubber,-28.88,16.8,11.1,.64,105.7,1.9,.14);
  box(root,rubber,7.3,-36.12,11.1,71.85,.62,1.92,.14);
  box(door,shell,-15.15,17,11.38,20.2,96,.38,.18);
  for(const x of [-23.8,36.4])for(const y of [-30,63]){
   const fastener=group(door,x,y,11.28);fastener.rotation.y=pi;screw(fastener,0,0,0,.27*x);
  }
  for(const y of [-23,54]){
   for(const dy of [-6,6])mesh(root,new T.CylinderGeometry(1.32,1.32,1.5,32),chrome,42.5,y+dy,11.55);
   box(door,pewter,40.3,y,11.65,4,8,1.1,.36);
  }
  // Upright in the well with the tape edge next to the transport, on the left.
  const tape=group(root,7.65,16.7,0);tape.name='Sony CHF60 • Side A';
  tape.rotation.z=-pi/2;
  const smokeShell=new T.MeshPhysicalMaterial({color:0x0a0b0d,metalness:.05,roughness:.20,clearcoat:.92,clearcoatRoughness:.14,envMapIntensity:.58});
  const smokeDark=finish(0x050608,.06,.44,{envMapIntensity:.45});
  const screwBlack=finish(0x08090c,.45,.26,{envMapIntensity:.55});
  const tapePack=finish(0x09080a,.1,.38,{envMapIntensity:.4});
  const hubWhite=new T.MeshPhysicalMaterial({color:0xeeede7,metalness:.02,roughness:.26,clearcoat:.45,clearcoatRoughness:.26});
  box(tape,smokeShell,0,0,4.52,100,63.6,10.8,2.05);
  box(tape,smokeDark,0,0,9.86,99.4,62.9,.85,.38);
  // Subtle lower side grip ears characteristic of the Sony CHF60 housing.
  for(const sx of [-50.15,50.15])box(tape,smokeShell,sx,-17.8,4.6,.52,17.2,9.5,.24);
  // Grade the Sony CHF60 photograph onto a canvas so the smoked housing, central
  // bridge, and inner tape bay read as deep obsidian black while preserving the
  // crisp white & orange paper label and sharp white tape-scale ticks.
  const chfCanvas=document.createElement('canvas');chfCanvas.width=chfCanvas.height=1000;
  const chfCtx=chfCanvas.getContext('2d');chfCtx.fillStyle='#0a0b0d';chfCtx.fillRect(0,0,1000,1000);
  const img=new T.CanvasTexture(chfCanvas);img.colorSpace=T.SRGBColorSpace;img.anisotropy=8;
  const chfSrc=new Image();
  chfSrc.onload=()=>{
    chfCtx.drawImage(chfSrc,0,0,1000,1000);
    const id=chfCtx.getImageData(0,0,1000,1000),d=id.data;
    for(let y=0;y<1000;y++)for(let x=0;x<1000;x++){
      const k=(y*1000+x)*4,r=d[k],g=d[k+1],b=d[k+2];
      const inLabel=x>=93&&x<=904&&y>=261&&y<=612;
      const inBridge=x>=170&&x<=824&&y>=395&&y<=545;
      const inWin=x>=381&&x<=618&&y>=404&&y<=534;
      const lum=(r*.2126+g*.7152+b*.0722)/255;
      if(!inLabel){
        // Deep obsidian smoked-black ribbed shell with crisp dark waffle sheen.
        const v=Math.pow(lum,2.15)*72;
        d[k]=Math.min(255,v*.98);d[k+1]=Math.min(255,v*.97);d[k+2]=Math.min(255,v*1.02);
      }else if(inWin){
        // Deep black magnetic tape pack inside clear window; remove bright studio backdrop bleed.
        const isTick=lum>.62&&x>=396&&x<=604&&y>=442&&y<=498&&(Math.abs(r-b)<22);
        if(isTick){
          d[k]=236;d[k+1]=238;d[k+2]=242;
        }else{
          const v=Math.pow(Math.min(lum,.65),2.2)*68;
          d[k]=v*1.04;d[k+1]=v*.96;d[k+2]=v*.98;
        }
      }else if(inBridge){
        // Deep matte jet-black central bridge framing the white 6-tooth hubs.
        const v=Math.pow(lum,2.0)*64;
        d[k]=v*.98;d[k+1]=v*.98;d[k+2]=v*1.04;
      }else if((r-b)>16&&r>g){
        // Smooth chroma-preserving recolour: swap Sony CHF60 orange stripe, arrow & CHF text to sleek dark grey.
        const maxC=Math.max(r,g,b),minC=Math.min(r,g,b),span=maxC-minC;
        const sat=Math.min(1,span/185);
        const base=r*.299+g*.587+b*.114;
        const darkGrey=64+Math.max(0,lum-.36)*26;
        const target=Math.min(base,base*(1-sat)+darkGrey*sat);
        d[k]=Math.round(target*.98);
        d[k+1]=Math.round(target*.99);
        d[k+2]=Math.round(Math.min(255,target*1.03));
      }else if(lum<.38&&(r-b)<45){
        // Deepen black print ink (A, SONY, TYPE I, 60) for crisp poster contrast.
        d[k]*=.45;d[k+1]*=.45;d[k+2]*=.48;
      }
    }
    chfCtx.putImageData(id,0,0);
    // Crisp white tape-scale ticks across the darkened central viewing window.
    chfCtx.fillStyle='#eef1f6';
    chfCtx.fillRect(498,444,3.5,52);
    for(const dx of [-96,-72,-48,-24,24,48,72,96])chfCtx.fillRect(498+dx,dx%48===0?455:462,2.5,dx%48===0?30:16);
    chfCtx.fillStyle='#ffffff55';chfCtx.fillRect(402,469,194,2);
    img.needsUpdate=true;
    window.dispatchEvent(new Event('texture-loaded'));
  };
  chfSrc.src='sony-chf60.jpg';
  // Packed surface map (R=clearcoat, G=roughness) + micro-waffle bump map aligned to photo UVs.
  function chf60Surface(){
    const S=500,sc=document.createElement('canvas'),bc=document.createElement('canvas');
    sc.width=sc.height=bc.width=bc.height=S;
    const p=sc.getContext('2d'),b=bc.getContext('2d');
    const rrect=(ctx,x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
    // Smoked glossy polycarbonate outer shell & lower trapezoid.
    p.fillStyle='rgb(235,56,0)';p.fillRect(0,0,S,S);
    // Matte paper label (INDEX + orange stripe + SONY CHF60).
    p.fillStyle='rgb(10,189,0)';rrect(p,46.5,130.5,405.5,175.5,7);
    // Satin charcoal central hub bridge.
    p.fillStyle='rgb(92,112,0)';rrect(p,85.5,198,326,74,5);
    // Mirror-smooth acrylic central tape-scale window.
    p.fillStyle='rgb(255,18,0)';rrect(p,191,202.5,117.5,64,2);
    // Bump: smoked shell waffle ribs, raised lower trapezoid outline, raised paper label, recessed bridge/window.
    b.fillStyle='#808080';b.fillRect(0,0,S,S);
    b.fillStyle='#969696';
    for(let y=108;y<392;y+=4.5)for(let x=22;x<478;x+=4.5)b.fillRect(x,y,2.2,2.2);
    b.strokeStyle='#b8b8b8';b.lineWidth=2.5;
    b.beginPath();b.moveTo(92,390);b.lineTo(104,322);b.lineTo(396,322);b.lineTo(408,390);b.stroke();
    b.fillStyle='#9a9a9a';rrect(b,46.5,130.5,405.5,175.5,7);
    b.fillStyle='#5c5c5c';rrect(b,85.5,198,326,74,5);
    b.fillStyle='#444444';rrect(b,191,202.5,117.5,64,2);
    const surface=new T.CanvasTexture(sc),bump=new T.CanvasTexture(bc);
    surface.anisotropy=bump.anisotropy=8;
    return {surface,bump};
  }
  const {surface:chfSurf,bump:chfBump}=chf60Surface();
  const faceMat=new T.MeshPhysicalMaterial({color:0xffffff,map:img,roughness:1,roughnessMap:chfSurf,clearcoat:.78,clearcoatMap:chfSurf,clearcoatRoughness:.16,bumpMap:chfBump,bumpScale:.22,metalness:.02});
  const sxPx=98.4/903,syPx=62/561;
  const toX=x=>(x-498.5)*sxPx,toY=y=>(497.5-y)*syPx;
  const hubs=[304,694].map(x=>[toX(x),toY(479)]);
  const labelShape=rect(new T.Shape(),0,0,98.4,62,2.45);
  for(const [x,y] of hubs){
    const cut=new T.Path();cut.absarc(x,y,6.95,0,2*pi,true);labelShape.holes.push(cut);
  }
  const face=new T.ShapeGeometry(labelShape,48);
  const {position,uv}=face.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,(498.5+position.getX(i)/sxPx)/1000,1-(497.5-position.getY(i)/syPx)/1000);
  mesh(tape,face,faceMat,0,0,10.32);
  // Five real countersunk black-oxide Phillips screws matching the Sony CHF60 housing.
  for(const [px,py,ang] of [[70,239,.35],[930,243,1.1],[70,760,.8],[929,759,.2],[497.3,694.3,.55]]){
    const x=toX(px),y=toY(py);
    disc(tape,smokeDark,x,y,10.33,1.68,.08);
    disc(tape,screwBlack,x,y,10.37,1.4,.12);
    for(const a of [ang,ang+pi/2])box(tape,black,x,y,10.44,1.45,.28,.04).rotation.z=a;
  }
  // Extruded white 6-tooth Sony hub gear geometry.
  function makeSonyHub(){
    const s=new T.Shape();s.absarc(0,0,6.52,0,2*pi,false);
    const hole=new T.Path(),rOut=5.12,rIn=3.88,tw=.145;
    for(let i=0;i<6;i++){
      const a0=-i*pi/3,a1=a0-tw,a2=a0-pi/3+tw;
      const p0x=rIn*Math.cos(a0+tw),p0y=rIn*Math.sin(a0+tw);
      if(i===0)hole.moveTo(p0x,p0y);else hole.lineTo(p0x,p0y);
      hole.lineTo(rIn*Math.cos(a1),rIn*Math.sin(a1));
      hole.lineTo(rOut*Math.cos(a1-.05),rOut*Math.sin(a1-.05));
      for(let k=1;k<=5;k++){
        const ak=(a1-.05)+(a2+.05-(a1-.05))*k/5;
        hole.lineTo(rOut*Math.cos(ak),rOut*Math.sin(ak));
      }
      hole.lineTo(rIn*Math.cos(a2),rIn*Math.sin(a2));
    }
    hole.closePath();s.holes.push(hole);
    return new T.ExtrudeGeometry(s,{depth:.44,curveSegments:24,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelSegments:2});
  }
  const sonyHubGeo=makeSonyHub();
  const steelPin=finish(0xc4c3bd,.94,.26);
  const reels=hubs.map(([x,y])=>{
    // Static dark chamfered bezel framing the circular hub opening.
    ring(tape,smokeDark,x,y,10.34,6.96,.22);
    ring(tape,dark,x,y,10.39,7.06,.1);
    const reel=group(tape,x,y,10.32);
    // Deep recessed tape chamber + white 6-tooth Sony hub.
    disc(reel,tapePack,0,0,-.34,6.75,.14);
    disc(reel,black,0,0,-.22,5.25,.12);
    mesh(reel,sonyHubGeo.clone(),hubWhite,0,0,-.18);
    ring(reel,hubWhite,0,0,.32,5.88,.22);
    // Keyed Walkman 3-spline drive spindle engaging between the white hub teeth.
    disc(reel,dark,0,0,.02,3.62,.36);ring(reel,pewter,0,0,.22,3.3,.09);
    disc(reel,dark,0,0,.28,2.28,.28);disc(reel,steelPin,0,0,.46,.92,.25);
    for(let j=0;j<3;j++){
      const theta=j*2*pi/3+pi/6;
      box(reel,dark,3.92*Math.cos(theta),3.92*Math.sin(theta),.14,1.9,1.05,.62,.2).rotation.z=theta;
    }
    return reel;
  });
  // Separate dark gasket, polished inner lip and translucent cover.
  frame(chrome,wx,wy,31.09,84.13,1.71,30.77,83.84,1.55,14.015,.14,.052);
  const lens=acrylic();
  mesh(door,new T.ShapeGeometry(rect(new T.Shape(),wx,wy,30.4,83.5,1.45)),lens,0,0,14.08).renderOrder=2;
  // Separate ink masks from the supplied photograph; the underlying metal remains lit in 3D.
  const photo=new Image();photo.onload=()=>{
    function transfer(x,y,w,h,z){
      ink(y<100?door:root,(x+w/2-312)/3.76,(300-y-h/2)/3.76,z,w/3.76,h/3.76,c=>{
        c.drawImage(photo,x,y,w,h,0,0,w/3.76,h/3.76);
        const data=c.getImageData(0,0,c.canvas.width,c.canvas.height),d=data.data;
        for(let k=0;k<d.length;k+=4){d[k+3]=Math.max(0,Math.min(255,(170-d[k+1])*1.95));d[k]=17;d[k+1]=21;d[k+2]=38}
        c.putImageData(data,0,0);
      },10);
    }
    transfer(196,490,259,60,14.76);transfer(320,43,110,25,14.81);
    window.dispatchEvent(new Event('texture-loaded'));
  };photo.src='wm-f1-front.jpg';
  ink(door,-7.8,18,14.79,12,47,(p,txt)=>{
    p.strokeStyle='#181820';p.lineWidth=.29;
    p.stroke(new Path2D('M1.6 16.6 H3.8 V23.1 H5.2 L2.7 29 L.2 23.1 H1.6 Z M8 4 V13.4 H10 M8 43 V33 H10'));
    for(let i=0;i<7;i++)p.fillRect(8.2,15.7+2.46*i,2,.22);
    txt('10',8.2,4,2.15,1.35);txt('0',8.8,43,1.1,1.4);
  },26);
  disc(root,dark,-32.5,26,14.77,2.1,.17);ring(root,chrome,-32.5,26,14.95,1.86,.16);disc(root,lamp,-32.5,26,14.97,1.38,.2);
  const jewel=mesh(root,new T.SphereGeometry(1.24,28,16),new T.MeshPhysicalMaterial({color:0xff3d26,clearcoat:1,roughness:.1,transparent:true,opacity:.48,depthWrite:false}),-32.5,26,15.12);
  jewel.scale.z=.52;jewel.renderOrder=3;
  // Left transport block and its three stepped, black keys with ribbed caps.
  const left=group(root,-43.75,0,0);left.rotation.y=-pi/2;
  box(left,shell,0,24,1.5,23,62,4,.95);box(left,black,0,24,3.52,18,47,.7,.3);
  for(const y of [-4.05,52.15])screw(left,0,y,3.58,y*.07);
  for(const [y,glyph] of [[36.3,'▶'],[19.2,'◀◀'],[6.8,'▶▶']]){
    ink(left,10.2,y,3.57,4,8,(p,txt)=>{p.translate(2,4);p.rotate(pi/2);txt(glyph,-2.5,0,5,2.7)});
  }
  const play=group(left,0,36.3,3.62);
  for(const [key,h] of [[play,18.4],[group(left,0,19.2,3.62),9.5],[group(left,0,6.8,3.62),9.5]]){
    box(key,black,0,0,2.2,16,h,4.8,.56);box(key,silver,0,0,4.8,15.6,h-.9,1.4,.34);
    for(let i=-6;i<=6;i++)box(key,pewter,i*1.07,0,5.51,.31,h-1.45,.09);
  }
  box(left,black,0,-19,.2,6,13,.6,.2);box(left,dark,0,-16,1,5,6,1.8,.4);
  ink(left,0,-38,.18,21,59,(p,txt)=>{txt('PB EQ',5,3,11,2.5);txt('NORMAL',4,21,12,2);txt('METAL',5,26,10,2);txt('SONY',4,54,13,3,'#37373a','900','Georgia')});
  const top=group(root,0,70,0);top.rotation.x=-pi/2;
  box(top,black,0,0,.05,83.8,25.8,.7,.3);
  for(const x of [-41,41])screw(top,x,0,.43,.18*x);
  box(top,dark,0,-7,.38,79.5,9.85,.15,.07);
  const dial=ink(top,0,-7,.49,78,9,(p,txt)=>{
    p.fillStyle='#15151b';p.fillRect(0,0,78,9);txt('FM',1,3,5,2.6,'white');txt('MHz',71,3,6,2.1,'white');
    for(let i=0;i<=100;i++){p.fillStyle='#eeecea';p.fillRect(9+i*.59,5,.16,i%10===0?3:i%5===0?2:1.2)}
    for(let i=0;i<=10;i+=2)txt(String(88+i*2),7+i*5.9,2.6,4,2.45,'white');
  });
  const scaleGlass=mesh(top,new T.PlaneGeometry(78.2,9.4),acrylic(),0,-7,.95);scaleGlass.renderOrder=3;
  const needle=group(top,-3,-7,.68);box(needle,orange,0,0,0,.49,8,.22);
  let tuned=-3;function tune(x){tuned=T.MathUtils.clamp(x,-30,29)}
  const wheel=group(top,-15,5,-5.6);
  for(const knob of [wheel,group(top,5,5,-5.6)]){
    disc(knob,dark,0,0,0,7.5,4.8).rotation.y=pi/2;
    for(let i=0;i<48;i++){const a=i*pi/24;box(knob,pewter,0,7.5*Math.sin(a),7.5*Math.cos(a),4.5,.46,.4).rotation.x=-a}
  }
  box(top,shell,-32,5,1,8,4,1.8,.5);
  function jack(g,x,y,r){disc(g,rubber,x,y,.49,r+.45,.36);ring(g,chrome,x,y,.7,r,.39);disc(g,black,x,y,.73,r-.42,.16);ring(g,pewter,x,y,.84,r-.61,.16);disc(g,rubber,x,y,.84,r-.83,.12)}
  for(const x of [22,35])jack(top,x,5,2.78);
  ink(top,0,4,.47,81,15,(p,txt)=>{for(const [t,x,w] of [['TAPE  FM',1,14],['TUNING',19,12],['VOL',42,7],['PHONES',62,12]])txt(t,x,13,w,1.95,'#fff')});
  const right=group(root,43.75);right.rotation.y=pi/2;
  jack(right,0,-24,3.25);box(right,black,0,22,.22,6,14,.6,.25);box(right,dark,0,25,1,5,6,1.7,.4);
  ink(right,0,0,.18,21,86,(p,txt)=>{txt('STEREO',4,11,13,2);txt('MONO',6,32,9,2);txt('DC IN 6V',4,75,14,2.3)});
  // Removable rear belt clip, battery hatch, pins and case screws.
  const back=group(root,0,0,-14.7);back.rotation.y=pi;
  for(const x of [-38,38])for(const y of [63,-31])screw(back,x,y,.1,x*y);
  box(back,black,-10,-53,.08,65,30,.3,.14);box(back,alloy,-10,-53,.32,64.3,29.3,.61,.27);
  for(let i=0;i<6;i++)box(back,shell,-10,-43-i,.69,20,.4,.26,.11);
  box(back,shell,0,12,.25,61,72,.55,.25);box(back,alloy,0,12,.55,60,71,.52,.22);
  for(const x of [-22,22]){box(back,dark,x,40,2,13,6,3,.7);box(back,silver,x,40,3.5,9,4,1,.35)}
  box(back,pewter,0,30,3,38,10,5,1.3);box(back,shell,0,9,5.5,39,51,2.1,.9);
  box(back,shell,0,-16,4,39,6,4,1.6);ink(back,0,22,6.63,30,9,(p,txt)=>txt('SONY',3,4.5,24,6,'#686862','900','Georgia'));
  ink(back,0,-31,.15,62,8,(p,txt)=>txt('SONY   WM-F1     DC 6V    MADE IN JAPAN',2,4,58,2.5));
  // Cast recesses catch a soft edge shadow along the battery door and side rocker.
  for(const y of [-61,57])screw(right,-5,y,.22,.86);
  for(const x of [-1.65,0,1.65])box(right,pewter,x,25,1.89,.38,4.9,.35,.11);
  for(const x of [-1.65,0,1.65])box(left,pewter,x,-16,1.89,.38,4.9,.35,.11);
  for(const z of [-7,6])for(const x of [-35,35]){
    const base=group(root,x,-70,z);base.rotation.x=pi/2;screw(base,0,0,.06,x);
  }
  // Batch fixed hardware by finish. Keep the transport key and spindles independent.
  const moving=new Set([play,needle,wheel,hinge,...reels]);
  root.attach(play);root.attach(wheel);
  function batch(parent){
    const bins=new Map();parent.updateWorldMatrix(true,true);
    const inverse=parent.matrixWorld.clone().invert();
    function visit(o){
      if(moving.has(o))return;
      if(o.isMesh&&!o.material.transparent){
        if(!bins.has(o.material))bins.set(o.material,[]);
        bins.get(o.material).push(o);
      }
      o.children.forEach(visit);
    }
    parent.children.forEach(visit);
    for(const [m,objects] of bins){
      if(objects.length<2)continue;
      const parts=objects.map(o=>{
        const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
        geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
        o.removeFromParent();return geom;
      });
      mesh(parent,mergeGeometries(parts,false),m,0,0,0);
    }
  }
  moving.forEach(batch);batch(root);
  const rest=play.position.x;
  return {root,dial,tune,setDoor(open){doorOpen=open},update(dt,amount,time){
    doorPhase=T.MathUtils.clamp(doorPhase+(doorOpen?1:-1)*dt*1.55,0,1);
    hinge.rotation.y=1.87*T.MathUtils.smoothstep(doorPhase,0,1);
    needle.position.x+=(tuned-needle.position.x)*(1-Math.exp(-dt*15));
    wheel.rotation.x=-pi/2+(needle.position.x+3)*.067;
    reels[0].rotation.z=-time*2.52;reels[1].rotation.z=-time*3.19;
    lamp.emissiveIntensity=amount*1.35;play.position.x=rest+amount*2.28;
    return doorPhase!==Number(doorOpen)||Math.abs(needle.position.x-tuned)>.01;
  }};
}
