'use client';
import { useState } from 'react';
import { FABRICS, FABRIC_CATEGORIES, fmt } from '@/lib/catalog';

export default function ConfigureModal({ product, onClose, onAdd }) {
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [selectedFabric, setSelectedFabric] = useState(null);
  const [fabricTab, setFabricTab] = useState('All');
  const [qty, setQty] = useState(1);
  const [lightbox, setLightbox] = useState(false);

  const visibleFabrics = fabricTab === 'All' ? FABRICS : FABRICS.filter(f => f.category === fabricTab);
  const lineTotal = selectedConfig ? selectedConfig.price * qty : null;

  function handleAdd() {
    if (!selectedConfig || !selectedFabric) return;
    onAdd({
      ...product,
      config: selectedConfig.name,
      price: selectedConfig.price,
      fabric: selectedFabric,
      qty,
      lineTotal: selectedConfig.price * qty,
    });
    onClose();
  }

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(13,21,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#FDFAF4', borderRadius: 16, width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto' }}>

        {/* Product image */}
        {product.image_url && (
          <>
            <div onClick={() => setLightbox(true)} style={{ height: 200, overflow: 'hidden', cursor: 'zoom-in' }}>
              <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            {lightbox && (
              <div onClick={() => setLightbox(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(13,21,51,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: 24, cursor: 'zoom-out' }}>
                <img src={product.image_url} alt={product.name} style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 8, objectFit: 'contain', boxShadow: '0 8px 40px rgba(0,0,0,0.4)' }} />
              </div>
            )}
          </>
        )}

        {/* Header */}
        <div style={{ padding: '24px 28px 20px', borderBottom: '1px solid rgba(27,35,84,0.15)' }}>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 24, fontWeight: 600, color: '#1B2354' }}>{product.name}</div>
          <div style={{ fontSize: 12, color: '#5C6B8A' }}>SKU: {product.sku}</div>
        </div>

        <div style={{ padding: '24px 28px' }}>

          {/* Configuration */}
          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.07em', color: '#5C6B8A', textTransform: 'uppercase', marginBottom: 10 }}>Configuration</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {product.configs.map(c => (
              <button key={c.name} onClick={() => setSelectedConfig(c)} style={{
                padding: '8px 16px',
                border: `1px solid ${selectedConfig?.name === c.name ? '#C4924A' : 'rgba(27,35,84,0.3)'}`,
                borderRadius: 8, background: selectedConfig?.name === c.name ? '#FAEEDA' : 'none',
                fontFamily: 'inherit', fontSize: 13, cursor: 'pointer', color: '#0D1533',
                fontWeight: selectedConfig?.name === c.name ? 500 : 400,
              }}>
                <div>{c.name}</div>
                <div style={{ fontSize: 11, marginTop: 2 }}>
                  {c.price < c.listPrice
                    ? <>
                        <span style={{ color: '#5C6B8A', textDecoration: 'line-through', marginRight: 4 }}>{fmt(c.listPrice)}</span>
                        <span style={{ color: '#3B6D11', fontWeight: 500 }}>{fmt(c.price)}</span>
                      </>
                    : <span style={{ color: '#5C6B8A' }}>{fmt(c.price)}</span>
                  }
                </div>
              </button>
            ))}
          </div>

          {/* Fabric — with category tabs */}
          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.07em', color: '#5C6B8A', textTransform: 'uppercase', marginBottom: 10 }}>Fabric Selection</div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
            {FABRIC_CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setFabricTab(cat)} style={{
                padding: '5px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer',
                border: `1px solid ${fabricTab === cat ? '#C4924A' : 'rgba(27,35,84,0.25)'}`,
                background: fabricTab === cat ? '#FAEEDA' : 'none',
                color: fabricTab === cat ? '#854F0B' : '#5C6B8A',
                fontFamily: 'inherit', fontWeight: fabricTab === cat ? 500 : 400,
              }}>{cat}</button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 20 }}>
            {visibleFabrics.map((f, i) => (
              <div key={i} onClick={() => setSelectedFabric(f)} style={{
                border: `1.5px solid ${selectedFabric?.code === f.code ? '#C4924A' : 'rgba(27,35,84,0.15)'}`,
                borderRadius: 8, padding: 10, cursor: 'pointer',
                background: selectedFabric?.code === f.code ? '#FAEEDA' : 'none',
                textAlign: 'center',
              }}>
                <div style={{ width: '100%', height: 40, borderRadius: 6, background: f.color, border: '1px solid rgba(0,0,0,0.1)', marginBottom: 6 }} />
                <div style={{ fontSize: 12, fontWeight: 500, color: '#0D1533' }}>{f.name}</div>
                <div style={{ fontSize: 10, color: '#5C6B8A' }}>{f.code}</div>
              </div>
            ))}
          </div>

          {/* Quantity */}
          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.07em', color: '#5C6B8A', textTransform: 'uppercase', marginBottom: 10 }}>Quantity</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <button onClick={() => setQty(q => Math.max(1, q - 1))} style={{ width: 32, height: 32, border: '1px solid rgba(27,35,84,0.3)', background: 'none', borderRadius: 6, fontSize: 16, cursor: 'pointer' }}>−</button>
            <span style={{ fontSize: 18, fontWeight: 500, minWidth: 24, textAlign: 'center' }}>{qty}</span>
            <button onClick={() => setQty(q => q + 1)} style={{ width: 32, height: 32, border: '1px solid rgba(27,35,84,0.3)', background: 'none', borderRadius: 6, fontSize: 16, cursor: 'pointer' }}>+</button>
          </div>

          <div style={{ background: '#F5F0E8', borderRadius: 8, padding: '12px 16px', fontSize: 13, color: '#5C6B8A' }}>
            {lineTotal
              ? <>Item total: <strong style={{ color: '#1B2354' }}>{fmt(lineTotal)}</strong></>
              : 'Select a configuration to see the price'
            }
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 28px 24px', display: 'flex', gap: 12 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 11, border: '1px solid rgba(27,35,84,0.3)', background: 'none', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, cursor: 'pointer', color: '#5C6B8A' }}>Cancel</button>
          <button onClick={handleAdd} disabled={!selectedConfig || !selectedFabric} style={{
            flex: 2, padding: 11, border: 'none', borderRadius: 8,
            fontFamily: 'inherit', fontSize: 14, cursor: 'pointer', fontWeight: 500,
            background: (!selectedConfig || !selectedFabric) ? '#ccc' : '#1B2354',
            color: '#FDFAF4',
          }}>Add to Cart</button>
        </div>
      </div>
    </div>
  );
}
