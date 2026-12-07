import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface CoverArtProps {
  src?: string;
  alt: string;
  className?: string;
  rounded?: string;
}

export const CoverArt: React.FC<CoverArtProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  rounded = 'rounded-xl',
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1] border border-black/10 dark:border-white/10 select-none ${rounded} ${className}`}
        aria-label={alt}
      >
        <Disc3 className="w-8 h-8 text-[#8A6500]/80 dark:text-[#FFD600]/70 mb-1" />
        <span className="text-[10px] font-medium px-2 text-center line-clamp-1 text-[#575757] dark:text-[#A1A1A1]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${rounded} ${className}`}
      loading="lazy"
    />
  );
};
