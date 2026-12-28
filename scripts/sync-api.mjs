// Membuat ulang src/lib/api.d.ts dari kontrak API di repo bot.
// Pemakaian: npm run sync-api [-- <branch atau path ke openapi.yaml>]
import { writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import openapiTS, { astToString } from 'openapi-typescript'

const from = process.argv[2] ?? '1-staging-go'
const src = existsSync(from)
  ? pathToFileURL(from)
  : new URL(`https://raw.githubusercontent.com/StackOverfloweds/indodax-safe-mode-bot/${from}/docs/openapi.yaml`)
const types = astToString(await openapiTS(src))
await writeFile('src/lib/api.d.ts', `// Dibuat oleh "npm run sync-api". Jangan disunting manual.\n${types}`)
console.log(`src/lib/api.d.ts diperbarui dari ${src.href}`)
