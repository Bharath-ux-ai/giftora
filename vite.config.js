import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { brand } from './src/config/brand.js'
import { categories } from './src/data/categories.js'
import { products } from './src/data/products.js'

/** Writes brand values into index.html, so there is no flash of unbranded colour. */
function brandHtml(siteUrl, supabaseUrl) {
  const vars = Object.entries(brand.colors).map(([k, v]) => `--brand-${k}:${v}`).join(';')
  const values = {
    BRAND_NAME: brand.name,
    BRAND_TAGLINE: brand.tagline,
    BRAND_DESCRIPTION: brand.description,
    BRAND_THEME: brand.colors.ivory,
    SITE_URL: siteUrl,
  }
  let supabaseOrigin = ''
  try {
    supabaseOrigin = supabaseUrl ? new URL(supabaseUrl).origin : ''
  } catch {
    supabaseOrigin = ''
  }
  const tags = [{ tag: 'style', children: `:root{${vars}}`, injectTo: 'head-prepend' }]
  if (supabaseOrigin) {
    tags.push(
      { tag: 'link', attrs: { rel: 'preconnect', href: supabaseOrigin, crossorigin: '' }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'dns-prefetch', href: supabaseOrigin }, injectTo: 'head' },
    )
  }
  return {
    name: 'brand-html',
    transformIndexHtml: (html) => ({
      html: html.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? ''),
      tags,
    }),
  }
}

/**
 * Emits robots.txt and sitemap.xml. Search engines stay blocked until
 * VITE_ALLOW_INDEXING=true, so the demo catalogue cannot be indexed by accident.
 */
function seoFiles(siteUrl, allowIndexing) {
  return {
    name: 'seo-files',
    generateBundle() {
      const live = allowIndexing && siteUrl
      const robots = live
        ? `User-agent: *\nDisallow: /account\nDisallow: /cart\nDisallow: /checkout\nDisallow: /admin\n\nSitemap: ${siteUrl}/sitemap.xml\n`
        : 'User-agent: *\nDisallow: /\n'
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
      if (!siteUrl) return
      const paths = [
        '/', '/shop', '/contact', '/faq', '/privacy', '/terms', '/shipping-returns',
        ...categories.map((c) => `/category/${c.slug}`),
        ...products.filter((p) => p.active).map((p) => `/product/${p.slug}`),
      ]
      const urls = paths.map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = (env.VITE_SITE_URL || '').replace(/\/$/, '')
  return {
    plugins: [
      react(),
      tailwindcss(),
      brandHtml(siteUrl, (env.VITE_SUPABASE_URL || '').trim()),
      seoFiles(siteUrl, env.VITE_ALLOW_INDEXING === 'true'),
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
