import {readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'

/** @type {import('vite').Plugin} */
export default {
  name: 'gzip-assets',
  apply: 'build',
  async writeBundle({dir}, bundle) {
    if (!dir) return
    // Read the final output, including Vite's rewritten preload dependencies.
    for (const name of Object.keys(bundle)) {
      if (!/^assets\/.*\.(js|css)$/.test(name)) continue
      const path = join(dir, name)
      const source = await readFile(path)
      const compressed = gzipSync(source, {level: 9})
      if (compressed.length < source.length) {
        await writeFile(path + '.gz', compressed)
      }
    }
  },
}
