// Lumen Harvest — the scene that runs the game. Phaser draws everything;
// matter-js simulates the falling things. The two meet in one place:
// every falling body carries the game object it draws, and a collision
// event decides what a catch, a hit or a miss means.
//
// States: menu (the start screen, the field idles) -> playing -> over
// (the game-over screen, with the final score and the best wave).
window.Lumen = window.Lumen || {};

Lumen.HarvestScene = class HarvestScene extends Phaser.Scene {
  constructor() {
    super({ key: 'harvest' });
    this.state = 'menu';
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.combo = 0;
    this.elapsed = 0;
    this.spawnTimer = 0;
    this.powerupTimer = 0;
    this.bestScore = 0;
    this.shield = false;
    this.netUntil = 0;
    this.slowUntil = 0;
    this.paused = false;
    this.skiffTargetX = 0;
    this.keys = null;
    this.skiff = null;
    this.skiffBody = null;
    this.engine = null;
    this.sound = null;
    this.hud = null;
  }

  create() {
    const cfg = Lumen.Config;
    this.sound = new Lumen.SoundSynth();
    Lumen.makeBackground(this);
    this.hud = new Lumen.Hud(this);

    // Best score survives a reload; a blocked store simply means no record.
    try {
      this.bestScore = Number(window.localStorage.getItem('lumen-harvest-best') || 0) || 0;
    } catch (err) {
      this.bestScore = 0;
    }

    // The physics world: no gravity of its own — every faller is given its
    // speed at spawn, so the wave number alone sets the pace.
    this.engine = Matter.Engine.create({ enableSleeping: false });
    this.engine.gravity.y = 0;
    Matter.Events.on(this.engine, 'collisionStart', (event) => this.onCollisions(event));

    // The floor is a sensor strip just below the playfield: orbs that reach
    // it are missed, shards and power-ups that reach it simply vanish.
    const floor = Matter.Bodies.rectangle(
      cfg.width / 2, cfg.height + 30, cfg.width * 2, 40,
      { isStatic: true, isSensor: true, label: 'floor' },
    );
    Matter.Composite.add(this.engine.world, floor);

    // The skiff: a static sensor body the player slides along the bottom.
    // A sensor still reports collisions, it just never gets pushed around.
    this.skiffBody = Matter.Bodies.rectangle(
      cfg.width / 2, cfg.skiffY, cfg.skiffWidth, cfg.skiffHeight,
      { isStatic: true, isSensor: true, label: 'skiff' },
    );
    Matter.Composite.add(this.engine.world, this.skiffBody);

    this.skiff = Lumen.makeSkiff(this, cfg.width / 2, cfg.skiffY);
    this.skiffTargetX = cfg.width / 2;

    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      r: Phaser.Input.Keyboard.KeyCodes.R,
      p: Phaser.Input.Keyboard.KeyCodes.P,
      m: Phaser.Input.Keyboard.KeyCodes.M,
    });
    this.input.keyboard.on('keydown-SPACE', () => this.onConfirm());
    this.input.keyboard.on('keydown-R', () => this.onConfirm());
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-M', () => this.toggleMute());
    this.input.on('pointerdown', () => this.onConfirm());
    this.input.on('pointermove', (pointer) => {
      if (this.state === 'playing' && !this.paused) {
        // Pointer coordinates already arrive in game space.
        this.skiffTargetX = Phaser.Math.Clamp(pointer.x, 70, cfg.width - 70);
      }
    });

    this.showMenu();
  }

  // -- states -----------------------------------------------------------

  showMenu() {
    this.state = 'menu';
    this.hud.setScore(0, 0, 1);
    this.hud.setLives(Lumen.Config.lives);
    this.hud.setWave(1, false);
    this.hud.setEffects([]);
    this.hud.showStart(this.bestScore);
    // A few orbs drift through the menu so the start screen is alive.
    // They are decoration only: startGame destroys them before play.
    // They keep to the sides, clear of the centred title and how-to text
    // (the widest how-to line spans roughly x 195..1085).
    this.menuOrbs = [];
    for (let i = 0; i < 6; i++) {
      const left = Math.random() < 0.5;
      const x = left ? 30 + Math.random() * 130 : Lumen.Config.width - 160 + Math.random() * 130;
      const y = Math.random() * Lumen.Config.height * 0.7;
      const view = Lumen.makeOrb(this, x, y, 'lumen');
      this.menuOrbs.push(view.root);
      this.tweens.add({
        targets: view.root,
        y: y + 120,
        duration: 5000 + Math.random() * 4000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
  }

  startGame() {
    const cfg = Lumen.Config;
    this.clearFallers();
    if (this.menuOrbs) {
      this.menuOrbs.forEach((orb) => orb.destroy());
      this.menuOrbs = [];
    }
    this.score = 0;
    this.lives = cfg.lives;
    this.wave = 1;
    this.combo = 0;
    this.elapsed = 0;
    this.spawnTimer = 0.4;
    this.powerupTimer = cfg.powerupEverySeconds;
    this.shield = false;
    this.netUntil = 0;
    this.slowUntil = 0;
    this.paused = false;
    this.engine.timing.timeScale = 1;
    this.skiffTargetX = cfg.width / 2;
    Matter.Body.setPosition(this.skiffBody, { x: cfg.width / 2, y: cfg.skiffY });
    this.skiff.root.setPosition(cfg.width / 2, cfg.skiffY);
    this.skiff.setShield(false);
    this.skiff.setWide(false);
    this.hud.hideStart();
    this.hud.hideOver();
    this.hud.setScore(0, 0, 1);
    this.hud.setLives(this.lives);
    this.hud.setWave(1, false);
    this.hud.setEffects([]);
    this.state = 'playing';
    this.hud.banner('WAVE 1', 'Catch the light — dodge the void', cfg.palette.orb);
    this.sound.start();
  }

  gameOver() {
    this.state = 'over';
    this.engine.timing.timeScale = 1;
    const isRecord = this.score > this.bestScore;
    if (isRecord) {
      this.bestScore = this.score;
      try {
        window.localStorage.setItem('lumen-harvest-best', String(this.bestScore));
      } catch (err) {
        // No store, no record kept — the run still counts.
      }
    }
    this.sound.gameOver();
    this.cameras.main.shake(320, 0.012);
    this.hud.showGameOver(this.score, this.wave, this.bestScore);
  }

  onConfirm() {
    this.sound.ensure();
    if (this.state === 'menu' || this.state === 'over') this.startGame();
  }

  togglePause() {
    if (this.state !== 'playing') return;
    this.paused = !this.paused;
    this.engine.timing.timeScale = this.paused ? 0 : (this.slowUntil > this.elapsed ? 0.5 : 1);
    this.hud.banner(this.paused ? 'PAUSED' : 'GO', this.paused ? 'Press P to resume' : '');
  }

  toggleMute() {
    this.sound.ensure();
    this.sound.setMuted(!this.sound.muted);
  }

  // -- spawning ---------------------------------------------------------

  fallSpeed() {
    const cfg = Lumen.Config;
    let speed = cfg.fallBase + (this.wave - 1) * cfg.fallPerWave;
    if (this.wave % cfg.surgeEvery === 0) speed *= cfg.surgeFall;
    return speed;
  }

  spawnInterval() {
    const cfg = Lumen.Config;
    let gap = cfg.orbBaseInterval - (this.wave - 1) * cfg.orbIntervalPerWave;
    if (this.wave % cfg.surgeEvery === 0) gap *= cfg.surgeSpawn;
    return Math.max(cfg.orbMinInterval, gap);
  }

  spawnFaller() {
    const cfg = Lumen.Config;
    const x = 40 + Math.random() * (cfg.width - 80);
    const shardChance = Math.min(
      cfg.shardMaxChance,
      cfg.shardBaseChance + (this.wave - 1) * cfg.shardChancePerWave,
    );
    if (Math.random() < shardChance) {
      this.spawnShard(x);
    } else {
      this.spawnOrb(x);
    }
  }

  spawnOrb(x) {
    const cfg = Lumen.Config;
    const kind = Math.random() < cfg.goldOrbChance ? 'gold' : 'lumen';
    const view = Lumen.makeOrb(this, x, -30, kind);
    const body = Matter.Bodies.circle(x, -30, view.radius, {
      isSensor: true,
      frictionAir: 0,
      label: 'orb',
    });
    const speed = this.fallSpeed() * (kind === 'gold' ? 1.15 : 1);
    // Matter velocities are pixels per physics tick (16.666 ms), so a
    // speed in pixels per second is divided by 60.
    Matter.Body.setVelocity(body, { x: ((Math.random() - 0.5) * 44) / 60, y: speed / 60 });
    body.plugin = { go: view.root, kind };
    Matter.Composite.add(this.engine.world, body);
  }

  spawnShard(x) {
    const view = Lumen.makeShard(this, x, -30);
    const body = Matter.Bodies.circle(x, -30, view.radius, {
      isSensor: true,
      frictionAir: 0,
      label: 'shard',
    });
    Matter.Body.setVelocity(body, { x: ((Math.random() - 0.5) * 60) / 60, y: (this.fallSpeed() * 1.12) / 60 });
    body.plugin = { go: view.root };
    Matter.Composite.add(this.engine.world, body);
  }

  spawnPowerup() {
    const cfg = Lumen.Config;
    const kinds = ['shield', 'net', 'slow'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const x = 60 + Math.random() * (cfg.width - 120);
    const view = Lumen.makePowerup(this, x, -30, kind);
    const body = Matter.Bodies.circle(x, -30, view.radius, {
      isSensor: true,
      frictionAir: 0,
      label: 'powerup',
    });
    Matter.Body.setVelocity(body, { x: 0, y: 95 / 60 });
    body.plugin = { go: view.root, kind };
    Matter.Composite.add(this.engine.world, body);
  }

  // Spread the fallers across the field at staggered heights, so a staged
  // mid-play shot reads as a real moment of play, not a spawned row.
  staggerFallers() {
    const cfg = Lumen.Config;
    const fallers = Matter.Composite.allBodies(this.engine.world)
      .filter((b) => b.label === 'orb' || b.label === 'shard' || b.label === 'powerup');
    fallers.forEach((body, i) => {
      // Heights stay in the upper two thirds, clear of the HUD row above
      // and the floor below, so nothing staged is lost before the shot.
      // Anything high up is also kept out of the centred score column,
      // so no faller ever sits on top of the score.
      let y = 110 + ((i * 53) % 300) + Math.random() * 30;
      let x = 60 + ((i * 173) % (cfg.width - 120)) + Math.random() * 40;
      if (y < 180 && x > 470 && x < 810) x = i % 2 === 0 ? 420 : 860;
      Matter.Body.setPosition(body, { x, y });
    });
  }

  clearFallers() {
    const bodies = Matter.Composite.allBodies(this.engine.world);
    bodies.forEach((body) => {
      if (body.label === 'skiff' || body.label === 'floor') return;
      if (body.plugin && body.plugin.go) body.plugin.go.destroy();
      Matter.Composite.remove(this.engine.world, body);
    });
  }

  // -- collisions --------------------------------------------------------

  onCollisions(event) {
    if (this.state !== 'playing' || this.paused) return;
    event.pairs.forEach((pair) => {
      const a = pair.bodyA;
      const b = pair.bodyB;
      const labels = [a.label, b.label].sort().join('+');
      if (labels === 'floor+orb') {
        const orb = a.label === 'orb' ? a : b;
        this.onOrbMissed(orb);
      } else if (labels === 'floor+powerup' || labels === 'floor+shard') {
        const other = a.label === 'floor' ? b : a;
        this.removeBody(other);
      } else if (labels === 'orb+skiff') {
        const orb = a.label === 'orb' ? a : b;
        this.onOrbCaught(orb);
      } else if (labels === 'shard+skiff') {
        const shard = a.label === 'shard' ? a : b;
        this.onShardHit(shard);
      } else if (labels === 'powerup+skiff') {
        const power = a.label === 'powerup' ? a : b;
        this.onPowerup(power);
      }
    });
  }

  removeBody(body) {
    if (body.plugin && body.plugin.go) body.plugin.go.destroy();
    Matter.Composite.remove(this.engine.world, body);
  }

  comboMultiplier() {
    const cfg = Lumen.Config;
    return Math.min(cfg.comboMaxMult, 1 + Math.floor(this.combo / cfg.comboStep));
  }

  onOrbCaught(body) {
    const cfg = Lumen.Config;
    const kind = body.plugin.kind;
    const mult = this.comboMultiplier();
    const points = (kind === 'gold' ? cfg.goldOrbPoints : cfg.orbPoints) * mult;
    this.score += points;
    this.combo += 1;
    const x = body.position.x;
    const y = body.position.y;
    const color = kind === 'gold' ? cfg.palette.gold : cfg.palette.orb;
    Lumen.burst(this, x, y, color, kind === 'gold' ? 18 : 12);
    Lumen.scorePopup(this, x, y - 10, `+${points}`, kind === 'gold' ? '#ffd166' : '#eafcff');
    if (kind === 'gold') this.sound.goldOrb(this.combo);
    else this.sound.catchOrb(this.combo);
    this.hud.setScore(this.score, this.combo, this.comboMultiplier());
    this.removeBody(body);
  }

  onOrbMissed(body) {
    // A missed orb breaks the combo — the scoring system pays for risk,
    // and a dropped orb is the price of reaching for the wrong one. The
    // loss is marked where the orb fell, not shouted across the screen.
    const x = body.position.x;
    const y = body.position.y;
    if (this.combo >= 4) {
      Lumen.scorePopup(this, x, y - 10, 'COMBO LOST', '#ff8fa3');
    }
    this.combo = 0;
    this.hud.setScore(this.score, 0, 1);
    this.sound.miss();
    this.removeBody(body);
  }

  onShardHit(body) {
    const cfg = Lumen.Config;
    const x = body.position.x;
    const y = body.position.y;
    Lumen.burst(this, x, y, cfg.palette.shard, 20);
    this.removeBody(body);
    if (this.shield) {
      this.shield = false;
      this.skiff.setShield(false);
      this.sound.shieldBreak();
      this.hud.flash(cfg.palette.shield, 0.22);
      Lumen.scorePopup(this, x, y - 10, 'SHIELD HELD', '#4d9fff');
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.hud.setLives(this.lives);
    this.hud.setScore(this.score, 0, 1);
    this.hud.flash(cfg.palette.shard, 0.3);
    this.cameras.main.shake(220, 0.014);
    this.sound.hit();
    if (this.lives <= 0) this.gameOver();
  }

  onPowerup(body) {
    const cfg = Lumen.Config;
    const kind = body.plugin.kind;
    const x = body.position.x;
    const y = body.position.y;
    Lumen.burst(this, x, y, cfg.palette[kind], 16);
    this.sound.powerup();
    if (kind === 'shield') {
      this.shield = true;
      this.skiff.setShield(true);
      Lumen.scorePopup(this, x, y - 10, 'SHIELD UP', '#4d9fff');
    } else if (kind === 'net') {
      this.netUntil = this.elapsed + cfg.netSeconds;
      this.applyNet();
      Lumen.scorePopup(this, x, y - 10, 'WIDE NET', '#59ff8a');
    } else {
      this.slowUntil = this.elapsed + cfg.slowSeconds;
      this.engine.timing.timeScale = 0.5;
      Lumen.scorePopup(this, x, y - 10, 'SLOW-TIME', '#c77dff');
    }
    this.removeBody(body);
  }

  // The wide net doubles the skiff's catch width while it lasts. The
  // catch body is rebuilt at the new width: a sensor body is cheap, and
  // rebuilding it is exact where reshaping its vertices is not.
  applyNet() {
    const cfg = Lumen.Config;
    const active = this.netUntil > this.elapsed;
    this.skiff.setWide(active);
    const width = active ? cfg.skiffWidth * 2 : cfg.skiffWidth;
    const pos = { x: this.skiffBody.position.x, y: this.skiffBody.position.y };
    Matter.Composite.remove(this.engine.world, this.skiffBody);
    this.skiffBody = Matter.Bodies.rectangle(pos.x, pos.y, width, cfg.skiffHeight, {
      isStatic: true,
      isSensor: true,
      label: 'skiff',
    });
    Matter.Composite.add(this.engine.world, this.skiffBody);
  }

  // -- frame ------------------------------------------------------------

  update(time, delta) {
    const cfg = Lumen.Config;
    const dt = Math.min(delta, 50) / 1000;

    if (this.state === 'playing' && !this.paused) {
      // Steering: keys set a velocity, the mouse sets a target. Both feed
      // the same target so the skiff answers in the same frame either way.
      const left = this.keys.left.isDown || this.keys.a.isDown;
      const right = this.keys.right.isDown || this.keys.d.isDown;
      if (left) this.skiffTargetX -= cfg.skiffSpeed * dt;
      if (right) this.skiffTargetX += cfg.skiffSpeed * dt;
      this.skiffTargetX = Phaser.Math.Clamp(this.skiffTargetX, 70, cfg.width - 70);

      const currentX = this.skiffBody.position.x;
      const nextX = Phaser.Math.Linear(currentX, this.skiffTargetX, Math.min(1, dt * 18));
      Matter.Body.setPosition(this.skiffBody, { x: nextX, y: cfg.skiffY });
      this.skiff.root.setPosition(nextX, cfg.skiffY);
      this.skiff.root.setScale(1 + Math.min(0.06, Math.abs(nextX - currentX) * 0.001), 1);

      // The clock: waves advance, spawns tick, power-ups expire.
      this.elapsed += dt;
      const wave = Math.floor(this.elapsed / cfg.waveSeconds) + 1;
      if (wave !== this.wave) {
        this.wave = wave;
        const surge = wave % cfg.surgeEvery === 0;
        this.hud.setWave(wave, surge);
        if (surge) {
          this.hud.banner(`SURGE WAVE ${wave}`, 'Denser. Faster. Worth the risk.', cfg.palette.danger);
          this.sound.surge();
        } else {
          this.hud.banner(`WAVE ${wave}`, '', cfg.palette.orb);
          this.sound.wave();
        }
      }

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnFaller();
        this.spawnTimer = this.spawnInterval() * (0.85 + Math.random() * 0.3);
      }

      this.powerupTimer -= dt;
      if (this.powerupTimer <= 0) {
        this.spawnPowerup();
        this.powerupTimer = cfg.powerupEverySeconds * (0.9 + Math.random() * 0.4);
      }

      if (this.netUntil > 0 && this.elapsed >= this.netUntil) {
        this.netUntil = 0;
        this.applyNet();
      }
      if (this.slowUntil > 0 && this.elapsed >= this.slowUntil) {
        this.slowUntil = 0;
        this.engine.timing.timeScale = 1;
      }

      const effects = [];
      if (this.shield) effects.push('SHIELD READY');
      if (this.netUntil > this.elapsed) effects.push(`WIDE NET ${Math.ceil(this.netUntil - this.elapsed)}s`);
      if (this.slowUntil > this.elapsed) effects.push(`SLOW-TIME ${Math.ceil(this.slowUntil - this.elapsed)}s`);
      this.hud.setEffects(effects);

      // Step the physics world on a fixed 16.666 ms tick, never on the
      // frame's own delta: a slow frame must not tunnel a faller through
      // the floor sensor. At most four ticks a frame; any backlog beyond
      // that is dropped instead of spiralling.
      this.physicsAcc = (this.physicsAcc || 0) + delta;
      let steps = 0;
      while (this.physicsAcc >= 16.666 && steps < 4) {
        Matter.Engine.update(this.engine, 16.666);
        this.physicsAcc -= 16.666;
        steps += 1;
      }
      if (steps === 4) this.physicsAcc = 0;

      // Pin every drawn object to its body, and drop any faller that
      // somehow left the world instead of letting it fly forever.
      Matter.Composite.allBodies(this.engine.world).forEach((body) => {
        if (body.label !== 'skiff' && body.label !== 'floor') {
          if (body.position.y > cfg.height + 200 || body.position.x < -300 || body.position.x > cfg.width + 300) {
            this.removeBody(body);
            return;
          }
        }
        if (body.plugin && body.plugin.go) {
          body.plugin.go.setPosition(body.position.x, body.position.y);
          if (body.label === 'shard') body.plugin.go.setAngle(body.angle * 57.2958);
        }
      });
    }
  }
};
