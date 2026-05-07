/**
 * ui.js - HUD, menus, toolbar rendering
 * All drawing is done on the main canvas context.
 */

class UI {
  constructor(game) {
    this.game = game;
  }

  // ── Main Menu ────────────────────────────────────────────────────────────────
  drawMainMenu(ctx, W, H) {
    // Night sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0,   '#010c02');
    sky.addColorStop(0.6, '#071a08');
    sky.addColorStop(1,   '#1b4d1e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Stars (deterministic positions, twinkling via sin)
    for (let i = 0; i < 70; i++) {
      const sx      = ((i * 1783 + 317) % 997) / 997 * W;
      const sy      = ((i * 1237 + 89)  % 853) / 853 * H * 0.58;
      const twinkle = 0.35 + 0.65 * Math.sin(Date.now() / (700 + i * 83) + i * 1.7);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle   = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 1.8 : 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Moon
    const mx = W * 0.84, my = H * 0.13;
    ctx.shadowColor = 'rgba(255,240,160,0.7)';
    ctx.shadowBlur  = 45;
    ctx.fillStyle   = '#fff9c4';
    ctx.beginPath();
    ctx.arc(mx, my, 36, 0, Math.PI * 2);
    ctx.fill();
    // Crescent cutout
    ctx.shadowBlur  = 0;
    ctx.fillStyle   = '#071a08';
    ctx.beginPath();
    ctx.arc(mx + 15, my - 8, 29, 0, Math.PI * 2);
    ctx.fill();

    // Grass ground
    const grassY = H * 0.76;
    const gGrad  = ctx.createLinearGradient(0, grassY, 0, H);
    gGrad.addColorStop(0, '#1b5e20');
    gGrad.addColorStop(1, '#0d3312');
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, grassY, W, H - grassY);

    // Grass blade silhouettes
    ctx.fillStyle = '#2e7d32';
    for (let i = 0; i < Math.floor(W / 7); i++) {
      const bh = 5 + (i % 5) * 2.5;
      ctx.fillRect(i * 7 + 1, grassY - bh, 2, bh);
    }

    // House silhouette (left)
    const hy = grassY - 105;
    ctx.fillStyle = '#060e06';
    ctx.fillRect(20, hy, 78, 105);
    ctx.beginPath();
    ctx.moveTo(12, hy);
    ctx.lineTo(59, hy - 48);
    ctx.lineTo(106, hy);
    ctx.fill();
    // Glowing windows
    ctx.fillStyle   = 'rgba(255,220,60,0.3)';
    ctx.fillRect(27, hy + 15, 20, 18);
    ctx.fillRect(71, hy + 15, 20, 18);
    ctx.fillRect(49, hy + 55, 18, 40);
    ctx.strokeStyle = 'rgba(255,220,60,0.5)';
    ctx.lineWidth   = 1;
    ctx.strokeRect(27, hy + 15, 20, 18);
    ctx.strokeRect(71, hy + 15, 20, 18);

    // Decorative plant silhouettes
    this._menuPlant(ctx, W * 0.22, grassY, 38);
    this._menuPlant(ctx, W * 0.68, grassY, 30);
    this._menuPlant(ctx, W * 0.78, grassY, 42);

    // Title
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    const titleY   = H * 0.38;
    const fontSize = Math.min(52, W / 11);
    ctx.font        = `bold ${fontSize}px 'Courier New', monospace`;
    ctx.shadowColor = '#22cc44';
    ctx.shadowBlur  = 40;
    ctx.fillStyle   = '#22cc44';
    ctx.fillText('PLANTS VS ZOMBIES', W / 2, titleY);
    ctx.shadowBlur  = 0;
    ctx.strokeStyle = '#0a5520';
    ctx.lineWidth   = 3;
    ctx.strokeText('PLANTS VS ZOMBIES', W / 2, titleY);

    // Subtitle
    ctx.fillStyle = 'rgba(170,230,170,0.7)';
    ctx.font      = `${Math.min(16, W / 50)}px 'Courier New', monospace`;
    ctx.fillText('Defend your garden from the zombie invasion!', W / 2, titleY + 50);

    // PLAY button (Y position must match eventManager.js: H * 0.52)
    this._button(ctx, W / 2, H * 0.52, 200, 56, '▶  PLAY', '#22cc44', '#050d05');

    // Controls
    ctx.fillStyle = 'rgba(100,160,100,0.5)';
    ctx.font      = '12px monospace';
    ctx.fillText('1-3: Select plant  ·  Click: Place  ·  Right-click: Remove', W / 2, H * 0.67);
    ctx.fillText('ESC: Pause  ·  R: Restart  ·  M: Mute', W / 2, H * 0.72);
  }

  _menuPlant(ctx, x, groundY, size) {
    ctx.fillStyle = '#0a160a';
    ctx.fillRect(x - 2, groundY - size, 4, size);
    ctx.beginPath();
    ctx.ellipse(x, groundY - size * 0.85, size * 0.5, size * 0.32, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, groundY - size * 0.85, size * 0.5, size * 0.32, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, groundY - size, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── Pause Menu ───────────────────────────────────────────────────────────────
  drawPause(ctx, W, H) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 0, W, H);

    const pw = 320, ph = 210;
    const px = W / 2 - pw / 2, py = H / 2 - ph / 2;

    // Panel
    ctx.save();
    this._roundRect(ctx, px, py, pw, ph, 16);
    const panelGrad = ctx.createLinearGradient(px, py, px, py + ph);
    panelGrad.addColorStop(0, '#0d200d');
    panelGrad.addColorStop(1, '#060e06');
    ctx.fillStyle = panelGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,204,68,0.45)';
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.restore();

    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = '#22cc44';
    ctx.shadowBlur   = 18;
    ctx.fillStyle    = '#22cc44';
    ctx.font         = `bold ${Math.min(38, W / 18)}px 'Courier New', monospace`;
    ctx.fillText('II  PAUSED', W / 2, py + 70);
    ctx.shadowBlur   = 0;

    ctx.fillStyle = 'rgba(170,230,170,0.6)';
    ctx.font      = '14px monospace';
    ctx.fillText('Press ESC or click to resume', W / 2, py + 115);

    this._button(ctx, W / 2, py + 163, 170, 46, '▶  Resume', '#22cc44', '#050d05');
  }

  // ── Game Over ────────────────────────────────────────────────────────────────
  drawGameOver(ctx, W, H, score, win) {
    ctx.fillStyle = win ? 'rgba(0,15,0,0.82)' : 'rgba(15,0,0,0.82)';
    ctx.fillRect(0, 0, W, H);

    const pw = 380, ph = 270;
    const px = W / 2 - pw / 2, py = H / 2 - ph / 2;

    // Panel
    this._roundRect(ctx, px, py, pw, ph, 18);
    const panelGrad = ctx.createLinearGradient(px, py, px, py + ph);
    if (win) {
      panelGrad.addColorStop(0, '#0e2e10');
      panelGrad.addColorStop(1, '#060e06');
    } else {
      panelGrad.addColorStop(0, '#2e0e0e');
      panelGrad.addColorStop(1, '#0e0606');
    }
    ctx.fillStyle = panelGrad;
    ctx.fill();
    ctx.strokeStyle = win ? 'rgba(34,204,68,0.55)' : 'rgba(204,34,34,0.55)';
    ctx.lineWidth   = 2;
    ctx.stroke();

    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = win ? '#22cc44' : '#cc2222';
    ctx.shadowBlur   = 35;
    ctx.fillStyle    = win ? '#76ff03' : '#ff5252';
    ctx.font         = `bold ${Math.min(44, W / 13)}px 'Courier New', monospace`;
    ctx.fillText(win ? '🌻 YOU WIN! 🌻' : '☠ GAME OVER ☠', W / 2, py + 72);
    ctx.shadowBlur   = 0;

    // Divider
    ctx.strokeStyle = win ? 'rgba(34,204,68,0.25)' : 'rgba(204,34,34,0.25)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(px + 30, py + 112);
    ctx.lineTo(px + pw - 30, py + 112);
    ctx.stroke();

    ctx.fillStyle = 'rgba(180,220,180,0.55)';
    ctx.font      = '13px monospace';
    ctx.fillText('FINAL SCORE', W / 2, py + 132);
    ctx.fillStyle = '#ffffff';
    ctx.font      = 'bold 30px "Courier New", monospace';
    ctx.fillText(score, W / 2, py + 163);

    // Restart button (Y must match eventManager.js: H * 0.62)
    this._button(ctx, W / 2, H * 0.62, 170, 48, '↺  Restart', win ? '#22cc44' : '#cc4444', '#fff');
  }

  // ── HUD (in-game) ─────────────────────────────────────────────────────────────
  drawHUD(ctx, W, H, game) {
    // Glass bar
    ctx.fillStyle = 'rgba(5,13,5,0.88)';
    ctx.fillRect(0, 0, W, 48);

    // Glowing bottom border
    const borderGrad = ctx.createLinearGradient(0, 0, W, 0);
    borderGrad.addColorStop(0,   'rgba(34,204,68,0)');
    borderGrad.addColorStop(0.5, 'rgba(34,204,68,0.3)');
    borderGrad.addColorStop(1,   'rgba(34,204,68,0)');
    ctx.fillStyle = borderGrad;
    ctx.fillRect(0, 47, W, 1);

    // Sun counter
    ctx.shadowColor  = '#ffd700';
    ctx.shadowBlur   = 12;
    ctx.fillStyle    = '#ffd700';
    ctx.font         = '20px sans-serif';
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('☀', 10, 24);
    ctx.shadowBlur   = 0;
    ctx.fillStyle    = '#ffe066';
    ctx.font         = 'bold 16px "Courier New", monospace';
    ctx.fillText(game.sun, 34, 24);

    // Score
    ctx.fillStyle = 'rgba(180,230,180,0.5)';
    ctx.font      = '10px monospace';
    ctx.fillText('SCORE', 100, 15);
    ctx.fillStyle = '#c8f0c8';
    ctx.font      = 'bold 14px "Courier New", monospace';
    ctx.fillText(game.score, 100, 33);

    // Wave indicator (center)
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(200,240,200,0.5)';
    ctx.font      = '10px monospace';
    ctx.fillText('WAVE', W / 2, 13);
    ctx.fillStyle = '#fff9c4';
    ctx.font      = `bold ${Math.min(18, W / 40)}px "Courier New", monospace`;
    ctx.fillText(`${game.wave}  /  ${game.totalWaves}`, W / 2, 32);

    // Sound toggle
    ctx.textAlign = 'right';
    ctx.fillStyle = game.muted ? 'rgba(204,60,60,0.8)' : 'rgba(80,180,80,0.7)';
    ctx.font      = '13px sans-serif';
    ctx.fillText(game.muted ? '🔇 Muted' : '🔊 Sound', W - 10, 24);

    // Wave countdown
    if (game.waveCountdown > 0) {
      ctx.textAlign  = 'center';
      ctx.fillStyle  = 'rgba(255,240,100,0.85)';
      ctx.font       = 'bold 13px "Courier New", monospace';
      ctx.fillText(`⏱ Next wave in ${Math.ceil(game.waveCountdown / 1000)}s`, W / 2, 65);
    }
  }

  // ── Toolbar ───────────────────────────────────────────────────────────────────
  drawToolbar(ctx, W, H, game) {
    const defs = [
      { id: 'sunflower',  label: 'Sunflower',  cost: 50,  key: '1', icon: '🌻' },
      { id: 'peashooter', label: 'Peashooter', cost: 100, key: '2', icon: '🟢' },
      { id: 'wallnut',    label: 'Wall-nut',   cost: 50,  key: '3', icon: '🟤' },
    ];
    const slotW  = 114, slotH = 64, gap = 10;
    const totalW = defs.length * slotW + (defs.length - 1) * gap;
    const startX = Math.round((W - totalW) / 2);
    const y      = H - slotH - 12;
    const barPad = 16;

    // Toolbar tray background
    this._roundRect(ctx, startX - barPad, y - barPad * 0.5, totalW + barPad * 2, slotH + barPad, 14);
    ctx.fillStyle = 'rgba(5,13,5,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,204,68,0.22)';
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    defs.forEach((t, i) => {
      const x      = startX + i * (slotW + gap);
      const afford = game.sun >= t.cost;
      const sel    = game.selectedPlant === t.id;

      // Card background
      this._roundRect(ctx, x, y, slotW, slotH, 9);
      if (sel) {
        const sg = ctx.createLinearGradient(x, y, x, y + slotH);
        sg.addColorStop(0, '#1e5e22');
        sg.addColorStop(1, '#0e2e10');
        ctx.fillStyle = sg;
      } else if (afford) {
        const ag = ctx.createLinearGradient(x, y, x, y + slotH);
        ag.addColorStop(0, 'rgba(20,52,22,0.95)');
        ag.addColorStop(1, 'rgba(10,22,10,0.95)');
        ctx.fillStyle = ag;
      } else {
        ctx.fillStyle = 'rgba(12,16,12,0.78)';
      }
      ctx.fill();

      // Card border
      ctx.strokeStyle = sel ? '#76ff03' : (afford ? 'rgba(34,204,68,0.4)' : 'rgba(55,75,55,0.3)');
      ctx.lineWidth   = sel ? 2.5 : 1.2;
      ctx.stroke();

      // Selected glow ring
      if (sel) {
        ctx.save();
        ctx.shadowColor = '#22cc44';
        ctx.shadowBlur  = 16;
        this._roundRect(ctx, x, y, slotW, slotH, 9);
        ctx.strokeStyle = '#76ff03';
        ctx.lineWidth   = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      // Plant icon
      ctx.globalAlpha  = afford ? 1 : 0.32;
      ctx.font         = '22px sans-serif';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.icon, x + slotW / 2, y + 21);
      ctx.globalAlpha = 1;

      // Plant name
      ctx.fillStyle    = afford ? (sel ? '#c8ffc8' : '#a0c8a0') : '#3a5a3a';
      ctx.font         = sel ? 'bold 11px monospace' : '11px monospace';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.label, x + slotW / 2, y + 40);

      // Sun cost
      ctx.fillStyle = afford ? '#ffd700' : '#445544';
      ctx.font      = 'bold 11px monospace';
      ctx.fillText(`☀ ${t.cost}`, x + slotW / 2, y + slotH - 10);

      // Key badge
      ctx.fillStyle    = sel ? 'rgba(120,255,50,0.5)' : 'rgba(100,150,100,0.38)';
      ctx.font         = '9px monospace';
      ctx.textAlign    = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(`[${t.key}]`, x + slotW - 5, y + 5);
    });
  }

  // ── Ghost plant preview ───────────────────────────────────────────────────────
  drawGhost(ctx, type, mx, my, canPlace) {
    if (!type) return;
    ctx.save();
    ctx.globalAlpha = 0.5;

    // Outer ring glow
    ctx.strokeStyle = canPlace ? '#76ff03' : '#ef5350';
    ctx.lineWidth   = 2;
    ctx.shadowColor = canPlace ? '#22cc44' : '#cc2222';
    ctx.shadowBlur  = 18;
    ctx.beginPath();
    ctx.arc(mx, my, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur  = 0;

    // Fill tint
    ctx.fillStyle = canPlace ? 'rgba(76,255,3,0.18)' : 'rgba(239,83,80,0.18)';
    ctx.beginPath();
    ctx.arc(mx, my, 28, 0, Math.PI * 2);
    ctx.fill();

    // Icon
    const icons = { sunflower: '🌻', peashooter: '🟢', wallnut: '🟤' };
    ctx.globalAlpha  = 0.85;
    ctx.font         = '22px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle    = '#fff';
    ctx.fillText(icons[type] || '?', mx, my);
    ctx.restore();
  }

  // ── Wave announce ─────────────────────────────────────────────────────────────
  drawWaveAnnounce(ctx, W, H, wave, alpha) {
    const scale = 0.82 + 0.18 * alpha;
    ctx.save();
    ctx.globalAlpha  = alpha;
    ctx.translate(W / 2, H / 2 - 30);
    ctx.scale(scale, scale);
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = '#f57f17';
    ctx.shadowBlur   = 44;
    ctx.fillStyle    = '#fff176';
    ctx.font         = `bold ${Math.min(60, W / 10)}px 'Courier New', monospace`;
    ctx.fillText(`⚡ WAVE ${wave} ⚡`, 0, 0);
    ctx.restore();
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────
  _button(ctx, cx, cy, w, h, label, bg, fg) {
    const x = cx - w / 2, y = cy - h / 2;

    // Base fill
    ctx.save();
    this._roundRect(ctx, x, y, w, h, 11);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.clip();

    // Top glass highlight
    const hi = ctx.createLinearGradient(x, y, x, y + h * 0.55);
    hi.addColorStop(0, 'rgba(255,255,255,0.18)');
    hi.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hi;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    // Border + glow
    this._roundRect(ctx, x, y, w, h, 11);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth   = 1.5;
    ctx.shadowColor = bg;
    ctx.shadowBlur  = 14;
    ctx.stroke();
    ctx.shadowBlur  = 0;

    // Label
    ctx.fillStyle    = fg;
    ctx.font         = 'bold 17px "Courier New", monospace';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy);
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
