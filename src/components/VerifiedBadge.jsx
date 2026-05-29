// src/components/VerifiedBadge.jsx

import React from 'react';
import { ShieldCheck } from 'lucide-react';

const VerifiedBadge = ({
  className = '',
  showText = true,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'text-[10px] sm:text-xs px-2 py-0.5 gap-1',
    md: 'text-xs sm:text-sm px-2.5 py-1 gap-1.5',
    lg: 'text-sm sm:text-base px-3 py-1.5 gap-2',
  };

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  };

  return (
    <div
      className={`
        inline-flex items-center font-semibold rounded-full
        border border-emerald-300/30
        bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500
        text-white

        shadow-lg shadow-emerald-500/20
        backdrop-blur-sm

        transition-all duration-300
        hover:scale-[1.02]
        hover:shadow-emerald-500/35

        relative overflow-hidden

        ${sizeClasses[size]} ${className}
      `}
      title="Перевірений роботодавець"
    >
      {/* Shine effect */}
      <div
        className="
          absolute inset-0 overflow-hidden rounded-full
          pointer-events-none
        "
      >
        <div
          className="
            absolute top-0 left-[-120%]
            h-full w-[60%]
            rotate-12
            bg-gradient-to-r
            from-transparent
            via-white/25
            to-transparent
            animate-[shine1_4s_linear_infinite]
          "
        />
      </div>

      {/* Icon */}
      <div
        className="
          flex items-center justify-center
          rounded-full
          bg-white/15
          p-0.5
        "
      >
        <ShieldCheck
          size={iconSizes[size]}
          className="shrink-0"
          strokeWidth={2.5}
        />
      </div>

      {/* Text */}
      {showText && (
        <span className="relative z-[1] whitespace-nowrap">
          Перевірений роботодавець
        </span>
      )}
    </div>
  );
};

export default VerifiedBadge;