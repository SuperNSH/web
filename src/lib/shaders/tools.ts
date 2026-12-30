export const starter = `
mat3 spin(float yaw, float pitch) {
  return mat3(cos(yaw), 0.0, -sin(yaw), 0.0, 1.0, 0.0, sin(yaw), 0.0, cos(yaw))
    * mat3(1.0, 0.0, 0.0, 0.0, cos(pitch), sin(pitch), 0.0, -sin(pitch), cos(pitch));
}

float pattern(vec2 at, float side) {
  if (side < 0.5) return 1.0 - smoothstep(0.16, 0.22, length(fract(at * 4.0) - 0.5));
  if (side < 1.5) return step(0.78, fract(at.y * 7.0));
  if (side < 2.5) return max(step(0.9, fract(at.x * 4.0)), step(0.9, fract(at.y * 4.0)));
  if (side < 3.5) return step(0.76, fract((at.x + at.y) * 5.0));
  if (side < 4.5) return step(0.72, fract(length(at - 0.5) * 9.0 - time * 0.5));
  return step(0.55, hash(floor(at * 6.0) + floor(time * 0.6)));
}

vec3 surface(vec3 at, vec3 tone, vec3 white, float strength) {
  vec3 m = abs(at);
  float index;
  vec2 st;
  if (m.x > m.y && m.x > m.z) {
    index = at.x > 0.0 ? 0.0 : 1.0;
    st = at.yz;
  } else if (m.y > m.z) {
    index = at.y > 0.0 ? 2.0 : 3.0;
    st = at.xz;
  } else {
    index = at.z > 0.0 ? 4.0 : 5.0;
    st = at.xy;
  }
  float border = 1.0 - max(abs(st.x), abs(st.y));
  float edge = 1.0 - smoothstep(0.008, 0.026, border);
  float ink = pattern(st * 0.5 + 0.5, index) * smoothstep(0.1, 0.13, border);
  float shade = 0.05 + 0.028 * index;
  return tone * (shade + ink * 0.62 + exp(-border * 9.0) * 0.3) * strength + mix(tone, white, 0.55) * edge * 1.6 * strength;
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 centre = focus();
  vec2 p = uv - centre;
  float r = length(p);
  vec3 light = tone * 0.16 * exp(-r * 3.0) * smoothstep(0.8, 0.3, r);

  vec2 lean = clamp(pointer - centre, -0.6, 0.6);
  mat3 turn = spin(time * 0.22 + lean.x * 1.4, -0.52 + 0.18 * sin(time * 0.17) + lean.y * 0.9);
  vec3 origin = vec3(0.0, 0.0, 5.0) * turn;
  vec3 ray = normalize(vec3(p, -0.9)) * turn;

  vec3 first = (-sign(ray) - origin) / ray;
  vec3 second = (sign(ray) - origin) / ray;
  float enter = max(max(first.x, first.y), first.z);
  float leave = min(min(second.x, second.y), second.z);
  float hit = step(enter, leave);
  if (hit > 0.5) {
    light += surface(origin + ray * enter, tone, white, 1.0);
    light += surface(origin + ray * leave, tone, white, 0.35);
  }

  for (float i = 0.0; i < 3.0; i++) {
    vec2 radii = vec2(0.54, 0.2) * (1.0 + i * 0.62);
    vec2 q = (p + vec2(0.0, 0.02)) / radii;
    float around = length(q);
    float orbit = (around - 1.0) * around / max(length(q / radii), 0.001);
    light += stroke(orbit, 0.001) * tone * 0.4 * (1.0 - hit);

    float count = 6.0 + i * 4.0;
    float drift = time * 0.16 * (1.0 - i * 0.25) * (1.0 - 2.0 * mod(i, 2.0));
    float slot = round((atan(q.y, q.x) - drift) * count / TAU);
    float a = slot * TAU / count + drift;
    float extent = 0.017 + i * 0.009;
    vec2 at = p + vec2(0.0, 0.02) - vec2(cos(a), sin(a)) * radii;
    float square = max(abs(at.x), abs(at.y)) - extent;
    float solid = 1.0 - min(i, 1.0);
    float ink = max(solid, pattern(at / extent * 0.5 + 0.5, mod(mod(slot, count), 6.0)) * 0.7);
    float lit = 0.65 + 0.35 * sin(a);
    light += disc(square) * mix(tone, white, 0.5 * solid) * (0.08 + ink * 0.92) * lit;
    light += stroke(square, 0.0012) * mix(tone, white, 0.5) * (1.0 - solid) * lit;
    light += tone * exp(-max(box(at, vec2(extent), 0.0), 0.0) * 50.0) * 0.3;
  }

  emit(light * calm(uv));
}
`;

export const iconGenerator = `
vec3 tiles(vec2 p, vec3 tone, vec3 white) {
  float pitch = 0.14;
  vec2 cell = floor(p / pitch + 0.5);
  vec2 q = abs(p - cell * pitch);
  float reach = length(cell * pitch);
  float seed = hash(cell + 7.0);
  float radius = mix(0.032, 0.054, 0.5 + 0.5 * sin(time * 0.5 - reach * 5.0 + seed * 3.0));
  float power = 2.0 + 5.5 * (0.5 + 0.5 * sin(time * 0.7 - reach * 6.0 + seed));
  q /= radius;
  float norm = pow(pow(q.x, power) + pow(q.y, power), 1.0 / power);
  float d = (norm - 1.0) * radius;
  float core = (norm - 0.42) * radius;
  float wave = pow(0.5 + 0.5 * cos(reach * 8.0 - time * 1.1 + seed * 1.5), 3.0);
  vec3 light = tone * disc(d) * (0.03 + 0.09 * wave);
  light += stroke(d, 0.0009 + 0.0012 * wave) * mix(tone * 0.6, mix(tone, white, 0.6), wave) * (0.35 + 0.7 * wave);
  light += disc(core) * mix(tone, white, 0.4 * wave) * (0.1 + 0.5 * wave);
  light += exp(-abs(d) * 85.0) * tone * wave * 0.14;
  return light * 0.8 * smoothstep(0.42, 0.6, reach);
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  p -= clamp(pointer - focus(), -0.4, 0.4) * 0.025;
  float r = length(p);
  vec3 light = tone * 0.18 * exp(-r * 2.8) * smoothstep(0.8, 0.3, r);
  light += tiles(p, tone, white);

  for (float order = 0.0; order < 17.0; order++) {
    float phase = fract(time * 0.055);
    float s = (16.0 - order + phase * 1.0) / 17.0;
    float id = order + floor(time * 0.055);
    float size_ = 0.014 + pow(s, 1.35) * 0.37;
    float power = 2.0 + 5.5 * (0.5 + 0.5 * sin(time * 0.7 - s * 6.0));
    float twist = sin(time * 0.33 - s * 2.6) * 1.15 * (1.0 - s * 0.5) + time * 0.05;
    vec2 q = abs(rotate(twist) * p) / size_;
    float norm = pow(pow(q.x, power) + pow(q.y, power), 1.0 / power);
    float d = (norm - 1.0) * size_;
    float fade = smoothstep(0.0, 0.06, s) * (1.0 - smoothstep(0.88, 1.0, s));
    float sheen = pow(0.5 + 0.5 * cos(atan(p.y, p.x) * 2.0 - time * 1.1 + s * 9.0), 3.0);
    float inside = disc(d);
    light *= 1.0 - inside * 0.2 * fade;
    light += inside * tone * 0.022 * (1.0 + sheen * 2.0) * fade;
    light += stroke(d, 0.0009 + 0.0018 * sheen) * mix(tone * 0.6, mix(tone, white, 0.7), sheen) * (0.45 + sheen * 0.85) * fade;
    light += exp(-abs(d) * 85.0) * tone * sheen * 0.2 * fade;
  }

  light += exp(-length(p) * 30.0) * mix(tone, white, 0.6) * 1.3;

  emit(light * calm(uv));
}
`;

export const nativeDeps = `
vec3 lattice(float i) {
  float face = mod(i, 8.0);
  float k = floor(i / 8.0);
  float row = floor((sqrt(8.0 * k + 1.0) - 1.0) * 0.5);
  float column = k - row * (row + 1.0) * 0.5;
  vec3 weights = vec3(column, row - column, 4.0 - row) / 4.0;
  vec3 flip = vec3(mod(face, 2.0), mod(floor(face / 2.0), 2.0), floor(face / 4.0)) * 2.0 - 1.0;
  return weights * flip * 0.33;
}

vec3 place(vec3 at, mat2 turn, mat2 tip) {
  at.xz = turn * at.xz;
  at.yz = tip * at.yz;
  float lens = 1.7 / (1.7 - at.z);
  return vec3(at.xy * lens, at.z);
}

vec3 loose(float i) {
  float angle = i * 2.39996 + time * (0.22 + 0.2 * hash(vec2(i, 1.0)));
  float reach = 0.34 + 0.26 * hash(vec2(i, 2.0));
  return vec3(cos(angle) * reach, (hash(vec2(i, 3.0)) - 0.5) * 0.55, sin(angle) * reach);
}

vec3 feeds(vec2 p, vec3 tone, vec3 white) {
  float x = abs(p.x);
  float t = clamp((x - 0.2) / 0.75, 0.0, 1.0);
  float open = mix(0.22, 1.0, t * t * (3.0 - 2.0 * t));
  float lane = clamp(round(p.y / open / 0.082), -6.0, 6.0);
  float slope = lane * 0.082 * 0.78 * 6.0 * t * (1.0 - t) / 0.75;
  float rise = p.y - lane * 0.082 * open;
  float d = rise / sqrt(1.0 + slope * slope);
  float seed = hash(vec2(lane, sign(p.x) + 3.0));
  float run = fract(x / 0.4 + time * (0.16 + 0.12 * seed) + seed * 7.0);
  float ahead = (run - step(0.5, run)) * 0.4;
  float head = length(vec2(ahead, rise + slope * ahead));
  float tail = exp(-run * 7.0);
  vec3 light = stroke(d, 0.0008) * tone * 0.22;
  light += stroke(d, 0.0014) * mix(tone, white, tail * 0.5) * tail * 0.8;
  light += exp(-abs(d) * 110.0) * tone * tail * smoothstep(0.0, 0.1, run) * 0.3;
  light += exp(-head * 110.0) * tone * 0.3;
  light += disc(head - 0.0055) * mix(tone, white, 0.6);
  return light * smoothstep(0.3, 0.52, x);
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float cycle = mod(time, 10.0);
  float open = smoothstep(8.2, 10.0, cycle);
  float closed = smoothstep(1.6, 3.0, cycle) * (1.0 - open);
  mat2 turn = rotate(time * 0.35 + (pointer.x - focus().x) * 1.2);
  mat2 tip = rotate(0.48 + 0.14 * sin(time * 0.3));
  float r = length(p);
  float wide = max(1.0, halfWidth() / 0.6);
  vec3 light = tone * exp(-r * 3.4) * smoothstep(0.8, 0.3, r) * (0.14 + 0.3 * closed);
  light += feeds(p, tone, white);

  for (float i = 0.0; i < 120.0; i++) {
    float delay = hash(vec2(i, 5.0)) * 2.4;
    float fold = smoothstep(delay * 0.5, 1.6 + delay * 0.5, cycle) * (1.0 - open);
    float earlier = smoothstep(delay * 0.5, 1.6 + delay * 0.5, cycle - 0.07) * (1.0 - open);
    vec3 home = lattice(i);
    vec3 free = loose(i);
    vec3 now = place(mix(free, home, fold), turn, tip);
    vec3 before = place(mix(free, home, earlier), turn, tip);
    now.x *= mix(wide, 1.0, fold);
    before.x *= mix(wide, 1.0, earlier);
    float d = segment(p, now.xy, before.xy);
    float near = clamp(now.z * 1.5 + 0.65, 0.2, 1.1);
    float flight = sin(fold * 3.14159);
    light += disc(d - 0.0042 - 0.0022 * near) * mix(tone, white, flight * 0.7 + closed * 0.2) * near;
    light += exp(-d * 110.0) * tone * (0.16 + flight * 0.35) * near;
  }

  vec3 corners[6];
  corners[0] = place(vec3(0.33, 0.0, 0.0), turn, tip);
  corners[1] = place(vec3(-0.33, 0.0, 0.0), turn, tip);
  corners[2] = place(vec3(0.0, 0.33, 0.0), turn, tip);
  corners[3] = place(vec3(0.0, -0.33, 0.0), turn, tip);
  corners[4] = place(vec3(0.0, 0.0, 0.33), turn, tip);
  corners[5] = place(vec3(0.0, 0.0, -0.33), turn, tip);
  for (int k = 0; k < 8; k++) {
    int ix = k % 2;
    int iy = 2 + (k / 2) % 2;
    int iz = 4 + k / 4;
    vec3 normal = vec3(ix == 0 ? 1.0 : -1.0, iy == 2 ? 1.0 : -1.0, iz == 4 ? 1.0 : -1.0) * 0.57735;
    normal.xz = turn * normal.xz;
    normal.yz = tip * normal.yz;
    if (normal.z <= 0.0) continue;
    vec2 a = corners[ix].xy;
    vec2 b = corners[iy].xy;
    vec2 c = corners[iz].xy;
    vec3 sides = vec3(
      (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x),
      (c.x - b.x) * (p.y - b.y) - (c.y - b.y) * (p.x - b.x),
      (a.x - c.x) * (p.y - c.y) - (a.y - c.y) * (p.x - c.x));
    if (all(greaterThanEqual(sides, vec3(0.0))) || all(lessThanEqual(sides, vec3(0.0)))) {
      float lambert = max(dot(normal, normalize(vec3(-0.55, 0.7, 0.45))), 0.0);
      light += tone * (0.05 + 0.5 * lambert * lambert) * closed + white * pow(lambert, 12.0) * 0.2 * closed;
    }
  }
  for (int i = 0; i < 6; i++) {
    for (int j = i + 1; j < 6; j++) {
      if (j == i + 1 && i % 2 == 0) continue;
      float d = segment(p, corners[i].xy, corners[j].xy);
      float near = clamp((corners[i].z + corners[j].z) * 1.1 + 0.6, 0.2, 1.1);
      light += stroke(d, 0.0014 + 0.001 * near) * mix(tone, white, 0.5) * closed * near * 1.2;
      light += exp(-d * 60.0) * tone * closed * near * 0.28;
      light += stroke(d, 0.0009) * tone * 0.4;
    }
  }

  light += exp(-length(p) * 22.0) * mix(tone, white, 0.5) * closed * (0.8 + 0.3 * sin(time * 3.0));
  float pop = clamp((cycle - 2.9) / 1.4, 0.0, 1.0);
  light += step(0.001, pop) * stroke(length(p) - 0.1 - pop * 0.45, 0.003) * (1.0 - pop) * mix(tone, white, 0.4) * 1.3;

  emit(light * calm(uv));
}
`;
