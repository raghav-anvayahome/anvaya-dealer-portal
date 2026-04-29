'use client';
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { fmt } from '@/lib/catalog';
import AdminHeader from '@/components/AdminHeader';

const inputStyle = {
  width: '100%', padding: '10px 14px', border: '1px solid rgba(27,35,84,0.3)',
  borderRadius: 8, fontFamily: 'inherit', fontSize: 14,
  background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box',
};

export default function ProductDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [configs, setConfigs] = useState([]);
  const [configOptions, setConfigOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [isStaff, setIsStaff] = useState(false);
  const [newOptionName, setNewOptionName] = useState('');
  const [addingOption, setAddingOption] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/'); return; }

      const { data: adminCheck } = await supabase.from('admins').select('user_id, role').eq('user_id', user.id).single();
      if (!adminCheck) { router.push('/catalog'); return; }
      if (adminCheck.role === 'staff') setIsStaff(true);

      const [{ data: prod }, { data: cfgs }, { data: options, error: optionsErr }] = await Promise.all([
        supabase.from('products').select('id, name, sku, category, icon, image_url').eq('id', id).single(),
        supabase.from('product_configs').select('id, config_name, sort_order').eq('product_id', id).order('sort_order'),
        supabase.from('config_options').select('id, name').order('name'),
      ]);

      if (optionsErr) {
        alert('Config options table not found. Please run supabase-config-options.sql in Supabase SQL Editor first.');
        router.push('/admin/products');
        return;
      }

      if (!prod) { router.push('/admin/products'); return; }

      let priceByConfig = {};
      if (cfgs && cfgs.length > 0) {
        const { data: prices } = await supabase
          .from('config_prices')
          .select('config_id, price')
          .in('config_id', cfgs.map(c => c.id));
        for (const p of (prices || [])) {
          priceByConfig[p.config_id] = p.price;
        }
      }

      setProduct(prod);
      setConfigOptions(options || []);
      setConfigs((cfgs || []).map(c => ({
        id: c.id,
        name: c.config_name,
        price: priceByConfig[c.id] || '',
        saving: false,
        dirty: false,
        isNew: false,
      })));
      setLoading(false);
    }
    load();
  }, [id, router]);

  const usedNames = new Set(configs.map(c => c.name));
  const availableOptions = configOptions.filter(o => !usedNames.has(o.name));

  function updatePrice(idx, value) {
    setConfigs(prev => prev.map((c, i) => i === idx ? { ...c, price: value, dirty: true } : c));
  }

  function selectOption(idx, name) {
    setConfigs(prev => prev.map((c, i) => i === idx ? { ...c, name, dirty: true } : c));
  }

  async function saveConfig(idx) {
    const cfg = configs[idx];
    if (!cfg.name) return;

    setConfigs(prev => prev.map((c, i) => i === idx ? { ...c, saving: true } : c));
    const supabase = createClient();

    let configId = cfg.id;

    if (cfg.isNew) {
      const { data: newCfg, error } = await supabase
        .from('product_configs')
        .insert({ product_id: id, config_name: cfg.name, sort_order: configs.length })
        .select('id')
        .single();
      if (error || !newCfg) {
        showToast('Failed to save — try again.');
        setConfigs(prev => prev.map((c, i) => i === idx ? { ...c, saving: false } : c));
        return;
      }
      configId = newCfg.id;
    }

    const listPrice = parseInt(cfg.price);
    if (listPrice > 0) {
      await supabase.from('config_prices').upsert(
        { config_id: configId, tier: 'standard', price: listPrice },
        { onConflict: 'config_id,tier' }
      );
    }

    setConfigs(prev => prev.map((c, i) =>
      i === idx ? { ...c, id: configId, saving: false, dirty: false, isNew: false } : c
    ));
    showToast('Saved.');
  }

  async function deleteConfig(idx) {
    const cfg = configs[idx];
    if (cfg.isNew) { setConfigs(prev => prev.filter((_, i) => i !== idx)); return; }
    if (!confirm(`Remove "${cfg.name}"? This will delete its prices too.`)) return;
    const supabase = createClient();
    await supabase.from('product_configs').delete().eq('id', cfg.id);
    setConfigs(prev => prev.filter((_, i) => i !== idx));
    showToast('Removed.');
  }

  function addConfig() {
    setConfigs(prev => [...prev, { id: null, name: '', price: '', saving: false, dirty: false, isNew: true }]);
  }

  async function addToLibrary() {
    const name = newOptionName.trim();
    if (!name) return;
    setAddingOption(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from('config_options')
      .insert({ name })
      .select('id, name')
      .single();
    if (!error && data) {
      setConfigOptions(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewOptionName('');
      showToast(`"${name}" added to library.`);
    } else if (error?.code === '23505') {
      showToast(`"${name}" is already in the library.`);
    } else {
      showToast('Failed to add — try again.');
    }
    setAddingOption(false);
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#5C6B8A', fontSize: 14 }}>Loading…</div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <AdminHeader />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#3B6D11', color: '#fff', fontSize: 14, padding: '12px 24px', borderRadius: 10, zIndex: 999, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          ✓ {toast}
        </div>
      )}

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '28px 24px' }}>

        {/* Back button */}
        <button onClick={() => router.push('/admin/products')} style={{ background: 'none', border: '1px solid rgba(27,35,84,0.3)', padding: '7px 14px', borderRadius: 6, fontSize: 13, cursor: 'pointer', color: '#1B2354', fontFamily: 'inherit', marginBottom: 24 }}>
          ← Products
        </button>

        {/* Product header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
          <div style={{ width: 64, height: 64, borderRadius: 10, overflow: 'hidden', background: '#F5F0E8', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {product.image_url
              ? <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <span style={{ fontSize: 28 }}>{product.icon}</span>
            }
          </div>
          <div>
            <div style={{ fontFamily: 'Georgia,serif', fontSize: 24, fontWeight: 600, color: '#1B2354', marginBottom: 4 }}>{product.name}</div>
            <div style={{ fontSize: 13, color: '#5C6B8A' }}>{product.sku} · {product.category}</div>
          </div>
        </div>

        {/* Column headers */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px 80px', gap: 10, padding: '6px 14px', fontSize: 11, fontWeight: 500, color: '#5C6B8A', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          <div>Configuration</div>
          <div>List Price</div>
          <div></div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {configs.map((cfg, i) => (
            <div key={cfg.id ?? `new-${i}`} style={{
              background: '#FDFAF4', borderRadius: 10, padding: '10px 14px',
              border: cfg.dirty ? '1.5px solid #C4924A' : '1px solid rgba(27,35,84,0.15)',
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px 80px', gap: 10, alignItems: 'center' }}>

                {cfg.isNew ? (
                  <select
                    value={cfg.name}
                    onChange={e => selectOption(i, e.target.value)}
                    style={{ ...inputStyle, fontSize: 14, padding: '7px 10px' }}
                  >
                    <option value="">Select configuration…</option>
                    {configOptions
                      .filter(o => !usedNames.has(o.name) || o.name === cfg.name)
                      .map(o => (
                        <option key={o.id} value={o.name}>{o.name}</option>
                      ))}
                  </select>
                ) : (
                  <div style={{ fontSize: 14, fontWeight: 500, color: '#1B2354', padding: '7px 2px' }}>{cfg.name}</div>
                )}

                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: '#8090B0', pointerEvents: 'none' }}>₹</span>
                  <input
                    type="number"
                    value={cfg.price}
                    onChange={e => updatePrice(i, e.target.value)}
                    placeholder="—"
                    style={{ ...inputStyle, paddingLeft: 22, fontSize: 13 }}
                  />
                </div>

                {!isStaff && (
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    {cfg.dirty && (
                      <button
                        onClick={() => saveConfig(i)}
                        disabled={cfg.saving || !cfg.name}
                        style={{ background: '#1B2354', color: '#FDFAF4', border: 'none', padding: '6px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', opacity: cfg.saving ? 0.7 : 1 }}
                      >
                        {cfg.saving ? '…' : 'Save'}
                      </button>
                    )}
                    <button
                      onClick={() => deleteConfig(i)}
                      style={{ background: 'none', border: '1px solid rgba(27,35,84,0.2)', borderRadius: 6, fontSize: 13, width: 30, height: 30, cursor: 'pointer', color: '#8090B0', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add config button */}
        {!isStaff && (
          <button
            onClick={addConfig}
            disabled={availableOptions.length === 0}
            style={{ marginTop: 12, width: '100%', padding: 12, border: '1.5px dashed rgba(27,35,84,0.3)', borderRadius: 10, background: 'none', cursor: availableOptions.length === 0 ? 'not-allowed' : 'pointer', fontSize: 13, color: availableOptions.length === 0 ? '#B8AFA6' : '#5C6B8A', fontFamily: 'inherit' }}
          >
            {availableOptions.length === 0 ? 'All library options already added' : '+ Add Configuration'}
          </button>
        )}

        {/* Configuration library */}
        <div style={{ marginTop: 24, padding: '20px', background: '#F5F0E8', borderRadius: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#5C6B8A', marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Configuration Library
          </div>
          <div style={{ fontSize: 12, color: '#8090B0', marginBottom: 14 }}>
            {isStaff ? 'Configuration options shared across all products.' : 'Add a new option here before you can assign it to a product. This is shared across all products.'}
          </div>
          {!isStaff && (
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={newOptionName}
                onChange={e => setNewOptionName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addToLibrary()}
                placeholder="e.g. 2+Lounger, 1R Motorized…"
                style={{ ...inputStyle, flex: 1, fontSize: 13 }}
              />
              <button
                onClick={addToLibrary}
                disabled={!newOptionName.trim() || addingOption}
                style={{ background: '#1B2354', color: '#FDFAF4', border: 'none', padding: '8px 18px', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', opacity: (!newOptionName.trim() || addingOption) ? 0.6 : 1, whiteSpace: 'nowrap' }}
              >
                {addingOption ? '…' : 'Add to Library'}
              </button>
            </div>
          )}
          {configOptions.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
              {configOptions.map(o => (
                <span key={o.id} style={{ fontSize: 11, padding: '3px 10px', background: '#fff', borderRadius: 20, color: usedNames.has(o.name) ? '#3B6D11' : '#5C6B8A', border: `1px solid ${usedNames.has(o.name) ? '#3B6D11' : 'rgba(27,35,84,0.2)'}` }}>
                  {o.name}{usedNames.has(o.name) ? ' ✓' : ''}
                </span>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
