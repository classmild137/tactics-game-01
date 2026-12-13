// Ashen Banner — unit sprites, drawn entirely in code. Each class has a distinct silhouette
// readable at a glance: plumed knight with shield, hooded archer with bow, cavalry on a horse,
// pointed-hat mage, robed cleric, long spearman, hulking brute, horned warlord.
// Player units wear teal and gold; the enemy wears ash-red and iron.

const PALETTES = {
  player: { main: '#1f7a8c', dark: '#14505e', accent: '#f2c14e', skin: '#f0c8a0', metal: '#cfd8dc' },
  enemy: { main: '#8c2f39', dark: '#5e1f26', accent: '#e8e3d9', skin: '#d9a37e', metal: '#9aa5ad' },
};

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function head(ctx, x, y, r, pal, hair) {
  ctx.fillStyle = pal.skin;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(x, y - r * 0.25, r, Math.PI, Math.PI * 2); ctx.fill();
}

function body(ctx, x, y, w, h, pal) {
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y + h);
  ctx.quadraticCurveTo(x - w / 2, y, x, y - h * 0.15);
  ctx.quadraticCurveTo(x + w / 2, y, x + w / 2, y + h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.dark;
  ctx.fillRect(x - w / 2, y + h * 0.55, w, h * 0.14); // belt
  ctx.fillStyle = pal.accent;
  ctx.fillRect(x - 2, y + h * 0.55, 4, h * 0.14); // buckle
}

const DRAWERS = {
  knight(ctx, x, y, s, pal) {
    body(ctx, x, y, s * 0.62, s * 0.52, pal);
    // shield
    ctx.fillStyle = pal.metal;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.42, y - s * 0.05); ctx.lineTo(x - s * 0.08, y - s * 0.05);
    ctx.lineTo(x - s * 0.08, y + s * 0.3); ctx.quadraticCurveTo(x - s * 0.25, y + s * 0.52, x - s * 0.42, y + s * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.accent; ctx.fillRect(x - s * 0.28, y, s * 0.06, s * 0.34);
    // sword raised
    limb(ctx, x + s * 0.28, y + s * 0.1, x + s * 0.44, y - s * 0.18, s * 0.09, pal.skin);
    limb(ctx, x + s * 0.44, y - s * 0.18, x + s * 0.52, y - s * 0.52, s * 0.07, pal.metal);
    // helm + plume
    head(ctx, x, y - s * 0.3, s * 0.19, pal, pal.metal);
    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.ellipse(x - s * 0.05, y - s * 0.55, s * 0.2, s * 0.09, -0.5, 0, Math.PI * 2); ctx.fill();
  },
  spearman(ctx, x, y, s, pal) {
    body(ctx, x, y, s * 0.52, s * 0.52, pal);
    limb(ctx, x + s * 0.3, y + s * 0.42, x + s * 0.38, y - s * 0.62, s * 0.06, '#8a5a33'); // spear shaft
    ctx.fillStyle = pal.metal;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.38, y - s * 0.78); ctx.lineTo(x + s * 0.46, y - s * 0.58); ctx.lineTo(x + s * 0.3, y - s * 0.58);
    ctx.closePath(); ctx.fill();
    limb(ctx, x + s * 0.2, y + s * 0.05, x + s * 0.34, y - s * 0.2, s * 0.09, pal.skin);
    ctx.fillStyle = pal.accent; // round buckler
    ctx.beginPath(); ctx.arc(x - s * 0.3, y + s * 0.18, s * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.dark;
    ctx.beginPath(); ctx.arc(x - s * 0.3, y + s * 0.18, s * 0.07, 0, Math.PI * 2); ctx.fill();
    head(ctx, x, y - s * 0.3, s * 0.18, pal, '#5a3a22');
  },
  cavalry(ctx, x, y, s, pal) {
    // horse
    ctx.fillStyle = pal.side === 'player' ? '#7a4a2b' : '#4a3436';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.22, s * 0.46, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); // neck + head
    ctx.moveTo(x + s * 0.3, y + s * 0.12); ctx.lineTo(x + s * 0.58, y - s * 0.22);
    ctx.lineTo(x + s * 0.72, y - s * 0.1); ctx.lineTo(x + s * 0.46, y + s * 0.26);
    ctx.closePath(); ctx.fill();
    for (const [lx, bend] of [[-0.34, -0.06], [-0.16, 0.05], [0.22, 0.06], [0.38, -0.04]]) {
      limb(ctx, x + lx * s, y + s * 0.36, x + (lx + bend) * s, y + s * 0.62, s * 0.09, pal.side === 'player' ? '#6b3f24' : '#3d2b2d');
    }
    limb(ctx, x - s * 0.44, y + s * 0.1, x - s * 0.6, y + s * 0.44, s * 0.08, '#3a2a1c'); // tail
    ctx.fillStyle = pal.accent; // saddle blanket
    ctx.fillRect(x - s * 0.2, y + s * 0.02, s * 0.4, s * 0.2);
    // rider with lance
    body(ctx, x, y - s * 0.34, s * 0.44, s * 0.4, pal);
    limb(ctx, x + s * 0.16, y - s * 0.2, x + s * 0.62, y - s * 0.44, s * 0.055, '#8a5a33');
    ctx.fillStyle = pal.metal;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.76, y - s * 0.5); ctx.lineTo(x + s * 0.6, y - s * 0.36); ctx.lineTo(x + s * 0.58, y - s * 0.5);
    ctx.closePath(); ctx.fill();
    head(ctx, x, y - s * 0.56, s * 0.16, pal, pal.metal);
    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.ellipse(x - s * 0.04, y - s * 0.76, s * 0.17, s * 0.07, -0.5, 0, Math.PI * 2); ctx.fill();
  },
  archer(ctx, x, y, s, pal) {
    body(ctx, x, y, s * 0.5, s * 0.52, pal);
    // bow
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = s * 0.06; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x + s * 0.34, y - s * 0.05, s * 0.42, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5;
    const bx = x + s * 0.34 + Math.cos(1.25) * s * 0.42, by = s * 0.42 * Math.sin(1.25);
    ctx.beginPath(); ctx.moveTo(bx, y - s * 0.05 - by); ctx.lineTo(bx, y - s * 0.05 + by); ctx.stroke();
    limb(ctx, x + s * 0.14, y, x + s * 0.4, y - s * 0.05, s * 0.09, pal.skin);
    // hood
    head(ctx, x, y - s * 0.3, s * 0.18, pal, pal.dark);
    ctx.fillStyle = pal.dark;
    ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 0.22); ctx.quadraticCurveTo(x, y - s * 0.62, x + s * 0.22, y - s * 0.24);
    ctx.quadraticCurveTo(x, y - s * 0.38, x - s * 0.2, y - s * 0.22); ctx.fill();
    // quiver
    limb(ctx, x - s * 0.3, y - s * 0.1, x - s * 0.4, y + s * 0.3, s * 0.11, '#6b3f24');
  },
  mage(ctx, x, y, s, pal) {
    // robe
    ctx.fillStyle = pal.side === 'player' ? '#5b4a9e' : '#6e2f5e';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.34, y + s * 0.56); ctx.quadraticCurveTo(x - s * 0.2, y - s * 0.1, x, y - s * 0.18);
    ctx.quadraticCurveTo(x + s * 0.2, y - s * 0.1, x + s * 0.34, y + s * 0.56);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.accent; ctx.fillRect(x - s * 0.3, y + s * 0.44, s * 0.6, s * 0.07);
    // staff with ember orb
    limb(ctx, x + s * 0.36, y + s * 0.5, x + s * 0.42, y - s * 0.44, s * 0.06, '#5a3a22');
    const glow = ctx.createRadialGradient(x + s * 0.43, y - s * 0.54, 1, x + s * 0.43, y - s * 0.54, s * 0.24);
    glow.addColorStop(0, 'rgba(255,190,90,0.95)'); glow.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + s * 0.43, y - s * 0.54, s * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(x + s * 0.43, y - s * 0.54, s * 0.1, 0, Math.PI * 2); ctx.fill();
    head(ctx, x, y - s * 0.32, s * 0.17, pal, '#e8e3d9');
    // pointed hat
    ctx.fillStyle = pal.side === 'player' ? '#463a7d' : '#57254b';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.3, y - s * 0.42); ctx.quadraticCurveTo(x + s * 0.02, y - s * 0.95, x + s * 0.3, y - s * 0.86);
    ctx.quadraticCurveTo(x + s * 0.16, y - s * 0.6, x + s * 0.3, y - s * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.42, s * 0.34, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  },
  cleric(ctx, x, y, s, pal) {
    ctx.fillStyle = pal.side === 'player' ? '#e8e3d9' : '#cfc4b8';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.32, y + s * 0.56); ctx.quadraticCurveTo(x - s * 0.18, y - s * 0.08, x, y - s * 0.16);
    ctx.quadraticCurveTo(x + s * 0.18, y - s * 0.08, x + s * 0.32, y + s * 0.56);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.main; ctx.fillRect(x - s * 0.05, y - s * 0.08, s * 0.1, s * 0.5); // stole
    ctx.fillStyle = pal.accent;
    ctx.fillRect(x - s * 0.11, y + s * 0.06, s * 0.22, s * 0.07);
    ctx.fillRect(x - s * 0.035, y - s * 0.02, s * 0.07, s * 0.22);
    limb(ctx, x + s * 0.34, y + s * 0.5, x + s * 0.38, y - s * 0.5, s * 0.055, '#8a5a33');
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(x + s * 0.38, y - s * 0.56, s * 0.09, 0, Math.PI * 2); ctx.fill();
    head(ctx, x, y - s * 0.32, s * 0.17, pal, '#8a8a8a');
    ctx.strokeStyle = 'rgba(255,220,130,0.9)'; ctx.lineWidth = 2.5; // halo
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.58, s * 0.2, s * 0.06, 0, 0, Math.PI * 2); ctx.stroke();
  },
  brute(ctx, x, y, s, pal) {
    body(ctx, x, y - s * 0.06, s * 0.78, s * 0.6, pal);
    limb(ctx, x - s * 0.36, y, x - s * 0.5, y + s * 0.34, s * 0.16, pal.skin);
    limb(ctx, x + s * 0.36, y - s * 0.04, x + s * 0.52, y - s * 0.3, s * 0.16, pal.skin);
    limb(ctx, x + s * 0.52, y - s * 0.3, x + s * 0.62, y - s * 0.62, s * 0.13, '#6b3f24'); // club
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath(); ctx.ellipse(x + s * 0.64, y - s * 0.68, s * 0.13, s * 0.18, 0.4, 0, Math.PI * 2); ctx.fill();
    head(ctx, x, y - s * 0.38, s * 0.2, pal, '#2e2e2e');
    ctx.fillStyle = pal.accent; // war paint stripe
    ctx.fillRect(x - s * 0.18, y - s * 0.42, s * 0.36, s * 0.07);
  },
  warlord(ctx, x, y, s, pal) {
    // cape
    ctx.fillStyle = '#3a1420';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.3, y - s * 0.3); ctx.quadraticCurveTo(x - s * 0.62, y + s * 0.2, x - s * 0.44, y + s * 0.6);
    ctx.lineTo(x + s * 0.1, y + s * 0.6); ctx.quadraticCurveTo(x - s * 0.1, y, x - s * 0.05, y - s * 0.34);
    ctx.closePath(); ctx.fill();
    body(ctx, x, y - s * 0.04, s * 0.66, s * 0.58, pal);
    ctx.fillStyle = pal.metal; // breastplate
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.12, s * 0.24, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7847';
    ctx.beginPath(); ctx.arc(x, y + s * 0.1, s * 0.08, 0, Math.PI * 2); ctx.fill(); // ember sigil
    limb(ctx, x + s * 0.32, y, x + s * 0.5, y - s * 0.34, s * 0.11, pal.skin);
    limb(ctx, x + s * 0.5, y - s * 0.34, x + s * 0.58, y - s * 0.74, s * 0.08, '#d7dee3'); // greatsword
    head(ctx, x, y - s * 0.38, s * 0.19, pal, '#1c1c22');
    // horned crown
    ctx.strokeStyle = '#e8e3d9'; ctx.lineWidth = s * 0.07; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 0.16, y - s * 0.5);
    ctx.quadraticCurveTo(x - s * 0.42, y - s * 0.62, x - s * 0.4, y - s * 0.86); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * 0.16, y - s * 0.5);
    ctx.quadraticCurveTo(x + s * 0.42, y - s * 0.62, x + s * 0.4, y - s * 0.86); ctx.stroke();
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(x - s * 0.18, y - s * 0.56, s * 0.36, s * 0.1);
  },
};

export function drawUnit(ctx, unit, cx, cy, size, opts = {}) {
  const pal = { ...PALETTES[unit.side], side: unit.side };
  const scale = unit.cls === 'warlord' || unit.cls === 'brute' ? 1.12 : 1;
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  if (opts.grey) ctx.filter = 'grayscale(0.75) brightness(0.75)';
  // ground shadow + team ring
  ctx.fillStyle = 'rgba(20,30,20,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + size * 0.42, size * 0.36, size * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? 'rgba(64,200,220,0.95)' : 'rgba(255,90,80,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + size * 0.42, size * 0.38, size * 0.14, 0, 0, Math.PI * 2); ctx.stroke();
  const bob = opts.bob ? Math.sin(opts.bob) * 2 : 0;
  DRAWERS[unit.cls](ctx, cx, cy + bob, size * scale, pal);
  ctx.restore();
}
