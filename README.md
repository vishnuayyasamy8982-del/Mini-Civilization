# Mini Civilization

**Project ID:** G0083  
A 2D strategy and settlement-building game built with HTML5 Canvas, CSS, and modular JavaScript.

## Features

- **5 Playable Levels:**
  1. **Level 1: First Settlement** (`16x10`, 300s) — Establish your Town Hall, build 1 House & 1 Farm.
  2. **Level 2: Expanding Civilization** (`18x11`, 360s) — Dual targets (2 Houses, 2 Farms) with moving hazards.
  3. **Level 3: The Growing Kingdom** (`20x12`, 420s) — Larger map, Storage & Research Centre objectives.
  4. **Level 4: Age of Technology** (`22x13`, 480s) — Advanced terrain, building upgrades, and dynamic obstacles.
  5. **Level 5: The Ultimate Civilization** (`24x14`, 540s) — Largest map, Stage 2 tech requirement, and full civilization objectives.
- **Two Technology Stages:**
  - **Stage 1 — Basic Civilization:** Unlocks Small Houses, Farms, Storage, and Workshops.
  - **Stage 2 — Advanced Civilization:** Unlocks Research Centres, `1.5x` resource production, and Town Hall upgrades.
- **Resource & Population Management:** Wood, Stone, Food, Gold, housing capacity, food consumption, and worker availability.
- **Dynamic Obstacles & Hazards:** Patrolling storms, rockslides, raiders, danger zones, and Town Hall repair mechanics.
- **Desktop & Mobile Ready:** Responsive HiDPI canvas, touch-friendly scrollable HUD, and Web Audio API sound effects & music.

## Controls

- **Move Worker:** `WASD` or `Arrow Keys`, or click/tap any walkable tile.
- **Gather Resources:** Move near a Forest (Wood), Mountain (Stone), or Berry patch (Food) and press `E` or tap **Gather (E)**.
- **Camera:** Drag to pan; Mouse Wheel or `+` / `-` to zoom.
- **Build:** Select a building from the bottom bar and click/tap a valid green/buildable tile.
- **Pause:** `Space` or **Pause** button.

## Running Locally & Deployment

Serve the project directory with any static HTTP server (required for ES modules):

```bash
npx serve .
# or
python -m http.server 8080
```

Then open `http://localhost:8080` in a desktop or mobile browser. Any static host (GitHub Pages, Netlify, Vercel) can deploy this repository directly.
