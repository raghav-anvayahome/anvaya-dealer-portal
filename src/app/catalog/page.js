'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { fetchCatalog, fmt } from '@/lib/catalog';
import ConfigureModal from '@/components/ConfigureModal';
import DealerHeader from '@/components/DealerHeader';

const VISIBLE_CATS = ['sofas', 'chairs', 'beds', 'mattresses'];
const SOFA_SUBCATS = ['all', 'Sofa Sets', 'Recliners', 'Sectional Sofas', 'L Type Sofas', 'Luxury Sofas'];

export default function CatalogPage() {
  const router = useRouter();
  const [currentCat, setCurrentCat] = useState('sofas');
  const [sofaSubcat, setSofaSubcat] = useState('all');
  const [cart, setCart] = useState([]);
  const [modalProduct, setModalProduct] = useState(null);
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      setCatalog(await fetchCatalog(supabase, user.id));

      const stored = sessionStorage.getItem('ah_cart');
      if (stored) {
        try { setCart(JSON.parse(stored)); } catch {}
      }
    }
    load();
  }, [router]);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  function addToCart(item) {
    setCart(prev => [...prev, item]);
  }

  function goToCart() {
    sessionStorage.setItem('ah_cart', JSON.stringify(cart));
    router.push('/cart');
  }

  if (!catalog) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  const visibleCats = VISIBLE_CATS.filter(k => catalog[k]);

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <style>{`
        .cat-layout   { display: flex; flex: 1; }
        .cat-sidebar  { width: 210px; flex-shrink: 0; background: #FDFAF4; border-right: 1px solid rgba(27,35,84,0.15); padding: 20px 0; min-height: calc(100vh - 56px); }
        .cat-mobile-nav { display: none; }
        .cat-content  { flex: 1; min-width: 0; padding: 24px; overflow-y: auto; }
        .cat-grid     { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }

        @media (max-width: 1100px) {
          .cat-grid { grid-template-columns: repeat(3, 1fr); }
        }
        @media (max-width: 860px) {
          .cat-sidebar    { display: none; }
          .cat-mobile-nav { display: block; background: #FDFAF4; border-bottom: 1px solid rgba(27,35,84,0.12); padding: 0 16px; }
          .cat-content    { padding: 16px; }
          .cat-grid       { grid-template-columns: repeat(2, 1fr); gap: 14px; }
        }
        @media (max-width: 500px) {
          .cat-grid { grid-template-columns: repeat(1, 1fr); }
          .cat-content { padding: 12px; }
        }
      `}</style>

      <DealerHeader cartCount={cartCount} onCartClick={goToCart} />

      {/* Mobile category nav */}
      <div className="cat-mobile-nav">
        <div style={{ display: 'flex', overflowX: 'auto', gap: 4, padding: '10px 0', scrollbarWidth: 'none' }}>
          {visibleCats.map(key => (
            <button key={key} onClick={() => setCurrentCat(key)} style={{
              flexShrink: 0, padding: '7px 16px', borderRadius: 20, border: 'none', cursor: 'pointer',
              fontSize: 13, fontFamily: 'inherit', fontWeight: currentCat === key ? 600 : 400,
              background: currentCat === key ? '#1B2354' : 'transparent',
              color: currentCat === key ? '#FDFAF4' : '#5C6B8A',
            }}>
              {catalog[key].heading}
            </button>
          ))}
        </div>
        {currentCat === 'sofas' && (
          <div style={{ display: 'flex', overflowX: 'auto', gap: 4, padding: '6px 0 10px', scrollbarWidth: 'none' }}>
            {SOFA_SUBCATS.map(sub => (
              <button key={sub} onClick={() => setSofaSubcat(sub)} style={{
                flexShrink: 0, padding: '5px 14px', borderRadius: 20, cursor: 'pointer', fontFamily: 'inherit',
                fontSize: 12, fontWeight: sofaSubcat === sub ? 500 : 400,
                border: `1px solid ${sofaSubcat === sub ? '#C4924A' : 'rgba(27,35,84,0.2)'}`,
                background: sofaSubcat === sub ? '#FAEEDA' : 'transparent',
                color: sofaSubcat === sub ? '#854F0B' : '#5C6B8A',
              }}>
                {sub === 'all' ? 'All Sofas' : sub}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="cat-layout">
        {/* Desktop sidebar */}
        <div className="cat-sidebar">
          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.08em', color: '#5C6B8A', padding: '0 20px 12px', textTransform: 'uppercase' }}>Categories</div>
          {visibleCats.map(key => (
            <div key={key}>
              <div onClick={() => setCurrentCat(key)} style={{
                padding: '10px 20px', cursor: 'pointer', fontSize: 13,
                borderLeft: `3px solid ${currentCat === key ? '#C4924A' : 'transparent'}`,
                background: currentCat === key ? '#F5F0E8' : 'none',
                color: currentCat === key ? '#1B2354' : '#5C6B8A',
                fontWeight: currentCat === key ? 500 : 400,
              }}>
                {catalog[key].heading}
              </div>
              {key === 'sofas' && currentCat === 'sofas' && (
                <div style={{ paddingBottom: 4 }}>
                  {SOFA_SUBCATS.map(sub => (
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
          <div style={{ borderTop: '1px solid rgba(27,35,84,0.1)', marginTop: 16, paddingTop: 16 }}>
            <div onClick={() => router.push('/custom-request')} style={{
              padding: '10px 20px', cursor: 'pointer', fontSize: 13,
              color: '#C4924A', fontWeight: 500,
            }}>
              + Custom Request
            </div>
          </div>
        </div>

        {/* Product grid */}
        <div className="cat-content">
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>
            {catalog[currentCat]?.heading}
          </div>
          <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 20 }}>
            {catalog[currentCat]?.desc}
          </div>

          <div className="cat-grid">
            {(catalog[currentCat]?.products || []).map(p => (
              <div key={p.sku} onClick={() => setModalProduct(p)} style={{
                background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12,
                cursor: 'pointer', padding: 0, overflow: 'hidden',
              }}>
                <div style={{ height: 220, background: '#F5F0E8', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {p.image_url
                    ? <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontSize: 64 }}>{p.icon}</span>
                  }
                </div>
                <div style={{ padding: '16px 18px' }}>
                  <div style={{ fontFamily: 'Georgia,serif', fontSize: 17, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: '#5C6B8A', marginBottom: 10 }}>{p.sku}</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 12 }}>
                    {p.configs.slice(0, 3).map(c => (
                      <span key={c.name} style={{ fontSize: 10, padding: '3px 9px', background: '#F5F0E8', borderRadius: 20, color: '#5C6B8A' }}>{c.name}</span>
                    ))}
                    {p.configs.length > 3 && (
                      <span style={{ fontSize: 10, padding: '3px 9px', background: '#F5F0E8', borderRadius: 20, color: '#5C6B8A' }}>+{p.configs.length - 3}</span>
                    )}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1B2354' }}>
                    From {fmt(p.price)}
                  </div>
                  {p.discountPct > 0 && (
                    <div style={{ fontSize: 11, color: '#3B6D11', marginTop: 6, fontWeight: 500 }}>{Math.round(p.discountPct * 100)}% off list price</div>
                  )}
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
