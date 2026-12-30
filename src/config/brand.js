/**
 * Brand identity for Wrapbloom — matched to the Wrapbloom Brand Guidelines.
 * vite.config.js also reads this file for HTML metadata and CSS colour variables.
 */
export const brand = {
  name: 'Wrapbloom',
  tagline: 'Curated With Love',
  seoTitle: 'Wrapbloom | Luxury Gift Hampers — Curated With Love',
  domain: 'www.wrapbloom.in',
  description:
    'Luxury gift hampers for birthdays, anniversaries & corporate gifting — hand-wrapped in Bellari, delivered across Karnataka & Tamil Nadu.',

  /**
   * Wrapbloom monogram (compressed WebP for fast initial paint).
   */
  logo: {
    src: '/logo-wb.webp',
    alt: 'Wrapbloom monogram',
    width: 256,
    height: 194,
  },

  /** Palette tokens from the Wrapbloom Brand Guidelines (Pearl, Orchid, Taupe, Peony, Blush Silk, Champagne Gold, Ink Plum). */
  colors: {
    ivory: '#F8F4F2', // Pearl: dominant background (60%)
    paper: '#FFFFFF', // Crisp white card & input surface
    line: '#E6DCE1', // Taupe-tinted hairline border
    charcoal: '#2A0E31', // Ink Plum: high-contrast text & dark bands (15.9:1 on Pearl)
    muted: '#6C5F66', // Taupe (darkened subtly for WCAG AA legibility on Pearl/White)
    champagne: '#C9922B', // Champagne Gold: foil accents & subtle borders
    'champagne-deep': '#8F6213', // Deep gold for readable small highlights on light backgrounds

    pink: '#C42E6D', // Readable Peony rose for text links & white badge labels
    peony: '#EC5B97', // Brand Peony pink for bright accents & underlines
    satin: '#F7C6DB', // Rose satin ribbon band
    blush: '#FBE3EE', // Blush Silk: panels, hover washes & cards
    blue: '#4A1259', // Deep Plum: rich dark orchid tone for buttons, active pills & headings
    sky: '#FBE3EE', // Blush Silk soft tint background
  },
}
