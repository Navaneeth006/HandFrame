# HandFrame 2.1 — Gesture FX Studio

Rebuilt from the supplied HandFrame project with a cleaner modular architecture.

## Core
- Local MediaPipe Hand Landmarker
- 1–2 hand tracking
- Temporal landmark smoothing
- Stable gesture state machine and cooldowns
- Live 1920×1080 camera target
- Standalone Electron desktop application
- Local model/WASM assets

## Gestures
Pinch, fist, thumbs up/down, point, peace, three fingers, open palm, clap, swipe left/right.

## Effects
Natural, Cinematic, Portrait, Pencil Sketch, Cyberpunk, Thermal, Vintage, Retro Pixel, Spider Suit, Noir, Dream Glow, Clarity, Sunset, Ocean, Matrix, Neon Edge, Comic Ink, Duotone, Infrared, VHS, Glitch, Hologram, X-Ray, 35mm Film, Moody.

## Custom background
Upload an image and enable green-screen replacement. This uses a conservative chroma-key pass and is intended for a reasonably even green background.

## Run
Open `desktop/START-HANDFRAME.bat`.
For an installer, open `desktop/INSTALL-AND-BUILD.bat`.

The desktop app hosts the local web assets internally; you do not need to run a separate web server.
