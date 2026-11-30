import React, { useState } from 'react';
import { Dumbbell, Utensils } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  fallbackLabel: string;
  fallbackType?: 'workout' | 'diet';
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackLabel,
  fallbackType = 'workout',
  className = 'h-full w-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-carbon-800 dark:to-carbon-900 text-slate-600 dark:text-zinc-300 p-4 text-center ${className}`}
        aria-label={alt}
      >
        {fallbackType === 'diet' ? (
          <Utensils className="h-6 w-6 text-slate-500 dark:text-[#9BA1A6]" aria-hidden="true" />
        ) : (
          <Dumbbell className="h-6 w-6 text-slate-500 dark:text-[#9BA1A6]" aria-hidden="true" />
        )}
        <span className="text-xs font-medium text-slate-700 dark:text-zinc-200 max-w-[180px] leading-snug">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
