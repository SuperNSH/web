export const mediaViewer = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float r = length(p);
  float outside = smoothstep(0.455, 0.462, r);
  float slice = TAU / (r > 0.455 ? 20.0 : 10.0);
  float turn = atan(p.y, p.x);
  float a = turn + time * 0.07 + (pointer.x - focus().x) * 0.7;
  a = abs(mod(a, slice) - slice * 0.5);
  vec2 q = vec2(cos(a), sin(a)) * r;
  float w = fbm(q * 5.0 + vec2(-time * 0.14, time * 0.05));
  float v = fbm(q * 8.0 + vec2(w * 2.6, -time * 0.11));
  float envelope = exp(-pow(r / 0.42, 10.0)) + outside * 0.4;
  float bands = v * 7.0 + r * 5.0 - time * 0.25;
  float line = abs(fract(bands) - 0.5) / max(fwidth(bands), 0.0001);
  float ridge = 1.0 - smoothstep(0.5, 1.8, line);
  float glass = smoothstep(0.42, 0.7, v);

  vec3 light = tone * (w * w * 0.55 * (1.0 - outside) + glass * mix(0.65, 0.3, outside)) * envelope;
  light += ridge * mix(tone, white, smoothstep(0.45, 0.75, w)) * (0.4 + glass) * envelope;
  light += pow(glass, 3.0) * white * 0.3 * envelope * (1.0 - 0.85 * outside);
  light += exp(-r * 13.0) * mix(tone, white, 0.5) * 0.9;
  light += stroke(r - 0.43, 0.0024) * mix(tone, white, 0.5);
  light += stroke(r - 0.455, 0.001) * tone * 0.7;
  light += exp(-abs(r - 0.43) * 24.0) * tone * 0.45;

  float barrel = (r - 0.455) / 0.2;
  float ring = floor(barrel);
  float inner = 0.455 + ring * 0.2;
  float marks = (turn + time * 0.05 * (mod(ring, 2.0) * 2.0 - 1.0)) / TAU * (72.0 + ring * 36.0);
  float tick = stroke((fract(marks) - 0.5) / (72.0 + ring * 36.0) * TAU * r, 0.0011);
  light += outside * tick * step(0.012, r - inner) * step(r - inner, 0.03) * mix(tone, white, 0.3) * 0.7;
  light += outside * stroke(r - inner, 0.0014) * mix(tone, white, 0.3) * 0.7;

  emit(light * calm(uv));
}
`;

export const pdfExport = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  vec3 light = tone * 0.2 * exp(-length(p * vec2(0.9, 1.2)) * 2.8);
  float stack = floor(p.x + 0.5);
  float aside = min(abs(stack), 1.0);
  float presence = 1.0 - 0.35 * aside;
  float clock = time + stack * 1.9;
  p.x -= stack;
  float margin = 1.0 - smoothstep(0.42, 0.5, abs(p.x));
  float rise = fract(clock * 0.22) * 1.5 - 0.25;

  for (float i = 0.0; i < 12.0; i++) {
    float level = i / 11.0;
    float loose = smoothstep(0.35, 1.0, level);
    float lift = loose * loose * (0.05 + 0.016 * sin(clock * 1.1 + i));
    vec2 at = p - vec2(0.0, -0.27 + i * 0.042 + lift);
    float wave = sin(at.x * 17.0 + clock * 1.7 + i * 0.8) + sin(at.x * 29.0 - clock * 1.2 + at.y * 23.0 + i * 2.0) * 0.6;
    at.y += wave * 0.02 * loose * loose;
    float d = (abs(at.x) / 0.43 + abs(at.y) / 0.17 - 1.0) * 0.14;
    float inside = disc(d);
    float scan = exp(-pow((level - rise) * 7.0, 2.0));

    light *= 1.0 - inside * 0.62;
    light += inside * tone * (0.025 + 0.07 * level + scan * 0.16) * presence;
    light += stroke(d, 0.0016 + 0.001 * scan) * mix(tone * (0.5 + 0.5 * level), mix(tone, white, 0.6), scan) * (0.8 + scan) * presence;
    light += exp(-abs(d) * 60.0) * tone * (0.1 + scan * 0.4) * presence * margin;
    if (i == 11.0) {
      float ripple = length(at * vec2(1.0, 2.5)) * 17.0 - clock * 1.2;
      light += inside * pow(0.5 + 0.5 * sin(ripple * TAU * 0.5), 8.0) * mix(tone, white, 0.5) * 0.45 * presence;
    }
  }

  for (float k = 0.0; k < 34.0; k++) {
    float phase = fract(clock * (0.09 + 0.07 * hash(vec2(k, 2.0))) + hash(vec2(k, 1.0)));
    vec2 at = vec2((hash(vec2(k, 3.0)) - 0.5) * 0.7 * (1.0 - phase * 0.3), 0.44 - phase * 0.24);
    float d = abs(p.x - at.x) + abs(p.y - at.y);
    light += disc(d - 0.007 * phase) * mix(tone, white, 0.5) * sin(phase * 3.14159) * 0.85 * presence;
  }

  emit(light * calm(uv));
}
`;

export const background = `
float wheel(vec2 p, float radius, float teeth, float phase) {
  float a = atan(p.y, p.x);
  float tooth = smoothstep(-0.45, 0.45, cos((a + phase) * teeth));
  return length(p) - radius - (tooth - 0.5) * 0.034;
}

vec3 gear(vec2 p, float radius, float teeth, float phase, vec3 tone, vec3 white) {
  if (dot(p, p) > (radius + 0.12) * (radius + 0.12)) return vec3(0.0);
  float rim = wheel(p, radius, teeth, phase);
  float r = length(p);
  float a = atan(p.y, p.x) + phase;
  float window_ = max(abs(r - radius * 0.55) - radius * 0.22, (0.45 - abs(sin(a * 2.5))) * r * 0.5);
  float body = max(rim, -window_);
  vec3 light = disc(body) * tone * (0.14 + 0.12 * smoothstep(-0.5, 0.8, p.y / radius));
  light += stroke(body, 0.002) * mix(tone, white, 0.35);
  light += stroke(r - radius * 0.85, 0.001) * tone * 0.5;
  light += stroke(r - radius * 0.16, 0.0032) * mix(tone, white, 0.5);
  light += disc(r - radius * 0.06) * white;
  light += step(0.0, rim) * exp(-max(rim, 0.0) * 45.0) * tone * 0.2;
  return light;
}

struct Cog {
  vec2 at;
  float teeth;
  float phase;
};

Cog mesh(Cog from, float angle, float teeth) {
  vec2 at = from.at + vec2(cos(angle), sin(angle)) * (from.teeth + teeth) * 0.01;
  return Cog(at, teeth, (3.14159 - (angle + from.phase) * from.teeth) / teeth - angle - 3.14159);
}

vec3 cog(vec2 p, Cog which, vec3 tone, vec3 white) {
  return gear(p - which.at, which.teeth * 0.01, which.teeth, which.phase, tone, white);
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = (uv - focus()) * 1.14;
  vec3 light = tone * 0.13 * exp(-length(p) * 2.4);
  float spin = time * 0.16 + (pointer.x - focus().x) * 0.5;

  vec2 big = vec2(-0.07, 0.02);
  Cog drive = Cog(big, 22.0, spin);
  light += cog(p, drive, tone, white);
  light += cog(p, mesh(drive, -0.95, 16.0), tone, white);
  Cog upper = mesh(drive, 0.62, 13.0);
  light += cog(p, upper, tone, white);

  if (p.x > 0.2) {
    Cog near = mesh(upper, -0.25, 22.0);
    Cog low = mesh(near, -0.9, 16.0);
    Cog far = mesh(low, 0.9, 13.0);
    light += cog(p, near, tone, white) + cog(p, low, tone, white) + cog(p, far, tone, white);
    light += cog(p, mesh(far, 1.2, 20.0), tone, white) + cog(p, mesh(far, -0.8, 18.0), tone, white);
  } else if (p.x < -0.12) {
    Cog near = mesh(drive, 2.7, 15.0);
    Cog wide = mesh(near, 3.5, 20.0);
    light += cog(p, near, tone, white) + cog(p, wide, tone, white);
    Cog high = mesh(wide, 2.2, 13.0);
    Cog low = mesh(wide, 4.2, 16.0);
    light += cog(p, high, tone, white) + cog(p, low, tone, white);
    light += cog(p, mesh(low, 2.9, 22.0), tone, white);
  }

  float r = length(p - big);
  float a = fract(atan(p.x - big.x, p.y - big.y) / TAU);
  float dial = stroke((fract(a * 60.0) - 0.5) / 60.0 * TAU * r, 0.0012);
  light += dial * step(0.45, r) * step(r, 0.468) * tone * 0.7;
  float hand = fract(time / 12.0);
  float lag = fract(hand - a);
  light += exp(-lag * 7.0) * stroke(r - 0.49, 0.0026) * mix(tone, white, exp(-lag * 30.0)) * 1.3;
  for (float k = 0.0; k < 4.0; k++) {
    float at = k * 0.25 + 0.08;
    vec2 job = big + vec2(sin(at * TAU), cos(at * TAU)) * 0.49;
    float ran = exp(-fract(hand - at) * 9.0);
    light += disc(length(p - job) - 0.012) * mix(tone, white, ran) * (0.5 + ran);
    light += stroke(length(p - job) - 0.016 - (1.0 - ran) * 0.05, 0.0012) * ran * tone;
  }

  emit(light * calm(uv));
}
`;

export const connectivity = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float cycle = mod(time, 10.0);
  float online = 1.0 - smoothstep(6.4, 6.8, cycle) * (1.0 - smoothstep(8.4, 9.0, cycle));
  float surge = exp(-max(cycle - 9.0, 0.0) * 3.0) * step(9.0, cycle);
  float post = clamp(halfWidth() * 0.56, 0.17, 0.6);
  vec2 left = vec2(-post, -0.08 + 0.02 * sin(time * 0.9));
  vec2 right = vec2(post, 0.09 + 0.02 * cos(time * 0.7));
  right = mix(right, clamp(pointer - focus(), vec2(0.05, -0.3), vec2(post + 0.15, 0.3)), stir * 0.7);
  float edge = max(halfWidth(), post) + 0.16;
  vec2 from = left;
  vec2 to = right;
  float hop = 0.0;
  if (p.x < left.x) {
    from = vec2(-edge, 0.16);
    to = left;
    hop = 1.0;
  } else if (p.x > right.x) {
    from = right;
    to = vec2(edge, -0.17);
    hop = 2.0;
  }
  vec2 axis = to - from;
  float reach = length(axis);
  vec2 dir = axis / reach;
  vec2 local = vec2(dot(p - from, dir), dot(p - from, vec2(-dir.y, dir.x)));
  float t = local.x / reach;
  float sag = min(1.0, reach / 0.6);
  vec3 light = tone * 0.14 * exp(-length(p) * 2.6);

  for (float i = 0.0; i < 7.0; i++) {
    float arch = sin(clamp(t, 0.0, 1.0) * 3.14159);
    float jag = fbm(vec2(t * reach * 10.0 - time * (1.6 + 0.3 * i), i * 9.0 + hop * 71.0 + time * 1.3)) - 0.5;
    float fine = noise(vec2(t * reach * 50.0 + time * 7.0, i * 3.0 + hop * 71.0)) - 0.5;
    float bow = (i - 3.0) * 0.052;
    float y = arch * sag * (bow + jag * 0.21 + fine * 0.022);
    float d = abs(local.y - y);
    float main_ = i == 3.0 ? 1.0 : 0.0;
    float within = step(0.0, t) * step(t, 1.0);
    float linked = within * max(mix(1.0 - smoothstep(0.16, 0.26, min(t, 1.0 - t)), 1.0, online), min(hop, 1.0));
    float flicker = 0.6 + 0.4 * noise(vec2(time * 9.0, i * 5.0));
    float power = (0.55 + main_ * 0.6 + surge * 1.5) * flicker;
    light += stroke(d, 0.0008 + 0.0012 * main_) * mix(tone, white, 0.35 + 0.5 * main_) * power * linked;
    light += exp(-d * 75.0) * tone * 0.3 * power * linked;
  }

  for (float side = 0.0; side < 2.0; side++) {
    vec2 centre = side < 0.5 ? left : right;
    vec2 at = p - centre;
    float r = length(at);
    float a = atan(at.y, at.x);
    float boil = fbm(vec2(a * 3.0 + side * 9.0, time * 1.2)) - 0.5;
    float shell = r - 0.075 - boil * 0.025;
    light *= 1.0 - 0.8 * disc(shell);
    light += disc(shell) * tone * (0.14 + 0.5 * pow(r / 0.08, 3.0));
    light += stroke(shell, 0.0026) * mix(tone, white, 0.6) * 1.2;
    light += exp(-max(shell, 0.0) * 21.0) * step(0.0, shell) * tone * (0.55 + surge);
    light += exp(-r * 34.0) * white * (0.7 + surge);
    for (float k = 1.0; k <= 3.0; k++) {
      float spin = fract(a / TAU + time * (0.08 + 0.04 * k) * (side * 2.0 - 1.0) + k * 0.3);
      light += stroke(r - 0.085 - k * 0.028, 0.001) * smoothstep(0.55, 0.0, spin) * tone * (0.75 - k * 0.15);
    }
  }

  emit(light * calm(uv));
}
`;

export const deepLinks = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 sway = vec2(0.045 * sin(time * 0.43), 0.035 * cos(time * 0.57));
  sway += clamp(pointer - focus(), -0.4, 0.4) * 0.18;
  vec2 p = uv - focus();
  float outer = length(p);
  vec2 q = p - sway * (1.0 - smoothstep(0.0, 1.0, outer));
  float r = length(q);
  float a = atan(q.y, q.x) / TAU + 0.5;
  float depth = 0.16 / (r + 0.012);
  float z = depth + time * 0.85;
  float twist = a + depth * 0.035 + time * 0.012;
  float rim = length(vec2(halfWidth(), 0.5));
  float fog = smoothstep(0.015, 0.17, r) * mix(1.0, 0.55, smoothstep(0.3, 0.8, outer));

  const float lanes = 36.0;
  float lane = floor(fract(twist) * lanes);
  float across = abs(fract(fract(twist) * lanes) - 0.5) / lanes * TAU * r;
  float run = fract(z * (0.16 + 0.1 * hash(vec2(lane, 1.0))) + hash(vec2(lane, 2.0)));
  float streak = exp(-run * 6.0) * smoothstep(0.0, 0.03, run);
  vec3 light = (stroke(across, 0.0012 + r * 0.008) * 2.4 + exp(-across * 60.0) * 0.3) * streak * mix(tone, white, streak * streak) * fog;
  light += stroke(across, 0.0007) * tone * 0.45 * fog;

  float hoop = abs(fract(z * 0.8) - 0.5) / 0.8;
  float thickness = hoop * (r + 0.012) * (r + 0.012) / 0.16;
  light += (stroke(thickness, 0.0018 + r * 0.007) * (0.8 + r * 1.6) + exp(-thickness * 60.0) * 0.2) * tone * fog;

  const float span_ = 2.6;
  float turn = floor(time / span_);
  float t = fract(time / span_);
  float chosen = hash(vec2(turn, 7.0));
  float path = abs(fract(twist - chosen + 0.5) - 0.5) * TAU * r;
  float headRadius = rim * pow(1.0 - smoothstep(0.0, 0.62, t), 2.0);
  float trail = step(headRadius, r) * exp(-(r - headRadius) * 6.0) * (1.0 - smoothstep(0.62, 0.95, t));
  light += (stroke(path, 0.002 + r * 0.012) * 1.6 + exp(-path * 45.0) * 0.45) * trail * mix(tone, white, 0.6);
  light += exp(-length(q - vec2(cos((chosen - depth * 0.035 - time * 0.012 - 0.5) * TAU), sin((chosen - depth * 0.035 - time * 0.012 - 0.5) * TAU)) * headRadius) * 36.0) * white * step(t, 0.64) * 1.2;

  float arrive = step(0.62, t) * exp(-(t - 0.62) * 9.0);
  light += exp(-r * 24.0) * mix(tone, white, 0.5) * (0.65 + arrive * 2.0);
  light += stroke(r - (t - 0.62) * 0.9, 0.003) * step(0.62, t) * (1.0 - smoothstep(0.62, 1.0, t)) * white;
  light += exp(-outer * 2.8) * tone * 0.1;

  emit(light * calm(uv));
}
`;

export const deviceInfo = `
float surface(vec3 at) {
  float swell = sin(at.x * 13.0 + time * 1.1) * sin(at.y * 11.0 - time * 0.9) * sin(at.z * 12.0 + time * 0.7);
  float broad = sin(at.x * 6.0 - time * 0.5) * sin(at.z * 7.0 + time * 0.6);
  return length(at) - 0.3 - swell * 0.045 - broad * 0.018;
}

void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float r = length(p);
  vec3 light = tone * 0.28 * exp(-max(r - 0.3, 0.0) * 10.0) * smoothstep(0.1, 0.3, r);
  float spin = time * 0.22 + (pointer.x - focus().x) * 1.4;
  float hit = 0.0;

  if (r < 0.39) {
    float z = 0.42;
    for (int i = 0; i < 56; i++) {
      vec3 at = vec3(p, z);
      at.yz = rotate(0.42) * at.yz;
      at.xz = rotate(spin) * at.xz;
      float d = surface(at);
      if (d < 0.0012) {
        const float e = 0.003;
        vec3 normal = normalize(vec3(
          surface(at + vec3(e, 0.0, 0.0)) - d,
          surface(at + vec3(0.0, e, 0.0)) - d,
          surface(at + vec3(0.0, 0.0, e)) - d));
        float rim = pow(1.0 - clamp(z / 0.33, 0.0, 1.0), 2.0);
        float height = length(at) - 0.3;
        float levels = at.y * 38.0;
        float line = 1.0 - smoothstep(0.06, 0.2, abs(fract(levels) - 0.5));
        float meridian = 1.0 - smoothstep(0.03, 0.1, abs(fract(atan(at.z, at.x) / TAU * 24.0) - 0.5));
        float lambert = max(0.0, dot(normal, normalize(vec3(-0.6, 0.6, 0.35))) * 0.5 + 0.5);
        float scan = exp(-pow((p.y - 0.36 * sin(time * 0.7)) * 22.0, 2.0));
        light = tone * (0.04 + lambert * lambert * 0.2 + rim * 0.75);
        light += line * mix(tone, white, clamp(height * 14.0, 0.0, 1.0)) * (0.25 + lambert * 0.6 + height * 5.0);
        light += meridian * tone * 0.22;
        light += scan * (line * 1.2 + 0.15) * white;
        hit = 1.0;
        break;
      }
      z -= max(d * 0.62, 0.002);
      if (z < -0.42) break;
    }
  }

  for (float k = 0.0; k < 7.0; k++) {
    float wide = max(k - 2.0, 0.0);
    bool near = k < 3.0;
    vec2 tilted = rotate(near ? 0.3 - k * 0.55 : 0.16 - 0.32 * mod(k, 2.0)) * p;
    vec2 radii = near ? vec2(0.43 + k * 0.035, 0.1 + k * 0.055) : vec2(0.44 + wide * 0.19, 0.2 + wide * 0.095);
    vec2 ring = tilted / radii;
    float span_ = length(ring);
    float d = near ? (span_ - 1.0) * 0.14 : (span_ - 1.0) * span_ / max(length(ring / radii), 0.001);
    float a = atan(ring.y, ring.x) / TAU;
    float behind = step(0.0, tilted.y) * hit;
    float dots = step(0.55, fract(a * (near ? 90.0 - k * 20.0 : 90.0 + wide * 40.0) - time * (near ? 0.6 - k * 0.3 : 0.4)));
    float lag = fract(time * (near ? 0.13 + k * 0.05 : 0.1 - wide * 0.012) - a + wide * 0.31);
    light += (stroke(d, 0.0011) * dots * tone * 0.55 + exp(-lag * (near ? 16.0 : 9.0)) * smoothstep(0.0, 0.008, lag) * exp(-abs(d) * 120.0) * mix(tone, white, exp(-lag * 40.0)) * 1.4) * (1.0 - behind);
  }

  emit(light * calm(uv));
}
`;

export const inAppReview = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  vec2 q = vec2(p.x, p.y * 1.22);
  float r = length(q);
  float a = atan(q.y, q.x);
  float cycle = mod(time, 9.0);
  float fall = 1.0 - smoothstep(8.0, 9.0, cycle);
  float wind = log(r + 0.035) * 1.5;
  float spin = time * 0.28;
  float turned = a + wind - spin;
  float arm = floor(mod(turned / TAU * 5.0 + 0.5, 5.0));
  float shape = pow(0.5 + 0.5 * cos(turned * 5.0), 3.0);
  float start = 0.4 + arm * 0.9;
  float lit = smoothstep(start, start + 0.7, cycle) * fall;
  lit = max(lit, stir * step(arm, floor((pointer.x - focus().x + 0.42) * 5.95)));
  float all = smoothstep(4.8, 5.4, cycle) * fall;

  float clouds = fbm(vec2(mod(turned + TAU / 10.0, TAU / 5.0) * 4.0 + arm * 13.0, r * 17.0 - time * 0.25));
  float reach = length(vec2(halfWidth(), 0.61));
  float far = r / (1.0 + max(r - 0.2, 0.0) * 1.2);
  float body = shape * exp(-far * 4.6) * (0.35 + 1.5 * clouds * clouds);
  float edge = smoothstep(max(reach * 1.25, 0.6), 0.02, r);
  vec3 light = mix(tone * 0.55, mix(tone, white, 0.2), lit) * body * (1.0 + lit * 2.2) * edge * 1.5;
  float filament = pow(0.5 + 0.5 * cos(turned * 5.0 + (clouds - 0.5) * 3.0), 26.0);
  light += filament * exp(-far * 3.4) * mix(tone, white, lit * 0.8) * (0.25 + lit * 0.95) * edge;

  float shell = floor(r * 34.0);
  float columns = shell > 24.0 ? 270.0 : shell > 12.0 ? 180.0 : 90.0;
  vec2 polar = vec2((a + wind * 0.75 - spin) / TAU * columns, r * 34.0);
  vec2 id = floor(polar);
  id.x = mod(id.x, columns);
  vec2 local = fract(polar) - 0.5 - (vec2(hash(id), hash(id + 3.0)) - 0.5) * 0.6;
  float twinkle = 0.6 + 0.4 * sin(time * 2.0 + hash(id + 7.0) * TAU);
  float speck = exp(-dot(local, local) * 45.0) * step(0.62, hash(id + 11.0));
  light += speck * twinkle * mix(tone, white, 0.4 + 0.6 * lit) * (0.25 + shape * (0.7 + lit)) * edge * 1.3;

  light += exp(-r * 17.0) * mix(tone, white, 0.55) * (0.9 + all * 0.8);
  light += exp(-r * 6.0) * tone * (0.2 + all * 0.45);
  float burst = clamp((cycle - 4.9) / 1.8, 0.0, 1.0);
  light += step(0.001, burst) * stroke(r - burst * reach, 0.003) * (1.0 - burst) * mix(tone, white, 0.5) * 1.5;

  emit(light * calm(uv));
}
`;

export const logging = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  vec3 light = tone * 0.12 * exp(-length(p) * 2.4);
  float scroll = time * 0.9;
  float shift = fract(scroll);

  for (float i = 0.0; i < 34.0; i++) {
    float record = i - floor(scroll);
    float near = (i + shift) / 34.0;
    float wide = 0.34 + 0.16 * near;
    float x = p.x / wide;
    float column = floor(x / 1.9 + 0.5);
    float along = x - column * 1.9;
    float base = 0.3 - pow(near, 1.25) * 0.69;
    float middle = (hash(vec2(record, 1.0 + column * 17.0)) - 0.5) * 0.45;
    float envelope = exp(-pow((along - middle) * 2.7, 2.0)) * (1.0 - smoothstep(0.78, 0.95, abs(along)));
    float jagged = noise(vec2(x * 9.0 + record * 7.31, record * 1.7)) * 0.7 + noise(vec2(x * 26.0 - record * 3.1, time * 0.6)) * 0.3;
    float height = envelope * jagged * jagged * (0.1 + 0.13 * near) + noise(vec2(x * 40.0, record)) * 0.005;
    float y = base + height;
    float under = step(p.y, y);
    light *= 1.0 - under * 0.78;

    float d = abs(p.y - y);
    float fade = smoothstep(0.0, 0.08, near) * (1.0 - smoothstep(0.93, 1.0, near));
    float redacted = step(0.8, hash(vec2(record, 5.0 + column * 17.0)));
    float from = hash(vec2(record, 6.0 + column * 17.0)) * 0.9 - 0.7;
    float blocked = redacted * step(from, along) * step(along, from + 0.5);
    float peak = clamp(height * 9.0, 0.0, 1.0);
    vec3 paint = mix(tone * 0.75, mix(tone, white, 0.8), peak);
    light += (stroke(d, 0.0009 + 0.0009 * near) + exp(-d * 120.0) * peak * 0.45) * paint * (0.4 + 0.9 * near) * fade * (1.0 - blocked);
    float bar = max(abs(p.y - base - 0.004) - 0.0065, max(from - along, along - from - 0.5) * wide);
    float hatch = step(0.5, fract((p.x + p.y) * 90.0));
    light += redacted * disc(bar) * mix(tone * 0.35, mix(tone, white, 0.4), hatch) * fade;
  }

  emit(light * calm(uv));
}
`;

export const share = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  vec2 p = uv - focus();
  float r = length(p);
  vec3 light = tone * 0.2 * exp(-r * 3.2);
  vec2 touch = pointer - focus();

  const float turns = 0.38196601125;
  const float area = 0.2025 / 260.0;
  float flow = time * 9.1;
  float born = mod(floor(flow), 10946.0);
  float grown = fract(flow);
  float drift = time * 0.12 / TAU;
  float count = r * r / area;
  float order = max(2.0, floor(log(5.3 * sqrt(count + 1.0)) / log(1.61803398875)));
  float small = floor(pow(1.61803398875, order) / 2.2360679775 + 0.5);
  float large = floor(pow(1.61803398875, order + 1.0) / 2.2360679775 + 0.5);
  float smallTurn = fract(small * turns + 0.5) - 0.5;
  float largeTurn = fract(large * turns + 0.5) - 0.5;
  float around = fract(atan(p.y, p.x) / TAU - drift + fract(born * turns));
  vec2 corner = floor(vec2(around * large - largeTurn * (count - grown), smallTurn * (count - grown) - around * small) / (smallTurn * large - largeTurn * small));

  for (float i = 0.0; i < 16.0; i++) {
    vec2 step_ = corner + vec2(mod(i, 4.0), floor(i / 4.0)) - 1.0;
    float index = step_.x * small + step_.y * large;
    if (index < 0.0) continue;
    float phase = (index + grown) / 260.0;
    float radius = sqrt(phase) * 0.45;
    float angle = (fract(index * turns) - fract(born * turns) + drift) * TAU;
    vec2 at = vec2(cos(angle), sin(angle)) * radius;
    at += (at - touch) * exp(-length(at - touch) * 11.0) * 0.45 * stir;
    float d = length(p - at);
    float beyond = max(sqrt(phase) - 1.0, 0.0);
    float crest = min(phase, 1.0) * 26.0 + beyond * 52.0;
    float wave = pow(0.5 + 0.5 * sin(crest - time * 3.2), 4.0);
    float grownUp = min(phase, 1.0);
    float fade = smoothstep(0.0, 0.04, phase) * (1.0 - 0.4 * smoothstep(0.6, 3.0, phase));
    float size_ = 0.0035 + 0.0125 * grownUp * (1.0 - grownUp * 0.45) + wave * 0.0045;
    light += disc(d - size_) * mix(tone * 0.6, mix(tone, white, 0.65), wave) * (0.45 + wave * 0.8) * fade;
    light += exp(-d * 80.0) * tone * wave * 0.22 * fade;
  }

  float brink = max(length(vec2(halfWidth(), 0.5)), 0.5);
  for (float k = 0.0; k < 4.0; k++) {
    float grow = fract(time * 0.24 / brink + k / 4.0);
    light += stroke(r - grow * brink, 0.0014) * (1.0 - grow) * tone * 0.7;
  }
  light += disc(r - 0.022) * white * 1.4;
  light += exp(-r * 26.0) * mix(tone, white, 0.5);

  emit(light * calm(uv));
}
`;

export const wakeLock = `
void main() {
  vec2 uv = screen();
  vec3 tone = srgb(tint);
  vec3 white = srgb(bright);
  float horizon = -0.2;
  float x = uv.x - focus().x;
  float awake = 0.35 + 0.65 * stir;
  vec2 sun = vec2(x, uv.y - (horizon + mix(0.07, 0.22, stir) + 0.008 * sin(time * 0.8)));
  float r = length(sun);
  float radius = 0.2;
  float above = step(horizon, uv.y);

  vec3 light = tone * exp(-max(uv.y - horizon, 0.0) * 5.0) * mix(0.45, 1.0, exp(-x * x * 1.6)) * 0.34 * awake * above;
  float body = disc(r - radius) * above;
  float height = clamp((sun.y + radius) / (2.0 * radius), 0.0, 1.0);
  float slit = step(0.34 * (1.0 - height), fract(sun.y * 34.0 - time * 0.45));
  light += body * slit * mix(tone * 0.9, white, height * height) * (0.75 + 0.75 * awake);
  light += tone * exp(-max(r - radius, 0.0) * 13.0) * 0.55 * awake * above * (1.0 - body);

  float pulse = fract(r * 5.0 - time * 0.22);
  light += stroke((pulse - 0.5) / 5.0, 0.001) * tone * mix(0.3, 1.0, exp(-r * 2.2)) * step(radius + 0.04, r) * above * (0.35 + stir);

  float rays = pow(noise(vec2(atan(sun.x, sun.y) * 9.0 + 40.0, time * 0.18)), 3.0);
  light += rays * tone * exp(-max(r - radius, 0.0) * 4.0) * step(radius, r) * 0.55 * awake * above;

  float depth = horizon - uv.y;
  if (depth > 0.0) {
    float band = depth * (38.0 + 30.0 / (depth * 9.0 + 0.4));
    float wave = noise(vec2(x * 9.0 + sin(time * 0.3) * 2.0, band * 0.5 - time * 0.7));
    float crest = smoothstep(0.55, 0.8, noise(vec2(x * 14.0, band - time * 1.1)));
    float spread = (x + (wave - 0.5) * 0.09) / (0.07 + depth * 0.5);
    float column = exp(-spread * spread);
    light += crest * column * mix(tone, white, 0.4) * awake * 1.5 * exp(-depth * 1.8);
    light += column * tone * exp(-depth * 4.0) * 0.3 * awake;
    float swell = smoothstep(0.62, 0.9, noise(vec2(x * 3.0 / (0.25 + depth) - time * 0.25, band * 3.0 - time * 1.4)));
    light += swell * (1.0 - column) * mix(tone, white, 0.15) * awake * 1.15 * smoothstep(0.0, 0.02, depth) * exp(-depth * 3.2);
  }
  light += stroke(uv.y - horizon, 0.0016) * mix(tone, white, 0.4) * mix(0.4, 1.0, exp(-x * x * 3.0)) * 1.3;

  vec2 cell = floor(gl_FragCoord.xy / 3.0);
  float star = step(0.9972, hash(cell)) * step(horizon + 0.1, uv.y) * step(radius + 0.08, r);
  light += star * white * (1.0 - 0.75 * stir) * (0.45 + 0.3 * sin(time * 1.3 + hash(cell + 4.0) * TAU));

  emit(light * calm(uv));
}
`;
