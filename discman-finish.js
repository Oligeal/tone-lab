import * as T from 'three';

// Fine pearl bead-blasted metallic silver for the Sony D-EJ011 domed lid.
// Supports an embossed chrome relief map (SONY wordmark) plus printed ink (W. & text).
export function pearlDome(colorMap, reliefMap) {
  let seed = 2004;
  function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  const size = 256, data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    data[o] = Math.round(random() * 255);
    data[o + 1] = Math.round(random() * 255);
    data[o + 2] = Math.round(random() * 255);
    data[o + 3] = 255;
  }
  const flake = new T.DataTexture(data, size, size);
  flake.wrapS = flake.wrapT = T.RepeatWrapping;
  flake.magFilter = T.LinearFilter;
  flake.minFilter = T.LinearMipmapLinearFilter;
  flake.generateMipmaps = true;
  flake.anisotropy = 8;
  flake.needsUpdate = true;

  const mat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    map: colorMap,
    bumpMap: reliefMap,
    bumpScale: 0.42,
    metalness: 0.68,
    roughness: 0.30,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28
  });
  mat.customProgramCacheKey = () => 'dej011-pearl-dome-1';
  mat.onBeforeCompile = shader => {
    shader.uniforms.flake = { value: flake };
    shader.uniforms.relief = { value: reliefMap };
    shader.vertexShader = 'varying vec3 domePt; varying vec2 domeUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ndomePt = position;\ndomeUv = uv;'
    );
    shader.fragmentShader = 'varying vec3 domePt; varying vec2 domeUv; uniform sampler2D flake; uniform sampler2D relief;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec3 sp = texture2D(flake, domePt.xz / 14.0).rgb - 0.5;
        vec3 sp2 = texture2D(flake, domePt.xz / 37.0).rgb - 0.5;
        float emboss = smoothstep(0.56, 0.85, texture2D(relief, domeUv).r);
        float inkDark = 1.0 - smoothstep(0.08, 0.35, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)));
        roughnessFactor = clamp(roughnessFactor + sp.r * 0.09 + sp2.g * 0.04, 0.22, 0.42);
        roughnessFactor = mix(roughnessFactor, 0.11, emboss);
        roughnessFactor = mix(roughnessFactor, 0.22, inkDark);
        diffuseColor.rgb *= 1.0 + sp.g * 0.045 + sp2.r * 0.02;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.97, emboss);
        metalnessFactor = mix(metalnessFactor, 0.08, inkDark);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + mat3(viewMatrix) * vec3(sp.r * 0.015, 0.0, sp.b * 0.015));`);
  };
  return mat;
}

// Iridescent optical polycarbonate CD finish (spectral rainbow bands move with view direction).
export function radialFinish(map, optical = true) {
  const finish = new T.MeshPhysicalMaterial({
    map,
    metalness: optical ? 0.59 : 0.53,
    roughness: optical ? 0.21 : 0.37,
    clearcoat: optical ? 0.78 : 0.19,
    clearcoatRoughness: optical ? 0.11 : 0.24
  });
  finish.customProgramCacheKey = () => optical ? 'polycarbonate-1' : 'spun-silver-1';
  finish.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 radialV; varying vec2 localP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
     localP = position.xy;
     radialV = normalMatrix * vec3(position.xy, 0.);`);
    s.fragmentShader = 'varying vec3 radialV; varying vec2 localP;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float radius = length(localP);
      float freq = radius * 42.;
      float attenuation = 1. - smoothstep(.04, .38, fwidth(radius));
      float grooves = (.5 * sin(freq) + .31 * sin(freq * 1.39) + .19 * cos(freq * .52)) * attenuation;
      roughnessFactor += grooves * .065;
      diffuseColor.rgb *= 1. + .045 * grooves;
     `).replace('#include <opaque_fragment>', `
      vec3 viewDir = normalize(vViewPosition);
      vec3 radial = normalize(radialV + vec3(.00001));
      vec3 tangent = normalize(cross(normal, radial));
      vec3 sun = normalize(mat3(viewMatrix) * vec3(-.65, .8, .28));
      vec3 fill = normalize(mat3(viewMatrix) * vec3(.6, .48, -.92));
      vec3 halfV = normalize(viewDir + sun);
      float stripe = dot(halfV, tangent);
      float stripB = dot(normalize(viewDir + fill), tangent);
      float gleam = exp(-38. * stripe * stripe) + .55 * exp(-62. * stripB * stripB);
      float edge = 1. - smoothstep(${optical ? '56., 59.' : '60., 64.'}, radius);
      ${optical ? `
       vec3 spectrum = .5 + .5 * cos(6.2831853 * (vec3(.03, .69, .36) + stripe * 1.63 + dot(radial, halfV) * .68 + radius * .0007));
       float foil = exp(-8. * stripe * stripe) + .44 * exp(-15. * stripB * stripB);
       outgoingLight *= .84 + .21 * edge;
       outgoingLight += foil * mix(vec3(.085), spectrum, .75) * diffuseColor.rgb + .09 * gleam;
      ` : `
       float brightness = dot(diffuseColor.rgb, vec3(.21, .72, .07));
       outgoingLight *= .82 + .13 * edge + .13 * dot(radial, halfV);
       outgoingLight += brightness * (.27 * gleam + .04 * grooves) * smoothstep(0., 5., radius);
      `}
      #include <opaque_fragment>`);
  };
  return finish;
}

// Multi-layer soft grounded circular area shadow for the Sony D-EJ011.
export function discShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 768;
  const ctx = c.getContext('2d');
  function oval(x, z, r, blur, alpha) {
    ctx.filter = `blur(${blur * 2.8}px)`;
    ctx.fillStyle = `rgba(10, 8, 22, ${alpha})`;
    ctx.beginPath(); ctx.arc(384 + x * 2.8, 384 + z * 2.8, r * 2.8, 0, Math.PI * 2); ctx.fill();
  }
  oval(16, -7, 70, 12, 0.34);
  oval(7, -3, 66, 4.5, 0.48);
  oval(0, 0, 62, 2.2, 0.54);
  for (const a of [-0.9, 0.9, Math.PI]) oval(50 * Math.sin(a), 50 * Math.cos(a), 5.5, 2, 0.78);
  const map = new T.CanvasTexture(c); map.anisotropy = 8;
  const pad = new T.Mesh(
    new T.PlaneGeometry(768 / 2.8, 768 / 2.8),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = -13.45;
  return pad;
}
