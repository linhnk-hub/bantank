/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export type TacticalButtonVariant = 'primary' | 'secondary' | 'cyan' | 'emerald' | 'danger';
export type TacticalButtonSize = 'sm' | 'md' | 'lg';

export interface TacticalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TacticalButtonVariant;
  size?: TacticalButtonSize;
  fullWidth?: boolean;
  showChevron?: boolean;
  innerClassName?: string;
}

const SIZE_CORE_CLASSES: Record<TacticalButtonSize, string> = {
  sm: 'min-h-[30px] px-3 py-1 text-[11px] sm:text-xs font-btn tracking-wide',
  md: 'min-h-[38px] sm:min-h-[40px] px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-btn tracking-wider',
  lg: 'min-h-[44px] sm:min-h-[48px] px-6 py-2 sm:py-2.5 text-sm sm:text-base font-btn tracking-wider',
};

/**
 * Heavy beveled metallic end-cap bracket rendered on both left and right edges
 * (mirrored horizontally on the right) to match the armored reference button silhouette.
 */
const ArmoredEndCap: React.FC<{ side: 'left' | 'right'; uid: string }> = ({ side, uid }) => {
  const gradId = `tactical-cap-${uid}`;
  const bevelId = `tactical-cap-bevel-${uid}`;
  return (
    <svg
      viewBox="0 0 22 48"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`tactical-btn-cap ${side === 'left' ? 'tactical-btn-cap-left' : 'tactical-btn-cap-right'}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#b0c2d4" />
          <stop offset="22%" stopColor="#728597" />
          <stop offset="54%" stopColor="#3e4d5c" />
          <stop offset="86%" stopColor="#647789" />
          <stop offset="100%" stopColor="#283440" />
        </linearGradient>
        <linearGradient id={bevelId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#d8e6f4" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#4c5e70" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0b1118" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      {/* Main chamfered armor clamp silhouette */}
      <path
        d="M22,0 L12,0 L0,12 L0,36 L12,48 L22,48 L22,42 L14,42 L6,34 L6,14 L14,6 L22,6 Z"
        fill={`url(#${gradId})`}
        stroke="#0e161f"
        strokeWidth="1.2"
      />
      {/* Inner metallic highlight strip */}
      <path
        d="M20.5,2 L12.8,2 L2,12.8 L2,35.2 L12.8,46 L20.5,46 L20.5,43 L13.6,43 L4.5,33.9 L4.5,14.1 L13.6,5 L20.5,5 Z"
        fill={`url(#${bevelId})`}
      />
      {/* Crisp vertical recessed notch separating cap from straight steel rail */}
      <line x1="21" y1="0" x2="21" y2="6.5" stroke="#0c131b" strokeWidth="1.6" />
      <line x1="21" y1="41.5" x2="21" y2="48" stroke="#0c131b" strokeWidth="1.6" />
    </svg>
  );
};

const SIZE_ACTION_CLASSES: Record<TacticalButtonSize, string> = {
  sm: 'min-h-[34px] px-6 py-1.5 text-[11px] sm:text-xs font-btn tracking-wide',
  md: 'min-h-[42px] sm:min-h-[46px] px-7 py-2 text-xs sm:text-sm font-btn tracking-wider',
  lg: 'min-h-[52px] sm:min-h-[60px] px-8 sm:px-10 py-2.5 text-sm sm:text-base font-btn tracking-wider',
};

export const TacticalButton = React.forwardRef<HTMLButtonElement, TacticalButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      showChevron = false,
      type = 'button',
      className = '',
      innerClassName = '',
      children,
      ...rest
    },
    ref
  ) => {
    const reactId = React.useId().replace(/[^a-zA-Z0-9]/g, '');
    const [actionImgFailed, setActionImgFailed] = React.useState(false);

    if (variant === 'primary' && !actionImgFailed) {
      return (
        <button
          ref={ref}
          type={type}
          className={`tactical-btn tactical-btn-primary tactical-btn-action-art tactical-btn-${size} ${
            fullWidth ? 'w-full' : ''
          } ${className}`}
          {...rest}
        >
          <span className="relative flex w-full h-full items-center justify-center drop-shadow-[0_6px_14px_rgba(0,0,0,0.68)]">
            <img
              src="/panel/action.png"
              alt=""
              aria-hidden="true"
              decoding="async"
              draggable={false}
              onError={() => setActionImgFailed(true)}
              className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-fill"
            />
            <span
              className={`relative z-10 w-full flex items-center justify-center gap-1.5 font-black uppercase text-[#fff5db] whitespace-nowrap drop-shadow-[0_2px_2px_rgba(68,12,0,0.92)] ${SIZE_ACTION_CLASSES[size]} ${innerClassName}`}
            >
              {children}
              {showChevron && (
                <span
                  aria-hidden="true"
                  className="inline-block leading-none -mt-[1px] text-[1.15em] opacity-95"
                >
                  »
                </span>
              )}
            </span>
          </span>
        </button>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        className={`tactical-btn tactical-btn-${variant} tactical-btn-${size} ${
          fullWidth ? 'w-full' : ''
        } ${className}`}
        {...rest}
      >
        <span className="tactical-btn-shadow-wrap">
          <span className="tactical-btn-frame">
            <span className="tactical-btn-groove">
              <span
                className={`tactical-btn-core tactical-btn-core-${variant} ${SIZE_CORE_CLASSES[size]} ${innerClassName}`}
              >
                {children}
                {showChevron && (
                  <span
                    aria-hidden="true"
                    className="inline-block leading-none -mt-[1px] text-[1.15em] opacity-95"
                  >
                    »
                  </span>
                )}
              </span>
            </span>
          </span>
          <ArmoredEndCap side="left" uid={`${reactId}l`} />
          <ArmoredEndCap side="right" uid={`${reactId}r`} />
        </span>
      </button>
    );
  }
);

TacticalButton.displayName = 'TacticalButton';
