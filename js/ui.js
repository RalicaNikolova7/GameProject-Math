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
    ctx.fillStyle = '#1b5e20';
    ctx.fillRect(0, 0, W, H);

    // Decorative grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth   = 1;
    for (let x = 0; x < W; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }

    // Title
    ctx.fillStyle    = '#fff9c4';
    ctx.font         = `bold ${Math.min(52, W / 12)}px sans-serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = '#f57f17';
    ctx.shadowBlur   = 20;
    ctx.fillText('Plants vs Zombies', W / 2, H * 0.28);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#c8e6c9';
    ctx.font      = `${Math.min(20, W / 30)}px sans-serif`;
    ctx.fillText('Defend your garden from zombie waves!', W / 2, H * 0.38);

    this._button(ctx, W / 2, H * 0.52, 160, 50, 'PLAY', '#43a047', '#fff');

    ctx.fillStyle = '#a5d6a7';
    ctx.font      = '14px monospace';
    ctx.fillText('1-3: Select plant  |  Click: Place  |  Right-click: Remove', W / 2, H * 0.66);
    ctx.fillText('ESC: Pause  |  R: Restart  |  M: Mute', W / 2, H * 0.72);
  }

  // ── Pause Menu ───────────────────────────────────────────────────────────────
  drawPause(ctx, W, H) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle    = '#fff9c4';
    ctx.font         = 'bold 42px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', W / 2, H * 0.38);

    ctx.fillStyle = '#c8e6c9';
    ctx.font      = '18px sans-serif';
    ctx.fillText('Press ESC or click to resume', W / 2, H * 0.50);

    this._button(ctx, W / 2, H * 0.62, 150, 48, 'Resume', '#43a047', '#fff');
  }

  // ── Game Over ────────────────────────────────────────────────────────────────
  drawGameOver(ctx, W, H, score, win) {
    ctx.fillStyle = win ? 'rgba(0,60,0,0.82)' : 'rgba(60,0,0,0.82)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle    = win ? '#fff176' : '#ef9a9a';
    ctx.font         = 'bold 48px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = win ? '#f9a825' : '#b71c1c';
    ctx.shadowBlur   = 24;
    ctx.fillText(win ? 'YOU WIN!' : 'GAME OVER', W / 2, H * 0.35);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#fff';
    ctx.font      = '26px sans-serif';
    ctx.fillText('Score: ' + score, W / 2, H * 0.48);

    this._button(ctx, W / 2, H * 0.62, 150, 50, 'Restart', '#1565c0', '#fff');
  }

  // ── HUD (in-game) ─────────────────────────────────────────────────────────────
  drawHUD(ctx, W, H, game) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, 44);

    ctx.fillStyle    = '#ffe066';
    ctx.font         = 'bold 18px sans-serif';
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sun: ' + game.sun, 10, 22);

    ctx.fillStyle = '#c8e6c9';
    ctx.fillText('Score: ' + game.score, 130, 22);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff9c4';
    ctx.fillText('Wave ' + game.wave + ' / ' + game.totalWaves, W / 2, 22);

    ctx.textAlign = 'right';
    ctx.fillStyle = game.muted ? '#ef9a9a' : '#a5d6a7';
    ctx.font      = '15px sans-serif';
    ctx.fillText(game.muted ? '[M] Muted' : '[M] Sound', W - 10, 22);

    if (game.waveCountdown > 0) {
      ctx.textAlign  = 'center';
      ctx.fillStyle  = '#fff176';
      ctx.font       = 'bold 14px sans-serif';
      ctx.fillText('Next wave in ' + Math.ceil(game.waveCountdown / 1000) + 's', W / 2, 62);
    }
  }

  // ── Toolbar ───────────────────────────────────────────────────────────────────
  drawToolbar(ctx, W, H, game) {
    const defs = [
      { id: 'sunflower',  label: 'Sunflower',  cost: 50,  key: '1' },
      { id: 'peashooter', label: 'Peashooter', cost: 100, key: '2' },
      { id: 'wallnut',    label: 'Wall-nut',   cost: 50,  key: '3' },
    ];
    const slotW = 106, slotH = 58, startX = 10, y = H - slotH - 8;

    defs.forEach((t, i) => {
      const x        = startX + i * (slotW + 6);
      const afford   = game.sun >= t.cost;
      const selected = game.selectedPlant === t.id;

      ctx.fillStyle   = selected ? '#1b5e20' : (afford ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.35)');
      ctx.strokeStyle = selected ? '#76ff03'  : (afford ? '#4caf50'         : '#555');
      ctx.lineWidth   = selected ? 3 : 1.5;
      this._roundRect(ctx, x, y, slotW, slotH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle    = afford ? '#fff' : '#888';
      ctx.font         = '13px sans-serif';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.label, x + slotW / 2, y + 18);

      ctx.fillStyle = afford ? '#ffe066' : '#666';
      ctx.font      = 'bold 13px sans-serif';
      ctx.fillText('Sun: ' + t.cost, x + slotW / 2, y + 36);

      ctx.fillStyle = '#80cbc4';
      ctx.font      = '10px monospace';
      ctx.fillText('[' + t.key + ']', x + slotW / 2, y + slotH - 6);
    });
  }

  // ── Ghost plant preview ───────────────────────────────────────────────────────
  drawGhost(ctx, type, mx, my, canPlace) {
    if (!type) return;
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle   = canPlace ? '#76ff03' : '#ef5350';
    ctx.strokeStyle = canPlace ? '#b9f6ca' : '#ffcdd2';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const icons = { sunflower: '☀', peashooter: 'P', wallnut: 'W' };
    ctx.fillStyle    = '#fff';
    ctx.font         = '18px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icons[type] || '?', mx, my);
    ctx.restore();
  }

  // ── Wave announce ─────────────────────────────────────────────────────────────
  drawWaveAnnounce(ctx, W, H, wave, alpha) {
    ctx.save();
    ctx.globalAlpha  = alpha;
    ctx.fillStyle    = '#fff176';
    ctx.font         = 'bold 52px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = '#f57f17';
    ctx.shadowBlur   = 30;
    ctx.fillText('Wave ' + wave + '!', W / 2, H / 2);
    ctx.restore();
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────
  _button(ctx, cx, cy, w, h, label, bg, fg) {
    this._roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle    = fg;
    ctx.font         = 'bold 18px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur   = 0;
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
