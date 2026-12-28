import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="gcmhs-fade-in fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-[12px] border border-[#B9975B] bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white shadow-md print:hidden"
    >
      <WifiOff className="h-6 w-6 shrink-0 text-[#B9975B]" strokeWidth={1.75} />
      <span>Offline mode — saved data available</span>
    </div>
  );
}
