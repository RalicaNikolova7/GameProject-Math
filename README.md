# Plants vs Zombies – School Project

A fully browser-playable Plants vs Zombies-style game built with vanilla JavaScript (ES6+), HTML5 Canvas, and the Web Audio API. No external libraries, no image files – everything is drawn programmatically.

---

## Description

Defend your garden against waves of increasingly dangerous zombies. Place plants strategically to block and destroy the approaching horde. If a zombie reaches the left edge of the lawn, your last-resort lawnmower activates – but once it's gone, your lane is lost. Survive all 5 waves to win!

---

## How to Play

1. Open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari).
2. Click **PLAY GAME** on the main menu.
3. You start with **50 sun**. Collect yellow sun drops that fall from the sky by clicking them.
4. Select a plant from the toolbar at the bottom (or press keys **1–5**).
5. Click any green grid cell to place the selected plant.
6. Plants automatically attack zombies in their row – sit back and watch your defences work!
7. Survive all **5 waves** without losing all your lawnmowers to win.

---

## Controls

| Key / Action           | Effect                                      |
|------------------------|---------------------------------------------|
| `1` – `5`              | Select plant slot 1–5                       |
| Click grid cell        | Place selected plant                        |
| Click sun drop ☀       | Collect sun (+25 each)                      |
| Right-click grid cell  | Remove plant (no refund)                    |
| `ESC`                  | Pause game / deselect current plant         |
| `R`                    | Restart game                                |
| `M`                    | Toggle sound mute                           |
| `P`                    | Pause / resume toggle                       |
| Scroll wheel           | Zoom in / out (visual only)                 |
| Click **PLAY GAME**    | Start from main menu                        |
| Click **RESUME**       | Resume from pause screen                    |
| Click **PLAY AGAIN**   | Restart from game-over screen               |

---

## Plants

| # | Plant        | Cost | Description                                              |
|---|--------------|------|----------------------------------------------------------|
| 1 | Sunflower    |  50☀ | Produces sun every 10 s – essential for economy          |
| 2 | Peashooter   | 100☀ | Fires peas (20 dmg) every 1.5 s at zombies in its row   |
| 3 | Wallnut      |  50☀ | 400 HP blocker, no attack – slows zombies down           |
| 4 | Snow Pea     | 175☀ | Fires slowing peas (15 dmg) every 2 s; reduces speed 45%|
| 5 | Cherry Bomb  | 150☀ | Placed, explodes after 3 s dealing 180 dmg in 80 px radius|

---

## Zombies

| Type     | HP  | Speed | Special Ability                            |
|----------|-----|-------|--------------------------------------------|
| Basic    | 150 | Slow  | Brief speed boost                          |
| Runner   | 100 | Fast  | 2× speed burst for 3 s                     |
| Armored  | 300 | Slow  | 50 % damage reduction shield for 3 s       |
| Enraged  | 200 | Med   | 2× eat damage for 3 s                      |
| Conehead | 400 | Med   | Very high HP; brief speed boost            |

---

## Events Implemented (10+ required)

| #  | Event Type           | Where              | Purpose                                         |
|----|----------------------|--------------------|-------------------------------------------------|
| 1  | `keydown`            | `eventManager.js`  | Select plants 1-5, ESC pause, R restart, M mute |
| 2  | `keyup`              | `eventManager.js`  | Key release state tracking                      |
| 3  | `keypress`           | `eventManager.js`  | Legacy character input / mute shortcut          |
| 4  | `click`              | `eventManager.js`  | Place plant, collect sun, UI buttons            |
| 5  | `mousemove`          | `eventManager.js`  | Ghost plant preview on grid hover               |
| 6  | `mousedown`          | `eventManager.js`  | Mouse press state tracking                      |
| 7  | `mouseup`            | `eventManager.js`  | Mouse release state tracking                    |
| 8  | `contextmenu`        | `eventManager.js`  | Right-click removes plant (preventDefault)      |
| 9  | `wheel`              | `eventManager.js`  | Zoom in / out (preventDefault, visual only)     |
| 10 | `load`               | `eventManager.js`  | Game initialisation trigger                     |
| 11 | `resize`             | `eventManager.js`  | Responsive canvas resizing                      |
| 12 | `focus`              | `eventManager.js`  | Resume game when window gains focus             |
| 13 | `blur`               | `eventManager.js`  | Pause game when window loses focus              |
| 14 | `visibilitychange`   | `eventManager.js`  | Pause on tab switch                             |
| 15 | Custom `gameStart`   | `main.js`          | Fired when a new game begins                    |
| 15 | Custom `gameOver`    | `main.js`          | Fired on win or lose with final score           |
| 15 | Custom `levelUp`     | `main.js`          | Fired when a new wave starts                    |
| 15 | Custom `waveComplete`| `main.js`          | Fired when all zombies in a wave are defeated   |
| 15 | Custom `cherryExplode`| `player.js`       | Fired by Cherry Bomb to trigger visual explosion|
| 16 | `requestAnimationFrame` | `eventManager.js` | Main game loop (60 fps)                      |
| 17 | `setInterval`        | `SunSystem`        | Periodic sun drop spawning                      |
| 18 | `setTimeout`         | `main.js`          | Wave start delays, lawnmower activation         |

---

## FSM (Finite State Machine) Description

The **FSM** class (`js/fsm.js`) is a fully reusable, general-purpose state machine:

```
new FSM(states, transitions, initialState)
```

Every **Zombie** instance gets its own FSM with 5 states:

```
WALK  ──[PLANT_FOUND]──►  EAT_PLANT  ──[HIT]──►  STUNNED
  ▲                              │                    │
  └──[PLANT_DESTROYED]───────────┘   [STUN_EXPIRED]───┘
  ▲
  └──[ABILITY_DONE]──  SPECIAL_ABILITY  ◄──[SPECIAL_TRIGGER]──  WALK

ANY STATE  ──[health ≤ 0]──►  DEAD   (via forceState)
```

See `fsm-diagram.txt` for the full ASCII diagram and transition table.

---

## Project Structure

```
game/
├── index.html              Main HTML file (canvas, script tags, overlays)
├── README.md               This file
├── fsm-diagram.txt         ASCII FSM state diagram
├── css/
│   └── style.css           Dark/green theme, canvas centering, responsive
├── js/
│   ├── fsm.js              Reusable FSM class
│   ├── player.js           Plant classes, Projectile, SunSystem, SunDrop
│   ├── enemy.js            Zombie class with FSM, 5 zombie types
│   ├── ui.js               HUD, toolbar, overlays, ghost preview
│   ├── eventManager.js     All 18 event types, RAF game loop
│   └── main.js             Game class, Grid, Lawnmower, SoundManager, waves
└── assets/
    ├── images/             (placeholder – no external images needed)
    └── sounds/             (placeholder – sounds generated via Web Audio API)
```

---

## Technologies Used

- **HTML5 Canvas 2D API** – all game rendering (shapes, gradients, shadows, arcs)
- **Web Audio API** – programmatically generated sound effects (no audio files)
- **ES6+ JavaScript** – classes, arrow functions, const/let, destructuring, template literals
- **CSS Custom Properties** – consistent dark/green theme
- **CSS Animations** – loading bar, pulse effects
- **requestAnimationFrame** – smooth 60 fps game loop
- **Custom Events** – game lifecycle events dispatched on `window`
- **Finite State Machine** – reusable FSM driving all zombie AI

---

## GitHub Pages Deployment

To host this game on GitHub Pages:

1. Push the entire `game/` folder to a GitHub repository (or push from the repo root if `game/` is the project root).
2. Go to **Settings → Pages** in the repository.
3. Under **Source**, choose the branch (e.g. `main`) and set the folder to `/` (root) or `/game` if it is a subdirectory.
4. Click **Save**. After a minute, the game will be live at:
   `https://<your-username>.github.io/<repository-name>/`

> No build step required – the game is pure static HTML/CSS/JS.

---

*Created as an 11th grade school project – demonstrating FSM, OOP, Canvas rendering, and browser event handling.*
