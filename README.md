# The Kiss in gold

![The Kiss](cover.jpg)

An animated tribute to Gustav Klimt's *The Kiss* (1907-08), animated in code. The figures are cut from the original painting; the gold, ornaments and meadow are drawn and animated in code. Open `index.html` in a browser (an internet connection is needed for the libraries).

| Library | Used for | License |
| --- | --- | --- |
| [three.js](https://github.com/mrdoob/three.js) r128 | WebGL scene, instanced ornaments, bloom | MIT |
| [GSAP](https://github.com/greensock/GSAP) 3.12.5 | Timeline of the kiss, camera and light | GSAP standard license |
| [webgl-noise](https://github.com/stegu/webgl-noise) | Wind, drifting dust, flowing gold sheen | MIT |
| [rough.js](https://github.com/rough-stuff/rough) 4.6.6 | The opening pencil sketch | MIT |
| [poisson-disk-sampling](https://github.com/kchapelier/poisson-disk-sampling) | Even scatter of the meadow flowers | MIT |

Figures: [Google Art Project scan on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg), public domain.

- `js/figures.js`: turns the figure cut-outs into textures
- `js/paint.js`: background, cloak and meadow
- `js/ornaments.js`: rectangles, rings, spirals, flowers
- `js/shaders.js`: gold light, reveal, wave
- `js/main.js`: scene, timeline, interaction

## The Purr (`cats/`)

A pixel art companion with two cats, linked from the main page.

| Library | Used for | License |
| --- | --- | --- |
| [oneko.js](https://github.com/adryd325/oneko.js) | The kitten that chases the pointer, and the one that pushes the button on the main page | MIT |
| [ZzFX](https://github.com/KilledByAPixel/ZzFX) 1.3.2 | Chime and planting sounds | MIT |
| [Meow](https://commons.wikimedia.org/wiki/File:Meow.ogg) by Dcrosby | Meow recording, trimmed and filtered | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [GSAP](https://github.com/greensock/GSAP) 3.12.5 | Timeline | GSAP standard license |
