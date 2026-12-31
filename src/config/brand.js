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
    width: 130,
    height: 98,
  },

  /** Baby Pink, Porcelain Cream, Soft Rose & Champagne Gold palette (replacing purple). */
  colors: {
    ivory: '#FFF9FB', // Porcelain Blush: calm soft background
    paper: '#FFFFFF', // Crisp white card & input surface
    line: '#F1D9E3', // Soft baby-pink tinted border
    charcoal: '#2D1722', // Deep Rosewood Espresso: sharp dark text & footer anchor
    muted: '#6E5360', // Soft Dusty Rosewood for secondary text
    champagne: '#C9922B', // Champagne Gold foil accents & borders
    'champagne-deep': '#8F6213', // Deep gold for readable accents on light surfaces

    pink: '#C44579', // Rose Pink for text links & sale badges
    peony: '#F497BE', // Soft Baby Pink bright ribbon & highlight dots
    satin: '#FAD9E6', // Baby Pink signature band & satin accents
    blush: '#FCEBF2', // Luminous Baby Pink panel & hover wash
    blue: '#B83D6F', // Rich Rose Pink for primary buttons & active tabs
    sky: '#FCEBF2', // Soft Baby Pink alert & card tint
  },
}
