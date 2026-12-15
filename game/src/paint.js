// Scene painting: flat, bold, readable at thumbnail size. Every prop is
// drawn from primitives in its two colors plus a pattern, and most props
// are asymmetric so the Flip trick is honestly visible.
import { WORLDS } from './catalog.js';
import { PANEL_W, PANEL_H } from './boards.js';

function circ(g, x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function rect(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
function tri(g, x1, y1, x2, y2, x3, y3, fill) {
  g.fillStyle = fill; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); g.fill();
}
function line(g, x1, y1, x2, y2, stroke, w = 4) {
  g.strokeStyle = stroke; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function ell(g, x, y, rx, ry, fill) {
  g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
}
function star(g, x, y, r, fill) {
  g.fillStyle = fill; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); g.fill();
}

export function paintBackdrop(g, worldIndex, seedNum) {
  const w = WORLDS[worldIndex];
  const grad = g.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, w.sky[0]); grad.addColorStop(1, w.sky[1]);
  rect(g, 0, 0, PANEL_W, PANEL_H, grad);
  // Sun or moon, top corner, same on both panels (never a difference).
  if (w.backdrop === 'stars') { circ(g, 492, 58, 26, '#f4ecd2'); circ(g, 482, 50, 22, w.sky[0]); }
  else { circ(g, 492, 58, 30, '#ffe28a'); circ(g, 492, 58, 23, '#ffd23f'); }
  // Deterministic scatter: stars, distant birds or sparkles by backdrop.
  let s = seedNum || 7;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 26; i++) {
    const x = rnd() * PANEL_W, y = rnd() * 150 + 8;
    if (w.backdrop === 'stars') star(g, x, y, 3 + rnd() * 4, '#ffffff');
    else if (i % 3 === 0) { line(g, x - 7, y, x, y - 4, 'rgba(40,50,80,.45)', 2); line(g, x, y - 4, x + 7, y, 'rgba(40,50,80,.45)', 2); }
  }
  // Silhouette band per backdrop family.
  g.fillStyle = w.hill;
  g.beginPath(); g.moveTo(0, PANEL_H);
  if (w.backdrop === 'peaks' || w.backdrop === 'pines') {
    for (let x = 0; x <= PANEL_W; x += 70) { g.lineTo(x + 35, 210 + ((x * 37) % 60)); g.lineTo(x + 70, 300); }
  } else if (w.backdrop === 'city') {
    let x = 0;
    while (x < PANEL_W) { const bw = 46 + ((x * 53) % 40), bh = 120 + ((x * 29) % 110); g.lineTo(x, 330 - bh); g.lineTo(x + bw, 330 - bh); g.lineTo(x + bw, 330); x += bw; }
    g.lineTo(PANEL_W, PANEL_H);
  } else if (w.backdrop === 'sea') {
    for (let x = 0; x <= PANEL_W; x += 40) g.quadraticCurveTo(x + 20, 292 + ((x * 13) % 18), x + 40, 306);
    g.lineTo(PANEL_W, PANEL_H);
  } else {
    for (let x = 0; x <= PANEL_W; x += 80) g.quadraticCurveTo(x + 40, 250 + ((x * 31) % 70), x + 80, 318);
    g.lineTo(PANEL_W, PANEL_H);
  }
  g.closePath(); g.fill();
  rect(g, 0, PANEL_H - 92, PANEL_W, 92, w.ground);
  // Ground texture dots, identical on both panels.
  s = (seedNum || 7) * 3 + 1;
  for (let i = 0; i < 40; i++) circ(g, rnd() * PANEL_W, PANEL_H - 84 + rnd() * 76, 2.4, 'rgba(0,0,0,.14)');
}

// Pattern overlay clipped to a disc: this is what the Pattern trick changes.
function patternDisc(g, p, r) {
  if (p.pat === 'plain') return;
  g.save();
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
  if (p.pat === 'stripes') for (let x = -r; x < r; x += 11) rect(g, x, -r, 5, r * 2, p.c2);
  else if (p.pat === 'dots') for (let x = -r + 6; x < r; x += 14) for (let y = -r + 6; y < r; y += 14) circ(g, x, y, 3.4, p.c2);
  else { for (let x = -r; x < r; x += 14) rect(g, x, -r, 6, r * 2, p.c2); for (let y = -r; y < r; y += 14) rect(g, -r, y, r * 2, 6, p.c2); }
  g.restore();
}

// One prop, centered at origin, roughly 56px tall at scale 1, facing +x.
export function paintProp(g, p) {
  const a = p.c1, b = p.c2, dark = '#33384a';
  g.save();
  g.translate(p.x, p.y);
  g.scale(p.flip * p.s, p.s);
  // soft shadow
  ell(g, 2, 26, 24, 6, 'rgba(0,0,0,.18)');
  switch (p.kind) {
    case 'pine':
      rect(g, -4, 8, 8, 20, '#7a4a28');
      tri(g, -24, 12, 24, 12, 0, -14, a); tri(g, -18, -4, 18, -4, 0, -28, a); tri(g, -12, -18, 12, -18, 0, -38, b);
      break;
    case 'oak':
      rect(g, -5, 2, 10, 26, '#7a4a28'); line(g, 0, 6, 18, -8, '#7a4a28', 6);
      circ(g, -14, -14, 17, a); circ(g, 13, -16, 18, a); circ(g, 0, -28, 17, b);
      circ(g, 16, -4, 4, '#e84a5f'); circ(g, -18, -22, 4, '#e84a5f');
      break;
    case 'palm':
      g.strokeStyle = '#8a5a34'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 28); g.quadraticCurveTo(6, 0, 16, -18); g.stroke();
      for (const d of [-1, -0.4, 0.3, 1]) line(g, 16, -18, 16 + d * 26, -18 - 14 + Math.abs(d) * 12, a, 6);
      circ(g, 12, -12, 6, b); circ(g, 21, -10, 6, b);
      break;
    case 'cactus':
      rect(g, -9, -30, 18, 58, a); circ(g, 0, -30, 9, a);
      rect(g, -24, -14, 9, 24, a); rect(g, -24, -14, 16, 8, a);
      rect(g, 15, -22, 9, 28, a); rect(g, 8, -22, 16, 8, a);
      circ(g, 0, -40, 7, b);
      break;
    case 'mushroom':
      rect(g, -8, -2, 16, 28, '#f2e4c8');
      g.fillStyle = a; g.beginPath(); g.arc(0, -2, 26, Math.PI, 0); g.fill();
      circ(g, -12, -16, 5, b); circ(g, 8, -24, 6, b); circ(g, 16, -8, 4, b);
      break;
    case 'flower':
      line(g, 0, 28, 0, -6, '#3fae6a', 5); ell(g, 10, 12, 10, 5, '#3fae6a');
      for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283; circ(g, Math.cos(t) * 13, -16 + Math.sin(t) * 13, 9, a); }
      circ(g, 0, -16, 8, b);
      break;
    case 'tulip':
      line(g, 0, 28, 2, -4, '#3fae6a', 5); ell(g, -11, 14, 11, 5, '#3fae6a');
      g.fillStyle = a; g.beginPath(); g.moveTo(-13, -28); g.quadraticCurveTo(-13, 0, 0, 2);
      g.quadraticCurveTo(13, 0, 13, -28); g.lineTo(6, -20); g.lineTo(0, -30); g.lineTo(-6, -20); g.closePath(); g.fill();
      rect(g, -3, -24, 6, 22, b);
      break;
    case 'bush':
      circ(g, -16, 8, 16, a); circ(g, 15, 8, 16, a); circ(g, 0, -6, 19, a);
      circ(g, -10, -2, 4, b); circ(g, 12, 2, 4, b); circ(g, 2, -16, 4, b);
      break;
    case 'rock':
      g.fillStyle = a; g.beginPath(); g.moveTo(-26, 24); g.lineTo(-16, -8); g.lineTo(2, -24);
      g.lineTo(22, -6); g.lineTo(27, 24); g.closePath(); g.fill();
      tri(g, 2, -24, 22, -6, 4, 10, b);
      break;
    case 'house':
      rect(g, -22, -6, 44, 34, a); tri(g, -28, -6, 28, -6, 0, -32, b);
      rect(g, 12, -28, 8, 16, '#8a5a34'); rect(g, -7, 6, 14, 22, dark);
      rect(g, -19, 2, 10, 10, '#ffe28a'); rect(g, 10, 2, 10, 10, '#ffe28a');
      break;
    case 'tower':
      rect(g, -15, -22, 30, 50, a); rect(g, -19, -32, 10, 12, a); rect(g, -5, -32, 10, 12, a); rect(g, 9, -32, 10, 12, a);
      tri(g, 0, -32, 0, -50, 20, -42, b); line(g, 0, -32, 0, -50, dark, 3);
      rect(g, -6, 8, 12, 20, dark); circ(g, 0, -12, 6, '#ffe28a');
      break;
    case 'lighthouse':
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-14, 28); g.lineTo(-9, -22); g.lineTo(9, -22); g.lineTo(14, 28); g.closePath(); g.fill();
      rect(g, -12, 2, 24, 11, a); rect(g, -10, -18, 20, 10, a);
      rect(g, -8, -34, 16, 13, '#ffe28a'); tri(g, -12, -34, 12, -34, 0, -46, b);
      break;
    case 'windmill':
      g.fillStyle = a; g.beginPath(); g.moveTo(-16, 28); g.lineTo(-9, -18); g.lineTo(9, -18); g.lineTo(16, 28); g.closePath(); g.fill();
      for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.5; line(g, 0, -24, Math.cos(t) * 30, -24 + Math.sin(t) * 30, b, 7); }
      circ(g, 0, -24, 6, dark); rect(g, -6, 10, 12, 18, dark);
      break;
    case 'tent':
      tri(g, -30, 26, 30, 26, 0, -26, a); tri(g, -12, 26, 12, 26, 0, -6, dark);
      tri(g, 0, -26, 0, -40, 16, -33, b); line(g, 0, -26, 0, -40, dark, 3);
      break;
    case 'lamp':
      rect(g, -3, -16, 6, 44, dark); rect(g, -12, 26, 24, 5, dark);
      circ(g, 0, -26, 13, '#ffe28a'); circ(g, 0, -26, 8, a);
      tri(g, -15, -34, 15, -34, 0, -46, b);
      break;
    case 'bench':
      rect(g, -28, -12, 56, 7, a); rect(g, -28, 0, 56, 7, a); rect(g, -28, 12, 56, 7, b);
      rect(g, -24, 19, 6, 12, dark); rect(g, 18, 19, 6, 12, dark);
      break;
    case 'signpost':
      rect(g, -3, -30, 6, 58, '#8a5a34');
      g.fillStyle = a; g.beginPath(); g.moveTo(-4, -30); g.lineTo(24, -30); g.lineTo(32, -23); g.lineTo(24, -16); g.lineTo(-4, -16); g.closePath(); g.fill();
      g.fillStyle = b; g.beginPath(); g.moveTo(4, -10); g.lineTo(-22, -10); g.lineTo(-30, -3); g.lineTo(-22, 4); g.lineTo(4, 4); g.closePath(); g.fill();
      break;
    case 'fence':
      for (const x of [-24, -8, 8, 24]) { rect(g, x - 4, -18, 8, 46, a); tri(g, x - 4, -18, x + 4, -18, x, -27, a); }
      rect(g, -30, -8, 60, 6, b); rect(g, -30, 10, 60, 6, b);
      break;
    case 'boat':
      g.fillStyle = a; g.beginPath(); g.moveTo(-30, 10); g.lineTo(30, 10); g.lineTo(20, 28); g.lineTo(-20, 28); g.closePath(); g.fill();
      line(g, 0, 10, 0, -36, dark, 4); tri(g, 2, -36, 2, 6, 26, 6, b); tri(g, -2, -30, -2, 6, -20, 6, '#ffffff');
      break;
    case 'anchor':
      circ(g, 0, -28, 8, a); line(g, 0, -20, 0, 22, a, 7); line(g, -18, -8, 18, -8, a, 6);
      g.strokeStyle = a; g.lineWidth = 7; g.beginPath(); g.arc(0, 2, 24, 0.3, Math.PI - 0.3); g.stroke();
      tri(g, -26, 12, -14, 8, -20, 22, b); tri(g, 26, 12, 14, 8, 20, 22, b);
      break;
    case 'fish':
      ell(g, -2, 0, 26, 15, a); tri(g, 20, 0, 36, -16, 36, 16, b);
      circ(g, -16, -4, 4, dark); line(g, -4, -13, -4, 13, b, 5); line(g, 8, -12, 8, 12, b, 5);
      break;
    case 'shell':
      g.fillStyle = a; g.beginPath(); g.arc(0, 16, 26, Math.PI, 0); g.closePath(); g.fill();
      for (const d of [-0.7, -0.35, 0, 0.35, 0.7]) line(g, 0, 16, Math.sin(d) * 25, 16 - Math.cos(d) * 25, b, 4);
      rect(g, -14, 14, 28, 8, b);
      break;
    case 'starfish':
      star(g, 0, 0, 30, a); circ(g, 0, 0, 6, b);
      circ(g, -14, 8, 3.4, b); circ(g, 14, 8, 3.4, b); circ(g, 0, -16, 3.4, b);
      break;
    case 'balloon':
      ell(g, 0, -16, 22, 26, a); patternDisc(g, { ...p, pat: p.pat }, 0);
      g.save(); g.translate(0, -16); patternDisc(g, p, 20); g.restore();
      line(g, -10, 8, -7, 20, dark, 2); line(g, 10, 8, 7, 20, dark, 2);
      rect(g, -9, 20, 18, 12, b);
      break;
    case 'kite':
      g.fillStyle = a; g.beginPath(); g.moveTo(0, -34); g.lineTo(22, -8); g.lineTo(0, 22); g.lineTo(-22, -8); g.closePath(); g.fill();
      tri(g, 0, -34, 22, -8, 0, -8, b);
      g.strokeStyle = dark; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 22); g.quadraticCurveTo(14, 34, 4, 44); g.stroke();
      tri(g, 8, 30, 18, 34, 8, 38, b);
      break;
    case 'cloud':
      circ(g, -18, 4, 15, '#ffffff'); circ(g, 16, 4, 16, '#ffffff'); circ(g, 0, -8, 19, '#ffffff');
      rect(g, -30, 2, 60, 14, '#ffffff'); circ(g, 14, -2, 6, a);
      break;
    case 'bird':
      ell(g, 0, 2, 22, 14, a); circ(g, 18, -10, 10, a);
      tri(g, 26, -12, 38, -8, 26, -4, '#f6a93b'); circ(g, 20, -12, 2.6, dark);
      ell(g, -4, 0, 13, 8, b); tri(g, -20, 0, -36, -10, -34, 8, b);
      line(g, -2, 16, -2, 26, dark, 3); line(g, 8, 16, 8, 26, dark, 3);
      break;
    case 'owl':
      ell(g, 0, 0, 20, 26, a); ell(g, 0, 8, 13, 16, b);
      tri(g, -18, -20, -8, -20, -16, -32, a); tri(g, 18, -20, 8, -20, 16, -32, a);
      circ(g, -8, -12, 7, '#ffffff'); circ(g, 8, -12, 7, '#ffffff');
      circ(g, -8, -12, 3.4, dark); circ(g, 8, -12, 3.4, dark);
      tri(g, -4, -4, 4, -4, 0, 2, '#f6a93b');
      break;
    case 'cat':
      ell(g, -2, 12, 20, 15, a); circ(g, 16, -8, 13, a);
      tri(g, 6, -16, 12, -16, 7, -28, a); tri(g, 18, -19, 24, -17, 23, -29, a);
      circ(g, 20, -10, 2.6, dark); line(g, 26, -4, 36, -6, dark, 2); line(g, 26, -1, 36, 1, dark, 2);
      g.strokeStyle = b; g.lineWidth = 7; g.beginPath(); g.moveTo(-20, 14); g.quadraticCurveTo(-34, 2, -28, -16); g.stroke();
      rect(g, -12, 20, 7, 10, a); rect(g, 8, 20, 7, 10, a);
      break;
    case 'rabbit':
      ell(g, 0, 12, 19, 15, a); circ(g, 15, -4, 12, a);
      ell(g, 9, -26, 5, 15, a); ell(g, 19, -26, 5, 15, a);
      ell(g, 9, -26, 2.4, 9, b); ell(g, 19, -26, 2.4, 9, b);
      circ(g, 19, -6, 2.6, dark); circ(g, -19, 8, 7, '#ffffff');
      break;
    case 'frog':
      ell(g, 0, 10, 24, 16, a); circ(g, -13, -8, 8, a); circ(g, 13, -8, 8, a);
      circ(g, -13, -9, 4, '#ffffff'); circ(g, 13, -9, 4, '#ffffff');
      circ(g, -13, -9, 2, dark); circ(g, 13, -9, 2, dark);
      g.strokeStyle = dark; g.lineWidth = 3; g.beginPath(); g.arc(0, 8, 12, 0.3, Math.PI - 0.3); g.stroke();
      circ(g, -18, 8, 5, b); circ(g, 18, 8, 5, b);
      break;
    case 'butterfly':
      ell(g, -15, -12, 15, 11, a); ell(g, 15, -12, 15, 11, a);
      ell(g, -13, 8, 12, 9, b); ell(g, 13, 8, 12, 9, b);
      ell(g, 0, 0, 5, 18, dark);
      line(g, 0, -16, -12, -30, dark, 2.5); line(g, 0, -16, 12, -30, dark, 2.5);
      circ(g, -15, -12, 4, '#ffffff'); circ(g, 15, -12, 4, '#ffffff');
      break;
    case 'bee':
      ell(g, 0, 0, 24, 16, '#ffd23f');
      rect(g, -12, -15, 8, 30, dark); rect(g, 4, -16, 8, 32, dark);
      ell(g, -4, -20, 13, 8, 'rgba(200,235,255,.9)'); ell(g, 12, -18, 11, 7, 'rgba(200,235,255,.9)');
      circ(g, 19, -4, 3, dark); tri(g, -24, 0, -34, -4, -34, 5, a);
      break;
    case 'apple':
      circ(g, -9, 4, 16, a); circ(g, 9, 4, 16, a); circ(g, 0, 12, 16, a);
      line(g, 0, -10, 4, -24, '#7a4a28', 5); ell(g, 14, -20, 11, 6, '#3fae6a');
      circ(g, -10, -2, 5, 'rgba(255,255,255,.55)');
      break;
    case 'pumpkin':
      ell(g, 0, 6, 27, 21, a); ell(g, 0, 6, 17, 21, a); ell(g, 0, 6, 8, 21, b);
      rect(g, -4, -22, 8, 12, '#3fae6a');
      tri(g, -14, 0, -6, 0, -10, 8, dark); tri(g, 6, 0, 14, 0, 10, 8, dark);
      g.fillStyle = dark; g.beginPath(); g.arc(0, 10, 12, 0.2, Math.PI - 0.2); g.lineTo(0, 14); g.closePath(); g.fill();
      break;
    case 'snowman':
      circ(g, 0, 14, 19, '#ffffff'); circ(g, 0, -14, 13, '#ffffff');
      rect(g, -13, -34, 26, 6, dark); rect(g, -9, -48, 18, 15, dark);
      tri(g, 2, -14, 18, -11, 2, -9, '#f6a93b');
      circ(g, -5, -18, 2.2, dark); circ(g, 6, -18, 2.2, dark);
      rect(g, -13, -4, 26, 7, a); rect(g, 8, -2, 7, 16, a);
      circ(g, 0, 10, 3, b); circ(g, 0, 19, 3, b);
      break;
    case 'igloo':
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 24, 30, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = '#b8d8f0'; g.lineWidth = 3;
      g.beginPath(); g.arc(0, 24, 20, Math.PI, 0); g.stroke();
      g.beginPath(); g.arc(0, 24, 30, Math.PI, 0); g.stroke();
      line(g, -20, 6, -20, 24, '#b8d8f0', 3); line(g, 20, 6, 20, 24, '#b8d8f0', 3);
      g.fillStyle = a; g.beginPath(); g.arc(8, 24, 11, Math.PI, 0); g.closePath(); g.fill();
      break;
    case 'crystal':
      g.fillStyle = a; g.beginPath(); g.moveTo(0, -36); g.lineTo(15, -8); g.lineTo(9, 26); g.lineTo(-9, 26); g.lineTo(-15, -8); g.closePath(); g.fill();
      tri(g, 0, -36, 15, -8, 0, 4, b);
      g.fillStyle = b; g.beginPath(); g.moveTo(-24, 26); g.lineTo(-16, -4); g.lineTo(-6, 26); g.closePath(); g.fill();
      star(g, 18, -26, 7, '#ffffff');
      break;
    case 'gem':
      g.fillStyle = a; g.beginPath(); g.moveTo(-24, -14); g.lineTo(24, -14); g.lineTo(0, 28); g.closePath(); g.fill();
      tri(g, -24, -14, 0, -14, -12, 8, b); tri(g, 24, -14, 0, -14, 12, 8, b);
      rect(g, -24, -22, 48, 9, b); star(g, 16, -28, 6, '#ffffff');
      break;
    case 'key':
      g.strokeStyle = a; g.lineWidth = 8; g.beginPath(); g.arc(-14, -12, 14, 0, 7); g.stroke();
      line(g, -4, -2, 26, 24, a, 8); line(g, 16, 14, 26, 6, b, 7); line(g, 24, 22, 34, 14, b, 7);
      break;
    case 'crown':
      g.fillStyle = a; g.beginPath(); g.moveTo(-26, 18); g.lineTo(-26, -14); g.lineTo(-10, 2);
      g.lineTo(0, -24); g.lineTo(10, 2); g.lineTo(26, -14); g.lineTo(26, 18); g.closePath(); g.fill();
      rect(g, -26, 18, 52, 8, b);
      circ(g, 0, 6, 6, '#e84a5f'); circ(g, -16, 8, 4.4, b); circ(g, 16, 8, 4.4, b);
      break;
    case 'book':
      rect(g, -20, -26, 40, 52, a); rect(g, -20, -26, 8, 52, b);
      rect(g, -6, -16, 20, 5, '#ffffff'); rect(g, -6, -6, 20, 5, '#ffffff'); rect(g, -6, 4, 14, 5, '#ffffff');
      star(g, 6, 17, 7, '#ffe28a');
      break;
    case 'teapot':
      ell(g, 0, 6, 24, 18, a); circ(g, 0, -14, 6, b);
      tri(g, 20, -2, 38, -16, 24, 10, a);
      g.strokeStyle = b; g.lineWidth = 6; g.beginPath(); g.arc(-26, 4, 12, Math.PI * 0.6, Math.PI * 1.6); g.stroke();
      circ(g, -8, 4, 5, b); circ(g, 8, 10, 4, b);
      break;
    case 'clock':
      circ(g, 0, 0, 27, '#ffffff'); g.strokeStyle = a; g.lineWidth = 7;
      g.beginPath(); g.arc(0, 0, 27, 0, 7); g.stroke();
      line(g, 0, 0, 0, -17, dark, 5); line(g, 0, 0, 13, 7, b, 5); circ(g, 0, 0, 4, dark);
      circ(g, 0, -21, 3, b); circ(g, 21, 0, 3, b); circ(g, 0, 21, 3, b); circ(g, -21, 0, 3, b);
      break;
    case 'umbrella':
      g.fillStyle = a; g.beginPath(); g.arc(0, 2, 30, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = b; g.beginPath(); g.moveTo(0, -28); g.quadraticCurveTo(12, -6, 10, 2); g.lineTo(-10, 2); g.quadraticCurveTo(-12, -6, 0, -28); g.fill();
      line(g, 0, -28, 0, -36, dark, 4);
      g.strokeStyle = dark; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 24); g.arc(-6, 24, 6, 0, Math.PI); g.stroke();
      break;
    case 'lantern':
      line(g, 0, -38, 0, -26, dark, 3); rect(g, -13, -26, 26, 7, b);
      ell(g, 0, 0, 19, 24, a); patternDisc(g, p, 17);
      rect(g, -13, 20, 26, 7, b); line(g, 0, 27, 0, 38, b, 4); circ(g, 0, 41, 4, b);
      break;
    default:
      circ(g, 0, 0, 22, a); patternDisc(g, p, 20); circ(g, 8, -8, 6, b);
  }
  // Pattern badge: a small patterned disc at the prop's shoulder makes the
  // Pattern trick visible on every kind, not just round ones.
  if (p.pat !== 'plain' && !['balloon', 'lantern'].includes(p.kind)) {
    circ(g, 20, -24, 10, '#ffffff');
    g.save(); g.translate(20, -24); patternDisc(g, p, 9); g.restore();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2;
    g.beginPath(); g.arc(20, -24, 10, 0, 7); g.stroke();
  }
  g.restore();
}

export function paintScene(g, board, side) {
  paintBackdrop(g, board.world, board.seed.length * 131 + board.world * 17);
  const props = side === 'twin' ? board.twin : board.original;
  // Paint back-to-front so lower props overlap higher ones naturally.
  [...props].sort((p, q) => p.y - q.y).forEach(p => paintProp(g, p));
}
