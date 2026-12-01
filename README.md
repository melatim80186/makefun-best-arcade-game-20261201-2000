[![make.fun competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/melatim80186/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/melatim80186/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Lumen Harvest

An original neon arcade catch game, built for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

You pilot a small salvage skiff along the bottom of a deep-space field. Glowing light orbs drift down from above — catch them to score and build a combo multiplier. Dark void shards fall too, and one touch costs a hull. Waves get faster and denser as the wave number climbs, and every fifth wave is a surge round. Power-ups drift down: a shield that forgives one hit, a wide net that doubles your catch area, and a slow-time field that bends the fall. Three hulls, then the run ends.

## How to play

- **Steer:** arrow keys / A,D, or move the mouse.
- **Start / restart:** click, Space, or R.
- **Pause:** P. **Mute:** M.
- Catch cyan orbs for 10 points, gold orbs for 30. Catches in a row build a combo — every four in a row raises the points multiplier, up to ×5. A missed orb or a shard hit breaks the combo.
- A shard hit costs one hull. Three hulls lost ends the run and shows the final score and the best wave reached.

## How to run it

The game is plain static files — no build step, no network request.

```sh
# Serve the game folder with any static server, then open it in desktop Chrome:
npx serve game
# or
python3 -m http.server --directory game 8080
```

Open `http://localhost:8080` and play. Everything the game loads lives under `game/` (Phaser 4.2.1 and matter-js 0.20.0 are vendored under `game/vendor/`); all art is drawn in code and all sounds are synthesized with the Web Audio API.

## Layout

- `game/` — the playable game: `index.html` plus `src/` (one file per job: config, audio, background, entities, HUD, scene, boot).
- `screenshots/` — real renders of the game running in desktop Chrome.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged).
- `vendor/makefun-game.ts` — the kit's dossier helper, unchanged.

## License

MIT — see [LICENSE](LICENSE).
