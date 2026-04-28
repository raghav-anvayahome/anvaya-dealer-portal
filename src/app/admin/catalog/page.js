'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { fetchCatalog, fmt } from '@/lib/catalog';
import { S } from '@/lib/styles';
import ConfigureModal from '@/components/ConfigureModal';

export default function AdminCatalogPage() {
  const router = useRouter();
  const [currentCat, setCurrentCat] = useState('sofas');
  const [cart, setCart] = useState([]);
  const [modalProduct, setModalProduct] = useState(null);
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    async function check() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }

      const stored = sessionStorage.getItem('ah_admin_cart');
      if (stored) {
        try { setCart(JSON.parse(stored)); } catch {}
      }
      setCatalog(await fetchCatalog(supabase, null));
    }
    check();
  }, [router]);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  function addToCart(item) {
    setCart(prev => {
      const updated = [...prev, item];
      sessionStorage.setItem('ah_admin_cart', JSON.stringify(updated));
      return updated;
    });
  }

  if (!catalog) return (
    <div style={{ ...S.body, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  return (
    <div style={S.body}>
      {/* Admin header */}
      <div style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={S.logo}>Anvaya <span style={S.logoSpan}>Home</span></div>
          <span style={{ fontSize: 12, background: '#1B2354', color: '#FDFAF4', padding: '3px 10px', borderRadius: 20 }}>Admin</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/admin/cart')} style={{ ...S.btn, display: 'flex', alignItems: 'center', gap: 8 }}>
            Cart
            <span style={{ background: '#C4924A', borderRadius: 10, padding: '1px 7px', fontSize: 11 }}>
              {cartCount}
            </span>
          </button>
          <button onClick={() => router.push('/admin/orders')} style={S.btnOutline}>← Orders</button>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1 }}>
        {/* Sidebar */}
        <div style={{ width: 200, background: '#FDFAF4', borderRight: '1px solid rgba(27,35,84,0.15)', padding: '20px 0', minHeight: 'calc(100vh - 56px)', flexShrink: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.08em', color: '#5C6B8A', padding: '0 20px 12px', textTransform: 'uppercase' }}>Categories</div>
          {Object.entries(catalog).map(([key, cat]) => (
            <div key={key} onClick={() => setCurrentCat(key)} style={{
              padding: '10px 20px', cursor: 'pointer', fontSize: 13,
              borderLeft: `3px solid ${currentCat === key ? '#C4924A' : 'transparent'}`,
              background: currentCat === key ? '#F5F0E8' : 'none',
              color: currentCat === key ? '#1B2354' : '#5C6B8A',
              fontWeight: currentCat === key ? 500 : 400,
            }}>
              {cat.heading}
            </div>
          ))}
        </div>

        {/* Product grid */}
        <div style={{ flex: 1, padding: 24, overflowY: 'auto' }}>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>
            {catalog[currentCat]?.heading}
          </div>
          <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 20 }}>
            {catalog[currentCat]?.desc}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {(catalog[currentCat]?.products || []).map(p => (
              <div key={p.sku} onClick={() => setModalProduct(p)} style={{ ...S.card, cursor: 'pointer', padding: 0, overflow: 'hidden' }}>
                <div style={{ height: 140, background: '#F5F0E8', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {p.image_url
                    ? <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontSize: 52 }}>{p.icon}</span>
                  }
                </div>
                <div style={{ padding: '14px 16px' }}>
                  <div style={{ fontFamily: 'Georgia,serif', fontSize: 18, fontWeight: 600, color: '#1B2354' }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: '#5C6B8A', marginBottom: 8 }}>{p.sku}</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
                    {p.configs.slice(0, 3).map(c => (
                      <span key={c.name} style={{ fontSize: 10, padding: '2px 8px', background: '#F5F0E8', borderRadius: 20, color: '#5C6B8A' }}>{c.name}</span>
                    ))}
                    {p.configs.length > 3 && (
                      <span style={{ fontSize: 10, padding: '2px 8px', background: '#F5F0E8', borderRadius: 20, color: '#5C6B8A' }}>+{p.configs.length - 3}</span>
                    )}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 500, color: '#1B2354' }}>
                    From {fmt(p.price)} <span style={{ fontSize: 11, fontWeight: 400, color: '#5C6B8A' }}>/ unit</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modalProduct && (
        <ConfigureModal
          product={modalProduct}
          onClose={() => setModalProduct(null)}
          onAdd={addToCart}
        />
      )}
    </div>
  );
}
