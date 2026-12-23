# NOCTURNE N1

Explora el interior de unos auriculares con el scroll, escucha cómo cambia el ruido de la calle al ponértelos y graba tus iniciales en la placa.

**[Abrir la experiencia](https://danyvhz.github.io/NOCTURNE/)** · [Probar el acabado malva](https://danyvhz.github.io/NOCTURNE/#n1=malva.DN)

![La copa de los N1 abriéndose pieza a pieza](docs/despiece.gif)

## Qué hace

- **Despiece con scroll.** La copa se abre en sus capas y una línea une cada nombre con su pieza.
- **Escucha comparada.** Una calle y una música generadas en el navegador, sin archivos de audio. Al «ponerte» los N1, la calle se apaga y la onda se calma.
- **Configurador.** Cuatro acabados, iniciales grabadas, imagen descargable y enlace para compartir tu versión.

|                                                               |                                           |
| ------------------------------------------------------------- | ----------------------------------------- |
| ![Portada](docs/portada.jpg)                                  | ![Escucha comparada](docs/escucha.jpg)    |
| ![Configurador con iniciales grabadas](docs/configurador.jpg) | ![Los cuatro acabados](docs/acabados.jpg) |

## Cómo está hecho

Three.js, GSAP (ScrollTrigger y SplitText), Lenis, Web Audio y Vite. Sin framework: es una sola página.

- **Modelo propio.** Geometría paramétrica escrita en Python para Blender, con la oclusión guardada en los vértices.
- **Materiales por código.** Los surcos del aluminio, el punto y el perforado se calculan en el sombreador, sin texturas.
- **La portada no espera al 3D.** Three.js y el modelo se cargan después.
- **Calidad adaptable.** Si los fotogramas tardan, baja la resolución del 3D.
- **Funciona sin 3D.** Sin WebGL, el configurador enseña una imagen de cada acabado. Respeta `prefers-reduced-motion`.

## Ejecutarlo

Necesita Node 22.12 o posterior.

```bash
npm ci
npm run dev
```

| Comando                | Resultado                                                |
| ---------------------- | -------------------------------------------------------- |
| `npm run build`        | `dist/`, lista para publicar                             |
| `npm run build:single` | `dist-single/`, un único HTML que se abre con doble clic |
| `npm run format`       | Formatea el código                                       |

Con **Settings → Pages → Source → GitHub Actions**, cada push a `main` compila y publica `dist/`. El flujo también se puede lanzar desde **Actions → Publicar en GitHub Pages**.

## Estructura

| Archivo                        | Contenido                       |
| ------------------------------ | ------------------------------- |
| `index.html`                   | Textos y estructura             |
| `src/main.js`                  | Página, animaciones y controles |
| `src/scene.js`                 | Despiece y configurador en 3D   |
| `src/world.js`                 | Modelo, luces y fondo           |
| `src/materials.js`             | Materiales y sombreadores       |
| `src/audio.js` · `src/wave.js` | Sonido y dibujo de la onda      |
| `src/finish.js`                | Los cuatro acabados             |
| `model/` · `photo/`            | Modelo y fotografías en Blender |

## Limitaciones

La escucha es una recreación, no una medida de aislamiento. Falta medir la fluidez en móviles y portátiles reales.

## Créditos y uso

Proyecto de [Daniel Navarro](https://github.com/DanyVhz). NOCTURNE y N1 son ficticios y no están a la venta. Todos los derechos reservados; el código se publica para consulta. La tipografía es Host Grotesk, con licencia [SIL OFL 1.1](licenses/HostGrotesk-OFL.txt).
