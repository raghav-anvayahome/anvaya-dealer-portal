'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DealerHeader from '@/components/DealerHeader';

const CATEGORIES = ['Sofas', 'Chairs', 'Dining Tables', 'Beds', 'Mattresses', 'Storage', 'Other'];

const inputStyle = {
  width: '100%', padding: '12px 14px', border: '1px solid rgba(27,35,84,0.3)',
  borderRadius: 8, fontFamily: 'inherit', fontSize: 14,
  background: '#FDFAF4', color: '#0D1533', boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 500, color: '#5C6B8A',
  textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8,
};

const cardStyle = {
  background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)',
  borderRadius: 12, padding: 20,
};

export default function CustomRequestPage() {
  const router = useRouter();
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [fabricPref, setFabricPref] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => { if (imagePreview) URL.revokeObjectURL(imagePreview); };
  }, [imagePreview]);

  function handleImageChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!category || !description) return;
    setError('');
    setLoading(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push('/'); return; }

    let imageUrl = null;

    if (imageFile) {
      const ext = imageFile.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('custom-request-images')
        .upload(path, imageFile);

      if (uploadErr) {
        setError('Image upload failed. You can submit without an image and share it separately.');
        setLoading(false);
        return;
      }

      const { data: urlData } = supabase.storage.from('custom-request-images').getPublicUrl(path);
      imageUrl = urlData.publicUrl;
    }

    const { error: insertErr } = await supabase.from('custom_requests').insert({
      dealer_id: user.id,
      product_category: category,
      description,
      fabric_preference: fabricPref || null,
      image_url: imageUrl,
    });

    if (insertErr) {
      setError('Failed to submit request. Please try again.');
      setLoading(false);
      return;
    }

    router.push('/custom-request/success');
  }

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <DealerHeader />

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '28px 24px' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 6 }}>Custom Request</div>
        <div style={{ fontSize: 13, color: '#5C6B8A', marginBottom: 28 }}>
          Can't find what you need in the catalog? Describe your requirement and our team will get back to you with a quote.
        </div>

        <form onSubmit={handleSubmit}>
          {/* Category */}
          <div style={{ ...cardStyle, marginBottom: 16 }}>
            <label style={labelStyle}>Product Category</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {CATEGORIES.map(cat => (
                <button key={cat} type="button" onClick={() => setCategory(cat)} style={{
                  padding: '8px 16px', borderRadius: 8, fontFamily: 'inherit', fontSize: 13, cursor: 'pointer',
                  border: `1px solid ${category === cat ? '#C4924A' : 'rgba(27,35,84,0.3)'}`,
                  background: category === cat ? '#FAEEDA' : 'none',
                  color: '#0D1533', fontWeight: category === cat ? 500 : 400,
                }}>{cat}</button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div style={{ ...cardStyle, marginBottom: 16 }}>
            <label style={labelStyle}>Description <span style={{ color: '#C4924A' }}>*</span></label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Describe the piece you have in mind — dimensions, style, features, any special requirements…"
              required
              rows={4}
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
            />
          </div>

          {/* Fabric preference */}
          <div style={{ ...cardStyle, marginBottom: 16 }}>
            <label style={labelStyle}>Fabric Preference <span style={{ color: '#5C6B8A', fontWeight: 400 }}>(optional)</span></label>
            <input
              style={inputStyle}
              type="text"
              placeholder="e.g. Velvet in dark blue, or fabric code VL-550"
              value={fabricPref}
              onChange={e => setFabricPref(e.target.value)}
            />
            <div style={{ fontSize: 12, color: '#5C6B8A', marginTop: 8 }}>
              Leave blank if you'd like us to suggest fabrics.
            </div>
          </div>

          {/* Image upload */}
          <div style={{ ...cardStyle, marginBottom: 24 }}>
            <label style={labelStyle}>Reference Image <span style={{ color: '#5C6B8A', fontWeight: 400 }}>(optional)</span></label>
            <div style={{ fontSize: 12, color: '#5C6B8A', marginBottom: 12 }}>
              Upload a photo or sketch to help us understand your vision.
            </div>

            <label style={{
              display: 'block', border: '2px dashed rgba(27,35,84,0.3)', borderRadius: 8,
              padding: 20, textAlign: 'center', cursor: 'pointer',
              background: imagePreview ? 'none' : '#F5F0E8',
            }}>
              <input type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" style={{ maxHeight: 200, maxWidth: '100%', borderRadius: 6 }} />
              ) : (
                <div>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>📎</div>
                  <div style={{ fontSize: 13, color: '#5C6B8A' }}>Click to upload an image</div>
                  <div style={{ fontSize: 11, color: '#5C6B8A', marginTop: 4 }}>JPG, PNG up to 10MB</div>
                </div>
              )}
            </label>

            {imagePreview && (
              <button type="button"
                onClick={() => { if (imagePreview) URL.revokeObjectURL(imagePreview); setImageFile(null); setImagePreview(null); }}
                style={{ background: 'none', border: '1px solid rgba(27,35,84,0.3)', borderRadius: 6, padding: '5px 12px', fontSize: 12, cursor: 'pointer', color: '#1B2354', fontFamily: 'inherit', marginTop: 10 }}>
                Remove image
              </button>
            )}
          </div>

          {error && (
            <div style={{ fontSize: 13, color: '#B91C1C', background: '#FEE2E2', borderRadius: 8, padding: '12px 14px', marginBottom: 16 }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading || !category || !description} style={{
            width: '100%', background: '#1B2354', color: '#FDFAF4', border: 'none',
            borderRadius: 10, padding: 14, fontSize: 15, fontWeight: 500,
            cursor: 'pointer', fontFamily: 'inherit',
            opacity: (loading || !category || !description) ? 0.6 : 1,
          }}>
            {loading ? 'Submitting…' : 'Submit Custom Request →'}
          </button>

          <button type="button" onClick={() => router.push('/catalog')} style={{
            width: '100%', background: 'none', border: '1px solid rgba(27,35,84,0.3)',
            borderRadius: 10, padding: 11, fontSize: 14, cursor: 'pointer',
            color: '#1B2354', fontFamily: 'inherit', marginTop: 8,
          }}>
            ← Back to Catalog
          </button>
        </form>
      </div>
    </div>
  );
}
