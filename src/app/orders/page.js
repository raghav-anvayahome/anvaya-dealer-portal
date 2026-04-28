'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DealerHeader from '@/components/DealerHeader';

const STATUS_BADGE = {
  pending:        { label: 'Awaiting Confirmation', bg: '#FAEEDA', color: '#854F0B' },
  confirmed:      { label: 'Confirmed',             bg: '#EAF3DE', color: '#3B6D11' },
  in_production:  { label: 'In Production',         bg: '#E8F0FE', color: '#1A56DB' },
  quality_check:  { label: 'Quality Check',         bg: '#F3E8FF', color: '#6B21A8' },
  dispatched:     { label: 'Dispatched',            bg: '#EAF3DE', color: '#3B6D11' },
};

export default function DealerOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data } = await supabase
        .from('orders')
        .select('*, order_items(id)')
        .eq('dealer_id', user.id)
        .order('created_at', { ascending: false });

      setOrders(data || []);
      setLoading(false);
    }
    load();
  }, [router]);

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading your orders…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <DealerHeader />

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>My Orders</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 28 }}>Track all your orders in one place</div>

        {orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#5C6B8A' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
            <div style={{ marginBottom: 20 }}>You haven't placed any orders yet.</div>
            <button onClick={() => router.push('/catalog')} style={{
              background: '#1B2354', color: '#FDFAF4', border: 'none',
              padding: '10px 20px', borderRadius: 6, fontSize: 13,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              Browse Catalog
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {orders.map(order => {
              const badge = STATUS_BADGE[order.status] || STATUS_BADGE.pending;
              const itemCount = order.order_items?.length || 0;
              return (
                <div
                  key={order.id}
                  onClick={() => router.push(`/order/tracking?order=${order.id}`)}
                  style={{
                    background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12,
                    padding: 20, cursor: 'pointer', display: 'flex', alignItems: 'center',
                    gap: 16, flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontSize: 15, fontWeight: 500, color: '#1B2354' }}>#{order.order_number}</div>
                    <div style={{ fontSize: 12, color: '#5C6B8A', marginTop: 4 }}>
                      {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                  </div>

                  <div style={{ fontSize: 13, color: '#5C6B8A', minWidth: 80 }}>
                    {itemCount} item{itemCount !== 1 ? 's' : ''}
                  </div>

                  <div style={{ fontSize: 15, fontWeight: 500, color: '#1B2354', minWidth: 120 }}>
                    ₹{order.total.toLocaleString('en-IN')}
                  </div>

                  <span style={{ background: badge.bg, color: badge.color, fontSize: 12, fontWeight: 500, padding: '5px 14px', borderRadius: 20, whiteSpace: 'nowrap' }}>
                    {badge.label}
                  </span>

                  <div style={{ color: '#C4924A', fontSize: 18 }}>›</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
