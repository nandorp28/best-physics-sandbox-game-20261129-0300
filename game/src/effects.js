/**
 * effects.js — TUMBLEWORKS juice: dust, debris, sparks and screen shake.
 *
 * One job: make force visible. Particles spawn when sticks break, crates
 * land hard, or kegs blow; the camera shakes in proportion to the blast.
 * Nothing here touches physics or game state.
 */

export function createEffects() {
  return {
    particles: [], // {x,y,vx,vy,life,maxLife,size,color,grav}
    shake: 0, // remaining shake magnitude
    shakeX: 0,
    shakeY: 0,
    flashes: [], // expanding rings {x,y,r,maxR,life}
    floats: [], // rising text {x,y,text,life,color}
  };
}

function spawn(effects, x, y, opts) {
  effects.particles.push({
    x, y,
    vx: opts.vx ?? 0,
    vy: opts.vy ?? 0,
    life: opts.life ?? 40,
    maxLife: opts.life ?? 40,
    size: opts.size ?? 3,
    color: opts.color ?? '#8a6b45',
    grav: opts.grav ?? 0.2,
  });
}

/** Puff of dust where something hit the ground. */
export function dust(effects, x, y, n = 8) {
  for (let i = 0; i < n; i++) {
    spawn(effects, x + (Math.random() - 0.5) * 14, y - 2, {
      vx: (Math.random() - 0.5) * 2.2,
      vy: -Math.random() * 1.6,
      life: 26 + Math.random() * 18,
      size: 2 + Math.random() * 3,
      color: '#cbb28a',
      grav: 0.05,
    });
  }
}

/** Wood chips + splinters when a stick snaps. */
export function splinters(effects, x, y, n = 10) {
  const colors = ['#b07a3e', '#8a5a24', '#d9a75f'];
  for (let i = 0; i < n; i++) {
    spawn(effects, x, y, {
      vx: (Math.random() - 0.5) * 5,
      vy: -Math.random() * 4 - 1,
      life: 30 + Math.random() * 20,
      size: 2 + Math.random() * 2.5,
      color: colors[i % colors.length],
      grav: 0.35,
    });
  }
}

/** Fireball + smoke + ring + shake for a keg. */
export function explosion(effects, x, y) {
  const fire = ['#ffdf5e', '#ff9a3d', '#e2543e', '#7a2c12'];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * 6;
    spawn(effects, x, y, {
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1,
      life: 24 + Math.random() * 22,
      size: 3 + Math.random() * 4,
      color: fire[i % fire.length],
      grav: 0.08,
    });
  }
  for (let i = 0; i < 10; i++) {
    spawn(effects, x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 20, {
      vx: (Math.random() - 0.5) * 1,
      vy: -0.4 - Math.random() * 0.8,
      life: 60 + Math.random() * 30,
      size: 6 + Math.random() * 6,
      color: 'rgba(90, 90, 90, 0.5)',
      grav: -0.02,
    });
  }
  effects.flashes.push({ x, y, r: 8, maxR: 130, life: 18 });
  effects.shake = Math.max(effects.shake, 13);
}

/** Floating score / event text. */
export function floatText(effects, x, y, text, color = '#2e5c24') {
  effects.floats.push({ x, y, text, life: 70, color });
}

export function addShake(effects, amount) {
  effects.shake = Math.min(18, effects.shake + amount);
}

export function updateEffects(effects) {
  for (const p of effects.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.grav;
    p.vx *= 0.985;
    p.life--;
  }
  effects.particles = effects.particles.filter((p) => p.life > 0);
  for (const f of effects.flashes) {
    f.r += (f.maxR - f.r) * 0.22;
    f.life--;
  }
  effects.flashes = effects.flashes.filter((f) => f.life > 0);
  for (const t of effects.floats) {
    t.y -= 0.7;
    t.life--;
  }
  effects.floats = effects.floats.filter((t) => t.life > 0);
  // shake decays; the offset is re-randomised every frame while it lasts
  effects.shake *= 0.86;
  if (effects.shake < 0.3) {
    effects.shake = 0;
    effects.shakeX = 0;
    effects.shakeY = 0;
  } else {
    effects.shakeX = (Math.random() - 0.5) * effects.shake;
    effects.shakeY = (Math.random() - 0.5) * effects.shake;
  }
}

export function drawEffects(ctx, effects) {
  for (const f of effects.flashes) {
    ctx.strokeStyle = `rgba(255, 190, 80, ${Math.max(0, f.life / 18)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of effects.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const t of effects.floats) {
    ctx.globalAlpha = Math.min(1, t.life / 30);
    ctx.fillStyle = t.color;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}
