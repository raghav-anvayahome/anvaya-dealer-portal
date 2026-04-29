'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const NAV = [
  { label: '+ Create Order', path: '/admin/catalog',          primary: true },
  { label: 'Dealers',         path: '/admin/dealers' },
  { label: 'Products',        path: '/admin/products' },
  { label: 'Custom Requests', path: '/admin/custom-requests' },
  { label: 'Settings',        path: '/admin/settings',        adminOnly: true },
];

export default function AdminHeader() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [role, setRole] = useState('admin');

  useEffect(() => {
    const cached = sessionStorage.getItem('ah_admin_role');
    if (cached) { setRole(cached); return; }
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      supabase.from('admins').select('role').eq('user_id', user.id).single().then(({ data }) => {
        const r = data?.role || 'admin';
        sessionStorage.setItem('ah_admin_role', r);
        setRole(r);
      });
    });
  }, []);

  const visibleNav = NAV.filter(n => !n.adminOnly || role === 'admin');

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    sessionStorage.removeItem('ah_admin_role');
    router.push('/');
  }

  function navigate(path) {
    setMenuOpen(false);
    router.push(path);
  }

  return (
    <header style={{ background: '#FDFAF4', borderBottom: '1px solid rgba(27,35,84,0.15)', position: 'sticky', top: 0, zIndex: 100 }}>
      <style>{`
        .ah-hamburger    { display: flex; }
        .ah-desktop-nav  { display: none; }
        .ah-mobile-menu  { display: block; }
        @media (min-width: 640px) {
          .ah-hamburger   { display: none; }
          .ah-desktop-nav { display: flex; }
          .ah-mobile-menu { display: none; }
        }
      `}</style>

      {/* Main bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56, padding: '0 24px' }}>

        {/* Left: hamburger (mobile) + logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="ah-hamburger"
            style={{ flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 5, width: 32, height: 32, background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
            aria-label="Menu"
          >
            <span style={{ display: 'block', width: 20, height: 2, background: '#1B2354', borderRadius: 2, transition: 'all 0.2s', transform: menuOpen ? 'rotate(45deg) translateY(7px)' : 'none' }} />
            <span style={{ display: 'block', width: 20, height: 2, background: '#1B2354', borderRadius: 2, transition: 'all 0.2s', opacity: menuOpen ? 0 : 1 }} />
            <span style={{ display: 'block', width: 20, height: 2, background: '#1B2354', borderRadius: 2, transition: 'all 0.2s', transform: menuOpen ? 'rotate(-45deg) translateY(-7px)' : 'none' }} />
          </button>

          <div
            onClick={() => navigate('/admin/orders')}
            style={{ fontFamily: 'Georgia, serif', fontSize: 20, fontWeight: 600, color: '#1B2354', cursor: 'pointer' }}
          >
            Anvaya <span style={{ color: '#C4924A' }}>Home</span>
          </div>
          <span style={{ fontSize: 12, background: '#1B2354', color: '#FDFAF4', padding: '3px 10px', borderRadius: 20 }}>Admin</span>
        </div>

        {/* Right: desktop nav */}
        <div className="ah-desktop-nav" style={{ gap: 10, alignItems: 'center', paddingRight: '1rem' }}>
          {visibleNav.map(n => (
            <button key={n.path} onClick={() => navigate(n.path)} style={{
              background: n.primary ? '#1B2354' : 'none',
              color: n.primary ? '#FDFAF4' : '#1B2354',
              border: n.primary ? 'none' : '1px solid rgba(27,35,84,0.3)',
              padding: '7px 14px', borderRadius: 6, fontSize: 13,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              {n.label}
            </button>
          ))}
          <button onClick={signOut} style={{ background: 'none', border: '1px solid rgba(27,35,84,0.3)', padding: '7px 14px', borderRadius: 6, fontSize: 13, cursor: 'pointer', color: '#1B2354', fontFamily: 'inherit' }}>
            Sign Out
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="ah-mobile-menu" style={{ background: '#FDFAF4', borderTop: '1px solid rgba(27,35,84,0.1)', padding: '0.5rem 0 0.5rem 1rem' }}>
          {visibleNav.map(n => (
            <button key={n.path} onClick={() => navigate(n.path)} style={{
              display: 'block', width: '100%', textAlign: 'left', fontSize: 14,
              color: '#5C6B8A', padding: '12px 0', background: 'transparent',
              border: 'none', borderBottom: '1px solid rgba(27,35,84,0.05)',
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              {n.label}
            </button>
          ))}
          <button onClick={signOut} style={{
            display: 'block', width: '100%', textAlign: 'left', fontSize: 14,
            color: '#5C6B8A', padding: '12px 0', background: 'transparent',
            border: 'none', cursor: 'pointer', fontFamily: 'inherit',
          }}>
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
}
