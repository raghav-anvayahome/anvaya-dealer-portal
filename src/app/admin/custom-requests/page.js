'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AdminHeader from '@/components/AdminHeader';

const STATUS_BADGE = {
  pending:  { label: 'Pending Review',     bg: '#FAEEDA', color: '#854F0B' },
  quoted:   { label: 'Quote Sent',         bg: '#E8F0FE', color: '#1A56DB' },
  accepted: { label: 'Dealer Accepted ✓',  bg: '#EAF3DE', color: '#3B6D11' },
  rejected: { label: 'Dealer Declined',    bg: '#FEE2E2', color: '#B91C1C' },
};

const inputStyle = {
  width: '100%', padding: '10px 14px', border: '1px solid rgba(27,35,84,0.3)',
  borderRadius: 8, fontFamily: 'inherit', fontSize: 14,
  background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 500, color: '#5C6B8A',
  textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6,
};

export default function AdminCustomRequestsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [quotePrice, setQuotePrice] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }

      const { data } = await supabase
        .from('custom_requests')
        .select('*')
        .order('created_at', { ascending: false });

      setRequests(data || []);
      setLoading(false);
    }

    async function silentRefresh() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('custom_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (data) {
        setRequests(data);
        setExpanded(prev => prev ? (data.find(r => r.id === prev.id) || prev) : null);
      }
    }

    load();
    window.addEventListener('focus', silentRefresh);
    return () => window.removeEventListener('focus', silentRefresh);
  }, [router]);

  async function openRequest(req) {
    const supabase = createClient();
    const { data: fresh } = await supabase
      .from('custom_requests')
      .select('*')
      .eq('id', req.id)
      .single();
    const latest = fresh || req;
    setExpanded(latest);
    setQuotePrice(latest.quoted_price ? String(latest.quoted_price) : '');
    setAdminNotes(latest.admin_notes || '');
  }

  async function updateRequest(newStatus) {
    if (!expanded) return;
    setSaving(true);
    const supabase = createClient();

    const updates = {
      status: newStatus,
      admin_notes: adminNotes || null,
      updated_at: new Date().toISOString(),
    };
    const parsed = parseInt(quotePrice, 10);
    if (quotePrice && !isNaN(parsed)) updates.quoted_price = parsed;

    const { error } = await supabase
      .from('custom_requests')
      .update(updates)
      .eq('id', expanded.id);

    if (!error) {
      setRequests(prev => prev.map(r => r.id === expanded.id ? { ...r, ...updates } : r));
      setExpanded(prev => ({ ...prev, ...updates }));
      setToast(`Request marked as "${STATUS_BADGE[newStatus]?.label}"`);
      setTimeout(() => setToast(''), 3000);
    }
    setSaving(false);
  }

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <AdminHeader />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#3B6D11', color: '#fff', fontSize: 14, padding: '12px 24px', borderRadius: 10, zIndex: 999, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          ✓ {toast}
        </div>
      )}

      <div style={{ display: 'flex', maxWidth: 1100, margin: '0 auto', padding: '28px 24px', gap: 24 }}>

        {/* Left — request list */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>Custom Requests</div>
          <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 20 }}>Review, quote, and respond to dealer requests</div>

          {requests.length === 0 ? (
            <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: '48px 24px', textAlign: 'center', color: '#5C6B8A' }}>
              No custom requests yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {requests.map(req => {
                const badge = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
                const isActive = expanded?.id === req.id;
                return (
                  <div key={req.id} onClick={() => openRequest(req)} style={{
                    background: '#FDFAF4', borderRadius: 12, padding: 20, cursor: 'pointer',
                    border: isActive ? '1.5px solid #C4924A' : '1px solid rgba(27,35,84,0.15)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 500, color: '#1B2354' }}>{req.product_category}</div>
                        <div style={{ fontSize: 12, color: '#5C6B8A', marginTop: 3, lineHeight: 1.5 }}>
                          {req.description.length > 80 ? req.description.slice(0, 80) + '…' : req.description}
                        </div>
                        <div style={{ fontSize: 11, color: '#5C6B8A', marginTop: 4 }}>
                          {new Date(req.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                      <span style={{ background: badge.bg, color: badge.color, fontSize: 11, fontWeight: 500, padding: '4px 10px', borderRadius: 20, whiteSpace: 'nowrap' }}>
                        {badge.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right — detail panel */}
        {expanded && (
          <div style={{ width: 380, flexShrink: 0 }}>
            <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 20, position: 'sticky', top: 76 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 16, fontWeight: 500, color: '#1B2354' }}>{expanded.product_category}</div>
                <span style={{ background: STATUS_BADGE[expanded.status]?.bg, color: STATUS_BADGE[expanded.status]?.color, fontSize: 11, fontWeight: 500, padding: '4px 10px', borderRadius: 20 }}>
                  {STATUS_BADGE[expanded.status]?.label}
                </span>
              </div>

              <div style={labelStyle}>Description</div>
              <div style={{ fontSize: 13, color: '#0D1533', lineHeight: 1.6, marginBottom: 16 }}>{expanded.description}</div>

              {expanded.fabric_preference && (
                <>
                  <div style={labelStyle}>Fabric Preference</div>
                  <div style={{ fontSize: 13, color: '#0D1533', marginBottom: 16 }}>{expanded.fabric_preference}</div>
                </>
              )}

              {expanded.image_url && (
                <>
                  <div style={{ ...labelStyle, marginBottom: 6 }}>Reference Image</div>
                  <img src={expanded.image_url} alt="Reference" style={{ width: '100%', borderRadius: 8, marginBottom: 16, border: '1px solid rgba(27,35,84,0.15)' }} />
                </>
              )}

              {(expanded.status === 'accepted' || expanded.status === 'rejected') && (
                <div style={{
                  background: expanded.status === 'accepted' ? '#EAF3DE' : '#FEE2E2',
                  color: expanded.status === 'accepted' ? '#3B6D11' : '#B91C1C',
                  borderRadius: 8, padding: '12px 14px', marginBottom: 16, fontSize: 13,
                }}>
                  {expanded.status === 'accepted'
                    ? '✓ Dealer accepted this quote. An order has been created automatically.'
                    : '✕ Dealer declined this quote.'}
                </div>
              )}

              {expanded.status === 'accepted' && expanded.order_id && (
                <button
                  onClick={() => router.push(`/admin/orders/${expanded.order_id}`)}
                  style={{ width: '100%', padding: 10, marginBottom: 16, fontSize: 13, background: '#1B2354', color: '#FDFAF4', border: 'none', borderRadius: 8, fontFamily: 'inherit', fontWeight: 500, cursor: 'pointer' }}
                >
                  View Order in Admin →
                </button>
              )}

              <div style={{ borderTop: '1px solid rgba(27,35,84,0.15)', paddingTop: 16, marginTop: 4 }}>
                <div style={{ marginBottom: 12 }}>
                  <label style={labelStyle}>
                    Quoted Price (₹) <span style={{ color: '#5C6B8A', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>incl. all taxes</span>
                  </label>
                  <input
                    style={inputStyle}
                    type="number"
                    placeholder="e.g. 45000"
                    value={quotePrice}
                    onChange={e => setQuotePrice(e.target.value)}
                    disabled={expanded.status === 'accepted' || expanded.status === 'rejected'}
                  />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={labelStyle}>
                    Notes to Dealer <span style={{ color: '#5C6B8A', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
                  </label>
                  <textarea
                    rows={3}
                    style={{ ...inputStyle, resize: 'vertical' }}
                    placeholder="Lead time, material notes, anything else…"
                    value={adminNotes}
                    onChange={e => setAdminNotes(e.target.value)}
                    disabled={expanded.status === 'accepted' || expanded.status === 'rejected'}
                  />
                </div>

                {expanded.status !== 'accepted' && expanded.status !== 'rejected' && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => updateRequest('quoted')} disabled={saving || !quotePrice}
                      style={{ flex: 1, padding: 10, background: quotePrice ? '#1B2354' : '#ccc', color: '#FDFAF4', border: 'none', borderRadius: 8, fontFamily: 'inherit', fontSize: 13, cursor: quotePrice ? 'pointer' : 'default', fontWeight: 500 }}>
                      Send Quote
                    </button>
                    <button onClick={() => updateRequest('rejected')} disabled={saving}
                      style={{ padding: 10, background: 'none', color: '#B91C1C', border: '1px solid #B91C1C', borderRadius: 8, fontFamily: 'inherit', fontSize: 13, cursor: 'pointer' }}>
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
