'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { fetchCatalog, getConfigSubcat } from '@/lib/catalog';
import CatalogProductCard from '@/components/CatalogProductCard';
import AdminHeader from '@/components/AdminHeader';
import ConfigureModal from '@/components/ConfigureModal';

export default function AdminCatalogPage() {
  const router = useRouter();
  const [currentCat, setCurrentCat] = useState('sofas');
  const [sofaSubcat, setSofaSubcat] = useState('all');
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
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <AdminHeader />

      <style>{`
        .cat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
        @media (max-width: 1100px) { .cat-grid { grid-template-columns: repeat(3, 1fr); } }
        @media (max-width: 860px)  { .cat-grid { grid-template-columns: repeat(2, 1fr); gap: 14px; } }
        @media (max-width: 500px)  { .cat-grid { grid-template-columns: repeat(1, 1fr); } }
      `}</style>

      <div style={{ display: 'flex', flex: 1 }}>
        {/* Sidebar */}
        <div style={{ width: 200, background: '#FDFAF4', borderRight: '1px solid rgba(27,35,84,0.15)', padding: '20px 0', minHeight: 'calc(100vh - 56px)', flexShrink: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.08em', color: '#5C6B8A', padding: '0 20px 12px', textTransform: 'uppercase' }}>Categories</div>
          {Object.entries(catalog).map(([key, cat]) => (
            <div key={key}>
              <div onClick={() => { setCurrentCat(key); setSofaSubcat('all'); }} style={{
                padding: '10px 20px', cursor: 'pointer', fontSize: 13,
                borderLeft: `3px solid ${currentCat === key ? '#C4924A' : 'transparent'}`,
                background: currentCat === key ? '#F5F0E8' : 'none',
                color: currentCat === key ? '#1B2354' : '#5C6B8A',
                fontWeight: currentCat === key ? 500 : 400,
              }}>
                {cat.heading}
              </div>
              {key === 'sofas' && currentCat === 'sofas' && (
                <div style={{ paddingBottom: 4 }}>
                  {['all', 'Sofa Sets', 'Recliners', 'Sectional Sofas', 'L Type Sofas', 'Luxury Sofas'].map(sub => (
                    <div key={sub} onClick={() => setSofaSubcat(sub)} style={{
                      padding: '7px 20px 7px 32px', cursor: 'pointer', fontSize: 12,
                      color: sofaSubcat === sub ? '#C4924A' : '#5C6B8A',
                      fontWeight: sofaSubcat === sub ? 500 : 400,
                      background: sofaSubcat === sub ? '#FDF6EE' : 'none',
                    }}>
                      {sub === 'all' ? 'All Sofas' : sub}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Product grid */}
        <div style={{ flex: 1, padding: 24, overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
            <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354' }}>
              {catalog[currentCat]?.heading}
            </div>
            {cartCount > 0 && (
              <button onClick={() => router.push('/admin/cart')} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#1B2354', color: '#FDFAF4', border: 'none', padding: '8px 16px', borderRadius: 8, fontFamily: 'inherit', fontSize: 13, fontWeight: 500, cursor: 'pointer', flexShrink: 0 }}>
                View Cart
                <span style={{ background: '#C4924A', borderRadius: 10, padding: '1px 7px', fontSize: 11 }}>{cartCount}</span>
              </button>
            )}
          </div>
          <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 20 }}>
            {catalog[currentCat]?.desc}
          </div>

          <div className="cat-grid">
            {(catalog[currentCat]?.products || [])
              .filter(p => currentCat !== 'sofas' || sofaSubcat === 'all' || p.configs.some(c => getConfigSubcat(c.name) === sofaSubcat))
              .map(p => {
                const filteredProduct = (currentCat === 'sofas' && sofaSubcat !== 'all')
                  ? { ...p, configs: p.configs.filter(c => getConfigSubcat(c.name) === sofaSubcat) }
                  : p;
                return (
                  <CatalogProductCard
                    key={p.sku}
                    product={filteredProduct}
                    onClick={() => setModalProduct(filteredProduct)}
                  />
                );
          })}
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
