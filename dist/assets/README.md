# Game Assets

Place future visual, audio, and font files in these folders:

- `backgrounds/` — Painted night skies, village layers, boss arenas
- `characters/` — Santa, Oggy, Jack, villagers, and Frozen Monsters spritesheets
- `audio/` — Background music tracks (`.mp3` / `.ogg`) and sound effects
- `fonts/` — Custom webfont files (`.woff2` / `.ttf`)

After adding an asset, register its key and path inside `ASSET_MANIFEST` in `src/config.js`.
Until real files are added, `LoadingScene` generates procedural placeholder textures and `AudioManager` synthesizes a gentle winter music-box loop so there are zero missing-file errors.
