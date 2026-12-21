// One raster pass per selection. Motion uses composited transforms, not a
// per-frame pixel filter, leaving the GPU free for the interactive models.
(()=>{
 const modes=['Plain','Halftone','Glow','Reeded glass','Grooves','Waveform','Pixels','Risograph'];
 if(window.visuals)modes.push('Liquid','Prism','Kaleido','Echo','Kaleido dots','Live grooves','Jitter blur','Glass ripples','Silk refraction');
 const liveGroovesMode=modes.indexOf('Live grooves');
 const jitterBlurMode=modes.indexOf('Jitter blur');
 const glassRipplesMode=modes.indexOf('Glass ripples');
 const silkRefractionMode=modes.indexOf('Silk refraction');
 const blendStart=modes.length;
 modes.push('Multiply','Soft light','Duotone','Dither');
 const pixelStart=modes.length;
 modes.push('Micro dither','Fine pixels','LCD matrix','Floyd 1-bit','Atkinson','Bayer 8×8');
 const blurMode=modes.length;
 modes.push('Blur');
 const stage=document.getElementById('artStage'),picker=document.getElementById('effects');
 const key=i=>i===0?'sound-studies:art:vinyl-70s-kaleido-ht':i===2?'sound-studies:art:cd-pixel-explore':'sound-studies:art:'+i;
 const fixed={0:modes.indexOf('Kaleido dots')>=0?modes.indexOf('Kaleido dots'):modes.indexOf('Halftone'),1:liveGroovesMode>=0?liveGroovesMode:modes.indexOf('Grooves'),2:jitterBlurMode>=0?jitterBlurMode:blurMode,3:glassRipplesMode>=0?glassRipplesMode:modes.indexOf('Grooves'),4:silkRefractionMode>=0?silkRefractionMode:modes.indexOf('Soft light')};
 const defaults={};
 const isLive=m=>window.visuals&&m>=8&&m<blendStart;
 const alwaysMove=m=>(liveGroovesMode>=0&&m===liveGroovesMode)||(jitterBlurMode>=0&&m===jitterBlurMode)||(glassRipplesMode>=0&&m===glassRipplesMode)||(silkRefractionMode>=0&&m===silkRefractionMode);
 const visibleFor=(i,m)=>m!==liveGroovesMode&&m!==jitterBlurMode&&m!==glassRipplesMode&&m!==silkRefractionMode;
 const selection=albums.map((_,i)=>{
  if(i in fixed)return fixed[i];
  try{const saved=localStorage.getItem(key(i));if(saved!==null&&modes[+saved]&&visibleFor(i,+saved))return +saved}catch{}
  return i in defaults?defaults[i]:1;
 });
 const art=albums.map(()=>({}));
 let active=-1,resizeFrame=0,liveFrame=0,phase=0,previous=0;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function syncMotion(){
  cancelAnimationFrame(liveFrame);liveFrame=0;
  const mode=selection[active],entry=art[active];
  const playing=document.body.dataset.playing==='true';
  if(!entry?.layer||!isLive(mode)||document.hidden||reducedMotion.matches||(!playing&&!alwaysMove(mode))||document.querySelector('dialog[open]')||document.body.classList.contains('wiping'))return;
  previous=performance.now();
  const fps=mode===jitterBlurMode?14:alwaysMove(mode)?30:24;
  function move(now){
   if(now-previous>=1000/fps){
    phase+=Math.min(100,now-previous)*.001*(playing?1.35:1);previous=now;
    visuals.draw(entry.layer.getContext('2d'),entry.image,mode,themeFor(active),phase);
   }
   liveFrame=requestAnimationFrame(move);
  }
  liveFrame=requestAnimationFrame(move);
 }
 document.addEventListener('visibilitychange',syncMotion);
 reducedMotion.addEventListener('change',syncMotion);
 new MutationObserver(syncMotion).observe(document.body,{attributes:true,attributeFilter:['data-playing','class']});
 for(const dialog of document.querySelectorAll('dialog'))new MutationObserver(syncMotion).observe(dialog,{attributes:true,attributeFilter:['open']});
 function surface(w,h){const el=document.createElement('canvas');el.width=w;el.height=h;return el}
 function cover(ctx,image,w,h,pad=0){
  const size=Math.max(w,h)+pad*2;
  ctx.drawImage(image,(w-size)/2,(h-size)/2,size,size);
 }
 function printDots(ctx,image,w,h,theme){
  const pitch=Math.max(4.4,Math.min(8,w/195));
  const cols=Math.ceil(w/pitch)+2,rows=Math.ceil(h/pitch)+2;
  const sample=surface(cols,rows),sc=sample.getContext('2d');
  cover(sc,image,cols,rows);
  const pixels=sc.getImageData(0,0,cols,rows).data;
  ctx.fillStyle=theme.display;ctx.beginPath();
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const k=4*(y*cols+x),luma=(pixels[k]*.21+pixels[k+1]*.72+pixels[k+2]*.07)/255;
   const r=pitch*(.09+.45*Math.pow(1-luma,.86));
   const cx=(x-.5+(y%2)*.5)*pitch,cy=(y-.5)*pitch;
   ctx.moveTo(cx+r,cy);ctx.arc(cx,cy,r,0,Math.PI*2);
  }
  ctx.fill();
 }
 function wash(ctx,image,w,h){
  // Downsample first for a soft colour field even without canvas filter support.
  const tiny=surface(10,10),tc=tiny.getContext('2d');tc.drawImage(image,0,0,10,10);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.filter=`blur(${Math.round(w*.045)}px) saturate(165%)`;
  cover(ctx,tiny,w,h,w*.18);ctx.filter='none';
 }
 function flutes(ctx,image,w,h){
  const width=Math.max(12,Math.round(w/45)),sheet=surface(w,h),c=sheet.getContext('2d');
  c.filter=`blur(${Math.max(1,w/720)}px) saturate(130%)`;cover(c,image,w,h,width);
  for(let x=0;x<w;x++){
   const u=(x%width)/width;
   const sx=Math.max(0,Math.min(w-1,x+width*(.32*Math.sin(u*Math.PI)-.46*u)));
   ctx.drawImage(sheet,sx,0,1,h,x,0,1,h);
  }
  for(let x=0;x<w;x+=width){
   const g=ctx.createLinearGradient(x,0,x+width,0);
   for(const [p,color] of [[0,'#fff9'],[.08,'#fff1'],[.55,'#fff0'],[.96,'#1607284d'],[1,'#fff3']])g.addColorStop(p,color);
   ctx.fillStyle=g;ctx.fillRect(x,0,width,h);
  }
 }
 // Sample a square sleeve at the output aspect ratio. Use the same passes
 // for previews and the full-viewport texture, including the glass transition.
 function stylize(ctx,image,mode,w,h,theme){
  if(mode===1)return printDots(ctx,image,w,h,theme);
  if(mode===2)return wash(ctx,image,w,h);
  if(mode===3)return flutes(ctx,image,w,h);
  const thumb=w<200,unit=thumb?2:Math.max(5,Math.min(11,w/145));
  const scale=Math.min(1,720/Math.max(w,h));
  const sw=Math.ceil(w*scale),sh=Math.ceil(h*scale);
  const c=surface(sw,sh).getContext('2d');cover(c,image,sw,sh);
  const pixels=c.getImageData(0,0,sw,sh).data;
  function value(x,y){
   const k=4*(Math.min(sh-1,Math.max(0,Math.floor(y*scale)))*sw+Math.min(sw-1,Math.max(0,Math.floor(x*scale))));
   return 1-(pixels[k]*.21+pixels[k+1]*.72+pixels[k+2]*.07)/255;
  }
  ctx.save();ctx.fillStyle=ctx.strokeStyle=theme.display;
  if(mode===4){
   // Concentric grooves with a width modulated by the print density.
   const cx=w*.5,cy=h*.55;
   ctx.beginPath();
   for(let r=unit;r<Math.hypot(cx,cy)+unit;r+=unit){
    const n=Math.ceil(Math.PI*2*r/Math.max(1,unit*.52));
    for(const sign of [1,-1])for(let j=0;j<=n;j++){
     const a=sign*2*Math.PI*j/n,dx=Math.cos(a),dy=Math.sin(a);
     const radius=r+sign*unit*(.057+.405*value(cx+dx*r,cy+dy*r));
     const x=cx+dx*radius,y=cy+dy*radius;
     if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
   }
   ctx.fill('evenodd');
  }else if(mode===5){
   ctx.lineWidth=unit*.27;ctx.lineJoin='round';ctx.beginPath();
   for(let y=-unit;y<=h+unit;y+=unit*1.4){
    for(let x=0;x<=w+unit;x+=unit*.21){
     const wave=Math.sin(x/unit*2.55+y*.018);
     const sy=y+wave*unit*.61*Math.pow(value(x,y),1.6);
     if(!x)ctx.moveTo(x,sy);else ctx.lineTo(x,sy);
    }
   }
   ctx.stroke();
  }else if(mode===6){
   const n=thumb?5:unit*3,grid=surface(Math.ceil(w/n),Math.ceil(h/n));
   cover(grid.getContext('2d'),image,grid.width,grid.height);
   ctx.imageSmoothingEnabled=false;ctx.drawImage(grid,0,0,w,h);
   ctx.globalAlpha=.27;
   for(let y=0;y<h;y+=n)for(let x=0;x<w;x+=n){
    ctx.fillStyle=value(x,y)>.55?theme.display:theme.bg;ctx.fillRect(x,y,n,n);
   }
  }else if(mode===7){
   // Two ink passes with a slight offset, like a misregistered poster.
   const sheet=surface(sw,sh),sc=sheet.getContext('2d');
   const mask=sc.createImageData(sw,sh);let seed=482;
   for(const [ink,level,dx] of [[theme.display,.49,0],[theme.bg.toLowerCase()==='#ffd97c'?'#d73b2c':'#ef8f45',.28,unit*1.6]]){
    for(let k=0;k<pixels.length;k+=4){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const density=1-(pixels[k]+2*pixels[k+1]+pixels[k+2])/1020;
     mask.data[k+3]=density+(seed/4294967296-.5)*.32>level?255:0;
    }
    sc.putImageData(mask,0,0);sc.globalCompositeOperation='source-in';sc.fillStyle=ink;sc.fillRect(0,0,sw,sh);
    ctx.globalAlpha=dx?.45:.95;ctx.drawImage(sheet,dx,0,w,h);
   }
  }else if(mode===blurMode){
   // Locked 1990s Urban Hymns Duotone blur (7% soft-focus, 100% strength).
   const bw=thumb?126:Math.min(w,640),bh=Math.max(1,Math.round(bw*h/w));
   const px=Math.round(.07*Math.min(bw,bh)*.11);
   const srcCan=surface(bw,bh),sc=srcCan.getContext('2d');
   sc.imageSmoothingEnabled=true;sc.imageSmoothingQuality='high';
   if(px)sc.filter=`blur(${px}px)`;
   cover(sc,image,bw,bh,Math.max(px*2.4,bw*.06));
   sc.filter='none';
   const imgd=sc.getImageData(0,0,bw,bh),d=imgd.data;
   const hex=s=>[1,3,5].map(o=>parseInt(s.slice(o,o+2),16));
   const bgRgb=hex(theme.bg),dispRgb=hex(theme.display);
   for(let k=0;k<d.length;k+=4){
    const l=(d[k]*.2126+d[k+1]*.7152+d[k+2]*.0722)/255;
    const t=Math.max(0,Math.min(1,Math.pow(l,.92)*1.16-.08));
    d[k]=Math.round(bgRgb[0]+(dispRgb[0]-bgRgb[0])*t);
    d[k+1]=Math.round(bgRgb[1]+(dispRgb[1]-bgRgb[1])*t);
    d[k+2]=Math.round(bgRgb[2]+(dispRgb[2]-bgRgb[2])*t);
    d[k+3]=255;
   }
   sc.putImageData(imgd,0,0);
   ctx.drawImage(srcCan,0,0,w,h);
  }else if(mode>=pixelStart){
   const p=mode-pixelStart;
   // Six crisp micro-pixel / retro 1-bit bitmap studies locked strictly to theme.display over theme.bg.
   const cell=thumb
    ?[1,3,2,1,2,2][p]
    :[Math.max(2,Math.round(w/720)),Math.max(4,Math.round(w/280)),Math.max(4,Math.round(w/420)),Math.max(2,Math.round(w/620)),Math.max(3,Math.round(w/520)),Math.max(3,Math.round(w/500))][p];
   const gw=Math.ceil(w/cell),gh=Math.ceil(h/cell);
   const gcan=surface(gw,gh),gc=gcan.getContext('2d');
   cover(gc,image,gw,gh);
   const gp=gc.getImageData(0,0,gw,gh).data;
   ctx.imageSmoothingEnabled=false;
   ctx.fillStyle=theme.display;
   if(p===0){
    // Micro dither: razor-sharp 2px 4x4 Bayer ordered bitmap.
    const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
     const k=4*(y*gw+x);
     let l=(gp[k]*.2126+gp[k+1]*.7152+gp[k+2]*.0722)/255;
     l=Math.max(0,Math.min(1,(l-.5)*1.18+.5));
     const thr=(bayer[(y&3)*4+(x&3)]+.5)/16;
     if(1-l>thr)ctx.fillRect(x*cell,y*cell,cell,cell);
    }
   }else if(p===1){
    // Fine pixels: clean 5-level tonal pixel blocks (true crisp pixelation, zero dither noise).
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
     const k=4*(y*gw+x);
     const l=(gp[k]*.2126+gp[k+1]*.7152+gp[k+2]*.0722)/255;
     const lvl=Math.round((1-l)*4)/4;
     if(lvl>0){ctx.globalAlpha=lvl;ctx.fillRect(x*cell,y*cell,cell,cell)}
    }
    ctx.globalAlpha=1;
   }else if(p===2){
    // LCD matrix: crisp tiny quantized square pixels with a hairline 1px dot-matrix gap.
    const dot=Math.max(1,cell-1);
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
     const k=4*(y*gw+x);
     const l=(gp[k]*.2126+gp[k+1]*.7152+gp[k+2]*.0722)/255;
     const lvl=Math.round((1-l)*5)/5;
     if(lvl>0){ctx.globalAlpha=lvl;ctx.fillRect(x*cell,y*cell,dot,dot)}
    }
    ctx.globalAlpha=1;
   }else if(p===3||p===4){
    // Floyd-Steinberg (p=3) or Bill Atkinson (p=4) 1-bit error-diffusion micro-pixels.
    const buf=new Float32Array(gw*gh);
    for(let i=0;i<gw*gh;i++){
     const k=i*4;
     let v=1-(gp[k]*.2126+gp[k+1]*.7152+gp[k+2]*.0722)/255;
     buf[i]=Math.max(0,Math.min(1,(v-.5)*1.16+.5));
    }
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
     const idx=y*gw+x,old=buf[idx],bit=old>.5?1:0,err=old-bit;
     if(bit)ctx.fillRect(x*cell,y*cell,cell,cell);
     if(p===3){
      if(x+1<gw)buf[idx+1]+=err*(7/16);
      if(y+1<gh){
       if(x>0)buf[idx+gw-1]+=err*(3/16);
       buf[idx+gw]+=err*(5/16);
       if(x+1<gw)buf[idx+gw+1]+=err*(1/16);
      }
     }else{
      const e=err/8;
      if(x+1<gw)buf[idx+1]+=e;
      if(x+2<gw)buf[idx+2]+=e;
      if(y+1<gh){
       if(x>0)buf[idx+gw-1]+=e;
       buf[idx+gw]+=e;
       if(x+1<gw)buf[idx+gw+1]+=e;
      }
      if(y+2<gh)buf[idx+gw*2]+=e;
     }
    }
   }else if(p===5){
    // Bayer 8x8: ultra-fine 64-level ordered pixel halftone.
    const b8=[
      0,32,8,40,2,34,10,42, 48,16,56,24,50,18,58,26,
      12,44,4,36,14,46,6,38, 60,28,52,20,62,30,54,22,
      3,35,11,43,1,33,9,41, 51,19,59,27,49,17,57,25,
      15,47,7,39,13,45,5,37, 63,31,55,23,61,29,53,21
    ];
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
     const k=4*(y*gw+x);
     let l=(gp[k]*.2126+gp[k+1]*.7152+gp[k+2]*.0722)/255;
     l=Math.max(0,Math.min(1,(l-.5)*1.14+.5));
     const thr=(b8[(y&7)*8+(x&7)]+.5)/64;
     if(1-l>thr)ctx.fillRect(x*cell,y*cell,cell,cell);
    }
   }
  }else if(mode>=blendStart){
   const sub=mode-blendStart;
   const hex=s=>[1,3,5].map(o=>parseInt(s.slice(o,o+2),16));
   const bgRgb=hex(theme.bg),dispRgb=hex(theme.display);
   const sheet=surface(sw,sh),sc=sheet.getContext('2d'),out=sc.createImageData(sw,sh),od=out.data;
   if(sub===0||sub===1){
    // High-contrast monochrome plate composited directly onto theme.bg with multiply / soft-light
    // so there are zero extra colours and zero white/grey bleed across stacking contexts.
    for(let k=0;k<pixels.length;k+=4){
     const l=(pixels[k]*.2126+pixels[k+1]*.7152+pixels[k+2]*.0722)/255;
     const s=Math.max(0,Math.min(1,(l-.5)*(sub===0?1.4:1.65)+.5));
     const v=Math.round((sub===0?.05+.95*s:s)*255);
     od[k]=od[k+1]=od[k+2]=v;od[k+3]=255;
    }
    sc.putImageData(out,0,0);
    ctx.fillStyle=theme.bg;ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.globalCompositeOperation=sub===0?'multiply':'soft-light';
    ctx.globalAlpha=sub===0?.92:.96;
    ctx.drawImage(sheet,0,0,w,h);
    ctx.restore();
   }else if(sub===2){
    // Pure two-colour editorial duotone (bg shadows <-> display highlights, zero extra hues).
    const bgL=(bgRgb[0]*.21+bgRgb[1]*.72+bgRgb[2]*.07)/255;
    const dispL=(dispRgb[0]*.21+dispRgb[1]*.72+dispRgb[2]*.07)/255;
    const lo=bgL<dispL?bgRgb:dispRgb,hi=bgL<dispL?dispRgb:bgRgb;
    for(let k=0;k<pixels.length;k+=4){
     const l=(pixels[k]*.2126+pixels[k+1]*.7152+pixels[k+2]*.0722)/255;
     const t=Math.max(0,Math.min(1,Math.pow(l,.92)*1.12-.06));
     od[k]=Math.round(lo[0]+(hi[0]-lo[0])*t);
     od[k+1]=Math.round(lo[1]+(hi[1]-lo[1])*t);
     od[k+2]=Math.round(lo[2]+(hi[2]-lo[2])*t);
     od[k+3]=255;
    }
    sc.putImageData(out,0,0);ctx.drawImage(sheet,0,0,w,h);
   }else if(sub===3){
    // Static 4x4 Bayer ordered bitmap dither locked strictly to the player's 2-colour palette.
    const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    const cell=thumb?2:Math.max(3,Math.round(w/340));
    const gw=Math.ceil(w/cell),gh=Math.ceil(h/cell);
    const gcan=surface(gw,gh),gc=gcan.getContext('2d');
    cover(gc,image,gw,gh);
    const gp=gc.getImageData(0,0,gw,gh).data;
    ctx.fillStyle=theme.display;
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
     const k=4*(y*gw+x);
     const l=(gp[k]*.2126+gp[k+1]*.7152+gp[k+2]*.0722)/255;
     const thr=(bayer[(y&3)*4+(x&3)]+.5)/16;
     if(1-l>thr)ctx.fillRect(x*cell,y*cell,cell,cell);
    }
   }
  }
  ctx.restore();
 }
 function paint(image,mode,theme,w,h){
  const layer=surface(w,h),c=layer.getContext('2d');
  if(!image||!mode)return layer;
  if(isLive(mode)){
   if(visuals.draw(c,image,mode,theme,phase))return layer;
   mode=1;
  }
  stylize(c,image,mode,w,h,theme);
  // Preserve a quiet area for the headline, track information and controls.
  const veil=c.createLinearGradient(0,0,0,h);
  const blendIdx=mode-blendStart;
  const strength=mode===blurMode?1:mode>=pixelStart?[.58,.54,.64,.56,.62,.58][mode-pixelStart]:mode>=blendStart?[.94,.94,.52,.48][blendIdx]:[0,.47,.72,.52,.46,.68,.56,.52][mode];
  const stops=mode===blurMode
   ? [[0,.32],[.22,.46],[.38,.86],[.53,1],[.7,.96],[.87,.42],[1,.28]]
   : mode===1||mode>=4
   ? [[0,.48],[.22,.38],[.38,.78],[.53,1],[.7,.97],[.87,.45],[1,.38]]
   : [[0,.08],[.22,.16],[.38,.65],[.53,1],[.7,.97],[.87,.11],[1,.04]];
  for(const [pos,weight] of stops)veil.addColorStop(pos,`rgba(0,0,0,${strength*weight})`);
  c.globalCompositeOperation='destination-in';c.fillStyle=veil;c.fillRect(0,0,w,h);
  const centre=c.createRadialGradient(w*.5,h*.55,0,w*.5,h*.55,w*.42);
  centre.addColorStop(0,'#0002');centre.addColorStop(.58,'#0008');centre.addColorStop(1,'#000');
  c.fillStyle=centre;c.fillRect(0,0,w,h);
  if(mode===1||mode>=4){
   // Soften the print just beneath the caption; keep the sides textured.
   const caption=document.getElementById('caption').getBoundingClientRect();
   c.save();c.globalCompositeOperation='destination-out';
   c.translate(w/2,h*(caption.top+caption.height/2)/innerHeight);
   c.scale(Math.min(w*.6,400*w/innerWidth),h*.065);
   const fade=c.createRadialGradient(0,0,0,0,0,1);
   fade.addColorStop(0,'#000e');fade.addColorStop(.55,'#000b');fade.addColorStop(1,'#0000');
   c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore();
  }
  return layer;
 }
 const buttons=modes.map((label,mode)=>{
  const b=document.createElement('button'),thumb=surface(126,68);b.type='button';b.append(thumb,label);
  b.onclick=()=>{if(active in fixed)return;selection[active]=mode;try{localStorage.setItem(key(active),mode)}catch{}render()};
  picker.append(b);return b;
 });
 function bake(i){
  const entry=art[i],mode=selection[i];
  if(!entry?.image||!mode)return null;
  const theme=themeFor(i);
  const factor=Math.min(1.5,devicePixelRatio,(isLive(mode)?1440:2000)/Math.max(innerWidth,innerHeight));
  const w=Math.round(innerWidth*factor),h=Math.round(innerHeight*factor);
  const sig=[entry.id,mode,theme.bg,theme.display,w,h].join('|');
  if(entry.layer&&entry.sig===sig)return entry.layer;
  const layer=paint(entry.image,mode,theme,w,h);
  layer.dataset.effect=modes[mode];
  if((mode>=pixelStart&&mode<blurMode)||mode===blendStart+3)layer.dataset.pixelated='true';
  entry.layer=layer;entry.sig=sig;
  return layer;
 }
 function render(instant=false){
  if(active<0)return;
  const theme=themeFor(active),entry=art[active],mode=selection[active];
  if(!(active in fixed))buttons.forEach((button,i)=>{
   const show=visibleFor(active,i);
   button.hidden=!show;
   if(!show)return;
   button.setAttribute('aria-pressed',String(i===mode));
   const c=button.firstChild.getContext('2d');c.fillStyle=theme.bg;c.fillRect(0,0,126,68);
   if(entry.image&&i){
    if(isLive(i))visuals.draw(c,entry.image,i,theme,phase,true);else stylize(c,entry.image,i,126,68,theme);
   }
  });
  const layer=bake(active);
  syncMotion();
  const old=stage.lastElementChild;
  if(layer&&layer===old){layer.getAnimations().forEach(a=>a.cancel());layer.style.opacity='';return}
  if(layer){
   layer.getAnimations().forEach(a=>a.cancel());
   layer.style.opacity='';
   stage.append(layer);
  }
  if(instant||matchMedia('(prefers-reduced-motion:reduce)').matches){
   for(const child of [...stage.children])if(child!==layer)child.remove();
   return;
  }
  if(layer)layer.animate([{opacity:0},{opacity:1}],{duration:480});
  if(old&&old!==layer)old.animate([{opacity:1},{opacity:0}],{duration:450,fill:'forwards'}).onfinish=()=>{if(old!==stage.lastElementChild)old.remove()};
 }
 function loadEraArt(i,id,instantOnReady){
  const entry=art[i]={id};
  return coverURL(id).then(url=>{
   if(entry!==art[i])return;
   if(!url){if(i===active)render(false);return}
   return new Promise(resolve=>{
    const image=new Image();image.crossOrigin='anonymous';
    image.onerror=()=>{if(entry===art[i]&&i===active)render(false);resolve()};
    image.onload=()=>{
     if(entry!==art[i])return resolve();
     entry.image=image;
     if(i===active){render(instantOnReady);return resolve()}
     const done=()=>{if(entry===art[i])bake(i);resolve()};
     if(window.requestIdleCallback)requestIdleCallback(done,{timeout:900});else setTimeout(done,16);
    };
    image.src=url;
   });
  }).catch(()=>{});
 }
 const warmQueue=[1,4,2,3];
 let warming=false;
 function preloadBackdrops(){
  if(warming||!warmQueue.length)return;
  warming=true;
  const i=warmQueue.shift();
  const album=albums[i]?.[0];
  const task=album&&!art[i].id?loadEraArt(i,album[3],false):Promise.resolve();
  task.finally(()=>{
   warming=false;
   if(!warmQueue.length)return;
   if(window.requestIdleCallback)requestIdleCallback(preloadBackdrops,{timeout:1000});else setTimeout(preloadBackdrops,60);
  });
 }
 function select(i,id){
  const switchedEra=i!==active;
  cancelAnimationFrame(liveFrame);active=i;
  if(art[i].id===id){
   if(art[i].image){render(switchedEra);return}
   if(switchedEra)stage.replaceChildren();
   return;
  }
  if(switchedEra)stage.replaceChildren();
  else if(!stage.lastElementChild||!selection[i])render(false);
  loadEraArt(i,id,false);
 }
 window.addEventListener('album-change',({detail})=>{
  select(detail.era,detail.id);
  setTimeout(preloadBackdrops,250);
 });
 window.addEventListener('player-colour',({detail})=>{if(detail===active)render(false)});
 window.addEventListener('resize',()=>{
  cancelAnimationFrame(resizeFrame);
  resizeFrame=requestAnimationFrame(()=>{
   render(true);
   let idx=0;
   const rebakeRest=()=>{
    while(idx<art.length&&(idx===active||!art[idx]?.image))idx++;
    if(idx>=art.length)return;
    bake(idx++);
    if(window.requestIdleCallback)requestIdleCallback(rebakeRest,{timeout:900});else setTimeout(rebakeRest,40);
   };
   rebakeRest();
  });
 });
 window.drawBackdrop=(ctx,i,w,h)=>{
  const layer=bake(i);
  if(!layer)return;
  ctx.save();
  if(layer.dataset.pixelated==='true')ctx.imageSmoothingEnabled=false;
  ctx.drawImage(layer,0,0,w,h);
  ctx.restore();
 };
})();
