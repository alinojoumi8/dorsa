# DORSA — The Eclipse Ring

Cinematic scroll-scrub launch site for a fictional Swiss haute-joaillerie maison.
Zero-build stack: **HTML + CSS + modular ES-module JS + Lenis** (vendored locally).
The "3D" is a canvas image-sequence scrub — three Seedance 2.0 clips exported to
193 JPEG frames each, with the drawn frame selected by scroll progress.

## Run it

Double-click **`Launch Demo.bat`** (or `python -m http.server 4781 --bind 127.0.0.1`
from this folder), then open <http://127.0.0.1:4781>.
Any static file server works; ES modules require http(s), not `file://`.

## Structure

```
index.html          six-act storyboard markup
css/styles.css      palette (#0B0B0B / #D4AF37 / #E5C158), Cormorant Garamond + Inter
js/scrub.js         canvas frame-scrub engine (cover-fit, HiDPI, trapezoid copy windows,
                    dip-through-black act hand-offs, self-healing resize)
js/main.js          act config, Lenis, preloader gate, edition act, atelier form
js/vendor/lenis.min.js   Lenis 1.3.21
frames/{orbit,macro,assembly}/frame_0001..0193.jpg   1600px q3 JPEG sequences
clips/*.mp4         source renders (1080p, 24fps, 8.04s, silent)
assets/hero.png     master product still (Seedance identity reference)
assets/hero-still.jpg    optimized still used by the edition act
```

## Acts

| # | Section        | Source            | Copy                                        |
|---|----------------|-------------------|---------------------------------------------|
| 1 | `#act-orbit`   | orbit clip        | DORSA / The Eclipse Collection              |
| 2 | (same canvas)  | orbit, late phase | "Born of Shadow, Bathed in Light."          |
| 3 | `#act-macro`   | macro clip        | metal / pavé / stone callouts               |
| 4 | `#act-assembly`| assembly clip     | 18k recycled gold · 4.8ct black diamond · 142 pavé |
| 5 | `#act-edition` | hero still        | "Edition of 12 — Price upon request"        |
| 6 | `#atelier`     | —                 | private waitlist application                |

## Generation provenance (Higgsfield MCP · Seedance 2.0)

All clips: `seedance_2_0`, mode `std`, 1080p, 16:9, 8s, `generate_audio:false`,
conditioned on the hero image for identity.

| Asset      | Job ID                                 | Conditioning                        |
|------------|----------------------------------------|-------------------------------------|
| hero image | `4ed41d68-e43f-4ff4-b37e-820e9e18f46c` | nano_banana_2 text-to-image, 2k     |
| orbit      | `1f9f7b04-ac3b-4c8e-be43-ac46fa252668` | start_image + image_references      |
| macro      | `8f4527e2-8130-4409-b365-9e1e14853694` | image_references                    |
| assembly   | `378ba9b3-087d-4ec8-8a78-cad0eb1f3e03` | image_references + end_image        |

The assembly clip is end-frame-locked to the hero still, so Act IV's static image
continues seamlessly from Act III's final frame.

Re-extract frames after replacing a clip:

```
ffmpeg -y -i clips/<name>.mp4 -vf "scale=1600:-2" -qmin 1 -q:v 3 -start_number 1 frames/<name>/frame_%04d.jpg
```

then update `frameCount` for that act in `js/main.js`.

## Verification hooks

`window.__dorsa = { scrubs, edition, tick }` — step the whole scroll pipeline
deterministically (used for headless QA, where rAF doesn't fire).
`window.__lenis` — the Lenis instance (`scrollTo(y, { immediate: true })`).
