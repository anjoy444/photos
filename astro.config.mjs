import { defineConfig } from 'astro/config';
import { resolve, sep } from 'node:path';

// Folder holding the original photos. Tests point ALBUMS_DIR at fixture albums.
const albumsDir = resolve(process.env.ALBUMS_DIR ?? 'albums');

/**
 * During `npm run dev`, any change under the albums folder (album.yaml edits,
 * added or removed photos and folders) clears Astro's getStaticPaths cache and
 * reloads the browser, so the preview always matches the folders on disk.
 */
function reloadOnAlbumChange() {
  return {
    name: 'reload-on-album-change',
    apply: 'serve',
    configureServer(server) {
      server.watcher.add(albumsDir);
      server.watcher.on('all', (_event, file) => {
        if (file !== albumsDir && !file.startsWith(albumsDir + sep)) return;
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
    plugins: [reloadOnAlbumChange()],
    resolve: {
      alias: { '@albums': albumsDir },
    },
    define: {
      'import.meta.env.ALBUMS_DIR': JSON.stringify(albumsDir),
    },
  },
});
