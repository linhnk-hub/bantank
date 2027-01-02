/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BUTTON_ACTION_ASSETS,
  SELECT_ON_ASSET,
  useSelectOffAsset,
} from '../core/responsivePanel.ts';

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

const SIZE_LABEL_CLASSES: Record<TacticalButtonSize, string> = {
  sm: 'text-[10px] sm:text-[10.5px] font-btn tracking-wide',
  md: 'text-[11px] sm:text-xs font-btn tracking-wider',
  lg: 'text-xs sm:text-[13px] font-btn tracking-wider',
};

const ACTION_FULL_MAX_W: Record<TacticalButtonSize, string> = {
  sm: 'max-w-[144px]',
  md: 'max-w-[196px]',
  lg: 'max-w-[216px]',
};

const SELECT_FULL_MAX_W: Record<TacticalButtonSize, string> = {
  sm: 'max-w-[148px]',
  md: 'max-w-[186px]',
  lg: 'max-w-[214px]',
};

const ACTION_INLINE_W: Record<TacticalButtonSize, string> = {
  sm: 'w-[112px] max-w-full',
  md: 'w-[164px] max-w-full',
  lg: 'w-[196px] max-w-full',
};

const SELECT_INLINE_W: Record<TacticalButtonSize, string> = {
  sm: 'w-[120px] max-w-full',
  md: 'w-[176px] max-w-full',
  lg: 'w-[208px] max-w-full',
};

const SELECT_ON_FILTER_BY_VARIANT: Record<Exclude<TacticalButtonVariant, 'primary' | 'secondary'>, string | undefined> = {
  cyan: undefined,
  emerald: 'hue-rotate(-52deg) saturate(1.18) brightness(1.02)',
  danger: 'hue-rotate(148deg) saturate(1.38) brightness(1.02)',
};

const TEXT_COLOR_BY_VARIANT: Record<TacticalButtonVariant, string> = {
  primary: 'text-[#fff5db] drop-shadow-[0_2px_2px_rgba(68,12,0,0.92)]',
  secondary: 'text-[#eaf4ff] drop-shadow-[0_1.5px_2px_rgba(4,10,18,0.95)]',
  cyan: 'text-[#e8fcff] drop-shadow-[0_1.5px_2px_rgba(2,28,42,0.95)]',
  emerald: 'text-[#ebfff6] drop-shadow-[0_1.5px_2px_rgba(4,34,22,0.94)]',
  danger: 'text-[#fff0f4] drop-shadow-[0_1.5px_2px_rgba(58,4,20,0.95)]',
};

/**
 * Heavy beveled metallic end-cap bracket kept strictly as fallback if panel PNG artwork fails to load.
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
      <path
        d="M22,0 L12,0 L0,12 L0,36 L12,48 L22,48 L22,42 L14,42 L6,34 L6,14 L14,6 L22,6 Z"
        fill={`url(#${gradId})`}
        stroke="#0e161f"
        strokeWidth="1.2"
      />
      <path
        d="M20.5,2 L12.8,2 L2,12.8 L2,35.2 L12.8,46 L20.5,46 L20.5,43 L13.6,43 L4.5,33.9 L4.5,14.1 L13.6,5 L20.5,5 Z"
        fill={`url(#${bevelId})`}
      />
      <line x1="21" y1="0" x2="21" y2="6.5" stroke="#0c131b" strokeWidth="1.6" />
      <line x1="21" y1="41.5" x2="21" y2="48" stroke="#0c131b" strokeWidth="1.6" />
    </svg>
  );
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
    const [artFailed, setArtFailed] = React.useState<Record<string, boolean>>({});
    const selectOff = useSelectOffAsset();

    const markArtFailed = (key: string) => {
      setArtFailed((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
    };

    const hasExplicitMaxW = /\bmax-w-/.test(className);
    const hasExplicitW = /\bw-/.test(className);
    const hasFlexGrow = /\bflex-1\b/.test(className);

    const fullClass = fullWidth ? 'tactical-btn-full' : '';

    const hasCustomTextSize = /\b(?:[a-z]+:)*text-(?:xs|sm|base|lg|xl|[2-9]xl|\[)/.test(innerClassName);
    const labelSizeClass = hasCustomTextSize
      ? 'font-btn tracking-wider'
      : SIZE_LABEL_CLASSES[size];

    // All five button variants use /button/v2_action_*.webp at their exact natural 658:207 ratio
    const actionAsset = BUTTON_ACTION_ASSETS[variant];
    const artKey = `action-${variant}`;
    if (!artFailed[artKey]) {
      const sizingClass = fullWidth
        ? `w-full ${hasExplicitMaxW || hasFlexGrow ? '' : `${ACTION_FULL_MAX_W[size]} mx-auto`}`
        : hasExplicitW || hasExplicitMaxW || hasFlexGrow
          ? ''
          : ACTION_INLINE_W[size];

      return (
        <button
          ref={ref}
          type={type}
          className={`tactical-btn ${fullClass} tactical-btn-${variant} tactical-btn-action-art tactical-btn-${size} ${actionAsset.aspectClass} ${sizingClass} ${className}`}
          {...rest}
        >
          <span className="relative flex w-full h-full items-center justify-center drop-shadow-[0_6px_14px_rgba(0,0,0,0.68)]">
            <img
              src={actionAsset.src}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="sync"
              draggable={false}
              onError={() => markArtFailed(artKey)}
              className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain"
            />
            <span
              className={`relative z-10 w-full h-full px-[10%] flex items-center justify-center gap-1.5 font-black uppercase whitespace-nowrap leading-none ${TEXT_COLOR_BY_VARIANT[variant]} ${labelSizeClass} ${innerClassName}`}
            >
              {children}
              {showChevron && (
                <span
                  aria-hidden="true"
                  className="inline-block leading-none -mt-[1px] text-[1.15em] opacity-95 shrink-0"
                >
                  »
                </span>
              )}
            </span>
          </span>
        </button>
      );
    }

    // Fallback for action artwork routes to select-on/select-off with matching hue filter
    const isSecondary = variant === 'secondary';
    const fallbackArtKey = isSecondary ? 'selectOff' : 'selectOn';
    const useSelectArtwork = !artFailed[fallbackArtKey];

    if (useSelectArtwork) {
      const filterStyle = isSecondary
        ? selectOff.isFallback
          ? 'saturate(0.32) brightness(0.92)'
          : undefined
        : variant === 'primary'
          ? 'hue-rotate(176deg) saturate(1.45) brightness(1.06)'
          : SELECT_ON_FILTER_BY_VARIANT[variant];

      const aspectClass =
        isSecondary && selectOff.isFallback ? 'aspect-[1029/309]' : 'aspect-[4/1]';
      const sizingClass = fullWidth
        ? `w-full ${hasExplicitMaxW || hasFlexGrow ? '' : `${SELECT_FULL_MAX_W[size]} mx-auto`}`
        : hasExplicitW || hasExplicitMaxW || hasFlexGrow
          ? ''
          : SELECT_INLINE_W[size];

      return (
        <button
          ref={ref}
          type={type}
          className={`group tactical-btn ${fullClass} tactical-btn-${variant} tactical-btn-select-art tactical-btn-${size} ${aspectClass} ${sizingClass} ${className}`}
          {...rest}
        >
          <span className="relative flex w-full h-full items-center justify-center drop-shadow-[0_5px_14px_rgba(0,0,0,0.68)]">
            <img
              src={isSecondary ? selectOff.src : SELECT_ON_ASSET}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="sync"
              draggable={false}
              onError={() => {
                if (isSecondary && !selectOff.isFallback) {
                  selectOff.markError();
                } else {
                  markArtFailed(fallbackArtKey);
                }
              }}
              style={filterStyle ? { filter: filterStyle } : undefined}
              className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain transition-opacity duration-150"
            />
            {isSecondary && !artFailed.selectOn && (
              <img
                src={SELECT_ON_ASSET}
                alt=""
                aria-hidden="true"
                decoding="async"
                draggable={false}
                onError={() => markArtFailed('selectOn')}
                className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain opacity-0 group-hover:opacity-90 group-focus-visible:opacity-90 transition-opacity duration-150"
              />
            )}
            <span
              className={`relative z-10 w-full h-full px-[10.5%] flex items-center justify-center gap-1.5 font-black uppercase whitespace-nowrap leading-none ${TEXT_COLOR_BY_VARIANT[variant]} ${SIZE_LABEL_CLASSES[size]} ${innerClassName}`}
            >
              {children}
              {showChevron && (
                <span
                  aria-hidden="true"
                  className="inline-block leading-none -mt-[1px] text-[1.15em] opacity-95 shrink-0"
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
