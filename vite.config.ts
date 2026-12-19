import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Všechny soubory ve složce (rekurzivně), cesty s lomítky relativně k ní. */
function listFiles(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? listFiles(p, root) : [relative(root, p).split('\\').join('/')];
  });
}

/**
 * Hra jako aplikace na plochu: z šablony src/pwa/sw.js udělá dist/sw.js se seznamem
 * všech souborů hry, ať jde spustit i bez signálu. Verze = otisk obsahu, takže
 * každé nasazení s jinými soubory stáhne novou mezipaměť.
 */
function serviceWorker(): Plugin {
  return {
    name: 'moravka-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      const pub = listFiles('public').filter((f) => !f.startsWith('.'));
      const files = ['./', './index.html', ...[...Object.keys(bundle), ...pub].filter((f) => f !== 'index.html').map((f) => `./${f}`)].sort();
      const hash = createHash('sha256');
      for (const f of Object.keys(bundle).sort()) {
        const out = bundle[f];
        hash.update(f).update(out.type === 'chunk' ? out.code : out.source);
      }
      for (const f of pub) hash.update(f).update(readFileSync(join('public', f)));
      const sw = readFileSync('src/pwa/sw.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__PRECACHE__', JSON.stringify([...new Set(files)], null, 2));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
    },
  };
}

// Relativní cesty, aby hra fungovala i na GitHub Pages pod /<repo>/.
export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
  // Phaser sám má ~1,2 MB, varování o velikosti proto posouváme.
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
});
