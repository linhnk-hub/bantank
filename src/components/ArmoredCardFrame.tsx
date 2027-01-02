/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CARD_9SLICE_ASSETS } from '../core/responsivePanel.ts';

export interface ArmoredCardFrameProps {
  children: React.ReactNode;
  tone?: 'cyan' | 'amber' | 'rose' | 'emerald';
  active?: boolean;
  className?: string;
  innerClassName?: string;
}

const TONE_META = {
  cyan: {
    asset: CARD_9SLICE_ASSETS.cyan,
    activeDrop: 'drop-shadow-[0_10px_22px_rgba(0,0,0,0.72)] drop-shadow-[0_0_12px_rgba(56,217,255,0.28)]',
    idleDrop: 'drop-shadow-[0_8px_18px_rgba(0,0,0,0.68)]',
    fallbackBorder: 'border-[#38d9ff]/65',
    fallbackActiveBorder: 'border-[#38d9ff]',
    fallbackBg: 'from-[#0d1926] to-[#081018]',
  },
  amber: {
    asset: CARD_9SLICE_ASSETS.amber,
    activeDrop: 'drop-shadow-[0_10px_22px_rgba(0,0,0,0.72)] drop-shadow-[0_0_12px_rgba(255,148,41,0.32)]',
    idleDrop: 'drop-shadow-[0_8px_18px_rgba(0,0,0,0.68)]',
    fallbackBorder: 'border-[#ff9429]/60',
    fallbackActiveBorder: 'border-[#ffb800]',
    fallbackBg: 'from-[#14171f] to-[#090d14]',
  },
  rose: {
    asset: CARD_9SLICE_ASSETS.rose,
    activeDrop: 'drop-shadow-[0_10px_22px_rgba(0,0,0,0.72)] drop-shadow-[0_0_12px_rgba(255,70,118,0.32)]',
    idleDrop: 'drop-shadow-[0_8px_18px_rgba(0,0,0,0.68)]',
    fallbackBorder: 'border-[#ff4676]/60',
    fallbackActiveBorder: 'border-[#ff4676]',
    fallbackBg: 'from-[#16101b] to-[#09080f]',
  },
  emerald: {
    asset: CARD_9SLICE_ASSETS.emerald,
    activeDrop: 'drop-shadow-[0_10px_22px_rgba(0,0,0,0.72)] drop-shadow-[0_0_12px_rgba(52,211,153,0.30)]',
    idleDrop: 'drop-shadow-[0_8px_18px_rgba(0,0,0,0.68)]',
    fallbackBorder: 'border-emerald-400/60',
    fallbackActiveBorder: 'border-emerald-400',
    fallbackBg: 'from-[#0c1a1c] to-[#081012]',
  },
} as const;

const FALLBACK_CHAMFER_CLIP =
  'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)';

/**
 * Hand-painted riveted dark-steel armored card derived directly from `frame_7251ac02.png`
 * and optimized as a 2× supersampled 9-slice WebP (`240×168`, ~6.8 KB each).
 * Corner plates remain locked at fixed crisp pixel dimensions (`46×30px` CSS px, >2× Retina),
 * while the straight horizontal & vertical steel rails stretch cleanly to fit any card size.
 */
export const ArmoredCardFrame: React.FC<ArmoredCardFrameProps> = ({
  children,
  tone = 'cyan',
  active = false,
  className = '',
  innerClassName = 'px-4 sm:px-5 py-3.5',
}) => {
  const meta = TONE_META[tone];
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        style={{ clipPath: FALLBACK_CHAMFER_CLIP }}
        className={`relative overflow-hidden bg-gradient-to-b ${meta.fallbackBg} border ${
          active ? meta.fallbackActiveBorder : meta.fallbackBorder
        } ${active ? meta.activeDrop : meta.idleDrop} ${className}`}
      >
        <div className={`relative z-10 h-full ${innerClassName}`}>{children}</div>
      </div>
    );
  }

  return (
    <div
      data-card-frame-tone={tone}
      className={`relative isolate transition-[filter] duration-150 ${
        active ? `${meta.activeDrop} brightness-[1.06]` : meta.idleDrop
      } ${className}`}
    >
      {/* Hidden preloader so missing WebP gracefully switches to vector fallback */}
      <img
        src={meta.asset}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="sync"
        onError={() => setImgFailed(true)}
        className="sr-only"
      />

      {/* Base layer: matte slate card interior fill strictly beneath inner content */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0"
        style={{
          borderStyle: 'solid',
          borderWidth: 0,
          borderImageSource: `url(${meta.asset})`,
          borderImageSlice: '64 100 64 100 fill',
          borderImageWidth: '30px 46px 30px 46px',
          borderImageRepeat: 'stretch',
        }}
      />

      {/* Inner content sits strictly between the dark slate fill (z-0) and top armor rails (z-20) */}
      <div className={`relative z-10 h-full ${innerClassName}`}>{children}</div>

      {/* Top layer: riveted steel armor border rails & corners ONLY (no fill) sitting above content */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-20"
        style={{
          borderStyle: 'solid',
          borderWidth: 0,
          borderImageSource: `url(${meta.asset})`,
          borderImageSlice: '64 100 64 100',
          borderImageWidth: '30px 46px 30px 46px',
          borderImageRepeat: 'stretch',
        }}
      />
    </div>
  );
};
