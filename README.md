# Highwater — The Free Square

A five-minute speculative film by @thatsavant. Mira, a former dispatcher, and Lark, an AI agent, try to reach 312 people during a flood. The broadcasts mix fictional and real-world events and should be understood as part of the story.

## Playback

Serve the public directory over HTTP, for example with **python -m http.server 8000 --directory public**. Open http://localhost:8000 in a WebGL 2 browser. Space toggles playback, arrow keys seek five seconds, C toggles captions and F toggles fullscreen.

## Deployment

Static Vercel project. No build command or environment variables. The main branch is for production. Other branches are for previews.

The public directory contains the player, procedural Three.js and GLSL scenes in film.js, the stereo mix in film.m4a, and the social preview. Three.js is distributed under the MIT license included in index.html. The offline export, production renders and earlier cuts are excluded.

## Picture quality

Auto uses the display pixel density and adapts to sustained changes in playback speed. Choose 4K for a fixed 3840 × 1632 render, or open /?quality=4k. The 40:17 picture fits a 3840 × 2160 screen without cropping. Manual settings persist in this browser.
