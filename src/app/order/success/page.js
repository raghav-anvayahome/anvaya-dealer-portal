'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DealerHeader from '@/components/DealerHeader';

export default function SuccessPage() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState('');

  useEffect(() => {
    const stored = sessionStorage.getItem('ah_last_order');
    if (stored) setOrderNumber(JSON.parse(stored).orderNumber);
  }, []);

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: '#F5F0E8', minHeight: '100vh', color: '#0D1533' }}>
      <DealerHeader />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ background: '#FDFAF4', border: '1px solid rgba(27,35,84,0.15)', borderRadius: 12, maxWidth: 480, width: '100%', textAlign: 'center', padding: '48px 40px' }}>
          <div style={{ fontSize: 48, marginBottom: 20 }}>✅</div>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, fontWeight: 600, color: '#1B2354', marginBottom: 12 }}>Order Placed!</div>
          <div style={{ fontSize: 14, color: '#5C6B8A', lineHeight: 1.7, marginBottom: 24 }}>
            Your order has been sent to the Anvaya Home team.<br />
            You'll receive confirmation once it's accepted.
          </div>
          {orderNumber && (
            <div style={{ background: '#EAF3DE', color: '#3B6D11', fontSize: 13, fontWeight: 500, padding: '8px 20px', borderRadius: 20, display: 'inline-block', marginBottom: 28 }}>
              Order #{orderNumber}
            </div>
          )}
          <button onClick={() => router.push('/orders')} style={{
            width: '100%', background: '#1B2354', color: '#FDFAF4', border: 'none',
            borderRadius: 8, padding: 13, fontSize: 14, fontWeight: 500,
            cursor: 'pointer', fontFamily: 'inherit', marginBottom: 10,
          }}>
            View My Orders
          </button>
          <button onClick={() => router.push('/catalog')} style={{
            width: '100%', background: 'none', border: '1px solid rgba(27,35,84,0.3)',
            borderRadius: 8, padding: 11, fontSize: 14, cursor: 'pointer',
            color: '#1B2354', fontFamily: 'inherit',
          }}>
            Place Another Order
          </button>
        </div>
      </div>
    </div>
  );
}
