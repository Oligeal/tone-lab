import * as T from 'three';

// Physically shaded black LP vinyl with real shadow reception, concentric micro-grooves,
// silent inter-track bands, glossy deadwax, and studio-anchored anisotropic bow-tie sheen.
export function anisotropicVinyl() {
  const mat = new T.MeshPhysicalMaterial({
    color: 0x010101,
    metalness: 0.02,
    roughness: 0.18,
    clearcoat: 0.18,
    clearcoatRoughness: 0.54,
    reflectivity: 0.92,
    envMapIntensity: 0.058
  });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vinylWorld; varying vec2 vinylLocal;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvinylLocal = position.xy;\nvinylWorld = (modelMatrix * vec4(position, 1.0)).xyz;'
    );
    shader.fragmentShader = 'varying vec3 vinylWorld; varying vec2 vinylLocal;\n' + shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float vr = length(vinylLocal);
        float vBands = smoothstep(0.16, 0.85, abs(mod(vr - 58.0, 17.5) - 0.85));
        float vPlay = smoothstep(57.0, 59.0, vr) * (1.0 - smoothstep(145.5, 147.0, vr));
        float vFine = 0.5 + 0.34 * sin(vr * 25.0) + 0.16 * sin(vr * 11.2);
        float vAnti = 1.0 - smoothstep(0.16, 1.15, fwidth(vr));
        vFine = mix(0.55 + 0.18 * sin(vr * 5.4), vFine, vAnti);
        roughnessFactor = mix(0.08, clamp(0.18 + 0.14 * vFine, 0.12, 0.98), vPlay * (0.28 + 0.72 * vBands));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec2 vRel = vinylWorld.xz + vec2(48.0, 12.0);
        float va = atan(vRel.y, vRel.x);
        vec3 vEye = normalize(cameraPosition - vinylWorld);
        float vShadow = getShadowMask();
        float vLobe1 = pow(abs(cos(va + 0.74 + vEye.x * 0.78)), 20.0) * 0.36;
        float vLobe2 = pow(abs(cos(va - 0.88 + vEye.x * 0.52)), 30.0) * 0.16;
        float vLobe3 = pow(abs(cos(va + 0.15 - vEye.z * 0.45)), 42.0) * 0.06;
        float vFres = pow(1.0 - max(0.0, vEye.y), 4.5) * 0.065;
        float vGrooveMod = mix(0.32, 0.26 + 0.96 * vFine, vPlay * (0.32 + 0.68 * vBands));
        float vEdge = smoothstep(147.8, 149.8, vr) * 0.18;
        float vSheen = (((vLobe1 + vLobe2 + vLobe3) * vGrooveMod + vEdge) * (0.16 + 0.84 * vShadow) + vFres * (0.3 + 0.7 * vShadow)) * 0.18;
        reflectedLight.directSpecular += vec3(0.95, 0.97, 1.0) * vSheen;`);
  };
  return mat;
}

// Hand-rubbed matte roasted walnut veneer with low sheen and rich natural grain tone.
export function walnutWood(walnutTex) {
  const mat = new T.MeshPhysicalMaterial({
    color: 0x5e3e30,
    map: walnutTex,
    bumpMap: walnutTex,
    bumpScale: 0.36,
    metalness: 0.03,
    roughness: 0.40,
    clearcoat: 0.03,
    clearcoatRoughness: 0.68,
    envMapIntensity: 0.24
  });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 woodPt;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nwoodPt = position;'
    );
    shader.fragmentShader = 'varying vec3 woodPt;\n' + shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
        diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.001)), vec3(0.99)) * 1.16;
        float grainLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        roughnessFactor = clamp(mix(0.76, 0.22, smoothstep(0.02, 0.15, grainLum)), 0.22, 1.0);
        float skirtShade = smoothstep(-25.0, -12.0, woodPt.y);
        diffuseColor.rgb *= mix(0.68, 1.0, skirtShade);`
    );
  };
  return mat;
}

// Horizontally lathed spun aluminium for the heavy platter rim, gimbal tower, and knobs.
export function lathedAluminium() {
  let seed = 400;
  function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  const w = 128, h = 512, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const band = random() - 0.5;
    let micro = 0;
    for (let x = 0; x < w; x++) {
      const o = (x + y * w) * 4;
      micro = micro * 0.92 + (random() - 0.5) * 0.3;
      data[o] = Math.round(128 + band * 120 + micro * 95);
      data[o + 1] = Math.round(random() * 255);
      data[o + 2] = Math.round(random() * 255);
      data[o + 3] = 255;
    }
  }
  const tex = new T.DataTexture(data, w, h);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const mat = new T.MeshPhysicalMaterial({
    color: 0xe6e7ea,
    metalness: 0.62,
    roughness: 0.66,
    clearcoat: 0,
    clearcoatRoughness: 0.56,
    envMapIntensity: 0.99
  });
  mat.onBeforeCompile = shader => {
    shader.uniforms.lathe = { value: tex };
    shader.vertexShader = 'varying vec3 lathePt;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nlathePt = position;'
    );
    shader.fragmentShader = 'varying vec3 lathePt; uniform sampler2D lathe;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 lu = vec2((lathePt.x + lathePt.z) / 140.0, lathePt.y / 14.0);
        vec3 gr = texture2D(lathe, lu).rgb - 0.5;
        roughnessFactor = clamp(roughnessFactor + gr.r * 0.14, 0.12, 0.96);
        diffuseColor.rgb *= 1.0 + gr.r * 0.09;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + mat3(viewMatrix) * vec3(0.0, gr.r * 0.032, 0.0));`);
  };
  return mat;
}

// Fresnel cast-acrylic optical canopy glass — crystal clear straight-on, with luminous
// studio softbox streaks and crisp optical edge reflections instead of CAD wireframes.
export function canopyAcrylic() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 wp, wn;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        wp = world.xyz;
        wn = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `varying vec3 wp, wn;
      float band(float x, float r, float f) { return 1.0 - smoothstep(r, r + f, abs(x)); }
      void main() {
        vec3 V = normalize(cameraPosition - wp), N = normalize(wn);
        if (!gl_FrontFacing) N = -N;
        vec3 R = reflect(-V, N);
        float f = pow(1.0 - max(0.0, dot(V, N)), 3.2);
        float k = R.x * 0.82 + R.y * 0.56;
        float soft = band(k - 0.32, 0.08, 0.22) * smoothstep(-0.55, 0.3, R.y);
        float glint = band(k - 0.42, 0.012, 0.025);
        float edge = band(k + 0.56, 0.03, 0.10);
        float sheen = soft * 0.14 + glint * 0.09 + edge * 0.12;
        vec3 tint = mix(vec3(0.76, 0.82, 0.88), vec3(1.0, 0.99, 0.97), clamp(sheen * 4.0 + f, 0.0, 1.0));
        gl_FragColor = vec4(tint, clamp(0.028 + f * 0.34 + sheen, 0.02, 0.52));
        #include <colorspace_fragment>
      }`
  });
}

// Multi-layered studio floor shadow tailored to the 420 x 348 mm walnut plinth + 4 feet,
// projecting softly toward the back-right opposite the raking front-left key light.
export function turntableShadow() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext('2d'), px = 1.25;
  function stamp(x, z, w, d, blur, opacity, r) {
    ctx.filter = `blur(${blur * px}px)`;
    ctx.fillStyle = `rgba(24, 12, 5, ${opacity})`;
    ctx.beginPath();
    ctx.roundRect(512 + (x - w / 2) * px, 512 + (z - d / 2) * px, w * px, d * px, r * px);
    ctx.fill();
  }
  // Projected soft directional shadow trailing right-and-back from front-left key light.
  for (let i = 10; i >= 0; i--) {
    const t = i / 10;
    stamp(14 + 34 * t, -6 - 24 * t, 424 + t * 24, 352 + t * 22, 8 + t * 28, 0.055 - t * 0.025, 16);
  }
  // Tight plinth underbody occlusion.
  stamp(6, -2, 416, 344, 14, 0.44, 14);
  stamp(0, 0, 396, 326, 6, 0.48, 10);
  // Crisp contact pools under all four machined isolation feet.
  for (const fx of [-176, 176]) for (const fz of [-140, 140]) {
    ctx.filter = `blur(${3.0 * px}px)`;
    ctx.fillStyle = 'rgba(14, 6, 2, 0.85)';
    ctx.beginPath(); ctx.arc(512 + fx * px, 512 + fz * px, 27 * px, 0, Math.PI * 2); ctx.fill();
    ctx.filter = `blur(${10 * px}px)`;
    ctx.fillStyle = 'rgba(22, 11, 5, 0.38)';
    ctx.beginPath(); ctx.arc(512 + (fx + 10) * px, 512 + (fz - 7) * px, 38 * px, 0, Math.PI * 2); ctx.fill();
  }
  const map = new T.CanvasTexture(c);
  map.anisotropy = 8;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(820, 820),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, -46.92, 0);
  return mesh;
}
