/**
 * Brand identity. This is the only file to edit when the name, logo or colours change.
 * vite.config.js also reads it, so page titles and CSS colours update with it.
 */
export const brand = {
  name: 'GIFTORA',
  tagline: 'Make every moment gift-worthy.',
  description:
    'Premium gift hampers for birthdays, anniversaries and corporate gifting, for customers in Coimbatore and across Tamil Nadu.',

  /**
   * Final logo not supplied yet. Put the file in /public and set
   * { src: '/logo.svg', width: 140, height: 36 }. Until then the name is set as plain type.
   */
  logo: null,

  /** The two brand colours come from the box itself: sapphire velvet and rose satin ribbon. */
  colors: {
    ivory: '#FFFFFF', // page background
    paper: '#FFFFFF', // cards and inputs
    line: '#E3E3EC', // hairlines
    charcoal: '#161D3F', // navy ink for text and the footer
    muted: '#5B617F', // secondary text
    champagne: '#B23363', // accent borders
    'champagne-deep': '#B23363', // small highlighted text

    pink: '#B23363', // deep rose, readable as text on white
    satin: '#EFBFCB', // ribbon rose, always under navy text
    blush: '#FBF0F3', // pale rose section
    blue: '#1D2F7C', // sapphire, main buttons and hero
    sky: '#EFF1F9', // pale blue section
  },
}
