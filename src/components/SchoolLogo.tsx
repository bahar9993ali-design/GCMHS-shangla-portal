import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export const GCMHS_LOGO_URL = '/assets/aistudio/IMG-20261220-WA6396_5d8a8a40.jpg';

interface SchoolLogoProps {
  sizeClass?: string;
  alt?: string;
}

export function SchoolLogo({
  sizeClass = 'h-10 w-10',
  alt = 'GCMHS Shangla Logo',
}: SchoolLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-full border-2 border-[#C9A23F] bg-[#0D5C3A] text-white ${sizeClass}`}
        aria-label={alt}
      >
        <ShieldCheck className="h-1/2 w-1/2 text-[#F5D67B]" />
      </div>
    );
  }

  return (
    <img
      src={GCMHS_LOGO_URL}
      alt={alt}
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-full object-cover ${sizeClass}`}
    />
  );
}
