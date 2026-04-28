'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { CATEGORY_META } from '@/lib/catalog';
import AdminHeader from '@/components/AdminHeader';

const CATEGORIES = ['sofas', 'chairs', 'dining', 'beds', 'mattresses', 'storage'];

const inputStyle = {
  padding: '10px 14px', border: '1px solid rgba(27,35,84,0.3)', borderRadius: 8,
  fontFamily: 'inherit', fontSize: 14, background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box',
};

export default function AdminDealersPage() {
  const router = useRouter();
  const [dealers, setDealers] = useState([]);
  const [categoryDefaults, setCategoryDefaults] = useState({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [discountForm, setDiscountForm] = useState({});
  const [loadingDiscounts, setLoadingDiscounts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }

      const [{ data: dealerList }, { data: defRows }] = await Promise.all([
        supabase.from('dealers').select('id, business_name, contact_name, email, phone, city').order('business_name'),
        supabase.from('category_defaults').select('category, default_discount, discount_cap'),
      ]);

      const defsMap = {};
      for (const d of (defRows || [])) {
        defsMap[d.category] = { default: d.default_discount, cap: d.discount_cap };
      }

      setDealers(dealerList || []);
      setCategoryDefaults(defsMap);
      setLoading(false);
    }
    load();
  }, [router]);

  async function openEdit(dealer) {
    setEditing(dealer.id);
    setLoadingDiscounts(true);
    const supabase = createClient();
    const { data } = await supabase
      .from('dealer_category_discounts')
      .select('category, discount_pct')
      .eq('dealer_id', dealer.id);

    const form = {};
    for (const cat of CATEGORIES) {
      const existing = data?.find(d => d.category === cat);
      const fallback = categoryDefaults[cat]?.default ?? 0.25;
      form[cat] = Math.round((existing?.discount_pct ?? fallback) * 100);
    }
    setDiscountForm(form);
    setLoadingDiscounts(false);
  }

  async function saveDiscounts(dealerId) {
    for (const cat of CATEGORIES) {
      const val = parseFloat(discountForm[cat]);
      const cap = Math.round((categoryDefaults[cat]?.cap ?? 0.40) * 100);
      if (isNaN(val) || val < 0 || val > 100) {
        setToast('All discounts must be between 0 and 100.');
        setTimeout(() => setToast(''), 3000);
        return;
      }
      if (val > cap) {
        setToast(`${CATEGORY_META[cat]?.heading || cat}: discount exceeds the ${cap}% cap.`);
        setTimeout(() => setToast(''), 4000);
        return;
      }
    }

    setSaving(true);
    const supabase = createClient();
    const upserts = CATEGORIES.map(cat => ({
      dealer_id:    dealerId,
      category:     cat,
      discount_pct: parseFloat(discountForm[cat]) / 100,
    }));

    const { error } = await supabase
      .from('dealer_category_discounts')
      .upsert(upserts, { onConflict: 'dealer_id,category' });

    setSaving(false);
    if (!error) {
      setEditing(null);
      setToast('Discounts saved.');
    } else {
      setToast('Save failed — try again.');
    }
    setTimeout(() => setToast(''), 3000);
  }

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading dealers…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <AdminHeader />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', color: '#fff', fontSize: 14, padding: '12px 24px', borderRadius: 10, zIndex: 999, boxShadow: '0 4px 16px rgba(0,0,0,0.15)', background: (toast.includes('failed') || toast.includes('exceeds') || toast.includes('must')) ? '#B91C1C' : '#3B6D11' }}>
          {toast}
        </div>
      )}

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>Dealers</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 28 }}>
          Set per-category discounts for each dealer. Defaults are set in{' '}
          <span onClick={() => router.push('/admin/settings')} style={{ color: '#C4924A', cursor: 'pointer', textDecoration: 'underline' }}>Pricing Settings</span>.
        </div>

        {dealers.length === 0 ? (
          <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: '48px 24px', textAlign: 'center', color: '#5C6B8A' }}>
            No dealer profiles found. Dealers must log in first.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {dealers.map(dealer => {
              const isEditing = editing === dealer.id;
              return (
                <div key={dealer.id} style={{
                  background: '#FDFAF4', borderRadius: 12, padding: 20,
                  border: isEditing ? '1.5px solid #C4924A' : '1px solid rgba(27,35,84,0.15)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 500, color: '#1B2354', marginBottom: 4 }}>{dealer.business_name}</div>
                      <div style={{ fontSize: 12, color: '#5C6B8A' }}>
                        {[dealer.contact_name, dealer.city, dealer.phone].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    {!isEditing ? (
                      <button onClick={() => openEdit(dealer)} style={{ background: 'none', border: '1px solid rgba(27,35,84,0.3)', fontSize: 12, padding: '6px 14px', borderRadius: 6, cursor: 'pointer', color: '#1B2354', fontFamily: 'inherit', flexShrink: 0 }}>
                        Edit Discounts
                      </button>
                    ) : (
                      <button onClick={() => setEditing(null)} style={{ background: 'none', border: 'none', color: '#5C6B8A', cursor: 'pointer', fontSize: 22, lineHeight: 1 }}>×</button>
                    )}
                  </div>

                  {isEditing && (
                    <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(27,35,84,0.1)' }}>
                      {loadingDiscounts ? (
                        <div style={{ fontSize: 13, color: '#5C6B8A' }}>Loading…</div>
                      ) : (
                        <>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 80px', gap: 10, padding: '0 4px 10px', fontSize: 11, fontWeight: 500, color: '#8090B0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            <div>Category</div>
                            <div>Discount %</div>
                            <div>Cap</div>
                          </div>
                          {CATEGORIES.map(cat => {
                            const cap = Math.round((categoryDefaults[cat]?.cap ?? 0.40) * 100);
                            const val = discountForm[cat] ?? '';
                            const overCap = parseFloat(val) > cap;
                            return (
                              <div key={cat} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 80px', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                                <div style={{ fontSize: 13, color: '#1B2354' }}>{CATEGORY_META[cat]?.heading || cat}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <input
                                    type="number" min="0" max={cap} step="1"
                                    value={val}
                                    onChange={e => setDiscountForm(f => ({ ...f, [cat]: e.target.value }))}
                                    style={{ ...inputStyle, width: 70, fontSize: 14, textAlign: 'right', borderColor: overCap ? '#B91C1C' : 'rgba(27,35,84,0.3)', padding: '8px 10px' }}
                                  />
                                  <span style={{ fontSize: 13, color: '#5C6B8A' }}>%</span>
                                </div>
                                <div style={{ fontSize: 12, color: '#8090B0' }}>max {cap}%</div>
                              </div>
                            );
                          })}
                          <button
                            onClick={() => saveDiscounts(dealer.id)}
                            disabled={saving}
                            style={{ background: '#1B2354', color: '#FDFAF4', border: 'none', padding: '9px 24px', borderRadius: 6, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', marginTop: 10, opacity: saving ? 0.7 : 1 }}
                          >
                            {saving ? 'Saving…' : 'Save Discounts'}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
