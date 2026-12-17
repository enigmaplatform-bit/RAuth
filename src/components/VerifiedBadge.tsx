import React from 'react';

interface VerifiedBadgeProps {
  className?: string;
  size?: number;
  color?: string; // badge background color (defaults to verified cyan-blue #1D9BF0 / #3897f0 or theme color)
  checkColor?: string; // checkmark color
  title?: string;
}

/**
 * Clean circular badge profile verification icon
 * Solid circle shape with crisp centered white checkmark
 */
export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  className = 'w-3.5 h-3.5',
  size = 14,
  color = '#3897F0',
  checkColor = '#FFFFFF',
  title = 'Verified channel'
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`inline-block shrink-0 align-middle ${className}`}
      aria-label={title}
      role="img"
    >
      <title>{title}</title>
      {/* Circle shape */}
      <circle cx="12" cy="12" r="11" fill={color} />
      {/* Centered checkmark */}
      <path
        d="M10.15 15.65a.9.9 0 0 1-.64-.26l-2.85-2.85a.9.9 0 1 1 1.28-1.28l2.21 2.21 4.71-4.71a.9.9 0 1 1 1.28 1.28l-5.35 5.35a.9.9 0 0 1-.64.26z"
        fill={checkColor}
      />
    </svg>
  );
};
