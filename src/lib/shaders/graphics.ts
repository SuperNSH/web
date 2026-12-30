export const webgpu = `
mat3 orbit(float yaw, float pitch) {
  return mat3(cos(yaw), 0.0, -sin(yaw), 0.0, 1.0, 0.0, sin(yaw), 0.0, cos(yaw))
    * mat3(1.0, 0.0, 0.0, 0.0, cos(pitch), sin(pitch), 0.0, -sin(pitch), cos(pitch));
}

vec3 axis(int i) {
  if (i == 0) return vec3(1.0, 1.0, 1.0);
  if (i == 1) return vec3(1.0, 1.0, -1.0);
  if (i == 2) return vec3(1.0, -1.0, 1.0);
  if (i == 3) return vec3(-1.0, 1.0, 1.0);
  if (i == 4) return vec3(0.0, 0.618, 1.618);
  if (i == 5) return vec3(0.0, -0.618, 1.618);
  if (i == 6) return vec3(0.618, 1.618, 0.0);
  if (i == 7) return vec3(-0.618, 1.618, 0.0);
  if (i == 8) return vec3(1.618, 0.0, 0.618);
  return vec3(1.618, 0.0, -0.618);
}

vec3 face(vec3 at, vec3 normal, int index, vec3 tone, vec3 white, mat3 turn, float front) {
  float margin = 10.0;
  for (int i = 0; i < 10; i++) {
    if (i == index) continue;
    margin = min(margin, 0.8 - abs(dot(axis(i) * 0.57735, at)));
  }
  vec3 side = normalize(cross(normal, abs(normal.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec2 flat_ = vec2(dot(at, side), dot(at, cross(normal, side))) * 7.0;
  vec2 skew = vec2(flat_.x - flat_.y * 0.57735, flat_.y * 1.1547);
  vec2 cell = floor(skew);
  vec2 f = fract(skew);
  float upper = step(1.0, f.x + f.y);
  float wire = min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y));
  wire = min(wire, abs(1.0 - f.x - f.y));
  float seed = hash(cell + vec2(upper * 17.0, float(index) * 31.0));
  float flash = pow(max(sin(time * (0.7 + seed) + seed * 40.0), 0.0), 14.0);

  vec3 seen = turn * normal;
  float lambert = max(dot(seen, normalize(vec3(-0.5 + pointer.x, 0.7 + pointer.y, 0.65))), 0.0);
  float rim = pow(1.0 - abs(seen.z), 2.0);
  vec3 light = tone * (0.04 + lambert * lambert * 0.55 + rim * 0.3) * front;
  light += tone * (1.0 - smoothstep(0.015, 0.06, wire)) * (0.12 + lambert * 0.3) * front;
  light += mix(tone, white, 0.55) * flash * (0.35 + lambert * 0.7) * front;
  light += mix(tone, white, 0.45) * (1.0 - smoothstep(0.004, 0.02, margin)) * (0.35 + 0.9 * front * front);
  return light;
}

vec3 shards(vec2 p, vec3 tone, vec3 white) {
  float scale = 8.0;
  vec2 at = p * scale + vec2(time * 0.05, 0.0);
  vec2 skew = vec2(at.x - at.y * 0.57735, at.y * 1.1547);
  vec2 cell = floor(skew);
  vec2 f = fract(skew);
  float upper = step(1.0, f.x + f.y);
  f = mix(f, 1.0 - f, upper);
  float inner = min(min(f.x, f.y), 1.0 - f.x - f.y) * 0.866 / scale;
  float seed = hash(cell + vec2(upper * 17.0, 3.0));
  vec2 middle = cell + mix(0.3333, 0.6667, upper);
  middle.y /= 1.1547;
  middle.x += middle.y * 0.57735;
  float reach = length((middle - vec2(time * 0.05, 0.0)) / scale);
  float wave = pow(0.5 + 0.5 * sin(reach * 8.0 - time * 0.9 + seed * 2.0), 5.0);
  float flash = pow(max(sin(time * (0.5 + seed) + seed * 40.0), 0.0), 14.0);
  float gap = 0.002 + 0.02 * fract(seed * 7.0);
  float body = disc(gap - inner);
  float present = step(0.4, seed) * smoothstep(0.34, 0.66, reach);
  vec3 light = tone * body * (0.03 + 0.17 * wave * seed);
  light += mix(tone, white, 0.5) * body * flash * 0.26;
  light += mix(tone, white, 0.25) * stroke(inner - gap, 0.0009) * (0.2 + 0.55 * wave);
  return light * present;
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = (uv - focus()) * 1.1;
  float r = length(p);
  vec3 light = tone * 0.3 * exp(-r * 3.2) * smoothstep(0.8, 0.3, r);

  mat3 turn = orbit(time * 0.2, -0.45 + 0.2 * sin(time * 0.13));
  vec3 origin = vec3(0.0, 0.0, 3.2) * turn;
  vec3 ray = normalize(vec3(p, -1.22)) * turn;

  float enter = -100.0;
  float leave = 100.0;
  int front = 0;
  int back = 0;
  for (int i = 0; i < 10; i++) {
    vec3 n = axis(i) * 0.57735;
    float denom = dot(n, ray);
    float from = dot(n, origin);
    float t1 = (-0.8 - from) / denom;
    float t2 = (0.8 - from) / denom;
    float low = min(t1, t2);
    float high = max(t1, t2);
    if (low > enter) {
      enter = low;
      front = i;
    }
    if (high < leave) {
      leave = high;
      back = i;
    }
  }

  float hit = step(enter, leave);
  light += shards(p, tone, white) * (1.0 - hit);
  if (hit > 0.5) {
    vec3 near = origin + ray * enter;
    vec3 far = origin + ray * leave;
    vec3 nearNormal = axis(front) * 0.57735;
    nearNormal *= sign(dot(nearNormal, near));
    vec3 farNormal = axis(back) * 0.57735;
    farNormal *= sign(dot(farNormal, far));
    light += face(near, nearNormal, front, tone, white, turn, 1.0);
    light += face(far, farNormal, back, tone, white, turn, 0.22);
  }

  for (float k = 0.0; k < 2.0; k++) {
    vec2 tilted = rotate(0.36 - k * 0.66) * p;
    float span = max(0.55, halfWidth() * (0.78 + k * 0.24));
    vec2 radii = span * vec2(1.0, 0.25 + k * 0.05);
    vec2 ring = tilted / radii;
    float around = length(ring);
    float d = (around - 1.0) * around / max(length(ring / radii), 0.001);
    float a = atan(ring.y, ring.x) / TAU;
    float hide = 1.0 - step(0.0, tilted.y) * hit;
    light += stroke(d, 0.0011) * tone * 0.45 * hide;
    float lag = fract(time * (0.11 + k * 0.05) - a);
    light += smoothstep(0.0, 0.02, lag) * exp(-lag * 16.0) * exp(-abs(d) * 90.0) * mix(tone, white, exp(-lag * 30.0)) * 1.3 * hide;
  }

  emit(light * calm(uv));
}
`;

export const skia = `
vec2 cubic(vec2 a, vec2 b, vec2 c, vec2 d, float t) {
  float u = 1.0 - t;
  return u * u * u * a + 3.0 * u * u * t * b + 3.0 * u * t * t * c + t * t * t * d;
}

vec2 trace(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d, float reveal) {
  float best = 10.0;
  float at = 0.0;
  vec2 previous = a;
  float before = 0.0;
  for (float i = 1.0; i <= 30.0; i++) {
    float t = min(i / 30.0, reveal);
    vec2 next = cubic(a, b, c, d, t);
    vec2 along = next - previous;
    float h = clamp(dot(p - previous, along) / max(dot(along, along), 0.000001), 0.0, 1.0);
    float dist = length(p - previous - along * h);
    if (dist < best) {
      best = dist;
      at = mix(before, t, h);
    }
    previous = next;
    before = t;
  }
  return vec2(best, at);
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float r = length(p);
  vec3 light = tone * 0.12 * exp(-r * 2.4) * smoothstep(0.8, 0.3, r);
  vec2 dots = abs(fract(p / 0.055 + 0.5) - 0.5) * 0.055;
  light += disc(length(dots) - 0.0018) * tone * mix(0.22, 0.42, smoothstep(0.2, 0.7, r));

  float wide = max(1.0, (halfWidth() - 0.08) / 0.42);
  vec2 drag = clamp(pointer - focus(), vec2(-0.45 * wide, -0.45), vec2(0.45 * wide, 0.45));

  for (float k = 0.0; k < 3.0; k++) {
    float cycle = mod(time + k * 2.6, 8.0);
    float reveal = smoothstep(0.0, 3.2, cycle);
    float fade = 1.0 - smoothstep(6.8, 8.0, cycle);
    float sway = time * 0.25 + k * 2.1;
    vec2 a = vec2(-0.42, -0.24 + k * 0.2);
    vec2 d = vec2(0.42, 0.2 - k * 0.22);
    vec2 b = vec2(-0.2 + 0.12 * sin(sway), 0.42 - k * 0.3 + 0.08 * cos(sway * 1.3));
    vec2 c = vec2(0.18 + 0.12 * cos(sway * 0.8), -0.4 + k * 0.26 + 0.1 * sin(sway * 1.1));
    a.x *= wide;
    b.x *= wide;
    c.x *= wide;
    d.x *= wide;
    if (k == 1.0) c = mix(c, drag, 0.7);

    vec2 hit = trace(p, a, b, c, d, reveal);
    float width = 0.004 + (0.022 - k * 0.005) * sin(3.14159 * hit.y);
    float body = disc(hit.x - width);
    float sheen = 1.0 - clamp(hit.x / width, 0.0, 1.0);
    float gleam = fract(hit.y * 1.2 - time * 0.2 + k * 0.33);
    gleam = gleam * gleam * gleam * smoothstep(1.0, 0.86, gleam) * 1.3;
    vec3 paint = mix(tone * 0.6, mix(tone, white, 0.75), gleam);
    light += body * paint * (0.55 + 0.5 * sheen) * fade;
    light += tone * exp(-max(hit.x - width, 0.0) * 38.0) * 0.28 * fade;

    vec2 pen = cubic(a, b, c, d, reveal);
    light += step(reveal, 0.999) * exp(-length(p - pen) * 45.0) * white * 1.4;

    float handles = min(segment(p, a, b), segment(p, d, c));
    light += stroke(handles, 0.001) * tone * 0.65 * fade;
    float knob = min(length(p - b), length(p - c)) - 0.014;
    light += stroke(knob, 0.0022) * mix(tone, white, 0.5) * fade;
    light += disc(knob + 0.008) * white * fade;
    float ends = min(box(p - a, vec2(0.012), 0.002), box(p - d, vec2(0.012), 0.002));
    light += disc(ends) * mix(tone, white, 0.7) * fade;
  }

  emit(light * calm(uv));
}
`;
