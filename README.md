# G1415: Jade Anemometer

A 2D HTML5 Canvas game set in an ancient imperial terrace garden. Calibrate jade-tablet anemometers by turning rotors to match wind-speed targets across five stages, while handling spotlight shadows and cracking counterweights.

**Phase 24 - Final Game Release** finalizes the complete playable game: all five levels, win/lose conditions, tutorial/instructions, HUD, responsive UI, and browser-ready static source files.

## Project Structure

```text
.
├── index.html          # Canvas, HUD, overlays (menu/tutorial/instructions/win/lose/pause)
├── css/
│   └── style.css       # Responsive jade-and-gold layout and UI styling
├── js/
│   ├── config.js       # Logical viewport, palette, states, levels and tuning values
│   ├── wind.js         # Wind-speed calculation, tower configurations and gauge status
│   ├── puzzle.js       # Canonical puzzle model: readings, objectives, turn hints, stage validation
│   ├── audio.js        # Web Audio API UI chimes and persisted sound preference
│   ├── canvas.js       # HiDPI canvas sizing and letterboxed scaling
│   ├── renderer.js     # Layered 2D garden, jade-tablet anemometers and indicators
│   ├── player.js       # Tower selection, calibration, player states and input
│   ├── hazards.js      # Cracking counterweight warnings, falling physics and collision detection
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
| **Tutorial** | Open the step-by-step tutorial (mechanics, hazards, win/lose, controls) |
| **Level Selection** | Choose one of five stages, then play it or return |
| **Sound** / `M` | Toggle synthesized UI audio (persisted in `localStorage`) |
| **Exit** | Confirm and leave the session; re-enter from the farewell screen |
| `P` / `Esc` | Pause, resume, or close an open menu dialog |

### Tower Controls & Jade Anemometer

Each tower carries its own individual jade-tablet anemometer assembly (roman seal I–VI, distinct jade accent, rotor radius and mast height, unique spin phase, plus a numbered selection badge): an engraved N→E 0°–90° dial, a compass direction vane that turns immediately with player input, a live wind gauge needle, and four concave jade cups whose spin rate scales with the measured wind speed.

Wind speed (knots) is computed deterministically from the tower's configuration and rotor angle: `ambient = baseWind × stageWind × exposure`, plus `(angle − 45°) × sensitivity × incidence`. The sensitivity is scaled (`JA.Wind.fitScale`) so every tower's 0°–90° curve stays strictly increasing and strictly inside the 0–100 kt gauge; no reading plateaus flat at a clamp bound. Turning a rotor immediately updates the tower's numeric gauge (`live / target kt`), the green ±1.5 kt target band, the top HUD wind reading, the control bar's signed delta, the selection plaque and cup spin speed.

A 0°–90° angle indicator track in the control bar and on the canvas selection plaque tracks the current rotor position, while a brief color-matched ring flare around the rotor confirms every adjustment.

### Stage 1 — Garden Introduction (Tutorial)

Stage 1 is a single-screen puzzle with two symmetric anemometer nodes (West at 15°, East at 75°) sharing one **35 kt** target. A color-coded balance bridge between the rotors shows both live readings and their difference, turning jade when the gauges are equalized. A four-step tutorial coach guides players through selecting a node, turning the rotor, matching both gauges to the shared reading, and confirming both nodes; it can be hidden or restored at any time.

**Completion:** a stage is won only when every required gauge is green and locked in; in Stage 1 the two readings must also be equalized within the green tolerance. Partial progress is reported after each confirmation (`1 / 2 balanced`). Winning unlocks a success screen with the final gauge readings and **Next Stage**, **Restart Stage** and **Main Menu** buttons (`Enter` advances, `R` restarts, `Esc` returns to the menu), accompanied by a synthesized victory chord.

### Advanced Stages — Rotating Spotlight

From Stage 2 onward, a hanging searchlight sweeps across the terrace (faster in later stages). A shadow veil hides everything outside its golden cone, including each tower's anemometer and gauge; shadowed towers show only a subtle dashed silhouette and an `IN SHADOW` marker, and their roster indicator and HUD gauge reading are masked. Their wind speed, rotor spin, angle adjustments and calibration still run normally, and they can be selected and confirmed while obscured. A `Light: In beam / In shadow` pill in the HUD reflects the selected node's status; the beam freezes while paused and disappears on the menu, Stage 1 and the victory screen.

### Stage 2+ — Cracking Stone Counterweights

Hazard tier 2 introduces hanging stone counterweights above uncalibrated towers (every tower in stages 2 and up). Only one stone cracks at a time: hairline fractures spread, the block trembles, a countdown ring and warning badge pierce the spotlight shadow, and a HUD banner shows the threatened node with a progress bar. Selecting that node **braces** it and automatically deflects the falling stone with a jade flash. An unbraced hit is detected by falling-block AABB vs. rotor-circle collision and jolts the rotor 12° (capped/bounced at 0°/90°), forcing realignment; already-calibrated towers are immune.

Fairness rules: a 2.8 s telegraph plus ~0.5 s fall (2.4 s on Stage 4 and later), one active drop at a time, a recovery cooldown (2.8 s, 2.4 s on Stage 4+), lane clearance from neighbouring towers, no hazard in Stage 1, and pause freezes warning and fall timers.

From Stage 4 onward the searchlight beam is narrower (half-angle 0.34 instead of 0.44), so more towers fall outside the beam and are obscured.

### Stage 2 — Terrace Equilibrium (Advanced Multi-Node Puzzle)

Stage 2 combines all three systems on three symmetric towers: **West Terrace** (10°), **Jade Terrace** (80°) and **East Terrace** (15°) start well apart (30.6, 79.3 and 22.8 kt) and must all be equalized to one shared **52 kt** target (5°-grid solutions 35°, 50° and 60°). A top equalization plaque shows the shared target, per-node readings for illuminated towers and the live spread; readings and spread are masked whenever any tower is in shadow so the spotlight still governs visibility. Completion requires all three gauges green, confirmed and within a 3.0 kt spread, while the sweeping beam and three cracking counterweights keep pressure on the player.

### Stage 3 — Terrace Convergence (Larger Multi-Node Puzzle)

Stage 3 scales the equalization puzzle up to four symmetric towers on the larger terrace layout (TOWER_SLOTS[4]): **West Pavilion** (35°), **Jade Terrace** (70°), **Imperial Spire** (25°) and **Lotus Watch** (80°). One shared **52 kt** target is required; each node has a 5°-grid solution (55°, 45°, 50° and 60°), and the equalization plaque now shows four node chips. Completion requires all four gauges green, confirmed and within the 3.0 kt spread, while the sweeping beam and four cracking counterweights keep pressure on the player.

### Stage 4 — Imperial Wind Challenge (Five-Node Independent Puzzle)

Stage 4 keeps five independent-target towers on the wider terrace layout (TOWER_SLOTS[5]). Each tower carries its own exact target (5°-grid snapped), so there is no shared equalization requirement; the narrower searchlight beam (half-angle 0.34) obscures more towers, and the counterweight telegraph is tighter (2.4 s warning). Completion requires every tower's gauge green and confirmed, while the spotlight and counterweights keep pressure on the player.

### Stage 5 — Master Convergence (Final Multi-Node Puzzle)

Stage 5 scales the equalization puzzle up to six symmetric towers on the full terrace layout (TOWER_SLOTS[6]): **West Pavilion** (20°), **Jade Terrace** (70°), **Imperial Spire** (15°), **Lotus Watch** (65°), **Cloud Gate** (5°) and **East Pavilion** (85°). One shared **52 kt** target is required; each node has a unique 5°-grid solution (55°, 45°, 40°, 30°, 25° and 10°) with a combined spread of about 2.0 kt (within the 3.0 kt bound), and the equalization plaque shows six node chips. Completion requires all six gauges green, confirmed and within the 3.0 kt spread, while the sweeping beam and six cracking counterweights keep pressure on the player.

| Input | Action |
| :--- | :--- |
| **Click / tap tower** | Select a tower and begin vertical drag adjustment |
| **Tower roster buttons** | Jump directly to any tower; dots show its live gauge state |
| `1`–`6`, `Home` / `End` | Select a tower directly or jump to the first / last tower |
| `W` / `↑`, `S` / `↓`, `Tab` | Cycle between towers (`Shift+Tab` cycles backward) |
| **Drag vertically / mouse wheel** | Smoothly turn the selected rotor (0°–90°); `Shift` or Fine mode slows drag |
| `A` / `←`, `D` / `→` | Step by 5°, then hold for smooth continuous rotation (hold `Shift` for 1°) |
| **− 5° / + 5° buttons** | Click for a 5° step, or press and hold for smooth continuous rotation |
| **Standard 5° / Fine 1°** | Toggle between 5° and 1° steps for keys, buttons, wheel and drag |
| `Space` / **Confirm** | Lock in a calibrated tower (green gauge), with a turn hint if it is not yet aligned |
| `R` | Restart the current stage |

### Advanced Puzzle Logic (Phase 14)

All consumers (HUD, roster, selection plaques, balance bridges, equalization plaque, tutorial logic and the counterweight system) read wind data through the canonical `JA.Puzzle` model, and the game refreshes every tower's cached reading plus spotlight visibility each update (`Game.syncTowers()`), re-syncing the HUD whenever any reading, angle, calibration or shadow state changes.

- **Accurate readings:** each tower has a strictly increasing, non-saturating wind curve across 0°–90°, so every grid angle produces a distinct, real reading. Stage targets are snapped onto the 5° grid so each stage has at least one green-band grid angle per tower; `JA.Puzzle.validateStage()` checks monotonicity, non-saturation, green grid solutions and red starting angles.
- **Turn hints:** confirming an unaligned node explains the exact rotor turn to reach its green band (e.g. “turn rotor up about 25° to 35 kt”); while a node is hidden by the searchlight the hint is replaced by “the searchlight hides this reading.”
- **Spread guard:** equalization stages reject a node that would push the shared spread past 3.0 kt (`JA.Puzzle.canCalibrate`), so the player must bring all nodes close together.
- **Calibration invariant:** a calibrated node that ever leaves the green band is automatically returned to uncalibrated, so a win always corresponds to all-green, equalized, confirmed nodes. An unbraced counterweight jolt drops any pending rotate input so it cannot fight the knock.

## Win & Lose Conditions

- **Win a stage:** calibrate every required anemometer so its gauge is in the green band (within ±1.5 kt of target) and confirm it. Equalization stages (1, 2, 3, 5) also require all towers to share the target within the allowed spread (3.0 kt max spread). Stage 4 uses independent per-tower targets.
- **Lose a stage:** 
  - **Time runs out** (all stages): Stage 1 = 120s, Stage 2 = 150s, Stage 3 = 180s, Stage 4 = 180s, Stage 5 = 210s.
  - **Too many counterweight hits** (Stages 2–5): 3 unbraced stone hits fail the stage. Select the threatened tower before impact to brace/deflect it.
- **End screens:** Victory screen offers Next Stage / Restart Stage / Main Menu. Failure screen offers Retry Stage / Main Menu.

## Environment & Scaling

- Zero external dependencies; runs directly from `file://` or a static web server.
- Fixed `1280 × 720` logical canvas scaled uniformly to any viewport with `devicePixelRatio` support and centered letterboxing; pointer coordinates map back to logical space for subtle parallax.
- Consistent 2D flat-shaded vector style: layered mountain ridges, drifting clouds and mist, jade moon and stars, distant pagodas and bamboo, carved stone terraces with balustrades and stairs, jade obelisks, warm lanterns, lotus ponds, floating motes, and three ornamental calibration towers.
- Responsive HUD, overlays and typography for desktop, tablet and mobile screens.
