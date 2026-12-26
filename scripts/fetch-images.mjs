/**
 * Downloads and optimises the sample photography listed in image-sources.json.
 * Run with `npm run images`. Real product photos will come from Supabase Storage in Phase 6.
 */
import { mkdir, writeFile, access } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import sources from './image-sources.json' with { type: 'json' }

const run = promisify(execFile)
const WIDTHS = [480, 960]
const OUT = new URL('../public/images/', import.meta.url).pathname
// These photos crop better from the centre than with automatic detection.
const CENTRED = new Set(['signature-candle', 'boardroom-pair'])
const jobs = []

const add = (id, file, params) =>
  jobs.push({ file, url: `https://images.unsplash.com/photo-${id}?q=68&${file.endsWith('.jpg') ? 'fm=jpg' : 'fm=webp'}&${params}` })

for (const [name, ids] of Object.entries(sources.products)) {
  // Every product also gets a close-up crop of its lead photo.
  const lead = CENTRED.has(name) ? 'crop=center' : 'crop=entropy'
  const views = [...ids.map((id) => [id, lead]), [ids[0], 'crop=focalpoint&fp-x=.5&fp-y=.5&fp-z=1.9']]
  views.forEach(([id, crop], i) => {
    for (const w of WIDTHS) add(id, `products/${name}-${i + 1}-${w}.webp`, `fit=crop&${crop}&w=${w}&h=${w * 1.25}`)
  })
}
for (const [name, id] of Object.entries(sources.site)) {
  for (const w of name === 'hero' ? [640, 1280, 1920] : [640, 1280]) add(id, `site/${name}-${w}.webp`, `fit=crop&crop=entropy&w=${w}&h=${Math.round(w * (name === 'hero' ? 1 : 1.2))}`)
}
add(sources.site.hero, 'site/share.jpg', 'fit=crop&w=1200&h=630')

await mkdir(`${OUT}products`, { recursive: true })
await mkdir(`${OUT}site`, { recursive: true })

async function fetchOne({ file, url }) {
  const target = OUT + file
  if (await access(target).then(() => true, () => false)) return
  await run('curl', ['-fsSL', '--retry', '3', '-o', target, url])
}
while (jobs.length) await Promise.all(jobs.splice(0, 10).map(fetchOne))
await writeFile(`${OUT}SOURCES.txt`, 'Sample photography from Unsplash (unsplash.com/license).\nPhoto ids are listed in scripts/image-sources.json. Replace with your own product photos before launch.\n')
console.log('Images ready')
