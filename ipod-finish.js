import * as T from 'three';

// Fine bead-blasted anodized silver aluminium. Sampled in millimetres so the
// satin metallic sparkle wraps continuously across the pillowed perimeter
// and the concave centre button with zero UV seams.
export function anodizedAluminium() {
  let seed = 2007;
  function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  const size = 256, data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    const fine = random(), mid = random(), tilt = random();
    data[o] = Math.round(fine * 255);
    data[o + 1] = Math.round(mid * 255);
    data[o + 2] = Math.round(tilt * 255);
    data[o + 3] = 255;
  }
  const grain = new T.DataTexture(data, size, size);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.anisotropy = 8;
  grain.needsUpdate = true;
  const mat = new T.MeshPhysicalMaterial({
    color: 0xf5f6f8,
    metalness: 0.56,
    roughness: 0.30,
    clearcoat: 0.12,
    clearcoatRoughness: 0.34
  });
  mat.onBeforeCompile = shader => {
    shader.uniforms.grain = { value: grain };
    shader.vertexShader = 'varying vec3 ipodPt;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nipodPt = position;'
    );
    shader.fragmentShader = 'varying vec3 ipodPt; uniform sampler2D grain;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 gp = vec2(ipodPt.x + ipodPt.z * .65, ipodPt.y + ipodPt.z * .45);
        vec3 s1 = texture2D(grain, gp / 16.0).rgb - 0.5;
        vec3 s2 = texture2D(grain, gp / 43.0).rgb - 0.5;
        float bead = s1.r * 0.055 + s2.g * 0.03;
        roughnessFactor = clamp(roughnessFactor + s1.g * 0.09 + s2.r * 0.04, 0.24, 0.44);
        diffuseColor.rgb *= 1.0 + bead;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + mat3(viewMatrix) * vec3(s1.r * 0.018, s1.b * 0.018, 0.0));`);
  };
  return mat;
}

// Mirror-polished stainless steel rear housing.
export function chromeBack() {
  return new T.MeshPhysicalMaterial({
    color: 0xf1f3f6,
    metalness: 0.985,
    roughness: 0.065,
    clearcoat: 0.35,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35
  });
}

// Optical cover glass over the 2.5-inch LCD. Virtually invisible dead-on so the
// colour UI stays vivid, catching crisp diagonal studio reflections at an angle.
export function screenGlass() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 p, n;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        p = world.xyz;
        n = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `varying vec3 p, n;
      float strip(float x, float r, float f) { return 1.0 - smoothstep(r, r + f, abs(x)); }
      void main() {
        vec3 view = normalize(cameraPosition - p), N = normalize(n), R = reflect(-view, N);
        float f = pow(1.0 - abs(dot(view, N)), 4.2);
        float k = R.x + 0.52 * R.y;
        float soft = strip(k - 0.34, 0.055, 0.14) * smoothstep(-0.45, 0.25, R.y);
        float glint = strip(k - 0.44, 0.006, 0.012);
        float edge = strip(k + 0.58, 0.02, 0.06);
        float sheen = soft * 0.13 + glint * 0.07 + edge * 0.15;
        vec3 tint = mix(vec3(0.08, 0.12, 0.18), vec3(0.96, 0.98, 1.0), clamp(sheen * 5.0 + f, 0.0, 1.0));
        gl_FragColor = vec4(tint, min(0.68, 0.02 + f * 0.46 + sheen));
        #include <colorspace_fragment>
      }`
  });
}

// Grounded rectangular area shadow sized to the sleek 62 x 10.5 mm Classic footprint.
export function ipodShadow() {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 512;
  const ctx = c.getContext('2d'), px = 3.2;
  function stamp(x, z, w, d, blur, opacity, radius) {
    ctx.filter = `blur(${blur * px}px)`;
    ctx.fillStyle = `rgba(12, 6, 22, ${opacity})`;
    ctx.beginPath();
    ctx.roundRect(384 + (x - w / 2) * px, 256 + (z - d / 2) * px, w * px, d * px, radius * px);
    ctx.fill();
  }
  for (let i = 12; i >= 0; i--) {
    const t = i / 12;
    stamp(12 - 36 * t, 14 - 44 * t, 62, 13, 1.8 + t * 9.5, 0.058 - t * 0.028, 3);
  }
  stamp(10, 12, 65, 16, 4.8, 0.32, 4);
  stamp(11, 13, 61, 12, 1.15, 0.62, 2.5);
  const map = new T.CanvasTexture(c);
  map.anisotropy = 8;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(240, 160),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(-11, -52.05, -13);
  return mesh;
}
