import React from 'react';

/**
 * Props for the VoltLogo component.
 */
export interface VoltLogoProps {
  /** Pixel size of the icon (width & height). */
  size?: number;
  /** Additional CSS class names. */
  className?: string;
  /** Whether to render with radiant pulse glow. */
  withGlow?: boolean;
}

/**
 * Signature Voltzity High-Voltage Electric Emblem.
 *
 * @param props - Customization dimensions and glow.
 * @returns Stylized SVG lightning bolt emblem.
 */
export const VoltLogo: React.FC<VoltLogoProps> = ({
  size = 28,
  className = '',
  withGlow = false,
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {withGlow && (
        <span
          className="absolute inset-0 rounded-xl bg-emerald-500/30 dark:bg-volt-400/30 blur-md pointer-events-none transform scale-110"
        />
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          className="fill-slate-900 dark:fill-[#0c101c] stroke-slate-200 dark:stroke-white/10"
          strokeWidth="1.2"
        />
        {/* Dynamic Voltage Lightning Path */}
        <path
          d="M17.5 4.5L7.5 17.5H16L14.5 27.5L24.5 14.5H16L17.5 4.5Z"
          className="fill-emerald-500 dark:fill-volt-400"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
