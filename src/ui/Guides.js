/**
 * Cake Factory – Sweet Automation
 * © 2026 Brakeco Games. All rights reserved.
 *
 * "Show me how" guides for the scripted orders that need cutting / combining.
 * Each guide is a top-view schematic of a line that is PROVEN to work (the same
 * layouts are built and completed in tests/guides.test.js) plus short steps.
 */
import { FLAVORS } from '../cakes/CakeModel.js';

const C = { oven: '#ff6f9f', cutter: '#5fb3ff', rotator: '#a58cff', combiner: '#ff6f9f', trash: '#8aa0b5', delivery: '#4fd3a0', belt: '#2f6fc4' };

function el(kind, x, y, w, h, label, sub = '') {
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${C[kind]}" stroke="#4a2c3a" stroke-opacity=".25"/>
    <text x="${x + w / 2}" y="${y + h / 2 + (sub ? -2 : 4)}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${label}</text>
    ${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 11}" text-anchor="middle" font-size="9" fill="#fff">${sub}</text>` : ''}</g>`;
}
/** Polyline belt with an arrow head. */
function belt(points, label = '') {
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  const [a, b] = points.slice(-2);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const hx = b[0] - Math.cos(ang) * 7, hy = b[1] - Math.sin(ang) * 7;
  const px = Math.cos(ang + Math.PI / 2) * 4, py = Math.sin(ang + Math.PI / 2) * 4;
  return `<path d="${d}" fill="none" stroke="${C.belt}" stroke-width="5" stroke-linejoin="round" stroke-opacity=".85"/>
    <path d="M${b[0]} ${b[1]} L${hx + px} ${hy + py} L${hx - px} ${hy - py} Z" fill="${C.belt}"/>
    ${label}`;
}
/** Small cake icon: which quadrants (TL,TR,BR,BL) of which flavor. */
function cake(x, y, quads, r = 10) {
  const seg = [[-Math.PI, -Math.PI / 2], [-Math.PI / 2, 0], [0, Math.PI / 2], [Math.PI / 2, Math.PI]];
  return `<g>${quads.map((f, i) => {
    if (!f) return '';
    const [a0, a1] = seg[i];
    const p = (a) => `${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`;
    return `<path d="M${x} ${y} L${p(a0)} A${r} ${r} 0 0 1 ${p(a1)} Z" fill="${FLAVORS[f].color}" stroke="#fff" stroke-width="1"/>`;
  }).join('')}</g>`;
}
const exitTag = (x, y, t, col) => `<text x="${x}" y="${y}" font-size="10" font-weight="800" fill="${col}">${t}</text>`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" class="guide-svg" role="img">${body}</svg>`;

const V = 'vanilla', CH = 'chocolate';

export const GUIDES = {
  o4_half_moon: {
    svg: svg(430, 130, [
      el('oven', 8, 30, 74, 40, 'Oven', 'Vanilla'), belt([[82, 50], [118, 50]]),
      el('cutter', 118, 20, 62, 84, 'Cutter'), exitTag(184, 44, 'L', '#25a874'), exitTag(184, 90, 'R', '#d94a7c'),
      belt([[180, 42], [330, 42]]), cake(255, 26, [V, null, null, V]),
      belt([[180, 86], [228, 86]]), el('trash', 228, 70, 56, 32, 'Trash'), cake(205, 104, [null, V, V, null]),
      el('delivery', 330, 22, 92, 40, 'Delivery'),
    ].join('')),
    steps: [
      'The Cutter splits a cake: the LEFT half leaves its <b>L</b> exit, the RIGHT half its <b>R</b> exit.',
      'L exit → belt → Delivery Station.',
      'R exit → a <b>Trash Bin</b> right in front of it. Every exit needs somewhere to go, or the cutter stops.',
    ],
  },
  o3_half_and_half: {
    svg: svg(470, 240, [
      el('oven', 8, 28, 74, 40, 'Oven', 'Vanilla'), belt([[82, 48], [112, 48]]),
      el('cutter', 112, 18, 62, 84, 'Cutter'), exitTag(178, 40, 'L', '#25a874'), exitTag(178, 92, 'R', '#d94a7c'),
      belt([[174, 38], [300, 38]]), cake(240, 22, [V, null, null, V]),
      belt([[174, 84], [214, 84]]), el('trash', 214, 68, 56, 32, 'Trash'),
      el('oven', 8, 148, 74, 40, 'Oven', 'Chocolate'), belt([[82, 168], [112, 168]]),
      el('cutter', 112, 138, 62, 84, 'Cutter'), exitTag(178, 160, 'L', '#25a874'), exitTag(178, 212, 'R', '#d94a7c'),
      belt([[174, 158], [214, 158]]), el('trash', 214, 142, 56, 32, 'Trash'),
      belt([[174, 204], [286, 204], [286, 86], [300, 86]]), cake(250, 220, [null, CH, CH, null]),
      el('combiner', 300, 18, 66, 90, 'Combiner'), exitTag(304, 32, 'main', '#fff'), exitTag(304, 100, 'side', '#fff'),
      belt([[366, 50], [392, 50]]), el('delivery', 392, 30, 72, 40, 'Delivery'), cake(429, 92, [V, CH, CH, V], 13),
    ].join('')),
    steps: [
      'Two ovens: click one and pick <b>Vanilla</b>, the other <b>Chocolate</b> (brown frosting is not chocolate cake – the flavor comes from the oven). Each feeds its own Cutter.',
      'Vanilla cutter: <b>L</b> exit → Combiner <b>main</b> input. Its <b>R</b> exit → Trash Bin.',
      'Chocolate cutter: <b>R</b> exit → Combiner <b>side</b> input. Its <b>L</b> exit → Trash Bin.',
      'Combiner → Delivery Station. <b>Never</b> send leftover halves back into the line – they get glued to the wrong half.',
    ],
  },
  o6_sunrise: {
    svg: svg(540, 240, [
      el('oven', 8, 28, 74, 40, 'Oven', 'Chocolate'), belt([[82, 48], [112, 48]]),
      el('cutter', 112, 18, 62, 84, 'Cutter'), exitTag(178, 40, 'L', '#25a874'), exitTag(178, 92, 'R', '#d94a7c'),
      belt([[174, 38], [222, 38]]), cake(198, 22, [CH, null, null, CH]),
      el('rotator', 222, 20, 66, 36, 'Rotator', '90° ⟳'), belt([[288, 38], [370, 38]]), cake(330, 22, [CH, CH, null, null]),
      belt([[174, 84], [214, 84]]), el('trash', 214, 68, 56, 32, 'Trash'),
      el('oven', 8, 148, 74, 40, 'Oven', 'Vanilla'), belt([[82, 168], [112, 168]]),
      el('cutter', 112, 138, 62, 84, 'Cutter'), exitTag(178, 160, 'L', '#25a874'), exitTag(178, 212, 'R', '#d94a7c'),
      belt([[174, 158], [214, 158]]), el('trash', 214, 142, 56, 32, 'Trash'),
      belt([[174, 204], [222, 204]]), cake(198, 222, [null, V, V, null]),
      el('rotator', 222, 186, 66, 36, 'Rotator', '90° ⟳'), belt([[288, 204], [356, 204], [356, 86], [370, 86]]), cake(330, 222, [null, null, V, V]),
      el('combiner', 370, 18, 66, 90, 'Combiner'), exitTag(374, 32, 'main', '#fff'), exitTag(374, 100, 'side', '#fff'),
      belt([[436, 50], [462, 50]]), el('delivery', 462, 30, 72, 40, 'Delivery'), cake(499, 92, [CH, CH, V, V], 13),
    ].join('')),
    steps: [
      'Turning a half 90° clockwise: a <b>left</b> half becomes a <b>top</b> half, a <b>right</b> half becomes a <b>bottom</b> half.',
      'Chocolate cutter: <b>L</b> exit → Rotator → Combiner <b>main</b> input. R exit → Trash Bin.',
      'Vanilla cutter: <b>R</b> exit → Rotator → Combiner <b>side</b> input. L exit → Trash Bin.',
      'Combiner → Delivery Station.',
    ],
  },
};

export function guideFor(orderId) { return GUIDES[orderId] || null; }
