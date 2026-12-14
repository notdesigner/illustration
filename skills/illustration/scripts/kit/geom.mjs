export const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

export const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Sample points of a closed ellipse, turned by `turnDeg` about its centre. */
export function ellipsePoints(c, rx, ry, turnDeg, stepDeg = 3) {
  const rot = (turnDeg * Math.PI) / 180;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts = [];
  for (let deg = 0; deg < 360; deg += stepDeg) {
    const t = (deg * Math.PI) / 180;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    pts.push({ x: c.x + x * cr - y * sr, y: c.y + x * sr + y * cr });
  }
  return pts;
}
