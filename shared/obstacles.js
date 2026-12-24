// Mid-water obstacles, re-rolled every round. `boxes` stop projectiles.

const BUILD = {
  buoy(x, rng) {
    const h = 96 + Math.round(rng() * 46);
    return { type: 'buoy', x, h, floats: true, boxes: [{ x0: x - 15, x1: x + 15, y0: -h, y1: 0 }] };
  },
  crates(x, rng) {
    const count = rng() < 0.5 ? 2 : 3;
    const h = count * 44;
    return { type: 'crates', x, h, count, floats: true, boxes: [{ x0: x - 24, x1: x + 24, y0: -h, y1: 0 }] };
  },
  sandbar(x, rng) {
    const h = 26 + Math.round(rng() * 10);
    const palm = 104 + Math.round(rng() * 30);
    return {
      type: 'sandbar',
      x,
      h,
      palm,
      floats: false,
      boxes: [
        { x0: x - 66, x1: x + 66, y0: -h, y1: 0 },
        { x0: x - 6, x1: x + 6, y0: -palm, y1: -h },
      ],
    };
  },
};

export const OBSTACLE_TYPES = Object.keys(BUILD);
export const buildObstacle = (type, x, rng) => BUILD[type](x, rng);

export function rollObstacles(rng) {
  const pick = () => OBSTACLE_TYPES[Math.floor(rng() * OBSTACLE_TYPES.length)];
  if (rng() < 0.6) return [buildObstacle(pick(), Math.round((rng() - 0.5) * 180), rng)];
  const first = buildObstacle(pick(), Math.round(-70 - rng() * 60), rng);
  const second = buildObstacle(pick(), Math.round(70 + rng() * 60), rng);
  return [first, second];
}
