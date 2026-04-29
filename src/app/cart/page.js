'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { fmt } from '@/lib/catalog';
import DealerHeader from '@/components/DealerHeader';

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState([]);
  const [dealerProfile, setDealerProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const stored = sessionStorage.getItem('ah_cart');
      if (stored) {
        try { setCart(JSON.parse(stored)); } catch {}
      }

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: profile } = await supabase
        .from('dealers')
        .select('transport_included, transport_fee')
        .eq('id', user.id)
        .single();

      setDealerProfile({
        transport_included: profile?.transport_included || false,
        transport_fee: profile?.transport_fee || 0,
      });
    }
    load();
  }, [router]);

  const total = cart.reduce((s, i) => s + i.lineTotal, 0);

  function removeItem(idx) {
    const updated = cart.filter((_, i) => i !== idx);
    setCart(updated);
    sessionStorage.setItem('ah_cart', JSON.stringify(updated));
  }

  async function placeOrder() {
    setError('');
    setLoading(true);
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push('/'); return; }

    const orderNumber = 'AH-' + new Date().getFullYear() + '-' + Date.now().toString(36).toUpperCase().slice(-6);

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        dealer_id: user.id,
        status: 'pending',
        subtotal: total,
        gst: 0,
        total,
      })
      .select()
      .single();

    if (orderErr) { setError('Failed to place order. Please try again.'); setLoading(false); return; }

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
    if (itemsErr) { setError('Order created but items failed. Contact support.'); setLoading(false); return; }

    sessionStorage.removeItem('ah_cart');
    sessionStorage.setItem('ah_last_order', JSON.stringify({ orderNumber, id: order.id }));
    router.push('/order/success');
  }

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <DealerHeader />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>Your Order</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 28 }}>Review and place your order</div>

        {cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#5C6B8A' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🛒</div>
            <div style={{ marginBottom: 20 }}>Your cart is empty</div>
            <button onClick={() => router.push('/catalog')} style={{
              background: 'none', border: '1px solid rgba(27,35,84,0.3)', padding: '10px 20px',
              borderRadius: 6, fontSize: 13, cursor: 'pointer', color: '#1B2354', fontFamily: 'inherit',
            }}>
              Browse Catalog
            </button>
          </div>
        ) : (
          <>
            {cart.map((item, i) => (
              <div key={i} style={{
                background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12,
                padding: 20, display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12,
              }}>
                <div style={{ width: 56, height: 56, background: '#F5F0E8', borderRadius: 8, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {item.image_url
                    ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontSize: 28 }}>{item.icon}</span>
                  }
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'Georgia,serif', fontSize: 18, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: '#5C6B8A', marginBottom: 2 }}>{item.config} · {item.fabric.name} ({item.fabric.code}) · Qty: {item.qty}</div>
                  <div style={{ fontSize: 12, color: '#5C6B8A' }}>{item.sku}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 16, fontWeight: 500, color: '#1B2354' }}>{fmt(item.lineTotal)}</div>
                  {(() => {
                    const listPrice = item.configs?.find(c => c.name === item.config)?.listPrice;
                    const listTotal = listPrice ? listPrice * item.qty : null;
                    return listTotal && listTotal > item.lineTotal ? (
                      <div style={{ fontSize: 12, color: '#5C6B8A', textDecoration: 'line-through', marginTop: 2 }}>{fmt(listTotal)}</div>
                    ) : null;
                  })()}
                  <button onClick={() => removeItem(i)} style={{ background: 'none', border: 'none', color: '#5C6B8A', cursor: 'pointer', fontSize: 16, padding: 4 }}>✕</button>
                </div>
              </div>
            ))}

            {/* Order summary */}
            {(() => {
              const listTotal = cart.reduce((s, item) => {
                const lp = item.configs?.find(c => c.name === item.config)?.listPrice;
                return s + (lp ? lp * item.qty : item.price * item.qty);
              }, 0);
              const savings = listTotal - total;
              return (
                <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 20, marginTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 500, color: '#1B2354' }}>
                    <span>Order Total</span><span>{fmt(total)}</span>
                  </div>
                  {savings > 0 && (
                    <div style={{ fontSize: 12, color: '#3B6D11', fontWeight: 500, marginTop: 8 }}>
                      You save {fmt(savings)} on this order
                    </div>
                  )}
                  {dealerProfile?.transport_included && (
                    <div style={{ fontSize: 11, color: '#3B6D11', marginTop: 6 }}>Transport included in all prices</div>
                  )}
                </div>
              );
            })()}

            {error && (
              <div style={{ fontSize: 13, color: '#B91C1C', background: '#FEE2E2', borderRadius: 8, padding: '12px 14px', marginTop: 12 }}>
                {error}
              </div>
            )}

            <button onClick={placeOrder} disabled={loading} style={{
              width: '100%', background: '#1B2354', color: '#FDFAF4', border: 'none',
              borderRadius: 10, padding: 14, fontSize: 16, fontWeight: 500,
              cursor: 'pointer', fontFamily: 'inherit', marginTop: 16,
              opacity: loading ? 0.7 : 1,
            }}>
              {loading ? 'Placing order…' : 'Place Order →'}
            </button>

            <button onClick={() => router.push('/catalog')} style={{
              width: '100%', background: 'none', border: '1px solid rgba(27,35,84,0.3)',
              borderRadius: 10, padding: 11, fontSize: 14, cursor: 'pointer',
              color: '#1B2354', fontFamily: 'inherit', marginTop: 8,
            }}>
              + Add More Items
            </button>
          </>
        )}
      </div>
    </div>
  );
}
