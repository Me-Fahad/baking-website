export function OrderStatusBadge({ status }) {
  const styles = {
    Pending: 'bg-amber-100 text-amber-800 border-amber-200',
    Baking: 'bg-pink-100 text-brand-berry border-pink-200',
    'Out for Delivery': 'bg-sky-100 text-sky-800 border-sky-200',
    Delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Cancelled: 'bg-red-100 text-red-700 border-red-200',
  };

  return (
    <span
      className={`badge-pill border ${
        styles[status] || 'bg-gray-100 text-gray-700 border-gray-200'
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const styles = {
    Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Failed: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <span
      className={`badge-pill border text-[11px] ${
        styles[status] || 'bg-gray-50 text-gray-700 border-gray-200'
      }`}
    >
      {status}
    </span>
  );
}

export function RoleBadge({ role }) {
  const styles = {
    superadmin: 'bg-brand-berry text-white',
    admin: 'bg-brand-pink-soft text-brand-berry border border-brand-pink/30',
    user: 'bg-brand-blush text-brand-choco-light border border-brand-pink/15',
  };
  const labels = {
    superadmin: 'Super Admin',
    admin: 'Admin',
    user: 'Customer',
  };

  return (
    <span className={`badge-pill text-[11px] ${styles[role] || styles.user}`}>
      {labels[role] || role}
    </span>
  );
}
