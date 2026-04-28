'use client';
import { useRouter } from 'next/navigation';
import { S } from '@/lib/styles';
import DealerHeader from '@/components/DealerHeader';

export default function CustomRequestSuccessPage() {
  const router = useRouter();
  return (
    <div style={S.body}>
      <DealerHeader />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ ...S.card, maxWidth: 480, width: '100%', textAlign: 'center', padding: '48px 40px' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📬</div>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 26, fontWeight: 600, color: '#1B2354', marginBottom: 8 }}>Request Submitted!</div>
          <div style={{ fontSize: 14, color: '#5C6B8A', lineHeight: 1.7, marginBottom: 28 }}>
            Our team will review your request and get back to you with a quote. This usually takes 1–2 business days.
          </div>
          <button onClick={() => router.push('/catalog')} style={{ ...S.btn, width: '100%', padding: 13, marginBottom: 10 }}>
            Back to Catalog
          </button>
          <button onClick={() => router.push('/orders')} style={{ ...S.btnOutline, width: '100%', padding: 11 }}>
            View My Orders
          </button>
        </div>
      </div>
    </div>
  );
}
