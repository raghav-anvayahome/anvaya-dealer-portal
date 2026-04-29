import { fmt } from '@/lib/catalog';

export default function CatalogProductCard({ product, onClick, showDiscount = false }) {
  return (
    <div onClick={onClick} style={{
      background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12,
      cursor: 'pointer', padding: 0, overflow: 'hidden',
    }}>
      <div style={{ height: 220, background: '#F5F0E8', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {product.image_url
          ? <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <span style={{ fontSize: 64 }}>{product.icon}</span>
        }
      </div>
      <div style={{ padding: '16px 18px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 17, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>{product.name}</div>
        <div style={{ fontSize: 11, color: '#5C6B8A', marginBottom: 10 }}>{product.sku}</div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 12 }}>
          {product.configs.slice(0, 3).map(c => (
            <span key={c.name} style={{ fontSize: 10, padding: '3px 9px', background: '#F5F0E8', borderRadius: 20, color: '#5C6B8A' }}>{c.name}</span>
          ))}
          {product.configs.length > 3 && (
            <span style={{ fontSize: 10, padding: '3px 9px', background: '#F5F0E8', borderRadius: 20, color: '#5C6B8A' }}>+{product.configs.length - 3}</span>
          )}
        </div>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#1B2354' }}>
          From {fmt(product.price)}
        </div>
        {showDiscount && product.discountPct > 0 && (
          <div style={{ fontSize: 11, color: '#3B6D11', marginTop: 6, fontWeight: 500 }}>
            {Math.round(product.discountPct * 100)}% off list price
          </div>
        )}
      </div>
    </div>
  );
}
