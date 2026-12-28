import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export const GCMHS_LOGO_URL = '/assets/aistudio/IMG-20261220-WA6396_5d8a8a40.jpg';

interface SchoolLogoProps {
  sizeClass?: string;
  alt?: string;
}

/**
 * Consistent 4:3 aspect ratio and 12px corner radius across the entire portal.
 */
export function SchoolLogo({
  sizeClass = 'w-14',
  alt = 'GCMHS Shangla Logo',
}: SchoolLogoProps) {
  const [failed, setFailed] = useState(false);

  // Strip conflicting height classes if passed as legacy square utilities so 4:3 ratio stays uniform
  const widthToken = sizeClass
    .split(/\s+/)
    .filter((tok) => !/^((sm|md|lg|xl):)?h-/.test(tok))
    .join(' ');

  if (failed) {
    return (
      <div
        className={`flex shrink-0 aspect-[4/3] items-center justify-center rounded-[12px] border border-[#B9975B] bg-[#0F5132] text-[#FFFFFF] ${widthToken || 'w-14'}`}
        aria-label={alt}
      >
        <ShieldCheck className="h-6 w-6 text-[#B9975B]" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <img
      src={GCMHS_LOGO_URL}
      alt={alt}
      onError={() => setFailed(true)}
      className={`shrink-0 aspect-[4/3] rounded-[12px] border border-[#E5E7EB] bg-white object-cover ${widthToken || 'w-14'}`}
    />
  );
}
