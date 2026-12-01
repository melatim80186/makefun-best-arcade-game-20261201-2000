// Lumen Harvest — the deep-space backdrop: a vertical gradient, three
// soft nebula glows, and a field of stars that twinkle and drift. All of
// it is drawn by code; the game ships no image files.
window.Lumen = window.Lumen || {};

Lumen.makeBackground = function makeBackground(scene) {
  const cfg = Lumen.Config;
  const W = cfg.width;
  const H = cfg.height;

  // The sky itself: dark indigo at the top fading to near-black below.
  const sky = scene.add.graphics();
  sky.fillGradientStyle(cfg.palette.spaceTop, cfg.palette.spaceTop, cfg.palette.spaceBottom, cfg.palette.spaceBottom, 1);
  sky.fillRect(0, 0, W, H);
  sky.setDepth(-10);

  // Three slow nebula glows. Each is three concentric circles with
  // falling alpha, so the glow fades out instead of ending in a hard rim.
  const nebulae = [
    { x: W * 0.18, y: H * 0.22, r: 230, color: 0x1d2f6e },
    { x: W * 0.82, y: H * 0.38, r: 260, color: 0x3d1d5e },
    { x: W * 0.55, y: H * 0.85, r: 280, color: 0x0e3a4a },
  ];
  nebulae.forEach((neb) => {
    [
      { r: neb.r, alpha: 0.05 },
      { r: neb.r * 0.62, alpha: 0.07 },
      { r: neb.r * 0.32, alpha: 0.09 },
    ].forEach((ring) => {
      const glow = scene.add.circle(neb.x, neb.y, ring.r, neb.color, ring.alpha);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      glow.setDepth(-9);
    });
  });

  // Stars in two layers: bright near ones that twinkle, dim far ones that
  // drift down almost imperceptibly, giving the field depth.
  const stars = [];
  for (let i = 0; i < 150; i++) {
    const near = Math.random() < 0.35;
    const star = scene.add.circle(
      Math.random() * W,
      Math.random() * H,
      near ? 1.8 : 1.1,
      0xffffff,
      near ? 0.9 : 0.45,
    );
    star.setDepth(-8);
    if (near) {
      scene.tweens.add({
        targets: star,
        alpha: 0.25,
        duration: 700 + Math.random() * 1600,
        yoyo: true,
        repeat: -1,
        delay: Math.random() * 2000,
      });
    } else {
      scene.tweens.add({
        targets: star,
        y: star.y + 24,
        duration: 9000 + Math.random() * 9000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
    stars.push(star);
  }

  // A faint horizon shimmer along the bottom, where the skiff patrols.
  const horizon = scene.add.rectangle(0, H - 4, W, 8, 0x1d4e5f, 0.5);
  horizon.setOrigin(0, 0.5);
  horizon.setDepth(-7);

  return { sky, nebulae, stars, horizon };
};
