import { readTokens } from "#src/lib/webgpu-knot";

const vertex = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const prelude = `#version 300 es
precision highp float;

uniform vec2 size;
uniform float time;
uniform vec2 pointer;
uniform vec3 tint;
uniform vec3 ground;
uniform vec3 bright;
uniform float stir;

out vec4 color;

const float TAU = 6.28318530718;

vec2 screen() {
  return (gl_FragCoord.xy - 0.5 * size) / size.y;
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 srgb(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 accent() {
  return srgb(tint) * vec3(0.84, 0.66, 1.08);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.03 + 11.7) * 0.3 + noise(p * 4.11 + 3.1) * 0.15;
}

float quiet(vec2 uv) {
  vec2 reach = vec2(min(0.62, 0.62 * size.x / size.y), 0.42);
  return mix(0.58, 1.0, smoothstep(0.15, 1.45, length(uv / reach)));
}

void emit(vec3 light) {
  vec3 base = srgb(ground);
  vec3 glow = 1.0 - exp(-light);
  vec3 result = base + glow * (1.0 - base);
  result += (hash(gl_FragCoord.xy + fract(time)) - 0.5) / 255.0;
  color = vec4(result, 1.0);
}
`;

const maxPixelRatio = 1.5;

export function mountShader(canvas: HTMLCanvasElement, body: string, accentToken: string): (() => void) | undefined {
  const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
  if (!gl) return undefined;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, prelude + body],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return undefined;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "Library shader failed to compile");
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  gl.useProgram(program);

  const locate = (uniform: string) => gl.getUniformLocation(program, uniform);
  const [tint, ground, bright] = readTokens(canvas, [accentToken, "--background", "--foreground"]);
  if (!tint || !ground || !bright) return undefined;
  gl.uniform3fv(locate("tint"), tint);
  gl.uniform3fv(locate("ground"), ground);
  gl.uniform3fv(locate("bright"), bright);
  const size = locate("size");
  const time = locate("time");
  const pointer = locate("pointer");
  const stir = locate("stir");
  let stirred = 0;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const eased = { x: 0.35, y: -0.3 };
  const target = { ...eased };
  let seconds = 8;
  let last = 0;
  let frame = 0;
  let visible = true;

  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(time, seconds);
    gl.uniform2f(pointer, eased.x, eased.y);
    gl.uniform1f(stir, stirred);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now: number) => {
    const step = last ? Math.min(now - last, 100) / 1000 : 0;
    last = now;
    seconds += step;
    stirred *= Math.exp(-step * 0.3);
    const ease = 1 - Math.exp(-step * 4);
    eased.x += (target.x - eased.x) * ease;
    eased.y += (target.y - eased.y) * ease;
    draw();
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && !reduced.matches) frame = requestAnimationFrame(tick);
    else draw();
  };

  const follow = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    target.x = (event.clientX - box.left - box.width / 2) / box.height;
    target.y = (box.height / 2 - (event.clientY - box.top)) / box.height;
    stirred = 1;
  };
  window.addEventListener("pointermove", follow, { passive: true });

  const resized = new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    draw();
  });
  resized.observe(canvas);

  const seen = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    sync();
  });
  seen.observe(canvas);
  reduced.addEventListener("change", sync);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", follow);
    reduced.removeEventListener("change", sync);
    resized.disconnect();
    seen.disconnect();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
