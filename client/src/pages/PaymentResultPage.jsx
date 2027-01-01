import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Ban, ShoppingBag, Package } from 'lucide-react';

export default function PaymentResultPage() {
  const [params] = useSearchParams();
  const status = params.get('status') || 'cod';
  const method = params.get('method') || '';
  const tranId = params.get('tranId') || '';
  const orderNumber = params.get('orderNumber') || '';
  const orderId = params.get('orderId') || '';

  const isPendingVerification = status === 'pending_verification';
  const isSuccess = status === 'success' || status === 'cod' || isPendingVerification;
  const isCancelled = status === 'cancelled';
  const methodLabel =
    method === 'bkash' ? 'bKash' : method === 'nagad' ? 'Nagad' : 'Mobile Payment';

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <div className="rounded-[2rem] border border-brand-pink/20 bg-white p-8 shadow-soft sm:p-10">
        <div
          className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${
            isSuccess
              ? 'bg-emerald-100 text-emerald-600'
              : isCancelled
              ? 'bg-amber-100 text-amber-600'
              : 'bg-red-100 text-red-600'
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="h-10 w-10" />
          ) : isCancelled ? (
            <Ban className="h-10 w-10" />
          ) : (
            <XCircle className="h-10 w-10" />
          )}
        </div>

        <h1 className="font-display text-3xl font-bold text-brand-choco">
          {status === 'cod' || isPendingVerification
            ? 'Order Placed Successfully!'
            : status === 'success'
            ? 'Payment Confirmed!'
            : isCancelled
            ? 'Payment Cancelled'
            : 'Payment Failed'}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-brand-choco-muted">
          {status === 'cod'
            ? 'Thank you for ordering from Nayem’s Kitchen Diary! Our bakers will start preparing your treats fresh. Pay cash comfortably upon delivery.'
            : isPendingVerification
            ? `Thank you for ordering! We received your ${methodLabel} payment details and Transaction ID. Our team will verify it shortly and start baking your treats.`
            : status === 'success'
            ? 'Your online payment has been verified and our kitchen team has received your sweet order!'
            : isCancelled
            ? 'Your online payment was cancelled. You can retry paying from your Order History anytime.'
            : 'Something interrupted your payment. No worries — you can retry payment from your Order History dashboard.'}
        </p>

        {(orderNumber || tranId || orderId) && (
          <div className="mt-6 space-y-2 rounded-2xl bg-brand-blush p-4 text-left text-xs">
            {orderNumber && (
              <div className="flex justify-between">
                <span className="text-brand-choco-muted">Order Number</span>
                <span className="font-mono font-bold text-brand-choco">
                  {orderNumber}
                </span>
              </div>
            )}
            {tranId && (
              <div className="flex justify-between">
                <span className="text-brand-choco-muted">Transaction ID</span>
                <span className="font-mono font-bold text-brand-berry">{tranId}</span>
              </div>
            )}
            {!orderNumber && orderId && (
              <div className="flex justify-between">
                <span className="text-brand-choco-muted">Order Ref</span>
                <span className="font-mono font-bold text-brand-choco">
                  {orderId.slice(-8).toUpperCase()}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/dashboard" className="btn-primary">
            <Package className="h-4 w-4" />
            Track My Order
          </Link>
          <Link to="/shop" className="btn-outline">
            <ShoppingBag className="h-4 w-4" />
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
