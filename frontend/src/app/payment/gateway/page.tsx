'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { tacticalAudio } from '@/lib/audio';

function GatewayContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const method = (searchParams.get('method') || 'bkash').toUpperCase();
  const invoice = searchParams.get('invoice') || `INV-${Date.now().toString().slice(-6)}`;
  const amount = searchParams.get('amount') || '2999';

  const [step, setStep] = useState<'OTP' | 'PIN' | 'SUCCESS'>('OTP');
  const [otp, setOtp] = useState('123456');
  const [pin, setPin] = useState('12345');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [transactionId, setTransactionId] = useState('');

  const brandColor = method === 'BKASH' ? '#E2136E' : '#F7941D';

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (step === 'OTP') {
      tacticalAudio.playInterfaceClick();
      setStep('PIN');
      return;
    }

    setVerifying(true);
    tacticalAudio.playInterfaceClick();

    try {
      const generatedTrx = `${method}-TX-${Date.now().toString().slice(-8)}`;
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          invoiceNumber: invoice,
          transactionId: generatedTrx,
          paymentMethod: method,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Payment authorization failed.');
        setVerifying(false);
        return;
      }

      setTransactionId(data.transactionId || generatedTrx);
      setStep('SUCCESS');
      tacticalAudio.playRadarPing();

      try {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      } catch {}

      setTimeout(() => router.push('/dashboard'), 3200);
    } catch {
      setError('Gateway verification error. Please retry.');
      setVerifying(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div
          className="inline-block px-4 py-1 rounded-full text-xs font-mono font-bold tracking-widest uppercase border"
          style={{ color: brandColor, borderColor: `${brandColor}60`, backgroundColor: `${brandColor}15` }}
        >
          {method} SANDBOX TERMINAL
        </div>
        <h1 className="text-2xl font-black uppercase text-ink font-military">Authorize Payment</h1>
        <p className="text-xs font-mono text-ink-muted">
          INVOICE: {invoice} · ৳{amount} BDT
        </p>
      </div>

      <div className="rounded-xl p-6 sm:p-8 bg-surface border shadow-lg" style={{ borderColor: `${brandColor}50` }}>
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-accent-crimson/10 border border-accent-crimson/40 text-accent-crimson text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 'OTP' && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <p className="text-xs text-ink-secondary text-center">
              Enter the verification code sent to your wallet (Test OTP: <strong className="text-accent-gold">123456</strong>).
            </p>
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full text-center tracking-[0.5em] py-3 bg-canvas border border-line rounded-lg text-ink text-lg font-mono focus:outline-none focus:border-line-strong"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-lg font-bold text-xs uppercase tracking-widest text-white"
              style={{ backgroundColor: brandColor }}
            >
              Verify OTP →
            </button>
          </form>
        )}

        {step === 'PIN' && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <p className="text-xs text-ink-secondary text-center">
              Enter your {method} PIN for <strong>৳{amount} BDT</strong> (Test PIN: <strong className="text-accent-gold">12345</strong>).
            </p>
            <input
              type="password"
              required
              maxLength={5}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-full text-center tracking-[0.5em] py-3 bg-canvas border border-line rounded-lg text-ink text-lg font-mono focus:outline-none focus:border-line-strong"
            />
            <button
              type="submit"
              disabled={verifying}
              className="w-full py-3 rounded-lg font-bold text-xs uppercase tracking-widest text-white disabled:opacity-50"
              style={{ backgroundColor: brandColor }}
            >
              {verifying ? 'Verifying...' : `Confirm ৳${amount}`}
            </button>
          </form>
        )}

        {step === 'SUCCESS' && (
          <div className="text-center space-y-4 py-3">
            <div className="w-14 h-14 rounded-full bg-forest-soft border border-accent-emerald text-accent-emerald flex items-center justify-center mx-auto">
              <CheckCircle className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-black uppercase text-ink font-military">Enrollment Active</h2>
            <div className="text-xs font-mono text-ink-secondary bg-elevated p-3 rounded-lg border border-line">
              TRX ID: <strong className="text-accent-gold">{transactionId}</strong>
            </div>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="w-full py-3 rounded-lg bg-forest text-white font-bold text-xs uppercase tracking-wider"
            >
              Enter Dashboard →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentGatewayPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-military-grid pt-24">
      <Suspense fallback={<div className="text-center py-20 text-ink-muted font-mono">Loading...</div>}>
        <GatewayContent />
      </Suspense>
    </div>
  );
}
