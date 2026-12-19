import * as THREE from 'three';

/**
 * Makes a cloth material respect the person in the photo: it follows their outline,
 * stays behind hair, face and bare arms, and picks up the photo's own folds.
 * One world unit is one photo pixel.
 */
export function photoUniforms(body, canvas) {
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  const soft = document.createElement('canvas'); // tiny copy = blurred copy
  soft.width = Math.max(8, Math.round(canvas.width / 22)); soft.height = Math.max(8, Math.round(canvas.height / 22));
  const g = soft.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(canvas, 0, 0, soft.width, soft.height);
  const { parts } = body;
  let map;
  if (parts) {
    map = new THREE.DataTexture(parts.data, parts.size, parts.size, THREE.RGBAFormat);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
  } else map = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  return {
    uPhoto: { value: tex(canvas) }, uSoft: { value: tex(soft) }, uParts: { value: map },
    uBox: { value: parts ? new THREE.Vector4(parts.x, parts.y, parts.side, 1) : new THREE.Vector4(0, 0, 1, 0) },
    uSize: { value: new THREE.Vector2(canvas.width, canvas.height) },
    uArms: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uArmR: { value: 0 }
  };
}

export const disposeUniforms = (u) => [u.uPhoto, u.uSoft, u.uParts].forEach((t) => t.value.dispose());

export function wearOn(uniforms) {
  return (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 reach;\nvarying vec2 vReach;\nvarying vec2 vPhoto;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvReach = reach;\nvPhoto = (modelMatrix * vec4(position, 1.0)).xy;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vReach; varying vec2 vPhoto;
        uniform sampler2D uPhoto, uSoft, uParts; uniform vec4 uBox; uniform vec2 uSize; uniform vec4 uArms[6]; uniform float uArmR;
        float segment(vec2 p, vec4 s) { vec2 a = p - s.xy, b = s.zw - s.xy; return length(a - b * clamp(dot(a, b) / max(dot(b, b), 1.0), 0.0, 1.0)); }
        float wearAlpha() {
          vec2 q = (vPhoto - uBox.xy) / uBox.z;
          bool known = uBox.w > 0.5 && all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)));
          if (!known) return vReach.x > 1.0 ? 0.0 : 1.0;
          vec4 part = texture2D(uParts, q); // r person, g hair and face, b bare skin, a clothes
          float a = 1.0 - smoothstep(0.35, 0.65, part.g);
          float person = smoothstep(0.35, 0.65, part.r), cloth = smoothstep(0.35, 0.65, part.a);
          a *= mix(1.0, person, vReach.y);
          if (vReach.x > 1.0) a *= cloth;
          float arm = 1e5;
          for (int i = 0; i < 6; i++) arm = min(arm, segment(vPhoto, uArms[i]));
          float near = 1.0 - smoothstep(uArmR * 0.85, uArmR * 1.15, arm);
          a *= 1.0 - near * max(smoothstep(0.35, 0.65, part.b), step(1.0, vReach.x));
          return a;
        }`)
      .replace('#include <opaque_fragment>', `
        float worn = wearAlpha();
        if (worn < 0.02) discard;
        vec2 uvp = vPhoto / uSize;
        float here = dot(texture2D(uPhoto, uvp).rgb, vec3(0.3, 0.59, 0.11)), around = dot(texture2D(uSoft, uvp).rgb, vec3(0.3, 0.59, 0.11));
        outgoingLight *= mix(1.0, clamp((here + 0.12) / (around + 0.12), 0.7, 1.2), 0.42);
        diffuseColor.a *= worn;
        #include <opaque_fragment>`);
  };
}
