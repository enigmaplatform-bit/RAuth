import React from 'react';

interface RauthLogoProps {
  className?: string;
  size?: number;
  color?: string;
  withText?: boolean;
  textSize?: string;
  textColor?: string;
}

/**
 * The official Rauth Loop mark:
 * An energetic dual-lobed emblem with diagonal wings and central lens aperture,
 * representing continuous stream, live broadcasting & video playback.
 * Default color: Ember Orange #FF6A39.
 */
export const RauthLoopIcon: React.FC<{ size?: number; className?: string; color?: string }> = ({
  size = 28,
  className = '',
  color = '#FF6A39'
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 transition-transform duration-200 group-hover:scale-105 ${className}`}
    >
      {/* Top half with upper-right wing and left circular lobe */}
      <path
        d="M80 5.2L40 19.5A27.5 27.5 0 1 0 24.2 61.2A27.5 27.5 0 0 1 55.2 35H75.1L80 5.2Z"
        fill={color}
      />

      {/* Bottom half with lower-left wing and right circular lobe */}
      <path
        d="M20 94.8L60 80.5A27.5 27.5 0 1 0 75.8 38.8A27.5 27.5 0 0 1 44.8 65H24.9L20 94.8Z"
        fill={color}
      />
    </svg>
  );
};

export const RauthLogo: React.FC<RauthLogoProps> = ({
  className = '',
  size = 32,
  color = '#FF6A39',
  withText = false,
  textSize = 'text-xl',
  textColor = 'currentColor'
}) => {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <RauthLoopIcon size={size} color={color} />
      {withText && (
        <span className={`font-black tracking-tight ${textSize}`} style={{ color: textColor }}>
          Rauth
        </span>
      )}
    </div>
  );
};

export const RauthMarkIcon = RauthLoopIcon;

export const RauthAppIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 32,
  className = ''
}) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-xl bg-gradient-to-b from-[#FF7D4F] via-[#FF6A39] to-[#E54B1A] flex items-center justify-center shadow-md shrink-0 p-1.5 ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm"
      >
        <path
          d="M80 5.2L40 19.5A27.5 27.5 0 1 0 24.2 61.2A27.5 27.5 0 0 1 55.2 35H75.1L80 5.2Z"
          fill="#FFFFFF"
        />
        <path
          d="M20 94.8L60 80.5A27.5 27.5 0 1 0 75.8 38.8A27.5 27.5 0 0 1 44.8 65H24.9L20 94.8Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
};
