/**
 * enemy.js - Zombie classes driven by FSM (Automaton #1)
 *
 * FSM States:
 *   WALK            – moving left toward plants
 *   EAT_PLANT       – stopped, eating the plant blocking the row
 *   STUNNED         – briefly paused after being hit
 *   SPECIAL_ABILITY – zombie-specific ability (speed burst / shield)
 *   DEAD            – death animation, then removed
 *
 * Transition table:
 *   WALK            + PLANT_FOUND      → EAT_PLANT
 *   WALK            + SPECIAL_TRIGGER  → SPECIAL_ABILITY
 *   EAT_PLANT       + PLANT_DESTROYED  → WALK
 *   EAT_PLANT       + HIT              → STUNNED
 *   STUNNED         + STUN_EXPIRED     → WALK
 *   STUNNED         + PLANT_STILL_HERE → EAT_PLANT
 *   SPECIAL_ABILITY + ABILITY_DONE     → WALK
 *   ANY             + (hp<=0)          → DEAD  (forceState)
 */

const ZOMBIE_STATES = {
  WALK: {
    onEnter(from, z) { if (z) z.isEating = false; },
    onUpdate() {},
    onExit() {}
  },
  EAT_PLANT: {
    onEnter(from, z) { if (z) z.isEating = true; },
    onUpdate() {},
    onExit(to, z)   { if (z) z.isEating = false; }
  },
  STUNNED: {
    onEnter(from, z) { if (z) { z.isEating = false; z.stunTimer = 0; } },
    onUpdate() {},
    onExit() {}
  },
  SPECIAL_ABILITY: {
    onEnter(from, z) { if (z) z.activateSpecial(); },
    onUpdate() {},
    onExit(to, z)    { if (z) z.deactivateSpecial(); }
  },
  DEAD: {
    onEnter(from, z) { if (z) { z.isEating = false; z.deadTimer = 0; } },
    onUpdate() {},
    onExit() {}
  }
};

const ZOMBIE_TRANSITIONS = {
  WALK:            { PLANT_FOUND: 'EAT_PLANT', SPECIAL_TRIGGER: 'SPECIAL_ABILITY', DIED: 'DEAD' },
  EAT_PLANT:       { PLANT_DESTROYED: 'WALK',  HIT: 'STUNNED',                     DIED: 'DEAD' },
  STUNNED:         { STUN_EXPIRED: 'WALK',      PLANT_STILL_HERE: 'EAT_PLANT',      DIED: 'DEAD' },
  SPECIAL_ABILITY: { ABILITY_DONE: 'WALK',                                           DIED: 'DEAD' },
  DEAD:            {}
};

// ─── Zombie types ──────────────────────────────────────────────────────────────
const ZOMBIE_TYPES = [
  { id: 0, name: 'Basic',   hp: 150, speed: 38,  eatDps: 25, score: 100, color: '#8fbc5a', accent: '#5f8a3a', specialName: 'Lurch'  },
  { id: 1, name: 'Runner',  hp: 100, speed: 65,  eatDps: 20, score: 150, color: '#f0b040', accent: '#c07010', specialName: 'Dash'   },
  { id: 2, name: 'Armored', hp: 300, speed: 28,  eatDps: 30, score: 200, color: '#8899aa', accent: '#556677', specialName: 'Shield' },
  { id: 3, name: 'Conehead',hp: 400, speed: 32,  eatDps: 35, score: 250, color: '#c8a050', accent: '#906020', specialName: 'Charge' },
];

// ─── Zombie class ──────────────────────────────────────────────────────────────
class Zombie {
  constructor(typeId, row, startX) {
    const cfg         = ZOMBIE_TYPES[typeId] || ZOMBIE_TYPES[0];
    this.typeId       = cfg.id;
    this.name         = cfg.name;
    this.row          = row;
    this.x            = startX;
    this.y            = 0;        // set by game based on row
    this.width        = 52;
    this.height       = 70;

    this.maxHp        = cfg.hp;
    this.hp           = cfg.hp;
    this.baseSpeed    = cfg.speed;
    this.speed        = cfg.speed;
    this.eatDps       = cfg.eatDps;
    this.scoreValue   = cfg.score;
    this.color        = cfg.color;
    this.accent       = cfg.accent;
    this.specialName  = cfg.specialName;

    this.isEating     = false;
    this.isRemoved    = false;
    this.targetPlant  = null;

    this.stunTimer    = 0;
    this.stunDuration = 1500;

    this.specialTimer    = 0;
    this.specialDuration = 3000;
    this.specialCooldown = 6000 + Math.random() * 4000;

    this.deadTimer    = 0;
    this.shieldActive = false;

    // FSM (Automaton #1)
    this.fsm = new FSM(ZOMBIE_STATES, ZOMBIE_TRANSITIONS, 'WALK');
    ZOMBIE_STATES.WALK.onEnter(null, this);
  }

  // ── Per-frame update ────────────────────────────────────────────────────────
  update(dt, grid) {
    if (this.isRemoved) return;

    // Universal: health check
    if (this.hp <= 0 && !this.fsm.is('DEAD')) {
      this.fsm.forceState('DEAD', this);
    }

    const state = this.fsm.getCurrentState();

    switch (state) {
      case 'WALK':            this._walk(dt, grid);    break;
      case 'EAT_PLANT':       this._eat(dt);           break;
      case 'STUNNED':         this._stunned(dt, grid); break;
      case 'SPECIAL_ABILITY': this._special(dt, grid); break;
      case 'DEAD':            this._dead(dt);          break;
    }

    // Special cooldown trigger (only while walking)
    if (state === 'WALK') {
      this.specialCooldown -= dt;
      if (this.specialCooldown <= 0) {
        this.specialCooldown = 8000 + Math.random() * 4000;
        this.fsm.transition('SPECIAL_TRIGGER', this);
      }
    }

    this.fsm.update(dt, this);
  }

  _walk(dt, grid) {
    const plant = this._nearestPlantInRow(grid);
    if (plant && this._touching(plant)) {
      this.targetPlant = plant;
      this.fsm.transition('PLANT_FOUND', this);
      return;
    }
    this.x -= this.speed * (dt / 1000);
  }

  _eat(dt) {
    if (!this.targetPlant || this.targetPlant.hp <= 0 || this.targetPlant.isRemoved) {
      this.targetPlant = null;
      this.fsm.transition('PLANT_DESTROYED', this);
      return;
    }
    this.targetPlant.hp -= this.eatDps * (dt / 1000);
    if (this.targetPlant.hp <= 0) {
      this.targetPlant.isRemoved = true;
      this.targetPlant = null;
      this.fsm.transition('PLANT_DESTROYED', this);
    }
  }

  _stunned(dt, grid) {
    this.stunTimer += dt;
    if (this.stunTimer >= this.stunDuration) {
      this.stunTimer = 0;
      const plant = this._nearestPlantInRow(grid);
      if (plant && this._touching(plant)) {
        this.targetPlant = plant;
        this.fsm.transition('PLANT_STILL_HERE', this);
      } else {
        this.fsm.transition('STUN_EXPIRED', this);
      }
    }
  }

  _special(dt, grid) {
    this.specialTimer += dt;
    if (this.specialTimer >= this.specialDuration) {
      this.specialTimer = 0;
      this.fsm.transition('ABILITY_DONE', this);
      return;
    }
    // During special: Runner dashes, others walk normally
    this.x -= this.speed * (dt / 1000);
    // If we hit a plant during special, go eat it
    const plant = this._nearestPlantInRow(grid);
    if (plant && this._touching(plant)) {
      this.targetPlant = plant;
      this.specialTimer = 0;
      this.fsm.forceState('EAT_PLANT', this);
    }
  }

  _dead(dt) {
    this.deadTimer += dt;
    if (this.deadTimer >= 700) this.isRemoved = true;
  }

  _nearestPlantInRow(grid) {
    if (!grid) return null;
    let nearest = null, nearestDist = Infinity;
    for (let col = 0; col < grid.cols; col++) {
      const plant = grid.getPlant(this.row, col);
      if (!plant || plant.isRemoved || plant.hp <= 0) continue;
      const px   = grid.cellCenterX(col);
      const dist = this.x - px;
      if (dist >= -20 && dist < nearestDist) {
        nearestDist = dist;
        nearest     = plant;
      }
    }
    return nearest;
  }

  _touching(plant) {
    if (!plant) return false;
    return Math.abs(this.x - plant.x) < plant.width / 2 + 10;
  }

  takeDamage(amount) {
    if (this.fsm.is('DEAD')) return;
    const dmg = this.shieldActive ? amount * 0.5 : amount;
    this.hp  -= dmg;
    if (this.hp > 0 && !this.fsm.is('STUNNED')) {
      if (this.fsm.is('EAT_PLANT')) this.fsm.transition('HIT', this);
      else if (this.fsm.is('WALK'))  this.fsm.transition('HIT', this);
    }
  }

  activateSpecial() {
    if (this.typeId === 1) this.speed = this.baseSpeed * 2.2; // Runner: speed burst
    if (this.typeId === 2) this.shieldActive = true;           // Armored: shield
    if (this.typeId === 3) this.speed = this.baseSpeed * 1.6; // Conehead: charge
  }

  deactivateSpecial() {
    this.speed       = this.baseSpeed;
    this.shieldActive = false;
  }

  // ── Drawing ─────────────────────────────────────────────────────────────────
  draw(ctx) {
    if (this.isRemoved) return;
    const state = this.fsm.getCurrentState();
    const alpha = state === 'DEAD' ? Math.max(0, 1 - this.deadTimer / 700) : 1;
    const cx    = this.x;
    const cy    = this.y;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Speed glow
    if (this.fsm.is('SPECIAL_ABILITY') && (this.typeId === 1 || this.typeId === 3)) {
      ctx.shadowColor = '#ff8800';
      ctx.shadowBlur  = 18;
    }

    // Shield ring
    if (this.shieldActive) {
      ctx.strokeStyle = '#90caf9';
      ctx.lineWidth   = 3;
      ctx.beginPath();
      ctx.arc(cx, cy - 30, 30, 0, Math.PI * 2);
      ctx.stroke();
    }

    this._drawBody(ctx, cx, cy, state);
    this._drawHpBar(ctx, cx, cy);

    ctx.restore();
  }

  _drawBody(ctx, cx, cy, state) {
    const topY  = cy - this.height + 10;
    const bob   = state === 'WALK' ? Math.sin(Date.now() / 160) * 3 : 0;
    const swing = state === 'WALK' ? Math.sin(Date.now() / 180) * 10 : 0;

    // Legs
    ctx.fillStyle = this.accent;
    for (const [side, sw] of [[-1, swing], [1, -swing]]) {
      ctx.save();
      ctx.translate(cx + side * 10, cy);
      ctx.rotate((sw * Math.PI) / 180);
      ctx.fillRect(-5, 0, 10, 20);
      ctx.fillStyle = '#3e2a10';
      ctx.fillRect(-6, 18, 12, 7);
      ctx.restore();
      ctx.fillStyle = this.accent;
    }

    // Body
    ctx.fillStyle = this.color;
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur  = 6;
    this._roundRect(ctx, cx - 17, topY + 20 + bob, 34, 38, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle  = this.accent;
    ctx.fillRect(cx - 17, topY + 30 + bob, 34, 3);

    // Arms
    const armAngle = state === 'WALK' ? Math.sin(Date.now() / 220) * 0.3 : 0.55;
    ctx.fillStyle  = this.color;
    for (const [side, sign] of [[-1, -1], [1, 1]]) {
      ctx.save();
      ctx.translate(cx + side * 17, topY + 26 + bob);
      ctx.rotate(sign * armAngle);
      ctx.fillRect(side === -1 ? -13 : 0, 0, 13, 7);
      ctx.restore();
    }

    // Head
    const headGrad = ctx.createRadialGradient(cx, topY + 12 + bob, 2, cx, topY + 12 + bob, 17);
    headGrad.addColorStop(0, '#c8e8a0');
    headGrad.addColorStop(1, '#7ab040');
    ctx.fillStyle   = headGrad;
    ctx.shadowBlur  = 4;
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(cx, topY + 12 + bob, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Conehead hat
    if (this.typeId === 3) {
      ctx.fillStyle = '#ff8f00';
      ctx.beginPath();
      ctx.moveTo(cx, topY - 14 + bob);
      ctx.lineTo(cx - 10, topY + 2 + bob);
      ctx.lineTo(cx + 10, topY + 2 + bob);
      ctx.closePath();
      ctx.fill();
    }

    // Type label
    const labels = { 0: 'Z', 1: '⚡', 2: '🛡', 3: '🎩' };
    ctx.fillStyle = this.accent;
    ctx.font      = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[this.typeId] || 'Z', cx, topY + 12 + bob);

    // Eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(cx - 6, topY + 9 + bob,  4, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6, topY + 9 + bob,  4, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';
    const ps = state === 'EAT_PLANT' ? -3 : -2;
    ctx.beginPath(); ctx.ellipse(cx - 6 + ps, topY + 10 + bob, 2, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6 + ps, topY + 10 + bob, 2, 2.5, 0, 0, Math.PI * 2); ctx.fill();

    // Mouth
    ctx.strokeStyle = '#111';
    ctx.lineWidth   = 1.5;
    if (state === 'EAT_PLANT') {
      ctx.fillStyle = '#880000';
      ctx.beginPath();
      ctx.ellipse(cx, topY + 21 + bob, 7, 4, 0, 0, Math.PI);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 5, topY + 21 + bob);
      ctx.lineTo(cx + 5, topY + 21 + bob);
      ctx.stroke();
    }

    // Stun stars
    if (state === 'STUNNED') {
      const t = Date.now() / 300;
      for (let i = 0; i < 3; i++) {
        const a  = t + (i * Math.PI * 2) / 3;
        ctx.fillStyle   = '#ffe066';
        ctx.font        = '13px sans-serif';
        ctx.textAlign   = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', cx + Math.cos(a) * 22, topY - 5 + Math.sin(a) * 8);
      }
    }

    // FSM state badge (debug / educational)
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.font      = '8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(state, cx, topY - 6 + bob);
  }

  _drawHpBar(ctx, cx, cy) {
    const bw = 44, bh = 5;
    const bx = cx - bw / 2, by = cy - this.height;
    ctx.fillStyle = '#330000';
    ctx.fillRect(bx, by, bw, bh);
    const ratio = Math.max(0, this.hp / this.maxHp);
    ctx.fillStyle = `hsl(${Math.round(ratio * 120)},80%,40%)`;
    ctx.fillRect(bx, by, bw * ratio, bh);
    ctx.strokeStyle = '#000';
    ctx.lineWidth   = 1;
    ctx.strokeRect(bx, by, bw, bh);
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
