import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Dirección pública de la web. En GitHub Pages la rellena el workflow. */
const siteUrl = process.env.SITE_URL?.replace(/\/$/, '');

/** WhatsApp o LinkedIn solo muestran la vista previa si la imagen lleva la dirección completa. */
const absoluteShareImage = {
  name: 'absolute-share-image',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      siteUrl
        ? html.replace(/(property="og:image"\s+content=")[^"]*"/, `$1${siteUrl}/og.jpg"`)
        : html,
  },
};

/** En la versión de un solo archivo todo va incrustado: precargar la fuente no sirve. */
const withoutPreload = {
  name: 'without-preload',
  enforce: 'pre',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/<link\s+rel="preload"[^>]*>\s*/, ''),
  },
};

// npm run build        → dist/         (para publicar)
// npm run build:single → dist-single/  (un único HTML que se abre con doble clic)
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    server: { host: true },
    plugins: [absoluteShareImage, ...(single ? [viteSingleFile(), withoutPreload] : [])],
    build: {
      target: 'es2022',
      outDir: single ? 'dist-single' : 'dist',
      assetsInlineLimit: single ? 1e8 : 2048,
      chunkSizeWarningLimit: 900,
    },
  };
});
