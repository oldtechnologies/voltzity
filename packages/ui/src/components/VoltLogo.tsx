import React from 'react';
import darkLogo from '../assets/voltzity-dark.png';
import lightLogo from '../assets/voltzity-light.png';

/**
 * Props for the VoltLogo component.
 */
export interface VoltLogoProps {
  /** Pixel size of the icon (width & height). */
  size?: number;
  /** Additional CSS class names. */
  className?: string;
  /** Whether to render with subtle ambient glow. */
  withGlow?: boolean;
}

/**
 * Signature Voltzity microchip emblem (theme-aware for light & dark modes).
 *
 * @param props - Customization dimensions and glow.
 * @returns Theme-aware logo emblem.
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
          className="absolute inset-0 rounded-full bg-emerald-400/20 dark:bg-sky-400/25 blur-md pointer-events-none transform scale-110"
        />
      )}
      <img
        src={lightLogo}
        alt="Voltzity"
        width={size}
        height={size}
        className="relative z-10 w-full h-full object-contain dark:hidden select-none"
        draggable={false}
      />
      <img
        src={darkLogo}
        alt="Voltzity"
        width={size}
        height={size}
        className="relative z-10 hidden w-full h-full object-contain dark:block select-none"
        draggable={false}
      />
    </div>
  );
};
