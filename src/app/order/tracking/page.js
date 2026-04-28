'use client';
import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DealerHeader from '@/components/DealerHeader';

const STATUS_STEPS = [
  { key: 'pending',        label: 'Order Placed',   note: 'Received by team' },
  { key: 'confirmed',      label: 'Team Review',    note: 'Order accepted' },
  { key: 'in_production',  label: 'In Production',  note: 'Est. 7–10 days' },
  { key: 'quality_check',  label: 'Quality Check',  note: 'Inspection underway' },
  { key: 'dispatched',     label: 'Dispatched',     note: 'On its way to you' },
];

const STATUS_LABELS = {
  pending:       { label: 'Awaiting Confirmation', bg: '#FAEEDA', color: '#854F0B' },
  confirmed:     { label: 'Confirmed',             bg: '#EAF3DE', color: '#3B6D11' },
  in_production: { label: 'In Production',         bg: '#E8F0FE', color: '#1A56DB' },
  quality_check: { label: 'Quality Check',         bg: '#F3E8FF', color: '#6B21A8' },
  dispatched:    { label: 'Dispatched',            bg: '#EAF3DE', color: '#3B6D11' },
};

function TrackingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*, products(image_url, icon))')
        .eq('dealer_id', user.id)
        .order('created_at', { ascending: false });

      setOrders(data || []);

      const orderParam = searchParams.get('order');
      if (orderParam && data?.length) {
        setSelected(data.find(o => o.id === orderParam) || data[0]);
      } else {
        const last = sessionStorage.getItem('ah_last_order');
        if (last && data?.length) {
          const { orderNumber } = JSON.parse(last);
          setSelected(data.find(o => o.order_number === orderNumber) || data[0]);
        } else if (data?.length) {
          setSelected(data[0]);
        }
      }
      setLoading(false);
    }
    load();
  }, [router, searchParams]);

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading orders…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <DealerHeader />

      <div style={{ maxWidth: 720, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>Order Tracking</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 24 }}>Stay updated on your order status</div>

        {orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#5C6B8A' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
            <div style={{ marginBottom: 20 }}>No orders yet</div>
            <button onClick={() => router.push('/catalog')} style={{
              background: '#1B2354', color: '#FDFAF4', border: 'none',
              padding: '10px 20px', borderRadius: 6, fontSize: 13,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              Browse Catalog
            </button>
          </div>
        ) : (
          <>
            {orders.length > 1 && (
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 500, color: '#5C6B8A', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                  Select Order
                </label>
                <select
                  value={selected?.id || ''}
                  onChange={e => setSelected(orders.find(o => o.id === e.target.value))}
                  style={{ padding: '10px 14px', border: '1px solid rgba(27,35,84,0.3)', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, background: '#FDFAF4', color: '#0D1533', minWidth: 260 }}
                >
                  {orders.map(o => (
                    <option key={o.id} value={o.id}>#{o.order_number} — {new Date(o.created_at).toLocaleDateString('en-IN')}</option>
                  ))}
                </select>
              </div>
            )}

            {selected && (() => {
              const statusInfo = STATUS_LABELS[selected.status] || STATUS_LABELS.pending;
              const currentStep = STATUS_STEPS.findIndex(s => s.key === selected.status);

              return (
                <>
                  {/* Order summary card */}
                  <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 20, marginBottom: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <div style={{ fontSize: 16, fontWeight: 500, color: '#1B2354', marginBottom: 4 }}>#{selected.order_number}</div>
                        <div style={{ fontSize: 13, color: '#5C6B8A' }}>Placed on {new Date(selected.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                      </div>
                      <span style={{ background: statusInfo.bg, color: statusInfo.color, fontSize: 12, fontWeight: 500, padding: '5px 14px', borderRadius: 20 }}>
                        {statusInfo.label}
                      </span>
                    </div>
                    <div style={{ marginTop: 14, fontSize: 13, color: '#5C6B8A' }}>
                      Total: <strong style={{ color: '#1B2354' }}>₹{selected.total.toLocaleString('en-IN')}</strong>
                      {' · '}Expected delivery in 12–18 days after confirmation
                    </div>
                  </div>

                  {/* Progress tracker */}
                  <div style={{ marginBottom: 24 }}>
                    {STATUS_STEPS.map((step, i) => {
                      const done = i <= currentStep;
                      const active = i === currentStep;
                      return (
                        <div key={step.key} style={{ display: 'flex', gap: 16 }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <div style={{
                              width: 16, height: 16, borderRadius: '50%', marginTop: 2, flexShrink: 0,
                              background: done ? '#3B6D11' : 'rgba(27,35,84,0.3)',
                              boxShadow: `0 0 0 2px ${done ? '#3B6D11' : 'rgba(27,35,84,0.3)'}`,
                              border: '2px solid #F5F0E8',
                            }} />
                            {i < STATUS_STEPS.length - 1 && (
                              <div style={{ width: 2, flex: 1, background: done ? '#3B6D11' : 'rgba(27,35,84,0.2)', minHeight: 32, margin: '4px 0' }} />
                            )}
                          </div>
                          <div style={{ paddingBottom: 28 }}>
                            <div style={{ fontSize: 14, fontWeight: 500, color: done ? '#0D1533' : '#5C6B8A' }}>{step.label}</div>
                            <div style={{ fontSize: 12, color: active ? '#C4924A' : '#5C6B8A', marginTop: 4 }}>{step.note}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Order items */}
                  {selected.order_items?.length > 0 && (
                    <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#1B2354', marginBottom: 16 }}>Items in this order</div>
                      {selected.order_items.map((item, i) => (
                        <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', paddingBottom: 12, marginBottom: 12, borderBottom: i < selected.order_items.length - 1 ? '1px solid rgba(27,35,84,0.1)' : 'none' }}>
                          <div style={{ width: 44, height: 44, borderRadius: 6, flexShrink: 0, overflow: 'hidden', background: '#F5F0E8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {item.products?.image_url
                              ? <img src={item.products.image_url} alt={item.product_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : <span style={{ fontSize: 20 }}>{item.products?.icon || '🛋️'}</span>
                            }
                          </div>
                          <div style={{ flex: 1, fontSize: 13, color: '#5C6B8A' }}>
                            <span style={{ color: '#1B2354', fontWeight: 500 }}>{item.product_name}</span>
                            {' — '}{item.config_name} · {item.fabric_name} · Qty {item.quantity}
                          </div>
                          <span style={{ fontSize: 13, color: '#1B2354', fontWeight: 500, flexShrink: 0 }}>₹{item.line_total.toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </>
        )}
      </div>
    </div>
  );
}

export default function TrackingPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#F5F0E8' }}><div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div></div>}>
      <TrackingContent />
    </Suspense>
  );
}
