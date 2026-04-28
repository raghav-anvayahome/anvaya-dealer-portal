'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AdminHeader from '@/components/AdminHeader';

const STATUS_BADGE = {
  pending:        { label: 'Awaiting Confirmation', bg: '#FAEEDA', color: '#854F0B' },
  confirmed:      { label: 'Confirmed',             bg: '#EAF3DE', color: '#3B6D11' },
  in_production:  { label: 'In Production',         bg: '#E8F0FE', color: '#1A56DB' },
  quality_check:  { label: 'Quality Check',         bg: '#F3E8FF', color: '#6B21A8' },
  dispatched:     { label: 'Dispatched',            bg: '#EAF3DE', color: '#3B6D11' },
};

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dealerFilter, setDealerFilter] = useState('all');
  const [dealers, setDealers] = useState([]);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }

      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(id)')
        .order('created_at', { ascending: false });

      if (error) console.error('Orders fetch error:', error);
      const orderList = data || [];
      setOrders(orderList);

      const seen = new Set();
      const dealerList = [];
      for (const o of orderList) {
        if (!seen.has(o.dealer_id)) {
          seen.add(o.dealer_id);
          const { data: profile } = await supabase
            .from('dealers')
            .select('business_name')
            .eq('id', o.dealer_id)
            .single();
          dealerList.push({ id: o.dealer_id, name: profile?.business_name || `Dealer …${o.dealer_id.slice(-6)}` });
        }
      }
      setDealers(dealerList);
      setLoading(false);
    }
    load();
  }, [router]);

  const filtered = orders
    .filter(o => statusFilter === 'all' || o.status === statusFilter)
    .filter(o => dealerFilter === 'all' || o.dealer_id === dealerFilter);

  const counts = Object.keys(STATUS_BADGE).reduce((acc, s) => ({ ...acc, [s]: orders.filter(o => o.status === s).length }), {});

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading orders…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>

      <AdminHeader />

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>Orders</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 24 }}>Manage and update dealer orders</div>

        {/* Filters row */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          {dealers.length > 1 && (
            <select
              value={dealerFilter}
              onChange={e => setDealerFilter(e.target.value)}
              style={{ padding: '10px 14px', border: '1px solid rgba(27,35,84,0.3)', borderRadius: 8, fontFamily: 'inherit', fontSize: 13, background: '#FDFAF4', color: '#0D1533', minWidth: 200 }}
            >
              <option value="all">All Dealers ({orders.length})</option>
              {dealers.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name} ({orders.filter(o => o.dealer_id === d.id).length})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Status filter chips */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          <button onClick={() => setStatusFilter('all')} style={{
            padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer', border: 'none',
            background: statusFilter === 'all' ? '#1B2354' : '#FDFAF4',
            color: statusFilter === 'all' ? '#FDFAF4' : '#1B2354',
            fontFamily: 'inherit', fontWeight: statusFilter === 'all' ? 500 : 400,
          }}>All</button>

          {Object.entries(STATUS_BADGE).map(([key, val]) => (
            <button key={key} onClick={() => setStatusFilter(key)} style={{
              padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer', border: 'none',
              background: statusFilter === key ? val.bg : '#FDFAF4',
              color: statusFilter === key ? val.color : '#5C6B8A',
              fontFamily: 'inherit', fontWeight: statusFilter === key ? 500 : 400,
            }}>
              {val.label}{counts[key] > 0 ? ` (${counts[key]})` : ''}
            </button>
          ))}
        </div>

        {/* Orders list */}
        {filtered.length === 0 ? (
          <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: '48px 24px', textAlign: 'center', color: '#5C6B8A' }}>
            No orders match these filters.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map(order => {
              const badge = STATUS_BADGE[order.status] || STATUS_BADGE.pending;
              const itemCount = order.order_items?.length || 0;
              const dealer = dealers.find(d => d.id === order.dealer_id);
              return (
                <div key={order.id} onClick={() => router.push(`/admin/orders/${order.id}`)}
                  style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontSize: 15, fontWeight: 500, color: '#1B2354' }}>#{order.order_number}</div>
                    <div style={{ fontSize: 12, color: '#5C6B8A', marginTop: 4 }}>{dealer?.name || '—'}</div>
                  </div>
                  <div style={{ fontSize: 13, color: '#5C6B8A', minWidth: 120 }}>
                    {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                  <div style={{ fontSize: 13, color: '#5C6B8A', minWidth: 80 }}>
                    {itemCount} item{itemCount !== 1 ? 's' : ''}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 500, color: '#1B2354', minWidth: 120 }}>
                    ₹{order.total.toLocaleString('en-IN')}
                  </div>
                  <span style={{ background: badge.bg, color: badge.color, fontSize: 12, fontWeight: 500, padding: '5px 12px', borderRadius: 20, whiteSpace: 'nowrap' }}>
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
