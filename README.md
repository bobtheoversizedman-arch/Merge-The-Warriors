# Kingdom Merge Arena: Tactician Edition

A single-page 3D merge, tactics and physics auto-battler for the browser, inspired by Merge Arena on Poki.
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

### Preparation phase (magnetic snap grid)

- **Buy Unit** (25 gold, +10 gold each time) places a random level 1 unit on a free unlocked tile:
  Footman 35%, Archer 25%, Mage 15%, Cleric 15%, Giant 10%.
- **Drag** a unit: it lifts up and grows. The tile below the pointer glows lime when the drop is valid.
  - Empty unlocked tile: move.
  - Same type and same level: merge into level + 1 (max level 10). Stats: HP x2.12 and ATK x2.04 per level.
  - Different unit or different level: swap.
  - Crimson trash can: delete the unit.
  - Locked tile or outside the grid: the unit snaps back in 200 ms.
- **Click a locked tile** or press **ADD SLOT** to unlock a tile (60 gold, x1.35 per extra tile, up to 20 tiles).
- **FIGHT** starts the wave. Your army fights the red enemy army automatically.
- If you lose, your formation is restored and you get 25% of the wave gold, so you can always retry.
- Progress is saved in the browser (localStorage).

### Grid synergies (cyan links and badges in preparation)

- **Phalanx Wall:** 2+ horizontally adjacent Footmen or Giants get +20% damage reduction and +40% knockback resistance.
- **Arcane Volley:** a Mage directly behind an Archer (same column) gives that Archer +25% magic damage on arrows and a small burn splash.
- **Sanctuary Aura:** units orthogonally next to a Cleric start combat with a regenerating golden shield of 15% max HP.

### Units

Footman (melee), Archer (ranged), Mage (ranged splash), Giant (heavy melee cleave, mass 3.2), Cleric (heals the lowest-HP ally and grants brief knockback resistance).

### Combat phase (inertia physics)

- Units have mass. Hits, cleaves, explosions and spells push units with impulses (`ImpulseForce / mass`) and ground friction
  brings them to rest: 0.85 on stone, 0.95 on ice. Units also collide as circles and pass momentum to each other.
- **Commander Mana** (0-100, +12 per second) powers 3 spells:
  - **Meteor Strike (45):** tap the floor. After a 0.6 s warning ring, heavy AoE damage and a radial blast.
  - **War Horn (35):** instant. 4 s of +45% attack speed, +30% move speed and golden weapons for all allies.
  - **Frost Nova (40):** tap the floor. Freezes enemies in a 2.5 tile radius for 2.5 s (icy cyan, almost no friction).

### Biomes, bosses and relics

- **Waves 1-5 Sunlit Stone Courtyard**, **waves 6-10 Frostpeak Citadel** (ice ground), **wave 11+ Obsidian Caldera**
  (purple rune tiles give +35% ATK to units standing on them).
- **Every 5th wave** a colossal boss appears (Iron Juggernaut, Frost Lich, Magma Behemoth) with a top boss HP bar and
  a telegraphed red ground slam every 6 seconds.
- After beating a boss wave you pick 1 of 3 **Kingdom Relics**: Vampiric Steel, Heavy Impact, Double Recruit,
  Arcane Overload, Golden Spoils.
- **Treasury:** generates +2 gold per second (upgradeable up to 4 more levels). Click to collect.
- **PvP Arena** (1 key): fight a named rival commander for bonus gold and a relic chest. Keys come from every 3rd wave win.

## Rules added where the spec had no numbers

- Wave gold: 55 x 1.20^(wave-1). Wave XP: 25 x 1.12^(wave-1). PvP gold: 90 x 1.20^(wave-1), XP: 30 x 1.12^(wave-1).
- Player level: needs 100 + 60 x (level-1) XP per level. Each level up gives 25 x level gold.
- Enemy waves: 2 + 0.45 x wave units (max 9), enemy level goes up by 1 every 8 waves, enemy types widen after wave 5.
- Boss stats: HP 680 x 2.0^(boss number - 1), ATK 40 x 1.8^(boss number - 1), mass 6.0.
- Meteor damage: 70 x 1.15^(wave-1). Spell radii: Meteor 2.2 tiles, Frost Nova 2.5 tiles, boss slam 2.4 tiles.
- Treasury: cap 40 + 20 per level, upgrade costs 100, 170, 290, 490 gold. Golden Spoils multiplies wave gold and Treasury ticks by 1.3.
- PvP chest: a random relic you do not own yet, or +150 gold if you own all 5.

## Files

- `index.html` - the whole game: page, styles, game code, three.js r160 (MIT) and textures (base64)
