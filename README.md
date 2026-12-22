# Merge the Warriors

A small 3D merge battle game for the browser. It uses three.js with plain HTML, CSS and JavaScript.
It is inspired by merge games on Poki, such as Merge Arena.

## Play

Double-click `index.html` to open it in your browser. It works directly from disk and needs no internet connection.

You can also serve the folder with any static web server:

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

- `index.html` - page, HUD markup and all game code (config, rules, three.js scene) in one module. It also contains three.js r160 (MIT license) and the grass texture, embedded as base64, so the file is self-contained and about 3 MB.
- `style.css` - HUD styles

All game code is inline in `index.html` so that the game also runs when the file is opened directly from disk. Chrome blocks separate local module files on `file://` pages.
