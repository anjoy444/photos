import { defineConfig } from 'astro/config';
import { resolve, sep } from 'node:path';

// Folder holding the original photos. Tests point ALBUMS_DIR at fixture albums.
const albumsDir = resolve(process.env.ALBUMS_DIR ?? 'albums');
// Site name, about text and contacts. Tests point SITE_FILE at a fixture site.yaml.
const siteFile = resolve(process.env.SITE_FILE ?? 'site.yaml');

/**
 * During `npm run dev`, any change under the albums folder (album.yaml edits,
 * added or removed photos and folders) or to site.yaml clears Astro's
 * getStaticPaths cache and reloads the browser, so the preview always matches
 * the files on disk.
 */
function reloadOnContentChange() {
  return {
    name: 'reload-on-content-change',
    apply: 'serve',
    configureServer(server) {
      server.watcher.add([albumsDir, siteFile]);
      server.watcher.on('all', (_event, file) => {
        const inAlbums = file === albumsDir || file.startsWith(albumsDir + sep);
        if (!inAlbums && file !== siteFile) return;
        for (const [name, environment] of Object.entries(server.environments)) {
          if (name !== 'client') environment.hot.send('astro:content-changed', {});
        }
        server.environments.client.hot.send({ type: 'full-reload', path: '*' });
      });
    },
  };
}

export default defineConfig({
  output: 'static',
  // Published on GitHub Pages from the repository anjoy444/photos:
  // https://anjoy444.github.io/photos/ — every link and image URL starts with /photos/.
  site: 'https://anjoy444.github.io',
  base: '/photos',
  vite: {
    plugins: [reloadOnContentChange()],
    resolve: {
      alias: { '@albums': albumsDir },
    },
    define: {
      'import.meta.env.ALBUMS_DIR': JSON.stringify(albumsDir),
      'import.meta.env.SITE_FILE': JSON.stringify(siteFile),
    },
  },
});
