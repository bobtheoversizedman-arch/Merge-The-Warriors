# Merge the Warriors

A small 3D merge battle game for the browser. It uses three.js with plain HTML, CSS and JavaScript.
It is inspired by merge games on Poki, such as Merge Arena.

## Play

Open `index.html` in a modern browser, or serve the folder with any static web server:

```
python -m http.server 8000
```

Then open http://127.0.0.1:8000/

## How to play

- Click **Recruit Squire** to buy a level 1 warrior. The cost goes up by 4 gold each time.
- Drag a warrior onto an identical warrior to merge them into a stronger one.
- Drag onto an empty pad to move a warrior. Drag onto a different warrior to swap them.
- Click **Start Battle** to fight the wave. Each win gives gold and opens the next wave.
- Every 5th wave has a boss (Warlord).
- If you lose, all your warriors come back with full health. Merge more to get stronger.
- Progress is saved in the browser (localStorage).

Warrior levels: Squire, Knight, Mage (ranged), Paladin, Dragon Knight.

## Files

- `index.html` - page and HUD markup
- `style.css` - HUD styles
- `js/config.js` - unit, enemy and wave balance data
- `js/game.js` - game rules and save/load (no rendering)
- `js/main.js` - three.js scene, models, drag and drop and battle logic
