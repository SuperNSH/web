export const auth = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = rotate(0.17 + 0.04 * sin(time * 0.4) + (pointer.y - focus().y) * 0.1) * (uv - focus());
  vec3 light = vec3(0.0);
  float step_ = mod(time * 0.55, 4.0);
  float nearest = floor(p.x / 0.245 + 0.5);

  for (float order = 0.0; order < 3.0; order++) {
    float link = nearest + (p.y > 0.0 ? 1.0 - order : order - 1.0);
    float i = mod(link + 1.0, 3.0);
    float way = mod(link, 2.0) * 2.0 - 1.0;
    vec2 at = p - vec2(link * 0.245, 0.0);
    float across = (length(at) - 0.175) / 0.03;
    float angle = atan(at.y, at.x) / TAU;
    float lit = smoothstep(i, i + 0.35, step_) * (1.0 - smoothstep(3.6, 4.0, step_));
    float flash = lit * exp(-max(step_ - i - 0.35, 0.0) * 3.0);

    light *= 1.0 - 0.92 * (1.0 - smoothstep(1.0, 1.55, abs(across)));
    float solid = 1.0 - smoothstep(0.9, 1.05, abs(across));
    float tube = sqrt(max(1.0 - across * across, 0.0));
    float gloss = pow(max(1.0 - abs(across - 0.3 * sin(angle * TAU - 0.9)) * 1.4, 0.0), 3.0);
    float grooves = 0.82 + 0.18 * step(0.5, fract(angle * 48.0 + time * 0.8 * way));
    vec3 metal = tone * (0.12 + 0.45 * tube) * grooves + mix(tone, white, 0.55) * gloss * 0.8;
    metal *= 0.55 + 0.55 * lit + flash;
    light += solid * metal;
    light += tone * exp(-max(abs(across) - 1.0, 0.0) * 2.2) * (1.0 - solid) * (0.1 * lit + 0.45 * flash);

    float lag = fract((time * 0.22 - angle) * way + i * 0.37);
    light += solid * exp(-lag * 9.0) * white * 0.7 * lit;
  }

  for (float row = 0.0; row < 4.0; row++) {
    float side = row < 2.0 ? 1.0 : -1.0;
    float lane = mod(row, 2.0);
    float along = p.x + time * 0.016 * side * (1.0 - lane * 0.4) + lane * 0.045;
    float k = floor(along / 0.09);
    float x = p.x - along + (k + 0.5) * 0.09;
    float y = side * (0.29 + lane * 0.075 + 0.022 * sin(x * 5.0 + time * 0.3 + row * 1.7));
    float blink = pow(0.5 + 0.5 * sin(time * 1.6 + k * 2.3 + row * 1.9), 3.0);
    light += disc(length(p - vec2(x, y)) - 0.0042 + lane * 0.0012) * mix(tone, white, blink) * (0.25 + blink * 0.8);
  }

  emit(light * calm(uv));
}
`;

export const biometrics = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();

  vec2 touch = uv - pointer;
  p -= touch * exp(-dot(touch, touch) * 40.0) * 0.35;

  vec2 q = vec2(p.x * 1.18, p.y * 0.9);
  q += (vec2(fbm(p * 5.0 + 2.0), fbm(p * 5.0 + 9.0)) - 0.5) * 0.085;
  q.y -= 0.05 * exp(-q.x * q.x * 14.0);
  float ridge = length(q) * 34.0 + atan(q.y, q.x) / TAU + fbm(q * 9.0) * 0.9;
  float crest = abs(fract(ridge) - 0.5) * 2.0;
  float line = 1.0 - smoothstep(0.28, 0.46, crest);
  line *= 1.0 - smoothstep(0.66, 0.72, noise(q * 26.0 + floor(ridge) * 3.1));

  float outline = length(vec2(p.x * 1.22, p.y * 0.86)) + (noise(p * 14.0) - 0.5) * 0.04;
  float shape = 1.0 - smoothstep(0.39, 0.45, outline);
  float field = (1.0 - shape) * smoothstep(0.36, 0.44, fract(atan(q.y, q.x) / TAU * floor(floor(ridge) * 3.2) + hash(vec2(floor(ridge), 4.0))));
  float reach = shape + field * 0.42;

  float sweep = sin(time * 0.75) * 0.44;
  float behind = (sweep - p.y) * sign(cos(time * 0.75));
  float scan = exp(-abs(p.y - sweep) * 38.0);
  float wake = step(0.0, behind) * exp(-behind * 7.0);

  vec3 light = line * reach * tone * (0.3 + 0.75 * wake);
  light += line * reach * scan * white * 2.2;
  light += stroke(p.y - sweep, 0.0013) * mix(tone, white, 0.6) * 1.5;
  light += tone * scan * 0.22;

  vec2 cell = floor(p / 0.075);
  vec2 local = p - (cell + 0.5) * 0.075;
  float marked = step(0.84, hash(cell + 17.0));
  light += marked * stroke(max(abs(local.x), abs(local.y)) - 0.011, 0.0013) * wake * white * 1.4;

  vec2 frame = abs(p) - vec2(max(halfWidth() - 0.06, 0.4), 0.37);
  float bracket = stroke(max(frame.x, frame.y), 0.0028) * step(-0.09, frame.x) * step(-0.09, frame.y);
  light += bracket * mix(tone, white, 0.4) * 1.1;

  emit(light * calm(uv));
}
`;

export const secureStorage = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = (uv - focus()) * 1.2;
  float r = length(p);
  float cycle = mod(time, 10.0);
  float open = smoothstep(3.6, 4.1, cycle) * (1.0 - smoothstep(6.8, 7.3, cycle));
  vec3 light = tone * exp(-r * 7.0) * (0.14 + 0.2 * open);
  float up = atan(p.x, p.y);

  for (float i = 0.0; i < 5.0; i++) {
    float radius = 0.13 + i * 0.066;
    float align = smoothstep(i * 0.45, i * 0.45 + 1.7, cycle) * (1.0 - smoothstep(7.2, 9.6, cycle));
    float way = mod(i, 2.0) * 2.0 - 1.0;
    float offset = (hash(vec2(i, floor(time / 10.0))) * 4.0 + 1.0 + time * 0.25) * way;
    float angle = up + offset * (1.0 - align) + (pointer.x - focus().x) * 0.3 * way * (1.0 - align);
    float local = abs(mod(angle + 3.14159, TAU) - 3.14159);
    float gap = smoothstep(0.17, 0.19, local * radius / 0.13 * 0.9);
    float band = abs(r - radius) - 0.021;
    float teeth = step(0.35, fract(angle / TAU * (18.0 + i * 8.0)));
    light += disc(band) * gap * tone * (0.09 + 0.08 * teeth + 0.14 * open);
    light += stroke(band, 0.0016) * gap * mix(tone, white, open * 0.5) * (0.6 + 0.5 * open);
    light += stroke(r - radius, 0.004) * gap * step(0.82, fract(angle / TAU * (6.0 + i))) * mix(tone, white, 0.4) * 0.8;
    float notch = length(p - radius * vec2(sin(-offset * (1.0 - align)), cos(-offset * (1.0 - align)))) - 0.008;
    light += disc(notch) * white * (0.6 + 0.6 * align);
  }

  float slot = exp(-abs(p.x) * 55.0) * step(0.0, p.y) * (1.0 - smoothstep(0.42, 0.5, p.y));
  light += slot * open * mix(tone, white, 0.6) * 1.6;
  light += exp(-abs(p.x) * 12.0) * step(0.0, p.y) * exp(-p.y * 2.6) * open * tone * 0.7;

  float hole = length(p - vec2(0.0, 0.018)) - 0.03;
  float stem = box(p - vec2(0.0, -0.028), vec2(0.014, 0.036), 0.006);
  float key = min(hole, stem);
  light += disc(key) * mix(tone * 0.8, white, open);
  light += tone * exp(-max(key, 0.0) * 40.0) * (0.35 + open * 0.9);
  light += stroke(r - 0.085, 0.002) * tone * 0.8;

  float sector = floor((up + 3.14159) / TAU * 90.0);
  float tall = 0.012 + 0.03 * hash(vec2(sector, floor(time * 3.0) * (1.0 - open)));
  float spoke = abs(fract((up + 3.14159) / TAU * 90.0) - 0.5);
  light += step(spoke, 0.22) * step(0.47, r) * step(r, 0.47 + tall * (1.0 - open) + 0.02 * open) * tone * 0.55;

  float shell = floor((r - 0.55) / 0.115);
  float outward = r - 0.6075 - shell * 0.115;
  float turn = mod(shell, 2.0) * 2.0 - 1.0;
  float settle = smoothstep(2.4 + shell * 0.18, 3.9 + shell * 0.18, cycle) * (1.0 - smoothstep(7.2, 9.6, cycle));
  float swing = (hash(vec2(shell, 5.0)) * 4.0 + time * 0.07) * turn * (1.0 - settle);
  float plates = 6.0 + shell * 2.0;
  float seat = (up + swing) / TAU * plates;
  float edge = (abs(fract(seat) - 0.5) - 0.46) * TAU * r / plates;
  float plate = max(abs(outward) - 0.034, edge);
  float outside = step(0.0, shell);
  float ribs = step(0.35, fract(seat * 12.0));
  float latch = max(abs(outward) - 0.004, abs(fract(seat * 3.0) - 0.5) * TAU * r / plates / 3.0 - 0.018);
  light += outside * disc(plate) * tone * (0.06 + 0.06 * ribs + 0.05 * open);
  light += outside * stroke(plate, 0.0014) * mix(tone, white, open * 0.5) * (0.42 + 0.4 * open);
  light += outside * disc(latch) * mix(tone, white, 0.4) * (0.3 + 0.6 * step(0.7, hash(vec2(floor(seat * 3.0), shell + floor(time * 0.8)))));

  emit(light * calm(uv));
}
`;

export const firebase = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float sync = smoothstep(0.25, 0.95, 0.5 + 0.5 * sin(time * 0.6));
  sync = max(sync, stir * exp(-length(pointer - focus()) * 2.0));
  float swell = 0.5 + 0.5 * cos(p.x * 4.2);
  float reach = halfWidth() + 0.08;
  vec3 light = vec3(0.0);

  for (float i = 0.0; i < 11.0; i++) {
    float phase = i / 11.0 * TAU * (1.0 - sync);
    float angle = p.x * 11.0 - time * 1.9 + phase;
    float amp = (0.08 + 0.21 * swell) * (1.0 - 0.12 * sync);
    float y = amp * sin(angle) + (i - 5.0) * 0.004 * (1.0 - sync);
    float depth = 0.5 + 0.5 * cos(angle);
    float slope = amp * 11.0 * cos(angle);
    float d = abs(p.y - y) / sqrt(1.0 + slope * slope * 0.6);
    light += stroke(d, 0.0008 + 0.0022 * depth) * mix(tone * 0.7, mix(tone, white, 0.45), depth * depth) * (0.45 + 0.55 * depth);
    light += exp(-d * 55.0) * tone * (0.07 + 0.08 * sync);
    float bead = (fract(time * 0.138 / reach + i * 0.137) * 2.0 - 1.0) * reach;
    float beadAngle = bead * 11.0 - time * 1.9 + phase;
    float beadAmp = (0.185 + 0.105 * cos(bead * 4.2)) * (1.0 - 0.12 * sync);
    light += exp(-length(p - vec2(bead, beadAmp * sin(beadAngle))) * 75.0) * white * 0.8;
  }

  for (float k = -1.0; k <= 1.0; k += 2.0) {
    float ribbon = (0.08 + 0.22 * swell) * sin(p.x * 11.0 - time * 1.9 + k * 1.2 * (1.0 - sync));
    light += exp(-abs(p.y - ribbon) * 34.0) * white * pow(sync, 6.0) * 0.22;
  }

  emit(light * calm(uv));
}
`;

export const amplify = `
float hexagon(vec2 p) {
  p = abs(p);
  return max(p.y * 0.866 + p.x * 0.5, p.x);
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = (uv - focus()) * 1.12;
  float r = length(p);
  vec3 light = vec3(0.0);
  float edge = max(halfWidth() * 1.12, 0.5);
  float core = 1.0 - disc(r - 0.095);
  vec3 ahead = vec3(0.0);

  for (float i = 0.0; i < 5.0; i++) {
    float wide = step(3.0, i);
    float lean = i * 2.0 - 7.0;
    float tilt = mix(i * 1.047 + time * 0.07, lean * (0.2 + 0.05 * sin(time * 0.16)), wide) + (pointer.x - focus().x) * mix(0.3, 0.06, wide);
    vec2 q0 = rotate(tilt) * p;
    vec2 axes = mix(vec2(0.47, 0.12), vec2(edge * (0.87 + 0.06 * lean), 0.27), wide) + vec2(0.0, 0.035 * sin(time * 0.3 + i * 1.7));
    vec2 ring = q0 / axes;
    float len = max(length(ring), 0.001);
    float d = (len - 1.0) * len / max(length(q0 / (axes * axes)), 0.001);
    float phi = atan(ring.y, ring.x) / TAU;
    float behind = step(0.0, q0.y);
    float show = mix(1.0, core, behind);
    vec3 orbit = stroke(d, 0.0012) * tone * mix(0.65, 0.3, behind) * show;
    float way = mod(i, 2.0) * 2.0 - 1.0;

    for (float b = 0.0; b < 3.0; b++) {
      float head = time * mix(0.09 + 0.025 * i, 0.06, wide) * way + b / 3.0 + i * 0.13;
      vec2 at = vec2(cos(head * TAU), sin(head * TAU)) * axes;
      float depth = sin(head * TAU);
      float back = step(0.0, depth);
      float see = mix(1.0, core, back);
      float radius = 0.017 - 0.006 * depth;
      float dist = length(q0 - at);
      float lag = fract((head - phi) * way);
      orbit += exp(-lag * 13.0) * stroke(d, 0.0035 - 0.0015 * behind) * mix(tone, white, exp(-lag * 26.0)) * 1.3 * show;
      orbit += disc(dist - radius) * mix(tone, white, 0.55) * (1.25 - 0.4 * depth) * see;
      orbit += tone * exp(-dist * 34.0) * (0.55 - 0.3 * depth) * see;
    }
    ahead += orbit;
  }
  light += ahead;

  vec2 spun = rotate(time * 0.25) * p;
  float outer = hexagon(spun) - 0.082;
  float inner = hexagon(rotate(-time * 0.5) * p) - 0.045;
  light += disc(outer) * tone * 0.22;
  light += stroke(outer, 0.0026) * mix(tone, white, 0.4) * 1.2;
  light += stroke(inner, 0.0018) * mix(tone, white, 0.6);
  light += disc(r - 0.018) * white * 1.4;
  light += tone * exp(-r * 16.0) * (0.55 + 0.2 * sin(time * 2.0));
  float pulse = fract(time * 0.35);
  float wave = hexagon(spun) - 0.09 - pulse * 0.16;
  float echo = floor(wave / 0.16 + 0.5);
  float strength = echo < 0.5 ? (1.0 - pulse) * 0.9 : 0.0;
  strength = max(strength, 0.34 * smoothstep(0.42, 0.75, r));
  light += stroke(wave - echo * 0.16, 0.0015) * step(-0.5, echo) * tone * strength;

  emit(light * calm(uv));
}
`;
