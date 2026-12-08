// One field of points for the whole page. In the hero the points build the
// Glintmail envelope and its golden star from glintmail-icon.png, floating free
// in space; on scroll they drift apart as dust; at the foot of the page some
// of them gather into a turning sphere.

// point kinds, passed per point in aKind
const BODY = 0;
const LINE = 1;
const STAR = 2;
const FLARE = 3;
const MOTE = 4;
const LOOSE = 5;

const VERT = `
precision highp float;
attribute vec3 aIcon;
attribute vec3 aDust;
attribute vec4 aSphere;
attribute vec4 aColor;
attribute vec4 aRand;
attribute float aKind;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec3 uIcon;
uniform vec3 uSphere;
uniform vec2 uStar;
uniform float uA;
uniform float uB;
uniform vec3 uPointer;
uniform vec2 uTilt;
uniform float uScroll;
uniform float uCell;
varying vec3 vColor;
varying float vAlpha;
varying float vSharp;
varying float vFlare;
varying float vSpin;

float ease(float t) { return t * t * (3.0 - 2.0 * t); }
float kindIs(float k) { return 1.0 - step(0.5, abs(aKind - k)); }

void main() {
  float body = kindIs(0.0);
  float line = kindIs(1.0);
  float star = kindIs(2.0);
  float flare = kindIs(3.0);
  float mote = kindIs(4.0);
  // a few body points are crystal sparkles rather than soft glow
  float spark = body * step(0.93, aRand.z);
  body -= spark;

  float stagger = 0.7;
  float a = ease(clamp(uA * (1.0 + stagger) - aRand.x * stagger, 0.0, 1.0));
  float b = ease(clamp(uB * (1.0 + stagger) - aRand.y * stagger, 0.0, 1.0)) * aSphere.w;

  // dust: slow drift, deeper points move more with the scroll
  vec2 span = uRes + 160.0;
  vec2 dust = aDust.xy * span;
  dust.y -= uScroll * (0.06 + aDust.z * 0.4) + uTime * (2.0 + 10.0 * aDust.z);
  dust += vec2(
    sin(uTime * (0.11 + aRand.z * 0.2) + aRand.x * 6.283),
    cos(uTime * (0.09 + aRand.w * 0.2) + aRand.y * 6.283)
  ) * (12.0 + 30.0 * aDust.z);
  dust = mod(dust, span) - 80.0;

  // icon: a rigid, flat sculpture. No per-point wobble, so every straight
  // edge stays straight; only the whole piece floats and turns.
  vec3 c = aIcon;

  // the star breathes around its own centre
  float pulse = 0.5 + 0.5 * sin(uTime * 1.6);
  c.xy = mix(c.xy, uStar + (c.xy - uStar) * (1.0 + 0.07 * pulse), star + flare);

  // motes leave the art and drift outward, fading in and out
  float cycle = fract(uTime * (0.035 + 0.05 * aRand.z) + aRand.w);
  float fade = sin(3.14159 * cycle);
  vec2 away = normalize(c.xy + (aRand.yz - 0.5) * 0.25 + 0.0001);
  c.xy += mote * (away * cycle * (0.08 + 0.22 * aRand.y)
    + vec2(sin(uTime * 0.7 + aRand.x * 30.0), cos(uTime * 0.6 + aRand.y * 30.0)) * 0.006);
  c.z += mote * (aRand.x - 0.5) * 0.3;

  // levitation: a slow, smooth rise and fall of the whole piece
  c.y += sin(uTime * 0.85) * 0.014;

  float cx = c.x * cos(uTilt.x) + c.z * sin(uTilt.x);
  float cz = -c.x * sin(uTilt.x) + c.z * cos(uTilt.x);
  float cy = c.y * cos(uTilt.y) - cz * sin(uTilt.y);
  cz = c.y * sin(uTilt.y) + cz * cos(uTilt.y);
  float persp = 1.0 / (1.0 - cz * 0.8);
  vec2 icon = uIcon.xy + vec2(cx, cy) * persp * uIcon.z;

  // sphere
  float ang = uTime * 0.32;
  vec3 s = aSphere.xyz;
  s.xz = vec2(s.x * cos(ang) + s.z * sin(ang), -s.x * sin(ang) + s.z * cos(ang));
  s.yz = vec2(s.y * cos(0.4) - s.z * sin(0.4), s.y * sin(0.4) + s.z * cos(0.4));
  vec2 sph = uSphere.xy + s.xy * uSphere.z * (1.0 + s.z * 0.14);

  vec2 pos = mix(dust, icon, a);
  pos = mix(pos, sph, b);

  // a sideways swing while a point is on its way
  vec2 way = icon - dust;
  vec2 side = vec2(-way.y, way.x) / (length(way) + 0.001);
  pos += side * sin(3.14159 * a) * (aRand.z - 0.5) * 260.0;

  // the pointer scatters and magnifies points; uPointer.z springs, so they snap back
  vec2 d = pos - uPointer.xy;
  float r = length(d);
  float reach = 108.0;
  float push = exp(-r * r / (reach * reach)) * uPointer.z * (1.0 - flare);
  pos += d / (r + 0.001) * push * (28.0 + 76.0 * aRand.w) * (0.35 + 0.65 * max(a, b));

  // a slow band of light that sweeps across the envelope now and then
  float sweep = fract(uTime / 7.0) * 2.6 - 1.0;
  float band = exp(-pow(aIcon.x * 0.8 + aIcon.y * 0.6 - sweep, 2.0) / 0.004);

  // highlights twinkle, each on its own beat
  float glint = pow(0.5 + 0.5 * sin(uTime * (1.1 + 2.3 * aRand.z) + aRand.y * 60.0), 6.0);

  float depth = s.z * 0.5 + 0.5;
  float iconSize = uCell * persp * (
    body * (2.1 + 0.4 * aRand.w) +
    spark * (0.9 + 0.5 * glint) +
    line * (1.05 + 0.25 * aRand.w + 0.6 * glint) +
    star * (1.3 + 0.7 * aRand.w) * (1.0 + 0.15 * pulse) +
    flare * (30.0 + 8.0 * pulse)
  ) + mote * (2.0 + 3.5 * aRand.w * aRand.w);
  float size = mix(1.0 + 2.4 * aDust.z * aDust.z, iconSize, a);
  size = mix(size, 1.4 + 1.8 * depth, b);
  size += push * 2.2;
  gl_PointSize = max(1.0, size * uDpr);

  vec3 tint = mix(vec3(0.30, 0.53, 1.0), vec3(0.84, 0.65, 0.48), step(0.5, aRand.z));
  vec3 dustColor = mix(vec3(0.95, 0.91, 0.84), tint, step(0.6, aRand.w));
  float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + aRand.x) + aRand.y * 30.0);
  float dustAlpha = pow(aRand.y, 6.0) * 0.62 * twinkle;

  vec3 iconColor = aColor.rgb + vec3(0.18, 0.28, 0.42) * band * (body + line)
    + vec3(0.24, 0.30, 0.40) * spark;
  float iconAlpha = aColor.a * (
    body * 0.55 * (1.0 + 0.8 * band) +
    spark * (0.5 + 1.2 * glint + band) +
    line * (0.62 + 0.38 * glint + 0.5 * band) +
    star * (0.85 + 0.15 * pulse) +
    flare * (0.7 + 0.3 * pulse) +
    mote * fade
  ) + push * 0.35;

  vColor = mix(dustColor, iconColor, a);
  vColor = mix(vColor, vec3(0.93, 0.89, 0.82), b);
  vAlpha = mix(dustAlpha, iconAlpha, a);
  vAlpha = mix(vAlpha, 0.25 + 0.75 * depth, b);
  vSharp = (line + star + spark) * a;
  vFlare = flare * a * (1.0 - b);
  vSpin = uTime * 0.12;

  vec2 clip = pos / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
varying float vSharp;
varying float vFlare;
varying float vSpin;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  // soft glowing grain, or a crisp bead for the highlight lines
  float soft = exp(-d * d * 13.0);
  float crisp = smoothstep(0.5, 0.18, d);
  float shape = mix(soft, crisp, vSharp);
  // the star's flare: a four-ray glint with a hot core
  vec2 q = mat2(cos(vSpin), -sin(vSpin), sin(vSpin), cos(vSpin)) * p;
  vec2 k = abs(q);
  float rays = exp(-k.x * 70.0) * exp(-k.y * 5.5) + exp(-k.y * 70.0) * exp(-k.x * 5.5);
  vec2 k2 = abs(mat2(0.7071, -0.7071, 0.7071, 0.7071) * q);
  rays += 0.35 * (exp(-k2.x * 90.0) * exp(-k2.y * 11.0) + exp(-k2.y * 90.0) * exp(-k2.x * 11.0));
  float flare = rays + exp(-d * d * 220.0) + 0.25 * exp(-d * d * 30.0);
  float alpha = vAlpha * mix(shape, flare * smoothstep(0.5, 0.42, d), vFlare);
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(vColor, alpha);
}
`;

const SOURCE = '/static/home/glintmail-icon.png';
const SPHERE_POINTS = 2600;
const LOOSE_POINTS = 5000;
const MOTES = 220;
// the art fills more of the box now that the tile around it is gone
const SCALE = 1.18;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function smooth(from: number, to: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// small seeded generator, so the dust looks the same on every visit
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d_2b_79_f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function readPixels(img: HTMLImageElement) {
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return { data: ctx.getImageData(0, 0, width, height).data, height, width };
}

// 5x5 box blur, run twice: close enough to a soft gaussian
function blur(src: Float32Array, width: number, height: number) {
  let from = src;
  for (let pass = 0; pass < 2; pass++) {
    const mid = new Float32Array(from.length);
    const to = new Float32Array(from.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -2; k <= 2; k++) {
          sum += from[y * width + Math.min(width - 1, Math.max(0, x + k))];
        }
        mid[y * width + x] = sum / 5;
      }
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -2; k <= 2; k++) {
          sum += mid[Math.min(height - 1, Math.max(0, y + k)) * width + x];
        }
        to[y * width + x] = sum / 5;
      }
    }
    from = to;
  }
  return from;
}

// Turns the icon into points: only the envelope and the golden star. The
// dark tile, its rounded outline and the notch beside the star are left
// out, so the art floats on the page's own sky.
function sampleIcon(data: Uint8ClampedArray, width: number, height: number) {
  const total = width * height;
  const solid = new Uint8Array(total);
  const peak = new Float32Array(total);
  const luma = new Float32Array(total);
  const kind = new Int8Array(total).fill(-1);
  const color = new Float32Array(total * 4);
  for (let i = 0; i < total; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    solid[i] = data[i * 4 + 3] > 220 ? 1 : 0;
    peak[i] = Math.max(r, g, b);
    luma[i] = 0.3 * r + 0.59 * g + 0.11 * b;
  }
  const neighbours = (i: number) => {
    const x = i % width;
    return [
      x > 0 ? i - 1 : -1,
      x < width - 1 ? i + 1 : -1,
      i - width,
      i + width,
    ].filter((j) => j >= 0 && j < total);
  };

  // flood in from the outside through dark pixels: whatever it reaches is
  // tile, whatever stays closed off by the envelope's bright edge is art
  const tile = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  for (let x = 0; x < width; x++) {
    for (const i of [x, (height - 1) * width + x]) {
      tile[i] = 1;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    for (const j of neighbours(queue[head++])) {
      if (!tile[j] && (!solid[j] || peak[j] < 0.56)) {
        tile[j] = 1;
        queue[tail++] = j;
      }
    }
  }

  // The star is gold, but its top needle fades to a warm near-white that a
  // plain gold test misses, which left the top tip shorter than the bottom.
  // Start from the clearly gold pixels and grow into the bright, warm (never
  // lavender) pixels touching them, so all four tips come out whole.
  const star = new Uint8Array(total);
  const grow: number[] = [];
  for (let i = 0; i < total; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    if (solid[i] && r > 0.45 && r > b + 0.15 && g > b) {
      star[i] = 1;
      grow.push(i);
    }
  }
  for (let n = 0; n < grow.length; n++) {
    for (const j of neighbours(grow[n])) {
      if (star[j] || !solid[j] || peak[j] < 0.55) continue;
      const r = data[j * 4];
      const g = data[j * 4 + 1];
      const b = data[j * 4 + 2];
      if (r >= b + 3 && g >= b) {
        star[j] = 1;
        grow.push(j);
      }
    }
  }
  const isStar = (i: number) => star[i] === 1;

  // the envelope is the largest closed-off region; this drops the thin
  // slivers of the tile's rim that also escape the flood
  const seen = new Uint8Array(total);
  let envelope: number[] = [];
  for (let i = 0; i < total; i++) {
    if (seen[i] || tile[i] || !solid[i] || isStar(i)) continue;
    const part: number[] = [i];
    seen[i] = 1;
    for (let n = 0; n < part.length; n++) {
      for (const j of neighbours(part[n])) {
        if (!seen[j] && !tile[j] && solid[j] && !isStar(j)) {
          seen[j] = 1;
          part.push(j);
        }
      }
    }
    if (part.length > envelope.length) envelope = part;
  }
  const inside = new Uint8Array(total);
  for (const i of envelope) inside[i] = 1;

  const soft = blur(luma, width, height);
  const set = (
    i: number,
    k: number,
    r: number,
    g: number,
    b: number,
    a: number,
  ) => {
    kind[i] = k;
    color[i * 4] = Math.min(1, Math.max(0, r));
    color[i * 4 + 1] = Math.min(1, Math.max(0, g));
    color[i * 4 + 2] = Math.min(1, Math.max(0, b));
    color[i * 4 + 3] = a;
  };

  for (let i = 0; i < total; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    if (isStar(i)) {
      // warm gold, a touch hotter towards the centre
      const heat = smooth(0.7, 1, peak[i]);
      set(i, STAR, 1, 0.7 + 0.18 * heat, 0.28 + 0.3 * heat, 0.5);
      continue;
    }
    if (!inside[i]) continue;
    const x = i % width;
    let rim = false;
    for (let dy = -1; dy <= 1 && !rim; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const j = i + dy * width + dx;
        if (
          x + dx < 0 ||
          x + dx >= width ||
          j < 0 ||
          j >= total ||
          !inside[j]
        ) {
          rim = true;
          break;
        }
      }
    }
    const crease = luma[i] - soft[i] > 0.018;
    if (rim || crease) {
      // the rounded rim and the flap's V fold: bright, crisp, lavender-white
      const lift = rim ? 0 : smooth(0.018, 0.07, luma[i] - soft[i]);
      set(
        i,
        LINE,
        0.78 + 0.12 * lift,
        0.74 + 0.14 * lift,
        1,
        rim ? 0.45 : 0.42 + 0.35 * lift,
      );
      continue;
    }
    // the body: lavender at the top fading to deep violet, richer than the
    // flat source so it glows when the points pile up
    const y = (i - x) / width / height;
    const deep = smooth(0.3, 0.8, y);
    set(
      i,
      BODY,
      r * 1.05 + 0.06 - deep * 0.08,
      g * 0.95 + 0.04 - deep * 0.1,
      b * 1.05 + 0.08,
      0.3 + 0.16 * smooth(0.45, 0.9, peak[i]),
    );
  }
  return { color, kind };
}

export function startParticles(canvas: HTMLCanvasElement) {
  const root = document.documentElement;
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  if (!gl) {
    root.classList.add('no-webgl');
    return;
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hover = window.matchMedia('(hover: hover)').matches;
  let dead = false;
  let raf = 0;

  const pointer = { on: 0, x: -9999, y: -9999 };
  const onMove = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.on = 1;
  };
  const onLeave = () => {
    pointer.on = 0;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onLeave, { passive: true });
  window.addEventListener('pointercancel', onLeave, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);

  const start = (img: HTMLImageElement) => {
    const { data, height, width } = readPixels(img);
    const random = seeded(7);
    const small = window.innerWidth < 720;
    const look = sampleIcon(data, width, height);

    // centre the art itself, not the old tile, in the box
    let minX = width;
    let maxX = 0;
    let minY = height;
    let maxY = 0;
    let starX = 0;
    let starY = 0;
    let starCount = 0;
    const picked: number[] = [];
    for (let i = 0; i < width * height; i++) {
      const k = look.kind[i];
      if (k < 0) continue;
      const px = i % width;
      const py = (i - px) / width;
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);
      if (k === STAR) {
        starX += px;
        starY += py;
        starCount++;
      }
      // the body thins out on small screens; the lines and star never do
      if (!small || k !== BODY || random() < 0.5) picked.push(i);
    }
    const midX = (minX + maxX + 1) / 2;
    const midY = (minY + maxY + 1) / 2;
    const place = (px: number, py: number) => [
      ((px - midX) / width) * SCALE,
      ((py - midY) / width) * SCALE,
    ];
    const [starU, starV] = place(
      starX / Math.max(1, starCount) + 0.5,
      starY / Math.max(1, starCount) + 0.5,
    );

    const art = picked.length;
    const motes = small ? MOTES / 2 : MOTES;
    const formed = art + 1 + motes;
    const count = formed + (small ? LOOSE_POINTS / 2 : LOOSE_POINTS);
    const icon = new Float32Array(count * 3);
    const dust = new Float32Array(count * 3);
    const sphere = new Float32Array(count * 4);
    const color = new Float32Array(count * 4);
    const rand = new Float32Array(count * 4);
    const kinds = new Float32Array(count);
    const sphereShare = SPHERE_POINTS / art;
    const depth = [0, 0.012, 0.09];

    for (let n = 0; n < count; n++) {
      dust[n * 3] = random();
      dust[n * 3 + 1] = random();
      dust[n * 3 + 2] = random();
      for (let k = 0; k < 4; k++) rand[n * 4 + k] = random();
      if (n >= formed) {
        // loose dust: it never joins the icon, so the page is never empty
        kinds[n] = LOOSE;
        rand[n * 4] = 9;
        rand[n * 4 + 1] = 0.55 + rand[n * 4 + 1] * 0.45;
        continue;
      }
      if (n === art) {
        // one large glint laid over the star, a little in front of it
        kinds[n] = FLARE;
        icon[n * 3] = starU;
        icon[n * 3 + 1] = starV;
        icon[n * 3 + 2] = depth[STAR] + 0.01;
        color.set([1, 0.9, 0.66, 0.9], n * 4);
        continue;
      }
      if (n > art) {
        // stardust motes: each starts on the art and drifts away from it
        const i = picked[Math.floor(random() * art)];
        const px = i % width;
        const [x, y] = place(px, (i - px) / width);
        const gold = look.kind[i] === STAR || random() < 0.28;
        kinds[n] = MOTE;
        icon[n * 3] = x;
        icon[n * 3 + 1] = y;
        color.set(gold ? [1, 0.82, 0.5, 1] : [0.8, 0.74, 1, 0.85], n * 4);
        continue;
      }
      const i = picked[n];
      const k = look.kind[i];
      const px = i % width;
      const [x, y] = place(px + random(), (i - px) / width + random());
      kinds[n] = k;
      icon[n * 3] = x;
      icon[n * 3 + 1] = y;
      icon[n * 3 + 2] = depth[k];
      for (let c = 0; c < 4; c++) color[n * 4 + c] = look.color[i * 4 + c];
      if (random() < sphereShare) {
        const z = random() * 2 - 1;
        const turn = random() * Math.PI * 2;
        const ring = Math.sqrt(1 - z * z);
        sphere[n * 4] = ring * Math.cos(turn);
        sphere[n * 4 + 1] = z;
        sphere[n * 4 + 2] = ring * Math.sin(turn);
        sphere[n * 4 + 3] = 1;
      }
    }

    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      root.classList.add('no-webgl');
      return;
    }
    gl.useProgram(program);

    const attribute = (name: string, array: Float32Array, size: number) => {
      const at = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    };
    attribute('aIcon', icon, 3);
    attribute('aDust', dust, 3);
    attribute('aSphere', sphere, 4);
    attribute('aColor', color, 4);
    attribute('aRand', rand, 4);
    attribute('aKind', kinds, 1);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const u = {
      a: uniform('uA'),
      b: uniform('uB'),
      cell: uniform('uCell'),
      dpr: uniform('uDpr'),
      icon: uniform('uIcon'),
      pointer: uniform('uPointer'),
      res: uniform('uRes'),
      scroll: uniform('uScroll'),
      sphere: uniform('uSphere'),
      star: uniform('uStar'),
      tilt: uniform('uTilt'),
      time: uniform('uTime'),
    };
    gl.uniform2f(u.star, starU, starV);

    // additive light: where points pile up they glow instead of going flat
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.clearColor(15 / 255, 13 / 255, 11 / 255, 1);

    const iconBox = document.querySelector<HTMLElement>('[data-icon]');
    const sphereBox = document.querySelector<HTMLElement>('[data-sphere]');
    const now = { a: reduce ? 1 : 0, b: 0, tiltX: 0, tiltY: 0 };
    // the pointer's hole follows on a loose spring, so scattered points
    // overshoot a little and settle back with some bounce
    const at = { on: 0, vOn: 0, vx: 0, vy: 0, x: -9999, y: -9999 };
    let last = performance.now();
    const began = last;
    root.classList.add('fx-ready');

    const frame = (time: number) => {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      const seconds = reduce ? 0 : (time - began) / 1000;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (
        canvas.width !== Math.round(w * dpr) ||
        canvas.height !== Math.round(h * dpr)
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }

      const view = window.innerHeight;
      const scroll = window.scrollY;
      const iconRect = iconBox?.getBoundingClientRect();
      const sphereRect = sphereBox?.getBoundingClientRect();
      const wantA = 1 - smooth(0.08, 0.7, scroll / view);
      const wantB = sphereRect
        ? smooth(
            0.15,
            0.8,
            (view - sphereRect.top) / (sphereRect.height + view * 0.2),
          )
        : 0;
      const follow = reduce ? 1 : 1 - Math.exp(-dt * 2.4);
      now.a += (wantA - now.a) * follow;
      now.b += (wantB - now.b) * follow;

      if (at.x < -5000 || reduce) {
        at.x = pointer.x;
        at.y = pointer.y;
      } else {
        at.vx += ((pointer.x - at.x) * 140 - at.vx * 15) * dt;
        at.vy += ((pointer.y - at.y) * 140 - at.vy * 15) * dt;
        at.x += at.vx * dt;
        at.y += at.vy * dt;
      }
      const wantOn = reduce ? 0 : pointer.on;
      at.vOn += ((wantOn - at.on) * 70 - at.vOn * 7) * dt;
      at.on = Math.min(1.4, Math.max(-0.3, at.on + at.vOn * dt));

      // a 3D lean towards the pointer, over a slow idle sway
      const sway = reduce ? 0 : 1;
      const leanX = hover && pointer.x >= 0 ? (pointer.x / w - 0.5) * 0.65 : 0;
      const leanY = hover && pointer.y >= 0 ? (pointer.y / h - 0.5) * -0.38 : 0;
      const settle = 1 - Math.exp(-dt * 2.6);
      now.tiltX += ((reduce ? 0 : leanX) - now.tiltX) * settle;
      now.tiltY += ((reduce ? 0 : leanY) - now.tiltY) * settle;
      const tiltX =
        now.tiltX + sway * Math.sin(seconds * 0.37) * (hover ? 0.07 : 0.16);
      const tiltY =
        now.tiltY + sway * Math.cos(seconds * 0.29) * (hover ? 0.05 : 0.08);

      gl.uniform2f(u.res, w, h);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform1f(u.time, seconds);
      gl.uniform1f(u.a, now.a);
      gl.uniform1f(u.b, now.b);
      gl.uniform1f(u.scroll, scroll);
      gl.uniform2f(u.tilt, tiltX, tiltY);
      gl.uniform3f(u.pointer, at.x, at.y, at.on);
      if (iconRect) {
        gl.uniform3f(
          u.icon,
          iconRect.left + iconRect.width / 2,
          iconRect.top + iconRect.height / 2,
          iconRect.width,
        );
        gl.uniform1f(
          u.cell,
          (iconRect.width / width) * SCALE * (small ? 1.4 : 1),
        );
      }
      if (sphereRect) {
        gl.uniform3f(
          u.sphere,
          sphereRect.left + sphereRect.width / 2,
          sphereRect.top + sphereRect.height / 2,
          sphereRect.width / 2,
        );
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    };
    raf = requestAnimationFrame(frame);
  };

  const img = new Image();
  img.addEventListener('load', () => {
    if (!dead) start(img);
  });
  img.addEventListener('error', () => root.classList.add('no-webgl'));
  img.src = SOURCE;

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onLeave);
    window.removeEventListener('pointercancel', onLeave);
    document.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };
}
