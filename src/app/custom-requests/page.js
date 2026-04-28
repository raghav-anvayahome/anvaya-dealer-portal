'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DealerHeader from '@/components/DealerHeader';

const STATUS_INFO = {
  pending:  { label: 'Under Review',  bg: '#FAEEDA', color: '#854F0B', note: 'Our team is reviewing your request.' },
  quoted:   { label: 'Quote Ready',   bg: '#EAF3DE', color: '#3B6D11', note: 'We have a price for you. Please review and respond below.' },
  accepted: { label: 'Accepted',      bg: '#EAF3DE', color: '#3B6D11', note: 'Quote accepted — an order has been created and is now in production.' },
  rejected: { label: 'Declined',      bg: '#F5F0E8', color: '#5C6B8A', note: 'You declined this quote.' },
};

const btnOutline = {
  background: 'none', border: '1px solid rgba(27,35,84,0.3)',
  borderRadius: 8, cursor: 'pointer', color: '#1B2354', fontFamily: 'inherit',
};

export default function DealerCustomRequestsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data } = await supabase
        .from('custom_requests')
        .select('*')
        .eq('dealer_id', user.id)
        .order('created_at', { ascending: false });

      setRequests(data || []);
      setLoading(false);
    }
    load();
  }, [router]);

  async function respond(requestId, newStatus) {
    setResponding(requestId);
    const supabase = createClient();

    const { data: current } = await supabase
      .from('custom_requests')
      .select('*')
      .eq('id', requestId)
      .single();

    if (!current || current.status !== 'quoted') {
      if (current) setRequests(prev => prev.map(r => r.id === requestId ? current : r));
      setResponding(null);
      return;
    }

    if (newStatus === 'accepted' && current.quoted_price) {
      const { data: { user } } = await supabase.auth.getUser();
      const orderNumber = 'AH-CUSTOM-' + new Date().getFullYear() + '-' + Date.now().toString(36).toUpperCase().slice(-6);

      const { data: order, error: orderErr } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          dealer_id: user.id,
          status: 'confirmed',
          subtotal: current.quoted_price,
          gst: 0,
          total: current.quoted_price,
        })
        .select()
        .single();

      if (orderErr) { setResponding(null); return; }

      const { error: itemErr } = await supabase.from('order_items').insert({
        order_id: order.id,
        product_name: `Custom ${current.product_category}`,
        product_sku: 'CUSTOM',
        config_name: current.description.length > 80 ? current.description.slice(0, 80) + '…' : current.description,
        fabric_name: current.fabric_preference || 'As discussed with team',
        fabric_code: 'CUSTOM',
        quantity: 1,
        unit_price: current.quoted_price,
        line_total: current.quoted_price,
      });

      if (itemErr) {
        await supabase.from('orders').delete().eq('id', order.id);
        setResponding(null);
        return;
      }

      const { data: accepted, error: acceptErr } = await supabase
        .from('custom_requests')
        .update({ status: 'accepted', order_id: order.id, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .select()
        .single();

      if (acceptErr || !accepted) {
        await supabase.from('orders').delete().eq('id', order.id);
        setResponding(null);
        return;
      }

      setRequests(prev => prev.map(r => r.id === requestId ? accepted : r));
      setToast('Quote accepted! Your order has been created.');
      setTimeout(() => { setToast(''); router.push('/orders'); }, 2000);
    } else {
      const { data: declined, error } = await supabase
        .from('custom_requests')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .select()
        .single();

      if (!error && declined) {
        setRequests(prev => prev.map(r => r.id === requestId ? declined : r));
        setToast('Quote declined.');
        setTimeout(() => setToast(''), 4000);
      }
    }
    setResponding(null);
  }

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading your requests…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <DealerHeader />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#3B6D11', color: '#fff', fontSize: 14, padding: '12px 24px', borderRadius: 10, zIndex: 999, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          ✓ {toast}
        </div>
      )}

      <div style={{ maxWidth: 720, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>Custom Requests</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 28 }}>Track your custom orders and respond to quotes</div>

        {requests.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#5C6B8A' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✏️</div>
            <div style={{ marginBottom: 20 }}>You haven't submitted any custom requests yet.</div>
            <button onClick={() => router.push('/custom-request')} style={{
              background: '#1B2354', color: '#FDFAF4', border: 'none',
              padding: '10px 20px', borderRadius: 6, fontSize: 13,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              Submit a Custom Request
            </button>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {requests.map(req => {
                const info = STATUS_INFO[req.status] || STATUS_INFO.pending;
                const isQuoted = req.status === 'quoted';

                return (
                  <div key={req.id} style={{
                    background: '#FDFAF4', borderRadius: 12, padding: 20,
                    border: isQuoted ? '1.5px solid #C4924A' : '1px solid rgba(27,35,84,0.15)',
                  }}>
                    {/* Top row */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 500, color: '#1B2354', marginBottom: 4 }}>{req.product_category}</div>
                        <div style={{ fontSize: 12, color: '#5C6B8A' }}>
                          Submitted {new Date(req.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </div>
                      </div>
                      <span style={{ background: info.bg, color: info.color, fontSize: 12, fontWeight: 500, padding: '5px 14px', borderRadius: 20, whiteSpace: 'nowrap' }}>
                        {info.label}
                      </span>
                    </div>

                    <div style={{ fontSize: 13, color: '#0D1533', lineHeight: 1.6, marginBottom: 10 }}>
                      {req.description}
                    </div>

                    {req.fabric_preference && (
                      <div style={{ fontSize: 12, color: '#5C6B8A', marginBottom: 12 }}>
                        Fabric preference: <strong style={{ color: '#1B2354' }}>{req.fabric_preference}</strong>
                      </div>
                    )}

                    {req.image_url && (
                      <img src={req.image_url} alt="Reference" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 8, marginBottom: 12, border: '1px solid rgba(27,35,84,0.15)' }} />
                    )}

                    <div style={{ fontSize: 12, color: info.color, background: info.bg, borderRadius: 8, padding: '8px 12px', marginBottom: isQuoted ? 16 : 0 }}>
                      {info.note}
                    </div>

                    {(isQuoted || req.status === 'accepted') && req.quoted_price && (
                      <div style={{ background: '#F5F0E8', borderRadius: 10, padding: '16px 20px', marginTop: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 500, color: '#5C6B8A', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                          Quote from Anvaya Home
                        </div>
                        <div style={{ fontSize: 24, fontWeight: 600, color: '#1B2354', fontFamily: 'Georgia,serif', marginBottom: req.admin_notes ? 8 : 0 }}>
                          ₹{req.quoted_price.toLocaleString('en-IN')}
                        </div>
                        {req.admin_notes && (
                          <div style={{ fontSize: 13, color: '#5C6B8A', lineHeight: 1.6, marginTop: 6 }}>
                            {req.admin_notes}
                          </div>
                        )}
                      </div>
                    )}

                    {isQuoted && (
                      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                        <button
                          onClick={() => respond(req.id, 'accepted')}
                          disabled={responding === req.id}
                          style={{ flex: 1, padding: '11px 0', background: '#1B2354', color: '#FDFAF4', border: 'none', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, fontWeight: 500, cursor: 'pointer', opacity: responding === req.id ? 0.7 : 1 }}
                        >
                          {responding === req.id ? 'Processing…' : 'Accept Quote'}
                        </button>
                        <button
                          onClick={() => respond(req.id, 'rejected')}
                          disabled={responding === req.id}
                          style={{ flex: 1, padding: '11px 0', background: 'none', color: '#B91C1C', border: '1px solid #B91C1C', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, cursor: 'pointer', opacity: responding === req.id ? 0.7 : 1 }}
                        >
                          Decline
                        </button>
                      </div>
                    )}

                    {req.status === 'accepted' && req.order_id && (
                      <button
                        onClick={() => router.push(`/order/tracking?order=${req.order_id}`)}
                        style={{ ...btnOutline, width: '100%', padding: 10, marginTop: 12, fontSize: 13 }}
                      >
                        View Order Status →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button onClick={() => router.push('/custom-request')}
              style={{ ...btnOutline, width: '100%', padding: 11, marginTop: 20, borderRadius: 10, fontSize: 14 }}>
              + Submit Another Request
            </button>
          </>
        )}
      </div>
    </div>
  );
}
