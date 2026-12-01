// Lumen Harvest — the things on screen: the salvage skiff, the glowing
// orbs it harvests, the void shards it dodges, the drifting power-ups,
// and the little bursts and floating scores that answer every catch.
// Every sprite is drawn from primitives; no image is loaded.
window.Lumen = window.Lumen || {};

// A short-lived burst of glowing dots at a catch, a hit or a break.
Lumen.burst = function burst(scene, x, y, color, count) {
  const n = count || 12;
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 + Math.random() * 0.6;
    const speed = 60 + Math.random() * 160;
    const dot = scene.add.circle(x, y, 2 + Math.random() * 3.5, color, 0.95);
    dot.setBlendMode(Phaser.BlendModes.ADD);
    dot.setDepth(6);
    scene.tweens.add({
      targets: dot,
      x: x + Math.cos(angle) * speed,
      y: y + Math.sin(angle) * speed,
      alpha: 0,
      scale: 0.2,
      duration: 380 + Math.random() * 220,
      ease: 'Cubic.easeOut',
      onComplete: () => dot.destroy(),
    });
  }
};

// A floating "+30" that rises and fades where a catch happened.
Lumen.scorePopup = function scorePopup(scene, x, y, text, color) {
  const label = scene.add.text(x, y, text, {
    fontFamily: '"Courier New", monospace',
    fontSize: '22px',
    fontStyle: 'bold',
    color: color || '#eafcff',
  });
  label.setOrigin(0.5, 0.5);
  label.setDepth(7);
  scene.tweens.add({
    targets: label,
    y: y - 56,
    alpha: 0,
    duration: 850,
    ease: 'Cubic.easeOut',
    onComplete: () => label.destroy(),
  });
  return label;
};

// The player's salvage skiff: a sleek arrow hull with a glowing cockpit,
// an engine flame that flickers, and a faint glow beneath it.
Lumen.makeSkiff = function makeSkiff(scene, x, y) {
  const cfg = Lumen.Config;
  const root = scene.add.container(x, y);
  root.setDepth(5);

  // A soft glow beneath the skiff: two concentric circles with falling
  // alpha, so it fades out instead of ending in a hard rim.
  const glowOuter = scene.add.circle(0, 6, 44, cfg.palette.skiff, 0.1);
  glowOuter.setBlendMode(Phaser.BlendModes.ADD);
  root.add(glowOuter);
  const glow = scene.add.circle(0, 6, 26, cfg.palette.skiff, 0.14);
  glow.setBlendMode(Phaser.BlendModes.ADD);
  root.add(glow);

  const hull = scene.add.polygon(0, 0, [
    -58, 10,
    -30, -8,
    0, -14,
    30, -8,
    58, 10,
    30, 12,
    -30, 12,
  ], cfg.palette.skiffHull, 1);
  hull.setStrokeStyle(2, cfg.palette.skiff, 0.95);
  root.add(hull);

  const cockpit = scene.add.circle(0, -4, 7, cfg.palette.skiff, 0.95);
  cockpit.setBlendMode(Phaser.BlendModes.ADD);
  root.add(cockpit);

  // Engine flame: a small triangle that flickers while the skiff moves.
  const flame = scene.add.triangle(0, 16, -9, 0, 9, 0, 0, 16, 0xffb347, 0.9);
  flame.setBlendMode(Phaser.BlendModes.ADD);
  root.add(flame);
  scene.tweens.add({
    targets: flame,
    scaleY: 0.55,
    duration: 90,
    yoyo: true,
    repeat: -1,
  });

  // The wide-net ring, hidden until the net power-up is active. Its
  // radius matches the doubled catch width, so the ring shows the reach.
  const netRing = scene.add.circle(0, 0, 116, cfg.palette.net, 0.12);
  netRing.setStrokeStyle(2, cfg.palette.net, 0.8);
  netRing.setVisible(false);
  root.add(netRing);

  // The shield ring, hidden until the shield power-up is held.
  const shieldRing = scene.add.circle(0, 0, 62, cfg.palette.shield, 0.14);
  shieldRing.setStrokeStyle(3, cfg.palette.shield, 0.9);
  shieldRing.setVisible(false);
  root.add(shieldRing);

  return {
    root,
    setWide: (on) => netRing.setVisible(on),
    setShield: (on) => shieldRing.setVisible(on),
  };
};

// A harvestable orb: a soft halo, a bright disc and a white-hot core.
// Gold orbs are rarer, smaller and worth three times a cyan one.
Lumen.makeOrb = function makeOrb(scene, x, y, kind) {
  const cfg = Lumen.Config;
  const gold = kind === 'gold';
  const color = gold ? cfg.palette.gold : cfg.palette.orb;
  const coreColor = gold ? cfg.palette.goldCore : cfg.palette.orbCore;
  const radius = gold ? 13 : 16;
  const root = scene.add.container(x, y);
  root.setDepth(4);

  const halo = scene.add.circle(0, 0, radius + 12, color, 0.28);
  halo.setBlendMode(Phaser.BlendModes.ADD);
  root.add(halo);

  const disc = scene.add.circle(0, 0, radius, color, 0.85);
  root.add(disc);

  const core = scene.add.circle(0, 0, radius * 0.45, coreColor, 1);
  core.setBlendMode(Phaser.BlendModes.ADD);
  root.add(core);

  scene.tweens.add({
    targets: halo,
    scale: 1.25,
    alpha: 0.16,
    duration: 620,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.inOut',
  });

  return { root, radius };
};

// A void shard: a jagged dark-red polygon with a hot rim, tumbling down.
// Its shape says danger at a glance, unlike any orb.
Lumen.makeShard = function makeShard(scene, x, y) {
  const cfg = Lumen.Config;
  const root = scene.add.container(x, y);
  root.setDepth(4);

  const glow = scene.add.circle(0, 0, 26, cfg.palette.shard, 0.3);
  glow.setBlendMode(Phaser.BlendModes.ADD);
  root.add(glow);

  const shard = scene.add.polygon(0, 0, [
    0, -20,
    13, -6,
    9, 14,
    -4, 19,
    -15, 6,
    -11, -12,
  ], cfg.palette.shardCore, 1);
  shard.setStrokeStyle(2.5, cfg.palette.shard, 1);
  root.add(shard);

  const eye = scene.add.circle(0, 0, 4, cfg.palette.shard, 1);
  eye.setBlendMode(Phaser.BlendModes.ADD);
  root.add(eye);

  scene.tweens.add({
    targets: root,
    angle: 360,
    duration: 2600,
    repeat: -1,
    ease: 'Linear',
  });

  return { root, radius: 17 };
};

// A power-up: a ringed capsule with a drawn icon inside, colour-coded by
// kind — blue shield, green net, violet slow-time.
Lumen.makePowerup = function makePowerup(scene, x, y, kind) {
  const cfg = Lumen.Config;
  const colors = { shield: cfg.palette.shield, net: cfg.palette.net, slow: cfg.palette.slow };
  const color = colors[kind] || cfg.palette.shield;
  const root = scene.add.container(x, y);
  root.setDepth(4);

  const halo = scene.add.circle(0, 0, 30, color, 0.3);
  halo.setBlendMode(Phaser.BlendModes.ADD);
  root.add(halo);

  const shell = scene.add.circle(0, 0, 17, 0x0b0b30, 0.95);
  shell.setStrokeStyle(2.5, color, 1);
  root.add(shell);

  const icon = scene.add.graphics();
  if (kind === 'shield') {
    // A small shield outline.
    icon.lineStyle(2.5, color, 1);
    icon.beginPath();
    icon.moveTo(0, -9);
    icon.lineTo(8, -5);
    icon.lineTo(8, 2);
    icon.lineTo(0, 10);
    icon.lineTo(-8, 2);
    icon.lineTo(-8, -5);
    icon.closePath();
    icon.strokePath();
  } else if (kind === 'net') {
    // A net: a circle crossed by its mesh.
    icon.lineStyle(2, color, 1);
    icon.strokeCircle(0, 0, 8);
    icon.lineBetween(-8, 0, 8, 0);
    icon.lineBetween(0, -8, 0, 8);
    icon.lineBetween(-5.5, -5.5, 5.5, 5.5);
    icon.lineBetween(-5.5, 5.5, 5.5, -5.5);
  } else {
    // Slow-time: a clock face with two hands.
    icon.lineStyle(2, color, 1);
    icon.strokeCircle(0, 0, 8);
    icon.lineBetween(0, 0, 0, -6);
    icon.lineBetween(0, 0, 5, 2);
  }
  root.add(icon);

  scene.tweens.add({
    targets: root,
    y: '+=8',
    duration: 700,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.inOut',
  });

  return { root, radius: 17 };
};
