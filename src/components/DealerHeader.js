'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const NAV = [
  { label: 'Catalog',         path: '/catalog' },
  { label: 'My Orders',       path: '/orders' },
  { label: 'Custom Requests', path: '/custom-requests' },
  { label: 'Profile',         path: '/profile' },
];

export default function DealerHeader({ cartCount, onCartClick }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    sessionStorage.clear();
    router.push('/');
  }

  function navigate(path) {
    setMenuOpen(false);
    router.push(path);
  }

  return (
    <header className="sticky top-0 z-50 bg-card border-b border-navy/10">
      {/* Main bar */}
      <div className="flex items-center justify-between h-14 px-5 sm:px-8">

        {/* Left: hamburger (mobile) + logo + nav (desktop) */}
        <div className="flex items-center gap-4" style={{ paddingLeft: '1rem' }}>
          {/* Hamburger — visible only on small screens */}
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="sm:hidden flex flex-col justify-center items-center gap-1.5 w-8 h-8 bg-transparent border-none cursor-pointer"
            aria-label="Menu"
          >
            <span className={`block w-5 h-0.5 bg-navy transition-all duration-200 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
            <span className={`block w-5 h-0.5 bg-navy transition-all duration-200 ${menuOpen ? 'opacity-0' : ''}`} />
            <span className={`block w-5 h-0.5 bg-navy transition-all duration-200 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
          </button>

          {/* Logo */}
          <button onClick={() => navigate('/catalog')} className="font-serif text-xl font-semibold text-navy bg-transparent border-none cursor-pointer">
            Anvaya <span className="text-gold">Home</span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden sm:flex items-center gap-5 ml-2">
            {NAV.map(n => (
              <button key={n.path} onClick={() => navigate(n.path)}
                className="text-sm text-navy-mid hover:text-navy transition-colors bg-transparent border-none cursor-pointer font-sans">
                {n.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Right: cart + sign out */}
        <div className="flex items-center gap-3" style={{ paddingRight: '1rem' }}>
          {onCartClick !== undefined && (
            <button onClick={onCartClick}
              style={{ padding: '0.5rem' }}
              className="flex items-center gap-2 bg-navy text-card text-sm px-5 py-2.5 rounded-md hover:bg-navy-dark transition-colors border-none cursor-pointer font-sans">
              🛒 <span className="hidden xs:inline">Cart</span>
              <span className="bg-gold text-white text-xs font-medium px-2 py-0.5 rounded-full min-w-[20px] text-center">
                {cartCount || 0}
              </span>
            </button>
          )}
          {/* Sign out hidden on mobile — it lives in the hamburger menu instead */}
          <button onClick={signOut}
            style={{ padding: '0.5rem' }}
            className="hidden sm:block text-sm text-navy-mid border border-navy/20 rounded-md hover:bg-cream transition-colors bg-transparent cursor-pointer font-sans">
            Sign Out
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="sm:hidden bg-card border-t border-navy/10" style={{ padding: '0.5rem 0 0.5rem 1rem' }}>
          {NAV.map(n => (
            <button key={n.path} onClick={() => navigate(n.path)}
              className="w-full text-left text-sm text-navy-mid hover:text-navy py-3.5 border-b border-navy/5 last:border-0 bg-transparent border-none cursor-pointer font-sans block">
              {n.label}
            </button>
          ))}
          <button onClick={signOut}
            className="w-full text-left text-sm text-navy-mid hover:text-navy py-3.5 bg-transparent border-none cursor-pointer font-sans block">
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
}
