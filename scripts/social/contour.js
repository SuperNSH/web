const VERTEX = "attribute vec2 corner; void main() { gl_Position = vec4(corner, 0.0, 1.0); }";
const FRAGMENT = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 res;
uniform float time;
uniform vec3 base;
uniform vec3 hot;
uniform vec3 pointer;
uniform float scale;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}

void main() {
  vec2 p = gl_FragCoord.xy / scale;
  vec2 m = pointer.xy * res / scale;
  float near = pointer.z * exp(-dot(p - m, p - m) * 9.0);
  float level = (fbm(p * 1.6 + vec2(time * 0.04, -time * 0.025)) + near * 0.22) * 17.0;
  float dist = abs(fract(level)-0.5)/max(length(vec2(dFdx(level),dFdy(level))),0.00001);
  float major = step(mod(floor(level), 4.0), 0.5);
  float line = 1.0-smoothstep(0.0,1.0,dist - mix(1.95,3.3,major)); float alpha=line*mix(0.27,0.46,major) ;
  vec3 color = mix(base, hot, clamp(major * 0.5 + near, 0.0, 1.0));
  gl_FragColor = vec4(color * alpha, alpha);
}
`;
/** @type {(gl: WebGLRenderingContext) => WebGLProgram | null} */
const link = (gl) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
};
/** @type {(gl: WebGLRenderingContext) => Record<"res" | "time" | "base" | "hot" | "pointer" | "scale", WebGLUniformLocation | null> | null} */
const prepare = (gl) => {
  const program = link(gl);
  if (!program) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  /** @type {(name: string) => WebGLUniformLocation | null} */
  const at = (name) => gl.getUniformLocation(program, name);
  return {
    res: at("res"),
    time: at("time"),
    base: at("base"),
    hot: at("hot"),
    pointer: at("pointer"),
    scale: at("scale"),
  };
};
/** @type {(options: { width: number, time: number, scale: number, base: number[], hot: number[] }) => string} */
const paint = ({ width, time, scale, base, hot }) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 1024;
  const gl = canvas.getContext("webgl", { alpha: false, preserveDrawingBuffer: true });
  if (!gl?.getExtension("OES_standard_derivatives")) throw new Error("WebGL derivatives unavailable");
  const u = prepare(gl);
  if (!u) throw new Error("Contour shader failed to compile");
  gl.uniform2f(u.res, width, 1024);
  gl.uniform1f(u.time, time);
  gl.uniform1f(u.scale, scale);
  gl.uniform3fv(u.base, base);
  gl.uniform3fv(u.hot, hot);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const data = canvas.toDataURL();
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return data;
};
Object.assign(window, { paint });
