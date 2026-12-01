// Lumen Harvest — the heads-up display and the screens around the game:
// score at the top centre, lives as little hulls in the top-left corner,
// the wave number at the top right, plus the start screen, the banners
// and the game-over screen that shows the final score.
window.Lumen = window.Lumen || {};

Lumen.Hud = class Hud {
  constructor(scene) {
    this.scene = scene;
    const cfg = Lumen.Config;
    this.cfg = cfg;

    const title = {
      fontFamily: '"Courier New", monospace',
      fontStyle: 'bold',
      color: cfg.palette.text,
    };

    // Score, top centre: a small label above the big number.
    this.scoreLabel = scene.add.text(cfg.width / 2, 10, 'SCORE', {
      ...title, fontSize: '15px', color: cfg.palette.textDim,
    });
    this.scoreLabel.setOrigin(0.5, 0);
    this.scoreLabel.setDepth(10);

    this.scoreText = scene.add.text(cfg.width / 2, 28, '0', {
      ...title, fontSize: '34px',
    });
    this.scoreText.setOrigin(0.5, 0);
    this.scoreText.setDepth(10);
    this.scoreText.setShadow(0, 0, cfg.palette.orb, 8, true, true);

    // Combo multiplier, under the score, visible once a streak builds.
    this.comboText = scene.add.text(cfg.width / 2, 70, '', {
      ...title, fontSize: '19px', color: '#ffd166',
    });
    this.comboText.setOrigin(0.5, 0);
    this.comboText.setDepth(10);

    // Lives, top-left corner: one little hull per hull left.
    this.livesLabel = scene.add.text(18, 12, 'HULLS', {
      ...title, fontSize: '14px', color: cfg.palette.textDim,
    });
    this.livesLabel.setDepth(10);
    this.lifeIcons = [];
    for (let i = 0; i < cfg.lives; i++) {
      const icon = scene.add.polygon(48 + i * 34, 46, [
        -13, 5, -7, -4, 0, -6, 7, -4, 13, 5, 7, 6, -7, 6,
      ], cfg.palette.skiffHull, 1);
      icon.setStrokeStyle(1.5, cfg.palette.skiff, 0.9);
      icon.setDepth(10);
      this.lifeIcons.push(icon);
    }

    // Wave number, top-right corner.
    this.waveText = scene.add.text(cfg.width - 18, 12, 'WAVE 1', {
      ...title, fontSize: '24px',
    });
    this.waveText.setOrigin(1, 0);
    this.waveText.setDepth(10);
    this.waveText.setShadow(0, 0, cfg.palette.net, 6, true, true);

    this.waveSub = scene.add.text(cfg.width - 18, 44, '', {
      ...title, fontSize: '14px', color: cfg.palette.textDim,
    });
    this.waveSub.setOrigin(1, 0);
    this.waveSub.setDepth(10);

    // Active power-ups, bottom-left, with the seconds left on each.
    this.effectText = scene.add.text(18, cfg.height - 34, '', {
      ...title, fontSize: '16px', color: '#eafcff',
    });
    this.effectText.setDepth(10);

    // A full-screen flash for hits and pickups.
    this.flashRect = scene.add.rectangle(0, 0, cfg.width, cfg.height, 0xffffff, 0);
    this.flashRect.setOrigin(0, 0);
    this.flashRect.setDepth(20);

    // The centre banner (wave changes, surge warnings).
    this.bannerText = scene.add.text(cfg.width / 2, cfg.height / 2 - 90, '', {
      ...title, fontSize: '44px',
    });
    this.bannerText.setOrigin(0.5, 0.5);
    this.bannerText.setDepth(15);
    this.bannerText.setAlpha(0);

    this.bannerSub = scene.add.text(cfg.width / 2, cfg.height / 2 - 48, '', {
      ...title, fontSize: '19px', color: cfg.palette.textDim,
    });
    this.bannerSub.setOrigin(0.5, 0.5);
    this.bannerSub.setDepth(15);
    this.bannerSub.setAlpha(0);

    this.startPanel = null;
    this.overPanel = null;
  }

  setScore(score, combo, mult) {
    this.scoreText.setText(String(score));
    if (combo >= 2) {
      this.comboText.setText(`COMBO x${combo}  ·  ${mult}× POINTS`);
    } else {
      this.comboText.setText('');
    }
  }

  setLives(lives) {
    this.lifeIcons.forEach((icon, i) => icon.setVisible(i < lives));
  }

  setWave(wave, surge) {
    this.waveText.setText(`WAVE ${wave}`);
    this.waveSub.setText(surge ? 'SURGE — DENSE AND FAST' : '');
  }

  setEffects(lines) {
    this.effectText.setText(lines.join('   '));
  }

  flash(color, alpha) {
    this.flashRect.setFillStyle(color, alpha || 0.28);
    this.scene.tweens.add({
      targets: this.flashRect,
      alpha: 0,
      duration: 320,
      onComplete: () => this.flashRect.setAlpha(0),
    });
    this.flashRect.setAlpha(alpha || 0.28);
  }

  banner(main, sub, color) {
    this.bannerText.setText(main);
    this.bannerText.setColor(color || this.cfg.palette.text);
    this.bannerSub.setText(sub || '');
    this.scene.tweens.killTweensOf([this.bannerText, this.bannerSub]);
    this.bannerText.setAlpha(0);
    this.bannerSub.setAlpha(0);
    this.scene.tweens.add({ targets: this.bannerText, alpha: 1, duration: 220 });
    this.scene.tweens.add({ targets: this.bannerSub, alpha: 1, duration: 220 });
    this.scene.tweens.add({
      targets: [this.bannerText, this.bannerSub],
      alpha: 0,
      delay: 1500,
      duration: 500,
    });
  }

  showStart(bestScore) {
    this.hideOver();
    const scene = this.scene;
    const cfg = this.cfg;
    const panel = scene.add.container(cfg.width / 2, cfg.height / 2);
    panel.setDepth(30);

    const title = scene.add.text(0, -168, 'LUMEN HARVEST', {
      fontFamily: '"Courier New", monospace',
      fontSize: '64px',
      fontStyle: 'bold',
      color: cfg.palette.text,
    });
    title.setOrigin(0.5, 0.5);
    title.setShadow(0, 0, cfg.palette.orb, 16, true, true);
    panel.add(title);

    const tagline = scene.add.text(0, -112, 'Harvest the light. Dodge the void.', {
      fontFamily: '"Courier New", monospace',
      fontSize: '22px',
      color: '#ffd166',
    });
    tagline.setOrigin(0.5, 0.5);
    panel.add(tagline);

    const howto = scene.add.text(0, 8,
      '← → or mouse to steer the skiff\n' +
      'Catch glowing orbs to score — chains build your multiplier\n' +
      'Void shards cost a hull. Three hulls, then the run ends.\n' +
      'Shield forgives one hit · Wide net doubles your catch · Slow-time bends the fall',
      {
        fontFamily: '"Courier New", monospace',
        fontSize: '19px',
        color: cfg.palette.textDim,
        align: 'center',
        lineSpacing: 12,
      });
    howto.setOrigin(0.5, 0.5);
    panel.add(howto);

    const prompt = scene.add.text(0, 116, 'CLICK OR PRESS SPACE TO START', {
      fontFamily: '"Courier New", monospace',
      fontSize: '24px',
      fontStyle: 'bold',
      color: cfg.palette.text,
    });
    prompt.setOrigin(0.5, 0.5);
    panel.add(prompt);
    scene.tweens.add({
      targets: prompt,
      // A gentle pulse: never below half brightness, so the prompt stays
      // readable in any screenshot taken mid-blink.
      alpha: 0.55,
      duration: 650,
      yoyo: true,
      repeat: -1,
    });

    const keys = scene.add.text(0, 162, 'P pause · M mute · R restart', {
      fontFamily: '"Courier New", monospace',
      fontSize: '15px',
      color: cfg.palette.textDim,
    });
    keys.setOrigin(0.5, 0.5);
    panel.add(keys);

    if (bestScore > 0) {
      const best = scene.add.text(0, 198, `BEST SCORE  ${bestScore}`, {
        fontFamily: '"Courier New", monospace',
        fontSize: '17px',
        color: '#ffd166',
      });
      best.setOrigin(0.5, 0.5);
      panel.add(best);
    }

    this.startPanel = panel;
  }

  hideStart() {
    if (this.startPanel) {
      this.startPanel.destroy(true);
      this.startPanel = null;
    }
  }

  showGameOver(score, wave, bestScore) {
    this.hideStart();
    const scene = this.scene;
    const cfg = this.cfg;
    const panel = scene.add.container(cfg.width / 2, cfg.height / 2);
    panel.setDepth(30);

    const back = scene.add.rectangle(0, 0, 620, 340, 0x050514, 0.88);
    back.setStrokeStyle(2, cfg.palette.danger, 0.9);
    panel.add(back);

    const title = scene.add.text(0, -118, 'GAME OVER', {
      fontFamily: '"Courier New", monospace',
      fontSize: '52px',
      fontStyle: 'bold',
      color: cfg.palette.danger,
    });
    title.setOrigin(0.5, 0.5);
    title.setShadow(0, 0, cfg.palette.danger, 12, true, true);
    panel.add(title);

    const finalScore = scene.add.text(0, -48, `FINAL SCORE  ${score}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '30px',
      fontStyle: 'bold',
      color: cfg.palette.text,
    });
    finalScore.setOrigin(0.5, 0.5);
    panel.add(finalScore);

    const bestWave = scene.add.text(0, 0, `BEST WAVE REACHED  ${wave}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '20px',
      color: '#ffd166',
    });
    bestWave.setOrigin(0.5, 0.5);
    panel.add(bestWave);

    if (score >= bestScore && score > 0) {
      const record = scene.add.text(0, 40, '★ NEW BEST SCORE ★', {
        fontFamily: '"Courier New", monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd166',
      });
      record.setOrigin(0.5, 0.5);
      panel.add(record);
    }

    const prompt = scene.add.text(0, 104, 'PRESS R OR CLICK TO PLAY AGAIN', {
      fontFamily: '"Courier New", monospace',
      fontSize: '21px',
      fontStyle: 'bold',
      color: cfg.palette.text,
    });
    prompt.setOrigin(0.5, 0.5);
    panel.add(prompt);
    scene.tweens.add({
      targets: prompt,
      // A gentle pulse: never below half brightness, so the prompt stays
      // readable in any screenshot taken mid-blink.
      alpha: 0.55,
      duration: 650,
      yoyo: true,
      repeat: -1,
    });

    this.overPanel = panel;
  }

  hideOver() {
    if (this.overPanel) {
      this.overPanel.destroy(true);
      this.overPanel = null;
    }
  }
};
