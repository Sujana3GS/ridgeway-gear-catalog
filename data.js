/**
 * data.js
 * Product catalog data + a lightweight inline-SVG "image" generator.
 * Using inline SVG instead of image files keeps the deployed bundle
 * small and avoids extra network requests (asset optimization).
 */

const PRODUCTS = [
  { id: 1,  name: 'Ridge 40 Trail Pack',      category: 'packs',   price: 129.00, blurb: 'A 40L top-loader built for multi-day routes.', stock: 6,  tone: '#5B6F55' },
  { id: 2,  name: 'Summit 65 Expedition Pack', category: 'packs',   price: 219.00, blurb: 'Load-bearing frame for week-long carries.',      stock: 3,  tone: '#3F5749' },
  { id: 3,  name: 'Daybreak 20 Hydration Pack',category: 'packs',   price: 74.00,  blurb: 'A slim 20L pack with a 2L reservoir sleeve.',     stock: 12, tone: '#7A8B6F' },
  { id: 4,  name: 'Fieldglass 8x32 Binoculars',category: 'optics',  price: 189.00, blurb: 'Compact glass for fast-moving wildlife.',         stock: 5,  tone: '#4A5D6B' },
  { id: 5,  name: 'Longview Spotting Scope',   category: 'optics',  price: 349.00, blurb: '20-60x zoom with a tripod-ready mount.',          stock: 2,  tone: '#2E4450' },
  { id: 6,  name: 'Nightwatch Headlamp',       category: 'optics',  price: 39.00,  blurb: '350-lumen beam with a red night-vision mode.',    stock: 20, tone: '#5E5A44' },
  { id: 7,  name: 'Basecamp Folding Trowel',   category: 'tools',   price: 18.00,  blurb: 'A packable trowel for durable travel.',           stock: 30, tone: '#8A6A4B' },
  { id: 8,  name: 'Switchback Multi-Tool',     category: 'tools',   price: 54.00,  blurb: 'Fourteen tools in a single locking frame.',       stock: 15, tone: '#6B5B45' },
  { id: 9,  name: 'Driftline Camp Stove',      category: 'tools',   price: 89.00,  blurb: 'Boils half a litre in under three minutes.',      stock: 8,  tone: '#7A4B3A' },
  { id: 10, name: 'Weatherline Shell Jacket',  category: 'apparel', price: 159.00, blurb: 'Waterproof, breathable, packs to fist-size.',     stock: 10, tone: '#3A4A5E' },
  { id: 11, name: 'Contour Merino Base Layer', category: 'apparel', price: 64.00,  blurb: 'Odour-resistant merino for cold starts.',         stock: 18, tone: '#5A4638' },
  { id: 12, name: 'Traverse Hiking Boots',     category: 'apparel', price: 179.00, blurb: 'Ankle support built for loose scree.',            stock: 7,  tone: '#4B3A2E' }
];

const CATEGORY_LABELS = {
  all: 'All gear',
  packs: 'Packs',
  optics: 'Optics',
  tools: 'Tools',
  apparel: 'Apparel'
};

/**
 * Builds a small inline SVG data URI used as a product "photo".
 * Doing this in code (rather than shipping image files) keeps the
 * project dependency-free and fast to load.
 */
function productImage(product){
  const initials = product.name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" role="img" aria-label="${product.name} product illustration">
      <rect width="320" height="240" fill="${product.tone}"/>
      <circle cx="160" cy="112" r="58" fill="rgba(255,255,255,0.12)"/>
      <text x="160" y="128" font-family="Georgia, serif" font-size="42" fill="#F3EFE6" text-anchor="middle">${initials}</text>
    </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function getProductById(id){
  return PRODUCTS.find(p => p.id === Number(id)) || null;
}

function formatPrice(amount, currency, rate){
  const converted = amount * (rate || 1);
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(converted);
  } catch (err) {
    return `${currency} ${converted.toFixed(2)}`;
  }
}