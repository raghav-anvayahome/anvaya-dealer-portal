'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { fmt, fetchCatalog } from '@/lib/catalog';
import AdminHeader from '@/components/AdminHeader';

const card = { background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 20 };
const inputStyle = {
  width: '100%', padding: '10px 14px', border: '1px solid rgba(27,35,84,0.3)',
  borderRadius: 8, fontFamily: 'inherit', fontSize: 14,
  background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box',
};
const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 500, color: '#5C6B8A',
  textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8,
};

export default function AdminCartPage() {
  const router = useRouter();
  const [cart, setCart] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [selectedDealer, setSelectedDealer] = useState('');
  const [dealerPriceMap, setDealerPriceMap] = useState(null);
  const [repricing, setRepricing] = useState(false);
  const [additionalDiscount, setAdditionalDiscount] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }

      const stored = sessionStorage.getItem('ah_admin_cart');
      if (stored) {
        try { setCart(JSON.parse(stored)); } catch {}
      }

      const { data: dealerList } = await supabase
        .from('dealers')
        .select('id, business_name, contact_name, city')
        .order('business_name');

      setDealers(dealerList || []);
      setLoading(false);
    }
    load();
  }, [router]);

  useEffect(() => {
    if (!selectedDealer) { setDealerPriceMap(null); return; }
    setRepricing(true);
    const supabase = createClient();
    fetchCatalog(supabase, selectedDealer).then(catalog => {
      const map = {};
      for (const cat of Object.values(catalog)) {
        for (const p of (cat.products || [])) {
          map[p.sku] = {};
          for (const c of p.configs) map[p.sku][c.name] = c.price;
        }
      }
      setDealerPriceMap(map);
      setRepricing(false);
    });
  }, [selectedDealer]);

  const effectiveCart = cart.map(item => {
    const price = dealerPriceMap?.[item.sku]?.[item.config] ?? item.price;
    return { ...item, price, lineTotal: price * item.qty };
  });

  const subtotal = effectiveCart.reduce((s, i) => s + i.lineTotal, 0);
  const addlDiscPct = Math.min(Math.max(parseFloat(additionalDiscount) || 0, 0), 5);
  const addlDiscAmt = Math.round(subtotal * addlDiscPct / 100);
  const finalTotal  = subtotal - addlDiscAmt;

  function removeItem(idx) {
    const updated = cart.filter((_, i) => i !== idx);
    setCart(updated);
    sessionStorage.setItem('ah_admin_cart', JSON.stringify(updated));
  }

  async function placeOrder() {
    setError('');
    if (!selectedDealer) { setError('Please select a dealer to assign this order to.'); return; }
    if (cart.length === 0) { setError('Cart is empty.'); return; }

    setPlacing(true);
    const supabase = createClient();

    const orderNumber = 'AH-' + new Date().getFullYear() + '-' + Date.now().toString(36).toUpperCase().slice(-6);

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_number:            orderNumber,
        dealer_id:               selectedDealer,
        status:                  'confirmed',
        subtotal,
        gst:                     0,
        total:                   finalTotal,
        additional_discount_pct: addlDiscPct,
        additional_discount_amt: addlDiscAmt,
        notes:                   notes.trim() || null,
      })
      .select()
      .single();

    if (orderErr) { setError('Failed to create order. Please try again.'); setPlacing(false); return; }

    const items = effectiveCart.map(item => ({
      order_id:     order.id,
      product_name: item.name,
      product_sku:  item.sku,
      config_name:  item.config,
      fabric_name:  item.fabric.name,
      fabric_code:  item.fabric.code,
      quantity:     item.qty,
      unit_price:   item.price,
      line_total:   item.lineTotal,
    }));

    const { error: itemsErr } = await supabase.from('order_items').insert(items);
    if (itemsErr) { setError('Order created but items failed to save. Please check the order.'); setPlacing(false); return; }

    sessionStorage.removeItem('ah_admin_cart');
    router.push(`/admin/orders/${order.id}`);
  }

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  const listTotal = effectiveCart.reduce((s, item) => {
    const lp = item.configs?.find(c => c.name === item.config)?.listPrice;
    return s + (lp ? lp * item.qty : item.price * item.qty);
  }, 0);
  const dealerSavings = listTotal - subtotal;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <AdminHeader />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>Review Order</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 24 }}>Confirm items, then assign to a dealer</div>

        {cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#5C6B8A' }}>
            <div style={{ fontSize: 13, marginBottom: 16 }}>Your cart is empty.</div>
            <button onClick={() => router.push('/admin/catalog')} style={{ background: '#1B2354', color: '#FDFAF4', border: 'none', padding: '10px 20px', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>
              Browse Catalog
            </button>
          </div>
        ) : (
          <>
            {repricing && (
              <div style={{ fontSize: 13, color: '#C4924A', background: '#FAEEDA', borderRadius: 8, padding: '8px 14px', marginBottom: 12 }}>
                Updating prices for selected dealer…
              </div>
            )}
            {dealerPriceMap && !repricing && (
              <div style={{ fontSize: 13, color: '#3B6D11', background: '#EAF3DE', borderRadius: 8, padding: '8px 14px', marginBottom: 12 }}>
                Prices updated to reflect this dealer's discount.
              </div>
            )}

            {/* Line items */}
            {effectiveCart.map((item, i) => (
              <div key={i} style={{ ...card, display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 32, width: 56, height: 56, background: '#F5F0E8', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {item.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'Georgia,serif', fontSize: 17, fontWeight: 600, color: '#1B2354' }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: '#5C6B8A' }}>{item.config} · {item.fabric.name} ({item.fabric.code}) · Qty: {item.qty}</div>
                  <div style={{ fontSize: 12, color: '#5C6B8A' }}>{item.sku}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 16, fontWeight: 500, color: '#1B2354' }}>{fmt(item.lineTotal)}</div>
                  {(() => {
                    const listPrice = item.configs?.find(c => c.name === item.config)?.listPrice;
                    const listItemTotal = listPrice ? listPrice * item.qty : null;
                    return listItemTotal && listItemTotal > item.lineTotal ? (
                      <div style={{ fontSize: 12, color: '#5C6B8A', textDecoration: 'line-through', marginTop: 2 }}>{fmt(listItemTotal)}</div>
                    ) : null;
                  })()}
                  <button onClick={() => removeItem(i)} style={{ background: 'none', border: 'none', color: '#5C6B8A', cursor: 'pointer', fontSize: 16, marginTop: 4 }}>✕</button>
                </div>
              </div>
            ))}

            {/* Order summary */}
            <div style={{ ...card, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: addlDiscAmt > 0 ? 10 : 0 }}>
                <div>
                  <div style={{ fontSize: 15, color: '#1B2354' }}>Subtotal</div>
                  {dealerSavings > 0 && (
                    <div style={{ fontSize: 12, color: '#3B6D11', fontWeight: 500, marginTop: 3 }}>Dealer saves {fmt(dealerSavings)} vs list</div>
                  )}
                </div>
                <span style={{ fontSize: 17, fontWeight: 500, color: '#1B2354' }}>{fmt(subtotal)}</span>
              </div>

              {addlDiscAmt > 0 && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: '1px solid rgba(27,35,84,0.08)' }}>
                    <span style={{ fontSize: 13, color: '#C4924A' }}>Additional discount ({addlDiscPct}%)</span>
                    <span style={{ fontSize: 14, color: '#C4924A', fontWeight: 500 }}>− {fmt(addlDiscAmt)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid rgba(27,35,84,0.15)' }}>
                    <span style={{ fontSize: 16, fontWeight: 600, color: '#1B2354' }}>Order Total</span>
                    <span style={{ fontSize: 22, fontWeight: 600, color: '#1B2354' }}>{fmt(finalTotal)}</span>
                  </div>
                </>
              )}

              {addlDiscAmt === 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid rgba(27,35,84,0.08)', marginTop: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 600, color: '#1B2354' }}>Order Total</span>
                  <span style={{ fontSize: 22, fontWeight: 600, color: '#1B2354' }}>{fmt(finalTotal)}</span>
                </div>
              )}
            </div>

            {/* Assign dealer */}
            <div style={{ ...card, marginBottom: 16 }}>
              <label style={labelStyle}>
                Assign to Dealer <span style={{ color: '#C4924A' }}>*</span>
              </label>
              {dealers.length === 0 ? (
                <div style={{ fontSize: 13, color: '#5C6B8A' }}>No dealer profiles found. Dealers must complete their profile before you can create orders for them.</div>
              ) : (
                <select value={selectedDealer} onChange={e => setSelectedDealer(e.target.value)} style={inputStyle}>
                  <option value="">— Select a dealer —</option>
                  {dealers.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.business_name}{d.city ? ` · ${d.city}` : ''}{d.contact_name ? ` (${d.contact_name})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Additional discount */}
            <div style={{ ...card, marginBottom: 16 }}>
              <label style={labelStyle}>
                Additional Discount <span style={{ color: '#5C6B8A', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional, applied on top of dealer price)</span>
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ position: 'relative', width: 120 }}>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.5"
                    value={additionalDiscount}
                    onChange={e => setAdditionalDiscount(e.target.value)}
                    placeholder="0"
                    style={{ ...inputStyle, paddingRight: 28, textAlign: 'right' }}
                  />
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: '#8090B0', pointerEvents: 'none' }}>%</span>
                </div>
                {addlDiscAmt > 0 && (
                  <span style={{ fontSize: 13, color: '#C4924A', fontWeight: 500 }}>= {fmt(addlDiscAmt)} off → {fmt(finalTotal)}</span>
                )}
              </div>
            </div>

            {/* Notes */}
            <div style={{ ...card, marginBottom: 24 }}>
              <label style={labelStyle}>
                Notes to Dealer <span style={{ color: '#5C6B8A', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
              </label>
              <textarea
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                placeholder="Delivery instructions, lead time, any special notes…"
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </div>

            {error && (
              <div style={{ fontSize: 13, color: '#B91C1C', background: '#FEE2E2', borderRadius: 8, padding: '10px 14px', marginBottom: 16 }}>
                {error}
              </div>
            )}

            <button onClick={placeOrder} disabled={placing} style={{ width: '100%', padding: 14, fontSize: 16, borderRadius: 10, background: '#1B2354', color: '#FDFAF4', border: 'none', fontFamily: 'inherit', fontWeight: 500, cursor: 'pointer', opacity: placing ? 0.7 : 1 }}>
              {placing ? 'Creating Order…' : 'Place Order for Dealer →'}
            </button>
            <button onClick={() => router.push('/admin/catalog')} style={{ width: '100%', padding: 11, marginTop: 8, borderRadius: 10, background: 'none', color: '#1B2354', border: '1px solid rgba(27,35,84,0.3)', fontFamily: 'inherit', fontSize: 14, cursor: 'pointer' }}>
              + Add More Items
            </button>
          </>
        )}
      </div>
    </div>
  );
}
