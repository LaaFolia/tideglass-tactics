# tideglass-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/LaaFolia/tideglass-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/LaaFolia/tideglass-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Tideglass Tactics** is a turn-based squad tactics game on a flooding glass reef: command four tidewardens — Mara the Warden (guards adjacent allies), Juno the Lancer (reach-2 lance), Sable the Tidecaller (range-3 bolts and ally healing), and Pip the Skirmisher (dashes after attacking) — across three escalating battles on a visible 10×7 grid. Every turn shows blue move-range tiles with terrain costs, red dashed rings on attackable enemies, a turn-order strip, health bars, floating damage numbers and a combat log. Terrain is the game: high glass grants +2 damage and +1 ranged range, reef cover reduces damage taken, crystal spires block movement, tide shrines heal — and the signature **Tide Surge** floods the shallow pools every third round, damaging anyone caught standing in them, so positioning against the clock matters as much as positioning against the enemy. Flanking a foe next to an ally deals +3 chain damage. Enemy AI advances, focuses wounded heroes, seeks cover and flees the coming surge. All art is drawn on canvas and all sound is synthesized with WebAudio — no libraries, no network requests, runs offline from static files. Controls: click a hero, click a blue tile to move, click a red-ringed enemy to attack (Sable clicks a wounded ally to heal); keys 1–4/Tab select, WASD/arrows move the cursor, Enter confirms, E ends the turn, H help, M mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
# dossier build: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=makefun&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
