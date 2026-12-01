// STAR HOOK — render.js
// One job: paint ONLY. Everything it draws comes from the world state;
// decorative sky is generated from a FIXED seed every paint, so two
// renders of the same staged state are byte-identical.
// The look is painted, not flat vector: layered gradients, glow pools,
// nebula, textured clouds, outlined sprites. E8 is the binding gap.
import { CFG } from './config.js';
import { mulberry32, range } from './random.js';

const SERIF = "Georgia, 'Times New Roman', serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Wooden sky-plaque: warm brown gradient, gold border, soft shadow.
// The ONE HUD skin — every panel in the game uses this.
function plaque(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#5a3a22');
  g.addColorStop(0.5, '#3d2716');
  g.addColorStop(1, '#2a1a0e');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e8b64c';
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(232,182,76,0.35)';
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 8);
  ctx.stroke();
  ctx.restore();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.save();
  ctx.font = `${weight} ${size}px ${SERIF}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.restore();
}

function glowText(ctx, s, x, y, size, color, glow, align = 'center') {
  ctx.save();
  ctx.font = `bold ${size}px ${SERIF}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = glow;
  ctx.shadowBlur = 22;
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.restore();
}

function star5(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// ---------- the painted sky (fixed seed: identical every paint) ----------
function paintSky(ctx, w) {
  const rng = mulberry32(20261202);
  // Deep indigo above, warm rose-orange glow at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.H);
  sky.addColorStop(0, '#120e33');
  sky.addColorStop(0.45, '#2b1a55');
  sky.addColorStop(0.75, '#5e2a63');
  sky.addColorStop(1, '#8a3d4d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.W, CFG.H);

  // Nebula: big soft warm blobs, pink + orange + violet.
  const blobs = [
    [240, 180, 260, 'rgba(255,122,184,0.20)'],
    [1020, 120, 300, 'rgba(255,154,61,0.16)'],
    [640, 640, 340, 'rgba(255,110,90,0.14)'],
    [90, 560, 220, 'rgba(140,90,255,0.16)'],
    [1150, 520, 240, 'rgba(255,122,184,0.12)'],
  ];
  for (const [x, y, r, c] of blobs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Moon, top right — cream disc, craters, glow pool. Kept clear of the
  // top-right boss plaque (x 1014–1264, y 8–104).
  const mg = ctx.createRadialGradient(1150, 150, 10, 1150, 150, 130);
  mg.addColorStop(0, 'rgba(255,244,200,0.85)');
  mg.addColorStop(0.5, 'rgba(255,244,200,0.18)');
  mg.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(1000, 0, 300, 300);
  const moon = ctx.createRadialGradient(1134, 136, 6, 1150, 150, 52);
  moon.addColorStop(0, '#fff8dc');
  moon.addColorStop(0.7, '#ffeeb0');
  moon.addColorStop(1, '#f2cf7e');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1150, 150, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210,170,100,0.5)';
  for (const [cx, cy, cr] of [[1132, 136, 9], [1166, 162, 7], [1156, 128, 5], [1140, 168, 6]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two small ringed planets.
  paintPlanet(ctx, 60, 200, 26, '#ffb37a', '#d97b4f');
  paintPlanet(ctx, 1180, 300, 18, '#9fd8ff', '#5a8fc0');

  // Named constellations: gold dots + faint connecting lines + names.
  // THE HOOK sits below the score plaque; NOVA'S NET sits low-left,
  // clear of the boss title (1000,172) and the comets.
  paintConstellation(ctx, [[330, 150], [380, 180], [430, 158], [470, 198], [520, 180]], 'THE HOOK');
  paintConstellation(ctx, [[90, 480], [140, 450], [190, 480], [230, 455]], "NOVA'S NET");
  paintConstellation(ctx, [[120, 330], [170, 300], [215, 330], [255, 305]], "THE KING'S CROWN");

  // Sky stars: many, varied size + alpha, some with a glow pool.
  for (let i = 0; i < 170; i++) {
    const x = range(rng, 0, CFG.W), y = range(rng, 0, CFG.H - 60);
    const r = range(rng, 0.7, 2.6);
    const a = range(rng, 0.35, 1);
    ctx.save();
    ctx.globalAlpha = a;
    if (r > 2) {
      ctx.shadowColor = '#ffe9a8';
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // A few bright 4-point sparkles.
  for (let i = 0; i < 12; i++) {
    const x = range(rng, 40, CFG.W - 40), y = range(rng, 60, CFG.H - 120);
    const r = range(rng, 5, 9);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,240,190,0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
    ctx.stroke();
    ctx.restore();
  }

  // Clouds: soft violet-white ellipse clusters, low in the sky.
  paintCloud(ctx, 180, 700, 260, 46, 'rgba(190,160,220,0.20)');
  paintCloud(ctx, 1060, 690, 300, 52, 'rgba(190,160,220,0.18)');
  paintCloud(ctx, 640, 760, 420, 40, 'rgba(160,130,200,0.14)');
}

function paintPlanet(ctx, x, y, r, c1, c2) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,200,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.8, r * 0.45, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function paintConstellation(ctx, pts, name) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,215,106,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = '#ffe9a8';
  ctx.shadowBlur = 10;
  for (const [x, y] of pts) {
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.font = `italic bold 13px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,220,140,0.85)';
  ctx.fillText(name, pts[2][0], pts[2][1] - 18);
  ctx.restore();
}

function paintCloud(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.fillStyle = color;
  for (const [dx, dy, rx, ry] of [[-0.32, 0, 0.34, 0.55], [0, -0.12, 0.4, 0.7], [0.32, 0, 0.34, 0.55], [-0.12, 0.1, 0.3, 0.5], [0.14, 0.1, 0.3, 0.5]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * w, y + dy * h, rx * w, ry * h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- NOVA, the little star fisherman ----------
function paintNova(ctx, w) {
  const px = CFG.PIVOT.x, py = CFG.PIVOT.y;
  // His cloud: a soft lit perch.
  paintCloud(ctx, px, py - 42, 220, 34, 'rgba(255,235,200,0.85)');
  paintCloud(ctx, px, py - 30, 160, 26, 'rgba(255,245,220,0.9)');
  ctx.save();
  ctx.translate(px, py - 78);
  // Body: warm orange coat, dark outline.
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#2a1a0e';
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Belt + buttons.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-26, -4, 52, 7);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(-10, 8, 3, 0, Math.PI * 2);
  ctx.arc(10, 8, 3, 0, Math.PI * 2);
  ctx.fill();
  // Head + wide-brim hat.
  ctx.fillStyle = '#ffd9b0';
  ctx.beginPath();
  ctx.arc(0, -38, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a4a1e';
  ctx.beginPath();
  ctx.ellipse(0, -48, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -56, 13, 9, 0, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  // Eyes + smile.
  ctx.fillStyle = '#2a1a0e';
  ctx.beginPath();
  ctx.arc(-5, -39, 2, 0, Math.PI * 2);
  ctx.arc(5, -39, 2, 0, Math.PI * 2);
  ctx.fill();
  // Arm + rod reaching down-right, toward the hook.
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(14, -12);
  ctx.lineTo(34, 6);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(30, 2);
  ctx.lineTo(52, 22);
  ctx.stroke();
  // Companion: MISO the star-cat on the cloud edge, one line of company.
  ctx.fillStyle = '#3a2a4a';
  ctx.beginPath();
  ctx.ellipse(52, -34, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(64, -42, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(58, -49); ctx.lineTo(60, -56); ctx.lineTo(64, -49);
  ctx.moveTo(66, -49); ctx.lineTo(68, -56); ctx.lineTo(70, -49);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(66, -43, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, 'NOVA', px + 62, py - 92, 13, '#ffe9a8', 'center');
}

// ---------- hook, line, stars, scrap, comets, boss ----------
function paintLineAndHook(ctx, w) {
  const h = w.hook;
  const px = CFG.PIVOT.x, py = CFG.PIVOT.y;
  const hx = px + Math.sin(h.angle) * h.len;
  const hy = py + Math.cos(h.angle) * h.len;
  const fray = 1 - w.line / 100;
  // The line: a sagging curve, gold when the chain is hot, frayed when worn.
  const mx = px + (hx - px) * 0.5 + Math.sin(h.angle) * 26;
  const my = py + (hy - py) * 0.5 + 26;
  ctx.save();
  ctx.lineWidth = w.chain >= 4 ? 4 : 3;
  ctx.strokeStyle = w.chain >= 4 ? '#ffd76a' : '#e8c98a';
  ctx.shadowColor = w.chain >= 4 ? '#ffd76a' : 'transparent';
  ctx.shadowBlur = w.chain >= 4 ? 14 : 0;
  if (fray > 0.25) ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.moveTo(px + 52, py + 22);
  ctx.quadraticCurveTo(mx, my, hx, hy);
  ctx.stroke();
  ctx.setLineDash([]);
  // Loose fibres where the line frays.
  if (fray > 0.2) {
    ctx.strokeStyle = 'rgba(232,201,138,0.8)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const t = 0.55 + i * 0.1;
      const fx = px + (hx - px) * t, fy = py + (hy - py) * t;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 8 - i * 4, fy + 10);
      ctx.stroke();
    }
  }
  ctx.restore();

  // CHAIN written ON the line, glowing, lower down the line so it never
  // crosses the STARFALL! headline.
  const cx = px + (hx - px) * 0.72 + 42, cy = py + (hy - py) * 0.72;
  glowText(ctx, 'CHAIN x' + w.chain, cx, cy, 30, '#ffd76a', '#ff9a3d');

  // (LINE % is already on the top-left plaque + bar — it is not repeated
  // on the line, so the CHAIN text keeps the line to itself.)

  // The hook: a golden arc + barb, glowing blue while the magnet pulls.
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(h.angle * 0.5);
  ctx.lineWidth = 6;
  ctx.strokeStyle = w.magnetSecs > 0 ? '#7ec8ff' : '#ffd76a';
  ctx.shadowColor = w.magnetSecs > 0 ? '#7ec8ff' : '#ffd76a';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, -8, 20, Math.PI * 0.15, Math.PI * 1.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-18, 8);
  ctx.lineTo(-8, -6);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(0, -8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Magnet aura: stars bend toward the hook while it pulls.
  if (w.magnetSecs > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(126,200,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    glowText(ctx, 'MAGNET!', hx, hy - 52, 20, '#7ec8ff', '#2a6aff');
  }
  return { hx, hy };
}

function paintStar(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  const r = s.kind === 'big' ? 22 : s.kind === 'mid' ? 16 : 11;
  ctx.shadowColor = '#ffd76a';
  ctx.shadowBlur = 18;
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.6);
  g.addColorStop(0, '#fff8dc');
  g.addColorStop(0.55, '#ffd76a');
  g.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = g;
  star5(ctx, 0, 0, r, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#b97a1e';
  ctx.stroke();
  ctx.restore();
  if (s.kind === 'big') text(ctx, '+' + s.value, s.x, s.y - r - 12, 14, '#ffe9a8');
}

function paintScrap(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#1c1c22';
  const g = ctx.createLinearGradient(-s.size, -s.size, s.size, s.size);
  g.addColorStop(0, '#8a8a94');
  g.addColorStop(0.5, '#55555e');
  g.addColorStop(1, '#33333a');
  ctx.fillStyle = g;
  if (s.kind === 'panel') {
    ctx.fillRect(-s.size, -s.size * 0.6, s.size * 2, s.size * 1.2);
    ctx.strokeRect(-s.size, -s.size * 0.6, s.size * 2, s.size * 1.2);
    ctx.strokeStyle = 'rgba(255,90,74,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s.size, 0);
    ctx.lineTo(s.size, 0);
    ctx.stroke();
  } else if (s.kind === 'sat') {
    ctx.beginPath();
    ctx.moveTo(-s.size, -s.size * 0.5);
    ctx.lineTo(0, -s.size);
    ctx.lineTo(s.size, -s.size * 0.4);
    ctx.lineTo(s.size * 0.7, s.size * 0.6);
    ctx.lineTo(-s.size * 0.6, s.size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff5a4a';
    ctx.beginPath();
    ctx.arc(s.size * 0.3, -s.size * 0.2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-s.size, 0);
    ctx.lineTo(-s.size * 0.4, -s.size * 0.8);
    ctx.lineTo(s.size * 0.7, -s.size * 0.5);
    ctx.lineTo(s.size, s.size * 0.4);
    ctx.lineTo(0, s.size * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function paintComet(ctx, c) {
  ctx.save();
  const tail = 150;
  const g = ctx.createLinearGradient(c.x, c.y, c.x - Math.sign(c.vx) * tail, c.y - (c.vy / Math.abs(c.vx)) * tail);
  g.addColorStop(0, 'rgba(255,120,60,0.95)');
  g.addColorStop(0.4, 'rgba(255,80,40,0.45)');
  g.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x - Math.sign(c.vx) * tail, c.y - (c.vy / Math.abs(c.vx)) * tail);
  ctx.stroke();
  ctx.shadowColor = '#ff6a3d';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, '8s', c.x - Math.sign(c.vx) * 30, c.y - 22, 15, '#ffb09a', 'center');
}

function paintBoss(ctx, w) {
  const b = w.boss;
  if (!b) return;
  const x = 1000, y = 300;
  ctx.save();
  // Glow pool under the king.
  const g = ctx.createRadialGradient(x, y, 10, x, y, 150);
  g.addColorStop(0, 'rgba(255,90,74,0.22)');
  g.addColorStop(1, 'rgba(255,90,74,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 150, y - 150, 300, 300);
  ctx.translate(x, y);
  // Body: a giant horseshoe magnet, red + silver, outlined dark.
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2a1214';
  ctx.fillStyle = '#d23c2e';
  ctx.beginPath();
  ctx.moveTo(-58, -30);
  ctx.arc(0, -30, 58, Math.PI, 0);
  ctx.lineTo(58, 26);
  ctx.lineTo(30, 26);
  ctx.lineTo(30, -30);
  ctx.arc(0, -30, 30, 0, Math.PI, true);
  ctx.lineTo(-30, 26);
  ctx.lineTo(-58, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Silver tips.
  ctx.fillStyle = '#d8d8de';
  ctx.fillRect(-58, 8, 28, 18);
  ctx.fillRect(30, 8, 28, 18);
  ctx.strokeRect(-58, 8, 28, 18);
  ctx.strokeRect(30, 8, 28, 18);
  // Angry eyes + crown of scrap.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(-20, -58, 10, 0, Math.PI * 2);
  ctx.arc(20, -58, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1214';
  ctx.beginPath();
  ctx.arc(-20, -58, 4.5, 0, Math.PI * 2);
  ctx.arc(20, -58, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1214';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-30, -70); ctx.lineTo(-12, -66);
  ctx.moveTo(30, -70); ctx.lineTo(12, -66);
  ctx.stroke();
  ctx.fillStyle = '#8a8a94';
  for (const [cx, cy] of [[-44, -96], [-14, -104], [16, -104], [44, -96]]) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 8);
    ctx.lineTo(cx, cy - 10);
    ctx.lineTo(cx + 8, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // HP written ON the belly (E10).
  glowText(ctx, 'HP ' + b.hp + '/5', 0, 8, 22, '#fff3c4', '#ff5a4a');
  ctx.restore();
  text(ctx, 'THE SCRAP KING', x, y - 128, 20, '#ffb09a', 'center');
}

function paintFloats(ctx, w) {
  for (const f of w.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    glowText(ctx, f.text, f.x, f.y, 22, f.color, f.color);
    ctx.restore();
  }
}

// ---------- HUD: one skin, score top, lives corner, wave corner ----------
function paintHUD(ctx, w, opts = {}) {
  const o = { headline: true, decisions: true, ...opts };
  // Top-center plaque: SCORE + WAVE + timer + the one-line rule.
  plaque(ctx, 400, 8, 480, 96);
  text(ctx, 'SCORE  ' + w.score.toLocaleString('en-US'), 640, 32, 30, '#ffd76a');
  text(ctx, 'WAVE ' + w.wave + '/9 · ' + w.waveName + '   ·   0:' + String(Math.max(0, Math.ceil(w.waveTime))).padStart(2, '0') + ' — WAVE ENDS', 640, 62, 17, '#ffe9a8');
  text(ctx, 'HOOK THE STARS — NEVER THE SCRAP', 640, 88, 14, '#ffb37a', 'center', 'bold');

  // Top-left: lives + line.
  plaque(ctx, 16, 8, 250, 96);
  let lx = 40;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(lx + i * 34, 34);
    ctx.fillStyle = i < w.lives ? '#ffd76a' : 'rgba(255,215,106,0.2)';
    ctx.shadowColor = i < w.lives ? '#ffd76a' : 'transparent';
    ctx.shadowBlur = 10;
    star5(ctx, 0, 0, 13, 0);
    ctx.fill();
    ctx.restore();
  }
  text(ctx, 'LIVES', 150, 34, 15, '#ffe9a8', 'left');
  text(ctx, 'LINE ' + Math.round(w.line) + '%', 40, 66, 16, w.line < 30 ? '#ff8a7a' : '#9dffb0', 'left');
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, 40, 78, 200, 12, 6);
  ctx.fill();
  const lg = ctx.createLinearGradient(40, 0, 240, 0);
  lg.addColorStop(0, '#ff9a3d');
  lg.addColorStop(1, '#ffd76a');
  ctx.fillStyle = lg;
  rr(ctx, 40, 78, Math.max(4, 200 * (w.line / 100)), 12, 6);
  ctx.fill();

  // Top-right: boss-next + comets.
  plaque(ctx, 1014, 8, 250, 96);
  text(ctx, 'THE SCRAP KING — NEXT:', 1140, 28, 14, '#ffb09a');
  const st = CFG.BOSS.states;
  const cur = w.boss ? w.boss.stateIdx : 0;
  st.forEach((s, i) => {
    const y = 48 + i * 15;
    text(ctx, (i + 1) + '. ' + s.key, 1030, y, 13, i === cur ? '#ffd76a' : '#c9b8a8', 'left');
  });
  text(ctx, 'COMETS · 2 INCOMING · 8s', 1140, 92, 13, '#ffb09a');

  if (o.headline) {
    // Headline EVENT — the biggest text on the cover.
    glowText(ctx, w.waveName === 'STARFALL' ? 'STARFALL!' : w.waveName + '!', 300, 250, 92, '#ffd76a', '#ff6a3d', 'left');
    text(ctx, 'SCORE ' + w.score.toLocaleString('en-US') + ' — WAVE ' + w.wave + '/9 — COMETS IN 8s', 300, 316, 17, '#ffe9a8', 'left');
  }

  if (o.decisions) {
    // Bottom-center: the three risk-vs-score decisions.
    const strips = [
      { k: '[R] REEL FAST', d: 'more catches, chain climbs — line wears 2x', c: '#ffd76a' },
      { k: '[M] MAGNET · ' + w.magnet, d: 'pull ALL stars 3s — costs 1 charge', c: '#7ec8ff' },
      { k: '[P] RE-SPOOL', d: '-10 stars — line back to full', c: '#9dffb0' },
    ];
    const bw = 400, gap = 12, total = bw * 3 + gap * 2;
    const x0 = (CFG.W - total) / 2;
    strips.forEach((s, i) => {
      const x = x0 + i * (bw + gap);
      plaque(ctx, x, 684, bw, 62);
      text(ctx, s.k, x + 16, 704, 17, s.c, 'left');
      text(ctx, s.d, x + 16, 730, 14, '#e8dcc8', 'left');
    });
  }

  // Bottom edge, above the decision strips: goal + best on the right,
  // stars bank on the left — clear of the strips (y 684–746).
  text(ctx, 'GOAL: CATCH 40 STARS · BEST ' + w.best.toLocaleString('en-US') + ' · RUNS ' + w.runs, 1264, 672, 15, '#ffe9a8', 'right');
  // Bottom-left: stars bank.
  text(ctx, 'STARS BANK ' + w.starBank, 16, 672, 16, '#ffe9a8', 'left');
}

// ---------- screens ----------
export function paintCover(ctx, w, opts = {}) {
  paintSky(ctx, w);
  paintBoss(ctx, w);
  for (const c of w.comets) paintComet(ctx, c);
  for (const s of w.scraps) paintScrap(ctx, s);
  for (const s of w.stars) paintStar(ctx, s);
  paintNova(ctx, w);
  paintLineAndHook(ctx, w);
  paintFloats(ctx, w);
  paintHUD(ctx, w, { headline: opts.headline !== false, decisions: opts.decisions !== false });
}

export function paintStarfall(ctx, w) {
  // The brightest moment: denser stars, chain x8, same save state.
  w.chain = 8;
  w.chainCount = 24;
  if (w.floats[0]) w.floats[0].text = '+100  CHAIN x8!';
  paintSky(ctx, w);
  paintBoss(ctx, w);
  for (const c of w.comets) paintComet(ctx, c);
  for (const s of w.scraps) paintScrap(ctx, s);
  for (const s of w.stars) paintStar(ctx, s);
  // Extra falling stars for the downpour.
  const rng = mulberry32(99);
  for (let i = 0; i < 10; i++) {
    paintStar(ctx, {
      x: range(rng, 60, CFG.W - 60), y: range(rng, 120, 640),
      kind: i % 3 === 0 ? 'big' : 'mid', value: 25,
      rot: range(rng, 0, 6.28),
    });
  }
  paintNova(ctx, w);
  paintLineAndHook(ctx, w);
  paintFloats(ctx, w);
  paintHUD(ctx, w, { headline: true, decisions: true });
}

export function paintDecision(ctx, w) {
  paintSky(ctx, w);
  // Dim the sky a touch so the cards read.
  ctx.fillStyle = 'rgba(18,14,51,0.45)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  plaque(ctx, 340, 24, 600, 84);
  glowText(ctx, 'WAVE CLEAR — PICK 1 OF 3', 640, 56, 34, '#ffd76a', '#ff9a3d');
  text(ctx, 'SCORE ' + w.score.toLocaleString('en-US') + '  ·  WAVE ' + w.wave + '/9  ·  BEST ' + w.best.toLocaleString('en-US'), 640, 88, 16, '#ffe9a8');
  const cards = CFG.PICKS;
  const cw = 360, ch = 430, gap = 30;
  const x0 = (CFG.W - (cw * 3 + gap * 2)) / 2;
  const rarityColor = { COMMON: '#c9b8a8', RARE: '#7ec8ff', EPIC: '#ff9a3d' };
  cards.forEach((c, i) => {
    const x = x0 + i * (cw + gap), y = 150;
    plaque(ctx, x, y, cw, ch);
    text(ctx, c.rarity, x + cw / 2, y + 34, 15, rarityColor[c.rarity]);
    text(ctx, c.key, x + cw / 2, y + 86, 30, '#ffd76a');
    // Card art: a small painted emblem.
    ctx.save();
    ctx.translate(x + cw / 2, y + 190);
    if (i === 0) {
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.quadraticCurveTo(40, 20, 0, 60);
      ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      star5(ctx, 0, 66, 12, 0);
      ctx.fill();
    } else if (i === 1) {
      ctx.fillStyle = '#7ec8ff';
      ctx.shadowColor = '#7ec8ff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#123';
      star5(ctx, 0, 0, 20, 0);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#ff9a3d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 36, Math.PI * 0.15, Math.PI * 1.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-34, 12);
      ctx.lineTo(-24, -2);
      ctx.stroke();
    }
    ctx.restore();
    text(ctx, 'COST: ' + c.cost, x + cw / 2, y + 300, 18, '#ffe9a8');
    // Wrap the effect over two lines.
    const words = c.effect.split(' ');
    let line1 = '', line2 = '';
    for (const wd of words) {
      if ((line1 + ' ' + wd).trim().length < 26) line1 = (line1 + ' ' + wd).trim();
      else line2 = (line2 + ' ' + wd).trim();
    }
    text(ctx, line1, x + cw / 2, y + 334, 16, '#e8dcc8');
    text(ctx, line2, x + cw / 2, y + 358, 16, '#e8dcc8');
    text(ctx, c.set, x + cw / 2, y + 372, 14, '#9dffb0');
    ctx.fillStyle = '#ffd76a';
    rr(ctx, x + 90, y + 392, 180, 36, 8);
    ctx.fill();
    text(ctx, 'TAKE IT  [' + (i + 1) + ']', x + cw / 2, y + 410, 17, '#2a1a0e');
  });
  text(ctx, 'CHOOSE ONE — THE NEXT WAVE STARTS WHEN YOU DO', 640, 640, 18, '#ffe9a8');
  text(ctx, 'NEXT: WAVE 8 · THE KING RETURNS', 640, 672, 16, '#ffb09a');
}

export function paintGameOver(ctx, w) {
  paintSky(ctx, w);
  // No boss here: the run is over and the proof panel is the focus
  // (the boss would sit half-hidden behind the panel anyway).
  for (const s of w.scraps) paintScrap(ctx, s);
  paintNova(ctx, w);
  // Dim the world: the run is over.
  ctx.fillStyle = 'rgba(10,8,28,0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  plaque(ctx, 240, 90, 800, 620);
  const cause = CFG.DEATHS[w.death || 'line'];
  glowText(ctx, 'GAME OVER', 640, 160, 72, '#ff8a7a', '#d23c2e');
  text(ctx, cause, 640, 216, 24, '#ffb09a');
  text(ctx, 'FINAL SCORE', 640, 272, 20, '#c9b8a8');
  glowText(ctx, w.score.toLocaleString('en-US'), 640, 330, 76, '#ffd76a', '#ff9a3d');
  const rows = [
    ['STARS CAUGHT', String(w.starsCaught)],
    ['MAX CHAIN', 'x' + w.maxChain],
    ['BOSS SLAIN', w.bossSlain ? 'THE SCRAP KING' : '—'],
    ['WAVES CLEARED', String(Math.max(0, w.wave - 1)) + ' / 9'],
    ['COMETS DODGED', String(w.cometsDodged)],
    ['SCRAP HOOKED', String(w.scrapHooked)],
  ];
  rows.forEach(([k, v], i) => {
    const y = 420 + i * 30;
    text(ctx, k, 420, y, 18, '#c9b8a8', 'left');
    text(ctx, v, 860, y, 18, '#ffd76a', 'right');
  });
  text(ctx, 'BEST ' + w.best.toLocaleString('en-US') + '  ·  RUNS ' + w.runs, 640, 624, 18, '#ffe9a8');
  glowText(ctx, 'PRESS R — INSTANT RESTART', 640, 668, 22, '#9dffb0', '#2a8a4a');
}
