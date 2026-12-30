import { useEffect } from 'react'
import { brand } from '../config/brand.js'
import { formatSeoDescription, formatSeoTitle } from '../lib/seoHelpers.js'

const siteUrl = (import.meta.env.VITE_SITE_URL || '').replace(/\/$/, '')
const absolute = (path) => (/^https?:/.test(path) ? path : (siteUrl || window.location.origin) + path)

function setTag(selector, create, attr, value) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.head.appendChild(Object.assign(document.createElement(create.tag), create.props))
    if (create.property) el.setAttribute('property', create.property)
  }
  el.setAttribute(attr, value)
}

/** Sets title, description, canonical, Open Graph, Twitter cards and structured data for a page. */
export function useSeo({ title, description = brand.description, image = '/images/site/share.jpg', noindex = false, jsonLd }) {
  const fullTitle = formatSeoTitle(title, {
    brandName: brand.name,
    fallback: brand.seoTitle || `${brand.name} | ${brand.tagline}`,
    noindex,
  })
  const resolvedDescription = formatSeoDescription(description, { fallback: brand.description, noindex })
  const ld = jsonLd ? JSON.stringify(jsonLd).replace(/</g, '\\u003c') : ''

  useEffect(() => {
    document.title = fullTitle
    const url = absolute(window.location.pathname)
    const ogImage = absolute(image)
    const og = (property, value) => setTag(`meta[property="${property}"]`, { tag: 'meta', property }, 'content', value)
    setTag('meta[name="description"]', { tag: 'meta', props: { name: 'description' } }, 'content', resolvedDescription)
    setTag('meta[name="robots"]', { tag: 'meta', props: { name: 'robots' } }, 'content', noindex ? 'noindex' : 'index,follow')
    setTag('link[rel="canonical"]', { tag: 'link', props: { rel: 'canonical' } }, 'href', url)
    og('og:title', fullTitle)
    og('og:description', resolvedDescription)
    og('og:url', url)
    og('og:image', ogImage)
    setTag('meta[name="twitter:title"]', { tag: 'meta', props: { name: 'twitter:title' } }, 'content', fullTitle)
    setTag('meta[name="twitter:description"]', { tag: 'meta', props: { name: 'twitter:description' } }, 'content', resolvedDescription)
    setTag('meta[name="twitter:image"]', { tag: 'meta', props: { name: 'twitter:image' } }, 'content', ogImage)

    if (!ld) return undefined
    const script = Object.assign(document.createElement('script'), { type: 'application/ld+json', textContent: ld })
    document.head.appendChild(script)
    return () => script.remove()
  }, [fullTitle, resolvedDescription, image, noindex, ld])
}
