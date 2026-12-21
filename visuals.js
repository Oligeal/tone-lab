// Small WebGL2 surface shared by background previews, full-size art and the
// moving reel. Nothing from the Spotify audio stream is sampled.
window.visuals=(()=>{
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:true,depth:false,premultipliedAlpha:true});
 if(!gl)return null;
 const vs=`#version 300 es
 out vec2 uv;
 void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec2 uv;out vec4 pixel;
 uniform sampler2D cover;
 uniform int mode;
 uniform vec2 size;
 uniform vec3 ink,bg;
 uniform float clock,preview,bow,lightness;
 const float PI=3.14159265;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 readArt(vec2 p){return texture(cover,p+.5).rgb;}
 float grey(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 void main(){
  if(mode==0){
   // Inverse-map the parabolic sleeve. The velocity is signed, so only
   // the middle leads the motion, whichever way the user is scrolling.
   vec2 p=uv-.5;p.x*=1.5;
   float arc=1.-4.*p.y*p.y;
   p.x-=bow*.205*arc;
   vec2 d=abs(p)-vec2(.478);
   float dist=length(max(d,0.))+min(max(d.x,d.y),0.)-.022;
   float alpha=1.-smoothstep(-.002,0.,dist);
   vec2 split=vec2(bow*(.011+.024*arc),0.);
   vec3 colour=vec3(readArt(p+split).r,readArt(p).g,readArt(p-split).b);
   pixel=vec4(colour*lightness*alpha,alpha);return;
  }
  float t=clock;
  if(mode==12){
   // Kaleido halftone: 10-wedge mirrored kaleidoscope screen-printed in hex-staggered era-ink dots.
   float pitch=preview>.5?max(3.2,size.x/32.):clamp(size.x/190.,4.8,8.2);
   vec2 px=uv*size;
   float row=floor(px.y/pitch);
   float shift=mod(row,2.)*.5*pitch;
   float col=floor((px.x-shift)/pitch);
   vec2 cell=(vec2(col+.5,row+.5)*pitch)+vec2(shift,0.);
   vec2 cuv=cell/size;
   vec2 kp=(cuv-.5)*size/max(size.x,size.y);
   float kr=length(kp),kw=PI/5.;
   float ka=atan(kp.y,kp.x)+t*.11;
   ka=abs(mod(ka+kw,2.*kw)-kw);
   vec2 kq=rot(.34*sin(t*.3))*vec2(cos(ka),sin(ka))*kr*1.68;
   vec3 krgb=readArt(kq+vec2(-.37+.07*sin(t*.4),-.16+.12*cos(t*.56)));
   float luma=grey(krgb);
   float rad=pitch*(.06+.41*pow(clamp(1.-luma,0.,1.),1.08));
   float dotMask=1.-smoothstep(rad-.6,rad+.6,length(px-cell));
   float vy=uv.y;
   float vMask=
    vy<.22?mix(.48,.38,vy/.22):
    vy<.38?mix(.38,.78,(vy-.22)/.16):
    vy<.53?mix(.78,1.,(vy-.38)/.15):
    vy<.70?mix(1.,.97,(vy-.53)/.17):
    vy<.87?mix(.97,.45,(vy-.70)/.17):
           mix(.45,.38,(vy-.87)/.13);
   vMask=mix(vMask,1.,step(size.x,size.y));
   float radial=length((uv-vec2(.5,.55))*vec2(1.,size.y/size.x));
   float cAlpha=mix(.14,1.,smoothstep(.05,.42,radial));
   float alpha=dotMask*mix(.58*vMask*cAlpha,1.,preview);
   pixel=vec4(ink*alpha,alpha);return;
  }
  if(mode==13){
   // 1980s CRT Warp Streaks: 80s TV-intro radial soft-glow light beams rushing outward
   // from behind the Walkman over fine CRT scanlines — strictly locked to Pool Blue & Hot Magenta.
   vec2 ar=vec2(size.x/max(size.x,size.y),size.y/max(size.x,size.y));
   vec2 p=(uv-vec2(.5,.53))*ar;
   float r=length(p);
   vec2 artUV=(uv-.5)*ar*.92+.5;
   float aLuma=grey(textureLod(cover,artUV,1.6).rgb);
   float aMask=clamp(pow(max(0.,1.-aLuma),1.15),0.,1.)*smoothstep(.08,.48,r);
   vec3 col=mix(bg,vec3(.02,.46,.88),aMask*.24);
   float brightHalo=0.,brightCore=0.,azureHalo=0.,azureCore=0.,deepAcc=0.;
   vec3 skyHalo=vec3(.30,.89,1.);
   vec3 skyCore=vec3(.76,.97,1.);
   vec3 skyHeart=vec3(.94,.99,1.);
   vec3 azureGlow=vec3(.06,.68,1.);
   vec3 azureBright=vec3(.52,.94,1.);
   vec3 deepBlue=vec3(.02,.36,.82);
   for(int i=0;i<22;i++){
    float fi=float(i);
    float h1=fract(sin(fi*127.1+3.1)*43758.5453);
    float h2=fract(sin(fi*269.5+7.7)*43758.5453);
    float h3=fract(sin(fi*419.2+13.3)*43758.5453);
    float ang=fi*(6.2831853/22.)+(h1-.5)*.26;
    vec2 dir=vec2(cos(ang),sin(ang));
    vec2 perp=vec2(-dir.y,dir.x);
    float speed=.23+.22*h2;
    float life=fract(t*speed+h3);
    float zHead=pow(life,1.8)*1.22+.07;
    float streakLen=.13+pow(life,1.45)*.38;
    float zTail=max(.04,zHead-streakLen);
    float along=dot(p,dir);
    float across=dot(p,perp);
    float segT=clamp((along-zTail)/max(.001,zHead-zTail),0.,1.);
    float width=.008+pow(life,1.65)*(.034+.028*h1);
    float dPerp=abs(across)/width;
    float dAlong=max(0.,max(zTail-along,along-zHead))/(width*1.45);
    float env=smoothstep(0.,.16,life)*(1.-smoothstep(.82,1.,life))*(.30+.70*pow(segT,.72))*(.72+.28*h1);
    float halo=exp(-(dPerp*dPerp*.48+dAlong*dAlong*.75))*env;
    float core=exp(-(dPerp*dPerp*3.4+dAlong*dAlong*2.1))*env;
    if(h2>.42){
     brightHalo+=halo;
     brightCore+=core;
    }else if(h2>.14){
     azureHalo+=halo;
     azureCore+=core;
    }else{
     deepAcc+=halo;
    }
   }
   col=mix(col,deepBlue,clamp(deepAcc*.58,0.,.62));
   col=mix(col,azureGlow,clamp(azureHalo*.66,0.,.76));
   col=mix(col,azureBright,clamp(azureCore*.88,0.,.92));
   col=mix(col,skyHalo,clamp(brightHalo*.68,0.,.78));
   col=mix(col,skyCore,clamp(brightCore*.92,0.,.95));
   col=clamp(col+skyHeart*pow(clamp(brightCore+azureCore*.6,0.,1.),1.55)*.56,0.,1.);
   // Fine 1980s CRT horizontal broadcast scanlines
   float scanPitch=preview>.5?2.5:3.8;
   float scan=sin(uv.y*size.y*(3.14159265/scanPitch));
   col*=1.-.10*(.5-.5*scan*scan);
   float vy=uv.y;
   float vMask=
    vy<.22?mix(.58,.70,vy/.22):
    vy<.40?mix(.70,.96,(vy-.22)/.18):
    vy<.74?mix(.96,1.,(vy-.40)/.34):
    vy<.88?mix(1.,.64,(vy-.74)/.14):
           mix(.64,.52,(vy-.88)/.12);
   vMask=mix(vMask,1.,step(size.x,size.y));
   float alpha=mix(vMask,1.,preview);
   pixel=vec4(col*alpha,alpha);return;
  }
  if(mode==14){
   // 1990s Urban Hymns Duotone 7% blur with choppy, stepped analog gate-weave & VHS tracking jitters.
   float frame=floor(t*10.5);
   float h1=fract(sin(frame*127.1+11.3)*43758.5453);
   float h2=fract(sin(frame*269.5+37.7)*43758.5453);
   float h3=fract(sin(frame*419.2+73.1)*43758.5453);
   float h4=fract(sin(frame*547.8+19.9)*43758.5453);
   float spike=step(.74,h3);
   vec2 gate=vec2((h1-.5)*(.012+spike*.030),(h2-.5)*(.008+spike*.016));
   float bandY=floor(uv.y*(13.+floor(h4*13.)));
   float bh=fract(sin(bandY*91.7+frame*17.3)*43758.5453);
   float slip=step(.82-spike*.14,bh)*(fract(bh*13.7)-.5)*(.032+spike*.052);
   float sc=1.+(h4-.5)*(.012+spike*.024);
   vec2 jUV=((uv-.5)*size/max(size.x,size.y))*sc+gate+vec2(slip,0.)+.5;
   // 9-tap circular 7% soft-focus blur using textureLod mipmaps (exact Urban Hymns warmth).
   float br=.011;
   vec3 c=textureLod(cover,jUV,2.4).rgb*.24;
   for(int k=0;k<8;k++){
    float ang=float(k)*.78539816;
    c+=textureLod(cover,jUV+vec2(cos(ang),sin(ang))*br,2.4).rgb*.095;
   }
   float grain=fract(sin(dot(floor(uv*size*.5),vec2(12.9898,78.233))+frame*3.17)*43758.5453)-.5;
   float flicker=(h3-.5)*(.038+spike*.065);
   float l=grey(c);
   float d=clamp(pow(max(0.,l),.92)*1.16-.08+flicker+grain*.06,0.,1.);
   vec3 duo=mix(bg,ink,d*mix(.62,1.,preview));
   float vy=uv.y;
   float vMask=
    vy<.22?mix(.32,.46,vy/.22):
    vy<.38?mix(.46,.86,(vy-.22)/.16):
    vy<.53?mix(.86,1.,(vy-.38)/.15):
    vy<.70?mix(1.,.96,(vy-.53)/.17):
    vy<.87?mix(.96,.42,(vy-.70)/.17):
           mix(.42,.28,(vy-.87)/.13);
   vMask=mix(vMask,1.,step(size.x,size.y));
   float radial=length((uv-vec2(.5,.55))*vec2(1.,size.y/size.x));
   float cAlpha=mix(.14,1.,smoothstep(.05,.42,radial));
   cAlpha=mix(cAlpha,1.,step(size.x,size.y));
   float alpha=mix(vMask*cAlpha,1.,preview);
   pixel=vec4(duo*alpha,alpha);return;
  }
  if(mode==15){
   // 2000s Glass Ripples: optical liquid-glass wave heightfield refracting the album
   // in deep Navy & Hot Pink with studio specular crests and subtle chromatic dispersion.
   vec2 ar=vec2(size.x/max(size.x,size.y),size.y/max(size.x,size.y));
   vec2 p=(uv-vec2(.5,.54))*ar;
   vec2 o2=vec2(.14*sin(t*.27),.09*cos(t*.23));
   float r1=length(p),r2=length(p-o2);
   float h0=sin(r1*24.-t*1.55)*exp(-r1*1.15)*.62+sin(r2*17.-t*1.15+1.4)*exp(-r2*1.35)*.38+sin(p.x*9.+p.y*6.-t*.95)*.16;
   float eps=.0035;
   vec2 px=p+vec2(eps,0.),py=p+vec2(0.,eps);
   float rx1=length(px),rx2=length(px-o2);
   float hx=sin(rx1*24.-t*1.55)*exp(-rx1*1.15)*.62+sin(rx2*17.-t*1.15+1.4)*exp(-rx2*1.35)*.38+sin(px.x*9.+px.y*6.-t*.95)*.16;
   float ry1=length(py),ry2=length(py-o2);
   float hy=sin(ry1*24.-t*1.55)*exp(-ry1*1.15)*.62+sin(ry2*17.-t*1.15+1.4)*exp(-ry2*1.35)*.38+sin(py.x*9.+py.y*6.-t*.95)*.16;
   vec2 grad=vec2(hx-h0,hy-h0)/eps;
   vec3 N=normalize(vec3(-grad*.042,1.));
   float fresnel=pow(1.-clamp(N.z,0.,1.),2.2);
   vec2 baseUV=(uv-.5)*ar+N.xy*.15;
   vec2 ca=N.xy*(.024+.040*fresnel);
   float lR=grey(textureLod(cover,baseUV+ca+.5,1.2).rgb);
   float lG=grey(textureLod(cover,baseUV+.5,1.2).rgb);
   float lB=grey(textureLod(cover,baseUV-ca+.5,1.2).rgb);
   float hiCap=mix(.64,1.,preview);
   vec3 cR=mix(bg,ink,clamp(pow(max(0.,lR),.9)*1.18-.08,0.,1.)*hiCap);
   vec3 cG=mix(bg,ink,clamp(pow(max(0.,lG),.9)*1.18-.08,0.,1.)*hiCap);
   vec3 cB=mix(bg,ink,clamp(pow(max(0.,lB),.9)*1.18-.08,0.,1.)*hiCap);
   vec3 col=vec3(cR.r,cG.g,cB.b);
   vec3 L1=normalize(vec3(-.42,.62,.66));
   vec3 L2=normalize(vec3(.55,-.35,.75));
   float spec1=pow(max(0.,dot(N,L1)),26.);
   float spec2=pow(max(0.,dot(N,L2)),16.);
   float caustic=clamp(length(grad)*.045,0.,1.)*pow(max(0.,h0*.5+.5),2.2);
   col+=mix(ink,vec3(1.),.65)*(spec1*.52+spec2*.18+fresnel*.30+caustic*.22)*hiCap;
   col*=1.-clamp(-h0,0.,1.)*.18;
   float vy=uv.y;
   float vMask=
    vy<.22?mix(.36,.48,vy/.22):
    vy<.38?mix(.48,.88,(vy-.22)/.16):
    vy<.53?mix(.88,1.,(vy-.38)/.15):
    vy<.70?mix(1.,.96,(vy-.53)/.17):
    vy<.87?mix(.96,.44,(vy-.70)/.17):
           mix(.44,.32,(vy-.87)/.13);
   vMask=mix(vMask,1.,step(size.x,size.y));
   float radial=length((uv-vec2(.5,.55))*vec2(1.,size.y/size.x));
   float cAlpha=mix(.22,1.,smoothstep(.04,.38,radial));
   cAlpha=mix(cAlpha,1.,step(size.x,size.y));
   float alpha=mix(vMask*cAlpha,1.,preview);
   pixel=vec4(col*alpha,alpha);return;
  }
  if(mode==16){
   // Today Silk Refraction (04 · Whisper-Subtle Silk Refraction, intensity 100%, speed 100%):
   // Exact Soft light monochrome obsidian photography undulating through one slow clear-glass wave.
   float sc=min(size.x,size.y)/max(size.x,size.y);
   vec2 q=uv-.5;
   if(size.x>size.y)q.y*=sc;else q.x*=sc;
   vec2 cUV=clamp(q+.5,.002,.998);
   float wavePhase=uv.x*4.4-uv.y*2.4-t*.82;
   float wave=sin(wavePhase);
   float slope=cos(wavePhase);
   float env=.55+.45*sin(uv.y*2.6+t*.35);
   vec2 disp=vec2(slope*.015,wave*.009)*env;
   vec2 sUV=clamp(cUV+disp,.002,.998);
   vec2 ca=disp*.18;
   float lR=grey(textureLod(cover,clamp(sUV+ca,.002,.998),.35).rgb);
   float lG=grey(textureLod(cover,sUV,.35).rgb);
   float lB=grey(textureLod(cover,clamp(sUV-ca,.002,.998),.35).rgb);
   float b=13./255.;
   float D=((16.*b-12.)*b+4.)*b;
   vec3 s=clamp((vec3(lR,lG,lB)-.5)*1.73+.5,0.,1.);
   vec3 sl=mix(b-(1.-2.*s)*b*(1.-b),b+(2.*s-1.)*(D-b),step(.5,s));
   vec3 col=mix(vec3(b),sl,.96);
   col+=vec3(pow(max(0.,slope),6.)*env*.052);
   float vy=uv.y;
   float vMask=
    vy<.22?mix(.46,.42,vy/.22):
    vy<.38?mix(.42,.84,(vy-.22)/.16):
    vy<.55?mix(.84,1.,(vy-.38)/.17):
    vy<.74?mix(1.,.96,(vy-.55)/.19):
    vy<.89?mix(.96,.48,(vy-.74)/.15):
           mix(.48,.38,(vy-.89)/.11);
   vMask=mix(vMask,1.,step(size.x,size.y));
   float radial=length((uv-vec2(.5,.54))*vec2(1.,size.y/size.x));
   float cAlpha=mix(.58,1.,smoothstep(.06,.42,radial));
   cAlpha=mix(cAlpha,1.,step(size.x,size.y));
   float alpha=mix(vMask*cAlpha,1.,preview);
   pixel=vec4(col*alpha,alpha);return;
  }
  if(mode==17){
   // Fine mist: whisper-fine airy micro-stipple haze drifting calmly behind the turntable.
   vec2 ar=vec2(size.x/max(size.x,size.y),size.y/max(size.x,size.y));
   vec2 p=(uv-.5)*ar;
   vec2 q=p+.05*vec2(sin(p.y*3.8+t*.28),cos(p.x*3.4-t*.24));
   float luma=grey(textureLod(cover,q+.5,1.8).rgb);
   float dens=clamp(pow(max(0.,1.-luma),1.35),0.,1.);
   vec2 gc=floor(uv*size/(preview>.5?1.0:1.25));
   float n=fract(sin(dot(gc,vec2(12.9898,78.233))+floor(t*4.)*.13)*43758.5453);
   float speck=smoothstep(1.-dens*.72,1.-dens*.72+.28,n);
   float radial=length((uv-vec2(.5,.55))*vec2(1.,size.y/size.x));
   float cAlpha=mix(.14,1.,smoothstep(.06,.44,radial));
   float alpha=speck*mix(.30*cAlpha,.84,preview);
   pixel=vec4(ink*alpha,alpha);return;
  }
  vec2 p=(uv-.5)*size/max(size.x,size.y);
  vec3 rgb;float strength=.72;
  if(mode==8){
   // Liquid emulsion: two nested waves carry both the picture and a caustic.
   vec2 q=p;
   for(int i=1;i<=3;i++){
    float n=float(i);q+=.06/n*vec2(sin(q.y*9.*n+t*.83+q.x*3.),cos(q.x*8.*n-t+q.y*4.));
   }
   rgb=readArt(q);rgb+=.18*pow(.5+.5*sin(46.*length(p-q)+t),6.);
  }else if(mode==9){
   // A tiled triangular prism with dispersion and moving glass facets.
   vec2 q=rot(.37)*p*7.;q.x+=.35*sin(t*.54);
   vec2 f=fract(q);float s=step(1.,f.x+f.y);
   vec2 offset=rot(-.37)*(f-vec2(.33+.34*s));
   vec2 v=p-offset*.091;vec2 split=offset*.072;
   rgb=vec3(readArt(v+split).r,readArt(v).g,readArt(v-split).b);
   rgb+=.1*(s-.5)+.17*pow(1.-abs(f.x+f.y-1.),28.);
  }else if(mode==10){
   // Mirrored wedges sampled from a slowly precessing area of the sleeve.
   float r=length(p),w=PI/5.;float a=atan(p.y,p.x)+t*.11;
   a=abs(mod(a+w,2.*w)-w);
   vec2 q=rot(.34*sin(t*.3))*vec2(cos(a),sin(a))*r*1.68;
   rgb=readArt(q+vec2(-.37+.07*sin(t*.4),-.16+.12*cos(t*.56)));
  }else{
   // Echo: staggered exposures in expanding contours, tinted like the ink.
   float r=length(p);float ring=r*14.-t*.54;
   float stepNo=floor(ring)+smoothstep(.82,1.,fract(ring));
   float zoom=exp((stepNo-ring)*.16);
   vec2 q=rot((stepNo-ring)*.07)*p*zoom;
   vec3 a=readArt(q),b=readArt(q*.80),c=readArt(q*.62);
   rgb=vec3(a.r,b.g,c.b)*.69+.31*ink;
   rgb+=.18*pow(1.-fract(ring),7.);
  }
  rgb=mix(vec3(grey(rgb)),rgb,1.25);
  // Keep ink and controls readable in every aspect ratio.
  float edge=smoothstep(.1,.52,abs(uv.x-.5));
  float middle=smoothstep(.16,.41,uv.y)*(1.-smoothstep(.68,.88,uv.y));
  float alpha=mix(.065+.11*edge+middle*(.20+.37*edge),1.,preview);
  rgb=mix(clamp(rgb,0.,1.),ink,.09*(1.-preview));
  pixel=vec4(rgb*alpha,alpha);
 }`;
 function compile(type,src){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
  return shader;
 }
 const program=gl.createProgram();
 try{
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 }catch(e){console.warn('Static effects only',e);return null}
 gl.useProgram(program);
 const loc=Object.fromEntries(['mode','size','ink','bg','clock','preview','bow','lightness'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const textures=new Map();
 function draw(ctx,img,mode,theme,time=0,preview=false,bow=0,lightness=1){
  if(!img?.naturalWidth||gl.isContextLost())return false;
  const {width:w,height:h}=ctx.canvas;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);
  if(!textures.has(img.src)){
   if(textures.size>=14){const oldest=textures.keys().next().value;gl.deleteTexture(textures.get(oldest));textures.delete(oldest)}
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)}catch{gl.deleteTexture(tex);return false}
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 
   gl.generateMipmap(gl.TEXTURE_2D);textures.set(img.src,tex);
  }
  gl.bindTexture(gl.TEXTURE_2D,textures.get(img.src));
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,mode?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);
  gl.uniform1i(loc.mode,mode);gl.uniform2f(loc.size,w,h);gl.uniform1f(loc.clock,time);
  gl.uniform1f(loc.preview,Number(preview));gl.uniform1f(loc.bow,bow);gl.uniform1f(loc.lightness,lightness);
  if(theme){
   gl.uniform3fv(loc.ink,theme.display.slice(1).match(/../g).map(n=>parseInt(n,16)/255));
   gl.uniform3fv(loc.bg,theme.bg.slice(1).match(/../g).map(n=>parseInt(n,16)/255));
  }
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(!preview)ctx.clearRect(0,0,w,h);
  ctx.drawImage(canvas,0,0);return true;
 }
 return {draw};
})();
