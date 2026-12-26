import { useEffect } from 'react'
import { brand } from '../config/brand.js'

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

/** Sets title, description, canonical, Open Graph and optional structured data for a page. */
export function useSeo({ title, description = brand.description, image = '/images/site/share.jpg', noindex = false, jsonLd }) {
  const fullTitle = title ? `${title} | ${brand.name}` : `${brand.name} | ${brand.tagline}`
  const ld = jsonLd ? JSON.stringify(jsonLd).replace(/</g, '\\u003c') : ''

  useEffect(() => {
    document.title = fullTitle
    const url = absolute(window.location.pathname)
    const og = (property, value) => setTag(`meta[property="${property}"]`, { tag: 'meta', property }, 'content', value)
    setTag('meta[name="description"]', { tag: 'meta', props: { name: 'description' } }, 'content', description)
    setTag('meta[name="robots"]', { tag: 'meta', props: { name: 'robots' } }, 'content', noindex ? 'noindex' : 'index,follow')
    setTag('link[rel="canonical"]', { tag: 'link', props: { rel: 'canonical' } }, 'href', url)
    og('og:title', fullTitle)
    og('og:description', description)
    og('og:url', url)
    og('og:image', absolute(image))

    if (!ld) return undefined
    const script = Object.assign(document.createElement('script'), { type: 'application/ld+json', textContent: ld })
    document.head.appendChild(script)
    return () => script.remove()
  }, [fullTitle, description, image, noindex, ld])
}
