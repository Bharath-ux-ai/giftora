/**
 * DEMO CATALOGUE: 24 sample products. Everything here is invented and safe to edit.
 * Prices are whole rupees and are what the page shows. In Phase 3 this list becomes
 * seed data for the database, which is then the only source of truth for prices and stock.
 */
export const products = [
  {
    id: 'demo-01',
    slug: 'bloom-box',
    sku: 'GFT-BDY-001',
    name: 'Morning Bloom Box',
    category: 'birthday',
    description: 'A posy laid in a peach keepsake box, so the flowers are the first thing they see when the lid lifts.',
    inside: ['Hand-tied seasonal posy', 'Peach keepsake box', 'Printed care card'],
    occasions: ['birthday', 'thank-you', 'get-well'],
    variants: [
      { id: 'bloom-box-1', name: 'Standard', sku: 'GFT-BDY-001', price: 1899, salePrice: null, stock: 14 }
    ],
    images: [
      { name: 'products/bloom-box-1', alt: 'Peach box opened to show a posy of orange and yellow flowers' },
      { name: 'products/bloom-box-2', alt: 'Flower box beside a tall vase of pink and red blooms' },
      { name: 'products/bloom-box-3', alt: 'Morning Bloom Box, close view' }
    ],
    weightGrams: 900,
    dimensionsCm: [34, 24, 12],
    featured: true,
    bestseller: true,
    isNew: false,
    active: true
  },
  {
    id: 'demo-02',
    slug: 'breakfast-crate',
    sku: 'GFT-BDY-002',
    name: 'Birthday Breakfast Crate',
    category: 'birthday',
    description: 'A wooden crate with leather handles, packed with everything a slow birthday morning needs.',
    inside: ['Butter croissants and pastries', 'Fruit preserve', 'Yogurt pot', 'Fresh flowers', 'Reusable wooden crate'],
    occasions: ['birthday', 'housewarming'],
    variants: [
      { id: 'breakfast-crate-1', name: 'For two', sku: 'GFT-BDY-002-1', price: 2799, salePrice: 2499, stock: 9 },
      { id: 'breakfast-crate-2', name: 'For four', sku: 'GFT-BDY-002-2', price: 4199, salePrice: 3899, stock: 4 }
    ],
    images: [
      { name: 'products/breakfast-crate-1', alt: 'Wooden crate filled with pastries, preserves and flowers' },
      { name: 'products/breakfast-crate-2', alt: 'Birthday Breakfast Crate, close view' }
    ],
    weightGrams: 2600,
    dimensionsCm: [36, 26, 18],
    featured: true,
    bestseller: true,
    isNew: true,
    active: true
  },
  {
    id: 'demo-03',
    slug: 'tea-for-one',
    sku: 'GFT-BDY-003',
    name: 'Tea for One Box',
    category: 'birthday',
    description: 'A mug, a notebook, good chocolate and a small ceramic friend to keep them company.',
    inside: ['Ceramic mug', 'Lined notebook', 'Almond chocolate bar', 'Lemon tea', 'Mini planter'],
    occasions: ['birthday', 'get-well', 'thank-you'],
    variants: [
      { id: 'tea-for-one-1', name: 'Standard', sku: 'GFT-BDY-003', price: 1499, salePrice: null, stock: 22 }
    ],
    images: [
      { name: 'products/tea-for-one-1', alt: 'Turquoise gift box with a mug, notebook, chocolate and small planter' },
      { name: 'products/tea-for-one-2', alt: 'Tea for One Box, close view' }
    ],
    weightGrams: 1100,
    dimensionsCm: [28, 28, 12],
    featured: false,
    bestseller: false,
    isNew: true,
    active: true
  },
  {
    id: 'demo-04',
    slug: 'picnic-crate',
    sku: 'GFT-BDY-004',
    name: 'Garden Picnic Crate',
    category: 'birthday',
    description: 'Cookies, fruit and flowers in a slatted crate that is ready to carry straight outside.',
    inside: ['Assorted cookies', 'Seasonal fruit', 'Bottled juice', 'Fresh lilies', 'Slatted wooden crate'],
    occasions: ['birthday', 'anniversary', 'housewarming'],
    variants: [
      { id: 'picnic-crate-1', name: 'Standard', sku: 'GFT-BDY-004', price: 3299, salePrice: null, stock: 6 }
    ],
    images: [
      { name: 'products/picnic-crate-1', alt: 'Slatted wooden crate with cookies, grapes, juice and pink lilies' },
      { name: 'products/picnic-crate-2', alt: 'Garden Picnic Crate, close view' }
    ],
    weightGrams: 3200,
    dimensionsCm: [40, 28, 20],
    featured: true,
    bestseller: false,
    isNew: false,
    active: true
  },
  {
    id: 'demo-05',
    slug: 'confetti-box',
    sku: 'GFT-BDY-005',
    name: 'Confetti Surprise Box',
    category: 'birthday',
    description: 'A magenta box with a gold ribbon. Choose sweet or savoury and we fill it to match.',
    inside: ['Six wrapped treats', 'Foil confetti', 'Gold satin ribbon'],
    occasions: ['birthday'],
    variants: [
      { id: 'confetti-box-1', name: 'Sweet', sku: 'GFT-BDY-005-1', price: 1299, salePrice: 1099, stock: 18 },
      { id: 'confetti-box-2', name: 'Savoury', sku: 'GFT-BDY-005-2', price: 1299, salePrice: 1099, stock: 12 }
    ],
    images: [
      { name: 'products/confetti-box-1', alt: 'Magenta gift box with a gold ribbon surrounded by confetti' },
      { name: 'products/confetti-box-2', alt: 'Confetti Surprise Box, close view' }
    ],
    weightGrams: 700,
    dimensionsCm: [26, 20, 8],
    featured: false,
    bestseller: true,
    isNew: false,
    active: true
  },
  {
    id: 'demo-06',
    slug: 'ribbon-parcel',
    sku: 'GFT-BDY-006',
    name: 'The Ribbon Parcel',
    category: 'birthday',
    description: 'Kraft paper, a generous pink bow and a small stack of treats inside. Simple and cheerful.',
    inside: ['Butter cookies', 'Milk chocolate', 'Kraft gift box'],
    occasions: ['birthday', 'thank-you'],
    variants: [
      { id: 'ribbon-parcel-1', name: 'Standard', sku: 'GFT-BDY-006', price: 999, salePrice: null, stock: 0 }
    ],
    images: [
      { name: 'products/ribbon-parcel-1', alt: 'Kraft paper parcel tied with a bright pink ribbon' },
      { name: 'products/ribbon-parcel-2', alt: 'Close view of a gold cord on brown paper' },
      { name: 'products/ribbon-parcel-3', alt: 'The Ribbon Parcel, close view' }
    ],
    weightGrams: 600,
    dimensionsCm: [24, 24, 10],
    featured: false,
    bestseller: false,
    isNew: false,
    active: true
  },
  {
    id: 'demo-07',
    slug: 'berry-heart',
    sku: 'GFT-ANV-001',
    name: 'Berry Heart Box',
    category: 'anniversary',
    description: 'Chocolate-dipped strawberries beside fresh lilies in a heart-shaped box. Best eaten the same day.',
    inside: ['Eight dipped strawberries', 'Fresh lilies', 'Heart-shaped keepsake box'],
    occasions: ['anniversary', 'birthday'],
    variants: [
      { id: 'berry-heart-1', name: 'Standard', sku: 'GFT-ANV-001', price: 2199, salePrice: null, stock: 8 }
    ],
    images: [
      { name: 'products/berry-heart-1', alt: 'Heart-shaped box with chocolate-dipped strawberries and pink lilies' },
      { name: 'products/berry-heart-2', alt: 'Berry Heart Box, close view' }
    ],
    weightGrams: 800,
    dimensionsCm: [26, 26, 10],
    featured: true,
    bestseller: true,
    isNew: false,
    active: true
  },
  {
    id: 'demo-08',
    slug: 'linen-evening',
    sku: 'GFT-ANV-002',
    name: 'Linen Evening Basket',
    category: 'anniversary',
    description: 'A woven basket with a candle, a journal and a wide ivory ribbon. Made for an evening at home.',
    inside: ['Amber glass candle', 'Hardbound journal', 'Linen-wrapped soap', 'Woven basket'],
    occasions: ['anniversary', 'wedding', 'housewarming'],
    variants: [
      { id: 'linen-evening-1', name: 'Standard', sku: 'GFT-ANV-002', price: 3499, salePrice: null, stock: 11 }
    ],
    images: [
      { name: 'products/linen-evening-1', alt: 'Woven basket with a white journal and candle, tied with an ivory ribbon' },
      { name: 'products/linen-evening-2', alt: 'Linen Evening Basket, close view' }
    ],
    weightGrams: 1900,
    dimensionsCm: [38, 30, 14],
    featured: true,
    bestseller: true,
    isNew: true,
    active: true
  },
  {
    id: 'demo-09',
    slug: 'rose-garden',
    sku: 'GFT-ANV-003',
    name: 'Rose Garden Set',
    category: 'anniversary',
    description: 'Three nested white boxes trimmed in rose gold, to be opened one after the other.',
    inside: ['Rose tea', 'Dried rose posy', 'Assorted chocolates', 'Three nested boxes'],
    occasions: ['anniversary', 'wedding'],
    variants: [
      { id: 'rose-garden-1', name: 'Standard', sku: 'GFT-ANV-003', price: 4299, salePrice: 3899, stock: 5 }
    ],
    images: [
      { name: 'products/rose-garden-1', alt: 'Stack of white gift boxes with blush ribbons and dried roses' },
      { name: 'products/rose-garden-2', alt: 'Two people holding a white box tied with pink ribbon' },
      { name: 'products/rose-garden-3', alt: 'Rose Garden Set, close view' }
    ],
    weightGrams: 2400,
    dimensionsCm: [40, 30, 24],
    featured: true,
    bestseller: false,
    isNew: false,
    active: true
  },
  {
    id: 'demo-10',
    slug: 'satin-keepsake',
    sku: 'GFT-ANV-004',
    name: 'Satin Bow Keepsake',
    category: 'anniversary',
    description: 'A patterned keepsake box closed with a champagne satin bow. The box is worth keeping too.',
    inside: ['Scented candle', 'Silk pouch', 'Chocolate truffles', 'Keepsake box'],
    occasions: ['anniversary', 'wedding', 'thank-you'],
    variants: [
      { id: 'satin-keepsake-1', name: 'Standard', sku: 'GFT-ANV-004', price: 2599, salePrice: null, stock: 13 }
    ],
    images: [
      { name: 'products/satin-keepsake-1', alt: 'Patterned box with a champagne satin bow on linen' },
      { name: 'products/satin-keepsake-2', alt: 'Satin Bow Keepsake, close view' }
    ],
    weightGrams: 1200,
    dimensionsCm: [24, 24, 12],
    featured: false,
    bestseller: false,
    isNew: true,
    active: true
  },
  {
    id: 'demo-11',
    slug: 'chocolatier-selection',
    sku: 'GFT-CHO-001',
    name: 'Chocolatier Selection',
    category: 'chocolate-treats',
    description: 'Dark, milk and white chocolates with nut, caramel and fruit centres.',
    inside: ['Assorted filled chocolates', 'Flavour guide'],
    occasions: ['birthday', 'anniversary', 'thank-you'],
    variants: [
      { id: 'chocolatier-selection-1', name: '12 pieces', sku: 'GFT-CHO-001-1', price: 1599, salePrice: null, stock: 26 },
      { id: 'chocolatier-selection-2', name: '24 pieces', sku: 'GFT-CHO-001-2', price: 2899, salePrice: null, stock: 15 }
    ],
    images: [
      { name: 'products/chocolatier-selection-1', alt: 'Gold tray of assorted filled chocolates' },
      { name: 'products/chocolatier-selection-2', alt: 'Close view of decorated chocolates in paper cups' },
      { name: 'products/chocolatier-selection-3', alt: 'Chocolatier Selection, close view' }
    ],
    weightGrams: 450,
    dimensionsCm: [28, 20, 4],
    featured: true,
    bestseller: true,
    isNew: false,
    active: true
  },
  {
    id: 'demo-12',
    slug: 'signature-thirty',
    sku: 'GFT-CHO-002',
    name: 'The Thirty Box',
    category: 'chocolate-treats',
    description: 'Thirty square chocolates in a matt black box. Some finished with gold leaf.',
    inside: ['Thirty ganache squares', 'Matt black presentation box'],
    occasions: ['thank-you', 'work', 'anniversary'],
    variants: [
      { id: 'signature-thirty-1', name: 'Standard', sku: 'GFT-CHO-002', price: 2399, salePrice: null, stock: 17 }
    ],
    images: [
      { name: 'products/signature-thirty-1', alt: 'Black box holding thirty square chocolates' },
      { name: 'products/signature-thirty-2', alt: 'Open box of gold-flecked chocolate squares' },
      { name: 'products/signature-thirty-3', alt: 'The Thirty Box, close view' }
    ],
    weightGrams: 620,
    dimensionsCm: [30, 26, 4],
    featured: false,
    bestseller: true,
    isNew: false,
    active: true
  },
  {
    id: 'demo-13',
    slug: 'grand-cabinet',
    sku: 'GFT-CHO-003',
    name: 'Grand Chocolate Cabinet',
    category: 'chocolate-treats',
    description: 'A red cabinet of bars, clusters and nut-topped slabs, for a table full of people.',
    inside: ['Pistachio slabs', 'Dipped orange peel', 'Nut clusters', 'Praline bars'],
    occasions: ['wedding', 'work', 'housewarming'],
    variants: [
      { id: 'grand-cabinet-1', name: 'Standard', sku: 'GFT-CHO-003', price: 3799, salePrice: null, stock: 4 }
    ],
    images: [
      { name: 'products/grand-cabinet-1', alt: 'Red presentation box with nut-topped chocolates in compartments' },
      { name: 'products/grand-cabinet-2', alt: 'Tray of milk and dark chocolates with gold foil' },
      { name: 'products/grand-cabinet-3', alt: 'Grand Chocolate Cabinet, close view' }
    ],
    weightGrams: 1300,
    dimensionsCm: [34, 34, 8],
    featured: true,
    bestseller: false,
    isNew: true,
    active: true
  },
  {
    id: 'demo-14',
    slug: 'patisserie-tray',
    sku: 'GFT-CHO-004',
    name: 'Petite Pâtisserie Tray',
    category: 'chocolate-treats',
    description: 'A slim window tray of tiny bakes. Good for a doorstep visit or an office afternoon.',
    inside: ['Mini croissants', 'Macarons', 'Shortbread', 'Fruit tartlets'],
    occasions: ['thank-you', 'birthday', 'housewarming'],
    variants: [
      { id: 'patisserie-tray-1', name: 'Standard', sku: 'GFT-CHO-004', price: 1399, salePrice: 1199, stock: 12 }
    ],
    images: [
      { name: 'products/patisserie-tray-1', alt: 'Slim white tray of miniature pastries on a pink napkin' },
      { name: 'products/patisserie-tray-2', alt: 'Petite Pâtisserie Tray, close view' }
    ],
    weightGrams: 550,
    dimensionsCm: [32, 14, 6],
    featured: false,
    bestseller: false,
    isNew: true,
    active: true
  },
  {
    id: 'demo-15',
    slug: 'midnight-truffles',
    sku: 'GFT-CHO-005',
    name: 'Midnight Truffle Tin',
    category: 'chocolate-treats',
    description: 'Hand-rolled truffles in cocoa, coconut and hazelnut, packed in a deep teal tin.',
    inside: ['Fifteen truffles', 'Reusable tin'],
    occasions: ['anniversary', 'thank-you'],
    variants: [
      { id: 'midnight-truffles-1', name: 'Standard', sku: 'GFT-CHO-005', price: 1799, salePrice: null, stock: 19 }
    ],
    images: [
      { name: 'products/midnight-truffles-1', alt: 'Teal tin of truffles with cocoa scattered around it' },
      { name: 'products/midnight-truffles-2', alt: 'Rows of hand-rolled truffles and chocolate squares' },
      { name: 'products/midnight-truffles-3', alt: 'Midnight Truffle Tin, close view' }
    ],
    weightGrams: 500,
    dimensionsCm: [26, 18, 5],
    featured: false,
    bestseller: false,
    isNew: false,
    active: true
  },
  {
    id: 'demo-16',
    slug: 'slow-sunday',
    sku: 'GFT-SLF-001',
    name: 'Slow Sunday Set',
    category: 'self-care',
    description: 'A handmade soap, a wooden brush and a cotton towel. Nothing to plug in.',
    inside: ['Handmade soap', 'Ceramic soap dish', 'Wooden body brush', 'Cotton hand towel'],
    occasions: ['get-well', 'thank-you', 'birthday'],
    variants: [
      { id: 'slow-sunday-1', name: 'Standard', sku: 'GFT-SLF-001', price: 2299, salePrice: null, stock: 15 }
    ],
    images: [
      { name: 'products/slow-sunday-1', alt: 'Soap on a ceramic dish with a wooden brush and white towel' },
      { name: 'products/slow-sunday-2', alt: 'Slow Sunday Set, close view' }
    ],
    weightGrams: 1000,
    dimensionsCm: [30, 24, 10],
    featured: true,
    bestseller: true,
    isNew: false,
    active: true
  },
  {
    id: 'demo-17',
    slug: 'rosemary-ritual',
    sku: 'GFT-SLF-002',
    name: 'Rosemary Ritual Hamper',
    category: 'self-care',
    description: 'A rosemary and linen candle with rolled towels and a brush, for a bath that takes its time.',
    inside: ['Rosemary and linen candle', 'Three cotton face towels', 'Bamboo brush', 'Pumice stone'],
    occasions: ['get-well', 'anniversary', 'birthday'],
    variants: [
      { id: 'rosemary-ritual-1', name: 'Standard', sku: 'GFT-SLF-002', price: 2899, salePrice: 2599, stock: 10 }
    ],
    images: [
      { name: 'products/rosemary-ritual-1', alt: 'Amber candle beside rolled white towels and a brush' },
      { name: 'products/rosemary-ritual-2', alt: 'Candle and brush arranged with white orchids' },
      { name: 'products/rosemary-ritual-3', alt: 'Rosemary Ritual Hamper, close view' }
    ],
    weightGrams: 1800,
    dimensionsCm: [34, 26, 16],
    featured: false,
    bestseller: true,
    isNew: true,
    active: true
  },
  {
    id: 'demo-18',
    slug: 'bath-salts-trio',
    sku: 'GFT-SLF-003',
    name: 'Bath Salts Trio',
    category: 'self-care',
    description: 'Three jars of mineral bath salts, one each for the morning, the evening and the weekend.',
    inside: ['Three 250 g jars', 'Wooden scoop'],
    occasions: ['thank-you', 'get-well'],
    variants: [
      { id: 'bath-salts-trio-1', name: 'Standard', sku: 'GFT-SLF-003', price: 1199, salePrice: null, stock: 24 }
    ],
    images: [
      { name: 'products/bath-salts-trio-1', alt: 'Three glass jars of bath salts on marble' },
      { name: 'products/bath-salts-trio-2', alt: 'Wooden crate of natural bath essentials' },
      { name: 'products/bath-salts-trio-3', alt: 'Bath Salts Trio, close view' }
    ],
    weightGrams: 900,
    dimensionsCm: [22, 16, 8],
    featured: false,
    bestseller: false,
    isNew: false,
    active: true
  },
  {
    id: 'demo-19',
    slug: 'home-fragrance',
    sku: 'GFT-SLF-004',
    name: 'Home Fragrance Collection',
    category: 'self-care',
    description: 'Diffusers, candles and hand wash in one floral scent, enough for every room.',
    inside: ['Two reed diffusers', 'Two candles', 'Hand wash and lotion', 'Room spray'],
    occasions: ['housewarming', 'wedding'],
    variants: [
      { id: 'home-fragrance-1', name: 'Night garden', sku: 'GFT-SLF-004-1', price: 4499, salePrice: null, stock: 3 },
      { id: 'home-fragrance-2', name: 'White tea', sku: 'GFT-SLF-004-2', price: 4499, salePrice: null, stock: 7 }
    ],
    images: [
      { name: 'products/home-fragrance-1', alt: 'Collection of grey floral diffusers, candles and hand wash' },
      { name: 'products/home-fragrance-2', alt: 'Home Fragrance Collection, close view' }
    ],
    weightGrams: 2800,
    dimensionsCm: [42, 32, 26],
    featured: true,
    bestseller: false,
    isNew: true,
    active: true
  },
  {
    id: 'demo-20',
    slug: 'boardroom-pair',
    sku: 'GFT-CRP-001',
    name: 'The Boardroom Pair',
    category: 'corporate',
    description: 'Two rigid boxes, one marble and one charcoal. Give them together or to two people.',
    inside: ['Leather-look desk notebook', 'Metal pen', 'Roasted coffee', 'Assorted nuts'],
    occasions: ['work', 'thank-you'],
    variants: [
      { id: 'boardroom-pair-1', name: 'Standard', sku: 'GFT-CRP-001', price: 4999, salePrice: null, stock: 20 }
    ],
    images: [
      { name: 'products/boardroom-pair-1', alt: 'Marble and charcoal gift boxes with rose gold bows' },
      { name: 'products/boardroom-pair-2', alt: 'Grey box with a wide gold bow' },
      { name: 'products/boardroom-pair-3', alt: 'The Boardroom Pair, close view' }
    ],
    weightGrams: 2600,
    dimensionsCm: [40, 22, 22],
    featured: true,
    bestseller: true,
    isNew: false,
    active: true
  },
  {
    id: 'demo-21',
    slug: 'welcome-bag',
    sku: 'GFT-CRP-002',
    name: 'New Joiner Welcome Bag',
    category: 'corporate',
    description: 'A deep brown bag with a handwritten tag, ready to be on the desk before they arrive.',
    inside: ['Notebook', 'Ceramic mug', 'Filter coffee', 'Name tag'],
    occasions: ['work'],
    variants: [
      { id: 'welcome-bag-1', name: 'Single', sku: 'GFT-CRP-002-1', price: 1349, salePrice: null, stock: 60 },
      { id: 'welcome-bag-2', name: 'Set of 10', sku: 'GFT-CRP-002-2', price: 12849, salePrice: null, stock: 6 }
    ],
    images: [
      { name: 'products/welcome-bag-1', alt: 'Row of brown gift bags with ribbon and handwritten tags' },
      { name: 'products/welcome-bag-2', alt: 'New Joiner Welcome Bag, close view' }
    ],
    weightGrams: 800,
    dimensionsCm: [24, 30, 10],
    featured: false,
    bestseller: false,
    isNew: true,
    active: true
  },
  {
    id: 'demo-22',
    slug: 'blue-ribbon',
    sku: 'GFT-CRP-003',
    name: 'Blue Ribbon Client Gift',
    category: 'corporate',
    description: 'Navy wrap and a silver bow, with dry fruit and coffee inside. Suits a formal thank you.',
    inside: ['Premium dry fruit', 'Filter coffee', 'Copper tumbler'],
    occasions: ['work', 'thank-you'],
    variants: [
      { id: 'blue-ribbon-1', name: 'Standard', sku: 'GFT-CRP-003', price: 2999, salePrice: null, stock: 18 }
    ],
    images: [
      { name: 'products/blue-ribbon-1', alt: 'Navy gift box with a silver bow on a pale blue background' },
      { name: 'products/blue-ribbon-2', alt: 'Many navy and black boxes with blue bows' },
      { name: 'products/blue-ribbon-3', alt: 'Blue Ribbon Client Gift, close view' }
    ],
    weightGrams: 1500,
    dimensionsCm: [30, 24, 14],
    featured: false,
    bestseller: false,
    isNew: false,
    active: true
  },
  {
    id: 'demo-23',
    slug: 'signature-candle',
    sku: 'GFT-PRS-001',
    name: 'Signature Name Candle',
    category: 'personalized',
    description: 'A poured candle in a hinged box, with a name or a date on the glass.',
    inside: ['Poured soy candle', 'Hinged presentation box', 'Name or date on the glass'],
    occasions: ['birthday', 'wedding', 'housewarming', 'thank-you'],
    personalizationLabel: 'Name on the glass',
    personalizationMaxLength: 24,
    variants: [
      { id: 'signature-candle-1', name: 'Vanilla and amber', sku: 'GFT-PRS-001-1', price: 1699, salePrice: null, stock: 16 },
      { id: 'signature-candle-2', name: 'Jasmine', sku: 'GFT-PRS-001-2', price: 1699, salePrice: null, stock: 2 }
    ],
    images: [
      { name: 'products/signature-candle-1', alt: 'Unbranded frosted candle inside an open cream and champagne hinged gift box' },
      { name: 'products/signature-candle-2', alt: 'Signature Name Candle jar and presentation box, close view' }
    ],
    weightGrams: 700,
    dimensionsCm: [14, 14, 18],
    featured: false,
    bestseller: true,
    isNew: true,
    active: true
  },
  {
    id: 'demo-24',
    slug: 'monogram-box',
    sku: 'GFT-PRS-002',
    name: 'Monogram Keepsake Box',
    category: 'personalized',
    description: 'A large white box with an olive ribbon and their initials on the lid. Filled to suit them.',
    inside: ['Keepsake box with initials', 'Scented candle', 'Chocolates', 'Greeting card'],
    occasions: ['wedding', 'anniversary', 'birthday'],
    personalizationLabel: 'Initials or name for the lid',
    personalizationMaxLength: 18,
    variants: [
      { id: 'monogram-box-1', name: 'Standard', sku: 'GFT-PRS-002', price: 3199, salePrice: null, stock: 7 }
    ],
    images: [
      { name: 'products/monogram-box-1', alt: 'Large white box with an olive ribbon beside a protea' },
      { name: 'products/monogram-box-2', alt: 'Close view of an olive ribbon on a white box' },
      { name: 'products/monogram-box-3', alt: 'Monogram Keepsake Box, close view' }
    ],
    weightGrams: 1600,
    dimensionsCm: [36, 28, 14],
    featured: true,
    bestseller: false,
    isNew: false,
    active: true
  }
]
