const vertexSource = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragmentSource = `#version 300 es
precision highp float;

uniform vec2 size;
uniform float time;
uniform vec3 tint;
uniform vec3 bright;
uniform vec3 shade;
uniform float night;

out vec4 color;

const float ring = 1.0;
const float spread = 0.37;
const float tube = 0.225;
const float bound = 1.62;
const float focal = 2.5;
const float distanceToCamera = 4.6;

mat2 turn(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, s, -s, c);
}

mat3 pose;

float knot(vec3 p) {
  float angle = atan(p.y, p.x);
  vec2 q = vec2(length(p.xy) - ring, p.z);
  q = turn(-1.5 * angle) * q;
  q.x = abs(q.x) - spread;
  return length(q) - tube;
}

float scene(vec3 p) {
  return knot(pose * p);
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0018;
  return normalize(
    e.xyy * scene(p + e.xyy) + e.yyx * scene(p + e.yyx) +
    e.yxy * scene(p + e.yxy) + e.xxx * scene(p + e.xxx));
}

float shadowToward(vec3 p, vec3 light) {
  float lit = 1.0;
  float t = 0.06;
  for (int i = 0; i < 44; i++) {
    float d = scene(p + light * t);
    lit = min(lit, 7.0 * d / t);
    t += clamp(d * 0.6, 0.02, 0.16);
    if (lit < 0.0 || t > 2.6) break;
  }
  lit = clamp(lit, 0.0, 1.0);
  return lit * lit * (3.0 - 2.0 * lit);
}

float occlusion(vec3 p, vec3 n) {
  float sum = 0.0;
  float weight = 1.0;
  for (int i = 1; i <= 5; i++) {
    float h = 0.07 * float(i);
    sum += (h - scene(p + n * h)) * weight;
    weight *= 0.72;
  }
  return clamp(1.0 - 2.1 * sum, 0.0, 1.0);
}

float softbox(vec3 r, vec3 toward, vec2 extent, float blur) {
  vec3 side = normalize(cross(toward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(side, toward);
  vec2 q = vec2(dot(r, side), dot(r, up));
  vec2 d = abs(q) - extent;
  float edge = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  return smoothstep(blur, -blur, edge) * step(0.0, dot(r, toward));
}

vec3 surface(vec3 p, vec3 view) {
  vec3 n = normalAt(p);
  vec3 r = reflect(view, n);
  vec3 key = normalize(vec3(-0.55, 0.72, 0.62));
  vec3 back = normalize(vec3(0.85, -0.25, -0.45));
  float ao = occlusion(p, n);
  float lit = shadowToward(p, key);
  float diffuse = max(dot(n, key), 0.0);
  float wrap = clamp(dot(n, key) * 0.5 + 0.5, 0.0, 1.0);
  float facing = clamp(dot(n, -view), 0.0, 1.0);
  float fresnel = pow(1.0 - facing, 3.0);

  vec3 deep = tint * tint * 0.55;
  vec3 airy = mix(tint, bright, 0.42);
  vec3 body = mix(deep, tint, smoothstep(0.05, 0.85, wrap * mix(0.45, 1.0, lit)));
  body = mix(body, airy, pow(diffuse, 3.0) * lit * 0.7);
  body *= mix(0.22, 1.0, ao);

  float panels =
    softbox(r, normalize(vec3(-0.5, 0.75, 0.45)), vec2(0.42, 0.1), 0.09) * 0.95 +
    softbox(r, normalize(vec3(0.9, 0.15, 0.4)), vec2(0.04, 0.55), 0.07) * 0.55 +
    softbox(r, normalize(vec3(-0.95, -0.2, 0.1)), vec2(0.1, 0.5), 0.2) * 0.25;
  float glint = pow(max(dot(r, key), 0.0), 90.0) * lit;

  vec3 col = body;
  col += bright * (panels * mix(0.35, 1.0, lit) * ao * (0.45 + 0.55 * fresnel) + glint * 0.9);
  col += mix(tint, bright, 0.35) * pow(max(dot(n, back), 0.0), 1.5) * 0.7 * ao;
  col = mix(col, airy, fresnel * ao * mix(0.3, 0.65, night));

  float depth = smoothstep(-1.1, 1.0, p.z);
  col *= mix(mix(0.72, 0.42, night), 1.06, depth);
  return col;
}

vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  float unit = min(size.x, size.y * 1.05);
  vec2 uv = (gl_FragCoord.xy * 2.0 - size) / unit;

  float tilt = -0.72 + 0.14 * sin(time * 0.31);
  float yaw = 0.3 * sin(time * 0.23 + 1.2);
  mat3 pitch = mat3(1.0, 0.0, 0.0, 0.0, cos(tilt), sin(tilt), 0.0, -sin(tilt), cos(tilt));
  mat3 swing = mat3(cos(yaw), 0.0, -sin(yaw), 0.0, 1.0, 0.0, sin(yaw), 0.0, cos(yaw));
  float spin = time * 0.26 + 0.55;
  mat3 roll = mat3(cos(spin), sin(spin), 0.0, -sin(spin), cos(spin), 0.0, 0.0, 0.0, 1.0);
  pose = roll * pitch * swing;

  vec3 origin = vec3(0.0, 0.0, distanceToCamera);
  vec3 ray = normalize(vec3(uv, -focal));
  float pixel = 2.0 / (unit * focal);

  vec4 ground = vec4(0.0);
  vec2 foot = (uv - vec2(0.0, -0.86)) / vec2(0.82, 0.13);
  float fall = exp(-dot(foot, foot) * 1.6) * mix(0.2, 0.0, night);
  ground = vec4(encode(mix(shade, tint, 0.55)) * fall, fall);

  float along = -dot(origin, ray);
  float miss = dot(origin, origin) - along * along;
  float coverage = 0.0;
  float hit = 0.0;
  if (miss < bound * bound) {
    float half_ = sqrt(bound * bound - miss);
    float t = along - half_;
    float far = along + half_;
    float closest = 1e3;
    for (int i = 0; i < 120; i++) {
      float d = scene(origin + ray * t);
      float ratio = d / (pixel * t);
      if (ratio < closest) {
        closest = ratio;
        hit = t;
      }
      if (ratio < 0.15) break;
      t += d * 0.6;
      if (t > far) break;
    }
    coverage = 1.0 - smoothstep(0.15, 1.1, closest);
  }

  if (coverage > 0.0) {
    vec3 col = encode(surface(origin + ray * hit, ray));
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    col += grain / 255.0;
    color = vec4(col * coverage, coverage) + ground * (1.0 - coverage);
  } else {
    color = ground;
  }
}`;

type Rgb = [number, number, number];

const maxPixelRatio = 2;
const minFrameMs = 1000 / 65;
const stillSeconds = 0;

function linear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance([r, g, b]: Rgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function readTokens(canvas: HTMLCanvasElement, names: readonly string[]): Rgb[] {
  const scratch = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  return names.map((name) => {
    canvas.style.color = `var(${name})`;
    const value = getComputedStyle(canvas).color;
    canvas.style.color = "";
    if (!scratch) return [0, 0, 0];
    scratch.clearRect(0, 0, 1, 1);
    scratch.fillStyle = value;
    scratch.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = scratch.getImageData(0, 0, 1, 1).data;
    return [linear(r), linear(g), linear(b)];
  });
}

function buildProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const;
  for (const [type, source] of shaders) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export function mountWebgpuKnot(root: HTMLElement): () => void {
  const canvas = root.querySelector("canvas");
  const gl = canvas?.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
  if (!canvas || !gl) return () => {};

  const tile = root.closest<HTMLElement>("[data-tile]") ?? root;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let program: WebGLProgram | null = null;
  let uniforms: Record<"size" | "time" | "tint" | "bright" | "shade" | "night", WebGLUniformLocation | null>;
  let frame = 0;
  let last = 0;
  let seconds = stillSeconds;

  const paint = () => {
    const [primary, background, foreground] = readTokens(canvas, ["--primary", "--background", "--foreground"]);
    if (!program || !primary || !background || !foreground) return;
    const night = luminance(background) < luminance(foreground);
    gl.uniform3fv(uniforms.tint, primary);
    gl.uniform3fv(uniforms.bright, night ? foreground : background);
    gl.uniform3fv(uniforms.shade, night ? background : foreground);
    gl.uniform1f(uniforms.night, night ? 1 : 0);
  };

  const draw = () => {
    if (!program || !canvas.width || !canvas.height) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    root.toggleAttribute("data-live", true);
  };

  const moving = () => !reduced.matches && !tile.hasAttribute("data-paused");

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (last && now - last < minFrameMs) return;
    seconds += last ? Math.min(now - last, 100) / 1000 : 0;
    last = now;
    draw();
  };

  const sync = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (reduced.matches) seconds = stillSeconds;
    if (tile.hasAttribute("data-paused")) return;
    if (moving()) frame = requestAnimationFrame(tick);
    else draw();
  };

  const setup = () => {
    program = buildProgram(gl);
    if (!program) return;
    gl.useProgram(program);
    const locate = (name: string) => gl.getUniformLocation(program as WebGLProgram, name);
    uniforms = {
      size: locate("size"),
      time: locate("time"),
      tint: locate("tint"),
      bright: locate("bright"),
      shade: locate("shade"),
      night: locate("night"),
    };
    paint();
    sync();
  };

  const resize = new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    if (!tile.hasAttribute("data-paused")) draw();
  });
  const theme = new MutationObserver(() => {
    paint();
    if (!tile.hasAttribute("data-paused")) draw();
  });
  const visibility = new MutationObserver(sync);
  const lost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    program = null;
    root.removeAttribute("data-live");
  };

  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", setup);
  reduced.addEventListener("change", sync);
  setup();
  resize.observe(canvas);
  theme.observe(document.documentElement, { attributes: true });
  visibility.observe(tile, { attributeFilter: ["data-paused"] });

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    theme.disconnect();
    visibility.disconnect();
    reduced.removeEventListener("change", sync);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", setup);
    gl.deleteProgram(program);
    program = null;
    root.removeAttribute("data-live");
  };
}
