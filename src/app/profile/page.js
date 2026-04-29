'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DealerHeader from '@/components/DealerHeader';

const inputStyle = {
  width: '100%', padding: '12px 14px', border: '1px solid rgba(27,35,84,0.3)',
  borderRadius: 8, fontFamily: 'inherit', fontSize: 14,
  background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 500, color: '#5C6B8A',
  textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8,
};

export default function ProfilePage() {
  const router = useRouter();
  const [form, setForm] = useState({ business_name: '', contact_name: '', phone: '', city: '' });
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
      if (adminCheck) { router.push('/admin/orders'); return; }

      setEmail(user.email || '');

      const { data: profile } = await supabase
        .from('dealers')
        .select('business_name, contact_name, phone, city')
        .eq('id', user.id)
        .single();

      if (profile) {
        setForm({
          business_name: profile.business_name || '',
          contact_name:  profile.contact_name  || '',
          phone:         profile.phone         || '',
          city:          profile.city          || '',
        });
      }
      setLoading(false);
    }
    load();
  }, [router]);

  function update(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function save(e) {
    e.preventDefault();
    if (!form.business_name.trim()) return;
    setSaving(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase
      .from('dealers')
      .upsert({
        id:            user.id,
        business_name: form.business_name.trim(),
        contact_name:  form.contact_name.trim() || null,
        email:         email,
        phone:         form.phone.trim()        || null,
        city:          form.city.trim()         || null,
      }, { onConflict: 'id' });

    setSaving(false);
    if (!error) {
      setToast('Profile saved.');
      setTimeout(() => setToast(''), 3000);
    } else {
      setToast('Save failed — try again.');
      setTimeout(() => setToast(''), 3000);
    }
  }

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  const isError = toast.includes('failed');

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <DealerHeader />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: isError ? '#B91C1C' : '#3B6D11', color: '#fff', fontSize: 14, padding: '12px 24px', borderRadius: 10, zIndex: 999, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          {isError ? toast : `✓ ${toast}`}
        </div>
      )}

      <div style={{ maxWidth: 560, margin: '0 auto', padding: '36px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>My Profile</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 32 }}>Your business details shown to the Anvaya Home team</div>

        <form onSubmit={save}>
          <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, padding: 24 }}>

            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>
                Business Name <span style={{ color: '#C4924A' }}>*</span>
              </label>
              <input
                type="text"
                value={form.business_name}
                onChange={e => update('business_name', e.target.value)}
                placeholder="Your dealership or store name"
                required
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Contact Name</label>
              <input
                type="text"
                value={form.contact_name}
                onChange={e => update('contact_name', e.target.value)}
                placeholder="Your name"
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Email Address</label>
              <input
                type="email"
                value={email}
                disabled
                style={{ ...inputStyle, color: '#8090B0', cursor: 'not-allowed' }}
              />
              <div style={{ fontSize: 11, color: '#8090B0', marginTop: 6 }}>Email is set by your login and cannot be changed here.</div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => update('phone', e.target.value)}
                placeholder="+91 98765 43210"
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={labelStyle}>City</label>
              <input
                type="text"
                value={form.city}
                onChange={e => update('city', e.target.value)}
                placeholder="Mumbai, Bangalore…"
                style={inputStyle}
              />
            </div>

            <button type="submit" disabled={saving || !form.business_name.trim()} style={{
              width: '100%', padding: 13, fontSize: 15, background: '#1B2354', color: '#FDFAF4',
              border: 'none', borderRadius: 8, fontFamily: 'inherit', fontWeight: 500,
              cursor: (!form.business_name.trim() || saving) ? 'not-allowed' : 'pointer',
              opacity: (!form.business_name.trim() || saving) ? 0.6 : 1,
            }}>
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
