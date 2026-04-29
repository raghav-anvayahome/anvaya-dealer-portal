'use client';
import { useRouter } from 'next/navigation';
import DealerHeader from '@/components/DealerHeader';

export default function CustomRequestSuccessPage() {
  const router = useRouter();
  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <DealerHeader />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, maxWidth: 480, width: '100%', textAlign: 'center', padding: '48px 40px' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📬</div>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354', marginBottom: 8 }}>Request Submitted!</div>
          <div style={{ fontSize: 14, color: '#5C6B8A', lineHeight: 1.7, marginBottom: 28 }}>
            Our team will review your request and get back to you with a quote. This usually takes 1–2 business days.
          </div>
          <button onClick={() => router.push('/catalog')} style={{ width: '100%', padding: 13, marginBottom: 10, background: '#1B2354', color: '#FDFAF4', border: 'none', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>
            Back to Catalog
          </button>
          <button onClick={() => router.push('/orders')} style={{ width: '100%', padding: 11, background: 'none', color: '#1B2354', border: '1px solid rgba(27,35,84,0.3)', borderRadius: 8, fontFamily: 'inherit', fontSize: 14, cursor: 'pointer' }}>
            View My Orders
          </button>
        </div>
      </div>
    </div>
  );
}
