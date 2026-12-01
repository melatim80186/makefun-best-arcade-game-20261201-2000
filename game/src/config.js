// Lumen Harvest — tuning, dimensions and palette.
// One place holds every number the game balances on, so a review round
// can retune the feel without touching the scene or the entities.
window.Lumen = window.Lumen || {};

Lumen.Config = {
  // Logical playfield. The page scales it to fit the browser window.
  width: 1280,
  height: 720,

  // The salvage skiff lives near the bottom and slides left and right.
  skiffY: 648,
  skiffWidth: 116,
  skiffHeight: 26,
  skiffSpeed: 780,

  // A run starts with three hulls.
  lives: 3,

  // A wave lasts this long; the wave number climbs with the clock.
  waveSeconds: 20,

  // Orb spawn pacing: the gap shrinks as waves climb, never below the floor.
  orbBaseInterval: 1.05,
  orbIntervalPerWave: 0.055,
  orbMinInterval: 0.34,

  // Chance a spawn is a void shard instead of an orb.
  shardBaseChance: 0.1,
  shardChancePerWave: 0.02,
  shardMaxChance: 0.34,

  // Fall speed in pixels per second, rising with the wave number.
  fallBase: 150,
  fallPerWave: 14,

  // Every fifth wave is a surge: denser spawns, faster falls.
  surgeEvery: 5,
  surgeFall: 1.35,
  surgeSpawn: 0.55,

  // A power-up drifts down about this often.
  powerupEverySeconds: 13,

  // Scoring: an orb pays 10 times the combo multiplier. The multiplier
  // grows one step per four catches in a row, capped at five.
  orbPoints: 10,
  goldOrbPoints: 30,
  goldOrbChance: 0.08,
  comboStep: 4,
  comboMaxMult: 5,

  // Power-up durations in seconds.
  shieldSeconds: 0, // a shield forgives one hit, it has no timer
  netSeconds: 10,
  slowSeconds: 6,

  palette: {
    spaceTop: 0x0b0b30,
    spaceBottom: 0x02020a,
    orb: 0x59f7ff,
    orbCore: 0xeafcff,
    gold: 0xffd166,
    goldCore: 0xfff6d8,
    shard: 0xff4d6d,
    shardCore: 0x5c0a18,
    shield: 0x4d9fff,
    net: 0x59ff8a,
    slow: 0xc77dff,
    skiff: 0x8affff,
    skiffHull: 0x1d4e5f,
    text: '#eafcff',
    textDim: '#9db8d6',
    danger: '#ff4d6d',
  },
};
