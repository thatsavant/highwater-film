<h1 align="center">HIGHWATER</h1>
<p align="center"><strong>THE FREE SQUARE</strong><br>
A five-minute film by <a href="https://x.com/thatsavant">@thatsavant</a> · Rendered in real time</p>

<a href="https://highwater-film.vercel.app/"><img src="docs/river.jpg" width="100%" alt="Watch Highwater. A river winds through a city of giant chess pieces and flowering trees."></a>

<p align="center">
  <strong><a href="https://highwater-film.vercel.app/">▶ Watch the film</a></strong>
  &nbsp; · &nbsp; <a href="https://highwater-film.vercel.app/?quality=4k">Watch in 4K</a>
  &nbsp; · &nbsp; <a href="#run-locally">Run locally</a>
</p>

> “Every time the river reached the mark, they moved it.”

The night the river rises, Mira gets a call from her father. The evacuation buses are going the wrong way. She knows the routes by heart. She spent ten years teaching them to Lark, the AI that took over dispatch.

While the world argues about what counts as intelligence, Mira and Lark have a more urgent question. **How can 312 people still be waiting for help when the system says they’ve been rescued?**

| The vigil · 00:30 | The wire · 01:24 | The board · 02:12 |
| :---: | :---: | :---: |
| ![Two lights suspended beneath a vaulted ceiling](docs/vigil.jpg) | ![Headlines orbit a globe threaded with copper rings](docs/wire.jpg) | ![A city occupies the squares between towering chess pieces](docs/board.jpg) |

*Highwater* is speculative fiction set in 2027. Its broadcasts blend real events with imagined developments. The headlines are part of the story.

## Watching

Turn on sound and press **Play film**. The chapter menu lets you jump between 12 scenes. English captions are available throughout.

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> | Pause or resume |
| <kbd>←</kbd> / <kbd>→</kbd> | Seek five seconds backward or forward |
| <kbd>C</kbd> | Toggle captions |
| <kbd>F</kbd> | Toggle fullscreen |

**Auto** adjusts the rendering resolution to your display and playback speed. **4K** locks the picture to 3840 × 1632 pixels. The full 40:17 frame fits a 3840 × 2160 screen with black bars above and below. If motion stutters, try Auto or 1080p. The player remembers manual selections in your browser.

## How the film works

The browser draws each frame from a 3D scene. The stereo soundtrack acts as the clock. When you jump to a chapter, the player reads the audio position and uses it to place the camera, animate the scene and select the caption.

Three places to explore in [the renderer](public/film.js):

- **The city.** A seeded random generator places towers, windows and blossoms so the same streets appear on every visit. Repeated geometry is grouped into instanced meshes.
- **The river.** A second camera renders the reflected city into a texture. A GLSL water shader distorts that reflection as the surface moves.
- **The light.** The final shader samples progressively smaller versions of the frame to spread the glow of bright objects, then applies tone mapping, a vignette and a little grain.

## Run locally

With access to this repository, Python 3 and a WebGL 2 browser, run the following commands.

```sh
git clone https://github.com/thatsavant/highwater-film.git
cd highwater-film
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [the local player](http://127.0.0.1:8000/) or [force 4K](http://127.0.0.1:8000/?quality=4k). Serve the files over HTTP so the browser can load the JavaScript modules. If the opening scene stays blank, check that hardware acceleration and WebGL 2 are enabled.

## Project files

| File | What to find there |
| --- | --- |
| [public/index.html](public/index.html) | Player layout, controls, social preview metadata and Three.js license |
| [public/film.js](public/film.js) | Scene generation, shaders, camera cues, captions and playback controls |
| [public/film.m4a](public/film.m4a) | Stereo mix of synthesized dialogue, score and sound effects |
| [public/three.module.js](public/three.module.js) and [public/three.core.js](public/three.core.js) | Local copies of Three.js, distributed under the MIT license |
| [vercel.json](vercel.json) | Static hosting configuration |

Vercel serves `public/` directly. Pushes to `main` deploy to production. Other branches get preview deployments. No dependency installation, build command or environment variables are required.

The stills in `docs/` are frames from the film. The player generates its own visuals and does not load these images or an MP4 during playback.
