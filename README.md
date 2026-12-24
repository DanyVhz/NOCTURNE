<h1 align="center">NOCTURNE N1</h1>

<p align="center">
  <a href="https://danyvhz.github.io/NOCTURNE/"><img src="docs/cover.jpg" alt="NOCTURNE. Turn down the world. The N1 headphones in graphite on a grey-mauve background"></a>
</p>

<p align="center">
  An interactive product page for a pair of headphones that don't exist.<br>
  Take an earcup apart, hear a street fade when you put them on, engrave your own in 3D.
</p>

<p align="center">
  <a href="https://danyvhz.github.io/NOCTURNE/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/cta-dark.svg"><img src="docs/cta-light.svg" width="352" alt="Open the experience"></picture></a>
</p>

<p align="center">
  <a href="https://danyvhz.github.io/NOCTURNE/#sonido"><img src="docs/door-apart.svg" width="250" alt="Take it apart: go to the exploded view"></a>
  <a href="https://danyvhz.github.io/NOCTURNE/#escucha"><img src="docs/door-listen.svg" width="250" alt="Hear the difference: go to the listening scene"></a>
  <a href="https://danyvhz.github.io/NOCTURNE/#acabados"><img src="docs/door-yours.svg" width="250" alt="Make it yours: go to the 3D configurator"></a>
</p>

<p align="center"><sub>Concept project. Design, 3D and development by <a href="https://github.com/DanyVhz">Daniel Navarro</a>. The interface is in Spanish.</sub></p>

## The idea

Headphone pages tend to shout about silence. This one tries to demonstrate it. The palette stays within a few greys and mauves, there is one typeface, and motion appears only where it explains something.

The headline sets the tone: it arrives in a heavy weight and settles into a light one, as if someone were turning it down.

## Take it apart

Scrolling opens the earcup along its axis. Diaphragm, magnets, shell and cushion come into focus one at a time while the rest fades into the background, and a thin line ties each name to its part.

<a href="https://danyvhz.github.io/NOCTURNE/#sonido"><img src="docs/despiece.gif" width="100%" alt="The N1 earcup separating into its layers as the page scrolls, with each part named in turn"></a>

## Hear the difference

Switch between the street and the N1. Traffic drops away, a quiet piece of music comes forward, and the waveform between the cups settles into a slow curve.

<a href="https://danyvhz.github.io/NOCTURNE/#escucha"><img src="docs/listen.gif" width="100%" alt="Switching from the street to the N1: the scene darkens and the waveform between the earcups calms down"></a>

<sub>The recording is silent. On the site, press <em>Activar sonido</em> to hear it.</sub>

## Make it yours

Pick one of four finishes, add up to three initials and turn the headphones around. You can save the result as a PNG or copy a link that restores your configuration.

<a href="https://danyvhz.github.io/NOCTURNE/#acabados"><img src="docs/configurator.gif" width="100%" alt="Changing the finish, turning the headphones and engraving the initials DN on the plate"></a>

Those links work from here too. Each one opens the configurator in that finish:

<p>
  <a href="https://danyvhz.github.io/NOCTURNE/#n1=grafito"><img src="docs/finish-graphite.svg" width="148" alt="Open the graphite finish"></a>
  <a href="https://danyvhz.github.io/NOCTURNE/#n1=plata"><img src="docs/finish-silver.svg" width="148" alt="Open the silver finish"></a>
  <a href="https://danyvhz.github.io/NOCTURNE/#n1=malva"><img src="docs/finish-mauve.svg" width="148" alt="Open the mauve finish"></a>
  <a href="https://danyvhz.github.io/NOCTURNE/#n1=arena"><img src="docs/finish-sand.svg" width="148" alt="Open the sand finish"></a>
</p>

![The four finishes in a row: silver, sand, mauve and graphite](docs/finishes.jpg)

## On a phone

The exploded view turns vertical and the configurator moves below the model.

<p>
  <img src="docs/mobile-1.jpg" width="32%" alt="Landing screen on a phone">
  <img src="docs/mobile-2.jpg" width="32%" alt="Exploded view arranged vertically on a phone, magnets highlighted">
  <img src="docs/mobile-3.jpg" width="32%" alt="Finish configurator on a phone">
</p>

## How it's built

Three.js, GSAP (ScrollTrigger and SplitText), Lenis, the Web Audio API and Vite. No UI framework: it is a single page.

- **The model is code.** The headphones are parametric geometry written in Python for Blender. Ambient occlusion is baked into the vertices twice, for the closed and the open cup, and blended as the parts separate.
- **Materials without image textures.** Turned-aluminium grooves, knit and perforations are computed in the shaders. A small canvas texture, drawn on the fly, carries the engraved initials.
- **Sound without audio files.** The street is filtered noise with passing cars; the music is synthesised as it plays. Audio starts only when you ask for it and mutes when the section leaves the screen or the tab is hidden.
- **Stills from the same model.** The product images are Blender renders of the geometry used in the live scenes, so the page moves between the two without changing product.

## Performance and accessibility

- The landing screen doesn't wait for the 3D. Three.js, the scene code and the 638 KB model load afterwards.
- Frames are drawn only when something changes. If they take too long, the 3D resolution steps down.
- Without WebGL, the configurator shows a still image of each finish.
- `prefers-reduced-motion` turns off smooth scrolling and the text, reveal and parallax animations.
- Skip link, visible focus, labelled controls and live status messages. axe-core 4.14 reports no violations at 1366, 390 and 320 px with reduced motion on. Automated checks don't cover everything.

Still to do: measure frame rate on real phones and laptops. The listening demo is an artistic recreation, not a measurement of noise isolation.

## Run it locally

You need Node 22.12 or later.

```bash
git clone https://github.com/DanyVhz/NOCTURNE.git
cd NOCTURNE
npm ci
npm run dev
```

Then open the local address that Vite prints, usually `http://localhost:5173`.

| Command                | Result                                                                        |
| ---------------------- | ----------------------------------------------------------------------------- |
| `npm run build`        | Production build in `dist/`                                                   |
| `npm run preview`      | Serves that build locally                                                     |
| `npm run build:single` | One self-contained HTML file in `dist-single/` that opens with a double click |

<details>
<summary>Project structure</summary>

| Path                          | Contents                                      |
| ----------------------------- | --------------------------------------------- |
| `index.html`                  | Copy and page structure                       |
| `src/main.js`                 | Page behaviour, scroll animation and controls |
| `src/scene.js`                | Exploded view and 3D configurator             |
| `src/world.js`                | Model loading, lights and backdrop            |
| `src/materials.js`            | Materials and shaders                         |
| `src/audio.js`, `src/wave.js` | Sound synthesis and waveform                  |
| `src/finish.js`               | The four finishes                             |
| `model/`, `photo/`            | Blender scripts for the model and the stills  |

</details>

Every push to `main` builds the site and publishes it to GitHub Pages through [this workflow](.github/workflows/pages.yml).

## Credits and licence

Designed and built by [Daniel Navarro](https://github.com/DanyVhz). NOCTURNE and N1 are fictional and not for sale.

All rights reserved. The code is public for reference. Host Grotesk is used under the [SIL Open Font License 1.1](licenses/HostGrotesk-OFL.txt). Three.js, GSAP and Lenis keep their own licences.
