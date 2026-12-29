export const widgets = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float r = length(p);
  const float radius = 0.41;
  vec3 light = tone * 0.4 * exp(-max(r - radius, 0.0) * 11.0);

  if (r < radius) {
    float z = sqrt(radius * radius - r * r) / radius;
    vec3 normal = vec3(p / radius, z);
    vec2 q = p / radius / (0.5 + 0.5 * z) * 2.7;
    q += vec2(time * 0.09, time * 0.03) + (pointer - focus()) * 0.6;
    vec2 cell = floor(q);
    float first = 9.0;
    float second = 9.0;
    vec2 winner = vec2(0.0);
    for (float j = -2.0; j <= 2.0; j++) {
      for (float i = -2.0; i <= 2.0; i++) {
        vec2 id = cell + vec2(i, j);
        vec2 at = id + 0.5 + 0.44 * vec2(
          sin(time * (0.4 + 0.5 * hash(id)) + hash(id + 3.0) * TAU),
          cos(time * (0.35 + 0.45 * hash(id + 7.0)) + hash(id + 9.0) * TAU));
        vec2 d = abs(q - at);
        d *= d;
        float dist = sqrt(sqrt(dot(d, d)));
        if (dist < first) {
          second = first;
          first = dist;
          winner = id;
        } else if (dist < second) {
          second = dist;
        }
      }
    }
    float gap = second - first;
    float pulse = pow(0.5 + 0.5 * sin(time * 0.9 + hash(winner) * TAU), 3.0);
    float lambert = max(dot(normal, normalize(vec3(-0.5, 0.65, 0.6))), 0.0);
    vec3 face = tone * (0.06 + 0.6 * pulse * max(1.0 - first * 0.8, 0.0));
    face += (1.0 - smoothstep(0.015, 0.075, gap)) * mix(tone, white, 0.5) * (0.35 + pulse * 0.4 + lambert * 0.6);
    face += exp(-gap * 8.0) * tone * 0.3;
    light = face * (0.35 + 0.9 * lambert) + white * pow(lambert, 18.0) * 0.22 + tone * pow(1.0 - z, 2.0) * 0.9;
  }
  light += stroke(r - radius, 0.0022) * mix(tone, white, 0.45) * 0.9;

  for (float k = 0.0; k < 2.0; k++) {
    vec2 tilted = rotate(-0.35 + k * 0.9) * p;
    vec2 ring = tilted / vec2(0.54, 0.13 + 0.05 * k);
    float d = (length(ring) - 1.0) * 0.15;
    float lag = fract(time * (0.09 + 0.04 * k) - atan(ring.y, ring.x) / TAU);
    float hide = 1.0 - step(0.0, tilted.y) * step(r, radius);
    light += (stroke(d, 0.001) * tone * 0.35 + exp(-lag * 12.0) * exp(-abs(d) * 110.0) * mix(tone, white, exp(-lag * 30.0)) * 1.2) * hide;
  }

  emit(light * calm(uv));
}
`;

export const camera = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 centre = focus();
  vec2 p = uv - centre;
  float r = length(p);
  const float outer = 0.43;
  float reach = clamp(length(pointer - centre), 0.0, 0.8);
  float opening = 0.1 + 0.12 * (0.5 + 0.5 * sin(time * 0.45)) + 0.1 * (1.0 - reach / 0.8);
  float twist = opening * 7.0 + time * 0.03;

  float polygon = -10.0;
  float edges = 0.0;
  float shade = 0.0;
  for (float k = 0.0; k < 8.0; k++) {
    float a = twist + k / 8.0 * TAU;
    vec2 n = vec2(cos(a), sin(a));
    float across = dot(p, n) - opening;
    float along = dot(p, vec2(-n.y, n.x));
    polygon = max(polygon, across);
    edges += stroke(across, 0.0016) * step(0.0, along) * step(r, outer);
    shade += step(0.0, along) * exp(-max(across, 0.0) * 22.0) * step(0.0, across) * 0.16;
  }

  float inside = disc(polygon);
  float body = (1.0 - inside) * disc(r - outer);
  vec3 light = body * tone * (0.07 + shade * 0.55);
  light += edges * mix(tone, white, 0.25) * 0.85;
  light += stroke(polygon, 0.0022) * mix(tone, white, 0.55) * 1.4;

  const float tile = 0.12;
  vec2 cell = floor((p + vec2(0.0, time * 0.012)) / tile);
  for (float x = -1.0; x <= 1.0; x++) {
    for (float y = -1.0; y <= 1.0; y++) {
      vec2 id = cell + vec2(x, y);
      vec2 at = (id + vec2(hash(id), hash(id + 5.0))) * tile - vec2(0.0, time * 0.012);
      float d = length(p - at) - (0.014 + 0.03 * hash(id + 11.0));
      float glow = 0.5 + 0.5 * sin(time * (0.4 + hash(id + 2.0)) + hash(id) * TAU);
      light += inside * step(0.5, hash(id + 23.0)) * (disc(d) * 0.2 + stroke(d, 0.0022) * 0.35) * mix(tone, white, hash(id + 31.0)) * glow;
    }
  }
  light += inside * tone * exp(-r * 8.0) * 0.45;

  light += stroke(r - outer, 0.003) * mix(tone, white, 0.4) * 1.3;
  light += stroke(r - outer - 0.022, 0.0012) * tone * 0.8;
  float angle = atan(p.y, p.x) / TAU + time * 0.008;
  float tick = stroke((fract(angle * 72.0) - 0.5) / 72.0 * TAU * r, 0.0012);
  float major = step(fract(floor(angle * 72.0) / 6.0), 0.01);
  light += tick * step(outer + 0.034, r) * step(r, outer + 0.05 + 0.022 * major) * mix(tone, white, major * 0.6) * 0.9;
  light += stroke(r - outer - 0.1, 0.001) * step(0.45, fract(angle * 3.0 - time * 0.03)) * tone * 0.5;
  light += tone * exp(-abs(r - outer) * 16.0) * 0.22;

  emit(light * calm(uv));
}
`;

export const bluetooth = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 centre = focus();
  vec2 p = uv - centre;
  float r = length(p);
  vec2 aim = normalize(pointer - centre + 0.0001);
  float beam = pow(max(dot(p / max(r, 0.001), aim), 0.0), 22.0);

  float wave = fract(r * 8.0 - time * 0.55);
  float ring = exp(-min(wave, 1.0 - wave) * 26.0);
  vec3 light = ring * tone * exp(-r * 2.3) * (0.55 + 1.8 * beam);
  light += beam * tone * exp(-r * 1.8) * (0.2 + 0.25 * sin(r * 90.0 - time * 7.0));

  for (float i = 0.0; i < 9.0; i++) {
    float angle = i / 9.0 * TAU + hash(vec2(i, 1.0)) * 0.6 + time * (0.02 + 0.03 * hash(vec2(i, 2.0)));
    float reach = 0.24 + 0.34 * hash(vec2(i, 3.0));
    vec2 way = vec2(cos(angle), sin(angle));
    vec2 at = way * reach;
    float phase = fract(reach * 8.0 - time * 0.55);
    float ping = exp(-phase * 3.5);
    float linked = smoothstep(0.93, 0.995, dot(way, aim));

    float along = clamp(dot(p, way), 0.035, reach - 0.02);
    float wire = length(p - way * along);
    float packet = exp(-fract(along * 7.0 - time * 1.4) * 7.0);
    light += linked * stroke(wire, 0.0014) * mix(tone, white, packet) * (0.45 + packet * 1.6);

    float d = length(p - at);
    light += disc(d - 0.011) * mix(tone, white, max(ping, linked)) * (0.5 + ping + linked);
    light += stroke(d - 0.026, 0.0012) * tone * (0.25 + linked * 1.2);
    light += stroke(d - 0.026 - phase * 0.07, 0.001) * ping * tone * 0.8;
    light += tone * exp(-d * 40.0) * (ping * 0.5 + linked);
  }

  light += disc(r - 0.028) * white * 1.5;
  light += stroke(r - 0.05, 0.0022) * tone * 1.4;
  light += tone * exp(-r * 18.0) * 0.9;

  emit(light * calm(uv));
}
`;

export const ocr = `
float smoke(vec2 at) {
  vec2 warp = vec2(fbm(at * 2.2 + time * 0.08), fbm(at * 2.2 + 7.0 - time * 0.07));
  return fbm(at * 2.6 + warp * 1.7);
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float r = length(p);
  vec2 lens = vec2(0.17 * sin(time * 0.47), 0.13 * sin(time * 0.71));
  lens = mix(lens, clamp(pointer - focus(), -0.3, 0.3), stir);
  float away = length(p - lens);
  float inside = 1.0 - smoothstep(0.205, 0.212, away);
  float envelope = exp(-pow(r / 0.47, 8.0));

  float field = smoke(mix(p, lens + (p - lens) * 0.72, inside));
  float levels = field * mix(17.0, 38.0, inside);
  float line = abs(fract(levels + 0.5) - 0.5) / max(fwidth(levels), 0.0001);
  float crisp = 1.0 - smoothstep(0.4, 1.6, line);

  vec3 soft = tone * pow(field, 3.0) * 1.5;
  soft += tone * (1.0 - smoothstep(0.0, 5.0, line)) * 0.09;
  vec3 sharp = tone * pow(field, 2.0) * 0.45 + crisp * mix(tone, white, smoothstep(0.42, 0.72, field)) * 1.25;
  sharp += step(0.5, fract(levels * 0.5)) * tone * 0.07;
  vec3 light = mix(soft, sharp, inside) * envelope;

  light += stroke(away - 0.21, 0.0028) * mix(tone, white, 0.6) * 1.5;
  light += exp(-abs(away - 0.21) * 30.0) * tone * 0.55;
  float sweep = fract(atan(p.y - lens.y, p.x - lens.x) / TAU - time * 0.18);
  light += stroke(away - 0.228, 0.0018) * exp(-sweep * 5.0) * white;

  emit(light * calm(uv));
}
`;

export const purchases = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float r = length(p);
  float a = atan(p.y, p.x);
  float cycle = mod(time, 11.0);
  float close = 1.0 - smoothstep(9.6, 11.0, cycle);
  vec3 light = tone * 0.22 * exp(-r * 3.2);

  for (float order = 0.0; order < 5.0; order++) {
    float tier = 4.0 - order;
    float start = 0.2 + tier * 0.6;
    float open = smoothstep(start, start + 1.6, cycle) * close;
    float petals = 5.0 + tier * 2.0;
    float way = mod(tier, 2.0) * 2.0 - 1.0;
    float spin = time * 0.11 * way + tier * 0.9 + (1.0 - open) * 1.4 * way;
    float wave = abs(cos((a + spin) * petals * 0.5));
    float size_ = (0.1 + tier * 0.082) * (0.74 + 0.26 * open);
    float shape = size_ * (0.68 + 0.42 * pow(wave, 0.55));
    float d = r - shape;
    float inner = clamp(r / shape, 0.0, 1.0);

    float petal = disc(d);
    light *= 1.0 - petal * 0.55;
    light += petal * tone * (0.06 + pow(inner, 3.0) * 0.5) * (0.5 + 0.5 * open);
    light += stroke(d, 0.0018 + 0.0008 * open) * mix(tone * 0.8, mix(tone, white, 0.55), open);
    light += exp(-abs(d) * 45.0) * tone * (0.12 + 0.3 * open);
    float vein = abs(fract((a + spin) * petals / TAU) - 0.5) * TAU / petals * r;
    light += petal * stroke(vein, 0.0008) * tone * inner * 0.55 * open;
    light += stroke(r - shape * 0.82, 0.0008) * tone * 0.3 * open * wave;
    float flash = step(start + 1.3, cycle) * exp(-max(cycle - start - 1.3, 0.0) * 2.6);
    light += stroke(d, 0.004) * white * flash * close;
  }

  light += disc(r - 0.026) * white * 1.3;
  light += exp(-r * 20.0) * mix(tone, white, 0.4) * (0.8 + 0.2 * sin(time * 2.0));

  for (float k = 0.0; k < 40.0; k++) {
    float phase = fract(time * 0.11 + hash(vec2(k, 1.0)));
    float angle = k * 2.39996 + phase * 1.4;
    vec2 at = vec2(cos(angle), sin(angle)) * (0.08 + phase * 0.4);
    light += exp(-length(p - at) * 190.0) * sin(phase * 3.14159) * mix(tone, white, 0.6) * 0.9 * smoothstep(3.0, 6.0, cycle) * close;
  }

  emit(light * calm(uv));
}
`;

export const permissions = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float wall = 0.05 * sin(p.y * 7.0 + time * 0.8) - 0.02;
  float side = p.x - wall;
  float envelope = smoothstep(0.57, 0.4, abs(p.x));
  vec3 light = tone * 0.12 * exp(-length(p) * 2.4);

  for (float i = 0.0; i < 30.0; i++) {
    float lane = (i / 29.0 - 0.5) * 0.78;
    float open = smoothstep(0.42, 0.6, noise(vec2(i * 0.34, time * 0.42)));
    open = max(open, stir * exp(-pow((pointer.y - focus().y - lane) * 9.0, 2.0)));
    float bunch = 1.0 - 0.55 * smoothstep(0.0, 0.5, side) - 0.12 * exp(-side * side * 40.0);
    float flow = 0.016 * sin(p.x * 13.0 + i * 1.7 - time * 1.6);
    float y = lane * bunch + flow;
    float d = abs(p.y - y);
    float pulse = exp(-fract(time * (0.3 + 0.3 * hash(vec2(i, 3.0))) - p.x * 1.5 + hash(vec2(i, 6.0))) * 8.0);
    float before = 1.0 - smoothstep(-0.012, 0.004, side);
    float after = (1.0 - before) * open;
    light += stroke(d, 0.0008) * tone * (before * 0.42 + after * 0.85) * envelope;
    light += exp(-d * 380.0) * pulse * mix(tone, white, 0.35 + 0.5 * after) * (before * 0.75 + after * 1.5) * envelope;
    light += exp(-d * 70.0) * after * tone * 0.1 * envelope;

    float hit = exp(-length(vec2(side * 1.6, p.y - lane - flow)) * 70.0);
    light += hit * (1.0 - open) * mix(tone, white, 0.5) * (0.7 + 0.6 * pulse);
    light += exp(-abs(side) * 90.0) * exp(-pow((p.y - lane) * 55.0, 2.0)) * mix(tone * 0.9, white * 0.15, open) * (1.0 - 0.85 * open);
  }

  float membrane = exp(-pow(p.y / 0.4, 8.0));
  light += stroke(side, 0.0012) * tone * 0.8 * membrane;
  light += exp(-abs(side) * 20.0) * tone * 0.22 * membrane;

  emit(light * calm(uv));
}
`;

export const microphone = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = (uv - focus()) * 1.22;
  float r = length(p);
  float speech = 0.5 + 0.5 * sin(time * 1.9) * sin(time * 0.73 + 1.0);
  float level = 0.3 + 0.7 * max(speech, stir);
  vec3 light = tone * exp(-r * 3.4) * (0.16 + 0.2 * level);

  float around = abs(atan(p.x, p.y)) / 3.14159;
  const float bars = 72.0;
  float index = floor(around * bars);
  float voice = noise(vec2(index * 0.23, time * 2.6)) * 0.7 + noise(vec2(index * 0.71, time * 5.0)) * 0.3;
  float reach = 0.018 + pow(voice, 2.2) * 0.3 * level;
  float middle = (index + 0.5) / bars * 3.14159;
  float across = abs(around * 3.14159 - middle) * r;
  float inner = 0.215;
  float bar = max(across - 0.0048, max(inner - r, r - inner - reach));
  float height = clamp((r - inner) / 0.22, 0.0, 1.0);
  light += disc(bar) * mix(tone, white, height * height) * (0.75 + 0.6 * height);
  float peak = inner + reach + 0.022;
  light += disc(max(across - 0.0048, abs(r - peak) - 0.0026)) * white * 0.5;
  float mirrored = max(across - 0.0035, max(r - inner + 0.012, inner - 0.012 - reach * 0.22 - r));
  light += disc(mirrored) * tone * 0.45;

  for (float k = 0.0; k < 4.0; k++) {
    float phase = fract(time * 0.3 + k * 0.25);
    float ripple = 0.24 + phase * 0.34;
    float wobble = (noise(vec2(atan(p.y, p.x) * 3.0, time * 1.5 + k * 7.0)) - 0.5) * 0.03 * level;
    light += stroke(r + wobble - ripple, 0.0012) * tone * (1.0 - phase) * level * 0.7;
  }

  vec2 m = p - vec2(0.0, 0.018);
  float capsule = box(m, vec2(0.04, 0.068), 0.04);
  float grille = step(0.55, fract(m.y * 56.0));
  light += disc(capsule) * mix(tone * 0.45, mix(tone, white, 0.55), grille * (0.35 + 0.65 * level));
  light += stroke(capsule, 0.0028) * mix(tone, white, 0.7);
  float cup = m.y < -0.012 ? abs(length(m - vec2(0.0, -0.012)) - 0.068) : 1.0;
  float stem = min(segment(m, vec2(0.0, -0.08), vec2(0.0, -0.118)), segment(m, vec2(-0.032, -0.118), vec2(0.032, -0.118)));
  light += stroke(min(cup, stem), 0.0045) * mix(tone, white, 0.6);

  emit(light * calm(uv));
}
`;

export const qrCode = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  vec2 flat_ = rotate(0.7854 + 0.06 * sin(time * 0.2)) * p;
  const float tile = 0.094;
  vec2 id = floor(flat_ / tile);
  vec2 f = fract(flat_ / tile) - 0.5;
  float phase = time * 0.16 + hash(id) * 1.0 + length(id) * 0.04;
  float turns = floor(phase) + smoothstep(0.82, 1.0, fract(phase)) + floor(hash(id + 4.0) * 4.0);
  vec2 q = rotate(turns * 1.5708) * f;
  float first = abs(length(q - 0.5) - 0.5);
  float second = abs(length(q + 0.5) - 0.5);
  float d = min(first, second) * tile;
  float turning = sin(smoothstep(0.82, 1.0, fract(phase)) * 3.14159);

  float r = length(p);
  float envelope = 1.0 - smoothstep(0.33, 0.43, max(abs(flat_.x), abs(flat_.y)));
  float wave = pow(0.5 + 0.5 * sin(r * 24.0 - time * 2.4), 6.0);
  vec3 light = tone * 0.16 * exp(-r * 2.8);
  light += stroke(d, 0.0075) * mix(tone * 0.5, mix(tone, white, 0.6), wave) * (0.55 + wave * 0.9 + turning) * envelope;
  light += stroke(d - 0.017, 0.0011) * tone * (0.3 + wave * 0.5) * envelope;
  light += exp(-d * 75.0) * tone * (0.2 + wave * 0.4 + turning * 0.3) * envelope;
  light += disc(length(f) * tile - 0.0065) * mix(tone, white, turning) * (0.35 + turning) * envelope;

  float edge = max(abs(flat_.x), abs(flat_.y)) - 0.44;
  light += stroke(edge, 0.0015) * tone * 0.55;
  float lag = fract(time * 0.14 - atan(flat_.y, flat_.x) / TAU);
  light += exp(-lag * 8.0) * exp(-abs(edge) * 75.0) * mix(tone, white, exp(-lag * 24.0)) * 1.2;

  emit(light * calm(uv));
}
`;

export const textToSpeech = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  vec2 heart_ = vec2(-0.1, 0.0);
  float voice = 0.5 + 0.5 * sin(time * 2.3) * sin(time * 0.9);
  vec3 light = tone * 0.2 * exp(-length(p - heart_) * 3.2);

  vec2 q0 = p - heart_;
  float wobble = 1.0 + 0.13 * sin(atan(q0.y, q0.x) * 5.0 + time * 2.0) * voice;
  float radius = 0.125 * wobble;
  float field = radius * radius / max(dot(q0, q0), 0.0001);
  for (float i = 0.0; i < 9.0; i++) {
    float phase = fract(time * 0.16 + i / 9.0);
    float lane = hash(vec2(i, 4.0)) - 0.5;
    vec2 at = heart_ + vec2(phase * 0.66, lane * 0.62 * phase + sin(time * 1.4 + i * 2.0) * 0.016);
    at += (pointer - focus() - at) * 0.08 * phase;
    float size_ = 0.05 * (1.0 - phase) + 0.011;
    field += size_ * size_ / max(dot(p - at, p - at), 0.0001);
  }

  float slope = max(fwidth(field), 0.0001);
  float edge = (field - 1.0) / slope / size.y;
  float inside = smoothstep(-0.002, 0.002, edge);
  float depth = clamp((field - 1.0) * 0.35, 0.0, 1.0);
  light += inside * mix(tone * 0.3, mix(tone, white, 0.5), depth * depth);
  light += stroke(edge, 0.0028) * mix(tone, white, 0.55) * 1.3;
  for (float k = 0.0; k < 3.0; k++) {
    float iso = 0.58 - k * 0.16;
    light += stroke((field - iso) / slope / size.y, 0.0013) * tone * (0.65 - k * 0.17);
  }

  for (float row = 0.0; row < 5.0; row++) {
    float y = (row - 2.0) * 0.064;
    float flow = p.x * 13.0 - time * 1.4 + row * 4.7;
    float word = step(0.25, fract(flow * 0.47)) * step(0.2, hash(vec2(floor(flow * 0.47), row)));
    float reach = smoothstep(-0.5, -0.3, p.x) * (1.0 - smoothstep(-0.27, -0.2, p.x));
    float line = box(vec2(0.0, p.y - y * (1.0 - smoothstep(-0.4, -0.2, p.x) * 0.6)), vec2(0.01, 0.0065), 0.005);
    light += disc(line) * word * reach * mix(tone, white, 0.35) * (1.0 - inside);
  }

  emit(light * calm(uv));
}
`;
