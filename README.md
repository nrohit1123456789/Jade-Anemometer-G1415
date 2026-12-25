# G1415: Jade Anemometer

A 2D HTML5 Canvas game set in an ancient imperial terrace garden. **Phase 5 - Jade Anemometer** adds the functional jade-tablet anemometer with wind-driven four-cup rotors, engraved 0°–90° direction dials and compass vanes, building on the Phase 4 player system, Phase 3 main menu and Phase 2 imperial terrace garden.

## Project Structure

```text
.
├── index.html          # Canvas, HUD, title screen and pause overlay
├── css/
│   └── style.css       # Responsive jade-and-gold layout and UI styling
├── js/
│   ├── config.js       # Logical viewport, palette, states, levels and tuning values
│   ├── audio.js        # Web Audio API UI chimes and persisted sound preference
│   ├── canvas.js       # HiDPI canvas sizing and letterboxed scaling
│   ├── renderer.js     # Layered 2D garden, jade-tablet anemometers and indicators
│   ├── player.js       # Tower selection, calibration, player states and input
│   ├── game.js         # State machine, animation loop, parallax and environment state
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

## Main Menu & Controls

| Input | Action |
| :--- | :--- |
| **Play** / `Enter` / `Space` | Start the selected stage |
| **Instructions** | Open the field guide (objectives, controls, gauge states) |
| **Level Selection** | Choose one of five stages, then play it or return |
| **Sound** / `M` | Toggle synthesized UI audio (persisted in `localStorage`) |
| **Exit** | Confirm and leave the session; re-enter from the farewell screen |
| `P` / `Esc` | Pause, resume, or close an open menu dialog |

### Tower Controls & Jade Anemometer

Each tower carries a jade-tablet anemometer: an engraved N→E 0°–90° dial, a compass direction vane that turns immediately with player input, a live wind gauge needle, and four concave jade cups whose spin rate scales with the measured wind speed.

| Input | Action |
| :--- | :--- |
| **Click / tap tower** | Select a tower and begin vertical drag adjustment |
| **Drag vertically / mouse wheel** | Smoothly turn the selected rotor (0°–90°) |
| `W` / `↑`, `S` / `↓` | Cycle between towers |
| `A` / `←`, `D` / `→` | Adjust rotor angle by 5° (hold `Shift` for 1°) |
| **− / + buttons** | Adjust the selected rotor by 5° |
| `Space` / **Confirm** | Lock in a calibrated tower (green gauge) |
| `R` | Restart the current stage |

## Environment & Scaling

- Zero external dependencies; runs directly from `file://` or a static web server.
- Fixed `1280 × 720` logical canvas scaled uniformly to any viewport with `devicePixelRatio` support and centered letterboxing; pointer coordinates map back to logical space for subtle parallax.
- Consistent 2D flat-shaded vector style: layered mountain ridges, drifting clouds and mist, jade moon and stars, distant pagodas and bamboo, carved stone terraces with balustrades and stairs, jade obelisks, warm lanterns, lotus ponds, floating motes, and three ornamental calibration towers.
- Responsive HUD, overlays and typography for desktop, tablet and mobile screens.
