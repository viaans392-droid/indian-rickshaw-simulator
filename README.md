# Indian Rickshaw Simulator

A 3D HTML5/Three.js cycle rickshaw driving simulator set on bustling Indian city streets. Pick up passengers, haggle over fares, dodge traffic and potholes, use Nitro boosts, switch between 4 camera views (including Driver POV), and ride through 6 dynamic weather modes.

## Run Locally

Requires **Node.js** (no `npm install` needed — zero external dependencies):

```bash
node server.js
```

Then open **http://127.0.0.1:3456** in your browser.

## Controls

### Desktop (Keyboard)
- **W / ↑** — Pedal Forward
- **S / ↓** — Reverse
- **A / D** or **← / →** — Steer
- **Space** — Brake
- **Shift** — Nitro Boost
- **E** — Pick Up / Bargain / Drop Off Passenger
- **H** — Ring Bell
- **V** — Switch Camera View (Chase / Driver POV / Close / High)
- **R** — Cycle Weather
- **1** — Upgrade Speed (₹150)
- **2** — Upgrade Armor (₹150)
- **3** — Repair Rickshaw (₹30)
- **P** — Pause
- **M** — Mute / Unmute Audio

### Mobile (Touch)
- **Directional Pad (▲ ▼ ◀ ▶)** — Pedal, Reverse, and Steer
- **💬** — Ask / Pick Up / Drop Off Passenger
- **⚡** — Nitro Boost
- **🔔** — Ring Bell
- **🔧** — Repair Rickshaw (₹30)

## Project Structure

- `index.html` — Game UI, HUD, and CrazyGames SDK v3 loader
- `styles.css` — Responsive desktop & mobile styling
- `js/` — Core game loop (`game.js`), rickshaw model (`ambassador.js`), procedural city (`city.js`), pedestrians (`pedestrians.js`), and Web Audio (`audio.js`)
- `vendor/three.module.min.js` — Bundled Three.js library
- `covers/` — Storefront cover images (16:9, 2:3, 1:1) & screenshots
- `videos/` — Silent 16:9 and 2:3 gameplay preview videos
- `server.js` — Zero-dependency local HTTP server for running the game
