'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { CATEGORY_META } from '@/lib/catalog';
import AdminHeader from '@/components/AdminHeader';

const CATEGORIES = ['sofas', 'chairs', 'dining', 'beds', 'mattresses', 'storage'];

const inputStyle = {
  width: 72, padding: '8px 10px', border: '1px solid rgba(27,35,84,0.3)',
  borderRadius: 8, fontFamily: 'inherit', fontSize: 14,
  background: '#FDFAF4', color: '#0D1533', textAlign: 'right', boxSizing: 'border-box',
};

export default function AdminSettingsPage() {
  const router = useRouter();
  const [defaults, setDefaults] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id, role').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }
      if (adminCheck.role === 'staff') { router.push('/admin/orders'); return; }

      const { data } = await supabase.from('category_defaults').select('category, default_discount, discount_cap');
      const map = {};
      for (const row of (data || [])) {
        map[row.category] = {
          default_discount: Math.round(row.default_discount * 100),
          discount_cap:     Math.round(row.discount_cap * 100),
        };
      }
      setDefaults(map);
      setLoading(false);
    }
    load();
  }, [router]);

  function update(category, field, value) {
    setDefaults(prev => ({ ...prev, [category]: { ...prev[category], [field]: value } }));
  }

  async function save() {
    for (const cat of CATEGORIES) {
      const d = parseFloat(defaults[cat]?.default_discount);
      const c = parseFloat(defaults[cat]?.discount_cap);
      if (isNaN(d) || d < 0 || d > 100 || isNaN(c) || c < 0 || c > 100) {
        setToast('All values must be between 0 and 100.');
        setTimeout(() => setToast(''), 3000);
        return;
      }
      if (d > c) {
        const label = CATEGORY_META[cat]?.heading || cat;
        setToast(`${label}: default discount can't exceed the cap.`);
        setTimeout(() => setToast(''), 4000);
        return;
      }
    }

    setSaving(true);
    const supabase = createClient();
    const upserts = CATEGORIES.map(cat => ({
      category:         cat,
      default_discount: parseFloat(defaults[cat]?.default_discount) / 100,
      discount_cap:     parseFloat(defaults[cat]?.discount_cap)     / 100,
    }));
    const { error } = await supabase.from('category_defaults').upsert(upserts, { onConflict: 'category' });
    setSaving(false);
    setToast(error ? 'Save failed — try again.' : 'Settings saved.');
    setTimeout(() => setToast(''), 3000);
  }

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  const isError = toast && (toast.includes('failed') || toast.includes("can't") || toast.includes('must'));

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <AdminHeader />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: isError ? '#B91C1C' : '#3B6D11', color: '#fff', fontSize: 14, padding: '12px 24px', borderRadius: 10, zIndex: 999, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          {toast}
        </div>
      )}

      <div style={{ maxWidth: 660, margin: '0 auto', padding: '40px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>Pricing Defaults</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 32 }}>
          Default and maximum discount per product category. Individual dealers can be given a different discount
          from the Dealers page — they can never exceed the cap.
        </div>

        <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 110px', gap: 12, paddingBottom: 10, fontSize: 11, fontWeight: 500, color: '#5C6B8A', letterSpacing: '0.06em', textTransform: 'uppercase', borderBottom: '1px solid rgba(27,35,84,0.1)', marginBottom: 16 }}>
            <div>Category</div>
            <div>Default Discount</div>
            <div>Maximum Cap</div>
          </div>

          {CATEGORIES.map((cat, i) => {
            const row = defaults[cat] || {};
            return (
              <div key={cat} style={{ display: 'grid', gridTemplateColumns: '1fr 110px 110px', gap: 12, alignItems: 'center', paddingBottom: 14, marginBottom: 14, borderBottom: i < CATEGORIES.length - 1 ? '1px solid rgba(27,35,84,0.07)' : 'none' }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#1B2354' }}>{CATEGORY_META[cat]?.heading || cat}</div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="number" min="0" max="100" step="1"
                    value={row.default_discount ?? ''}
                    onChange={e => update(cat, 'default_discount', e.target.value)}
                    style={inputStyle}
                  />
                  <span style={{ fontSize: 13, color: '#5C6B8A' }}>%</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="number" min="0" max="100" step="1"
                    value={row.discount_cap ?? ''}
                    onChange={e => update(cat, 'discount_cap', e.target.value)}
                    style={inputStyle}
                  />
                  <span style={{ fontSize: 13, color: '#5C6B8A' }}>%</span>
                </div>
              </div>
            );
          })}

          <button
            onClick={save}
            disabled={saving}
            style={{ width: '100%', padding: 13, fontSize: 15, marginTop: 4, background: '#1B2354', color: '#FDFAF4', border: 'none', borderRadius: 8, fontFamily: 'inherit', fontWeight: 500, cursor: 'pointer', opacity: saving ? 0.7 : 1 }}
          >
            {saving ? 'Saving…' : 'Save Defaults'}
          </button>
        </div>

        <div style={{ fontSize: 12, color: '#8090B0', marginTop: 16, lineHeight: 1.6 }}>
          Prices are calculated as: <strong>List Price × (1 − Discount%)</strong>, rounded down to the nearest ₹100.
          Changes take effect immediately for all dealers who have not been given a custom discount.
        </div>
      </div>
    </div>
  );
}
