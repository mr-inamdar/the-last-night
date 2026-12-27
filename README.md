# The Last Light: Rise of the Frozen Monsters

> **Round 2 Submission — Festival-Based Game Development Challenge**  
> **Organizer:** Team Unstop Igniters Club, SRM University-AP  
> **Date:** 27th December 2026 (12-Hour Solo Challenge)  
> **Festival Theme:** Christmas & Winter Solstice — *Restoring Warmth, Hope, and Light*

[![Built with Phaser 3](https://img.shields.io/badge/Engine-Phaser%203.88.2-blue?style=flat-square)](https://phaser.io/)
[![Built with Vite](https://img.shields.io/badge/Bundler-Vite%206.2.0-646CFF?style=flat-square)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-gold?style=flat-square)](./LICENSE)

---

## Live Playable Link

- **Deployed Game:** *(Add your live GitHub Pages / Vercel / Netlify URL here before final submission)*
- **GitHub Repository:** *(Add your public GitHub repository URL here)*

---

## 1. Project Overview & Objectives

**The Last Light: Rise of the Frozen Monsters** is a 2D/2.5D action-adventure browser game built with **Phaser 3** and **Vite**. Set in a corrupted, ice-locked North Pole village on Christmas Eve, players control **Santa Claus** alongside two AI-controlled companions—**Oggy** and **Jack**—on a mission to defeat three mutated Frozen Monsters, purify the corrupted Christmas Stars, and bring colour, warmth, and gifts back to the world.

### Objectives
- Deliver a **complete, immediately playable** festival-themed game in the browser with zero external runtime dependencies.
- Blend **action combat, environmental restoration, and narrative cinematics** into a cohesive holiday experience.
- Support both **Desktop (Keyboard + Mouse)** and **Mobile/Touch (Virtual Joystick + On-Screen Buttons)** seamlessly.
- Showcase clean modular architecture, procedural 3D-shaded vector/canvas art, WebGL glow/bloom effects, and synthesized Web Audio.

---

## 2. Festival Theme & Concept

### Why Christmas?
Christmas celebrates **light conquering darkness, generosity, togetherness, and renewal** during the darkest time of winter. Rather than a generic gift-catching mini-game, *The Last Light* reimagines Christmas as an **active world-restoration adventure**:

1. **The Corruption:** An abandoned North Pole laboratory leaks mutated cryogenic chemicals, transforming three ordinary creatures into the **Frost Beast**, **Ice Spinosaurus**, and **Frozen Sky Dragon**.
2. **The Frozen World:** The Central Christmas Star dims, draining colour and warmth from the village cottages, frozen lake, and pines.
3. **Original Mechanics:**
   - **Progressive World Restoration:** Defeating each guardian and holding `E` at the Star Shrines visibly restores light and colour to the world, culminating in a golden wave across the village.
   - **Shared-Pool AI Companions:** **Oggy** (agile frost-mage firing snow bolts & snowstorms) and **Jack** (driving an armored Christmas Snow-Cruiser with mounted cannon & turbo boost) fight alongside Santa while sharing a unified **100 HP** companion pool.
   - **Dual-Outcome Narrative:** Includes both a triumphant **Final Sleigh Gift-Delivery Ending** (`FinalScene` → `EndingScene`) and an alternate **Monster Victory** outcome (`MonsterVictoryScene`) if Santa falls.

---

## 3. Game Features & Gameplay Mechanics

### Core Gameplay
- **Playable Santa (`src/characters/Santa.js`)**:
  - Smooth 4-directional movement with snow boot footprints and Frozen Lake skating sparkles.
  - **Snowball (`Left Click`):** Mouse-aimed rapid magic snowballs.
  - **Charged Snowball (`Q`):** High-damage piercing/splash snowball on cooldown.
  - **Starlight Nova (`SPACE`):** Radial golden burst that damages nearby enemies and clears space.
  - **Interact / Restore (`E`):** Visit village houses, collect **5 hidden Christmas Gifts**, and hold `E` at Star Shrines & the Central Tree to purify them.
- **AI Companions (`src/characters/Oggy.js`, `src/characters/Jack.js`, `src/systems/CompanionManager.js`)**:
  - Autonomous pathing, obstacle avoidance, enemy targeting, and automatic checkpoint recovery.
- **Three Boss Encounters (`src/enemies/`)**:
  - **Frost Beast** (500 HP): Punch lunge, ice nail volley, rolling boulder, ground smash, and temporary ice shield.
  - **Ice Spinosaurus** (800 HP): Water blast, claw strike, radial tail sweep, charging attack, and icy ground hazard pools.
  - **Frozen Sky Dragon** (1200 HP, Final Boss): Swooping aerial movement, sweeping ice breath, falling frozen rain, wing blast, and aerial dive.
  - **Configurable Difficulty:** `Easy`, `Normal`, and `Hard` presets scaling boss HP, speed, cooldowns, and telegraph timing.
- **Visual & Audio Polish**:
  - Procedural 3D-shaded sprites with radial/linear gradients, specular highlights, rim lighting, and dynamic ground shadows.
  - WebGL `postFX` glow on bosses and projectiles, camera bloom, 3-layer parallax snowfall + drifting magic frost motes, and Y-depth sorting.
  - Synthesized Web Audio music-box/combat soundtrack plus custom MP3 tracks in `public/assets/audio/`.

### Controls

| Action | Desktop | Mobile / Touch |
| :--- | :--- | :--- |
| **Move** | `W A S D` or `Arrow Keys` | Left-side Virtual Joystick |
| **Aim & Fire** | `Mouse` + `Left Click` (hold supported) | Auto-aim / `FIRE` Button |
| **Charged Snowball** | `Q` | `Q` Button |
| **Starlight Nova** | `SPACE` | `NOVA` Button |
| **Interact / Restore Star** | `E` (press or hold) | `USE` Button |
| **Pause / Menu** | `ESC` | On-screen Menu Button |
| **Menu & Story Navigation** | `Arrow Keys` / `WASD` + `Enter` / `Space` | Tap / Click |

---

## 4. Technology Stack & Tools Used

- **Game Engine:** [Phaser 3](https://phaser.io/) (`^3.88.2`) — Arcade Physics, Scene Manager, Canvas 2D / WebGL Renderer, PostFX Glow & Bloom
- **Build Tool & Dev Server:** [Vite](https://vite.dev/) (`^6.2.0`)
- **Language:** JavaScript (ES Modules)
- **Graphics:** Procedural HTML5 Canvas 2D & Phaser Graphics primitives (zero external sprite sheets required)
- **Audio:** Custom Web Audio API procedural synthesizer (`AudioManager.js`) + MP3 audio assets
- **AI / Development Tools:** Used for rapid iteration, code structuring, and visual/UX polish within the 12-hour challenge window

---

## 5. System Architecture & Project Structure

### Scene Flow
```text
LoadingScene ─▶ MenuScene ─▶ IntroScene (Prologue) ─▶ StoryScene ─▶ GameScene
                                                                       │
                                            ┌──────────────────────────┴──────────────────────────┐
                                            ▼ (Victory)                                           ▼ (Defeat)
                                        FinalScene ─▶ EndingScene                        MonsterVictoryScene
```

### Repository Structure
```text
the-last-light/
├── index.html                        # Entry HTML with responsive mobile viewport
├── package.json                      # Project metadata, scripts, and dependencies
├── vite.config.js                    # Vite build config (base: './', outDir: 'dist')
├── README.md                         # Project documentation
├── public/
│   └── assets/
│       ├── README.md                 # Asset manifest & fallback notes
│       └── audio/                    # Combat & victory MP3 tracks
└── src/
    ├── main.js                       # Phaser.Game bootstrap & scene registration
    ├── config.js                     # Canvas dimensions, palette, scene keys, difficulty presets
    ├── style.css                     # Fullscreen canvas & touch-action styling
    ├── audio/
    │   └── AudioManager.js           # Web Audio synthesizer, MP3 playback, settings persistence
    ├── characters/
    │   ├── Santa.js                  # Playable hero, abilities, 3D-shaded spritesheet
    │   ├── Oggy.js                   # AI companion (frost bolts & snowstorm)
    │   └── Jack.js                   # AI companion (Snow-Cruiser vehicle & cannon)
    ├── enemies/
    │   ├── Boss.js                   # Base Boss FSM (IDLE, PATROL, CHASE, ATTACK, SPECIAL, DAMAGED, DEFEATED)
    │   ├── SnowMonster.js            # Boss 1: Frost Beast
    │   ├── IceSpinosaurus.js         # Boss 2: Ice Spinosaurus
    │   └── IceDragon.js              # Boss 3: Frozen Sky Dragon (Final Boss)
    ├── graphics/
    │   └── CreatureArt.js            # Procedural artwork for cinematics & bosses
    ├── scenes/
    │   ├── LoadingScene.js           # Asset/texture generation & loading bar
    │   ├── MenuScene.js              # Animated aurora night-sky main menu
    │   ├── IntroScene.js             # 7-beat opening chemical-evolution cinematic
    │   ├── StoryScene.js             # Chapter I story briefing (mouse + keyboard)
    │   ├── GameScene.js              # Main playable world, HUD, mini-map, gifts, bosses
    │   ├── FinalScene.js             # Golden restoration wave & Santa sleigh delivery
    │   ├── EndingScene.js            # Victory stats & replay screen
    │   └── MonsterVictoryScene.js    # Alternate defeat screen & retry options
    ├── systems/
    │   ├── BossManager.js            # Randomized boss order & arena progression
    │   ├── CombatManager.js          # Hit resolution, invulnerability, floating damage numbers
    │   ├── CompanionManager.js       # Shared 100 HP pool & companion lifecycle
    │   ├── ObjectiveManager.js       # Mission checklist & star-restoration state
    │   ├── ParticleManager.js        # 3-layer parallax snow, magic motes, footprints
    │   ├── ProjectileManager.js      # Pooled ally/enemy projectiles & WebGL glow
    │   └── RestorationManager.js     # Hold-E star purification & world restoration
    ├── ui/
    │   └── Menu.js                   # Main menu buttons, How to Play, Settings, Exit modals
    └── world/
        ├── Arena.js                  # Boss arena boundaries & shrines
        ├── House.js                  # Interactive North Pole cottages & gift delivery
        └── World.js                  # Village layout, Frozen Lake, Central Tree, obstacles
```

---

## 6. Installation, Setup & Execution Instructions

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**

### Local Development
```bash
# 1. Clone the repository
git clone <your-public-repo-url>
cd the-last-light

# 2. Install dependencies
npm install

# 3. Start the Vite development server
npm run dev
```
Open the local URL printed in the terminal (default: `http://localhost:5173/`).

### Production Build & Preview
```bash
# Build optimized production bundle into dist/
npm run build

# Preview the production build locally
npm run preview
```

---

## 7. Screenshots & Gameplay Showcase

*Capture and place screenshots of the live game in `docs/screenshots/` before final submission:*

| Screen | Preview |
| :--- | :--- |
| **Main Menu (Aurora & Village)** | *Add screenshot* |
| **Opening Cinematic (`IntroScene`)** | *Add screenshot* |
| **Boss Battle & Companions (`GameScene`)** | *Add screenshot* |
| **Final Sleigh Restoration (`FinalScene`)** | *Add screenshot* |

---

## 8. Credits & References

- **Engine & Tooling:** [Phaser 3](https://phaser.io/) and [Vite](https://vite.dev/).
- **Visuals:** All characters, bosses, environments, particles, and UI elements are procedurally generated using HTML5 Canvas 2D and Phaser Graphics (`src/characters/`, `src/graphics/CreatureArt.js`, `src/world/`).
- **Audio:** Procedural music-box/combat synthesizer via Web Audio API (`src/audio/AudioManager.js`) alongside the audio tracks in `public/assets/audio/` (`hero_entry_combat.mp3`, `hero_victory.mp3`, `monster_victory.mp3`).

---

## 9. License

This project is licensed under the **MIT License**. See the `LICENSE` file in the repository root for details.
