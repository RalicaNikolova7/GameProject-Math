/**
 * main.js - Game coordinator
 *
 * Manages: canvas, grid, game loop, waves, collision detection,
 *          sun system, score, win/lose conditions.
 */

// ─── Grid ─────────────────────────────────────────────────────────────────────
class Grid {
  constructor(rows, cols, offsetX, offsetY, cellW, cellH) {
    this.rows    = rows;
    this.cols    = cols;
    this.offsetX = offsetX;  // left edge of playable grid
    this.offsetY = offsetY;  // top edge
    this.cellW   = cellW;
    this.cellH   = cellH;

    // cells[row][col] = Plant | null
    this.cells = Array.from({ length: rows }, () => Array(cols).fill(null));
  }

  cellCenterX(col) { return this.offsetX + col * this.cellW + this.cellW / 2; }
  cellCenterY(row) { return this.offsetY + row * this.cellH + this.cellH / 2; }

  getPlant(row, col) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
    return this.cells[row][col];
  }

  setPlant(row, col, plant) { this.cells[row][col] = plant; }
  removePlant(row, col)     { this.cells[row][col] = null;  }

  /** Return {row, col} for canvas coords, or null if out of grid. */
  cellAt(x, y) {
    const col = Math.floor((x - this.offsetX) / this.cellW);
    const row = Math.floor((y - this.offsetY) / this.cellH);
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return null;
    return { row, col };
  }

  draw(ctx) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = this.offsetX + c * this.cellW;
        const y = this.offsetY + r * this.cellH;
        // Lane-style shading: row-based with subtle checkerboard variation
        const rowEven = r % 2 === 0;
        ctx.fillStyle = rowEven
          ? ((r + c) % 2 === 0 ? '#2e7d32' : '#337a37')
          : ((r + c) % 2 === 0 ? '#347a38' : '#38843d');
        ctx.fillRect(x, y, this.cellW, this.cellH);
        // Cell border
        ctx.strokeStyle = 'rgba(0,0,0,0.1)';
        ctx.lineWidth   = 1;
        ctx.strokeRect(x, y, this.cellW, this.cellH);
      }
    }
    // Draw all plants
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const p = this.cells[r][c];
        if (p && !p.isRemoved) p.draw(ctx);
        else if (p && p.isRemoved) this.cells[r][c] = null;
      }
    }
  }
}

// ─── Lawnmower (last-resort per row) ─────────────────────────────────────────
class Lawnmower {
  constructor(x, y) {
    this.x       = x;
    this.y       = y;
    this.active  = false;
    this.speed   = 500;  // px/s when activated
    this.isGone  = false;
  }

  activate() { this.active = true; }

  update(dt) {
    if (!this.active) return;
    this.x += this.speed * (dt / 1000);
    if (this.x > 2000) this.isGone = true;
  }

  draw(ctx) {
    if (this.isGone) return;
    ctx.save();
    if (this.active) {
      ctx.shadowColor = '#ff8c00';
      ctx.shadowBlur  = 16;
    }
    // Body
    ctx.fillStyle = this.active ? '#ff6f00' : '#fbc02d';
    ctx.fillRect(this.x - 14, this.y - 10, 28, 18);
    // Wheels
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(this.x - 10, this.y + 9, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(this.x + 10, this.y + 9, 5, 0, Math.PI * 2); ctx.fill();
    // Blade spin indicator
    ctx.fillStyle = '#fff';
    ctx.font      = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.active ? '✦' : '—', this.x, this.y - 1);
    ctx.restore();
  }
}

// ─── Wave definitions ─────────────────────────────────────────────────────────
// Each wave: array of { delay (ms after wave start), typeId, row }
const WAVES = [
  // Wave 1 – basics only
  [
    { delay: 1000, typeId: 0, row: 1 },
    { delay: 3000, typeId: 0, row: 3 },
    { delay: 5000, typeId: 0, row: 0 },
    { delay: 7000, typeId: 0, row: 2 },
    { delay: 9000, typeId: 0, row: 4 },
  ],
  // Wave 2 – basics + runners
  [
    { delay: 0,    typeId: 0, row: 0 },
    { delay: 1000, typeId: 1, row: 2 },
    { delay: 2000, typeId: 0, row: 4 },
    { delay: 3500, typeId: 1, row: 1 },
    { delay: 5000, typeId: 0, row: 3 },
    { delay: 6500, typeId: 1, row: 0 },
  ],
  // Wave 3 – armored enters
  [
    { delay: 0,    typeId: 0, row: 2 },
    { delay: 1000, typeId: 2, row: 0 },
    { delay: 2000, typeId: 1, row: 4 },
    { delay: 3000, typeId: 2, row: 2 },
    { delay: 4500, typeId: 0, row: 1 },
    { delay: 5500, typeId: 1, row: 3 },
    { delay: 7000, typeId: 2, row: 4 },
  ],
  // Wave 4 – coneheads join
  [
    { delay: 0,    typeId: 3, row: 1 },
    { delay: 1000, typeId: 0, row: 0 },
    { delay: 2000, typeId: 3, row: 3 },
    { delay: 3000, typeId: 1, row: 2 },
    { delay: 4000, typeId: 2, row: 4 },
    { delay: 5500, typeId: 3, row: 0 },
    { delay: 7000, typeId: 1, row: 1 },
    { delay: 8500, typeId: 2, row: 3 },
  ],
  // Wave 5 – everything
  [
    { delay: 0,    typeId: 3, row: 0 },
    { delay: 800,  typeId: 3, row: 4 },
    { delay: 1600, typeId: 2, row: 2 },
    { delay: 2400, typeId: 1, row: 1 },
    { delay: 3200, typeId: 1, row: 3 },
    { delay: 4000, typeId: 3, row: 2 },
    { delay: 5000, typeId: 2, row: 0 },
    { delay: 6000, typeId: 0, row: 1 },
    { delay: 7000, typeId: 3, row: 4 },
    { delay: 8000, typeId: 2, row: 3 },
  ],
];

// ─── Game ─────────────────────────────────────────────────────────────────────
class Game {
  constructor() {
    this.canvas  = document.getElementById('gameCanvas');
    this.ctx     = this.canvas.getContext('2d');

    this.W = 0;
    this.H = 0;
    this.resizeCanvas();

    // Game state
    this.state = 'menu';   // 'menu' | 'playing' | 'paused' | 'paused_blur' | 'gameover'
    this.score = 0;
    this.sun   = 100;
    this.muted = false;
    this.won   = false;

    // Waves
    this.wave          = 0;
    this.totalWaves    = WAVES.length;
    this.waveTimer     = 0;     // ms elapsed in current wave
    this.waveCountdown = 0;     // ms until next wave starts
    this.waveQueue     = [];    // zombies yet to spawn in current wave
    this.allWavesDone  = false;

    // Grid (5 rows × 9 cols)
    this.grid = null;
    this._buildGrid();

    // Lawnmowers (one per row)
    this.lawnmowers = [];

    // Game objects
    this.zombies     = [];
    this.projectiles = [];
    this.sunDrops    = [];
    this.explosions  = [];

    // Plant selection
    this.selectedPlant = null;

    // Sun drop spawner
    this.sunSpawnTimer = 0;
    this.sunSpawnRate  = 5000; // ms between sky sun drops

    // Wave announce
    this.announceTimer = 0;

    // Last mouse position (for ghost preview)
    this.mouseX = 0;
    this.mouseY = 0;
    this.lastMouseDown = null;

    // UI & events
    this.ui     = new UI(this);
    this.events = new EventManager(this);
    this.events.init();

    // Sunflower interval (setInterval – required event)
    this._sunflowerInterval = null;
    this._startSunflowerInterval();

    // Game loop
    this._lastTime = 0;
    this._rafId    = null;
    requestAnimationFrame((t) => this._loop(t));
  }

  // ── Setup ──────────────────────────────────────────────────────────────────
  _buildGrid() {
    const topPad    = 50;   // HUD height
    const botPad    = 75;   // toolbar height
    const leftPad   = 80;   // "house" strip on left
    const rightPad  = 10;

    const availH = this.H - topPad - botPad;
    const availW = this.W - leftPad - rightPad;
    const rows   = 5, cols = 9;
    const cellW  = Math.floor(availW / cols);
    const cellH  = Math.floor(availH / rows);

    this.grid = new Grid(rows, cols, leftPad, topPad, cellW, cellH);
  }

  resizeCanvas() {
    this.W = this.canvas.width  = window.innerWidth;
    this.H = this.canvas.height = window.innerHeight;
    if (this.grid) this._buildGrid(); // rebuild grid proportions
  }

  start() {
    this.state         = 'playing';
    this.score         = 0;
    this.sun           = 100;
    this.wave          = 0;
    this.allWavesDone  = false;
    this.zombies       = [];
    this.projectiles   = [];
    this.sunDrops      = [];
    this.announceTimer = 0;
    this.waveCountdown = 3000; // 3s before first wave
    this.won           = false;
    this._buildGrid();
    this._buildLawnmowers();
    this._startSunflowerInterval();
  }

  restart() {
    this.selectedPlant = null;
    this.start();
  }

  _buildLawnmowers() {
    this.lawnmowers = [];
    for (let r = 0; r < this.grid.rows; r++) {
      const x = this.grid.offsetX - 35;
      const y = this.grid.cellCenterY(r);
      this.lawnmowers.push(new Lawnmower(x, y));
    }
  }

  // ── Sunflower interval (setInterval) ────────────────────────────────────────
  _startSunflowerInterval() {
    clearInterval(this._sunflowerInterval);
    this._sunflowerInterval = setInterval(() => {
      if (this.state !== 'playing') return;
      // Each sunflower generates a sun drop above itself
      for (let r = 0; r < this.grid.rows; r++) {
        for (let c = 0; c < this.grid.cols; c++) {
          const plant = this.grid.getPlant(r, c);
          if (plant && plant.type === 'sunflower' && plant.isReady()) {
            plant.act();
            const drop = new SunDrop(
              this.grid.cellCenterX(c),
              this.grid.cellCenterY(r) - 30
            );
            drop.y       = this.grid.cellCenterY(r) - 60;
            drop.targetY = this.grid.cellCenterY(r);
            this.sunDrops.push(drop);
          }
        }
      }
    }, 8000);
  }

  // ── Main loop ───────────────────────────────────────────────────────────────
  _loop(timestamp) {
    const dt = Math.min(timestamp - this._lastTime, 50); // cap at 50ms
    this._lastTime = timestamp;

    if (this.state === 'playing') this._update(dt);
    this._draw();

    this._rafId = requestAnimationFrame((t) => this._loop(t));
  }

  // ── Update ─────────────────────────────────────────────────────────────────
  _update(dt) {
    this._updateWaveSystem(dt);
    this._updateSunDrops(dt);
    this._updatePlants(dt);
    this._updateZombies(dt);
    this._updateProjectiles(dt);
    this._updateLawnmowers(dt);
    this._checkCollisions();
    this._checkGameOver();
  }

  _updateWaveSystem(dt) {
    // Countdown between waves
    if (this.waveCountdown > 0) {
      this.waveCountdown -= dt;
      if (this.waveCountdown <= 0) {
        this.waveCountdown = 0;
        this._startNextWave();
      }
      return;
    }

    // Spawn zombies from current wave queue
    if (this.waveQueue.length > 0) {
      this.waveTimer += dt;
      while (this.waveQueue.length > 0 && this.waveQueue[0].delay <= this.waveTimer) {
        const entry  = this.waveQueue.shift();
        const startX = this.W + 60;
        const z      = new Zombie(entry.typeId, entry.row, startX);
        z.y = this.grid.cellCenterY(entry.row) + 10;
        this.zombies.push(z);
      }
    }

    // Wave is clear when all zombies from this wave are gone
    if (this.waveQueue.length === 0 && this.zombies.every(z => z.isRemoved)) {
      if (!this.allWavesDone) {
        if (this.wave < this.totalWaves) {
          // Dispatch custom waveComplete event (required)
          window.dispatchEvent(new CustomEvent('waveComplete', { detail: { wave: this.wave } }));
          this.sun += 25; // bonus sun between waves
          this.waveCountdown = 8000; // 8s break
        }
      }
    }
  }

  _startNextWave() {
    if (this.wave >= this.totalWaves) {
      this.allWavesDone = true;
      return;
    }
    this.wave++;
    this.waveTimer = 0;
    this.waveQueue = WAVES[this.wave - 1].map(e => ({ ...e })).sort((a, b) => a.delay - b.delay);
    this.announceTimer = 2500; // show "Wave N!" for 2.5s

    // setTimeout for delayed effects (required event type)
    setTimeout(() => {
      if (this.state === 'playing') {
        this.sun += 10; // small bonus at wave start
      }
    }, 1500);
  }

  _updateSunDrops(dt) {
    // Sky sun drops (random)
    this.sunSpawnTimer += dt;
    if (this.sunSpawnTimer >= this.sunSpawnRate) {
      this.sunSpawnTimer = 0;
      this.sunSpawnRate  = 4000 + Math.random() * 5000;
      const x = this.grid.offsetX + Math.random() * (this.grid.cols * this.grid.cellW);
      const y = 60 + Math.random() * (this.H * 0.5);
      const drop = new SunDrop(x, y);
      this.sunDrops.push(drop);
    }

    for (const drop of this.sunDrops) drop.update(dt);
    this.sunDrops = this.sunDrops.filter(d => !d.isRemoved);
  }

  _updatePlants(dt) {
    for (let r = 0; r < this.grid.rows; r++) {
      for (let c = 0; c < this.grid.cols; c++) {
        const plant = this.grid.getPlant(r, c);
        if (!plant) continue;
        if (plant.isRemoved) { this.grid.removePlant(r, c); continue; }
        plant.update(dt);

        // Peashooter: shoot when READY and zombie in row
        if (plant.type === 'peashooter' && plant.isReady()) {
          const zombieInRow = this.zombies.find(z => z.row === r && !z.isRemoved && !z.fsm.is('DEAD'));
          if (zombieInRow) {
            plant.act();
            this.projectiles.push(new Projectile(
              plant.x + plant.width / 2 + 10,
              plant.y,
              r, 20, '#4caf50'
            ));
          }
        }
      }
    }
  }

  _updateZombies(dt) {
    for (const z of this.zombies) z.update(dt, this.grid);
    this.zombies = this.zombies.filter(z => !z.isRemoved);
  }

  _updateProjectiles(dt) {
    for (const p of this.projectiles) p.update(dt);
    this.projectiles = this.projectiles.filter(p => !p.isRemoved);
  }

  _updateLawnmowers(dt) {
    for (const lm of this.lawnmowers) {
      lm.update(dt);
      if (lm.active && !lm.isGone) {
        // Kill zombies in its path
        for (const z of this.zombies) {
          if (z.row === this.lawnmowers.indexOf(lm) && z.x <= lm.x + 30 && z.x >= lm.x - 10) {
            z.hp = 0;
          }
        }
      }
    }
  }

  // ── Collisions ──────────────────────────────────────────────────────────────
  _checkCollisions() {
    for (const proj of this.projectiles) {
      if (proj.isRemoved) continue;
      for (const z of this.zombies) {
        if (z.isRemoved || z.fsm.is('DEAD')) continue;
        if (z.row !== proj.row) continue;
        const dx = proj.x - z.x, dy = proj.y - z.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < proj.radius + 26) {
          z.takeDamage(proj.damage);
          proj.isRemoved = true;
          if (z.hp <= 0) this.score += z.scoreValue;
          break;
        }
      }
    }
  }

  // ── Win / Lose ──────────────────────────────────────────────────────────────
  _checkGameOver() {
    // Win: all waves done and no zombies left
    if (this.allWavesDone && this.zombies.every(z => z.isRemoved)) {
      this.won   = true;
      this.state = 'gameover';
      window.dispatchEvent(new CustomEvent('gameOver', { detail: { score: this.score, won: true } }));
      return;
    }

    // Lose: zombie reaches the left edge (x < grid.offsetX - 50)
    for (const z of this.zombies) {
      if (z.isRemoved || z.fsm.is('DEAD')) continue;
      if (z.x < this.grid.offsetX - 20) {
        const lm = this.lawnmowers[z.row];
        if (lm && !lm.active && !lm.isGone) {
          lm.activate(); // lawnmower saves the day (once)
        } else if (!lm || lm.isGone) {
          // No lawnmower left – game over
          this.state = 'gameover';
          this.won   = false;
          window.dispatchEvent(new CustomEvent('gameOver', { detail: { score: this.score, won: false } }));
          return;
        }
      }
    }
  }

  // ── Public helpers called by EventManager ───────────────────────────────────
  collectSunAt(x, y) {
    for (const drop of this.sunDrops) {
      if (drop.contains(x, y)) {
        this.sun += drop.value;
        drop.isRemoved = true;
        return true;
      }
    }
    return false;
  }

  tryPlacePlant(x, y) {
    if (!this.selectedPlant) return;
    const cell = this.grid.cellAt(x, y);
    if (!cell) return;
    const cost = PLANT_TYPES[this.selectedPlant].cost;
    if (this.sun < cost) return;
    if (this.grid.getPlant(cell.row, cell.col)) return; // already occupied

    const cx = this.grid.cellCenterX(cell.col);
    const cy = this.grid.cellCenterY(cell.row);
    const plant = new Plant(this.selectedPlant, cell.row, cell.col, cx, cy);
    this.grid.setPlant(cell.row, cell.col, plant);
    this.sun -= cost;
  }

  tryRemovePlant(x, y) {
    const cell = this.grid.cellAt(x, y);
    if (!cell) return;
    const plant = this.grid.getPlant(cell.row, cell.col);
    if (plant) {
      this.grid.removePlant(cell.row, cell.col);
      this.sun += Math.floor(PLANT_TYPES[plant.type].cost / 2); // refund 50%
    }
  }

  // ── Draw ────────────────────────────────────────────────────────────────────
  _draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    if (this.state === 'menu') {
      this.ui.drawMainMenu(ctx, this.W, this.H);
      return;
    }

    // Background
    ctx.fillStyle = '#1e5220';
    ctx.fillRect(0, 0, this.W, this.H);

    // "House" strip on left – wooden panel with gradient
    const houseGrad = ctx.createLinearGradient(0, 0, this.grid.offsetX, 0);
    houseGrad.addColorStop(0, '#5d4037');
    houseGrad.addColorStop(1, '#7b5d48');
    ctx.fillStyle = houseGrad;
    ctx.fillRect(0, this.grid.offsetY, this.grid.offsetX, this.grid.rows * this.grid.cellH);

    // Row dividers and glowing windows in house strip
    for (let r = 0; r < this.grid.rows; r++) {
      const ly = this.grid.offsetY + r * this.grid.cellH;
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(this.grid.offsetX, ly);
      ctx.stroke();
      // Window glow
      const wy = this.grid.cellCenterY(r) - 7;
      ctx.fillStyle   = 'rgba(255,220,80,0.2)';
      ctx.fillRect(8, wy, 18, 14);
      ctx.strokeStyle = 'rgba(255,220,80,0.38)';
      ctx.strokeRect(8, wy, 18, 14);
    }

    // Grid + plants
    this.grid.draw(ctx);

    // Zombie entry zone (right) – fog gradient
    const gridRight = this.grid.offsetX + this.grid.cols * this.grid.cellW;
    const entryW    = this.W - gridRight;
    if (entryW > 0) {
      const fogGrad = ctx.createLinearGradient(gridRight, 0, this.W, 0);
      fogGrad.addColorStop(0, 'rgba(0,0,0,0.08)');
      fogGrad.addColorStop(1, 'rgba(0,0,0,0.38)');
      ctx.fillStyle = fogGrad;
      ctx.fillRect(gridRight, this.grid.offsetY, entryW, this.grid.rows * this.grid.cellH);
    }

    // Projectiles
    for (const p of this.projectiles) p.draw(ctx);

    // Zombies
    for (const z of this.zombies) z.draw(ctx);

    // Sun drops
    for (const d of this.sunDrops) d.draw(ctx);

    // Lawnmowers
    for (const lm of this.lawnmowers) lm.draw(ctx);

    // HUD
    this.ui.drawHUD(ctx, this.W, this.H, this);

    // Toolbar
    this.ui.drawToolbar(ctx, this.W, this.H, this);

    // Ghost plant preview
    const cell     = this.grid.cellAt(this.events.mouseX, this.events.mouseY);
    const canPlace = cell !== null && !this.grid.getPlant(cell.row, cell.col)
                     && this.selectedPlant && this.sun >= PLANT_TYPES[this.selectedPlant].cost;
    this.ui.drawGhost(ctx, this.selectedPlant, this.events.mouseX, this.events.mouseY, canPlace);

    // Wave announce
    if (this.announceTimer > 0) {
      this.announceTimer -= 16; // approximate frame subtraction
      const alpha = Math.min(1, this.announceTimer / 500);
      this.ui.drawWaveAnnounce(ctx, this.W, this.H, this.wave, alpha);
    }

    // Overlays
    if (this.state === 'paused' || this.state === 'paused_blur') {
      this.ui.drawPause(ctx, this.W, this.H);
    }
    if (this.state === 'gameover') {
      this.ui.drawGameOver(ctx, this.W, this.H, this.score, this.won);
    }
  }
}

// ── Entry point ──────────────────────────────────────────────────────────────
window.addEventListener('load', () => {
  window.gameInstance = new Game();
});
