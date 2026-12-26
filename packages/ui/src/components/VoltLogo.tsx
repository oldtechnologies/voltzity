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
          className="absolute inset-0 rounded-full bg-yellow-400/25 blur-md pointer-events-none transform scale-110"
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
        {/* Backgroundless Yellow Voltage Emblem with Black Border (invariant across themes) */}
        <path
          d="M17.5 3.5L6.5 17.5H15.5L14 28.5L25.5 14.5H16.5L17.5 3.5Z"
          fill="#FACC15"
          stroke="#000000"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
