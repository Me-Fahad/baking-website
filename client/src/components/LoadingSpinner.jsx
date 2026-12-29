export default function LoadingSpinner({ fullScreen = false, message = 'Loading...' }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-4 border-brand-pink/25" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-brand-berry" />
      </div>
      <p className="text-sm font-medium text-brand-choco-muted">{message}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">{content}</div>
    );
  }
  return content;
}
