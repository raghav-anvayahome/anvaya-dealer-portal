export const roundDown100 = (n) => Math.floor(n / 100) * 100;

const SOFA_SUBCAT_RULES = [
  { subcat: 'L Type Sofas',    keywords: ['l type', 'l-type'] },
  { subcat: 'Recliners',       keywords: ['recliner'] },
  { subcat: 'Sectional Sofas', keywords: ['sectional'] },
  { subcat: 'Luxury Sofas',    keywords: ['luxury'] },
  { subcat: 'Sofa Sets',       keywords: ['set'] },
];

export function getConfigSubcat(configName) {
  const lower = configName.toLowerCase();
  for (const rule of SOFA_SUBCAT_RULES) {
    if (rule.keywords.some(k => lower.includes(k))) return rule.subcat;
  }
  return null;
}


export const FABRICS = [
  { name: 'Ivory Linen', code: 'LN-101', color: '#F5F0E8', category: 'Linen' },
  { name: 'Slate Grey',  code: 'VL-204', color: '#8A9BAE', category: 'Velvet' },
  { name: 'Bark Brown',  code: 'LT-315', color: '#8B6F4E', category: 'Leatherette' },
  { name: 'Sage Green',  code: 'VT-088', color: '#8BA888', category: 'Velvet' },
  { name: 'Midnight',    code: 'VL-550', color: '#2C3551', category: 'Velvet' },
  { name: 'Blush Rose',  code: 'WV-212', color: '#D4A5A5', category: 'Woven' },
  { name: 'Camel Buff',  code: 'LT-280', color: '#C4924A', category: 'Leatherette' },
  { name: 'Charcoal',    code: 'VT-660', color: '#4A4A4A', category: 'Velvet' },
  { name: 'Cloud White', code: 'WV-010', color: '#EEE8DC', category: 'Woven' },
];

export const FABRIC_CATEGORIES = ['All', 'Linen', 'Velvet', 'Leatherette', 'Woven'];

export const fmt = (n) => '₹' + n.toLocaleString('en-IN');

export const CATEGORY_META = {
  sofas:      { heading: 'Sofas',         desc: 'Handcrafted upholstered sofas in premium fabrics' },
  chairs:     { heading: 'Chairs',        desc: 'Accent and lounge chairs for every space' },
  dining:     { heading: 'Dining Tables', desc: 'Solid wood dining sets for family moments' },
  beds:       { heading: 'Beds',          desc: 'Premium beds with storage and upholstered options' },
  mattresses: { heading: 'Mattresses',    desc: 'Orthopedic and luxury mattress collections' },
  storage:    { heading: 'Storage',       desc: 'Wardrobes, TV units and shelving' },
};

// Fetches the full catalog for a given dealer (by their auth user ID).
// Pass null for dealerId to use category default discounts (e.g. admin views).
// configs are { name, price, listPrice }; product.discountPct is the applied discount.
export async function fetchCatalog(supabase, dealerId) {
  const [{ data: products }, { data: categoryDefaults }, { data: dealerDiscounts }] = await Promise.all([
    supabase
      .from('products')
      .select('id, name, sku, category, icon, image_url, product_configs(id, config_name, sort_order, config_prices(price))')
      .eq('is_active', true)
      .order('sku'),
    supabase
      .from('category_defaults')
      .select('category, default_discount, discount_cap'),
    dealerId
      ? supabase.from('dealer_category_discounts').select('category, discount_pct').eq('dealer_id', dealerId)
      : Promise.resolve({ data: [] }),
  ]);

  if (!products) return {};

  const defaultMap = Object.fromEntries((categoryDefaults || []).map(d => [d.category, d.default_discount]));
  const capMap     = Object.fromEntries((categoryDefaults || []).map(d => [d.category, d.discount_cap]));
  const dealerMap  = Object.fromEntries((dealerDiscounts  || []).map(d => [d.category, d.discount_pct]));

  function getDiscount(category) {
    const raw = dealerMap[category] ?? defaultMap[category] ?? 0.25;
    const cap = capMap[category] ?? 0.40;
    return Math.min(raw, cap);
  }

  const catalog = {};

  for (const p of products) {
    const discount = getDiscount(p.category);
    const configs = (p.product_configs || [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(c => {
        const row = (c.config_prices || [])[0];
        if (!row) return null;
        const listPrice = row.price;
        return { name: c.config_name, price: roundDown100(listPrice * (1 - discount)), listPrice };
      })
      .filter(Boolean);

    if (configs.length === 0) continue;

    if (!catalog[p.category]) catalog[p.category] = { ...CATEGORY_META[p.category], products: [] };
    catalog[p.category].products.push({
      id: p.id,
      name: p.name,
      sku: p.sku,
      icon: p.icon,
      image_url: p.image_url || null,
      configs,
      price: Math.min(...configs.map(c => c.price)),
      discountPct: discount,
    });
  }

  return catalog;
}
