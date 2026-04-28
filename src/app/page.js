'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleEmailLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (err) {
      setError(err.message === 'Invalid login credentials'
        ? 'Incorrect email or password. Please try again.'
        : err.message);
    } else {
      router.push('/catalog');
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F5F0E8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, width: '100%', maxWidth: 420, padding: '48px 40px' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', fontFamily: 'Georgia, serif', fontSize: 32, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>
          Anvaya <span style={{ color: '#C4924A' }}>Home</span>
        </div>
        <div style={{ textAlign: 'center', fontSize: 13, color: '#5C6B8A', marginBottom: 36 }}>
          Dealer Portal — Exclusive Access
        </div>

        {/* Tab switcher */}
        <div style={{ display: 'flex', background: '#F5F0E8', borderRadius: 8, padding: 4, marginBottom: 32 }}>
          {['email', 'otp'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: '9px 8px', border: 'none', borderRadius: 6,
              fontFamily: 'inherit', fontSize: 13, cursor: 'pointer',
              background: tab === t ? '#FDFAF4' : 'transparent',
              color: tab === t ? '#1B2354' : '#5C6B8A',
              fontWeight: tab === t ? 500 : 400,
            }}>
              {t === 'email' ? 'Email & Password' : 'Mobile / OTP'}
            </button>
          ))}
        </div>

        {tab === 'email' ? (
          <form onSubmit={handleEmailLogin}>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 500, color: '#5C6B8A', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                Email Address
              </label>
              <input
                style={{ width: '100%', padding: '12px 14px', border: '1px solid rgba(27,35,84,0.3)', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box' }}
                type="email" placeholder="dealer@example.com"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 500, color: '#5C6B8A', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                Password
              </label>
              <input
                style={{ width: '100%', padding: '12px 14px', border: '1px solid rgba(27,35,84,0.3)', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box' }}
                type="password" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)} required />
            </div>

            {error && (
              <div style={{ fontSize: 13, color: '#B91C1C', background: '#FEE2E2', borderRadius: 8, padding: '12px 14px', marginBottom: 20 }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              width: '100%', background: '#1B2354', color: '#FDFAF4', border: 'none',
              borderRadius: 8, padding: '14px', fontSize: 15, fontWeight: 500,
              cursor: 'pointer', fontFamily: 'inherit', opacity: loading ? 0.7 : 1,
            }}>
              {loading ? 'Signing in…' : 'Sign In to Portal'}
            </button>
          </form>
        ) : (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{ fontSize: 36, marginBottom: 16 }}>📱</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#1B2354', marginBottom: 10 }}>Mobile OTP — Coming Soon</div>
            <div style={{ fontSize: 13, color: '#5C6B8A', lineHeight: 1.7 }}>
              OTP login via SMS will be available shortly.<br />
              Please use Email & Password to sign in for now.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
