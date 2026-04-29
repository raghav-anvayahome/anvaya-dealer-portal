'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AdminHeader from '@/components/AdminHeader';

const CATEGORY_ORDER = ['sofas', 'chairs', 'dining', 'beds', 'mattresses', 'storage'];

const CATEGORY_CODES = {
  sofas:      'SF',
  chairs:     'CH',
  dining:     'DN',
  beds:       'BD',
  mattresses: 'MT',
  storage:    'ST',
};

const CATEGORY_ICONS = {
  sofas:      '🛋️',
  chairs:     '🪑',
  dining:     '🍽️',
  beds:       '🛏️',
  mattresses: '🛏️',
  storage:    '🗄️',
};

function generateSku(name, category, existingSkus) {
  const code = CATEGORY_CODES[category] || category.slice(0, 2).toUpperCase();
  const slug = name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const base = `AH-${code}-${slug}`;
  if (!existingSkus.has(base)) return base;
  let n = 2;
  while (existingSkus.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

const inputStyle = {
  width: '100%', padding: '10px 14px', border: '1px solid rgba(27,35,84,0.3)',
  borderRadius: 8, fontFamily: 'inherit', fontSize: 14,
  background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 500, color: '#5C6B8A',
  textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8,
};

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(null);
  const [toast, setToast] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('sofas');
  const [adding, setAdding] = useState(false);
  const fileInputRef = useRef(null);
  const uploadingForRef = useRef(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }

      const { data } = await supabase
        .from('products')
        .select('id, name, sku, category, icon, image_url, is_active, product_configs(id)')
        .order('category')
        .order('sku');

      setProducts(data || []);
      setLoading(false);
    }
    load();
  }, [router]);

  async function addProduct() {
    if (!newName.trim()) return;
    setAdding(true);
    const supabase = createClient();

    const existingSkus = new Set(products.map(p => p.sku));
    const sku = generateSku(newName.trim(), newCategory, existingSkus);
    const icon = CATEGORY_ICONS[newCategory] || '📦';

    const { data, error } = await supabase
      .from('products')
      .insert({ name: newName.trim(), sku, category: newCategory, icon, is_active: true })
      .select('id, name, sku, category, icon, image_url, is_active, product_configs(id)')
      .single();

    setAdding(false);
    if (error) { showToast('Failed to add product — try again.'); return; }

    setProducts(prev => [...prev, data]);
    setShowAddModal(false);
    setNewName('');
    setNewCategory('sofas');
    router.push(`/admin/products/${data.id}`);
  }

  async function toggleActive(product) {
    const supabase = createClient();
    const next = !product.is_active;
    const { error } = await supabase.from('products').update({ is_active: next }).eq('id', product.id);
    if (!error) setProducts(prev => prev.map(p => p.id === product.id ? { ...p, is_active: next } : p));
  }

  function triggerUpload(product) {
    uploadingForRef.current = product;
    fileInputRef.current.value = '';
    fileInputRef.current.click();
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    const product = uploadingForRef.current;
    if (!file || !product) return;

    const ext = file.name.split('.').pop().toLowerCase();
    const path = `${product.sku}.${ext}`;

    setUploading(product.id);
    const supabase = createClient();

    const { error: uploadErr } = await supabase.storage
      .from('product-images')
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadErr) { showToast('Upload failed — try again.'); setUploading(null); return; }

    const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(path);
    const urlWithBust = `${publicUrl}?t=${Date.now()}`;

    const { error: updateErr } = await supabase.from('products').update({ image_url: urlWithBust }).eq('id', product.id);
    if (!updateErr) {
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, image_url: urlWithBust } : p));
      showToast('Image uploaded.');
    }
    setUploading(null);
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  const filtered = categoryFilter === 'all' ? products : products.filter(p => p.category === categoryFilter);
  const categories = ['all', ...CATEGORY_ORDER.filter(c => products.some(p => p.category === c))];
  const previewSku = newName.trim()
    ? generateSku(newName.trim(), newCategory, new Set(products.map(p => p.sku)))
    : null;

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />

      <AdminHeader />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#3B6D11', color: '#fff', fontSize: 14, padding: '12px 24px', borderRadius: 10, zIndex: 999, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          ✓ {toast}
        </div>
      )}

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354' }}>Products</div>
          <button
            onClick={() => setShowAddModal(true)}
            style={{ background: '#1B2354', color: '#FDFAF4', border: 'none', padding: '9px 18px', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}
          >
            + Add Product
          </button>
        </div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 24 }}>Click an image to replace it. Click a product to manage its configurations and prices.</div>

        {/* Category filter */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          {categories.map(c => (
            <button key={c} onClick={() => setCategoryFilter(c)} style={{
              padding: '6px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer', border: 'none',
              background: categoryFilter === c ? '#1B2354' : '#F5F0E8',
              color: categoryFilter === c ? '#FDFAF4' : '#1B2354',
              fontFamily: 'inherit', fontWeight: categoryFilter === c ? 500 : 400, textTransform: 'capitalize',
            }}>
              {c === 'all' ? `All (${products.length})` : c}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(product => {
            const isUploading = uploading === product.id;
            const configCount = product.product_configs?.length || 0;

            return (
              <div key={product.id} style={{
                background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12,
                padding: 16, opacity: product.is_active ? 1 : 0.55,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
                  <div
                    onClick={() => !isUploading && triggerUpload(product)}
                    title="Click to upload image"
                    style={{
                      width: 52, height: 52, borderRadius: 8, flexShrink: 0, overflow: 'hidden',
                      background: '#F5F0E8', cursor: isUploading ? 'wait' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: '1.5px dashed rgba(27,35,84,0.25)',
                    }}
                  >
                    {isUploading ? (
                      <span style={{ fontSize: 10, color: '#5C6B8A' }}>…</span>
                    ) : product.image_url ? (
                      <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontSize: 24 }}>{product.icon}</span>
                    )}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: '#1B2354', marginBottom: 3 }}>{product.name}</div>
                    <div style={{ fontSize: 11, color: '#8090B0' }}>{product.sku}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 12, color: '#5C6B8A' }}>
                      {configCount} config{configCount !== 1 ? 's' : ''}
                    </span>
                    <span style={{
                      fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 500,
                      background: product.is_active ? '#EAF3DE' : '#F5F0E8',
                      color: product.is_active ? '#3B6D11' : '#8090B0',
                    }}>
                      {product.is_active ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => router.push(`/admin/products/${product.id}`)}
                      style={{ background: 'none', border: '1px solid rgba(27,35,84,0.3)', borderRadius: 6, fontSize: 12, padding: '6px 12px', cursor: 'pointer', color: '#1B2354', fontFamily: 'inherit' }}
                    >
                      Configs & Prices →
                    </button>
                    <button
                      onClick={() => toggleActive(product)}
                      style={{ background: 'none', border: '1px solid rgba(27,35,84,0.25)', borderRadius: 6, fontSize: 12, padding: '6px 10px', cursor: 'pointer', color: '#5C6B8A', fontFamily: 'inherit' }}
                    >
                      {product.is_active ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div onClick={() => setShowAddModal(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(13,21,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 20 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: '#FDFAF4', borderRadius: 16, width: '100%', maxWidth: 440, padding: 32 }}>
            <div style={{ fontFamily: 'Georgia,serif', fontSize: 22, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>Add Product</div>
            <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 24 }}>SKU is generated automatically from the name.</div>

            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Product Name <span style={{ color: '#C4924A' }}>*</span></label>
              <input
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addProduct()}
                placeholder="e.g. Oris, Haven, Cloud Nine…"
                autoFocus
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={labelStyle}>Category <span style={{ color: '#C4924A' }}>*</span></label>
              <select value={newCategory} onChange={e => setNewCategory(e.target.value)} style={inputStyle}>
                {CATEGORY_ORDER.map(c => (
                  <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>

            {previewSku && (
              <div style={{ background: '#F5F0E8', borderRadius: 8, padding: '10px 14px', marginBottom: 24, fontSize: 13 }}>
                SKU will be: <strong style={{ color: '#1B2354', fontFamily: 'monospace' }}>{previewSku}</strong>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setShowAddModal(false)} style={{ flex: 1, padding: 11, border: '1px solid rgba(27,35,84,0.3)', background: 'none', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, cursor: 'pointer', color: '#5C6B8A' }}>
                Cancel
              </button>
              <button onClick={addProduct} disabled={!newName.trim() || adding} style={{ flex: 2, padding: 11, border: 'none', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, fontWeight: 500, cursor: 'pointer', background: newName.trim() ? '#1B2354' : '#ccc', color: '#FDFAF4', opacity: adding ? 0.7 : 1 }}>
                {adding ? 'Creating…' : 'Create & Add Configs →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
