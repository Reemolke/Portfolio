import React, { useEffect, useRef } from "react";
import { useLanguage } from '../context/LanguageContext';

export default function TowerDefense() {
  const { t } = useLanguage();
  const tRef = useRef(t);
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    // --- recreate DOM elements references (they exist because JSX rendered them) ---
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    const waveNode = document.getElementById("wave");
    const livesNode = document.getElementById("lives");
    const goldNode = document.getElementById("gold");
    const aliveNode = document.getElementById("alive");
    const startBtn = document.getElementById("startBtn");
    const pauseBtn = document.getElementById("pauseBtn");
    const autoBtn = document.getElementById("autoBtn");
    const resetBtn = document.getElementById("resetBtn");

    // --- constants & state (kept mutable like original) ---
    const BASE_GOLD = 100;
    const BASE_LIVES = 20;

    let game = {
      baseSpeedMultiplier: 10,
      speedMultiplier: 10,
      wave: 0,
      lives: BASE_LIVES,
      gold: BASE_GOLD,
      auto: true,
      running: false,
      paused: false,
      enemies: [],
      towers: [],
      spawnTimer: 0,
      spawnIndex: 0,
      waveConfig: null
    };

    const PALETTES = [
      { name: 'forest', bg: '#1a1f14', path: '#3a4a2b', detail: '#6b8f3e', deco: '#8fb86d', accent: '#d4eac1' },
      { name: 'volcano', bg: '#1b0f0f', path: '#4a241e', detail: '#b33a26', deco: '#e05b3c', accent: '#ffd8c2' },
      { name: 'snow', bg: '#dde7f2', path: '#a9b8c9', detail: '#6a7b8d', deco: '#3b4b5c', accent: '#ffffff' },
      { name: 'desert', bg: '#f3e7c5', path: '#d8c08a', detail: '#b49c62', deco: '#8c7848', accent: '#6b5b36' }
    ];
    let currentPalette = null;
    let decorations = [];

    let path = [];
    const PATH_WIDTH = 28;
    const PATH_HALF = PATH_WIDTH / 2;

    const ENEMY_TYPES = {
      walker: { speed: 1.8, hp: 10, reward: 8, color: '#a6e3a1' },
      trooper: { speed: 1.4, hp: 22, reward: 18, color: '#ffd166' },
      tank: { speed: 0.9, hp: 60, reward: 40, color: '#ef476f' },
      antiSniper: { speed: 1.2, hp: 85, reward: 45, color: '#6a0dad', resist: 'sniper' },
      runner: { speed: 3.2, hp: 8, reward: 10, color: '#00e0ff' }
    };

    const TOWER_TYPES = {
      basic: { cost: 55, range: 95, dps: 35, fireRate: 0.85 },
      sniper: { cost: 150, range: 250, dps: 38, fireRate: 2.05 },
      aoe: { cost: 190, range: 130, dps: 90, fireRate: 2.1, aoe: 40 }
    };

    const TOWER_SPRITES = {
      basic: { shape: 'square', color: '#38bdf8', size: 12 },
      sniper: { shape: 'triangle', color: '#facc15', size: 14 },
      aoe: { shape: 'circle', color: '#ef4444', size: 14 }
    };

    const ANIMATIONS = {
      pulse: function (t, progress, sprite) {
        return 1 + 0.25 * Math.sin(progress * Math.PI);
      },
      recoil: function (t, progress, sprite) {
        return { dx: -6 * Math.sin(progress * Math.PI), scale: 1 };
      },
      glow: function (t, progress, sprite) {
        return 1 + 0.35 * Math.sin(progress * Math.PI);
      }
    };

    function getAnimForType(type) {
      if (type === 'basic') return { fn: ANIMATIONS.pulse, duration: 220 };
      if (type === 'sniper') return { fn: ANIMATIONS.recoil, duration: 260 };
      return { fn: ANIMATIONS.glow, duration: 240 };
    }

    let ghost = { x: 0, y: 0, valid: false, visible: false };
    let placingType = null;
    let selectedTowerId = null;

    function generateRandomPath() {
      currentPalette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      path = []; decorations = [];
      const minY = 80, maxY = H - 80;
      const startY = Math.floor(Math.random() * (maxY - minY)) + minY;
      const endY = Math.floor(Math.random() * (maxY - minY)) + minY;
      const start = { x: -20, y: startY };
      const end = { x: 820, y: endY };
      path.push(start);

      let curX = start.x, curY = start.y;
      const turns = Math.floor(Math.random() * 3) + 2; // 2..4
      for (let i = 0; i < turns; i++) {
        const portion = (i + 1) / (turns + 1);
        const approxX = curX + (end.x - curX) * (0.25 + 0.5 * portion);
        const offset = (Math.random() * 60) - 30;
        const nextX = Math.max(curX + 60, Math.min(end.x - 40, Math.round(approxX + offset)));
        curX = nextX; path.push({ x: curX, y: curY });

        const delta = (Math.random() * 160 - 80);
        let newY = curY + delta; newY = Math.max(minY, Math.min(maxY, newY));
        if (newY !== curY) { curY = newY; path.push({ x: curX, y: curY }); }
      }

      if (curX < end.x) { path.push({ x: end.x, y: curY }); if (curY !== end.y) path.push({ x: end.x, y: end.y }); }
      else path.push(end);

      placeDecorations();
    }

    function samplePath(t) {
      if (!path || path.length === 0) return { x: -20, y: 120 };
      if (t <= 0) return { ...path[0] };
      let lengths = []; let total = 0;
      for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1]; const l = Math.hypot(b.x - a.x, b.y - a.y); lengths.push(l); total += l; }
      if (t >= 1) return { ...path[path.length - 1] };
      let dist = t * total; for (let i = 0; i < lengths.length; i++) { if (dist <= lengths[i]) { const a = path[i], b = path[i + 1]; const r = lengths[i] === 0 ? 0 : (dist / lengths[i]); return { x: a.x + (b.x - a.x) * r, y: a.y + (b.y - a.y) * r }; } dist -= lengths[i]; }
      return { ...path[path.length - 1] };
    }

    function addTower(type, x, y) {
      const p = TOWER_TYPES[type];
      if (!p || game.gold < p.cost) return false;
      if (game.towers.filter(t => t.type === type).length >= 3) return false;
      const sprite = TOWER_SPRITES[type];
      const checkRadius = PATH_HALF + (sprite.size || 12) + 2;
      if (pointOnPath(x, y, checkRadius)) return false;
      for (const t of game.towers) { if (Math.hypot(t.x - x, t.y - y) < 24) return false; }

      game.gold -= p.cost;
      const id = (crypto && crypto.randomUUID) ? crypto.randomUUID() : Math.random().toString(36).slice(2, 9);
      const anim = getAnimForType(type);
      game.towers.push({ id, type, x, y, level: 1, ...p, cooldown: 0, lastShot: 0, anim });
      return true;
    }

    function pointOnPath(px, py, threshold) {
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i], b = path[i + 1];
        if (distPointSegment(px, py, a.x, a.y, b.x, b.y) <= threshold) return true;
      }
      return false;
    }

    function distPointSegment(px, py, x1, y1, x2, y2) {
      const A = px - x1, B = py - y1, C = x2 - x1, D = y2 - y1;
      const dot = A * C + B * D;
      const len_sq = C * C + D * D;
      let param = -1;
      if (len_sq !== 0) param = dot / len_sq;
      let xx, yy;
      if (param < 0) { xx = x1; yy = y1; }
      else if (param > 1) { xx = x2; yy = y2; }
      else { xx = x1 + param * C; yy = y1 + param * D; }
      const dx = px - xx; const dy = py - yy; return Math.hypot(dx, dy);
    }

    function drawBush8(ctx, x, y, pal) {
      ctx.fillStyle = pal.detail;
      const px = [[0, 3], [1, 2], [1, 3], [1, 4], [2, 1], [2, 2], [2, 3], [3, 2], [3, 3], [4, 3], [4, 4], [3, 4]];
      px.forEach(p => ctx.fillRect(Math.floor(x) + p[0], Math.floor(y) + p[1], 1, 1));
    }
    function drawRock8(ctx, x, y, pal) {
      ctx.fillStyle = pal.deco;
      const px = [[1, 4], [2, 3], [2, 4], [3, 4], [4, 5], [3, 5]];
      px.forEach(p => ctx.fillRect(Math.floor(x) + p[0], Math.floor(y) + p[1], 1, 1));
    }
    function drawLamp8(ctx, x, y, pal) {
      ctx.fillStyle = pal.detail; ctx.fillRect(Math.floor(x) + 3, Math.floor(y) + 1, 2, 5);
      ctx.fillStyle = pal.accent; ctx.fillRect(Math.floor(x) + 2, Math.floor(y), 4, 1);
    }
    function drawRuin8(ctx, x, y, pal) {
      ctx.fillStyle = pal.detail; const px = [[0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [0, 5], [0, 4], [1, 4], [2, 5]]; px.forEach(p => ctx.fillRect(Math.floor(x) + p[0], Math.floor(y) + p[1], 1, 1));
    }
    function drawGroundNoise8(ctx, pal, density = 140) {
      for (let i = 0; i < density; i++) { ctx.fillStyle = Math.random() < 0.5 ? pal.detail : pal.deco; ctx.fillRect(Math.floor(Math.random() * ctx.canvas.width), Math.floor(Math.random() * ctx.canvas.height), 1, 1); }
    }

    function isCloseToPath(x, y, dist) {
      for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1]; if (distPointSegment(x, y, a.x, a.y, b.x, b.y) < dist) return true; }
      return false;
    }

    function placeDecorations() {
      if (!currentPalette) return;
      decorations = [];
      const attempts = 80;
      for (let i = 0; i < attempts; i++) {
        const x = Math.random() * (W - 40) + 20;
        const y = Math.random() * (H - 40) + 20;
        if (isCloseToPath(x, y, PATH_WIDTH + 20)) continue;
        const r = Math.random();
        if (r < 0.33) decorations.push({ type: 'bush', x, y });
        else if (r < 0.66) decorations.push({ type: 'rock', x, y });
        else decorations.push({ type: 'ruin', x, y });
      }
      for (let i = 0; i < 10; i++) { const x = Math.random() * (W - 40) + 20, y = Math.random() * (H - 40) + 20; if (isCloseToPath(x, y, PATH_WIDTH + 30)) continue; decorations.push({ type: 'lamp', x, y }); }
    }

    function upgradeTower(t) {
      const MAX_LEVEL = 5;
      if (t.level >= MAX_LEVEL) return false;
      const cost = t.level * 110;
      if (game.gold < cost) return false;
      game.gold -= cost;
      t.level++;
      t.range *= 1.10;
      t.dps *= 1.15;
      t.fireRate *= 0.95;
      return true;
    }

    function makeWaveConfig(wave) {
      const total = 6 + (wave - 1) * 2;
      const mix = [];
      for (let i = 0; i < total; i++) {
        const p = Math.random();
        if (p < 0.5) mix.push('walker');
        else if (p < 0.75) mix.push('trooper');
        else if (p < 0.9) mix.push('tank');
        else mix.push(Math.random() < 0.5 ? 'antiSniper' : 'runner');
      }
      for (let i = mix.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[mix[i], mix[j]] = [mix[j], mix[i]]; }
      return { mix, hpMult: 1 + (wave - 1) * 0.22, speedMult: 1 + (wave - 1) * 0.015 };
    }

    function spawnEnemy(type, wc) {
      const e = ENEMY_TYPES[type];
      return {
        id: (crypto && crypto.randomUUID) ? crypto.randomUUID() : Math.random().toString(36).slice(2, 9),
        t: 0, type,
        speed: e.speed * wc.speedMult,
        maxHp: Math.round(e.hp * wc.hpMult),
        hp: Math.round(e.hp * wc.hpMult),
        reward: Math.floor(e.reward * 0.225),
        color: e.color
      };
    }

    function endRun(reason) {
      console.log('Run ended:', reason);
      game.running = false;
      game.wave = 0;
      game.waveConfig = null;
      game.spawnIndex = 0;
      game.spawnTimer = 0;
      game.enemies.length = 0;
      game.towers.length = 0;
      ghost.visible = false;
      path.length = 0;
      decorations.length = 0;
      currentPalette = null;
      game.gold = BASE_GOLD;
      game.lives = BASE_LIVES;
      updateUpgradePanel();
    }

    // --- draw & loop ---
    function hexToRgba(hex, a) {
      if (!hex) return `rgba(34,197,94,${a})`;
      const h = hex.replace('#', ''); const bigint = parseInt(h, 16);
      const r = (bigint >> 16) & 255; const g = (bigint >> 8) & 255; const b = bigint & 255;
      return `rgba(${r},${g},${b},${a})`;
    }

    function draw() {
      if (currentPalette) { ctx.fillStyle = currentPalette.bg; } else { ctx.fillStyle = '#0b1220'; }
      ctx.fillRect(0, 0, W, H);

      if (currentPalette) drawGroundNoise8(ctx, currentPalette, 120);

      if (decorations && decorations.length > 0) {
        for (const d of decorations) {
          if (d.type === 'bush') drawBush8(ctx, d.x, d.y, currentPalette);
          else if (d.type === 'rock') drawRock8(ctx, d.x, d.y, currentPalette);
          else if (d.type === 'ruin') drawRuin8(ctx, d.x, d.y, currentPalette);
          else if (d.type === 'lamp') drawLamp8(ctx, d.x, d.y, currentPalette);
        }
      }

      if (path && path.length > 0) {
        ctx.fillStyle = (currentPalette ? currentPalette.path : '#17232b');
        ctx.beginPath();
        for (let i = 0; i < path.length - 1; i++) {
          const a = path[i], b = path[i + 1];
          const angle = Math.atan2(b.y - a.y, b.x - a.x);
          const nx = Math.cos(angle + Math.PI / 2) * PATH_HALF;
          const ny = Math.sin(angle + Math.PI / 2) * PATH_HALF;
          ctx.moveTo(a.x - nx, a.y - ny);
          ctx.lineTo(a.x + nx, a.y + ny);
          ctx.lineTo(b.x + nx, b.y + ny);
          ctx.lineTo(b.x - nx, b.y - ny);
        }
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = (currentPalette ? currentPalette.detail : '#304158'); ctx.beginPath(); ctx.moveTo(path[0].x, path[0].y);
        for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
        ctx.stroke();
      }

      for (const t of game.towers) { ctx.globalAlpha = 0.06; ctx.beginPath(); ctx.fillStyle = '#ffffff'; ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }

      const nowMs = performance.now();
      for (const t of game.towers) {
        const sprite = TOWER_SPRITES[t.type];
        let scale = 1, dx = 0;
        if (t.lastShot) {
          const a = t.anim;
          const elapsed = Math.min(1, (nowMs - t.lastShot) / a.duration);
          if (typeof a.fn === 'function') {
            const res = a.fn(t, elapsed, sprite);
            if (typeof res === 'number') scale = res;
            else if (typeof res === 'object') { if (res.scale) scale = res.scale; if (res.dx) dx = res.dx; }
          }
        }

        ctx.save();
        ctx.translate(t.x + dx, t.y);
        ctx.scale(scale, scale);
        if (sprite.shape === 'square') {
          ctx.fillStyle = sprite.color; ctx.fillRect(-sprite.size, -sprite.size, sprite.size * 2, sprite.size * 2);
        } else if (sprite.shape === 'triangle') {
          ctx.fillStyle = sprite.color; ctx.beginPath(); ctx.moveTo(0, -sprite.size); ctx.lineTo(sprite.size, sprite.size); ctx.lineTo(-sprite.size, sprite.size); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = sprite.color; ctx.beginPath(); ctx.arc(0, 0, sprite.size, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        ctx.fillStyle = '#fff'; ctx.font = '12px Arial';
        ctx.fillText(`${t.type[0].toUpperCase()} L${t.level}`, t.x - 14, t.y + 26);
      }

      if (placingType && ghost.visible) {
        const sprite = TOWER_SPRITES[placingType];
        const valid = ghost.valid;
        const fillColor = valid ? (currentPalette ? hexToRgba(currentPalette.accent, 0.12) : 'rgba(34,197,94,0.12)') : 'rgba(239,68,68,0.14)';
        const strokeColor = valid ? (currentPalette ? currentPalette.accent : '#22c55e') : 'rgba(239,68,68,0.95)';

        ctx.beginPath(); ctx.fillStyle = fillColor; ctx.strokeStyle = strokeColor; ctx.lineWidth = 2;
        ctx.arc(ghost.x, ghost.y, TOWER_TYPES[placingType].range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        ctx.save(); ctx.globalAlpha = valid ? 0.98 : 0.9; ctx.translate(ghost.x, ghost.y);
        if (sprite.shape === 'square') {
          ctx.fillStyle = valid ? sprite.color : '#ff7b7b'; ctx.fillRect(-sprite.size, -sprite.size, sprite.size * 2, sprite.size * 2);
        } else if (sprite.shape === 'triangle') {
          ctx.fillStyle = valid ? sprite.color : '#ffec99'; ctx.beginPath(); ctx.moveTo(0, -sprite.size); ctx.lineTo(sprite.size, sprite.size); ctx.lineTo(-sprite.size, sprite.size); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = valid ? sprite.color : '#ff7b7b'; ctx.beginPath(); ctx.arc(0, 0, sprite.size, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        ctx.fillStyle = '#fff'; ctx.font = '11px Arial';
        ctx.fillText(`Coste: ${TOWER_TYPES[placingType].cost}`, ghost.x - 22, ghost.y - TOWER_TYPES[placingType].range - 8);
      }

      for (const e of game.enemies) {
        const p = samplePath(e.t);
        ctx.beginPath(); ctx.fillStyle = e.color; ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000'; ctx.fillRect(p.x - 12, p.y - 16, 24, 4); ctx.fillStyle = '#0f0'; ctx.fillRect(p.x - 12, p.y - 16, 24 * Math.max(0, e.hp / e.maxHp), 4);
      }

      if (currentPalette) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = hexToRgba(currentPalette.accent, 0.12);
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    // --- UI logic & interactions ---
    function canPlace(type, x, y) {
      if (x < 16 || x > W - 16 || y < 16 || y > H - 16) return false;
      const sprite = TOWER_SPRITES[type];
      const checkRadius = PATH_HALF + (sprite.size || 12) + 2;
      if (pointOnPath(x, y, checkRadius)) return false;
      for (const t of game.towers) { if (Math.hypot(t.x - x, t.y - y) < 24) return false; }
      return true;
    }

    // attach place buttons (cards)
    const cardNodes = Array.from(document.querySelectorAll('.card'));
    cardNodes.forEach(card => {
      const type = card.dataset.type;
      const btn = card.querySelector('.placeBtn');
      if (btn) {
        btn.addEventListener('click', () => {
          placingType = type;
          ghost.visible = true;
        });
      }
    });

    // mouse move for ghost
    function onMouseMove(ev) {
      if (!placingType) return;
      const r = canvas.getBoundingClientRect();
      const scaleX = canvas.width / r.width;
      const scaleY = canvas.height / r.height;
      const x = (ev.clientX - r.left) * scaleX;
      const y = (ev.clientY - r.top) * scaleY;
      ghost.x = x; ghost.y = y; ghost.visible = true;
      ghost.valid = canPlace(placingType, x, y);
    }
    canvas.addEventListener('mousemove', onMouseMove);

    function onKeyDown(e) {
      if (e.key === 'Escape') { placingType = null; ghost.visible = false; }
    }
    window.addEventListener('keydown', onKeyDown);

    function onCanvasClick(ev) {
      const r = canvas.getBoundingClientRect();
      const scaleX = canvas.width / r.width;
      const scaleY = canvas.height / r.height;
      const x = (ev.clientX - r.left) * scaleX;
      const y = (ev.clientY - r.top) * scaleY;

      if (placingType) {
        if (canPlace(placingType, ghost.x, ghost.y)) {
          addTower(placingType, ghost.x, ghost.y);
          placingType = null; ghost.visible = false;
          selectedTowerId = game.towers[game.towers.length - 1].id; updateUpgradePanel();
        } else {
          const original = ghost.valid;
          ghost.valid = false;
          setTimeout(() => { ghost.valid = original; }, 220);
        }
        return;
      }

      for (let i = game.towers.length - 1; i >= 0; i--) {
        const t = game.towers[i];
        if (Math.hypot(t.x - x, t.y - y) < 16) {
          selectedTowerId = t.id;
          updateUpgradePanel();
          return;
        }
      }

      selectedTowerId = null;
      updateUpgradePanel();
    }
    canvas.addEventListener('click', onCanvasClick);

    function updateUpgradePanel() {
      const p = document.getElementById('upgradePanel');
      const selectedTower = game.towers.find(t => t.id === selectedTowerId);
      const tt = tRef.current; // Access current translation function

      if (!selectedTower) { p.textContent = tt('td.clickToSelect'); return; }
      const lvl = selectedTower.level;
      const nextCost = lvl * 110;
      const nextDmg = (selectedTower.dps * 1.15).toFixed(1);
      const nextAS = (selectedTower.fireRate * 0.95).toFixed(2);
      const nextRg = (selectedTower.range * 1.10).toFixed(0);

      const typeName = tt(`td.types.${selectedTower.type}`);

      p.innerHTML =
        `<div><strong>${tt('td.type')}:</strong> ${typeName}</div>
         <div>${tt('td.level')}: ${lvl}</div>
         <div>${tt('td.damage')}: ${selectedTower.dps.toFixed(1)} → <span class="upgradePreview">${nextDmg}</span></div>
         <div>${tt('td.speed')}: ${selectedTower.fireRate.toFixed(2)} → <span class="upgradePreview">${nextAS}</span></div>
         <div>${tt('td.range')}: ${selectedTower.range.toFixed(0)} → <span class="upgradePreview">${nextRg}</span></div>
         <button id="uBtn">${tt('td.upgrade')} (${nextCost} ${tt('td.gold')})</button>`;

      const uBtn = document.getElementById('uBtn');
      if (uBtn) {
        uBtn.onmouseenter = () => {
          const card = document.querySelector(`.card[data-type="${selectedTower.type}"]`);
          if (card) card.style.transform = 'scale(1.06)';
        };
        uBtn.onmouseleave = () => {
          const card = document.querySelector(`.card[data-type="${selectedTower.type}"]`);
          if (card) card.style.transform = '';
        };
        uBtn.onclick = () => {
          if (upgradeTower(selectedTower)) { updateUpgradePanel(); } else alert(tt('td.cannotUpgrade'));
        };
      }
    }

    // speed buttons
    const speedBtns = Array.from(document.querySelectorAll('.speedBtn'));
    speedBtns.forEach(b => b.addEventListener('click', () => { game.speedMultiplier = game.baseSpeedMultiplier * Number(b.dataset.s); }));

    // start / reset / auto / pause buttons
    startBtn.addEventListener('click', () => {
      if (placingType) return;
      game.wave++;
      if (game.wave === 1 && (!path || path.length === 0)) generateRandomPath();

      if (!game.running || !game.waveConfig) {
        game.waveConfig = makeWaveConfig(game.wave);
        game.spawnIndex = 0;
        game.spawnTimer = 0.4;
        game.running = true;
      } else {
        const extra = makeWaveConfig(game.wave);
        game.waveConfig.mix = game.waveConfig.mix.concat(extra.mix);
        game.waveConfig.hpMult = Math.max(game.waveConfig.hpMult || 1, extra.hpMult);
        game.waveConfig.speedMult = Math.max(game.waveConfig.speedMult || 1, extra.speedMult);
        game.spawnTimer = Math.min(game.spawnTimer, 0.45);
      }
    });

    autoBtn.addEventListener('click', () => {
      game.auto = !game.auto; autoBtn.textContent = `${tRef.current('td.auto')}: ${game.auto ? "ON" : "OFF"}`;
    });

    pauseBtn.addEventListener('click', () => { game.paused = !game.paused; });

    resetBtn.addEventListener('click', () => { endRun('manual reset'); });

    // main update loop
    let last = performance.now();
    function update(now) {
      const dt = Math.min(0.05, (now - last) / 1000) * game.speedMultiplier;
      last = now;

      if (!game.paused) {
        if (game.running && game.waveConfig) {
          game.spawnTimer -= dt;
          if (game.spawnTimer <= 0 && game.spawnIndex < game.waveConfig.mix.length) {
            const en = spawnEnemy(game.waveConfig.mix[game.spawnIndex], game.waveConfig);
            game.enemies.push(en);
            game.spawnIndex++;
            game.spawnTimer = 0.6;
          }
          if (game.spawnIndex >= game.waveConfig.mix.length && game.enemies.length === 0) {
            game.running = false;
            if (game.auto) {
              game.wave++;
              game.waveConfig = makeWaveConfig(game.wave);
              game.spawnIndex = 0;
              game.spawnTimer = 0.4;
              game.running = true;
            }
          }
        }

        for (const e of game.enemies.slice()) {
          e.t += e.speed * dt * 0.001;
          if (e.t >= 1) { game.lives--; game.enemies.splice(game.enemies.indexOf(e), 1); }
        }

        if (game.lives <= 0) { endRun('lives depleted'); }

        const enemiesSnapshot = game.enemies.slice();
        const nowMs = performance.now();
        for (const t of game.towers) {
          t.cooldown -= dt;
          if (t.cooldown <= 0) {
            let best = null, bd = Infinity;
            for (const e of enemiesSnapshot) {
              const p = samplePath(e.t);
              const d = Math.hypot(p.x - t.x, p.y - t.y);
              if (d <= t.range && d < bd) { best = e; bd = d; }
            }
            if (best) {
              const dmg = t.dps * 0.11 * t.level;
              if (t.aoe) {
                for (const e of game.enemies) {
                  const p = samplePath(e.t);
                  if (Math.hypot(p.x - t.x, p.y - t.y) <= t.aoe) e.hp -= dmg;
                }
              } else best.hp -= dmg;
              t.cooldown = t.fireRate;
              t.lastShot = nowMs;
            }
          }
        }

        for (const e of game.enemies.slice()) {
          if (e.hp <= 0) { game.gold += Math.floor((e.reward + game.wave * 1.5) * 0.5); game.enemies.splice(game.enemies.indexOf(e), 1); }
        }
      }

      waveNode.textContent = game.wave;
      livesNode.textContent = game.lives;
      goldNode.textContent = game.gold;
      aliveNode.textContent = game.enemies.length;

      draw();
      rafRef.current = requestAnimationFrame(update);
    }

    rafRef.current = requestAnimationFrame(update);

    // cleanup on unmount
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('click', onCanvasClick);
      window.removeEventListener('keydown', onKeyDown);
      startBtn.removeEventListener('click', () => { });
      pauseBtn.removeEventListener('click', () => { });
      autoBtn.removeEventListener('click', () => { });
      resetBtn.removeEventListener('click', () => { });
      speedBtns.forEach(b => b.removeEventListener('click', () => { }));
      cardNodes.forEach(card => {
        const btn = card.querySelector('.placeBtn');
        if (btn) btn.removeEventListener('click', () => { });
      });
    };
  }, []); // run once on mount

  // --- JSX: replicate the original UI, same IDs are kept so the script can query them ---
  return (
    <div className="TDGame" ref={containerRef}>
      {/* Removed internal style block; styles are now in App.css */}

      <div id="game" className="td-container">
        <canvas id="canvas" ref={canvasRef} width={900} height={600}></canvas>

        <aside>
          <div className="panel">
            <h2 style={{ margin: "0 0 12px", fontSize: "1.5rem", color: "var(--primary)" }}>{t('td.title')}</h2>

            <div style={{ marginBottom: "15px" }}>
              <div style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginBottom: "8px" }}>{t('td.gameSpeed')}</div>
              <div style={{ display: "flex", gap: "6px" }}>
                <button className="speedBtn btn btn-glass" data-s="0.5">0.5x</button>
                <button className="speedBtn btn btn-glass" data-s="1">1x</button>
                <button className="speedBtn btn btn-glass" data-s="2">2x</button>
                <button className="speedBtn btn btn-glass" data-s="3">3x</button>
                <button className="speedBtn btn btn-glass" data-s="4">4x</button>
              </div>
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
              marginBottom: "15px",
              background: "rgba(0,0,0,0.2)",
              padding: "10px",
              borderRadius: "8px"
            }}>
              <div><strong style={{ color: "var(--text-muted)" }}>{t('td.wave')}:</strong> <span id="wave" style={{ fontSize: "1.1rem" }}>0</span></div>
              <div><strong style={{ color: "var(--text-muted)" }}>{t('td.lives')}:</strong> <span id="lives" style={{ color: "var(--danger)", fontSize: "1.1rem" }}>20</span></div>
              <div><strong style={{ color: "var(--text-muted)" }}>{t('td.gold')}:</strong> <span id="gold" style={{ color: "#facc15", fontSize: "1.1rem" }}>100</span></div>
              <div><strong style={{ color: "var(--text-muted)" }}>{t('td.enemies')}:</strong> <span id="alive">0</span></div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "6px" }}>
              <button id="startBtn" className="btn btn-primary" style={{ width: "100%" }}>{t('td.startNextWave')}</button>
              <div style={{ display: "flex", gap: "8px" }}>
                <button id="pauseBtn" className="btn btn-glass" style={{ flex: 1 }}>{t('td.pause')}</button>
                <button id="autoBtn" className="btn btn-glass" style={{ flex: 1 }}>{t('td.auto')}: ON</button>
              </div>
              <button id="resetBtn" className="btn btn-glass" style={{ width: "100%", borderColor: "var(--danger)", color: "var(--danger)" }}>{t('td.reset')}</button>
            </div>
          </div>

          <div className="panel">
            <h3 style={{ margin: "0 0 12px", borderBottom: "1px solid var(--panel-border)", paddingBottom: "8px" }}>{t('td.towers')}</h3>
            <div className="cards">
              <div className="card" data-type="basic">
                <svg className="shape" viewBox="0 0 45 45"><rect width="45" height="45" fill="#38bdf8" rx="4" /></svg>
                <div style={{ fontWeight: "bold", marginBottom: "4px", color: "#38bdf8" }}>{t('td.types.basic')}</div>
                <div style={{ fontSize: "0.75rem" }}>{t('td.cost')}: <span className="cCost" style={{ color: "#facc15" }}>55</span></div>
                <div style={{ fontSize: "0.75rem" }}>{t('td.damage')}: <span className="cDmg">35</span></div>
                <button className="placeBtn btn btn-glass" style={{ marginTop: "8px", fontSize: "0.75rem", padding: "4px 8px", width: "100%" }}>{t('td.place')}</button>
              </div>

              <div className="card" data-type="sniper">
                <svg className="shape" viewBox="0 0 45 45"><polygon points="22,0 45,45 0,45" fill="#facc15" /></svg>
                <div style={{ fontWeight: "bold", marginBottom: "4px", color: "#facc15" }}>{t('td.types.sniper')}</div>
                <div style={{ fontSize: "0.75rem" }}>{t('td.cost')}: <span className="cCost" style={{ color: "#facc15" }}>150</span></div>
                <div style={{ fontSize: "0.75rem" }}>{t('td.damage')}: <span className="cDmg">38</span></div>
                <button className="placeBtn btn btn-glass" style={{ marginTop: "8px", fontSize: "0.75rem", padding: "4px 8px", width: "100%" }}>{t('td.place')}</button>
              </div>

              <div className="card" data-type="aoe">
                <svg className="shape" viewBox="0 0 45 45"><circle cx="22" cy="22" r="22" fill="#ef4444" /></svg>
                <div style={{ fontWeight: "bold", marginBottom: "4px", color: "#ef4444" }}>{t('td.types.aoe')}</div>
                <div style={{ fontSize: "0.75rem" }}>{t('td.cost')}: <span className="cCost" style={{ color: "#facc15" }}>190</span></div>
                <div style={{ fontSize: "0.75rem" }}>{t('td.damage')}: <span className="cDmg">90</span></div>
                <button className="placeBtn btn btn-glass" style={{ marginTop: "8px", fontSize: "0.75rem", padding: "4px 8px", width: "100%" }}>{t('td.place')}</button>
              </div>
            </div>

            <h3 style={{ margin: "15px 0 8px", borderBottom: "1px solid var(--panel-border)", paddingBottom: "8px" }}>{t('td.upgradePanel')}</h3>
            <div id="upgradePanel" style={{ fontSize: "13px", color: "var(--text-muted)", minHeight: "80px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              {t('td.clickToSelect')}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
