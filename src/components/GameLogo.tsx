/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

/**
 * M7.3.10 Section 1: Unified 200% Game Logo Specification
 * Standard previous size: 160px (w-40 h-40)
 * Upgraded unified 200% size: 320px x 320px (w-80 h-80 / .unified-game-logo)
 * Applied identically across PC, mobile phone, and tablet on all screens displaying the game logo.
 */
export const UNIFIED_LOGO_SIZE_PX = 320;
export const UNIFIED_LOGO_SRC = '/logo-bantank.png';
export const UNIFIED_LOGO_WEBP_SRC = '/logo-bantank.webp';
export const UNIFIED_LOGO_FALLBACK_SRC = 'https://i.ibb.co/Rkf42RD9/bantank.png';
export const UNIFIED_LOGO_CLASSES =
  'unified-game-logo w-80 h-80 object-contain drop-shadow-2xl select-none p-0 m-0';

export interface GameLogoProps {
  alt?: string;
  className?: string;
  testId?: string;
  sheen?: boolean;
}

export const GameLogo: React.FC<GameLogoProps> = ({
  alt = 'Chiến trường huyền thoại',
  className = '',
  testId = 'unified-game-logo',
  sheen = false,
}) => {
  const [src, setSrc] = React.useState(UNIFIED_LOGO_WEBP_SRC);

  const imgEl = (
    <img
      src={src}
      alt={alt}
      width={UNIFIED_LOGO_SIZE_PX}
      height={UNIFIED_LOGO_SIZE_PX}
      decoding="sync"
      data-testid={testId}
      className={`${UNIFIED_LOGO_CLASSES} ${className}`.trim()}
      onError={() => {
        if (src === UNIFIED_LOGO_WEBP_SRC) {
          setSrc(UNIFIED_LOGO_SRC);
        } else if (src !== UNIFIED_LOGO_FALLBACK_SRC) {
          setSrc(UNIFIED_LOGO_FALLBACK_SRC);
        }
      }}
    />
  );

  if (!sheen) return imgEl;

  return (
    <span className="relative inline-flex items-center justify-center shrink-0">
      {imgEl}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 tactical-masked-sheen mix-blend-screen"
        style={{
          WebkitMaskImage: `url(${src})`,
          maskImage: `url(${src})`,
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
        }}
      />
    </span>
  );
};
