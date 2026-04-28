'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AdminHeader from '@/components/AdminHeader';

const CATEGORY_ORDER = ['sofas', 'chairs', 'dining', 'beds', 'mattresses', 'storage'];

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(null);
  const [toast, setToast] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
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
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>Products</div>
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
                {/* Row 1: thumbnail + name/SKU */}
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

                {/* Row 2: meta + actions */}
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
    </div>
  );
}
