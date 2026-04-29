'use client';
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AdminHeader from '@/components/AdminHeader';

const STATUS_STEPS = [
  { key: 'pending',       label: 'Pending',        desc: 'Awaiting your confirmation' },
  { key: 'confirmed',     label: 'Confirmed',      desc: 'Order accepted by team' },
  { key: 'in_production', label: 'In Production',  desc: 'Being manufactured' },
  { key: 'quality_check', label: 'Quality Check',  desc: 'Inspection in progress' },
  { key: 'dispatched',    label: 'Dispatched',     desc: 'Shipped to dealer' },
];

const STATUS_BADGE = {
  pending:        { label: 'Awaiting Confirmation', bg: '#FAEEDA', color: '#854F0B' },
  confirmed:      { label: 'Confirmed',             bg: '#EAF3DE', color: '#3B6D11' },
  in_production:  { label: 'In Production',         bg: '#E8F0FE', color: '#1A56DB' },
  quality_check:  { label: 'Quality Check',         bg: '#F3E8FF', color: '#6B21A8' },
  dispatched:     { label: 'Dispatched',            bg: '#EAF3DE', color: '#3B6D11' },
};

const card = { background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 20 };

export default function AdminOrderDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }

      const { data, error } = await supabase
        .from('orders')
        .select(`*, order_items(*)`)
        .eq('id', id)
        .single();

      if (error) console.error('Order fetch error:', error);

      if (data) {
        const { data: dealerProfile } = await supabase
          .from('dealers')
          .select('business_name, contact_name, phone, email, city')
          .eq('id', data.dealer_id)
          .single();
        setOrder({ ...data, dealers: dealerProfile });
      }

      setLoading(false);
    }
    load();
  }, [id, router]);

  async function updateStatus(newStatus) {
    setUpdating(true);
    const supabase = createClient();
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (!error) {
      setOrder(prev => ({ ...prev, status: newStatus }));
      setToast(`Status updated to "${STATUS_BADGE[newStatus]?.label}"`);
      setTimeout(() => setToast(''), 3000);
    }
    setUpdating(false);
  }

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading order…</div>
    </div>
  );

  if (!order) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Order not found.</div>
    </div>
  );

  const badge = STATUS_BADGE[order.status] || STATUS_BADGE.pending;
  const currentStepIdx = STATUS_STEPS.findIndex(s => s.key === order.status);
  const nextStep = STATUS_STEPS[currentStepIdx + 1];
  const dealer = order.dealers;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <AdminHeader />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#3B6D11', color: '#fff', fontSize: 14, padding: '12px 24px', borderRadius: 10, zIndex: 999, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          ✓ {toast}
        </div>
      )}

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '28px 24px' }}>

        {/* Back + order header */}
        <button onClick={() => router.push('/admin/orders')} style={{ background: 'none', border: '1px solid rgba(27,35,84,0.3)', padding: '7px 14px', borderRadius: 6, fontSize: 13, cursor: 'pointer', color: '#1B2354', fontFamily: 'inherit', marginBottom: 20 }}>
          ← All Orders
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
          <div>
            <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354' }}>#{order.order_number}</div>
            <div style={{ fontSize: 13, color: '#5C6B8A', marginTop: 4 }}>
              Placed on {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>
          <span style={{ background: badge.bg, color: badge.color, fontSize: 13, fontWeight: 500, padding: '7px 16px', borderRadius: 20 }}>
            {badge.label}
          </span>
        </div>

        {/* Update status */}
        <div style={{ ...card, marginBottom: 20, background: '#1B2354', border: 'none' }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#C4924A', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Update Status</div>

          {nextStep ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 15, color: '#FDFAF4', fontWeight: 500 }}>Move to: {nextStep.label}</div>
                <div style={{ fontSize: 12, color: 'rgba(253,250,244,0.6)', marginTop: 4 }}>{nextStep.desc}</div>
              </div>
              <button onClick={() => updateStatus(nextStep.key)} disabled={updating} style={{
                background: '#C4924A', color: '#FDFAF4', border: 'none', padding: '10px 24px',
                borderRadius: 8, fontFamily: 'inherit', fontSize: 14, fontWeight: 500, cursor: 'pointer',
                opacity: updating ? 0.7 : 1,
              }}>
                {updating ? 'Updating…' : `Mark as ${nextStep.label} →`}
              </button>
            </div>
          ) : (
            <div style={{ fontSize: 14, color: 'rgba(253,250,244,0.7)' }}>This order has been dispatched — no further status updates needed.</div>
          )}

          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(253,250,244,0.15)' }}>
            <div style={{ fontSize: 11, color: 'rgba(253,250,244,0.5)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Or set to any status</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {STATUS_STEPS.map(step => (
                <button key={step.key} onClick={() => updateStatus(step.key)} disabled={updating || step.key === order.status}
                  style={{
                    padding: '6px 14px', borderRadius: 20, fontSize: 12, cursor: step.key === order.status ? 'default' : 'pointer',
                    border: '1px solid rgba(253,250,244,0.3)', fontFamily: 'inherit',
                    background: step.key === order.status ? 'rgba(253,250,244,0.2)' : 'none',
                    color: step.key === order.status ? '#FDFAF4' : 'rgba(253,250,244,0.6)',
                    fontWeight: step.key === order.status ? 500 : 400,
                  }}>
                  {step.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dealer info */}
        <div style={{ ...card, marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#1B2354', marginBottom: 14 }}>Dealer Information</div>
          {dealer ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                ['Business', dealer.business_name],
                ['Contact', dealer.contact_name],
                ['Phone', dealer.phone],
                ['Email', dealer.email],
                ['City', dealer.city],
              ].filter(([, v]) => v).map(([label, value]) => (
                <div key={label}>
                  <div style={{ fontSize: 11, color: '#5C6B8A', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{label}</div>
                  <div style={{ fontSize: 14, color: '#0D1533' }}>{value}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: '#5C6B8A' }}>Dealer profile not filled in yet.</div>
          )}
        </div>

        {/* Order items */}
        <div style={{ ...card, marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#1B2354', marginBottom: 14 }}>
            Order Items ({order.order_items?.length || 0})
          </div>
          {order.order_items?.map((item, i) => (
            <div key={item.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
              paddingBottom: 12, marginBottom: 12,
              borderBottom: i < order.order_items.length - 1 ? '1px solid rgba(27,35,84,0.1)' : 'none',
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#0D1533', marginBottom: 4 }}>{item.product_name}</div>
                <div style={{ fontSize: 12, color: '#5C6B8A', marginBottom: 2 }}>
                  {item.product_sku} · {item.config_name} · {item.fabric_name} ({item.fabric_code})
                </div>
                <div style={{ fontSize: 12, color: '#5C6B8A' }}>Qty: {item.quantity} × ₹{item.unit_price.toLocaleString('en-IN')}</div>
              </div>
              <div style={{ fontSize: 15, fontWeight: 500, color: '#1B2354' }}>
                ₹{item.line_total.toLocaleString('en-IN')}
              </div>
            </div>
          ))}
          <div style={{ borderTop: '1px solid rgba(27,35,84,0.15)', paddingTop: 12, marginTop: 4 }}>
            {order.additional_discount_amt > 0 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#5C6B8A', marginBottom: 8 }}>
                  <span>Subtotal</span><span>₹{order.subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#C4924A', marginBottom: 10 }}>
                  <span>Additional discount ({order.additional_discount_pct}%)</span>
                  <span>− ₹{order.additional_discount_amt.toLocaleString('en-IN')}</span>
                </div>
              </>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 500, color: '#1B2354' }}>
              <span>Total</span><span>₹{order.total.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Progress timeline */}
        <div style={card}>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#1B2354', marginBottom: 14 }}>Order Progress</div>
          {STATUS_STEPS.map((step, i) => {
            const done = i <= currentStepIdx;
            return (
              <div key={step.key} style={{ display: 'flex', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{
                    width: 14, height: 14, borderRadius: '50%', marginTop: 3, flexShrink: 0,
                    background: done ? '#3B6D11' : 'rgba(27,35,84,0.25)',
                    boxShadow: `0 0 0 2px ${done ? '#3B6D11' : 'rgba(27,35,84,0.25)'}`,
                    border: '2px solid #FDFAF4',
                  }} />
                  {i < STATUS_STEPS.length - 1 && (
                    <div style={{ width: 2, flex: 1, background: done ? '#3B6D11' : 'rgba(27,35,84,0.15)', minHeight: 24, margin: '4px 0' }} />
                  )}
                </div>
                <div style={{ paddingBottom: 20 }}>
                  <div style={{ fontSize: 13, fontWeight: done ? 500 : 400, color: done ? '#0D1533' : '#5C6B8A' }}>{step.label}</div>
                  <div style={{ fontSize: 12, color: '#5C6B8A', marginTop: 2 }}>{step.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
