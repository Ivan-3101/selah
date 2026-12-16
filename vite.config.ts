import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const repository = process.env.GITHUB_REPOSITORY || 'Ivan-3101/selah'
const revision = process.env.GITHUB_SHA || 'refs/heads/main'

export default defineConfig({
  base: './',
  define: {
    'import.meta.env.SOURCE_ARCHIVE': JSON.stringify(
      `https://github.com/${repository}/archive/${revision}.zip`,
    ),
  },
  build: { license: { fileName: 'THIRD-PARTY-NOTICES.txt' } },
  plugins: [
    {
      name: 'selah-license',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'LICENSE.txt',
          source: readFileSync(new URL('./LICENSE', import.meta.url)),
        })
      },
    },
  ],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem,pdf}', '**/.git/**'] } },
})
