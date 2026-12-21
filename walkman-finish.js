import * as T from 'three';

// Rolled sheet metal. Sample in millimetres rather than the individual UV
// islands of the bevels, so the brushing runs continuously across the door.
export function satinAluminium(){
 let seed=1982;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const width=512,height=1024,data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++){
  const line=random()-.5;
  let grain=0;
  for(let x=0;x<width;x++){
   const offset=(x+width*y)*4;
   grain=grain*.952+(random()-.5)*.22;
   data[offset]=128+line*125+grain*125;
   data[offset+1]=255*random();data[offset+2]=255*random();data[offset+3]=255;
  }
 }
 const brush=new T.DataTexture(data,width,height);brush.wrapS=brush.wrapT=T.RepeatWrapping;
 brush.magFilter=T.LinearFilter;brush.minFilter=T.LinearMipmapLinearFilter;brush.generateMipmaps=true;brush.anisotropy=8;brush.needsUpdate=true;
 const mat=new T.MeshPhysicalMaterial({color:0xebe5d9,roughness:.345,metalness:.66,clearcoat:.11,clearcoatRoughness:.34});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.brush={value:brush};
  shader.vertexShader='varying vec3 metalPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    metalPoint=position;`);
  shader.fragmentShader='varying vec3 metalPoint; uniform sampler2D brush;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 st=vec2(metalPoint.x+metalPoint.z,metalPoint.y+metalPoint.z*.37);
    vec3 fine=texture2D(brush,st/vec2(104.,106.)).rgb-.5;
    vec3 coarse=texture2D(brush,st/vec2(160.,319.)).rgb-.5;
    float machining=fine.r*.16+coarse.r*.068+fine.g*.045;
    roughnessFactor=clamp(roughnessFactor+machining*.88+.034*coarse.b,.22,.5);
    diffuseColor.rgb*=1.+machining;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal+mat3(viewMatrix) * vec3(.005*coarse.g,.043*fine.r+.016*coarse.r,0.));`);
 };
 return mat;
}

// Reflect a pair of long softboxes in the acrylic. A low central Fresnel term
// keeps the label legible while the edge reflections grow at grazing angles.
export function acrylic(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec3 p,n;void main(){vec4 world=modelMatrix*vec4(position,1.);p=world.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}`,
  fragmentShader:`varying vec3 p,n;
   float strip(float x,float r,float f){return 1.-smoothstep(r,r+f,abs(x));}
   void main(){
    vec3 view=normalize(cameraPosition-p),N=normalize(n),R=reflect(-view,N);
    float f=pow(1.-abs(dot(view,N)),4.);
    float k=R.x+.38*R.y;
    float soft=strip(k-.30,.062,.12)*smoothstep(-.5,.18,R.y);
    float line=strip(k-.39,.005,.008);
    float edge=strip(k+.54,.025,.06);
    float sheen=soft*.17+line*.09+edge*.22;
    vec3 tint=mix(vec3(.13,.18,.22),vec3(.94,.97,1.),clamp(sheen*5.+f,0.,1.));
    gl_FragColor=vec4(tint,min(.8,.065+f*.58+sheen));
    #include <colorspace_fragment>
   }`});
}
