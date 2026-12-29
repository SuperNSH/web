export const stage = `
vec2 focus() {
  return vec2(0.22 * size.x / size.y, -0.025);
}

float calm(vec2 uv) {
  return mix(0.3, 1.0, smoothstep(-0.55, 0.14, uv.x));
}

float stroke(float d, float width) {
  float pixel = 1.0 / size.y;
  return 1.0 - smoothstep(width - pixel, width + pixel, abs(d));
}

float disc(float d) {
  float pixel = 1.0 / size.y;
  return 1.0 - smoothstep(-pixel, pixel, d);
}

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 from = p - a;
  vec2 along = b - a;
  return length(from - along * clamp(dot(from, along) / max(dot(along, along), 0.000001), 0.0, 1.0));
}

float box(vec2 p, vec2 extent, float round_) {
  vec2 q = abs(p) - extent + round_;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round_;
}

mat2 rotate(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}

float star(vec2 p, float radius, float waist) {
  vec2 k1 = vec2(0.809016994375, -0.587785252292);
  vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= radius;
  vec2 ba = waist * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, radius);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
`;
