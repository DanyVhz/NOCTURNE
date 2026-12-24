# NOCTURNE N1

**Turn down the world.**

An interactive product page for a pair of headphones that don't exist. Scroll to take an earcup apart, hear a street fade when you put them on, then engrave your initials on your own pair in 3D.

**[Open the experience →](https://danyvhz.github.io/NOCTURNE/)** &nbsp;·&nbsp; [Jump to an engraved pair in mauve](https://danyvhz.github.io/NOCTURNE/#n1=malva.DN)

[![The N1 earcup separating into its layers as the page scrolls](docs/despiece.gif)](https://danyvhz.github.io/NOCTURNE/)

<sub>Concept project. Design, 3D and development by [Daniel Navarro](https://github.com/DanyVhz). The interface is in Spanish.</sub>

## The idea

Headphone pages tend to shout about silence. This one tries to demonstrate it. The palette stays within a few greys and mauves, there is one typeface, and motion appears only where it explains something.

The headline sets the tone: it arrives in a heavy weight and settles into a light one, as if someone were turning it down.

![NOCTURNE landing screen with the N1 headphones on a grey-mauve background](docs/hero.jpg)

## What you can do

### Take it apart

Scrolling opens the earcup along its axis. Diaphragm, magnets, shell and cushion come into focus one at a time while the rest fades into the background, and a thin line ties each name to its part. It is the animation at the top of this page.

### Hear the difference

Switch between the street and the N1. Traffic drops away, a quiet piece of music comes forward, and the waveform between the cups settles into a slow curve.

| On the street                                                                             | Wearing the N1                                                             |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![Bright scene with a noisy waveform running between the earcups](docs/listen-street.jpg) | ![Dark scene with a calm waveform between the earcups](docs/listen-n1.jpg) |

### Make it yours

Pick one of four finishes, add up to three initials and turn the headphones around. You can save the result as a PNG or copy a link that restores your configuration.

| Finish                                                                            | Engraving                                                                      |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ![Configurator showing the headphones in the mauve finish](docs/configurator.jpg) | ![Close-up of the initials DN engraved on the mauve plate](docs/engraving.jpg) |

![The four finishes in a row: silver, sand, mauve and graphite](docs/finishes.jpg)

### On a phone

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
