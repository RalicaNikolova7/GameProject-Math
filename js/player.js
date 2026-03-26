/**
 * player.js - Plants with FSM (Automaton #2)
 *
 * Plant FSM States:
 *   GROWING  – just placed, short grow animation (1s)
 *   READY    – fully grown, can act (shoot / generate sun)
 *   COOLDOWN – just acted, waiting before next action
 *   DEAD     – hp <= 0, fade-out animation
 *
 * Transitions:
 *   GROWING  + GROW_DONE   → READY
 *   READY    + ACTED       → COOLDOWN
 *   COOLDOWN + READY_AGAIN → READY
 *   ANY      + DIED        → DEAD  (forceState)
 */

// ─── Plant FSM state definitions ─────────────────────────────────────────────
const PLANT_STATES = {
  GROWING: {
    onEnter(from, plant) { if (plant) plant.growTimer = 0; },
    onUpdate(dt, plant)  {},
    onExit(to, plant)    {}
  },
  READY: {
    onEnter(from, plant) {},
    onUpdate(dt, plant)  {},
    onExit(to, plant)    {}
  },
  COOLDOWN: {
    onEnter(from, plant) { if (plant) plant.coolTimer = 0; },
    onUpdate(dt, plant)  {},
    onExit(to, plant)    {}
  },
  DEAD: {
    onEnter(from, plant) { if (plant) plant.deadTimer = 0; },
    onUpdate(dt, plant)  {},
    onExit(to, plant)    {}
  }
};

const PLANT_TRANSITIONS = {
  GROWING:  { GROW_DONE: 'READY',    DIED: 'DEAD' },
  READY:    { ACTED: 'COOLDOWN',     DIED: 'DEAD' },
  COOLDOWN: { READY_AGAIN: 'READY',  DIED: 'DEAD' },
  DEAD:     {}
};

// ─── Plant configs ─────────────────────────────────────────────────────────────
const PLANT_TYPES = {
  sunflower: {
    name: 'Sunflower',
    cost: 50,
    hp: 80,
    cooldown: 8000,   // ms between sun productions
    color: '#f5c518',
    accent: '#e8a000',
    key: '1'
  },
  peashooter: {
    name: 'Peashooter',
    cost: 100,
    hp: 100,
    cooldown: 1500,   // ms between shots
    color: '#4caf50',
    accent: '#2e7d32',
    key: '2'
  },
  wallnut: {
    name: 'Wall-nut',
    cost: 50,
    hp: 400,
    cooldown: 0,      // doesn't act
    color: '#a0522d',
    accent: '#6b3310',
    key: '3'
  }
};

// ─── Plant class ───────────────────────────────────────────────────────────────
class Plant {
  constructor(type, row, col, x, y) {
    this.type      = type;   // 'sunflower' | 'peashooter' | 'wallnut'
    this.row       = row;
    this.col       = col;
    this.x         = x;     // center x
    this.y         = y;     // center y
    this.width     = 54;
    this.height    = 54;

    const cfg      = PLANT_TYPES[type];
    this.name      = cfg.name;
    this.maxHp     = cfg.hp;
    this.hp        = cfg.hp;
    this.cooldown  = cfg.cooldown;
    this.color     = cfg.color;
    this.accent    = cfg.accent;

    this.growTimer = 0;
    this.coolTimer = 0;
    this.deadTimer = 0;
    this.isRemoved = false;

    // FSM
    this.fsm = new FSM(PLANT_STATES, PLANT_TRANSITIONS, 'GROWING');
    PLANT_STATES.GROWING.onEnter(null, this);
  }

  update(dt) {
    if (this.isRemoved) return;

    const state = this.fsm.getCurrentState();

    // Health → DEAD
    if (this.hp <= 0 && state !== 'DEAD') {
      this.fsm.forceState('DEAD', this);
    }

    switch (state) {
      case 'GROWING':
        this.growTimer += dt;
        if (this.growTimer >= 800) {
          this.fsm.transition('GROW_DONE', this);
        }
        break;

      case 'READY':
        // Peashooter and Sunflower act immediately when READY (caller checks)
        break;

      case 'COOLDOWN':
        this.coolTimer += dt;
        if (this.cooldown > 0 && this.coolTimer >= this.cooldown) {
          this.fsm.transition('READY_AGAIN', this);
        }
        break;

      case 'DEAD':
        this.deadTimer += dt;
        if (this.deadTimer >= 600) this.isRemoved = true;
        break;
    }

    this.fsm.update(dt, this);
  }

  /** Called by game when plant shoots or produces sun. Moves FSM to COOLDOWN. */
  act() {
    if (this.fsm.is('READY')) {
      this.fsm.transition('ACTED', this);
    }
  }

  isReady() {
    return this.fsm.is('READY');
  }

  draw(ctx) {
    if (this.isRemoved) return;
    const state = this.fsm.getCurrentState();
    const alpha = state === 'DEAD' ? Math.max(0, 1 - this.deadTimer / 600) : 1;
    const scale = state === 'GROWING' ? 0.3 + 0.7 * (this.growTimer / 800) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(this.x, this.y);
    ctx.scale(scale, scale);

    this._drawShape(ctx, state);

    // HP bar (only when damaged)
    if (this.hp < this.maxHp && state !== 'DEAD') {
      this._drawHpBar(ctx);
    }

    ctx.restore();
  }

  _drawShape(ctx, state) {
    switch (this.type) {
      case 'sunflower':  this._drawSunflower(ctx, state); break;
      case 'peashooter': this._drawPeashooter(ctx, state); break;
      case 'wallnut':    this._drawWallnut(ctx, state);    break;
    }
  }

  _drawSunflower(ctx, state) {
    const pulse = state === 'READY' ? 1 + 0.08 * Math.sin(Date.now() / 400) : 1;
    // Petals
    ctx.fillStyle = this.color;
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 + Date.now() / 3000;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(angle) * 16 * pulse,
        Math.sin(angle) * 16 * pulse,
        7, 12, angle, 0, Math.PI * 2
      );
      ctx.fill();
    }
    // Center
    ctx.fillStyle = '#6b3a00';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    // Stem
    ctx.fillStyle = '#388e3c';
    ctx.fillRect(-3, 13, 6, 18);
  }

  _drawPeashooter(ctx, state) {
    // Body
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 2, 20, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = this.accent;
    ctx.beginPath();
    ctx.arc(0, -8, 15, 0, Math.PI * 2);
    ctx.fill();
    // Barrel (points right)
    ctx.fillStyle = '#1b5e20';
    ctx.fillRect(12, -12, 16, 8);
    // Eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-5, -10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(-4, -10, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Cooldown dim overlay
    if (state === 'COOLDOWN') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawWallnut(ctx, state) {
    const hpRatio = this.hp / this.maxHp;
    const baseColor = hpRatio > 0.5 ? this.color : (hpRatio > 0.25 ? '#cd853f' : '#8b2500');
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Face lines
    ctx.strokeStyle = this.accent;
    ctx.lineWidth = 2;
    // Eyes
    const eyeY = hpRatio > 0.5 ? -8 : -6;
    ctx.strokeStyle = '#4a2000';
    ctx.beginPath(); ctx.arc(-8, eyeY, 4, 0, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(8,  eyeY, 4, 0, Math.PI); ctx.stroke();
    // Mouth – grimace when low HP
    ctx.beginPath();
    if (hpRatio > 0.5) {
      ctx.arc(0, 6, 7, 0, Math.PI);
    } else {
      ctx.arc(0, 10, 7, Math.PI, 0);
    }
    ctx.stroke();
    // Cracks when damaged
    if (hpRatio < 0.7) {
      ctx.strokeStyle = '#4a2000';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-5, -15); ctx.lineTo(-10, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -10);  ctx.lineTo(15, 5);  ctx.stroke();
    }
  }

  _drawHpBar(ctx) {
    const w = 44, h = 5;
    ctx.fillStyle = '#333';
    ctx.fillRect(-w / 2, 28, w, h);
    const ratio = Math.max(0, this.hp / this.maxHp);
    ctx.fillStyle = `hsl(${Math.round(ratio * 120)}, 80%, 45%)`;
    ctx.fillRect(-w / 2, 28, w * ratio, h);
  }
}

// ─── Projectile ───────────────────────────────────────────────────────────────
class Projectile {
  constructor(x, y, row, damage, color) {
    this.x         = x;
    this.y         = y;
    this.row       = row;
    this.damage    = damage;
    this.color     = color;
    this.speed     = 300;   // px/s, moves right → left... actually RIGHT (toward zombies on right)
    this.radius    = 6;
    this.isRemoved = false;
  }

  update(dt) {
    this.x += this.speed * (dt / 1000);
    if (this.x > 1400) this.isRemoved = true;
  }

  draw(ctx) {
    if (this.isRemoved) return;
    ctx.save();
    ctx.shadowColor = this.color;
    ctx.shadowBlur  = 10;
    ctx.fillStyle   = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ─── Sun drop ─────────────────────────────────────────────────────────────────
class SunDrop {
  constructor(x, targetY) {
    this.x         = x;
    this.y         = 0;
    this.targetY   = targetY;
    this.radius    = 18;
    this.speed     = 80;   // px/s falling
    this.value     = 25;
    this.isRemoved = false;
    this.lifeTimer = 0;
    this.lifetime  = 7000; // disappears after 7s if not collected
  }

  update(dt) {
    if (this.y < this.targetY) {
      this.y += this.speed * (dt / 1000);
    } else {
      this.lifeTimer += dt;
      if (this.lifeTimer >= this.lifetime) this.isRemoved = true;
    }
  }

  contains(mx, my) {
    const dx = mx - this.x, dy = my - this.y;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  draw(ctx) {
    if (this.isRemoved) return;
    const pulse = 1 + 0.1 * Math.sin(Date.now() / 300);
    const fade  = this.lifeTimer > 5000 ? 1 - (this.lifeTimer - 5000) / 2000 : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.shadowColor = '#ffe066';
    ctx.shadowBlur  = 14;
    // Outer glow
    const grad = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, this.radius * pulse);
    grad.addColorStop(0, '#fff176');
    grad.addColorStop(1, '#f9a825');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#795548';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☀', this.x, this.y);
    ctx.restore();
  }
}
