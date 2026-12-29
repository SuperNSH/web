export type Point = { x: number; y: number };
export type Bounds = { x: number; y: number; width: number; height: number };

const CANDIDATES = 120;
const SPACING_SHARE = 0.7;
const TRAVEL_SHARE = 0.3;
const BEND_SHARE = 0.16;
const PATH_STEPS = 12;

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const minimumTravel = (bounds: Bounds) => Math.min(bounds.width, bounds.height) * TRAVEL_SHARE;

export const minimumSpacing = (bounds: Bounds, count: number) =>
  Math.sqrt((bounds.width * bounds.height) / Math.max(1, count)) * SPACING_SHARE;

export function arrangeStars(from: readonly Point[], bounds: Bounds, random: () => number = Math.random): Point[] {
  const travel = minimumTravel(bounds);
  const spacing = minimumSpacing(bounds, from.length);
  const placed: Point[] = [];
  for (const current of from) {
    let best: Point = { x: bounds.x, y: bounds.y };
    let bestScore = Number.NEGATIVE_INFINITY;
    for (let attempt = 0; attempt < CANDIDATES; attempt++) {
      const candidate = { x: bounds.x + random() * bounds.width, y: bounds.y + random() * bounds.height };
      const gap = Math.min(spacing, ...placed.map((other) => distance(candidate, other)));
      const moved = distance(candidate, current);
      const score = moved >= travel ? gap : moved - travel;
      if (score > bestScore) {
        best = candidate;
        bestScore = score;
      }
      if (score >= spacing) break;
    }
    placed.push(best);
  }
  return placed;
}

export function glidePath(start: Point, end: Point, side: 1 | -1): Point[] {
  const control = {
    x: (start.x + end.x) / 2 - (end.y - start.y) * BEND_SHARE * side,
    y: (start.y + end.y) / 2 + (end.x - start.x) * BEND_SHARE * side,
  };
  return Array.from({ length: PATH_STEPS + 1 }, (_, step) => {
    const t = step / PATH_STEPS;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    return { x: a * start.x + b * control.x + c * end.x, y: a * start.y + b * control.y + c * end.y };
  });
}
