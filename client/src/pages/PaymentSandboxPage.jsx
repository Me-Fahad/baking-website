import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Ban,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { formatCurrency } from '../lib/format';

const CHANNELS = [
  { id: 'bKash', label: 'bKash', color: 'bg-[#E2136E] text-white' },
  { id: 'Nagad', label: 'Nagad', color: 'bg-[#F7941D] text-white' },
  { id: 'Rocket', label: 'Rocket', color: 'bg-[#8C3494] text-white' },
  { id: 'Visa / Mastercard', label: 'Card', color: 'bg-brand-choco text-white' },
];

export default function PaymentSandboxPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const orderId = params.get('orderId') || '';
  const queryTranId = params.get('tranId') || '';
  const queryAmount = params.get('amount') || '';

  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(Boolean(orderId));
  const [loadError, setLoadError] = useState('');
  const [channel, setChannel] = useState('bKash');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!orderId) {
      setLoadingOrder(false);
      return;
    }
    let active = true;
    api
      .get(`/orders/${orderId}`)
      .then((res) => {
        if (active) setOrder(res.data.order || null);
      })
      .catch((err) => {
        if (active) setLoadError(err.friendlyMessage || 'Could not load order details.');
      })
      .finally(() => {
        if (active) setLoadingOrder(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const tranId = order?.transactionId || queryTranId;
  const amount = order?.totalAmount ?? (queryAmount || '0');
  const alreadyPaid = order?.paymentStatus === 'Paid';
  const isCancelled = order?.orderStatus === 'Cancelled';
  const actionsDisabled =
    processing || loadingOrder || !orderId || Boolean(loadError) || alreadyPaid || isCancelled;

  const handleConfirm = async (outcome) => {
    setProcessing(true);
    try {
      const { data } = await api.post('/payments/sslcommerz/simulate-confirm', {
        orderId,
        outcome,
        channel: `${channel} (Sandbox)`,
      });
      if (outcome === 'success') {
        toast.success(`Payment confirmed via ${channel} (Sandbox)!`);
      } else if (outcome === 'cancelled') {
        toast('Payment cancelled.');
      } else {
        toast.error('Simulated payment failed.');
      }
      navigate(
        `/payment/result?status=${outcome}&orderId=${encodeURIComponent(
          data.orderId
        )}&tranId=${encodeURIComponent(
          data.transactionId || tranId
        )}&orderNumber=${encodeURIComponent(
          data.orderNumber || order?.orderNumber || ''
        )}`,
        { replace: true }
      );
    } catch (err) {
      toast.error(err.friendlyMessage || 'Simulation failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:py-14">
      <div className="overflow-hidden rounded-3xl border border-brand-pink/25 bg-white shadow-soft">
        <div className="bg-gradient-to-r from-brand-berry to-brand-pink px-5 py-5 text-white sm:px-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest opacity-85">
                SSLCommerz Sandbox Simulator
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold">
                Nayem&apos;s Kitchen Diary
              </h1>
            </div>
            <ShieldCheck className="h-9 w-9 opacity-90" />
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {!orderId && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-bold">Missing order reference</p>
                <p className="mt-0.5">
                  Please start payment from Checkout or click &ldquo;Pay Now&rdquo; in
                  your Order History.
                </p>
              </div>
            </div>
          )}

          {loadError && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{loadError}</span>
            </div>
          )}

          {alreadyPaid && (
            <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
              <strong>Already Paid:</strong> This order is already marked as Paid. Visit
              your Order History to track its baking status.
            </div>
          )}

          {isCancelled && !alreadyPaid && (
            <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
              <strong>Order Cancelled:</strong> Click &ldquo;Pay Now&rdquo; on this order
              in your Order History if you&apos;d like to reopen and pay.
            </div>
          )}

          <div className="rounded-2xl bg-brand-blush p-4 text-sm">
            {order?.orderNumber && (
              <div className="mb-2 flex justify-between">
                <span className="text-brand-choco-muted">Order Number</span>
                <span className="font-mono text-xs font-bold text-brand-choco">
                  {order.orderNumber}
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-brand-choco-muted">Transaction ID</span>
              <span className="break-all text-right font-mono text-xs font-bold text-brand-choco">
                {loadingOrder ? 'Loading...' : tranId || 'N/A'}
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t border-brand-pink/15 pt-2">
              <span className="font-semibold text-brand-choco">Amount Due</span>
              <span className="font-display text-2xl font-extrabold text-brand-berry">
                {loadingOrder ? '...' : formatCurrency(amount)}
              </span>
            </div>
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-wider text-brand-choco-light">
            Choose Payment Channel
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {CHANNELS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChannel(ch.id)}
                className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-sm font-bold transition ${
                  channel === ch.id
                    ? 'border-brand-berry bg-brand-pink-soft/50 text-brand-berry'
                    : 'border-brand-pink/15 bg-white text-brand-choco hover:border-brand-pink'
                }`}
              >
                <span>{ch.label}</span>
                <span className={`h-3 w-3 rounded-full ${ch.color}`} />
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <strong>Dev Mode:</strong> SSLCommerz credentials are empty in{' '}
            <code>server/.env</code>. Once you add sandbox or live keys, users are
            automatically redirected to the real SSLCommerz checkout page.
          </div>

          <div className="mt-6 grid gap-2.5">
            <button
              type="button"
              disabled={actionsDisabled}
              onClick={() => handleConfirm('success')}
              className="btn-primary w-full !bg-emerald-600 hover:!bg-emerald-700"
            >
              {processing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Simulate Successful Payment ({channel})
            </button>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={actionsDisabled}
                onClick={() => handleConfirm('failed')}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" />
                Simulate Fail
              </button>
              <button
                type="button"
                disabled={actionsDisabled}
                onClick={() => handleConfirm('cancelled')}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Ban className="h-4 w-4" />
                Cancel Payment
              </button>
            </div>
            {(alreadyPaid || isCancelled || !orderId || loadError) && (
              <Link to="/dashboard" className="btn-outline mt-1 w-full !py-2.5">
                Go to My Orders
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
