'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { fmt } from '@/lib/catalog';
import { S } from '@/lib/styles';

export default function AdminCartPage() {
  const router = useRouter();
  const [cart, setCart] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [selectedDealer, setSelectedDealer] = useState('');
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

  const total = cart.reduce((s, i) => s + i.lineTotal, 0);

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
        order_number: orderNumber,
        dealer_id: selectedDealer,
        status: 'confirmed',
        subtotal: total,
        gst: 0,
        total,
        notes: notes.trim() || null,
      })
      .select()
      .single();

    if (orderErr) { setError('Failed to create order. Please try again.'); setPlacing(false); return; }

    const items = cart.map(item => ({
      order_id: order.id,
      product_name: item.name,
      product_sku: item.sku,
      config_name: item.config,
      fabric_name: item.fabric.name,
      fabric_code: item.fabric.code,
      quantity: item.qty,
      unit_price: item.price,
      line_total: item.lineTotal,
    }));

    const { error: itemsErr } = await supabase.from('order_items').insert(items);
    if (itemsErr) { setError('Order created but items failed to save. Please check the order.'); setPlacing(false); return; }

    sessionStorage.removeItem('ah_admin_cart');
    router.push(`/admin/orders/${order.id}`);
  }

  if (loading) return (
    <div style={{ ...S.body, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  return (
    <div style={S.body}>
      {/* Admin header */}
      <div style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={S.logo}>Anvaya <span style={S.logoSpan}>Home</span></div>
          <span style={{ fontSize: 12, background: '#1B2354', color: '#FDFAF4', padding: '3px 10px', borderRadius: 20 }}>Admin</span>
        </div>
        <button onClick={() => router.push('/admin/orders')} style={S.btnOutline}>← Orders</button>
      </div>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>Review Order</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 24 }}>Confirm items, then assign to a dealer</div>

        {cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#5C6B8A' }}>
            <div style={{ fontSize: 13, marginBottom: 16 }}>Your cart is empty.</div>
            <button onClick={() => router.push('/admin/catalog')} style={S.btn}>Browse Catalog</button>
          </div>
        ) : (
          <>
            {/* Cart items */}
            {cart.map((item, i) => (
              <div key={i} style={{ ...S.card, display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12 }}>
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
                  <button onClick={() => removeItem(i)} style={{ background: 'none', border: 'none', color: '#5C6B8A', cursor: 'pointer', fontSize: 16, marginTop: 4 }}>✕</button>
                </div>
              </div>
            ))}

            {/* Order total */}
            <div style={{ ...S.card, marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 15, color: '#1B2354' }}>Order Total</span>
              <span style={{ fontSize: 20, fontWeight: 500, color: '#1B2354' }}>{fmt(total)}</span>
            </div>

            {/* Assign to dealer */}
            <div style={{ ...S.card, marginBottom: 16 }}>
              <label style={{ ...S.label, fontSize: 13, marginBottom: 8 }}>
                Assign to Dealer <span style={{ color: '#C4924A' }}>*</span>
              </label>
              {dealers.length === 0 ? (
                <div style={{ fontSize: 13, color: '#5C6B8A' }}>No dealer profiles found. Dealers must complete their profile before you can create orders for them.</div>
              ) : (
                <select
                  value={selectedDealer}
                  onChange={e => setSelectedDealer(e.target.value)}
                  style={{ ...S.input, width: '100%' }}
                >
                  <option value="">— Select a dealer —</option>
                  {dealers.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.business_name}{d.city ? ` · ${d.city}` : ''}{d.contact_name ? ` (${d.contact_name})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Notes */}
            <div style={{ ...S.card, marginBottom: 24 }}>
              <label style={S.label}>Notes to Dealer <span style={{ color: '#5C6B8A', fontWeight: 400 }}>(optional)</span></label>
              <textarea
                rows={3}
                style={{ ...S.input, resize: 'vertical' }}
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

            <button onClick={placeOrder} disabled={placing} style={{ ...S.btn, width: '100%', padding: 14, fontSize: 16, borderRadius: 10, opacity: placing ? 0.7 : 1 }}>
              {placing ? 'Creating Order…' : 'Place Order for Dealer →'}
            </button>
            <button onClick={() => router.push('/admin/catalog')} style={{ ...S.btnOutline, width: '100%', padding: 11, marginTop: 8, borderRadius: 10 }}>
              + Add More Items
            </button>
          </>
        )}
      </div>
    </div>
  );
}
