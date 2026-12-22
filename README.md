# Kingdom Merge Arena

A single-page 3D merge and auto-battler game for the browser, inspired by Merge Arena on Poki.
It is built with plain HTML, CSS and JavaScript, and three.js (r160) for the low-poly 3D look.

## Play

Double-click `index.html` to open it in a browser. The file is self-contained (about 3.5 MB): the game code,
three.js and the textures are embedded, so it works from disk and without internet.

You can also serve the folder:

```
python -m http.server 8000
```

Then open http://127.0.0.1:8000/

## How to play

- **Buy Unit** (25 gold, +10 gold each time) places a random level 1 unit on a free unlocked tile: Footman 45%, Archer 30%, Mage 15%, Giant 10%.
- **Drag** a unit onto an identical unit (same type and level) to merge into level + 1 (max level 8).
- Drag onto an empty unlocked tile to move, onto a different unit to swap, onto the trash can to remove it.
- Dropping outside the grid or on a locked tile snaps the unit back.
- **Click a locked tile** to unlock it with gold (50, 75, 100, ...).
- **FIGHT** starts the wave: your army fights the red enemy army automatically. Win to get gold, XP and move to the next wave. Every 3rd wave also gives a PvP Key.
- **PvP Arena** uses 1 key for a stronger fight with bonus gold and XP (does not change your wave).
- If you lose, your formation is restored, you get 25% of the wave gold, and you can merge and retry.
- Progress is saved in the browser (localStorage).

Units: Footman (melee), Archer (ranged), Mage (ranged splash), Giant (tank, melee splash).
Stats scale with level: HP x2.15 and ATK x2.05 per level.

## Rules added where the spec had no numbers

- Wave gold: 50 x 1.20^(wave-1). Wave XP: 25 x 1.12^(wave-1). PvP gold: 90 x 1.20^(wave-1), XP: 30 x 1.12^(wave-1).
- Player level: needs 100 + 60 x (level-1) XP per level. Each level up gives 25 x level gold.
- Enemy waves: up to 9 units, enemy level goes up by 1 every 8 waves, enemy types widen as waves go on.

## Files

- `index.html` - the whole game: page, styles, game code, three.js r160 (MIT) and textures (base64)
