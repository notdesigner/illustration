/** Isometric projection. x runs right-down, y left-down, z up; the viewer looks from (+x, +y, +z). */
export const VIEW = { origin: { x: 230, y: 263.5 }, unit: 183.4 };

/** cos 30 degrees: how far one unit along x or y runs across the screen. */
export const COS30 = Math.cos(Math.PI / 6);

/** Project the 3D point [x, y, z] to a frame point { x, y }. */
export function iso(p, view = VIEW) {
  const [x, y, z] = p;
  return {
    x: view.origin.x + (x - y) * COS30 * view.unit,
    y: view.origin.y + ((x + y) * 0.5 - z) * view.unit,
  };
}
