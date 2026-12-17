# Mini Civilization

**Project ID:** G0083  
A 2D strategy and settlement-building game built with HTML5 Canvas, CSS, and modular JavaScript.

## Folder Structure

```
Mini-Civilization/
├── assets/          # Sprites, icons, and audio assets
├── css/
│   ├── main.css     # Core layout and canvas styling
│   └── ui.css       # HUD, overlays, and responsive UI styling
├── js/
│   ├── assets.js    # Reusable asset loader and cache
│   ├── config.js    # Global game configuration and constants
│   ├── levels.js    # Level definitions and manager (5 levels)
│   ├── main.js      # Application entry point and render loop
│   ├── resources.js # Settlement resource and population manager
│   └── state.js     # Game state management
├── index.html       # Main HTML5 entry page
└── README.md        # Project documentation
```

## Running Locally

Serve the project directory with any static HTTP server (required for ES modules):

```bash
npx serve .
# or
python -m http.server 8080
```

Then open `http://localhost:8080` in a desktop or mobile browser.
