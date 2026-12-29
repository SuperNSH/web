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
  return pow(max(c, 0.0), vec3(1.0 / 2.2));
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

const shells = `
float hexagon(vec2 p) {
  p = abs(p);
  return max(p.y * 0.866 + p.x * 0.5, p.x);
}

void main() {
  vec2 uv = screen();
  vec3 purple = accent();
  vec3 white = srgb(bright);
  float pixel = 1.0 / size.y;
  vec3 light = vec3(0.0);
  const float count = 11.0;
  float travel = time * 0.34;

  for (float i = 0.0; i < count; i++) {
    float cycle = (travel + i) / count;
    float near = fract(cycle);
    float id = floor(cycle) * count + i;
    float radius = 0.09 * exp(near * 3.1);
    float turn = 0.22 * sin(time * 0.19 + near * 4.0) + near * 0.5;
    vec2 centre = pointer * 0.09 * (1.0 - near);
    vec2 p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (uv - centre);
    float edge = hexagon(p) - radius;
    float fade = smoothstep(0.0, 0.18, near) * (1.0 - smoothstep(0.78, 1.0, near));
    float width = pixel * (0.8 + 2.4 * near);
    float line = width / (abs(edge) + width);
    float angle = atan(p.y, p.x) / TAU + 0.5;
    float way = hash(vec2(id, 3.0)) > 0.5 ? 1.0 : -1.0;
    float head = hash(vec2(id, 1.0)) + way * time * (0.1 + 0.16 * hash(vec2(id, 2.0)));
    float lag = fract((head - angle) * way);
    float tail = exp(-lag * 7.0) * smoothstep(0.0, 0.025, lag);
    float side = floor(fract(angle + 0.0833) * 6.0);
    float lit = step(0.78, hash(vec2(id, side + 11.0)));
    float panel = lit * (1.0 - smoothstep(-0.004, 0.0, edge)) * exp(edge * 26.0);

    light += fade * line * line * purple * 1.7;
    light += fade * exp(-abs(edge) * 34.0) * purple * 0.12;
    light += fade * (line * line * 3.6 + exp(-abs(edge) * 55.0) * 0.6) * tail * mix(purple, white, tail * tail);
    light += fade * panel * purple * (0.28 + 0.14 * sin(time * 1.3 + id));
  }

  light += purple * 0.16 * exp(-length(uv - pointer * 0.09) * 3.4);
  emit(light * quiet(uv));
}
`;

const signals = `
const float pitch = 0.048;

void main() {
  vec2 uv = screen();
  vec3 purple = accent();
  vec3 white = srgb(bright);
  float pixel = 1.0 / size.y;
  float half_ = 0.5 * size.x / size.y;
  float side = uv.x < 0.0 ? -1.0 : 1.0;
  float out_ = abs(uv.x);
  float row = floor(uv.y / pitch);

  vec2 deep = uv - pointer * 0.03;
  vec2 dots = abs(fract(deep / pitch + 0.5) - 0.5) * pitch;
  vec3 light = (1.0 - smoothstep(0.5 * pixel, 1.7 * pixel, length(dots))) * purple * 0.22;
  float shelf = floor(deep.y / 0.024);
  float stretch = floor(deep.x / 0.21 + hash(vec2(shelf, 3.0)));
  float buried = step(0.74, hash(vec2(stretch, shelf)));
  float hair = abs(fract(deep.y / 0.024) - 0.5) * 0.024;
  light += buried * (1.0 - smoothstep(0.3 * pixel, 1.3 * pixel, hair)) * purple * 0.13;

  for (float j = -3.0; j <= 3.0; j++) {
    float index = row + j;
    vec2 key = vec2(index, side);
    if (hash(key + 7.0) < 0.18) continue;
    float base = (index + 0.5) * pitch;
    float bank = floor(abs(base) / (pitch * 3.0));
    float jog = sign(base) * pitch * min(bank, 2.0);
    float bend = half_ * (0.72 - 0.11 * min(bank, 3.0) + 0.09 * hash(vec2(bank, side)));
    bend -= mod(abs(index), 3.0) * pitch * 0.414;
    bool crowded = base > -0.24 && base < 0.2;
    float stop = crowded
      ? half_ * (0.58 + 0.24 * hash(key + 2.0))
      : half_ * (0.05 + 0.48 * hash(key + 2.0));
    float lane = base + sign(jog) * clamp(out_ - bend, 0.0, abs(jog));
    float seat = base + sign(jog) * clamp(stop - bend, 0.0, abs(jog));
    float across = abs(uv.y - lane);
    float along = step(stop, out_);
    float wire = (1.0 - smoothstep(0.4 * pixel, 1.7 * pixel, across)) * along;
    float halo = exp(-across * 170.0) * along;

    float speed = 0.13 + 0.2 * hash(key + 5.0);
    float run = time * speed + hash(key + 6.0);
    float fired = step(0.34, hash(key + floor(run) * 13.0));
    float phase = fract(run);
    float travelling = fired * step(phase, 0.8);
    float head = mix(half_ + 0.1, stop, smoothstep(0.0, 0.8, phase));
    float behind = out_ - head;
    float trail = smoothstep(-0.012, 0.004, behind) * exp(-max(behind, 0.0) * 6.0) * travelling;
    float spark = exp(-length(vec2(behind, uv.y - lane)) * 230.0) * travelling;

    vec2 pad = vec2(out_ - stop, uv.y - seat);
    bool chip = hash(key + 8.0) > 0.62;
    float shape = chip ? max(abs(pad.x), abs(pad.y)) - 0.0062 : length(pad) - 0.0072;
    float outline = 1.0 - smoothstep(0.6 * pixel, 1.9 * pixel, abs(shape));
    float core = chip ? 1.0 - smoothstep(-pixel, pixel, shape) : 1.0 - smoothstep(-pixel, pixel, shape + 0.0046);
    float since = max(phase - 0.8, 0.0);
    float arrived = fired * step(0.8, phase) * exp(-since * 14.0);
    float ripple = 1.0 - smoothstep(0.5 * pixel, 2.0 * pixel, abs(length(pad) - 0.008 - since * 0.24));
    float near = exp(-length(uv - pointer) * 6.5);

    light += wire * purple * (0.4 + 0.9 * near);
    light += (wire * 2.4 + halo * 0.35) * trail * mix(purple, white, trail * trail);
    light += spark * mix(purple, white, 0.6) * 0.95 * along;
    light += outline * purple * (0.75 + near);
    light += core * mix(purple, white, arrived) * (0.45 + near + arrived * 1.3);
    light += ripple * fired * step(0.8, phase) * (1.0 - since * 5.0) * purple * 1.1;
    light += exp(-max(shape, 0.0) * 80.0) * arrived * purple * 0.7;
  }

  emit(light * quiet(uv));
}
`;

const swell = `
const float horizon = 0.04;
const float eye = 0.42;
const float spacing = 0.085;

float surface(vec2 at) {
  float h = sin(at.x * 2.1 + time * 0.9) * 0.046;
  h += sin(at.y * 3.3 - time * 1.25 + at.x * 1.1) * 0.04;
  h += sin((at.x - at.y) * 4.7 + time * 0.63) * 0.024;
  vec2 touch = vec2(pointer.x, max(horizon - pointer.y, 0.06));
  vec2 point = vec2(touch.x * eye / touch.y, eye / touch.y);
  float away = length(at - point);
  h += sin(away * 17.0 - time * 5.0) * exp(-away * 2.6) * 0.075;
  return h;
}

void main() {
  vec2 uv = screen();
  vec3 purple = accent();
  vec3 white = srgb(bright);
  float pixel = 1.0 / size.y;
  vec3 light = vec3(0.0);

  for (float i = 0.0; i < 54.0; i++) {
    float depth = 0.42 * pow(1.062, i);
    float flat_ = horizon - eye / depth;
    if (abs(uv.y - flat_) > 0.17 / depth + 0.01) continue;
    float column = floor(uv.x * depth / spacing + 0.5) * spacing;
    float h = surface(vec2(column, depth));
    vec2 dot_ = vec2(column / depth, flat_ + h / depth);
    float half_ = 0.0075 / depth;
    float box = max(abs(uv.x - dot_.x), abs(uv.y - dot_.y)) - half_;
    float cover = 1.0 - smoothstep(-pixel, pixel, box);
    float crest = smoothstep(0.01, 0.085, h);
    float fog = exp(-depth * 0.17);
    light += cover * mix(purple * 1.5, white, crest * crest) * fog * (0.85 + 1.5 * crest);
    light += exp(-max(box, 0.0) * depth * 210.0) * crest * purple * fog * 0.16;
  }

  float above = uv.y - horizon + 0.035;
  light += purple * exp(-abs(above) * 26.0) * 0.3 * exp(-uv.x * uv.x * 2.2);
  light += purple * exp(-max(above, 0.0) * 5.5) * 0.09;
  emit(light * quiet(uv));
}
`;

const silk = `

void main() {
  vec2 uv = screen();
  vec3 purple = accent();
  vec3 white = srgb(bright);
  vec3 deep = purple * vec3(0.55, 0.4, 0.95);
  float pixel = 1.0 / size.y;
  vec3 light = vec3(0.0);

  for (float i = 0.0; i < 6.0; i++) {
    float upper = mod(i, 3.0) == 2.0 ? 1.0 : -1.0;
    float x = uv.x * 1.25 + i * 0.37;
    float drift = noise(vec2(x * 1.1 + i * 9.0, time * 0.13 + i)) - 0.5;
    float fine = noise(vec2(x * 2.7 - time * 0.11, i * 5.0 + time * 0.17)) - 0.5;
    float reach = uv.x - pointer.x;
    float pull = exp(-reach * reach * 11.0) * clamp(pointer.y - upper * 0.33, -0.16, 0.16);
    float centre = upper * (0.36 + 0.02 * i) + drift * 0.34 + fine * 0.09 + uv.x * 0.12 * upper + pull * 0.45;
    float twist = sin(x * 3.1 + time * (0.35 + 0.05 * i) + noise(vec2(x, time * 0.2)) * 4.0);
    float width = 0.008 + 0.085 * twist * twist;
    float d = uv.y - centre;
    float inside = 1.0 - smoothstep(width - 3.0 * pixel, width, abs(d));
    float fold = d / width;
    float rim = exp(-abs(abs(d) - width) * 420.0);
    float strands = 0.72 + 0.28 * sin(fold * 21.0 + x * 2.0);
    vec3 hue = mix(deep, purple, noise(vec2(x * 1.7, i + time * 0.09)));

    light += inside * hue * (0.16 + 0.46 * pow(clamp(fold * 0.5 + 0.5, 0.0, 1.0), 2.0)) * strands;
    light += rim * mix(hue, white, smoothstep(0.55, 1.0, 1.0 - abs(twist))) * 0.62;
    light += exp(-abs(d) * 17.0) * hue * 0.055;
  }

  emit(light * quiet(uv));
}
`;

const eclipse = `
float stars(vec2 at, float scale, float rare) {
  vec2 grid = at * scale;
  vec2 cell = floor(grid);
  float seed = hash(cell);
  if (seed < rare) return 0.0;
  vec2 offset = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.7;
  float pixels = length(fract(grid) - 0.5 - offset) / scale * size.y;
  float twinkle = 0.65 + 0.35 * sin(time * (0.8 + 2.0 * hash(cell + 9.0)) + seed * 40.0);
  float strength = 0.45 + (seed - rare) / (1.0 - rare);
  return (exp(-pixels * pixels * 0.3) + exp(-pixels * 0.7) * 0.2 * step(0.97, seed)) * twinkle * strength;
}

void main() {
  vec2 uv = screen();
  vec3 purple = accent();
  vec3 white = srgb(bright);
  vec3 cold = vec3(0.32, 0.56, 1.0);
  float aspect = size.x / size.y;
  float radius = min(0.34, 0.43 * aspect);
  vec2 centre = pointer * 0.012;
  vec2 p = uv - centre;
  float r = length(p);
  vec2 ring = p / max(r, 0.001);
  float beyond = max(r - radius, 0.0);
  float outside = smoothstep(-0.004, 0.004, r - radius);

  vec2 pull = uv - pointer;
  float near = exp(-dot(pull, pull) * 20.0);
  vec2 bent = uv - ring * radius * radius * 0.3 / max(r, radius) - pull * near * 0.3;

  vec2 drift = bent - pointer * 0.04;
  vec2 warp = vec2(fbm(drift * 1.7 + time * 0.025), fbm(drift * 1.7 + 5.0 - time * 0.02));
  float cloud = fbm(drift * 2.3 + warp * 1.9);
  float dust = smoothstep(0.4, 0.82, cloud);
  vec3 light = mix(purple, cold, smoothstep(0.38, 0.66, warp.x)) * dust * dust * (0.42 + 0.5 * near);
  light += mix(purple, white, 0.35) * pow(dust, 5.0) * 0.22;

  float field = 0.0;
  for (float i = 0.0; i < 3.0; i++) {
    float angle = time * 0.004 * (i + 1.0);
    mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
    vec2 at = turn * (bent - pointer * 0.04 * (i + 1.0)) + (i + 1.0) * 7.3;
    field += stars(at, 30.0 - i * 9.0, 0.74 + i * 0.07) * (0.4 + i * 0.35);
  }
  light += field * mix(white, cold, 0.2) * (1.0 + near * 2.4);

  for (float k = 0.0; k < 3.0; k++) {
    float period = 4.0 + k * 2.3;
    float clock = time / period + k * 0.37;
    float round_ = floor(clock);
    float age = fract(clock) * period / 1.2;
    if (age > 1.0) continue;
    vec2 from = vec2((hash(vec2(round_, k)) - 0.5) * aspect * 0.9, 0.18 + 0.3 * hash(vec2(k, round_ + 2.0)));
    float way = hash(vec2(round_, k + 5.0)) > 0.5 ? 1.0 : -1.0;
    vec2 heading = normalize(vec2(way, -0.4 - 0.4 * hash(vec2(round_, k + 9.0))));
    vec2 back = uv - from - heading * age * 0.65;
    float along = clamp(dot(back, -heading), 0.0, 0.24);
    float across = length(back + heading * along);
    float life = sin(age * 3.14159);
    light += mix(white, purple, along * 4.0) * exp(-across * size.y * 0.8) * (1.0 - along / 0.24) * life * 1.3;
    light += white * exp(-length(back) * 110.0) * life * 0.8;
  }
  light *= mix(0.3, 1.0, outside);

  float swirl = fbm(ring * 2.6 + vec2(time * 0.08, -time * 0.05));
  float reach = 0.018 + 0.2 * pow(fbm(ring * 2.1 + vec2(7.0, time * 0.09)), 3.0);
  float streak = noise(ring * 24.0 + vec2(r * 3.0 - time * 0.55, time * 0.06));
  streak *= 0.5 + noise(ring * 61.0 + vec2(time * 0.1, r * 5.0 - time * 0.8));
  float corona = exp(-beyond / reach) * (0.3 + 1.1 * streak * streak) * outside;
  float rim = exp(-abs(r - radius) * 260.0);

  vec2 aim = normalize(pointer - centre + 0.0001);
  float facing = pow(max(dot(ring, aim), 0.0), 36.0);
  float jewel = facing * exp(-abs(r - radius) * 55.0) * 2.6 + exp(-length(p - aim * radius) * 19.0) * 0.9;

  light += corona * mix(purple, white, clamp(corona * 0.55, 0.0, 1.0)) * 1.15;
  light += rim * mix(purple, white, swirl) * 2.0;
  light += jewel * mix(purple, white, 0.75);
  light += purple * exp((r - radius) * 26.0) * (1.0 - outside) * 0.2 * (0.5 + swirl);

  emit(light);
}
`;

const arc = `
float strike(vec2 p, vec2 from, vec2 to, float seed) {
  vec2 line = to - from;
  float span = max(length(line), 0.001);
  vec2 way = line / span;
  float t = clamp(dot(p - from, way) / span, 0.0, 1.0);
  float side = dot(p - from, vec2(-way.y, way.x));
  float bend = (fbm(vec2(t * span * 14.0 - time * 7.0, seed)) - 0.5) * 0.15 * sin(t * 3.14159);
  float past = max(max(-dot(p - from, way), dot(p - to, way)), 0.0);
  return length(vec2(side - bend, past));
}

void main() {
  vec2 uv = screen();
  vec3 purple = accent();
  vec3 white = srgb(bright);
  float pixel = 1.0 / size.y;
  float span = min(0.69, 0.5 * size.x / size.y * 0.93);
  vec2 west = vec2(-span, 0.0);
  vec2 east = vec2(span, 0.0);
  float clock = time / 3.4;
  float chosen = floor(hash(vec2(floor(clock), 2.0)) * 16.0);
  float surge = exp(-fract(clock) * 7.0);

  float subtend = acos(clamp(dot(normalize(uv - west), normalize(uv - east)), -1.0, 1.0)) / 3.14159;
  float levels = subtend * 14.0 + time * 0.3;
  float contour = 1.0 - smoothstep(0.4, 1.6, abs(fract(levels) - 0.5) / max(fwidth(levels), 0.0001));
  vec3 light = contour * purple * 0.13 * smoothstep(0.03, 0.3, subtend) * exp(-dot(uv, uv) * 1.7);

  for (float i = 0.0; i < 16.0; i++) {
    float side = i < 8.0 ? 1.0 : -1.0;
    float order = mod(i, 8.0) / 7.0;
    float height = mix(0.22, 0.45, order) + 0.014 * sin(time * 0.7 + i * 2.0);
    vec2 reach = vec2(span, height);
    vec2 q = uv / reach;
    float len = max(length(q), 0.001);
    float angle = atan(q.y * side, q.x);
    if (angle < 0.0) continue;
    float arch = sin(angle);
    float d = (len - 1.0) * len / max(length(uv / (reach * reach)), 0.001);
    float speed = 0.9 + 0.7 * hash(vec2(i, 1.0));
    float jitter = fbm(vec2(angle * 4.5 + i * 13.0 - time * speed * side, time * 1.4 + i)) - 0.5;
    float fine = noise(vec2(angle * 34.0 - time * 8.0, i * 7.0)) - 0.5;
    d = abs(d + (jitter * 0.09 + fine * 0.012) * arch);

    float charge = pow(noise(vec2(time * 1.2 + i * 5.3, i)), 3.0);
    float struck = step(abs(i - chosen), 0.5) * surge;
    float hot = clamp(charge * 1.4 + struck, 0.0, 1.0);
    float core = 1.0 - smoothstep(0.4 * pixel, (1.4 + 2.2 * struck) * pixel, d);
    light += core * mix(purple, white, hot) * (0.34 + charge * 1.5 + struck * 2.6);
    light += exp(-d * 85.0) * purple * (0.05 + charge * 0.5 + struck * 1.1);

    float along = angle / 3.14159;
    float lag = fract(time * (0.22 + 0.24 * hash(vec2(i, 3.0))) + hash(vec2(i, 4.0)) + along * side);
    light += smoothstep(0.0, 0.05, lag) * exp(-lag * 17.0) * exp(-d * 520.0) * white * 2.0;
  }

  for (float s = 0.0; s < 2.0; s++) {
    vec2 at = uv - (s < 0.5 ? west : east);
    float r = length(at);
    vec2 ring = at / max(r, 0.001);
    float boil = fbm(ring * 2.4 + vec2(s * 9.0, time * 1.7)) - 0.5;
    float shell = abs(r - 0.036 - boil * 0.03);
    float rays = pow(noise(ring * 9.0 + vec2(time * 2.6, s * 5.0)), 5.0) * exp(-max(r - 0.03, 0.0) * 14.0);
    light += white * exp(-r * 55.0) * (1.3 + surge);
    light += purple * exp(-r * 10.0) * (0.55 + surge * 0.5);
    light += exp(-shell * 170.0) * mix(purple, white, 0.5) * 0.55;
    light += rays * mix(purple, white, 0.45) * step(0.03, r) * 2.2;
  }

  if (stir > 0.03) {
    float seed = floor(time * 13.0) * 3.7;
    float from = strike(uv, pointer.x < 0.0 ? west : east, pointer, seed);
    float across = strike(uv, pointer.x < 0.0 ? east : west, pointer, seed + 17.0);
    light += stir * ((1.0 - smoothstep(0.6 * pixel, 3.0 * pixel, from)) * white * 2.4 + purple * exp(-from * 38.0) * 1.1);
    light += stir * ((1.0 - smoothstep(0.4 * pixel, 2.0 * pixel, across)) * mix(purple, white, 0.5) * 1.2 + purple * exp(-across * 60.0) * 0.5);
    light += stir * purple * exp(-length(uv - pointer) * 18.0) * 1.1;
  }

  emit(light * quiet(uv));
}
`;

const hive = `
const vec2 stride = vec2(1.0, 1.7320508);

float hexagon(vec2 p) {
  p = abs(p);
  return max(dot(p, stride * 0.5), p.x);
}

void main() {
  vec2 uv = screen();
  vec3 purple = accent();
  vec3 white = srgb(bright);
  const float zoom = 11.0;
  vec2 p = uv * zoom;
  vec2 one = mod(p, stride) - stride * 0.5;
  vec2 two = mod(p - stride * 0.5, stride) - stride * 0.5;
  vec2 local = dot(one, one) < dot(two, two) ? one : two;
  vec2 id = p - local;
  vec2 at = id / zoom;

  float lift = fbm(id * 0.22 + vec2(time * 0.16, -time * 0.11));
  float wave = 0.5 + 0.5 * sin(length(at - vec2(0.0, -0.02)) * 9.0 - time * 1.3 + lift * 5.0);
  float charge = smoothstep(0.45, 0.85, lift) * (0.35 + 0.65 * wave * wave);
  float near = exp(-length(at - pointer) * 4.5);
  float power = clamp(charge + near * 0.9, 0.0, 1.4);

  float edge = hexagon(local);
  float face = 0.465 - 0.06 * power;
  float soft = zoom / size.y * 1.5;
  float tile = 1.0 - smoothstep(face - soft, face, edge);

  vec2 slope = abs(local.x) > dot(abs(local), stride * 0.5) - 0.001 ? vec2(sign(local.x), 0.0) : sign(local) * stride * 0.5;
  vec2 lamp = normalize(pointer - at + 0.0001);
  float bevel = smoothstep(face - 0.11, face, edge);
  float catchlight = max(dot(slope, lamp), 0.0);

  vec3 top = purple * (0.015 + 0.07 * lift + 0.28 * power * power);
  top += bevel * mix(purple, white, near) * catchlight * (0.1 + 0.75 * near + 0.35 * power);
  top += bevel * purple * 0.05;
  vec3 gap = mix(purple, white, clamp(power - 0.7, 0.0, 1.0)) * power * power * 1.7;
  vec3 light = mix(gap + purple * 0.03, top, tile);
  light += purple * exp(-max(edge - face, 0.0) * 14.0) * power * power * 0.16 * tile;

  emit(light * quiet(uv));
}
`;

const dither = `
float bayer(vec2 a) {
  a = floor(a);
  return fract(a.x / 2.0 + a.y * a.y * 0.75);
}

void main() {
  vec3 purple = accent();
  vec3 white = srgb(bright);
  float block = max(3.0, floor(size.y / 180.0));
  vec2 cell = floor(gl_FragCoord.xy / block);
  vec2 uv = ((cell + 0.5) * block - 0.5 * size) / size.y;
  float threshold = bayer(cell * 0.25) * 0.0625 + bayer(cell * 0.5) * 0.25 + bayer(cell);

  vec2 q = vec2(fbm(uv * 1.7 + vec2(0.0, time * 0.07)), fbm(uv * 1.7 + vec2(5.2, -time * 0.09)));
  vec2 r = vec2(fbm(uv * 2.0 + q * 2.6 + vec2(time * 0.11, 1.7)), fbm(uv * 2.0 + q * 2.6 + vec2(8.3, -time * 0.08)));
  float field = fbm(uv * 2.2 + r * 2.4);
  float tone = smoothstep(0.43, 0.86, field);
  tone *= quiet(uv);
  float away = length(uv - pointer);
  tone += exp(-away * 6.0) * 0.55 * (0.7 + 0.3 * sin(away * 60.0 - time * 4.0));

  vec2 inner = fract(gl_FragCoord.xy / block);
  float gap = step(inner.x, 0.8) * step(inner.y, 0.8);
  float lit = step(threshold + 0.03, tone) * gap;
  float hot = step(threshold + 0.62, tone) * gap;

  vec3 light = purple * lit * (0.3 + 1.1 * tone * tone);
  light = mix(light, white * 1.8, hot);
  light += purple * tone * 0.06;
  emit(light);
}
`;

const fuse = `
float hexagon(vec2 p, float radius) {
  p = abs(p);
  return max(p.x * 0.866 + p.y * 0.5, p.y) - radius;
}

float blend(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

void main() {
  vec2 uv = screen();
  vec3 purple = accent();
  vec3 white = srgb(bright);
  float half_ = 0.5 * size.x / size.y;
  float pixel = 1.0 / size.y;
  float d = 10.0;

  for (float i = 0.0; i < 10.0; i++) {
    float side = mod(i, 2.0) == 0.0 ? -1.0 : 1.0;
    float speed = 0.11 + 0.13 * hash(vec2(i, 1.0));
    float phase = hash(vec2(i, 2.0)) * TAU;
    vec2 centre = vec2(
      side * half_ * (0.74 + 0.27 * sin(time * speed + phase)),
      (floor(i / 2.0) - 2.0) * 0.2 + 0.16 * sin(time * speed * 1.7 + phase * 2.0)
    );
    float turn = time * 0.09 * side + phase;
    vec2 p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (uv - centre);
    d = blend(d, hexagon(p, 0.045 + 0.06 * hash(vec2(i, 3.0))), 0.13);
  }
  d = blend(d, hexagon(uv - pointer, 0.045), 0.15);

  float inside = 1.0 - smoothstep(-pixel, pixel, d);
  float rim = 1.0 - smoothstep(0.6 * pixel, 2.0 * pixel, abs(d));
  float inward = max(-d, 0.0);
  float outward = max(d, 0.0);
  float rings = 1.0 - smoothstep(0.5 * pixel, 1.8 * pixel, abs(fract(d * 24.0 - time * 0.45) - 0.5) / 24.0);

  vec3 light = inside * purple * (0.09 + 0.75 * exp(-inward * 30.0));
  light += rim * mix(purple, white, 0.7) * 1.9;
  light += purple * exp(-outward * 30.0) * (1.0 - inside) * 0.45;
  light += rings * purple * mix(exp(-outward * 8.0) * 0.6, 0.28, inside);

  emit(light * quiet(uv));
}
`;

export const heroShaders = { shells, signals, swell, silk, eclipse, arc, hive, dither, fuse };

export type HeroShader = keyof typeof heroShaders;

const maxPixelRatio = 1.5;

export function mountHeroShader(canvas: HTMLCanvasElement, name: HeroShader): boolean {
  return mountShader(canvas, heroShaders[name], "--primary");
}

export function mountShader(canvas: HTMLCanvasElement, body: string, accentToken: string): boolean {
  const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
  if (!gl) return false;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, prelude + body],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return false;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);

  const locate = (uniform: string) => gl.getUniformLocation(program, uniform);
  const [tint, ground, bright] = readTokens(canvas, [accentToken, "--background", "--foreground"]);
  if (!tint || !ground || !bright) return false;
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
    const follow = 1 - Math.exp(-step * 4);
    eased.x += (target.x - eased.x) * follow;
    eased.y += (target.y - eased.y) * follow;
    draw();
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && !reduced.matches) frame = requestAnimationFrame(tick);
    else draw();
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      const box = canvas.getBoundingClientRect();
      target.x = (event.clientX - box.left - box.width / 2) / box.height;
      target.y = (box.height / 2 - (event.clientY - box.top)) / box.height;
      stirred = 1;
    },
    { passive: true },
  );
  new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    sync();
  }).observe(canvas);
  reduced.addEventListener("change", sync);
  return true;
}
