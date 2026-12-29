import { describe, expect, test } from "bun:test";
import {
  arrangeStars,
  distance,
  glidePath,
  minimumSpacing,
  minimumTravel,
  type Bounds,
  type Point,
} from "../src/lib/star-field";

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

function expectInside(stars: Point[], bounds: Bounds) {
  for (const star of stars) {
    expect(star.x).toBeGreaterThanOrEqual(bounds.x);
    expect(star.x).toBeLessThanOrEqual(bounds.x + bounds.width);
    expect(star.y).toBeGreaterThanOrEqual(bounds.y);
    expect(star.y).toBeLessThanOrEqual(bounds.y + bounds.height);
  }
}

function expectMoved(before: Point[], after: Point[], travel: number) {
  for (const [i, star] of after.entries()) expect(distance(star, before[i])).toBeGreaterThanOrEqual(travel);
}

function expectSpread(stars: Point[], spacing: number) {
  const gaps = stars.flatMap((star, i) => stars.slice(0, i).map((other) => distance(star, other)));
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(spacing);
}

const fields: Record<string, Bounds> = {
  desktop: { x: 2, y: 20, width: 96, height: 60 },
  phone: { x: 27, y: 18, width: 46, height: 110 },
};

describe("star field", () => {
  for (const [name, bounds] of Object.entries(fields)) {
    test(`rearranges inside the ${name} field, far from before and unclumped`, () => {
      for (let seed = 1; seed <= 25; seed++) {
        const random = seeded(seed);
        let stars = Array.from({ length: 26 }, () => ({ x: random() * 100, y: random() * 100 }));
        for (let change = 0; change < 4; change++) {
          const next = arrangeStars(stars, bounds, random);
          expectInside(next, bounds);
          expectMoved(stars, next, minimumTravel(bounds));
          expectSpread(next, minimumSpacing(bounds, next.length) / 2);
          stars = next;
        }
      }
    });
  }

  test("glides from the start to the end along a bend", () => {
    const path = glidePath({ x: 0, y: 0 }, { x: 10, y: 0 }, 1);
    expect(path[0]).toEqual({ x: 0, y: 0 });
    expect(path.at(-1)).toEqual({ x: 10, y: 0 });
    expect(path[path.length >> 1].y).toBeGreaterThan(0);
  });
});
