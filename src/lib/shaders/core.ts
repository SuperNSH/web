export const query = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  const float pitch = 0.155;
  vec3 light = tone * 0.12 * exp(-length(uv - focus()) * 2.4);

  float row = floor(uv.y / (pitch * 0.866));
  for (float j = -1.0; j <= 1.0; j++) {
    float line = row + j;
    float shift = mod(line, 2.0) * 0.5;
    float column = floor(uv.x / pitch - shift);
    for (float k = -1.0; k <= 1.0; k++) {
      vec2 id = vec2(column + k, line);
      vec2 centre = vec2((id.x + 0.5 + shift) * pitch, (id.y + 0.5) * pitch * 0.866);
      float period = 5.0 + 7.0 * hash(id + 3.0);
      float age = fract(time / period + hash(id));
      age *= 1.0 - exp(-dot(centre - pointer, centre - pointer) * 60.0);

      vec2 p = uv - centre;
      float r = length(p);
      float radius = 0.043 + 0.01 * hash(id + 9.0);
      float turn = fract(atan(p.x, p.y) / TAU);
      float left = 1.0 - smoothstep(0.0, 0.8, age);
      float stale = step(0.8, age);
      float fresh = 1.0 - age;

      light += stroke(r - radius, 0.0016) * tone * 0.2;
      light += stroke(r - radius, 0.0032) * step(turn, left) * (1.0 - stale) * mix(tone, white, fresh * fresh * 0.6) * (0.5 + fresh);
      light += stroke(r - radius, 0.002) * stale * step(0.5, fract(turn * 14.0 - time * 0.4)) * white * 0.3;
      light += disc(r - radius * 0.42) * mix(tone * 0.18, mix(tone, white, 0.35), fresh * fresh);
      float ripple = age * period;
      light += stroke(r - radius - ripple * 0.11, 0.0015) * exp(-ripple * 2.6) * mix(tone, white, 0.5) * 1.6;
      light += tone * exp(-r * 34.0) * exp(-ripple * 1.6) * 0.8;
    }
  }

  emit(light * calm(uv));
}
`;

export const form = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float front = 0.02 + 0.13 * sin(time * 0.4) + (pointer.x - focus().x) * 0.3 * stir;
  float order = smoothstep(front - 0.3, front + 0.05, p.x);
  vec3 light = tone * 0.12 * exp(-length(p) * 2.6);

  for (float i = 0.0; i < 34.0; i++) {
    float lane = i / 33.0 - 0.5;
    float chaos = fbm(vec2(p.x * 3.4 + i * 7.3 - time * 0.45, i * 1.7 + time * 0.08)) - 0.5;
    float swirl = sin(p.x * 11.0 + i * 2.1 + time * 1.4);
    float loose = (1.0 - order) * (1.0 - order * 0.4);
    float y = lane * mix(0.86, 0.6, order) + (chaos * 0.62 + swirl * 0.045) * loose;
    float d = abs(p.y - y);
    float speed = 0.28 + 0.24 * hash(vec2(i, 2.0));
    float pulse = exp(-fract(time * speed - p.x * 1.1 + hash(vec2(i, 5.0))) * 9.0);
    vec3 strand = mix(tone * 0.6, mix(tone, white, 0.25), order);
    light += stroke(d, 0.0009 + 0.0006 * order) * strand * (0.45 + 0.5 * order);
    light += exp(-d * mix(260.0, 340.0, order)) * pulse * mix(tone, white, 0.35 + 0.5 * order) * (0.7 + order);
  }

  float gate = abs(p.x - front - 0.012 * sin(p.y * 17.0 + time * 2.0));
  float tall = exp(-pow(p.y / 0.34, 6.0));
  light += exp(-gate * 75.0) * mix(tone, white, 0.5) * 0.75 * tall;
  light += exp(-gate * 14.0) * tone * 0.3 * tall;

  emit(light * calm(uv));
}
`;

export const http = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float x = p.x;
  float spread = 0.055 + 0.58 * (1.0 - exp(-pow(abs(x), 1.6) * 2.4));
  const float gap = 1.5;
  vec3 light = tone * 0.14 * exp(-length(p * vec2(0.8, 1.6)) * 2.6);

  for (float i = 0.0; i < 40.0; i++) {
    float angle = i * 2.39996 + x * 4.0 + time * 0.3;
    float reach = 0.3 + 0.7 * hash(vec2(i, 1.0));
    float y = spread * sin(angle) * reach * 0.85;
    float depth = 0.5 + 0.5 * cos(angle);
    float d = abs(p.y - y);
    light += stroke(d, 0.0007 + 0.0009 * depth) * mix(tone, white, depth * 0.25) * (0.28 + 0.6 * depth);
    light += exp(-d * 120.0) * tone * 0.035;

    float way = mod(i, 2.0) * 2.0 - 1.0;
    float sent = time * (0.2 + 0.22 * hash(vec2(i, 2.0))) + hash(vec2(i, 3.0));
    float lag = fract(sent - x * way / gap) * gap;
    float tail = exp(-lag * 13.0) * smoothstep(0.0, 0.014, lag);
    vec3 paint = way > 0.0 ? mix(tone, white, tail * tail) : mix(tone, white, tail * 0.35);
    light += tail * (exp(-d * 420.0) * 1.7 + exp(-d * 70.0) * 0.22) * paint * (0.5 + 0.7 * depth);
  }

  float waist = length(p * vec2(2.6, 1.0));
  float beat = 0.75 + 0.25 * sin(time * 3.0);
  light += exp(-waist * 24.0) * mix(tone, white, 0.6) * beat;
  for (float k = 0.0; k < 2.0; k++) {
    float grow = fract(time * 0.4 + k * 0.5);
    light += stroke(length(p * vec2(3.2, 1.0)) - 0.06 - grow * 0.22, 0.0012) * tone * (1.0 - grow) * 0.8;
  }

  emit(light * calm(uv));
}
`;

export const presence = `
const float TILT = 0.66;
const float LEAN = 0.16;
const float EYE = 1.5;

vec3 project(vec3 at) {
  at.yz = rotate(-TILT) * at.yz;
  at.xy = rotate(-LEAN) * at.xy;
  float lens = EYE / (EYE - at.z);
  return vec3(at.xy * lens, lens);
}

vec2 unproject(vec2 p) {
  p = rotate(LEAN) * p;
  float along = EYE * p.y / (EYE * sin(TILT) + cos(TILT) * p.y);
  return vec2(p.x * (EYE - cos(TILT) * along) / EYE, along);
}

vec3 orbits(vec2 p, float front, vec3 tone, vec3 white) {
  const float pitch = 0.15;
  vec2 plane = unproject(p);
  float lane = floor(length(plane) / pitch);
  vec3 light = vec3(0.0);
  for (float j = -1.0; j <= 1.0; j++) {
    float ring = lane + j;
    if (ring < 3.0) continue;
    float count = ring * 34.0;
    float spin = time * 0.24 / ring + ring * 2.4;
    float slot = floor((atan(plane.y, plane.x) - spin) / TAU * count);
    for (float k = -1.0; k <= 1.0; k++) {
      float id = mod(slot + k, count);
      vec2 cell = vec2(id, ring + 20.0);
      float seed = hash(cell);
      float around = (id + 0.3 + 0.4 * seed) / count * TAU + spin;
      float radius = (ring + 0.34 + 0.32 * hash(cell + 7.0)) * pitch;
      float behind = fract((front - around) / TAU + ring * 0.13);
      float gone = smoothstep(0.02, 0.2, behind) * (1.0 - smoothstep(0.28, 0.46, behind));
      vec3 at = project(vec3(cos(around) * radius, 0.0, sin(around) * radius));
      float d = length(p - at.xy);
      float dot_ = (0.0016 + 0.0032 * hash(cell + 3.0)) * min(at.z, 1.5) * (1.0 - gone * 0.6);
      float spark = exp(-behind * 14.0) + exp(-abs(behind - 0.46) * 14.0);
      vec3 paint = mix(tone, white, clamp(spark + pow(seed, 6.0), 0.0, 1.0));
      light += (disc(d - dot_) * (0.55 + spark) + exp(-d * 150.0) * 0.16) * paint * (1.0 - gone * 0.8);
    }
  }
  return light;
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  vec3 light = tone * 0.17 * exp(-length(p * vec2(1.0, 1.4)) * 3.0);
  float front = time * 0.55 + (pointer.x - focus().x) * 2.0 * stir;

  for (float i = 0.0; i < 420.0; i++) {
    float seed = hash(vec2(i, 1.0));
    float around = i / 420.0 * TAU * 1.0 + seed * 0.05 + time * 0.09;
    float tube = i * 0.618034 * TAU + time * 0.6 + around * 2.0;
    float behind = fract((front - around) / TAU);
    float gone = smoothstep(0.02, 0.2, behind) * (1.0 - smoothstep(0.28, 0.46, behind));
    float thick = 0.05 + 0.055 * hash(vec2(i, 2.0));
    float ring = 0.3 + thick * cos(tube);
    vec3 at = vec3(cos(around) * ring, sin(tube) * thick, sin(around) * ring);
    vec3 drift = vec3(cos(around) * (0.3 + seed), (hash(vec2(i, 3.0)) - 0.3) * 1.3, sin(around) * (0.3 + seed));
    at += drift * gone * gone * 0.26;
    vec3 seen = project(at);
    float lens = seen.z;
    float d = length(p - seen.xy);
    if (d > 0.04) continue;
    float depth = clamp((lens - 0.72) * 1.7, 0.18, 1.0);
    float size_ = (0.0022 + 0.0036 * hash(vec2(i, 4.0))) * lens * lens * (1.0 - gone * 0.45);
    float spark = exp(-behind * 14.0) + exp(-abs(behind - 0.46) * 14.0);
    vec3 paint = mix(tone, white, clamp(spark + pow(seed, 6.0), 0.0, 1.0));
    float fade = 1.0 - gone * 0.75;
    light += (disc(d - size_) * (0.9 + spark) + exp(-d * 150.0) * 0.2) * paint * depth * fade;
  }
  light += orbits(p, front, tone, white) * mix(0.35, 1.0, smoothstep(0.3, 0.6, abs(p.x)));

  emit(light * calm(uv));
}
`;

export const icons = `
float triangle(vec2 p, float r) {
  float k = sqrt(3.0);
  p.x = abs(p.x) - r;
  p.y += r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

float heart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return length(p - vec2(0.25, 0.75)) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0);
  vec2 b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}

float glyph(vec2 p, float kind) {
  if (kind < 0.5) return length(p) - 0.2;
  if (kind < 1.5) return box(p, vec2(0.18), 0.05);
  if (kind < 2.5) return triangle(p + vec2(0.0, 0.03), 0.22);
  if (kind < 3.5) return star(p, 0.25, 0.46);
  if (kind < 4.5) return min(box(p, vec2(0.22, 0.07), 0.035), box(p, vec2(0.07, 0.22), 0.035));
  return heart((p + vec2(0.0, 0.2)) / 0.37) * 0.37;
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = (uv - focus()) * 1.1;
  p -= (pointer - focus()) * 0.02;
  vec3 light = tone * 0.12 * exp(-length(p) * 2.6);

  float beat = time * 0.5;
  float from = mod(floor(beat), 6.0);
  float to = mod(from + 1.0, 6.0);
  float blend = smoothstep(0.5, 1.0, fract(beat));
  float d = mix(glyph(p, from), glyph(p, to), blend);

  vec2 lines = abs(fract(p / 0.08 + 0.5) - 0.5) * 0.08;
  float frame = max(abs(p.x), abs(p.y));
  light += (stroke(lines.x, 0.0007) + stroke(lines.y, 0.0007)) * step(frame, 0.321) * tone * 0.22;
  light += (stroke(length(p) - 0.2, 0.001) + stroke(length(p) - 0.29, 0.001)) * tone * 0.3;
  light += (stroke((p.x - p.y) * 0.707, 0.0008) + stroke((p.x + p.y) * 0.707, 0.0008)) * step(frame, 0.32) * tone * 0.2;

  light += stroke(d, 0.011) * mix(tone, white, 0.55) * 1.6;
  light += disc(d) * tone * 0.22;
  light += tone * exp(-abs(d) * 34.0) * 0.45;
  for (float k = 1.0; k <= 4.0; k++) {
    float wave = k - fract(time * 0.6);
    light += stroke(d - wave * 0.035, 0.0012) * tone * 0.5 * exp(-wave * 0.55);
  }

  float around = atan(p.y, p.x);
  for (float ring = 0.0; ring < 5.0; ring++) {
    float radius = 0.44 + ring * 0.26;
    float count = 10.0 + ring * 6.0;
    float spin = time * 0.04 / radius * (1.0 - 2.0 * mod(ring, 2.0));
    float i = mod(floor((around - spin) / TAU * count + 0.5), count);
    float a = i / count * TAU + spin;
    vec2 at = p - vec2(cos(a), sin(a)) * radius;
    float kind = mod(i + ring * 2.0 + floor(beat * 0.5 + i * 0.37), 6.0);
    float small = glyph(at / 0.15, kind) * 0.15;
    float on = exp(-pow(fract(time * 0.14 - i / count + ring * 0.21) * 6.0, 2.0));
    light += stroke(length(p) - radius, 0.0007) * smoothstep(0.045, 0.06, length(at)) * tone * 0.22;
    light += stroke(small, 0.0022) * mix(tone, white, on) * (0.7 + on);
    light += disc(small) * tone * on * 0.5;
  }

  emit(light * calm(uv));
}
`;
