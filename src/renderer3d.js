/**
 * High-craft zero-dependency WebGL PBR 3D studio renderer for Litha Coffee Loader.
 * Side-by-side industrial composition: sleek beveled Litha Espresso machine on the left
 * with an overhanging chrome extraction arm pouring into a sculpted double-walled
 * designer crystal glass mug resting outside on a walnut & brass coaster on the right.
 */

const VERT_SRC = `
  attribute vec3 aPos;
  attribute vec3 aNorm;
  attribute vec2 aUv;
  uniform mat4 uProj;
  uniform mat4 uView;
  uniform mat4 uModel;
  varying vec3 vNorm;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vec4 world = uModel * vec4(aPos, 1.0);
    vWorldPos = world.xyz;
    vNorm = mat3(uModel) * aNorm;
    vUv = aUv;
    gl_Position = uProj * uView * world;
  }
`;

const FRAG_SRC = `
  precision mediump float;
  varying vec3 vNorm;
  varying vec3 vWorldPos;
  varying vec2 vUv;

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

  void main() {
    vec3 N = normalize(vNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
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

    vec3 color = diffuse + specular + rim + uEmissive;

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
  { id: 'beacon', label: "Balise d'état", pos: [-0.68, 1.32, 0.34] },
  { id: 'group', label: "Bras d'extraction 9 bars", pos: [0.84, 0.72, 0.16] },
  { id: 'portafilter', label: 'Porte-filtre noyer', pos: [0.44, 0.52, 0.66] },
  { id: 'glass', label: 'Verre tulipe double paroi', pos: [1.34, -0.34, 0.16] },
  { id: 'tray', label: 'Sous-verre noyer & laiton', pos: [0.84, -0.98, 0.66] }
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

    this._rotY = -0.22;
    this._rotX = 0.14;
    this._targetRotY = -0.22;
    this._targetRotX = 0.14;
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
      uRimColor: gl.getUniformLocation(prog, 'uRimColor')
    };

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

    // Sculpted luxury double-wall tulip crystal espresso glass (flared lip + tapered waist + thick optical base)
    const glassOuterProfile = [
      [0.33, -0.58],
      [0.39, -0.56],
      [0.42, -0.46],
      [0.46, -0.32],
      [0.53, -0.10],
      [0.56, 0.14],
      [0.54, 0.36],
      [0.56, 0.52],
      [0.59, 0.58]
    ];

    // Inner suspended double-wall chamber (follows outer tulip silhouette cleanly)
    const glassInnerProfile = [
      [0.24, -0.42],
      [0.34, -0.38],
      [0.41, -0.24],
      [0.46, -0.02],
      [0.48, 0.22],
      [0.48, 0.44],
      [0.53, 0.56]
    ];

    this._meshes = {
      tower: upload(createRoundedBoxMesh(1.36, 2.04, 1.0, 0.16, 8)),
      frontPlate: upload(createRoundedBoxMesh(1.06, 1.18, 0.06, 0.04, 5)),
      frontBezel: upload(createRoundedBoxMesh(1.11, 1.23, 0.04, 0.05, 5)),
      sideWalnut: upload(createRoundedBoxMesh(0.06, 1.56, 0.72, 0.025, 4)),
      ventSlot: upload(createRoundedBoxMesh(0.84, 0.032, 0.03, 0.012, 3)),
      head: upload(createRoundedBoxMesh(1.48, 0.60, 1.16, 0.16, 8)),
      headCollar: upload(createRoundedBoxMesh(1.51, 0.05, 1.19, 0.025, 5)),
      arm: upload(createRoundedBoxMesh(1.32, 0.24, 0.54, 0.08, 6)),
      armChromeCap: upload(createRoundedBoxMesh(1.26, 0.045, 0.46, 0.02, 4)),
      base: upload(createRoundedBoxMesh(1.52, 0.22, 1.30, 0.09, 6)),
      baseTrim: upload(createRoundedBoxMesh(1.55, 0.04, 1.33, 0.02, 4)),
      screenBezel: upload(createRoundedBoxMesh(0.82, 0.42, 0.08, 0.05, 5)),
      screenQuad: upload(createQuadMesh(0.74, 0.34)),
      accentStrip: upload(createRoundedBoxMesh(0.048, 1.12, 0.06, 0.02, 4)),
      gaugeBezel: upload(createTorusArcMesh(0.165, 0.024, 32, 12, Math.PI * 2)),
      knobRing: upload(createTorusArcMesh(0.14, 0.022, 28, 12, Math.PI * 2)),
      groupRing: upload(createTorusArcMesh(0.28, 0.026, 36, 12, Math.PI * 2)),
      cyl: upload(createCylinderMesh(0.5, 0.5, 1, 40, true)),
      taperedCup: upload(createCylinderMesh(0.5, 0.36, 1, 32, true)),
      glassOuter: upload(createLatheMesh(glassOuterProfile, 48)),
      glassInner: upload(createLatheMesh(glassInnerProfile, 44)),
      glassRim: upload(createTorusArcMesh(0.585, 0.024, 48, 12, Math.PI * 2)),
      glassBaseRing: upload(createTorusArcMesh(0.38, 0.022, 44, 12, Math.PI * 2)),
      glassHandle: upload(createTorusArcMesh(0.29, 0.052, 30, 14, Math.PI)),
      glassBase: upload(createCylinderMesh(0.40, 0.34, 0.13, 44, true)),
      coasterRim: upload(createTorusArcMesh(0.64, 0.026, 48, 12, Math.PI * 2)),
      liquid: upload(createCylinderMesh(0.45, 0.34, 1.0, 44, true)),
      sphere: upload(createSphereMesh(0.5, 14, 20))
    };

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  _initOledTexture() {
    const gl = this._gl;
    this._oledCanvas = document.createElement('canvas');
    this._oledCanvas.width = 256;
    this._oledCanvas.height = 128;
    this._oledCtx = this._oledCanvas.getContext('2d');
    this._oledTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this._oledTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this._updateOled(0, 'idle');
  }

  _updateOled(pct, phase) {
    const key = `${pct}-${phase}`;
    if (key === this._lastOledKey || !this._oledCtx) return;
    this._lastOledKey = key;

    const ctx = this._oledCtx;
    const w = 256, h = 128;
    ctx.fillStyle = '#0c0705';
    ctx.fillRect(0, 0, w, h);

    const grad = ctx.createRadialGradient(72, 64, 4, 72, 64, 52);
    grad.addColorStop(0, phase === 'ready' ? 'rgba(248, 203, 126, 0.35)' : 'rgba(227, 150, 73, 0.28)');
    grad.addColorStop(1, 'rgba(12, 7, 5, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const cx = 68, cy = 64, r = 36;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255, 230, 200, 0.14)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = phase === 'ready' ? '#f8cb7e' : '#e39649';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
    ctx.stroke();

    ctx.fillStyle = '#f8cb7e';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fbf4ec';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(phase === 'ready' ? 'PRÊT' : `${pct}%`, 122, 54);

    ctx.fillStyle = '#d4a373';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(phase === 'ready' ? '93°C · SERVI' : '9.0 BAR · 93°C', 124, 88);

    const gl = this._gl;
    gl.bindTexture(gl.TEXTURE_2D, this._oledTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this._oledCanvas);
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
      this._targetRotX = Math.max(-0.32, Math.min(0.55, this._targetRotX + dy * 0.007));
    };
    this._onUp = () => {
      this._dragging = false;
    };
    el.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
  }

  setState({ progress, phase, maxFillRatio, hasMilkFoam, palette }) {
    if (typeof progress === 'number') this._progress = progress;
    if (phase) this._phase = phase;
    if (typeof maxFillRatio === 'number') this._maxFillRatio = maxFillRatio;
    if (typeof hasMilkFoam === 'boolean') this._hasMilkFoam = hasMilkFoam;
    if (palette) this._palette = palette;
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

    if (opts.useTex) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this._oledTex);
      gl.uniform1i(loc.uTex, 0);
    }

    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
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

    const swayY = reduceMotion ? 0 : Math.sin(t * 0.6) * 0.18;
    const floatY = reduceMotion ? 0 : Math.sin(t * 1.1) * 0.036;
    this._rotY += (this._targetRotY - this._rotY) * 0.1;
    this._rotX += (this._targetRotX - this._rotX) * 0.1;

    const proj = mat4Perspective((34 * Math.PI) / 180, w / h, 0.1, 30);
    const camZ = cssW < 340 ? 6.85 : 6.35;
    const camPos = [0.08, 0.48, camZ];
    const view = mat4LookAt(camPos, [0.08, 0.05, 0.08], [0, 1, 0]);

    const root = mat4Multiply(
      mat4Translate(0, floatY, 0),
      mat4Multiply(mat4RotateX(this._rotX), mat4RotateY(this._rotY + swayY))
    );

    gl.useProgram(this._prog);
    gl.uniformMatrix4fv(this._loc.uProj, false, proj);
    gl.uniformMatrix4fv(this._loc.uView, false, view);
    gl.uniform3fv(this._loc.uCamPos, camPos);

    const pal = this._palette || {};
    const steelCol = [0.85, 0.78, 0.71];       // Warm bright champagne-cream brushed steel
    const steelLightCol = [0.94, 0.90, 0.85];  // Luminous pearl-stainless top head
    const darkCol = [0.40, 0.25, 0.16];        // Light milk-chocolate espresso accents (not black!)
    const chromeCol = hexToRgb(pal.chrome || '#f0e8df');
    const warmCol = hexToRgb(pal.warmAccent || '#c97a3a');
    const coffeeCol = hexToRgb(pal.coffeeBottom || '#260b03');
    const cremaCol = hexToRgb(pal.crema || '#e89b3c');
    const milkCol = hexToRgb(pal.milkFoam || '#fbf3e7');
    const walnutCol = [0.54, 0.34, 0.20];      // Warm light caramel-walnut wood

    const isPouring = this._phase === 'pouring';
    const isReady = this._phase === 'ready';
    const isError = this._phase === 'error';
    const ledCol = isError ? [0.95, 0.22, 0.22] : isReady ? [0.98, 0.8, 0.44] : [0.98, 0.6, 0.16];
    const ledPulse = this._phase === 'heating' ? 0.55 + 0.45 * Math.sin(t * 5.0) : 1.0;

    gl.uniform3fv(this._loc.uRimColor, warmCol);

    const M = this._meshes;
    const place = (tx, ty, tz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
      let m = mat4Translate(tx, ty, tz);
      if (ry) m = mat4Multiply(m, mat4RotateY(ry));
      if (rx) m = mat4Multiply(m, mat4RotateX(rx));
      if (rz) m = mat4Multiply(m, mat4RotateZ(rz));
      m = mat4Multiply(m, mat4Scale(sx, sy, sz));
      return mat4Multiply(root, m);
    };

    const hum = isPouring && !reduceMotion ? Math.sin(t * 46) * 0.004 : 0;

    // ===== LEFT SIDE: Rich Industrial-Design Litha Espresso Machine (mx = -0.74) =====
    const mx = -0.74;
    const gx = 0.88; // Designer glass sits OUTSIDE on the right!
    const gz = 0.16;

    // 1. Sculpted satin brushed-steel unibody tower + walnut side panel + glowing copper bevel
    this._draw(M.tower, place(mx, 0.06, -0.06, 1, 1, 1), {
      color: steelCol, metallic: 0.76, roughness: 0.28, grain: 0.22
    });
    this._draw(M.sideWalnut, place(mx - 0.67, 0.02, -0.06, 1, 1, 1), {
      color: walnutCol, metallic: 0.16, roughness: 0.4, grain: 0.28
    });
    this._draw(M.accentStrip, place(mx - 0.67, 0.14, 0.39, 1, 1, 1), {
      color: warmCol,
      emissive: [warmCol[0] * 0.75, warmCol[1] * 0.38, warmCol[2] * 0.1],
      metallic: 0.5, roughness: 0.22
    });

    // Copper-framed recessed brushed-metal front instrument panel on the tower
    this._draw(M.frontBezel, place(mx, -0.14, 0.43, 1, 1, 1), {
      color: warmCol, metallic: 0.88, roughness: 0.22
    });
    this._draw(M.frontPlate, place(mx, -0.14, 0.445, 1, 1, 1), {
      color: darkCol, metallic: 0.55, roughness: 0.32, grain: 0.28
    });

    // 3D Analog Pressure Gauge (left) + Rotary Barista Dial Knob (right) on front panel
    const gaugeX = mx - 0.23;
    const knobX = mx + 0.23;
    const dialY = 0.18;
    const dialZ = 0.485;
    this._draw(M.gaugeBezel, place(gaugeX, dialY, dialZ, 1, 1, 1), {
      color: chromeCol, metallic: 0.96, roughness: 0.14
    });
    this._draw(M.cyl, place(gaugeX, dialY, dialZ - 0.01, 0.31, 0.02, 0.31, Math.PI / 2), {
      color: [0.95, 0.91, 0.84], metallic: 0.05, roughness: 0.4
    });
    const needleAngle = isPouring ? -0.58 : isReady ? 0.78 : 0.35;
    this._draw(M.cyl, place(gaugeX, dialY, dialZ + 0.014, 0.022, 0.11, 0.022, 0, 0, needleAngle), {
      color: warmCol, emissive: [0.45, 0.16, 0.02], metallic: 0.4, roughness: 0.3
    });
    this._draw(M.sphere, place(gaugeX, dialY, dialZ + 0.018, 0.05, 0.05, 0.05), {
      color: darkCol, metallic: 0.7, roughness: 0.2
    });

    // Tactile rotary chrome + walnut dial knob
    this._draw(M.knobRing, place(knobX, dialY, dialZ, 1, 1, 1), {
      color: warmCol, metallic: 0.88, roughness: 0.2
    });
    this._draw(M.cyl, place(knobX, dialY, dialZ + 0.035, 0.24, 0.09, 0.24, Math.PI / 2), {
      color: chromeCol, metallic: 0.95, roughness: 0.16
    });
    this._draw(M.cyl, place(knobX, dialY, dialZ + 0.082, 0.16, 0.02, 0.16, Math.PI / 2), {
      color: walnutCol, metallic: 0.2, roughness: 0.42
    });

    // 3 backlit chrome brew/power buttons below the gauges
    for (let i = 0; i < 3; i++) {
      const bx = mx - 0.24 + i * 0.24;
      const by = -0.18;
      const isLit = (i === 0) || (i === 1 && isPouring) || (i === 2 && isReady);
      this._draw(M.cyl, place(bx, by, dialZ, 0.12, 0.05, 0.12, Math.PI / 2), {
        color: chromeCol, metallic: 0.95, roughness: 0.16
      });
      if (isLit) {
        this._draw(M.cyl, place(bx, by, dialZ + 0.028, 0.055, 0.02, 0.055, Math.PI / 2), {
          color: ledCol,
          emissive: [ledCol[0] * 1.15 * ledPulse, ledCol[1] * 1.05 * ledPulse, ledCol[2] * 0.9 * ledPulse],
          metallic: 0.1, roughness: 0.2
        });
      }
    }

    // Precision milled horizontal ventilation louvers on lower front panel
    for (let v = 0; v < 4; v++) {
      this._draw(M.ventSlot, place(mx, -0.40 - v * 0.075, dialZ - 0.005, 1, 1, 1), {
        color: chromeCol, metallic: 0.82, roughness: 0.25
      });
    }

    // Articulated chrome steam wand + walnut valve on right side of the tower
    this._draw(M.cyl, place(mx + 0.72, 0.16, 0.18, 0.12, 0.12, 0.12, 0, 0, Math.PI / 2), {
      color: walnutCol, metallic: 0.2, roughness: 0.42
    });
    this._draw(M.cyl, place(mx + 0.78, -0.18, 0.24, 0.048, 0.68, 0.048, 0.18, 0, -0.12), {
      color: chromeCol, metallic: 0.95, roughness: 0.14
    });
    this._draw(M.cyl, place(mx + 0.76, -0.02, 0.21, 0.082, 0.18, 0.082, 0.18, 0, -0.12), {
      color: darkCol, metallic: 0.15, roughness: 0.72
    });

    // 2. Sculpted satin-steel upper brew head + gleaming chrome crown collar + recessed OLED
    this._draw(M.head, place(mx + 0.04, 0.96, 0.04, 1, 1, 1), {
      color: steelLightCol, metallic: 0.82, roughness: 0.22, grain: 0.16
    });
    this._draw(M.headCollar, place(mx + 0.04, 0.68, 0.04, 1, 1, 1), {
      color: warmCol, metallic: 0.9, roughness: 0.18
    });
    this._draw(M.screenBezel, place(mx + 0.04, 0.96, 0.62, 1, 1, 1), {
      color: darkCol, metallic: 0.72, roughness: 0.2
    });
    this._draw(M.screenQuad, place(mx + 0.04, 0.96, 0.665, 1, 1, 1), {
      useTex: true
    });

    // Full chrome cup-warmer gallery railing + status beacon + 2 ceramic cups on top
    for (const [px, pz] of [[mx - 0.56, -0.44], [mx + 0.62, -0.44], [mx - 0.56, 0.44], [mx + 0.62, 0.44]]) {
      this._draw(M.cyl, place(px, 1.33, pz, 0.036, 0.14, 0.036), {
        color: chromeCol, metallic: 0.96, roughness: 0.14
      });
    }
    this._draw(M.cyl, place(mx + 0.03, 1.40, -0.44, 0.034, 1.2, 0.034, 0, 0, Math.PI / 2), {
      color: chromeCol, metallic: 0.96, roughness: 0.14
    });
    this._draw(M.cyl, place(mx - 0.56, 1.40, 0.0, 0.034, 0.9, 0.034, Math.PI / 2), {
      color: chromeCol, metallic: 0.96, roughness: 0.14
    });
    this._draw(M.cyl, place(mx + 0.62, 1.40, 0.0, 0.034, 0.9, 0.034, Math.PI / 2), {
      color: chromeCol, metallic: 0.96, roughness: 0.14
    });
    this._draw(M.cyl, place(mx + 0.04, 1.28, 0.34, 0.2, 0.05, 0.2), {
      color: darkCol, metallic: 0.65, roughness: 0.25
    });
    this._draw(M.sphere, place(mx + 0.04, 1.31, 0.34, 0.14, 0.08, 0.14), {
      color: ledCol,
      emissive: [ledCol[0] * 1.2 * ledPulse, ledCol[1] * 1.1 * ledPulse, ledCol[2] * 0.9 * ledPulse],
      metallic: 0.1, roughness: 0.2
    });
    this._draw(M.taperedCup, place(mx - 0.24, 1.39, -0.16, 0.28, 0.24, 0.28, Math.PI), {
      color: [0.92, 0.86, 0.8], metallic: 0.1, roughness: 0.2
    });
    this._draw(M.taperedCup, place(mx + 0.26, 1.37, -0.20, 0.25, 0.21, 0.25, Math.PI), {
      color: [0.84, 0.76, 0.68], metallic: 0.1, roughness: 0.24
    });

    // Machine rounded base plinth + copper trim + machined feet
    this._draw(M.base, place(mx, -0.98, 0.0, 1, 1, 1), {
      color: darkCol, metallic: 0.35, roughness: 0.46, grain: 0.4
    });
    this._draw(M.baseTrim, place(mx, -0.89, 0.0, 1, 1, 1), {
      color: warmCol, metallic: 0.88, roughness: 0.2
    });
    for (const [fx, fz] of [[mx - 0.56, -0.46], [mx + 0.56, -0.46], [mx - 0.56, 0.46], [mx + 0.56, 0.46]]) {
      this._draw(M.cyl, place(fx, -1.11, fz, 0.15, 0.06, 0.15), {
        color: chromeCol, metallic: 0.88, roughness: 0.22
      });
    }

    // 3. Cantilevered satin-steel extraction arm + walnut barista brew paddle + brass group ring
    this._draw(M.arm, place(0.32, 0.84, gz, 1, 1, 1), {
      color: steelCol, metallic: 0.78, roughness: 0.24, grain: 0.18
    });
    this._draw(M.armChromeCap, place(0.32, 0.955, gz, 1, 1, 1), {
      color: chromeCol, metallic: 0.94, roughness: 0.15
    });
    // Iconic Italian barista walnut brew paddle atop the extraction group!
    this._draw(M.cyl, place(gx, 1.01, gz, 0.12, 0.1, 0.12), {
      color: chromeCol, metallic: 0.95, roughness: 0.14
    });
    this._draw(M.cyl, place(gx, 1.07, gz + 0.16, 0.08, 0.34, 0.08, Math.PI / 2), {
      color: walnutCol, metallic: 0.2, roughness: 0.38
    });
    this._draw(M.cyl, place(0.32, 0.73, gz, 0.04, 1.2, 0.04, 0, 0, Math.PI / 2), {
      color: warmCol, emissive: [warmCol[0] * 0.4, warmCol[1] * 0.2, warmCol[2] * 0.05],
      metallic: 0.85, roughness: 0.2
    });

    // Chrome brew group + gleaming copper ring + portafilter + walnut handle
    this._draw(M.cyl, place(gx, 0.65 + hum, gz, 0.52, 0.18, 0.52), {
      color: chromeCol, metallic: 0.94, roughness: 0.14
    });
    this._draw(M.groupRing, place(gx, 0.57 + hum, gz, 1, 1, 1, Math.PI / 2), {
      color: warmCol, metallic: 0.92, roughness: 0.16
    });
    this._draw(M.cyl, place(gx, 0.52 + hum, gz, 0.46, 0.14, 0.46), {
      color: darkCol, metallic: 0.65, roughness: 0.24
    });
    // Walnut handle pointing slightly forward-left
    this._draw(M.cyl, place(gx - 0.16, 0.52 + hum, gz + 0.18, 0.085, 0.2, 0.085, 0.45, -0.68, Math.PI / 2), {
      color: chromeCol, metallic: 0.94, roughness: 0.14
    });
    this._draw(M.cyl, place(gx - 0.38, 0.52 + hum, gz + 0.44, 0.105, 0.5, 0.105, 0.45, -0.68, Math.PI / 2), {
      color: walnutCol, metallic: 0.16, roughness: 0.44, grain: 0.25
    });
    // Twin chrome spouts right over the glass center
    this._draw(M.cyl, place(gx - 0.095, 0.40 + hum, gz, 0.054, 0.14, 0.054), {
      color: chromeCol, metallic: 0.95, roughness: 0.14
    });
    this._draw(M.cyl, place(gx + 0.095, 0.40 + hum, gz, 0.054, 0.14, 0.054), {
      color: chromeCol, metallic: 0.95, roughness: 0.14
    });

    // ===== RIGHT SIDE (OUTSIDE): Designer Double-Wall Glass Mug on Walnut & Brass Coaster =====
    // Round walnut coaster + gleaming brass rim ring + 3 roasted 3D coffee beans!
    this._draw(M.cyl, place(gx, -1.03, gz, 1.24, 0.09, 1.24), {
      color: walnutCol, metallic: 0.15, roughness: 0.42, grain: 0.3
    });
    this._draw(M.coasterRim, place(gx, -0.99, gz, 1, 1, 1, Math.PI / 2), {
      color: warmCol, metallic: 0.9, roughness: 0.18
    });
    // Sculpted 3D roasted coffee beans resting beside the glass
    this._draw(M.sphere, place(0.14, -1.04, 0.66, 0.13, 0.08, 0.09, 0.2, 0.5, 0), {
      color: [0.22, 0.1, 0.04], metallic: 0.14, roughness: 0.32
    });
    this._draw(M.sphere, place(0.28, -1.04, 0.78, 0.12, 0.075, 0.085, -0.15, 1.1, 0.1), {
      color: [0.26, 0.12, 0.05], metallic: 0.14, roughness: 0.3
    });
    this._draw(M.sphere, place(0.06, -1.04, 0.82, 0.11, 0.07, 0.08, 0.1, -0.7, 0), {
      color: [0.19, 0.08, 0.03], metallic: 0.12, roughness: 0.34
    });

    // Vivid Dark Espresso & Thick Golden Crema inside the designer double-wall glass
    const pct = Math.max(0, Math.min(100, this._progress)) / 100;
    const glassFloorY = -0.82;
    const maxLiqH = 0.88 * this._maxFillRatio;
    const curLiqH = Math.max(0.001, maxLiqH * pct);
    const liqTopY = glassFloorY + curLiqH;

    if (pct > 0.01) {
      const topScale = 0.86 + 0.16 * pct;
      // Rich deep roasted dark espresso (high contrast against golden crema!)
      this._draw(M.liquid, place(gx, glassFloorY + curLiqH / 2, gz, topScale, curLiqH, topScale), {
        color: [0.11, 0.028, 0.005],
        emissive: [0.022, 0.005, 0.001],
        metallic: 0.04,
        roughness: 0.14
      });

      if (pct >= 0.08) {
        const cremaH = 0.125;
        this._draw(M.cyl, place(gx, liqTopY + cremaH * 0.35, gz, 0.88 * topScale, cremaH, 0.88 * topScale), {
          color: [0.88, 0.52, 0.16],
          emissive: [0.24, 0.11, 0.018],
          metallic: 0.04,
          roughness: 0.24
        });
      }

      if (this._hasMilkFoam && pct >= 0.55) {
        const foamH = 0.11;
        this._draw(M.cyl, place(gx, liqTopY + 0.125, gz, 0.89 * topScale, foamH, 0.89 * topScale), {
          color: milkCol,
          emissive: [0.16, 0.14, 0.11],
          metallic: 0.02,
          roughness: 0.65
        });
      }
    }

    // Dual golden-caramel pouring streams from overhanging arm into the outside glass
    if (isPouring) {
      const spoutY = 0.34;
      const streamBottomY = Math.max(glassFloorY, liqTopY);
      const streamH = Math.max(0.05, spoutY - streamBottomY);
      const streamMidY = streamBottomY + streamH / 2;
      const pulse = 1.0 + Math.sin(t * 18) * 0.12;
      this._draw(M.cyl, place(gx - 0.095, streamMidY, gz, 0.042 * pulse, streamH, 0.042 * pulse), {
        color: cremaCol, emissive: [0.46, 0.22, 0.04], metallic: 0.25, roughness: 0.15
      });
      this._draw(M.cyl, place(gx + 0.095, streamMidY, gz, 0.042 * pulse, streamH, 0.042 * pulse), {
        color: cremaCol, emissive: [0.46, 0.22, 0.04], metallic: 0.25, roughness: 0.15
      });
    }

    // Sculpted double-wall tulip crystal glass + bright refracted optical base + flared rim + sculpted handle
    gl.depthMask(false);
    this._draw(M.glassBase, place(gx, -0.91, gz, 1, 1, 1), {
      color: [0.96, 0.97, 0.99], metallic: 0.12, roughness: 0.04, alpha: 0.34, glass: true
    });
    this._draw(M.glassBaseRing, place(gx, -0.96, gz, 1, 1, 1, Math.PI / 2), {
      color: [1.0, 0.99, 0.96], metallic: 0.25, roughness: 0.04, alpha: 0.65, glass: true
    });
    // Suspended inner double-wall glass chamber
    this._draw(M.glassInner, place(gx, -0.39, gz, 1, 1, 1), {
      color: [0.97, 0.98, 1.0], metallic: 0.12, roughness: 0.04, alpha: 0.03, glass: true
    });
    // Outer curved tulip crystal glass wall
    this._draw(M.glassOuter, place(gx, -0.39, gz, 1, 1, 1), {
      color: [0.98, 0.99, 1.0], metallic: 0.18, roughness: 0.03, alpha: 0.04, glass: true
    });
    // Crisp polished flared crystal top rim
    this._draw(M.glassRim, place(gx, 0.19, gz, 1, 1, 1, Math.PI / 2), {
      color: [1.0, 1.0, 1.0], metallic: 0.25, roughness: 0.03, alpha: 0.72, glass: true
    });
    // Sculpted curved 3D crystal glass handle on the outer right
    this._draw(M.glassHandle, place(gx + 0.54, -0.34, gz, 1, 1, 1, 0, 0, -Math.PI / 2), {
      color: [0.98, 0.99, 1.0], metallic: 0.22, roughness: 0.03, alpha: 0.58, glass: true
    });

    // Soft rising 3D steam puffs floating freely above the glass when ready
    if (isReady && !reduceMotion) {
      for (let i = 0; i < 6; i++) {
        const life = ((t * 0.4 + i / 6) % 1);
        const sx = gx + Math.sin(t * 1.3 + i * 2.1) * 0.14;
        const sy = 0.26 + life * 0.72;
        const sz = gz + Math.cos(t * 1.1 + i) * 0.08;
        const size = 0.14 + life * 0.25;
        const alpha = Math.sin(life * Math.PI) * 0.24;
        this._draw(M.sphere, place(sx, sy, sz, size, size * 1.25, size), {
          color: [0.98, 0.95, 0.92],
          emissive: [0.22, 0.18, 0.15],
          metallic: 0, roughness: 1.0, alpha
        });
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
