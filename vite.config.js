import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { brand } from './src/config/brand.js'
import { categories } from './src/data/categories.js'
import { products } from './src/data/products.js'
import { formatSeoDescription, formatSeoTitle } from './src/lib/seoHelpers.js'

const escapeAttr = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

const toAbs = (siteUrl, path) => {
  if (/^https?:\/\//.test(path)) return path
  const clean = path.startsWith('/') ? path : `/${path}`
  return siteUrl ? `${siteUrl}${clean}` : clean
}

const imageFileUrl = (name, supabaseUrl, width = 960) => {
  if (!name) return '/images/site/share.jpg'
  if (/^(https?:|data:|blob:|\/)/.test(name)) return name
  if (name.startsWith('products/') || name.startsWith('site/')) return `/images/${name}-${width}.webp`
  return supabaseUrl ? `${supabaseUrl}/storage/v1/object/public/product-images/${name}` : '/images/site/share.jpg'
}

/** Writes brand values into index.html, so there is no flash of unbranded colour and SSR SEO tags are present. */
function brandHtml(siteUrl, supabaseUrl) {
  const vars = Object.entries(brand.colors).map(([k, v]) => `--brand-${k}:${v}`).join(';')
  const seoTitle = brand.seoTitle || `${brand.name} | ${brand.tagline}`
  const seoDescription = formatSeoDescription(brand.description, { fallback: brand.description })
  let supabaseOrigin = ''
  try {
    supabaseOrigin = supabaseUrl ? new URL(supabaseUrl).origin : ''
  } catch {
    supabaseOrigin = ''
  }
  const tags = [{ tag: 'style', children: `:root{${vars}}`, injectTo: 'head-prepend' }]
  if (supabaseOrigin) {
    tags.push(
      { tag: 'link', attrs: { rel: 'preconnect', href: supabaseOrigin, crossorigin: 'anonymous' }, injectTo: 'head-prepend' },
      { tag: 'link', attrs: { rel: 'dns-prefetch', href: supabaseOrigin }, injectTo: 'head-prepend' },
    )
  }
  return {
    name: 'brand-html',
    transformIndexHtml: (html, ctx) => {
      const devOrigin = ctx?.server?.resolvedUrls?.local?.[0]?.replace(/\/$/, '') || ''
      const baseOrigin = siteUrl || devOrigin
      const reqPath = (ctx?.originalUrl || ctx?.path || '/').split('?')[0].replace(/index\.html$/, '') || '/'
      const canonical = baseOrigin ? `${baseOrigin}${reqPath.startsWith('/') ? reqPath : `/${reqPath}`}` : (reqPath || '/')
      const ogImage = baseOrigin ? `${baseOrigin}/images/site/share.jpg` : '/images/site/share.jpg'
      const heroPreload = reqPath === '/'
        ? '<link rel="preload" as="image" type="image/webp" imagesrcset="/images/site/hero-luxury-640.webp 640w, /images/site/hero-luxury-1024.webp 1024w" imagesizes="(min-width: 1024px) 55vw, 100vw" fetchpriority="high" />'
        : ''
      const values = {
        BRAND_NAME: escapeAttr(brand.name),
        BRAND_TAGLINE: escapeAttr(brand.tagline),
        SEO_TITLE: escapeAttr(seoTitle),
        BRAND_DESCRIPTION: escapeAttr(seoDescription),
        BRAND_THEME: escapeAttr(brand.colors.ivory),
        ROBOTS_META: 'index,follow',
        CANONICAL_URL: escapeAttr(canonical),
        OG_IMAGE: escapeAttr(ogImage),
        HERO_PRELOAD: heroPreload,
        SITE_URL: escapeAttr(baseOrigin),
      }
      return {
        html: html.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? ''),
        tags,
      }
    },
  }
}

async function loadBuildProducts(supabaseUrl, anonKey) {
  const fallback = products.filter((p) => p.active).map((p) => ({
    slug: p.slug,
    name: p.name,
    description: p.description,
    image: p.images[0]?.name ? imageFileUrl(p.images[0].name, supabaseUrl, 960) : '/images/site/share.jpg',
  }))
  if (!supabaseUrl || !anonKey) return fallback
  try {
    const query = 'select=slug,name,description,images:product_images(storage_path,sort_order)&active=eq.true'
    const res = await fetch(`${supabaseUrl}/rest/v1/products?${query}`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
      signal: AbortSignal.timeout(4000),
    })
    if (!res.ok) return fallback
    const rows = await res.json()
    if (!Array.isArray(rows) || !rows.length) return fallback
    return rows.map((row) => {
      const sorted = (row.images ?? []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      return {
        slug: row.slug,
        name: row.name,
        description: row.description || brand.description,
        image: sorted[0]?.storage_path ? imageFileUrl(sorted[0].storage_path, supabaseUrl, 960) : '/images/site/share.jpg',
      }
    })
  } catch {
    return fallback
  }
}

/**
 * Emits robots.txt and sitemap.xml. Allows search engine indexing in production
 * unless VITE_ALLOW_INDEXING is explicitly set to "false".
 */
function seoFiles(siteUrl, allowIndexing, supabaseUrl, anonKey) {
  let cachedProducts = null
  return {
    name: 'seo-files',
    async generateBundle() {
      cachedProducts = await loadBuildProducts(supabaseUrl, anonKey)
      const live = allowIndexing && siteUrl
      const robots = live
        ? `User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /cart\nDisallow: /checkout\nDisallow: /admin\n\nSitemap: ${siteUrl}/sitemap.xml\n`
        : 'User-agent: *\nDisallow: /\n'
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
      if (!siteUrl) return
      const paths = [
        '/', '/shop', '/contact', '/faq', '/privacy', '/terms', '/shipping-returns',
        ...categories.map((c) => `/category/${c.slug}`),
        ...cachedProducts.map((p) => `/product/${p.slug}`),
      ]
      const urls = paths.map((p) => `  <url><loc>${escapeAttr(siteUrl + p)}</loc></url>`).join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      })
    },
    async writeBundle(options) {
      const outDir = options.dir ? resolve(options.dir) : resolve('dist')
      const template = await readFile(resolve(outDir, 'index.html'), 'utf8').catch(() => null)
      if (!template) return
      const activeProducts = cachedProducts ?? (await loadBuildProducts(supabaseUrl, anonKey))

      const renderMetaHtml = ({ title, description, path, image = '/images/site/share.jpg', noindex = false }) => {
        const fullTitle = formatSeoTitle(title, {
          brandName: brand.name,
          fallback: brand.seoTitle || `${brand.name} | ${brand.tagline}`,
          noindex,
        })
        const resolvedDescription = formatSeoDescription(description, { fallback: brand.description, noindex })
        const canonical = toAbs(siteUrl, path)
        const absImage = toAbs(siteUrl, image)
        const robots = noindex ? 'noindex' : 'index,follow'

        return template
          .replace(/<link rel="preload"[^>]*hero-luxury[^>]*>\s*/i, '')
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(fullTitle)}</title>`)
          .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeAttr(resolvedDescription)}" />`)
          .replace(/<meta name="robots" content="[^"]*"\s*\/?>/, `<meta name="robots" content="${robots}" />`)
          .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapeAttr(canonical)}" />`)
          .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeAttr(canonical)}" />`)
          .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeAttr(fullTitle)}" />`)
          .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeAttr(resolvedDescription)}" />`)
          .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${escapeAttr(absImage)}" />`)
          .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeAttr(fullTitle)}" />`)
          .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeAttr(resolvedDescription)}" />`)
          .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${escapeAttr(absImage)}" />`)
      }

      const pages = [
        { path: '/shop', title: 'Shop all gift hampers', description: 'Browse birthday, anniversary, chocolate, self-care, corporate and personalized gift hampers curated in Bellari for Karnataka & Tamil Nadu.' },
        { path: '/contact', title: 'Contact us', description: 'Questions about a gift hamper, a corporate order or a delivery in Karnataka & Tamil Nadu.' },
        { path: '/faq', title: 'FAQ', description: 'Answers about delivery in Karnataka & Tamil Nadu, gift notes, payment and returns.' },
        { path: '/privacy', title: 'Privacy policy', description: 'How Wrapbloom collects, uses and protects your personal information.' },
        { path: '/terms', title: 'Terms and conditions', description: 'The terms that apply when you browse Wrapbloom and place an order.' },
        { path: '/shipping-returns', title: 'Shipping and returns policy', description: 'Karnataka & Tamil Nadu delivery coverage, timelines, Cash on Delivery, and return guidelines.' },
        { path: '/track-order', title: 'Track an order', description: 'Check live delivery status for your Wrapbloom gift hamper order.', noindex: true },
        ...categories.map((c) => ({
          path: `/category/${c.slug}`,
          title: c.name,
          description: `${c.intro} For customers in Bellari, Karnataka and Tamil Nadu.`,
          image: `/images/site/${c.image}-1280.webp`,
        })),
        ...activeProducts.map((p) => ({
          path: `/product/${p.slug}`,
          title: p.name,
          description: p.description,
          image: p.image,
        })),
      ]

      await Promise.all(
        pages.map(async (page) => {
          const dir = resolve(outDir, page.path.slice(1))
          await mkdir(dir, { recursive: true })
          await writeFile(resolve(dir, 'index.html'), renderMetaHtml(page), 'utf8')
        }),
      )

      const notFoundHtml = `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Page not found | ${escapeAttr(brand.name)}</title>
    <link rel="icon" type="image/png" sizes="64x64" href="/favicon-64.png" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <style>
      body{margin:0;background:#F8F4F2;color:#2A0E31;font-family:'Poppins',Arial,sans-serif;display:grid;min-height:100dvh;place-items:center;padding:24px}
      main{max-width:34rem;width:100%;text-align:center}
      .brand{letter-spacing:.04em;color:#4A1259;font-size:1.35rem;text-decoration:none;font-weight:600}
      h1{font-weight:600;font-size:2.2rem;margin:20px 0 10px}
      p{color:#6C5F66;line-height:1.6;margin:0 0 24px}
      form{display:flex;gap:8px;margin-bottom:20px}
      input{flex:1;padding:12px 14px;border:1px solid #9e8f97;border-radius:8px;font-size:1rem;background:#fff}
      button,.btn{background:#4A1259;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-size:1rem;font-weight:600;cursor:pointer;text-decoration:none;display:inline-block}
      .btn-out{background:transparent;color:#4A1259;border:1px solid #d5c8ce}
    </style>
  </head>
  <body>
    <main>
      <a href="/" class="brand">${escapeAttr(brand.name)}</a>
      <h1>This page is not here</h1>
      <p>The link may be old, or the hamper may no longer be available.</p>
      <form action="/search" method="get">
        <input type="search" name="q" placeholder="Search gift hampers..." aria-label="Search gift hampers" required />
        <button type="submit">Search</button>
      </form>
      <a href="/shop" class="btn btn-out">Shop all gifts</a>
    </main>
  </body>
</html>
`
      await writeFile(resolve(outDir, '404.html'), notFoundHtml, 'utf8')
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const rawSiteUrl = (env.VITE_SITE_URL || (mode === 'production' ? 'https://giftora-rouge.vercel.app' : '')).trim()
  const siteUrl = rawSiteUrl.replace(/\/$/, '')
  const supabaseUrl = (env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '')
  const anonKey = (env.VITE_SUPABASE_ANON_KEY || '').trim()
  const allowIndexing = mode === 'production' ? env.VITE_ALLOW_INDEXING !== 'false' : env.VITE_ALLOW_INDEXING === 'true'

  return {
    plugins: [
      react(),
      tailwindcss(),
      brandHtml(siteUrl, supabaseUrl),
      seoFiles(siteUrl, allowIndexing, supabaseUrl, anonKey),
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|react-router)/, priority: 2 },
              { name: 'supabase', test: /node_modules[\\/]@supabase/, priority: 2 },
            ],
          },
        },
      },
    },
    test: { include: ['tests/**/*.test.js'] },
  }
})
