// Lumen Harvest — boot. Phaser draws, matter-js simulates, and this file
// only wires the two together and starts the scene.
//
// Playtest hooks (window.__lumen): small helpers the maker's own
// screenshot and playtest scripts call. They drive the real game —
// starting it, reading its state, ending a run — and ship in the open
// as part of the game.
window.Lumen = window.Lumen || {};

(function bootLumenHarvest() {
  const cfg = Lumen.Config;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: cfg.width,
    height: cfg.height,
    backgroundColor: '#02020a',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [Lumen.HarvestScene],
    fps: { target: 60 },
  });

  window.__lumen = {
    game,
    scene() {
      return game.scene.getScene('harvest');
    },
    // A small snapshot of the run for a playtest script to steer by.
    state() {
      const scene = game.scene.getScene('harvest');
      if (!scene || !scene.sys || !scene.sys.isActive()) return { ready: false };
      const fallers = scene.engine
        ? Matter.Composite.allBodies(scene.engine.world)
          .filter((b) => b.label === 'orb' || b.label === 'shard' || b.label === 'powerup')
          .map((b) => ({ label: b.label, x: Math.round(b.position.x), y: Math.round(b.position.y) }))
        : [];
      return {
        ready: true,
        state: scene.state,
        score: scene.score,
        lives: scene.lives,
        wave: scene.wave,
        combo: scene.combo,
        skiffX: scene.skiffBody ? Math.round(scene.skiffBody.position.x) : 0,
        fallers,
      };
    },
    startGame() {
      const scene = game.scene.getScene('harvest');
      if (scene && scene.state !== 'playing') scene.startGame();
    },
    // End a run at once, showing the real game-over screen.
    forceGameOver() {
      const scene = game.scene.getScene('harvest');
      if (!scene || scene.state !== 'playing') return;
      scene.lives = 0;
      scene.hud.setLives(0);
      scene.gameOver();
    },
    // Put the run in a lively mid-game state for a screenshot: a score,
    // a combo, wave 3, two hulls, and a field of fallers already falling.
    stagePlay() {
      const scene = game.scene.getScene('harvest');
      if (!scene) return;
      if (scene.state !== 'playing') scene.startGame();
      scene.score = 1240;
      scene.combo = 7;
      scene.lives = 2;
      scene.wave = 3;
      scene.elapsed = 42;
      scene.hud.setScore(scene.score, scene.combo, scene.comboMultiplier());
      scene.hud.setLives(2);
      scene.hud.setWave(3, false);
      for (let i = 0; i < 7; i++) {
        scene.spawnFaller();
      }
      scene.spawnPowerup();
      scene.staggerFallers();
    },
    // Stage a surge wave: wave 5, denser and faster, for a screenshot.
    stageSurge() {
      const scene = game.scene.getScene('harvest');
      if (!scene) return;
      if (scene.state !== 'playing') scene.startGame();
      scene.score = 2310;
      scene.combo = 11;
      scene.lives = 3;
      scene.wave = 5;
      scene.elapsed = 84;
      scene.hud.setScore(scene.score, scene.combo, scene.comboMultiplier());
      scene.hud.setLives(3);
      scene.hud.setWave(5, true);
      scene.hud.banner('SURGE WAVE 5', 'Denser. Faster. Worth the risk.', '#ff4d6d');
      for (let i = 0; i < 12; i++) {
        scene.spawnFaller();
      }
      scene.staggerFallers();
    },
  };
})();
