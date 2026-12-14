// The one fixed style: values measured from the elevenlabs.io/safety drawing language
// and the studio's approved drawings. Two colour tiers instead of opacity.

export const FRAME = { w: 460, h: 527 };

export const STYLE = {
  ground: '#FDFCFC',
  paper: '#FFFFFF',
  ink: '#7B7B7B',
  pale: '#CACACA',
  label: '#AFAFAF',
  value: '#CECECE',
  stroke: 0.764,
  dotStroke: 1.146,
  dotGap: '0.01 3.07',
  marker: 5,
  gridMarker: 2.9,
  construct: '#D3D3D3',
  constructStroke: 0.65,
  anchorDot: 3,
  measureSize: 8.5,
  noteSize: 7.6,
  noteFont: "Inter, 'Helvetica Neue', Arial, sans-serif",
};

/** Style numbers are written with up to three decimals. */
function num(n) {
  return String(Number(n.toFixed(3)));
}

export const ROLES = ['ink', 'pale', 'dotted', 'guide', 'face', 'source', 'target', 'grid', 'label', 'value', 'construct', 'anchor', 'measure'];

/** Style attributes for one role, in the order they are written to the SVG. No opacity is ever used. */
export function attrsFor(role) {
  const line = {
    fill: 'none',
    stroke: STYLE.ink,
    'stroke-width': num(STYLE.stroke),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
  switch (role) {
    case 'ink':
      return line;
    case 'pale':
      return { ...line, stroke: STYLE.pale };
    case 'face':
      return { ...line, fill: STYLE.paper };
    case 'dotted':
      return {
        fill: 'none',
        stroke: STYLE.pale,
        'stroke-width': num(STYLE.dotStroke),
        'stroke-dasharray': STYLE.dotGap,
        'stroke-linecap': 'round',
      };
    case 'guide': // the dotted line's colour and weight, drawn unbroken: a guide cube with solid edges
      return { fill: 'none', stroke: STYLE.pale, 'stroke-width': num(STYLE.dotStroke), 'stroke-linecap': 'round' };
    case 'source':
    case 'grid':
      return { fill: STYLE.pale, stroke: 'none' };
    case 'target':
      return { fill: STYLE.paper, stroke: STYLE.pale, 'stroke-width': num(STYLE.stroke) };
    case 'label':
      return { fill: STYLE.label, 'font-family': STYLE.noteFont, 'font-size': num(STYLE.noteSize) };
    case 'value':
      return { fill: STYLE.value, 'font-family': STYLE.noteFont, 'font-size': num(STYLE.noteSize) };
    case 'construct': // a construction line of the sketch layer: thinner and paler than any line of the figure
      return { fill: 'none', stroke: STYLE.construct, 'stroke-width': num(STYLE.constructStroke), 'stroke-linecap': 'butt' };
    case 'anchor': // the dot on a point a construction line passes
      return { fill: STYLE.ink, stroke: 'none' };
    case 'measure': // a number of the sketch layer
      return { fill: STYLE.ink, 'font-family': STYLE.noteFont, 'font-size': num(STYLE.measureSize) };
    default:
      throw new Error(`unknown role "${role}"`);
  }
}
