# G1415: Jade Anemometer

A 2D HTML5 Canvas game set in an ancient imperial terrace garden. This repository currently contains **Phase 1 - Project Setup**: the project scaffold, responsive full-viewport canvas, jade-and-gold title screen, HUD shell, pause overlay, and ambient animated terrace scene.

## Project Structure

```text
.
├── index.html          # Canvas, HUD, title screen and pause overlay
├── css/
│   └── style.css       # Responsive jade-and-gold layout and UI styling
├── js/
│   ├── config.js       # Logical viewport, palette, states and tuning values
│   ├── canvas.js       # HiDPI canvas sizing and letterboxed scaling
│   ├── renderer.js     # Procedural terrace, mountains, wind and anemometer art
│   ├── game.js         # State machine, animation loop and ambient simulation
│   └── main.js         # Bootstrap and UI/game state synchronization
├── assets/
│   └── README.md       # Asset policy (all visuals are generated in code)
└── README.md
```

## Running Locally

Open `index.html` in any modern browser, or serve the folder with a static server:

```bash
python -m http.server 8145
```

Then visit `http://localhost:8145`.

## Controls (Phase 1)

| Input | Action |
| :--- | :--- |
| **Begin Calibration** button / `Enter` / `Space` | Start from the title screen |
| `P` / `Esc` / pause button | Pause or resume |
| **Main Menu** button | Return to the initial game screen |

## Phase 1 Scope

- Zero external dependencies; runs directly from `file://` or a static web server.
- Fixed `1280 × 720` logical canvas scaled cleanly to any viewport with `devicePixelRatio` support.
- Responsive HUD, overlays and typography for desktop, tablet and mobile screens.
- Procedural mountain/terrace background, drifting wind streaks and a rotating jade anemometer.
