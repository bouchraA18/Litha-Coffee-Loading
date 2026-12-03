/**
 * High-craft zero-dependency WebGL PBR 3D studio renderer for Litha Coffee Loader.
 * Side-by-side industrial composition: sleek beveled Litha Espresso machine on the left
 * with an overhanging chrome extraction arm pouring into a sculpted double-walled
 * designer crystal glass mug resting outside on a walnut & brass coaster on the right.
 * The coffee itself uses dedicated procedural shaders: a glass-shaped espresso volume with
 * ruby translucency and a sinking crema cascade, tiger-mottled crema with landing ripples,
 * tapering "mouse-tail" streams that blond over the shot, after-drips, latte-art microfoam
 * for milk drinks, curling steam wisps and an amber caustic on the coaster.
 */

const VERT_SRC = `
  attribute vec3 aPos;
  attribute vec3 aNorm;
  attribute vec2 aUv;
  uniform mat4 uProj;
  uniform mat4 uView;
  uniform mat4 uModel;
  uniform float uVMode;
  uniform float uVTime;
  uniform float uVSeed;
  varying vec3 vNorm;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vLocal;
  void main() {
    vec3 p = aPos;
    if (uVMode > 2.5 && uVMode < 3.5) {
      // Espresso stream: laminar near the spout, wavering more as it falls
      float k = clamp(0.5 - p.y, 0.0, 1.0);
      p.x += sin(p.y * 9.0 + uVTime * 21.0 + uVSeed) * 0.32 * k * k;
      p.z += cos(p.y * 7.0 + uVTime * 17.0 + uVSeed * 1.7) * 0.26 * k * k;
    }
    vLocal = p;
    vec4 world = uModel * vec4(p, 1.0);
    vWorldPos = world.xyz;
    vNorm = mat3(uModel) * aNorm;
    vUv = aUv;
    gl_Position = uProj * uView * world;
  }
`;

const FRAG_SRC = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  varying vec3 vNorm;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vLocal;

  // Coffee material system (uMode): 0 standard PBR, 1 espresso body, 2 crema surface,
  // 3 pouring stream, 4 steam wisp, 5 milk microfoam + latte art, 6 contact shadow/caustic
  uniform float uMode;
  uniform float uTime;
  uniform float uLevel;
  uniform float uFloor;
  uniform float uPour;
  uniform float uFresh;
  uniform float uMilkLine;
  uniform float uArt;
  uniform float uSeed;
  uniform vec3 uColor2;
  uniform vec3 uColor3;
  uniform vec4 uImpact;
  uniform vec2 uDrip;
  uniform mat4 uRootInv;

  // Baked-style ambient occlusion for the machine: niche corners, under the head, contact with the floor
  float machineAO() {
    vec3 sp = (uRootInv * vec4(vWorldPos, 1.0)).xyz;
    float ao = mix(0.55, 1.0, smoothstep(-1.06, -0.82, sp.y));
    bool inNiche = abs(sp.x) < 0.6 && sp.y > -0.87 && sp.y < 0.27 && sp.z > -0.02 && sp.z < 0.56;
    if (inNiche) {
      float dTop = 0.25 - sp.y;
      float dSide = 0.59 - abs(sp.x);
      float open = smoothstep(-0.02, 0.55, sp.z);
      ao *= mix(0.32, 1.0, smoothstep(0.0, 0.42, dTop));
      ao *= mix(0.55, 1.0, smoothstep(0.0, 0.16, dSide));
      ao *= mix(0.5, 1.0, open);
    }
    return ao;
  }

  uniform vec3 uColor;
  uniform vec3 uEmissive;
  uniform float uMetallic;
  uniform float uRoughness;
  uniform float uAlpha;
  uniform float uGlass;
  uniform float uGrain;
  uniform float uUseTex;
  uniform sampler2D uTex;
  uniform vec3 uCamPos;
  uniform vec3 uRimColor;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float ggx(float ndh, float rough) {
    float a = max(0.05, rough * rough);
    float a2 = a * a;
    float d = ndh * ndh * (a2 - 1.0) + 1.0;
    return a2 / (3.14159 * d * d + 0.0001);
  }

  // ---------- Procedural noise for liquids, foam and steam ----------
  float h31(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float h21(vec2 p) { return h31(vec3(p, 7.13)); }

  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(h31(i), h31(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(h31(i + vec3(0.0, 1.0, 0.0)), h31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(h31(i + vec3(0.0, 0.0, 1.0)), h31(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(h31(i + vec3(0.0, 1.0, 1.0)), h31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z);
  }

  float fbm(vec3 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      s += a * vnoise(p);
      p = p * 2.03 + vec3(1.7, 9.2, 3.1);
      a *= 0.5;
    }
    return s;
  }

  // Scattered micro-bubbles (cellular): x = bubble mask, y = rim (darker meniscus ring)
  vec2 bubbles(vec2 p, float density, float cut) {
    vec2 id = floor(p * density);
    vec2 f = fract(p * density) - 0.5;
    float h = h21(id);
    vec2 off = (vec2(h, h21(id + 17.3)) - 0.5) * 0.55;
    float sz = 0.12 + 0.2 * h21(id + 3.1);
    float d = length(f - off);
    float on = step(cut, h);
    float body = smoothstep(sz, sz * 0.45, d) * on;
    float rim = smoothstep(sz * 1.25, sz, d) * smoothstep(sz * 0.55, sz * 0.95, d) * on;
    return vec2(body, rim);
  }

  float dot2(vec2 v) { return dot(v, v); }
  float sdHeart(vec2 p) {
    p.x = abs(p.x);
    if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - 0.35355;
    return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
  }

  vec3 tonemap(vec3 c) {
    c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
    return pow(clamp(c, 0.0, 1.0), vec3(0.92));
  }

  // Product-photography studio: two tall softboxes, a top light, dark cyclorama, warm floor bounce
  vec3 studioEnv(vec3 R) {
    float top = smoothstep(0.62, 0.92, R.y);
    float boxL = smoothstep(0.16, 0.04, abs(R.x + 0.62)) * smoothstep(-0.25, 0.1, R.y) * smoothstep(0.85, 0.55, R.y);
    float boxR = smoothstep(0.1, 0.02, abs(R.x - 0.7)) * smoothstep(-0.15, 0.15, R.y) * smoothstep(0.8, 0.5, R.y);
    float horizon = smoothstep(-0.05, 0.08, R.y) * (1.0 - smoothstep(0.08, 0.3, R.y));
    vec3 c = vec3(0.07, 0.075, 0.075);
    c += vec3(0.32, 0.36, 0.34) * horizon;
    c += vec3(0.24, 0.2, 0.17) * smoothstep(0.0, -0.6, R.y);
    c += vec3(1.0, 0.99, 0.96) * (boxL * 1.6 + boxR * 1.1 + top * 1.3);
    // Large front softbox behind the camera, with a soft vertical falloff and dark frame edges
    float front = smoothstep(0.5, 0.8, R.z) * smoothstep(-0.45, -0.05, R.y) * smoothstep(0.55, 0.25, R.y) * smoothstep(0.62, 0.4, abs(R.x));
    c += vec3(0.95, 0.96, 0.95) * front * (0.55 + 0.35 * smoothstep(-0.3, 0.3, R.y));
    return c;
  }

  vec4 shadeCoffee(vec3 N, vec3 V) {
    vec3 L1 = normalize(vec3(2.8, 4.2, 4.2));
    vec3 L2 = normalize(vec3(-3.6, 1.8, 2.2));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float ndv = max(dot(N, V), 0.001);
    float ndl1 = max(dot(N, L1), 0.0);
    float ndl2 = max(dot(N, L2), 0.0);

    // ===== 1. Espresso body seen through the glass =====
    if (uMode < 1.5) {
      float y = vLocal.y;
      if (y > uLevel) discard;
      float span = max(uLevel - uFloor, 0.001);
      float hN = clamp((y - uFloor) / span, 0.0, 1.0);
      float ang = atan(vLocal.z, vLocal.x);

      // Beer-Lambert feel: grazing edges hold less coffee -> ruby/amber translucency
      float thin = pow(1.0 - ndv, 1.7);
      vec3 col = mix(uColor, uColor2, thin * 0.85);
      // Light leaking through the thin bottom of the tulip
      col += uColor2 * 0.35 * smoothstep(0.25, 0.0, hN) * (0.4 + thin);

      // Fresh shot cascade: tan micro-foam clouds slowly sinking & dissolving
      float casc = fbm(vec3(ang * 2.2 + uSeed, y * 8.0 + uTime * 1.25, uTime * 0.22));
      float cloud = uFresh * smoothstep(0.42, 0.82, casc) * (0.25 + 0.75 * hN);
      col = mix(col, uColor3 * 0.62, cloud * 0.55);

      // Milk layer (cappuccino): latte body + bright microfoam collar on top
      if (uMilkLine > -50.0) {
        float milkMix = smoothstep(uMilkLine - 0.04, uMilkLine + 0.08, y + (fbm(vec3(ang * 3.0, y * 12.0, 4.0)) - 0.5) * 0.05);
        vec3 latte = vec3(0.60, 0.38, 0.21);
        col = mix(col, mix(latte, latte * 1.15, thin), milkMix);
        float foamBand = smoothstep(uLevel - 0.12, uLevel - 0.07, y);
        vec2 bb = bubbles(vec2(ang * 0.45, y * 1.2), 46.0, 0.55);
        vec3 foamCol = mix(vec3(0.93, 0.90, 0.85), vec3(1.0), bb.x * 0.5) - bb.y * 0.05;
        col = mix(col, foamCol, foamBand);
      } else {
        // Crema collar: hazelnut band fading into the dark body, with clinging bubbles
        float wav = (fbm(vec3(ang * 5.0, y * 26.0, 1.3)) - 0.5) * 0.028;
        float band = smoothstep(uLevel - 0.095, uLevel - 0.012, y + wav);
        vec3 cremaSide = mix(uColor3 * 0.55, uColor3 * 1.02, smoothstep(uLevel - 0.08, uLevel, y));
        vec2 bb = bubbles(vec2(ang * 0.5, y * 1.3), 52.0, 0.7);
        cremaSide = mix(cremaSide, cremaSide * 1.25, bb.x * 0.6) - bb.y * 0.06;
        col = mix(col, cremaSide, band);
      }

      // Liquid lighting: soft diffuse, glossy wet highlights, warm fresnel sheen
      vec3 lit = col * (0.42 + 0.62 * ndl1 + 0.18 * ndl2);
      float spec = ggx(max(dot(N, H1), 0.0), 0.16) * ndl1 * 0.10 + ggx(max(dot(N, H2), 0.0), 0.2) * ndl2 * 0.05;
      lit += vec3(1.0, 0.92, 0.82) * spec;
      lit += uColor2 * pow(1.0 - ndv, 4.0) * 0.35;
      return vec4(tonemap(lit), 1.0);
    }

    // ===== 2. Crema surface (tiger-mottled hazelnut foam) =====
    if (uMode < 2.5) {
      vec2 p = vLocal.xz;
      float r = length(p);
      float a = atan(p.y, p.x);
      // Slow swirl while the shot is landing, then it settles
      float sw = a + uPour * (uTime * 0.55 + (1.0 - r) * 1.6) + uFresh * 0.25 * sin(uTime * 0.3);
      vec2 q = vec2(cos(sw), sin(sw)) * r;

      float n1 = fbm(vec3(q * 2.6, uSeed));
      float n2 = fbm(vec3(q * 7.0 + 4.0, uTime * 0.04));
      float tiger = smoothstep(0.5, 0.74, fbm(vec3(q * 11.0, 2.0 + uSeed)));

      vec3 cLight = uColor3 * 1.05;                     // golden hazelnut
      vec3 cMid = uColor3 * vec3(0.74, 0.66, 0.58);      // caramel
      vec3 cDark = uColor2 * 0.95;                      // reddish-brown tiger flecks
      vec3 c = mix(cMid, cLight, smoothstep(0.3, 0.72, n1));
      c = mix(c, cDark, smoothstep(0.5, 1.0, r) * 0.6);         // darker halo toward the wall
      c = mix(c, cDark * 0.8, tiger * (0.35 + 0.5 * r));        // leopard / tiger mottling
      c = mix(c, uColor3 * 0.9, smoothstep(0.95, 1.0, r) * 0.5); // foam clinging to the glass (meniscus)

      // Two landing streams: pale foam blooms + concentric ripples
      float hgt = (n2 - 0.5) * 0.9;
      for (int i = 0; i < 2; i++) {
        vec2 ip = i == 0 ? uImpact.xy : uImpact.zw;
        float d = length(p - ip);
        float bloom = exp(-d * d * 30.0) * uPour;
        c = mix(c, cLight * 1.1, bloom * 0.75);
        hgt += sin(d * 58.0 - uTime * 15.0) * exp(-d * 5.5) * uPour * 0.55;
        // Single after-drip ripple ring (uDrip.x = age, uDrip.y = strength)
        float ring = d - uDrip.x * 0.55;
        hgt += sin(ring * 70.0) * exp(-abs(ring) * 14.0) * uDrip.y;
      }

      vec2 bb = bubbles(p, 34.0, 0.78);
      vec2 bs = bubbles(p + 3.7, 70.0, 0.6);
      float bubMask = smoothstep(0.45, 0.98, r) + uPour * 0.6;
      c = mix(c, c * 1.18, (bb.x + bs.x * 0.6) * bubMask) - (bb.y + bs.y * 0.5) * bubMask * 0.08;

      // Bump-mapped normal from the foam height field
      float e = 0.02;
      float hx = fbm(vec3((q + vec2(e, 0.0)) * 7.0 + 4.0, uTime * 0.04)) - n2;
      float hz = fbm(vec3((q + vec2(0.0, e)) * 7.0 + 4.0, uTime * 0.04)) - n2;
      vec3 Nb = normalize(N + vec3(-hx, 0.0, -hz) * 3.0 + vec3(hgt * 0.15, 0.0, hgt * 0.1));
      float bl1 = max(dot(Nb, L1), 0.0);
      float bl2 = max(dot(Nb, L2), 0.0);

      vec3 lit = c * (0.38 + 0.78 * bl1 + 0.22 * bl2);
      float sheen = ggx(max(dot(Nb, H1), 0.0), 0.3) * bl1 * 0.07 + (bb.x + bs.x) * pow(max(dot(Nb, H1), 0.0), 40.0) * 0.5;
      lit += vec3(1.0, 0.93, 0.84) * sheen;
      // Subtle reflected warm room at grazing angles
      lit += vec3(0.25, 0.16, 0.09) * pow(1.0 - ndv, 3.0);
      return vec4(tonemap(lit), 1.0);
    }

    // ===== 3. Pouring stream ("mouse tail": dark -> tiger -> blond) =====
    if (uMode < 3.5) {
      float edge = 1.0 - ndv;
      float ang = atan(vLocal.z, vLocal.x);
      vec2 ring = vec2(cos(ang), sin(ang)) * 1.6;
      float s = fbm(vec3(ring + uSeed, vWorldPos.y * 2.2 + uTime * 3.2));
      float streak = fbm(vec3(ring * 2.2 + uSeed + 5.0, vWorldPos.y * 1.1 + uTime * 2.4));
      // Dark syrupy core with tiger flecks of amber and pale crema threads
      vec3 c = mix(uColor * 0.8, uColor, smoothstep(0.3, 0.7, s));
      c = mix(c, uColor2, smoothstep(0.55, 0.8, s) * 0.45);
      c = mix(c, uColor3, smoothstep(0.62, 0.88, streak) * 0.3);
      // Light transmitted through the thin liquid rope at its edges
      c = mix(c, uColor2 * 1.1, edge * 0.5);
      vec3 lit = c * (0.5 + 0.5 * ndl1 + 0.18 * ndl2);
      // Wet glossy highlight running down the rope
      lit += vec3(1.0, 0.93, 0.82) * (pow(max(dot(N, H1), 0.0), 90.0) * 1.1 + pow(max(dot(N, H2), 0.0), 50.0) * 0.4);
      return vec4(tonemap(lit), 1.0);
    }

    // ===== 4. Steam wisps (camera-facing, procedural curls) =====
    if (uMode < 4.5) {
      vec2 c = vec2(vUv.x - 0.5, 1.0 - vUv.y);
      float rise = c.y;
      float sway = sin(rise * 4.6 + uTime * 1.1 + uSeed) * 0.13 * rise
                 + sin(rise * 9.0 - uTime * 1.7 + uSeed * 2.0) * 0.04 * rise;
      float w = 0.1 + rise * 0.24;
      float lat = (c.x - sway) / w;
      float body = exp(-lat * lat * 2.4);
      float n = fbm(vec3(c.x * 3.2 + uSeed, rise * 2.6 - uTime * 0.6, uSeed + uTime * 0.12));
      float wisp = smoothstep(0.26, 0.66, n);
      float a = body * wisp * smoothstep(0.0, 0.22, rise) * smoothstep(1.0, 0.5, rise);
      return vec4(vec3(1.0, 0.97, 0.93), a * uAlpha);
    }

    // ===== 5. Milk microfoam with poured latte-art heart =====
    if (uMode < 5.5) {
      vec2 p = vLocal.xz;
      float r = length(p);
      float n1 = fbm(vec3(p * 3.0, uSeed));
      vec3 milk = uColor;
      vec3 brown = vec3(0.58, 0.34, 0.16);
      // Espresso-tinted ring hugging the wall, white canvas inside
      float ringMix = smoothstep(0.985, 0.9, r + (n1 - 0.5) * 0.06);
      vec3 field = mix(brown * 1.2, brown * 0.85, smoothstep(0.3, 0.75, n1));
      field = mix(field, milk * 0.92, smoothstep(0.62, 0.8, fbm(vec3(p * 6.0, 9.0))) * 0.35);
      vec3 c = mix(milk * 0.97, field, ringMix);

      // Latte-art heart, drawn bigger as the barista finishes the pour
      vec2 hp = vec2(p.x, -p.y);
      float s = max(0.001, 0.95 * uArt);
      hp = (hp - vec2(0.0, -0.52 * uArt)) / s;
      hp.x += sin(hp.y * 18.0) * 0.012;
      float dh = sdHeart(hp);
      float heart = smoothstep(0.03, -0.02, dh) * step(0.02, uArt);
      // Fine pull-through line from the tail of the pour
      float line = smoothstep(0.022, 0.004, abs(p.x)) * smoothstep(0.75, 0.2, p.y + 0.2) * step(-0.2, p.y) * heart;
      c = mix(c, milk * 1.02, heart);
      c = mix(c, brown * 1.2, line * 0.6);
      // Soft brown halo outlining the heart
      c = mix(c, brown * 1.25, smoothstep(0.06, 0.0, abs(dh - 0.03)) * 0.3 * step(0.02, uArt));

      vec2 bb = bubbles(p, 60.0, 0.82);
      c = c - bb.y * 0.05 * ringMix + bb.x * 0.04;
      float bump = fbm(vec3(p * 18.0, 3.0)) - 0.5;
      vec3 Nb = normalize(N + vec3(bump * 0.25, 0.0, bump * 0.2));
      float bl1 = max(dot(Nb, L1), 0.0);
      vec3 lit = c * (0.5 + 0.55 * bl1 + 0.15 * max(dot(Nb, L2), 0.0));
      lit += vec3(1.0, 0.96, 0.9) * ggx(max(dot(Nb, H1), 0.0), 0.42) * bl1 * 0.05;
      return vec4(tonemap(lit), 1.0);
    }

    // ===== 6. Soft contact shadow + amber caustic cast through the coffee =====
    if (uMode < 6.5) {
      vec2 uv = vUv - 0.5;
      float r = length(uv) * 2.0;
      float shadow = smoothstep(1.0, 0.35, r) * 0.5;
      if (uColor3.x > 0.5) {
        // Rounded-rectangle footprint: dense contact core + wide soft penumbra
        vec2 q = abs(uv) - uColor3.yz;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.04;
        shadow = smoothstep(0.03, -0.02, d) * 0.55 + smoothstep(0.2, -0.05, d) * 0.35;
      }
      float caustic = exp(-dot2(uv - vec2(-0.08, 0.06)) * 60.0) * uPour;
      vec3 c = mix(vec3(0.04, 0.02, 0.01), uColor2 * 1.4, caustic);
      return vec4(c, max(shadow, caustic * 0.55) * uAlpha);
    }

    // ===== 7. Printed decal (Litha logo on the glass / badge on the chrome outlet) =====
    if (uMode < 7.5) {
      vec4 tx = texture2D(uTex, vUv);
      float glint = pow(max(dot(N, H1), 0.0), 60.0) * 0.25;
      return vec4(tx.rgb + glint, tx.a * uAlpha);
    }

    // ===== 8. Roasted coffee bean (oily sheen + centre crease) =====
    if (uMode < 8.5) {
      float crease = smoothstep(0.07, 0.0, abs(vLocal.x + sin(vLocal.z * 9.0) * 0.03)) * step(0.0, vLocal.y);
      float mott = fbm(vec3(vLocal * 9.0 + uSeed));
      vec3 c = uColor * (0.75 + 0.5 * mott);
      c = mix(c, vec3(0.03, 0.012, 0.005), crease * 0.9);
      vec3 lit = c * (0.35 + 0.8 * ndl1 + 0.25 * ndl2);
      lit += vec3(1.0, 0.9, 0.78) * ggx(max(dot(N, H1), 0.0), 0.28) * ndl1 * 0.18 * (1.0 - crease);
      return vec4(tonemap(lit), 1.0);
    }

    // ===== 9. Bean hopper fill: packed roasted beans seen through smoked glass =====
    if (uMode < 9.5) {
      float ang = atan(vLocal.z, vLocal.x);
      vec2 p = vec2(ang * 1.9, vLocal.y * 2.3);
      if (vLocal.y > 0.49) p = vLocal.xz * 2.2;
      vec2 id = floor(p * 3.0);
      vec2 f = fract(p * 3.0) - 0.5;
      float h = h21(id);
      float rot = h * 6.2831;
      vec2 q = mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * (f - (vec2(h, h21(id + 4.0)) - 0.5) * 0.25);
      float bean = smoothstep(0.42, 0.34, length(q * vec2(1.0, 1.45)));
      float crease = smoothstep(0.05, 0.0, abs(q.x + sin(q.y * 8.0) * 0.03)) * bean;
      vec3 c = mix(vec3(0.05, 0.022, 0.01), uColor * (0.8 + 0.4 * h), bean);
      c = mix(c, vec3(0.03, 0.012, 0.005), crease * 0.8);
      vec3 lit = c * (0.3 + 0.55 * ndl1 + 0.15 * ndl2);
      // Smoked hopper glass reflection
      lit += vec3(0.85, 0.9, 0.9) * pow(1.0 - ndv, 4.0) * 0.5;
      lit += vec3(1.0, 0.9, 0.8) * bean * pow(max(1.0 - length(q - vec2(-0.08, 0.1)) * 3.0, 0.0), 3.0) * 0.18;
      return vec4(tonemap(lit), 1.0);
    }

    // ===== 13. Light pool (additive): cup-illumination spill on the grille / niche =====
    if (uMode > 12.5) {
      vec2 uv = vUv - 0.5;
      float g = exp(-dot(uv * vec2(1.6, 2.4), uv * vec2(1.6, 2.4)) * 7.0);
      return vec4(uColor * g * uAlpha, 1.0);
    }

    // ===== 12. Cover glass over the display: studio reflections only =====
    if (uMode > 11.5) {
      vec3 R = reflect(-V, N);
      vec3 env = studioEnv(R);
      float fr = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
      float lum = dot(env, vec3(0.333));
      float a = clamp(lum * (fr * 2.0 + 0.06), 0.0, 0.5);
      return vec4(env, a);
    }

    // ===== 11. Polished / brushed chrome reflecting the studio =====
    if (uMode > 10.5 && uMode < 11.5) {
      vec3 R = reflect(-V, N);
      // uSeed > 0 = brushed: smear the reflection along the brushing direction
      float brush = (vnoise(vec3(vWorldPos.x * 3.0, vWorldPos.y * 220.0, vWorldPos.z * 3.0)) - 0.5) * uSeed;
      R = normalize(R + vec3(0.0, brush * 0.35, 0.0));
      vec3 env = studioEnv(R);
      float fr = 0.65 + 0.35 * pow(1.0 - ndv, 5.0);
      vec3 c = env * uColor * fr;
      c += vec3(1.0) * ggx(max(dot(N, H1), 0.0), 0.08 + uSeed * 0.2) * ndl1 * 0.6;
      c += uRimColor * pow(1.0 - ndv, 4.0) * 0.15;
      return vec4(tonemap(c * machineAO()), 1.0);
    }

    // ===== 10. Piano-black lacquer (pro machine housing): deep clear-coat reflections =====
    {
      vec3 R = reflect(-V, N);
      float fr = 0.045 + 0.955 * pow(1.0 - ndv, 5.0);
      // Very fine orange-peel in the clear coat keeps reflections from looking CG-perfect
      vec3 Rp = normalize(R + (vec3(vnoise(vWorldPos * 40.0), vnoise(vWorldPos * 40.0 + 7.0), vnoise(vWorldPos * 40.0 + 3.0)) - 0.5) * 0.025);
      // Faint handling smudges: blur + dim the reflection in soft low-frequency patches
      float smudge = smoothstep(0.55, 0.85, fbm(vWorldPos * 2.3 + 11.0));
      Rp = normalize(Rp + (vec3(vnoise(vWorldPos * 9.0), vnoise(vWorldPos * 9.0 + 5.0), 0.0) - 0.5) * 0.12 * smudge);
      vec3 env = studioEnv(Rp) * (1.0 - 0.35 * smudge) + vec3(0.03) * smudge;
      vec3 c = uColor * (0.25 + 0.5 * ndl1);
      c += env * (fr * 1.25 + 0.05);
      c += vec3(1.0) * (ggx(max(dot(N, H1), 0.0), 0.12) * ndl1 * 0.45 + ggx(max(dot(N, H2), 0.0), 0.16) * ndl2 * 0.25);
      c += uRimColor * pow(1.0 - ndv, 3.0) * 0.55 * max(ndl2, 0.35);
      return vec4(tonemap(c * machineAO()), 1.0);
    }
  }

  void main() {
    vec3 N = normalize(vNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    if (uMode > 0.5) {
      gl_FragColor = shadeCoffee(N, V);
      return;
    }
    if (!gl_FrontFacing) N = -N;

    float g = (hash(floor(vWorldPos * 95.0)) - 0.5) * uGrain;
    float rough = clamp(uRoughness + g * 0.35, 0.06, 0.98);
    vec3 baseCol = clamp(uColor + vec3(g * 0.06), 0.0, 1.0);

    if (uUseTex > 0.5) {
      vec4 texel = texture2D(uTex, vUv);
      float specGlass = pow(max(dot(N, normalize(normalize(vec3(2.2, 3.6, 3.8)) + V)), 0.0), 96.0);
      vec3 col = texel.rgb * 1.15 + vec3(specGlass * 0.25);
      gl_FragColor = vec4(col, 1.0);
      return;
    }

    vec3 L1 = normalize(vec3(2.8, 4.2, 4.2));
    vec3 L2 = normalize(vec3(-3.6, 1.8, 2.2));
    vec3 L3 = normalize(vec3(1.6, 2.2, -3.4));

    float ndv = max(dot(N, V), 0.001);
    float ndl1 = max(dot(N, L1), 0.0);
    float ndl2 = max(dot(N, L2), 0.0);
    float ndl3 = max(dot(N, L3), 0.0);

    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float spec1 = ggx(max(dot(N, H1), 0.0), rough) * ndl1;
    float spec2 = ggx(max(dot(N, H2), 0.0), rough * 1.1) * ndl2;

    vec3 F0 = mix(vec3(0.05), baseCol, uMetallic);
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - ndv, 3.8);
    float fresnel = pow(1.0 - ndv, 2.8);

    vec3 R = reflect(-V, N);
    float envBand = smoothstep(-0.25, 0.85, R.y);
    vec3 envCol = mix(vec3(0.10, 0.06, 0.04), vec3(0.96, 0.90, 0.82), envBand * envBand);

    vec3 kD = (1.0 - F) * (1.0 - uMetallic);
    vec3 diffuse = kD * baseCol * (ndl1 * 1.05 + ndl2 * 0.45 + ndl3 * 0.22 + 0.20);
    vec3 specular = F * (spec1 * 0.55 + spec2 * 0.30) + envCol * F * uMetallic * 0.68;
    vec3 rim = uRimColor * fresnel * (0.28 + 0.52 * max(ndl2, ndl3));

    vec3 color = (diffuse + specular + rim) * (uGlass > 0.5 ? 1.0 : machineAO()) + uEmissive;

    float alpha = uAlpha;
    if (uGlass > 0.5) {
      float edge = pow(1.0 - ndv, 3.6);
      float glint = pow(max(dot(N, H1), 0.0), 180.0);
      float glint2 = pow(max(dot(N, H2), 0.0), 120.0) * 0.55;
      alpha = clamp(0.005 + edge * 0.72 + (glint + glint2) * 0.95, 0.005, 0.92);
      color = mix(vec3(0.95, 0.96, 0.98), vec3(1.0, 1.0, 1.0), edge * 0.6 + glint);
    }

    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = pow(clamp(color, 0.0, 1.0), vec3(0.92));

    gl_FragColor = vec4(color, alpha);
  }
`;

// ===== 4x4 Matrix Math =====
function mat4Identity() {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0
  ]);
}

function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;

  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1
  ]);
}

function mat4Translate(x, y, z) {
  const m = mat4Identity();
  m[12] = x; m[13] = y; m[14] = z;
  return m;
}

function mat4Scale(x, y, z) {
  const m = mat4Identity();
  m[0] = x; m[5] = y; m[10] = z;
  return m;
}

function mat4RotateX(rad) {
  const c = Math.cos(rad), s = Math.sin(rad), m = mat4Identity();
  m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
  return m;
}

function mat4RotateY(rad) {
  const c = Math.cos(rad), s = Math.sin(rad), m = mat4Identity();
  m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
  return m;
}

function mat4RotateZ(rad) {
  const c = Math.cos(rad), s = Math.sin(rad), m = mat4Identity();
  m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
  return m;
}

function projectPoint(pt, mvp, width, height) {
  const x = pt[0], y = pt[1], z = pt[2];
  const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
  const cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
  const cz = mvp[2] * x + mvp[6] * y + mvp[10] * z + mvp[14];
  const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
  if (cw <= 0.001) return { x: -999, y: -999, visible: false };
  return {
    x: (cx / cw * 0.5 + 0.5) * width,
    y: (-cy / cw * 0.5 + 0.5) * height,
    z: cz / cw,
    visible: true
  };
}

// ===== Smooth Industrial-Design Procedural Geometry =====

function createRoundedBoxMesh(w, h, d, radius = 0.14, segs = 10) {
  const r = Math.min(radius, w * 0.45, h * 0.45, d * 0.45);
  const iw = w / 2 - r;
  const ih = h / 2 - r;
  const id = d / 2 - r;

  const pos = [], norm = [], uv = [], idx = [];
  const faces = [
    { u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] },
    { u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] },
    { u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0] },
    { u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0] },
    { u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0] },
    { u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0] }
  ];

  let base = 0;
  for (const f of faces) {
    for (let y = 0; y <= segs; y++) {
      const ty = (y / segs) * 2 - 1;
      for (let x = 0; x <= segs; x++) {
        const tx = (x / segs) * 2 - 1;
        const px = f.n[0] + f.u[0] * tx + f.v[0] * ty;
        const py = f.n[1] + f.u[1] * tx + f.v[1] * ty;
        const pz = f.n[2] + f.u[2] * tx + f.v[2] * ty;

        const cx = Math.max(-iw, Math.min(iw, px * (w / 2)));
        const cy = Math.max(-ih, Math.min(ih, py * (h / 2)));
        const cz = Math.max(-id, Math.min(id, pz * (d / 2)));

        let nx = px * (w / 2) - cx;
        let ny = py * (h / 2) - cy;
        let nz = pz * (d / 2) - cz;
        const nl = Math.hypot(nx, ny, nz);
        if (nl > 1e-5) {
          nx /= nl; ny /= nl; nz /= nl;
        } else {
          nx = f.n[0]; ny = f.n[1]; nz = f.n[2];
        }

        pos.push(cx + nx * r, cy + ny * r, cz + nz * r);
        norm.push(nx, ny, nz);
        uv.push(x / segs, 1 - y / segs);
      }
    }
    const stride = segs + 1;
    for (let y = 0; y < segs; y++) {
      for (let x = 0; x < segs; x++) {
        const a = base + y * stride + x;
        const b = a + stride;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    base += stride * stride;
  }
  return {
    pos: new Float32Array(pos),
    norm: new Float32Array(norm),
    uv: new Float32Array(uv),
    idx: new Uint16Array(idx)
  };
}

function createLatheMesh(profile, segs = 48) {
  const pos = [], norm = [], uv = [], idx = [];
  const nPts = profile.length;

  for (let i = 0; i < nPts; i++) {
    const [r, y] = profile[i];
    const prev = profile[Math.max(0, i - 1)];
    const next = profile[Math.min(nPts - 1, i + 1)];
    const dr = next[0] - prev[0];
    const dy = next[1] - prev[1];
    let nr = dy, ny = -dr;
    const nl = Math.hypot(nr, ny) || 1;
    nr /= nl; ny /= nl;

    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ca * r, y, sa * r);
      norm.push(ca * nr, ny, sa * nr);
      uv.push(s / segs, i / (nPts - 1));
    }
  }
  const stride = segs + 1;
  for (let i = 0; i < nPts - 1; i++) {
    for (let s = 0; s < segs; s++) {
      const a = i * stride + s;
      const b = a + stride;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return {
    pos: new Float32Array(pos),
    norm: new Float32Array(norm),
    uv: new Float32Array(uv),
    idx: new Uint16Array(idx)
  };
}

function createCylinderMesh(rTop, rBot, h, segs = 40, capped = true) {
  const pos = [], norm = [], uv = [], idx = [];
  const hh = h / 2;
  const slope = (rBot - rTop) / h;

  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const nx = ca, ny = slope, nz = sa;
    const nl = Math.hypot(nx, ny, nz) || 1;
    pos.push(ca * rTop, hh, sa * rTop, ca * rBot, -hh, sa * rBot);
    norm.push(nx / nl, ny / nl, nz / nl, nx / nl, ny / nl, nz / nl);
    uv.push(i / segs, 0, i / segs, 1);
  }
  for (let i = 0; i < segs; i++) {
    const k = i * 2;
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }

  if (capped) {
    const topCenter = pos.length / 3;
    pos.push(0, hh, 0); norm.push(0, 1, 0); uv.push(0.5, 0.5);
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pos.push(Math.cos(a) * rTop, hh, Math.sin(a) * rTop);
      norm.push(0, 1, 0);
      uv.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a));
    }
    for (let i = 0; i < segs; i++) {
      idx.push(topCenter, topCenter + 1 + i + 1, topCenter + 1 + i);
    }
    const botCenter = pos.length / 3;
    pos.push(0, -hh, 0); norm.push(0, -1, 0); uv.push(0.5, 0.5);
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pos.push(Math.cos(a) * rBot, -hh, Math.sin(a) * rBot);
      norm.push(0, -1, 0);
      uv.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a));
    }
    for (let i = 0; i < segs; i++) {
      idx.push(botCenter, botCenter + 1 + i, botCenter + 1 + i + 1);
    }
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

function createTorusArcMesh(R, r, majorSegs = 32, minorSegs = 14, arcRad = Math.PI * 2) {
  const pos = [], norm = [], uv = [], idx = [];
  for (let i = 0; i <= majorSegs; i++) {
    const u = (i / majorSegs) * arcRad;
    const cu = Math.cos(u), su = Math.sin(u);
    for (let j = 0; j <= minorSegs; j++) {
      const v = (j / minorSegs) * Math.PI * 2;
      const cv = Math.cos(v), sv = Math.sin(v);
      pos.push((R + r * cv) * cu, (R + r * cv) * su, r * sv);
      norm.push(cv * cu, cv * su, sv);
      uv.push(i / majorSegs, j / minorSegs);
    }
  }
  for (let i = 0; i < majorSegs; i++) {
    for (let j = 0; j < minorSegs; j++) {
      const a = i * (minorSegs + 1) + j;
      const b = a + minorSegs + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

/**
 * Rounds the corners of a closed CCW polygon given as [z, y, radius] (side silhouette).
 * Returns dense points [z, y] with outward normals [nz, ny].
 */
function roundPolygon(corners, segs = 8) {
  const out = [];
  const n = corners.length;
  for (let i = 0; i < n; i++) {
    const [bz, by, r] = corners[i];
    const [az, ay] = corners[(i - 1 + n) % n];
    const [cz, cy] = corners[(i + 1) % n];
    let u1z = az - bz, u1y = ay - by;
    let u2z = cz - bz, u2y = cy - by;
    const l1 = Math.hypot(u1z, u1y), l2 = Math.hypot(u2z, u2y);
    u1z /= l1; u1y /= l1; u2z /= l2; u2y /= l2;
    const cosT = Math.max(-1, Math.min(1, u1z * u2z + u1y * u2y));
    const theta = Math.acos(cosT);
    if (!r || theta < 1e-3 || Math.PI - theta < 1e-3) {
      out.push([bz, by]);
      continue;
    }
    const t = Math.min(r / Math.tan(theta / 2), l1 * 0.49, l2 * 0.49);
    const rr = t * Math.tan(theta / 2);
    let bisZ = u1z + u2z, bisY = u1y + u2y;
    const bl = Math.hypot(bisZ, bisY);
    bisZ /= bl; bisY /= bl;
    const d = rr / Math.sin(theta / 2);
    const oz = bz + bisZ * d, oy = by + bisY * d;
    const sz = bz + u1z * t - oz, sy = by + u1y * t - oy;
    const ez = bz + u2z * t - oz, ey = by + u2y * t - oy;
    const a0 = Math.atan2(sy, sz);
    let sweep = Math.atan2(ey, ez) - a0;
    while (sweep > Math.PI) sweep -= Math.PI * 2;
    while (sweep < -Math.PI) sweep += Math.PI * 2;
    for (let k = 0; k <= segs; k++) {
      const a = a0 + (sweep * k) / segs;
      out.push([oz + Math.cos(a) * rr, oy + Math.sin(a) * rr]);
    }
  }
  const m = out.length;
  return out.map((p, i) => {
    const prev = out[(i - 1 + m) % m];
    const next = out[(i + 1) % m];
    let nz = next[1] - prev[1];
    let ny = -(next[0] - prev[0]);
    const nl = Math.hypot(nz, ny) || 1;
    return { p, n: [nz / nl, ny / nl] };
  });
}

/** Ear-clipping triangulation of a simple CCW polygon of [z, y] points. */
function triangulatePolygon(pts) {
  const idx = pts.map((_, i) => i);
  const tris = [];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  const inside = (p, a, b, c) => cross(a, b, p) > 0 && cross(b, c, p) > 0 && cross(c, a, p) > 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 20000) {
    let clipped = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i - 1 + idx.length) % idx.length];
      const ib = idx[i];
      const ic = idx[(i + 1) % idx.length];
      const cr = cross(pts[ia], pts[ib], pts[ic]);
      if (Math.abs(cr) < 1e-10) {
        idx.splice(i, 1);
        clipped = true;
        break;
      }
      if (cr < 0) continue;
      let ok = true;
      for (const j of idx) {
        if (j === ia || j === ib || j === ic) continue;
        if (inside(pts[j], pts[ia], pts[ib], pts[ic])) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      tris.push(ia, ib, ic);
      idx.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (idx.length === 3) tris.push(idx[0], idx[1], idx[2]);
  return tris;
}

/**
 * Extrudes a rounded side silhouette along X into a moulded housing shell.
 * `bevelMin` / `bevelMax` round the edges of the left / right faces (pillowed like injection-moulded panels).
 */
function createShellMesh(corners, x0, x1, { bevelMin = 0, bevelMax = 0, bevelSegs = 6, capMin = true, capMax = true, cornerSegs = 8 } = {}) {
  const prof = roundPolygon(corners, cornerSegs);
  const pos = [], norm = [], uv = [], idx = [];
  const rings = [];
  const addRing = (x, inset, nx, wz) => {
    const start = pos.length / 3;
    for (const { p, n } of prof) {
      pos.push(x, p[1] - n[1] * inset, p[0] - n[0] * inset);
      const vx = nx, vy = n[1] * wz, vz = n[0] * wz;
      const l = Math.hypot(vx, vy, vz) || 1;
      norm.push(vx / l, vy / l, vz / l);
      uv.push(0, 0);
    }
    rings.push(start);
  };
  const bMin = bevelMin, bMax = bevelMax;
  if (bMin > 0) {
    for (let k = bevelSegs; k >= 1; k--) {
      const th = (k / bevelSegs) * (Math.PI / 2);
      addRing(x0 + bMin - bMin * Math.sin(th), bMin * (1 - Math.cos(th)), -Math.sin(th), Math.cos(th));
    }
  }
  addRing(x0 + bMin, 0, 0, 1);
  addRing(x1 - bMax, 0, 0, 1);
  if (bMax > 0) {
    for (let k = 1; k <= bevelSegs; k++) {
      const th = (k / bevelSegs) * (Math.PI / 2);
      addRing(x1 - bMax + bMax * Math.sin(th), bMax * (1 - Math.cos(th)), Math.sin(th), Math.cos(th));
    }
  }
  const m = prof.length;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < m; i++) {
      const a = rings[r] + i, b = rings[r] + ((i + 1) % m);
      const c = rings[r + 1] + i, d = rings[r + 1] + ((i + 1) % m);
      idx.push(a, c, b, b, c, d);
    }
  }
  const addCap = (x, inset, nx) => {
    const flat = prof.map(({ p, n }) => [p[0] - n[0] * inset, p[1] - n[1] * inset]);
    const tris = triangulatePolygon(flat);
    const start = pos.length / 3;
    for (const [z, y] of flat) {
      pos.push(x, y, z);
      norm.push(nx, 0, 0);
      uv.push(0, 0);
    }
    for (const t of tris) idx.push(start + t);
  };
  if (capMin) addCap(x0, bMin, -1);
  if (capMax) addCap(x1, bMax, 1);
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

/** Partial cone band (for decals printed on a tapered glass): u runs left->right as seen from +Z. */
function createConeArcMesh(r0, r1, y0, y1, arc, segs = 24, rows = 6) {
  const pos = [], norm = [], uv = [], idx = [];
  const slope = (r0 - r1) / (y1 - y0);
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const y = y0 + (y1 - y0) * v;
    const r = r0 + (r1 - r0) * v;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = Math.PI / 2 + arc / 2 - u * arc;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ca * r, y, sa * r);
      const nl = Math.hypot(1, slope);
      norm.push(ca / nl, slope / nl, sa / nl);
      uv.push(u, 1 - v);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < segs; i++) {
      const a = j * (segs + 1) + i;
      const b = a + segs + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

function createQuadMesh(w = 1, h = 1) {
  const hw = w / 2, hh = h / 2;
  return {
    pos: new Float32Array([-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0]),
    norm: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    uv: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
    idx: new Uint16Array([0, 1, 2, 0, 2, 3])
  };
}

function createSphereMesh(r = 1, lat = 14, lon = 20) {
  const pos = [], norm = [], uv = [], idx = [];
  for (let y = 0; y <= lat; y++) {
    const v = (y / lat) * Math.PI;
    const sv = Math.sin(v), cv = Math.cos(v);
    for (let x = 0; x <= lon; x++) {
      const u = (x / lon) * Math.PI * 2;
      const nx = Math.cos(u) * sv, ny = cv, nz = Math.sin(u) * sv;
      pos.push(nx * r, ny * r, nz * r);
      norm.push(nx, ny, nz);
      uv.push(x / lon, y / lat);
    }
  }
  for (let y = 0; y < lat; y++) {
    for (let x = 0; x < lon; x++) {
      const a = y * (lon + 1) + x;
      const b = a + lon + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

function hexToRgb(hex) {
  if (typeof hex !== 'string' || !hex.startsWith('#')) return [0.5, 0.5, 0.5];
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const HOTSPOT_DEFS = [
  { id: 'display', label: 'Écran couleur tactile', pos: [0.0, 0.78, 0.54] },
  { id: 'hopper', label: 'Double trémie à grains', pos: [0.34, 1.5, -0.38] },
  { id: 'outlet', label: 'Bec verseur double réglable', pos: [0.22, 0.2, 0.58] },
  { id: 'glass', label: 'Verre double paroi Litha', pos: [0.33, -0.45, 0.4] },
  { id: 'tray', label: 'Grille égouttoir inox', pos: [0.4, -0.76, 0.7] }
];

export class CoffeeScene3D {
  constructor(canvas, callbacks = {}) {
    this._canvas = canvas;
    this._onHotspots = callbacks.onHotspots || null;
    this._gl =
      canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false }) ||
      canvas.getContext('experimental-webgl', { alpha: true, antialias: true });

    if (!this._gl) {
      this.supported = false;
      return;
    }

    this.supported = true;
    this._raf = null;
    this._disposed = false;
    this._progress = 0;
    this._phase = 'idle';
    this._maxFillRatio = 0.72;
    this._hasMilkFoam = false;
    this._palette = null;
    this._lastOledKey = '';

    this._rotY = -0.38;
    this._rotX = 0.12;
    this._targetRotY = -0.38;
    this._targetRotX = 0.12;
    this._spoutDx = 0.065;
    this._spoutTipY = -0.12;
    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;
    this._startTime = performance.now();

    this._initGL();
    this._initOledTexture();
    this._bindPointer();
  }

  _initGL() {
    const gl = this._gl;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('[litha-coffee-loader] shader compile error:', gl.getShaderInfoLog(sh));
      }
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_SRC));
    gl.linkProgram(prog);
    this._prog = prog;

    this._loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      aUv: gl.getAttribLocation(prog, 'aUv'),
      uProj: gl.getUniformLocation(prog, 'uProj'),
      uView: gl.getUniformLocation(prog, 'uView'),
      uModel: gl.getUniformLocation(prog, 'uModel'),
      uColor: gl.getUniformLocation(prog, 'uColor'),
      uEmissive: gl.getUniformLocation(prog, 'uEmissive'),
      uMetallic: gl.getUniformLocation(prog, 'uMetallic'),
      uRoughness: gl.getUniformLocation(prog, 'uRoughness'),
      uAlpha: gl.getUniformLocation(prog, 'uAlpha'),
      uGlass: gl.getUniformLocation(prog, 'uGlass'),
      uGrain: gl.getUniformLocation(prog, 'uGrain'),
      uUseTex: gl.getUniformLocation(prog, 'uUseTex'),
      uTex: gl.getUniformLocation(prog, 'uTex'),
      uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
      uRimColor: gl.getUniformLocation(prog, 'uRimColor'),
      uVMode: gl.getUniformLocation(prog, 'uVMode'),
      uVTime: gl.getUniformLocation(prog, 'uVTime'),
      uVSeed: gl.getUniformLocation(prog, 'uVSeed'),
      uMode: gl.getUniformLocation(prog, 'uMode'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uLevel: gl.getUniformLocation(prog, 'uLevel'),
      uFloor: gl.getUniformLocation(prog, 'uFloor'),
      uPour: gl.getUniformLocation(prog, 'uPour'),
      uFresh: gl.getUniformLocation(prog, 'uFresh'),
      uMilkLine: gl.getUniformLocation(prog, 'uMilkLine'),
      uArt: gl.getUniformLocation(prog, 'uArt'),
      uSeed: gl.getUniformLocation(prog, 'uSeed'),
      uColor2: gl.getUniformLocation(prog, 'uColor2'),
      uColor3: gl.getUniformLocation(prog, 'uColor3'),
      uImpact: gl.getUniformLocation(prog, 'uImpact'),
      uDrip: gl.getUniformLocation(prog, 'uDrip'),
      uRootInv: gl.getUniformLocation(prog, 'uRootInv')
    };
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[litha-coffee-loader] program link error:', gl.getProgramInfoLog(prog));
    }

    const upload = (mesh) => {
      const pb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pb);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.STATIC_DRAW);

      const nb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, nb);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.norm, gl.STATIC_DRAW);

      const ub = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ub);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.uv, gl.STATIC_DRAW);

      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);

      return { pb, nb, ub, ib, count: mesh.idx.length };
    };

    // Litha double-wall espresso glass (as on litha-espresso.fr): straight, slightly flared tumbler,
    // suspended inner chamber with a rounded floor, thick optical base. Local origin = glass bottom.
    const glassOuterProfile = [
      [0.0, 0.0], [0.24, 0.0], [0.268, 0.008], [0.276, 0.035], [0.284, 0.2], [0.298, 0.45], [0.31, 0.6]
    ];
    const glassInnerProfile = [
      [0.0, 0.115], [0.13, 0.118], [0.205, 0.135], [0.245, 0.175], [0.257, 0.235], [0.268, 0.45], [0.284, 0.592]
    ];
    this._glassDims = { floor: 0.119, innerH: 0.47 };

    // Espresso volume: follows the inner tulip chamber exactly (slightly inset), closed at the bottom.
    // The shader clips it at the live fill level, so the coffee always takes the glass's shape.
    const coffeeProfile = [[0.001, 0.119]].concat(
      glassInnerProfile.slice(1).map(([r, y]) => [r * 0.972, y + 0.004])
    );
    this._coffeeProfile = coffeeProfile;

    // Crema / foam top: unit disk with a meniscus that climbs the glass wall (listed outside-in so normals face up)
    const surfaceProfile = [
      [1.0, 0.012], [0.985, 0.008], [0.95, 0.005], [0.85, 0.004], [0.6, 0.006], [0.3, 0.008], [0.0, 0.009]
    ];
    // Pour stream: tapers as gravity accelerates & thins the liquid rope; many rows for the wobble
    const streamProfile = [];
    for (let i = 0; i <= 28; i++) {
      const v = i / 28;
      streamProfile.push([0.55 + 0.45 * Math.pow(v, 0.6), v - 0.5]);
    }

    this._meshes = {
      // Professional bean-to-cup machine (Jura GIGA X8 class, as deployed by Litha Espresso).
      // Housing = one moulded shell: a C-shaped centre section (cup niche cut out) between two flank panels.
      shellCentre: upload(createShellMesh([
        [-0.8, -1.05, 0.04], [0.5, -1.05, 0.04], [0.5, -0.85, 0.03], [0.0, -0.85, 0.03],
        [0.0, 0.25, 0.06], [0.5, 0.25, 0.035], [0.5, 1.17, 0.14], [-0.8, 1.17, 0.1]
      ], -0.6, 0.6, { capMin: false, capMax: false })),
      shellFlankL: upload(createShellMesh([
        [-0.8, -1.05, 0.04], [0.5, -1.05, 0.04], [0.5, 1.17, 0.14], [-0.8, 1.17, 0.1]
      ], -0.75, -0.59, { bevelMin: 0.06 })),
      shellFlankR: upload(createShellMesh([
        [-0.8, -1.05, 0.04], [0.5, -1.05, 0.04], [0.5, 1.17, 0.14], [-0.8, 1.17, 0.1]
      ], 0.59, 0.75, { bevelMax: 0.06 })),
      column: upload(createRoundedBoxMesh(1.5, 2.1, 0.8, 0.1, 8)),
      overhang: upload(createRoundedBoxMesh(1.5, 0.92, 1.3, 0.12, 8)),
      plinth: upload(createRoundedBoxMesh(1.5, 0.2, 1.3, 0.06, 6)),
      cheek: upload(createRoundedBoxMesh(0.16, 1.1, 1.24, 0.05, 6)),
      niche: upload(createRoundedBoxMesh(1.2, 1.1, 0.02, 0.01, 3)),
      tray: upload(createRoundedBoxMesh(1.06, 0.09, 0.82, 0.035, 5)),
      grille: upload(createRoundedBoxMesh(1.0, 0.02, 0.76, 0.01, 4)),
      grilleSlot: upload(createRoundedBoxMesh(0.9, 0.012, 0.03, 0.005, 3)),
      outlet: upload(createRoundedBoxMesh(0.44, 0.5, 0.34, 0.08, 8)),
      trim: upload(createRoundedBoxMesh(1.0, 1.0, 1.0, 0.45, 4)),
      screenBezel: upload(createRoundedBoxMesh(0.68, 0.4, 0.05, 0.04, 5)),
      screenQuad: upload(createQuadMesh(0.6, 0.32)),
      counter: upload(createRoundedBoxMesh(3.6, 0.14, 2.0, 0.04, 5)),
      cyl: upload(createCylinderMesh(0.5, 0.5, 1, 40, true)),
      glassOuter: upload(createLatheMesh(glassOuterProfile, 56)),
      glassInner: upload(createLatheMesh(glassInnerProfile, 48)),
      glassRim: upload(createTorusArcMesh(0.303, 0.011, 56, 10, Math.PI * 2)),
      glassBase: upload(createCylinderMesh(0.265, 0.262, 0.11, 48, true)),
      glassDecal: upload(createConeArcMesh(0.289, 0.303, 0.2, 0.5, 1.55, 28, 6)),
      sphere: upload(createSphereMesh(0.5, 14, 20)),
      coffeeBody: upload(createLatheMesh(coffeeProfile, 56)),
      coffeeSurface: upload(createLatheMesh(surfaceProfile, 56)),
      stream: upload(createLatheMesh(streamProfile, 16)),
      drop: upload(createSphereMesh(0.5, 10, 14)),
      quad: upload(createQuadMesh(1, 1))
    };
    this._initBrandTextures();

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  _makeTexture(w, h) {
    const gl = this._gl;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { canvas, ctx: canvas.getContext('2d'), tex };
  }

  _uploadTexture(t) {
    const gl = this._gl;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.canvas);
  }

  /** Draws the Litha wordmark: script "Litha", boxed ESPRESSO, MADE WITH RESPECT. */
  _drawWordmark(ctx, cx, top, scale, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `italic 400 ${Math.round(64 * scale)}px "Segoe Script", "Brush Script MT", "Snell Roundhand", cursive`;
    ctx.fillText('Litha', cx, top + 58 * scale);
    const bw = 132 * scale, bh = 26 * scale, by = top + 70 * scale;
    ctx.lineWidth = Math.max(1.5, 2.6 * scale);
    ctx.strokeRect(cx - bw / 2, by, bw, bh);
    ctx.font = `700 ${Math.round(19 * scale)}px "Poppins", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${(2 * scale).toFixed(1)}px`;
    ctx.fillText('ESPRESSO', cx, by + bh / 2 + 1);
    ctx.font = `600 ${Math.round(10.5 * scale)}px "Poppins", Arial, sans-serif`;
    ctx.fillText('MADE WITH RESPECT', cx, by + bh + 16 * scale);
    ctx.restore();
  }

  _initBrandTextures() {
    // Logo printed in white on the double-wall glass (wrapped around the front of the glass)
    this._decalTex = this._makeTexture(512, 256);
    const d = this._decalTex.ctx;
    d.clearRect(0, 0, 512, 256);
    this._drawWordmark(d, 256, 30, 1.45, 'rgba(255,255,255,0.95)');
    this._uploadTexture(this._decalTex);

    // Silver maker lettering on the machine head
    this._letterTex = this._makeTexture(512, 64);
    const l = this._letterTex.ctx;
    l.clearRect(0, 0, 512, 64);
    l.fillStyle = 'rgba(205, 208, 210, 0.95)';
    l.textAlign = 'center';
    l.textBaseline = 'middle';
    l.font = '600 30px "Poppins", "Helvetica Neue", Arial, sans-serif';
    if ('letterSpacing' in l) l.letterSpacing = '12px';
    l.fillText('LITHA  ESPRESSO', 262, 34);
    this._uploadTexture(this._letterTex);

    // Round Litha badge on the chrome outlet
    this._badgeTex = this._makeTexture(256, 256);
    this._drawBadge('#006638');
    this._screen = this._makeTexture(480, 256);
    this._oledTex = this._screen.tex;
    this._lastOledKey = '';
    this._updateOled(0, 'idle');
  }

  _drawBadge(green) {
    const b = this._badgeTex.ctx;
    b.clearRect(0, 0, 256, 256);
    b.fillStyle = green;
    b.beginPath();
    b.arc(128, 128, 118, 0, Math.PI * 2);
    b.fill();
    b.strokeStyle = 'rgba(255,255,255,0.85)';
    b.lineWidth = 5;
    b.beginPath();
    b.arc(128, 128, 104, 0, Math.PI * 2);
    b.stroke();
    this._drawWordmark(b, 128, 52, 0.95, '#ffffff');
    this._uploadTexture(this._badgeTex);
    this._badgeGreen = green;
  }

  _initOledTexture() {}

  _updateOled(pct, phase) {
    if (!this._screen) return;
    const pal = this._palette || {};
    const accent = pal.screenAccent || '#3ccf86';
    const label = this._drinkLabel || 'Espresso';
    const key = `${pct}-${phase}-${accent}-${label}`;
    if (key === this._lastOledKey) return;
    this._lastOledKey = key;

    const ctx = this._screen.ctx;
    const w = 480, h = 256;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0d1411');
    bg.addColorStop(1, '#050807');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Header bar: Litha wordmark + drink
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = 'italic 400 30px "Segoe Script", "Brush Script MT", cursive';
    ctx.fillText('Litha', 18, 26);
    ctx.textAlign = 'right';
    ctx.font = '600 20px "Poppins", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(label.toUpperCase(), w - 18, 27);

    const isErr = phase === 'error';
    const ringCol = isErr ? '#ef4444' : accent;
    const cx = 96, cy = 152, r = 62;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = ringCol;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * (phase === 'ready' ? 100 : pct)) / 100);
    ctx.stroke();
    // Cup pictogram in the ring
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 12);
    ctx.lineTo(cx - 17, cy + 20);
    ctx.lineTo(cx + 17, cy + 20);
    ctx.lineTo(cx + 22, cy - 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 26, cy + 2, 8, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 64px "Poppins", Arial, sans-serif';
    ctx.fillText(isErr ? 'ERREUR' : phase === 'ready' ? 'PRÊT' : `${pct}%`, 190, 134);
    ctx.fillStyle = isErr ? '#fca5a5' : accent;
    ctx.font = '600 21px "Poppins", Arial, sans-serif';
    const sub = isErr ? 'Contactez votre agence' : phase === 'ready' ? 'Bonne dégustation !' : phase === 'heating' ? 'Mouture & préchauffage' : 'Extraction en cours';
    ctx.fillText(sub, 192, 188);

    this._uploadTexture(this._screen);
  }

  _bindPointer() {
    const el = this._canvas;
    this._onDown = (e) => {
      this._dragging = true;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      el.setPointerCapture?.(e.pointerId);
    };
    this._onMove = (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._lastX;
      const dy = e.clientY - this._lastY;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      this._targetRotY += dx * 0.01;
      this._targetRotX = Math.max(-0.45, Math.min(0.75, this._targetRotX + dy * 0.007));
    };
    this._onUp = () => {
      this._dragging = false;
    };
    el.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
  }

  setState({ progress, phase, maxFillRatio, hasMilkFoam, palette, drinkLabel }) {
    if (typeof drinkLabel === 'string') this._drinkLabel = drinkLabel;
    if (typeof progress === 'number') this._progress = progress;
    if (phase && phase !== this._phase) {
      const now = performance.now();
      if (phase === 'pouring') this._pourStartAt = now;
      if (phase === 'ready') this._readyAt = now;
      if (this._phase === 'pouring') this._pourEndAt = now;
      this._phase = phase;
    }
    if (typeof maxFillRatio === 'number') this._maxFillRatio = maxFillRatio;
    if (typeof hasMilkFoam === 'boolean') this._hasMilkFoam = hasMilkFoam;
    if (palette) {
      this._palette = palette;
      const green = palette.brand || '#006638';
      if (this._badgeTex && green !== this._badgeGreen) this._drawBadge(green);
    }
    this._updateOled(Math.round(this._progress), this._phase);
  }

  start() {
    if (!this.supported || this._raf || this._disposed) return;
    const loop = (now) => {
      if (this._disposed) return;
      this.render(now);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  _draw(mesh, model, opts) {
    const gl = this._gl;
    const loc = this._loc;

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pb);
    gl.enableVertexAttribArray(loc.aPos);
    gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nb);
    gl.enableVertexAttribArray(loc.aNorm);
    gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.ub);
    gl.enableVertexAttribArray(loc.aUv);
    gl.vertexAttribPointer(loc.aUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib);

    gl.uniformMatrix4fv(loc.uModel, false, model);
    gl.uniform3fv(loc.uColor, opts.color || [1, 1, 1]);
    gl.uniform3fv(loc.uEmissive, opts.emissive || [0, 0, 0]);
    gl.uniform1f(loc.uMetallic, opts.metallic ?? 0.2);
    gl.uniform1f(loc.uRoughness, opts.roughness ?? 0.4);
    gl.uniform1f(loc.uAlpha, opts.alpha ?? 1.0);
    gl.uniform1f(loc.uGlass, opts.glass ? 1.0 : 0.0);
    gl.uniform1f(loc.uGrain, opts.grain ?? 0.0);
    gl.uniform1f(loc.uUseTex, opts.useTex ? 1.0 : 0.0);
    const mode = opts.mode || 0;
    gl.uniform1f(loc.uMode, mode);
    gl.uniform1f(loc.uVMode, mode);
    if (mode) {
      const c = opts.coffee || {};
      gl.uniform1f(loc.uTime, this._t || 0);
      gl.uniform1f(loc.uVTime, this._t || 0);
      gl.uniform1f(loc.uSeed, opts.seed || 0);
      gl.uniform1f(loc.uVSeed, opts.seed || 0);
      gl.uniform1f(loc.uLevel, c.level ?? 0);
      gl.uniform1f(loc.uFloor, c.floor ?? 0);
      gl.uniform1f(loc.uPour, c.pour ?? 0);
      gl.uniform1f(loc.uFresh, c.fresh ?? 0);
      gl.uniform1f(loc.uMilkLine, c.milkLine ?? -100);
      gl.uniform1f(loc.uArt, c.art ?? 0);
      gl.uniform3fv(loc.uColor2, opts.color2 || [0.4, 0.15, 0.05]);
      gl.uniform3fv(loc.uColor3, opts.color3 || [0.7, 0.45, 0.2]);
      gl.uniform4fv(loc.uImpact, c.impact || [0, 0, 0, 0]);
      gl.uniform2fv(loc.uDrip, c.drip || [0, 0]);
    }

    if (opts.useTex || opts.tex) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, opts.tex || this._oledTex);
      gl.uniform1i(loc.uTex, 0);
    }

    if (opts.additive) gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    if (opts.additive) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  render(now = performance.now()) {
    if (!this.supported) return;
    const gl = this._gl;
    const canvas = this._canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.round(rect.width || 520));
    const cssH = Math.max(260, Math.round(rect.height || 520));
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const t = (now - this._startTime) / 1000;
    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this._t = reduceMotion ? 1.5 : t;
    const swayY = reduceMotion ? 0 : Math.sin(t * 0.6) * 0.18;
    const floatY = reduceMotion ? 0 : Math.sin(t * 1.1) * 0.036;
    this._rotY += (this._targetRotY - this._rotY) * 0.1;
    this._rotX += (this._targetRotX - this._rotX) * 0.1;

    const proj = mat4Perspective((34 * Math.PI) / 180, w / h, 0.1, 30);
    const camZ = cssW < 340 ? 6.0 : 5.5;
    const camPos = [0.0, 0.62, camZ];
    const view = mat4LookAt(camPos, [0.0, 0.25, 0.1], [0, 1, 0]);

    const root = mat4Multiply(
      mat4Translate(0, floatY, 0),
      mat4Multiply(mat4RotateX(this._rotX), mat4RotateY(this._rotY + swayY))
    );

    gl.useProgram(this._prog);
    const rootInv = mat4Multiply(
      mat4RotateY(-(this._rotY + swayY)),
      mat4Multiply(mat4RotateX(-this._rotX), mat4Translate(0, -floatY, 0))
    );
    gl.uniformMatrix4fv(this._loc.uRootInv, false, rootInv);
    gl.uniformMatrix4fv(this._loc.uProj, false, proj);
    gl.uniformMatrix4fv(this._loc.uView, false, view);
    gl.uniform3fv(this._loc.uCamPos, camPos);

    const pal = this._palette || {};
    const chromeCol = hexToRgb(pal.chrome || '#e9e6e1');
    const brandCol = hexToRgb(pal.brand || '#006638');
    const rimCol = hexToRgb(pal.rimLight || pal.warmAccent || '#2f8a5b');
    const coffeeCol = hexToRgb(pal.coffeeBottom || '#260b03');
    const cremaCol = hexToRgb(pal.crema || '#e89b3c');
    const milkCol = hexToRgb(pal.milkFoam || '#fbf3e7');
    const lacquer = [0.018, 0.019, 0.021];
    const satinBlack = [0.035, 0.036, 0.04];

    const isPouring = this._phase === 'pouring';
    const isReady = this._phase === 'ready';
    const isError = this._phase === 'error';
    const ledPulse = this._phase === 'heating' && !reduceMotion ? 0.55 + 0.45 * Math.sin(t * 5.0) : 1.0;

    gl.uniform3fv(this._loc.uRimColor, rimCol);

    const M = this._meshes;
    const place = (tx, ty, tz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
      let m = mat4Translate(tx, ty, tz);
      if (ry) m = mat4Multiply(m, mat4RotateY(ry));
      if (rx) m = mat4Multiply(m, mat4RotateX(rx));
      if (rz) m = mat4Multiply(m, mat4RotateZ(rz));
      m = mat4Multiply(m, mat4Scale(sx, sy, sz));
      return mat4Multiply(root, m);
    };
    const hum = isPouring && !reduceMotion ? Math.sin(t * 46) * 0.003 : 0;
    const chrome = { mode: 11, color: chromeCol, seed: 0 };
    const brushed = { mode: 11, color: [0.82, 0.83, 0.84], seed: 1.2 };
    const black = { mode: 10, color: lacquer };
    const satinDark = { color: satinBlack, metallic: 0.2, roughness: 0.6 };

    // ===== Free-standing machine (no counter/frame): footprint contact shadow + a few roasted beans =====
    gl.depthMask(false);
    this._draw(M.quad, place(0, -1.052, -0.08, 2.6, 2.3, 1, -Math.PI / 2), {
      mode: 6, alpha: 0.8, color2: [0, 0, 0], color3: [1, 0.27, 0.29], coffee: { pour: 0 }
    });
    gl.depthMask(true);
    const beans = [
      [-0.98, 0.52, 0.4], [-0.82, 0.68, 1.7], [-1.08, 0.74, 2.6], [0.96, 0.6, 0.9], [1.08, 0.45, 2.2]
    ];
    for (const [bx, bz, br] of beans) {
      this._draw(M.sphere, place(bx, -1.01, bz, 0.13, 0.08, 0.095, 0, br, 0), {
        mode: 8, seed: br, color: [0.3, 0.14, 0.06]
      });
    }

    // ===== Pro bean-to-cup machine: piano-black body, framed cup niche, chrome outlet =====
    this._draw(M.shellCentre, place(0, 0, 0, 1, 1, 1), black);
    this._draw(M.shellFlankL, place(0, 0, 0, 1, 1, 1), black);
    this._draw(M.shellFlankR, place(0, 0, 0, 1, 1, 1), black);
    for (const side of [-1, 1]) {
      // Polished chrome edge line running down the inner edge of each flank
      this._draw(M.cyl, place(side * 0.592, -0.3, 0.5, 0.016, 1.06, 0.016), chrome);
      // Ventilation grooves on the machine flanks (visible when you turn it)
      for (let v = 0; v < 8; v++) {
        this._draw(M.trim, place(side * 0.752, 0.25 + v * 0.075, -0.45, 0.012, 0.022, 0.46), satinDark);
      }
    }
    // Matte back of the cup niche + warm cup-illumination LEDs under the overhang
    this._draw(M.niche, place(0, -0.3, 0.012, 1, 1, 1), satinDark);
    const cupLight = isPouring || isReady ? 1 : 0.35;
    this._draw(M.trim, place(0, 0.248, 0.28, 1.1, 0.012, 0.05), {
      color: [1, 0.96, 0.88], emissive: [0.9 * cupLight, 0.84 * cupLight, 0.72 * cupLight], metallic: 0, roughness: 0.5
    });
    // Brushed aluminium band under the head
    this._draw(M.trim, place(0, 0.27, 0.505, 1.48, 0.026, 0.02), brushed);

    // Panel seams (real housings are assembled from panels with fine shadow gaps)
    const seam = { color: [0.004, 0.004, 0.005], metallic: 0, roughness: 0.9 };
    for (const side of [-1, 1]) {
      this._draw(M.trim, place(side * 0.751, 0.25, -0.15, 0.006, 0.008, 1.3), seam);
      this._draw(M.trim, place(side * 0.751, -0.85, -0.15, 0.006, 0.008, 1.3), seam);
    }
    this._draw(M.trim, place(0, 1.171, -0.15, 1.42, 0.006, 0.008), seam);
    // Back panel: ventilation grille, IEC power inlet, mains switch and rating plate
    for (let v = 0; v < 10; v++) {
      this._draw(M.trim, place(0, 0.45 + v * 0.06, -0.803, 0.9, 0.024, 0.01), satinDark);
    }
    this._draw(M.trim, place(0.42, -0.72, -0.804, 0.16, 0.11, 0.012), { color: [0.015, 0.015, 0.017], metallic: 0.1, roughness: 0.7 });
    this._draw(M.trim, place(0.42, -0.72, -0.808, 0.09, 0.05, 0.012), { color: [0.002, 0.002, 0.002], metallic: 0, roughness: 0.9 });
    this._draw(M.trim, place(0.2, -0.72, -0.806, 0.06, 0.09, 0.012), { color: [0.05, 0.05, 0.055], metallic: 0.2, roughness: 0.5 });
    this._draw(M.trim, place(-0.3, -0.62, -0.805, 0.36, 0.16, 0.006), { ...brushed, seed: 0.6 });

    // Brushed aluminium frame around the control panel + maker lettering
    for (const [fx, fy, fw, fh] of [[0, 1.0, 1.2, 0.014], [0, 0.56, 1.2, 0.014], [-0.6, 0.78, 0.014, 0.454], [0.6, 0.78, 0.014, 0.454]]) {
      this._draw(M.trim, place(fx, fy, 0.508, fw, fh, 0.012), brushed);
    }
    this._draw(M.quad, place(-0.02, 1.085, 0.507, 0.62, 0.078, 1), { mode: 7, tex: this._letterTex.tex, alpha: 0.9 });

    // Colour display + capacitive keys on both sides (chrome rings, backlit icons)
    this._draw(M.screenBezel, place(0, 0.78, 0.51, 1, 1, 1), { color: [0.01, 0.01, 0.012], metallic: 0.4, roughness: 0.1 });
    this._draw(M.screenQuad, place(0, 0.78, 0.538, 1, 1, 1), { useTex: true });
    const accentRgb = hexToRgb(pal.screenAccent || '#3ccf86');
    const keyGlow = isPouring ? 0.9 : 0.45;
    for (const [kx, ky] of [[-0.46, 0.86], [-0.46, 0.7], [0.46, 0.86], [0.46, 0.7]]) {
      this._draw(M.cyl, place(kx, ky, 0.508, 0.085, 0.018, 0.085, Math.PI / 2), chrome);
      this._draw(M.cyl, place(kx, ky, 0.514, 0.062, 0.014, 0.062, Math.PI / 2), { color: [0.02, 0.02, 0.022], metallic: 0.5, roughness: 0.15 });
      this._draw(M.cyl, place(kx, ky, 0.522, 0.022, 0.006, 0.022, Math.PI / 2), {
        color: [1, 1, 1], emissive: [keyGlow, keyGlow, keyGlow], metallic: 0, roughness: 0.4
      });
    }
    // Power key with status ring (pulses while grinding/heating)
    const ledColor = isError ? [0.95, 0.22, 0.22] : accentRgb;
    this._draw(M.cyl, place(0.66, 1.085, 0.506, 0.07, 0.016, 0.07, Math.PI / 2), chrome);
    this._draw(M.cyl, place(0.66, 1.085, 0.513, 0.05, 0.012, 0.05, Math.PI / 2), {
      color: ledColor, emissive: ledColor.map((c) => c * 0.9 * ledPulse), metallic: 0, roughness: 0.3
    });

    // Twin bean hoppers: roasted beans inside smoked glass, black aroma-seal lids
    for (const side of [-1, 1]) {
      const hx = side * 0.34;
      this._draw(M.cyl, place(hx, 1.215, -0.38, 0.6, 0.06, 0.6), black);
      this._draw(M.cyl, place(hx, 1.36, -0.38, 0.46, 0.24, 0.46), { mode: 9, seed: side * 3.1, color: [0.24, 0.11, 0.045] });
      this._draw(M.cyl, place(hx, 1.585, -0.38, 0.58, 0.06, 0.58), black);
      this._draw(M.cyl, place(hx, 1.625, -0.38, 0.16, 0.03, 0.16), chrome);
    }
    // Powder chute lid between the hoppers
    this._draw(M.cyl, place(0, 1.2, 0.05, 0.22, 0.04, 0.22), black);

    // Drip tray: lacquered body, brushed front band, stainless grille
    this._draw(M.tray, place(0, -0.8, 0.36, 1, 1, 1), black);
    this._draw(M.trim, place(0, -0.8, 0.772, 1.0, 0.045, 0.012), brushed);
    this._draw(M.grille, place(0, -0.75, 0.36, 1, 1, 1), { ...brushed, seed: 1.6 });
    for (let i = 0; i < 9; i++) {
      this._draw(M.grilleSlot, place(0, -0.742, 0.04 + i * 0.08, 1, 1, 1), { color: [0.03, 0.03, 0.035], metallic: 0.3, roughness: 0.5 });
    }

    // Height-adjustable chrome coffee outlet with Litha badge, twin nozzles, milk spout, hot-water spout
    const gx = 0;
    const gz = 0.4;
    this._draw(M.outlet, place(0, 0.17 + hum, 0.4, 1, 1, 1), chrome);
    this._draw(M.quad, place(0, 0.24 + hum, 0.572, 0.2, 0.2, 1), { mode: 7, tex: this._badgeTex.tex, alpha: 1 });
    for (const side of [-1, 1]) {
      this._draw(M.cyl, place(side * 0.065, -0.095 + hum, 0.4, 0.06, 0.05, 0.06), chrome);
      this._draw(M.cyl, place(side * 0.065, -0.121 + hum, 0.4, 0.034, 0.006, 0.034), { color: [0.02, 0.02, 0.02], metallic: 0.2, roughness: 0.6 });
    }
    this._draw(M.cyl, place(0, -0.09 + hum, 0.49, 0.036, 0.06, 0.036), chrome);
    this._draw(M.cyl, place(-0.42, 0.08, 0.36, 0.05, 0.34, 0.05), chrome);
    this._draw(M.cyl, place(-0.42, -0.1, 0.36, 0.07, 0.03, 0.07), chrome);

    // Smoked hopper glass (transparent pass, drawn over the beans)
    gl.depthMask(false);
    // Cover glass on the display
    this._draw(M.quad, place(0, 0.78, 0.541, 0.6, 0.32, 1), { mode: 12 });
    // Cup-illumination spill: light pooling on the grille and the back of the niche
    const spill = (isPouring || isReady ? 0.55 : 0.2);
    this._draw(M.quad, place(0, -0.738, 0.3, 1.0, 0.7, 1, -Math.PI / 2), {
      mode: 13, additive: true, alpha: spill, color: [0.95, 0.86, 0.7]
    });
    this._draw(M.quad, place(0, -0.05, 0.006, 1.1, 0.7, 1), {
      mode: 13, additive: true, alpha: spill * 0.45, color: [0.95, 0.86, 0.7]
    });
    for (const side of [-1, 1]) {
      this._draw(M.cyl, place(side * 0.34, 1.39, -0.38, 0.52, 0.3, 0.52), {
        color: [0.6, 0.6, 0.6], metallic: 0.2, roughness: 0.03, alpha: 0.1, glass: true
      });
    }
    gl.depthMask(true);

    // ===== Real espresso in the Litha double-wall glass, resting on the grille =====
    const glassY = -0.74;
    const coffee = this._coffeeState(now, t, reduceMotion, gx);
    const liqTopY = glassY + coffee.level;

    gl.depthMask(false);
    this._draw(M.quad, place(gx, glassY + 0.012, gz, 0.78, 0.78, 1, -Math.PI / 2), {
      mode: 6, alpha: 0.9, color2: [0.62, 0.26, 0.06], color3: [0, 0, 0],
      coffee: { pour: 0.55 * Math.min(1, coffee.fill * 1.6) }
    });
    gl.depthMask(true);

    const deepCol = [
      coffeeCol[0] * 0.35 + 0.03, coffeeCol[1] * 0.35 + 0.01, coffeeCol[2] * 0.35 + 0.004
    ];
    const rubyCol = hexToRgb(pal.coffeeTop || '#6e2b0c');
    const hazelCol = [
      0.74 * 0.7 + cremaCol[0] * 0.3, 0.47 * 0.7 + cremaCol[1] * 0.3, 0.23 * 0.7 + cremaCol[2] * 0.3
    ];

    if (coffee.fill > 0.004) {
      const shared = {
        level: coffee.level, floor: this._glassDims.floor, pour: coffee.pour, fresh: coffee.fresh,
        milkLine: coffee.milkLine, art: coffee.art, impact: coffee.impact, drip: coffee.drip
      };
      this._draw(M.coffeeBody, place(gx, glassY, gz, 1, 1, 1), {
        mode: 1, seed: 1.7, color: deepCol, color2: rubyCol, color3: hazelCol, coffee: shared
      });
      const r = coffee.surfaceR;
      this._draw(M.coffeeSurface, place(gx, liqTopY, gz, r, 1, r), coffee.foamTop
        ? { mode: 5, seed: 2.3, color: milkCol, coffee: shared }
        : { mode: 2, seed: 4.1, color2: rubyCol, color3: hazelCol, coffee: shared });
    }

    // Twin streams: thin, tapering, wavering liquid ropes that blond toward the end of the shot
    const spoutTipY = this._spoutTipY;
    if (coffee.streamAlpha > 0.01) {
      const bottom = liqTopY - 0.01;
      const h = Math.max(0.05, spoutTipY - bottom);
      for (let i = 0; i < 2; i++) {
        const sx = gx + (i === 0 ? -this._spoutDx : this._spoutDx);
        const thick = 0.02 * coffee.streamAlpha * (1 + (reduceMotion ? 0 : Math.sin(t * 17 + i * 2.3) * 0.07));
        this._draw(M.stream, place(sx, bottom + h / 2, gz, thick, h, thick), {
          mode: 3, seed: i * 3.7 + 1.0,
          color: coffee.streamCol, color2: [0.78, 0.4, 0.11], color3: [0.92, 0.72, 0.44]
        });
      }
    }

    if (coffee.dropY !== null) {
      const sz = coffee.dropSize * 0.8;
      this._draw(M.drop, place(gx + this._spoutDx, coffee.dropY, gz, sz, sz * coffee.dropStretch, sz), {
        mode: 3, seed: 9.1, color: [0.32, 0.12, 0.03], color2: [0.78, 0.42, 0.12], color3: [0.9, 0.7, 0.45]
      });
    }

    // Double-wall glass: thick base, suspended inner chamber, outer wall, rim, white Litha print
    gl.depthMask(false);
    this._draw(M.glassBase, place(gx, glassY + 0.055, gz, 1, 1, 1), {
      color: [0.96, 0.97, 0.99], metallic: 0.12, roughness: 0.04, alpha: 0.34, glass: true
    });
    this._draw(M.glassInner, place(gx, glassY, gz, 1, 1, 1), {
      color: [0.97, 0.98, 1.0], metallic: 0.12, roughness: 0.04, alpha: 0.03, glass: true
    });
    this._draw(M.glassOuter, place(gx, glassY, gz, 1, 1, 1), {
      color: [0.98, 0.99, 1.0], metallic: 0.18, roughness: 0.03, alpha: 0.04, glass: true
    });
    this._draw(M.glassRim, place(gx, glassY + 0.6, gz, 1, 1, 1, Math.PI / 2), {
      color: [1.0, 1.0, 1.0], metallic: 0.25, roughness: 0.03, alpha: 0.72, glass: true
    });
    this._draw(M.glassDecal, place(gx, glassY, gz, 1, 1, 1), { mode: 7, tex: this._decalTex.tex, alpha: 0.92 });

    // Rising steam: soft curling wisps billboarded toward the camera
    if (coffee.steam > 0.01) {
      const wisps = [[-0.12, 0.3, 0.0], [0.02, 0.36, 1.3], [0.13, 0.28, 2.6], [-0.03, 0.22, 3.9]];
      for (let i = 0; i < wisps.length; i++) {
        const [ox, oz, seed] = wisps[i];
        const wH = 0.8 + 0.1 * Math.sin(seed * 2.0);
        const center = this._worldPoint(root, gx + ox, Math.max(liqTopY + 0.04, -0.2) + wH / 2, gz + oz);
        let m = mat4Translate(center[0], center[1], center[2]);
        m = mat4Multiply(m, mat4Scale(0.46, wH, 1));
        this._draw(M.quad, m, { mode: 4, seed: seed + 0.7, alpha: coffee.steam * (0.75 - i * 0.08) });
      }
    }
    gl.depthMask(true);

    if (this._onHotspots) {
      const mvp = mat4Multiply(proj, mat4Multiply(view, root));
      const pts = HOTSPOT_DEFS.map((hs) => {
        const p = projectPoint(hs.pos, mvp, cssW, cssH);
        return { id: hs.id, label: hs.label, x: p.x, y: p.y, visible: p.visible };
      });
      this._onHotspots(pts);
    }
  }

  /** Glass-shaped radius of the espresso volume at a local height of the tulip chamber. */
  _coffeeRadiusAt(yLocal) {
    const prof = this._coffeeProfile;
    if (yLocal <= prof[1][1]) return prof[1][0];
    for (let i = 1; i < prof.length - 1; i++) {
      const [r0, y0] = prof[i];
      const [r1, y1] = prof[i + 1];
      if (yLocal <= y1) return r0 + (r1 - r0) * ((yLocal - y0) / (y1 - y0));
    }
    return prof[prof.length - 1][0];
  }

  _worldPoint(m, x, y, z) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    ];
  }

  /** Physical-ish brewing state: smoothed level, cascade, stream colour, after-drips and steam. */
  _coffeeState(now, t, reduceMotion, gx) {
    const target = Math.max(0, Math.min(100, this._progress)) / 100;
    if (this._shownFill === undefined || reduceMotion) this._shownFill = target;
    this._shownFill += (target - this._shownFill) * 0.08;
    const fill = this._shownFill;

    const floorY = this._glassDims.floor;
    const maxH = this._glassDims.innerH * 0.96 * this._maxFillRatio;
    const level = floorY + Math.max(0.004, maxH * fill);
    const surfaceR = this._coffeeRadiusAt(level);

    const isPouring = this._phase === 'pouring';
    const isReady = this._phase === 'ready';
    const sincePourEnd = this._pourEndAt ? (now - this._pourEndAt) / 1000 : 99;
    const pour = isPouring ? 1 : Math.max(0, 1 - sincePourEnd / 0.6);
    const sinceReady = isReady && this._readyAt ? (now - this._readyAt) / 1000 : 0;

    // Fresh shot looks cloudy (cascading micro-foam) then settles into a dark body under the crema
    let fresh = 0;
    if (isPouring) fresh = 1;
    else if (isReady) fresh = 0.12 + 0.88 * Math.exp(-sinceReady / 4.5);

    // Milk drinks: espresso first, then milk lifts a foam cap with a latte-art heart
    let milkLine = -100;
    let foamTop = false;
    let art = 0;
    if (this._hasMilkFoam) {
      const milkStart = 0.55;
      if (fill > milkStart) {
        milkLine = floorY + maxH * milkStart;
        foamTop = fill > milkStart + 0.04;
        art = Math.max(0, Math.min(1, (fill - 0.72) / 0.26));
        art = art * art * (3 - 2 * art);
      }
    }

    // Stream colour follows a real extraction: dark syrupy start -> tiger amber -> pale blond finish
    const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const dark = [0.2, 0.065, 0.018];
    const tiger = [0.4, 0.165, 0.045];
    const blond = [0.68, 0.42, 0.17];
    let streamCol = fill < 0.2 ? lerp3(dark, tiger, fill / 0.2) : lerp3(tiger, blond, Math.max(0, (fill - 0.72) / 0.28));
    if (this._hasMilkFoam && fill > 0.55) streamCol = [0.9, 0.86, 0.8]; // steamed milk pour
    const streamAlpha = isPouring ? Math.min(1, (this._pourStartAt ? (now - this._pourStartAt) / 300 : 1)) : 0;

    const impact = [-this._spoutDx / surfaceR, 0, this._spoutDx / surfaceR, 0];

    // After-drips from the right spout once the shot is cut
    let dropY = null, dropSize = 0, dropStretch = 1;
    let drip = [0, 0];
    if (isReady && !reduceMotion && sinceReady < 5.2) {
      const spoutTipY = this._spoutTipY;
      const surfY = -0.74 + level;
      const g = 6.5, period = 1.55, hang = 0.5, count = 3;
      const tHit = Math.sqrt((2 * Math.max(0.05, spoutTipY - surfY)) / g);
      const k = Math.floor(sinceReady / period);
      const tau = sinceReady - k * period;
      if (k < count) {
        if (tau < hang) {
          dropY = spoutTipY - 0.01 - (tau / hang) * 0.01;
          dropSize = 0.022 + 0.022 * (tau / hang);
          dropStretch = 1 + 0.35 * (tau / hang);
        } else if (tau - hang < tHit) {
          const fall = tau - hang;
          dropY = spoutTipY - 0.03 - 0.5 * g * fall * fall;
          dropSize = 0.044;
          dropStretch = 1.25 + fall * 1.2;
        }
      }
      for (let j = Math.min(k, count - 1); j >= 0; j--) {
        const age = sinceReady - (j * period + hang + tHit);
        if (age >= 0) {
          drip = [age, 0.6 * Math.exp(-age * 2.2)];
          break;
        }
      }
    }

    let steam = 0;
    if (isReady) steam = 0.7 + 0.3 * Math.exp(-sinceReady / 6);
    else if (isPouring) steam = 0.25 * Math.min(1, fill * 3);

    return {
      fill, level, surfaceR, pour, fresh, milkLine, foamTop, art, streamCol, streamAlpha,
      impact, drip, dropY, dropSize, dropStretch, steam
    };
  }

  dispose() {
    this._disposed = true;
    this.stop();
    if (this._canvas && this._onDown) {
      this._canvas.removeEventListener('pointerdown', this._onDown);
      window.removeEventListener('pointermove', this._onMove);
      window.removeEventListener('pointerup', this._onUp);
    }
  }
}
