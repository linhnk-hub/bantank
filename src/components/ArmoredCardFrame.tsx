/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface ArmoredCardFrameProps {
  children: React.ReactNode;
  tone?: 'cyan' | 'amber' | 'rose' | 'emerald';
  className?: string;
  innerClassName?: string;
}

const TONE_STYLES = {
  cyan: {
    ledHex: '#38d9ff',
    ledGlow: 'rgba(56, 217, 255, 0.55)',
    innerEdge: 'rgba(56, 217, 255, 0.28)',
    outerRing: 'border-[#3a4d60]/90',
    chamberBg: 'from-[#0d1927] via-[#0a141f] to-[#081019]',
    steelTint: 'from-[#394b5d] via-[#283645] to-[#1a2531]',
  },
  amber: {
    ledHex: '#ff9429',
    ledGlow: 'rgba(255, 148, 41, 0.52)',
    innerEdge: 'rgba(255, 148, 41, 0.28)',
    outerRing: 'border-[#5a5042]/90',
    chamberBg: 'from-[#14171f] via-[#0e121a] to-[#090d14]',
    steelTint: 'from-[#424952] via-[#2c333c] to-[#1d232b]',
  },
  rose: {
    ledHex: '#ff4676',
    ledGlow: 'rgba(255, 70, 118, 0.52)',
    innerEdge: 'rgba(255, 70, 118, 0.30)',
    outerRing: 'border-[#593d4d]/90',
    chamberBg: 'from-[#17111d] via-[#100d17] to-[#090810]',
    steelTint: 'from-[#423f4d] via-[#2b2d39] to-[#1c1f29]',
  },
  emerald: {
    ledHex: '#34d399',
    ledGlow: 'rgba(52, 211, 153, 0.50)',
    innerEdge: 'rgba(52, 211, 153, 0.28)',
    outerRing: 'border-[#385752]/90',
    chamberBg: 'from-[#0c1b1d] via-[#091518] to-[#071013]',
    steelTint: 'from-[#374a49] via-[#263536] to-[#192426]',
  },
};

const OUTER_CHAMFER_CLIP =
  'polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px)';
const INNER_CHAMBER_CLIP =
  'polygon(9px 0, calc(100% - 9px) 0, 100% 9px, 100% calc(100% - 9px), calc(100% - 9px) 100%, 9px 100%, 0 calc(100% - 9px), 0 9px)';

/**
 * Chamfered brushed-gunmetal steel tactical card matching the v2 frame design
 * (`frame_7251ac02` / `v2_detail_cyan` / `v2_detail_amber`): dark brushed steel bezel,
 * corner riveted armor gussets, subtle Cyan/Amber/Rose/Emerald LED edge slits,
 * and a clean dark matte slate interior chamber.
 */
export const ArmoredCardFrame: React.FC<ArmoredCardFrameProps> = ({
  children,
  tone = 'cyan',
  className = '',
  innerClassName = 'px-4 sm:px-5 pt-4 pb-3.5',
}) => {
  const palette = TONE_STYLES[tone];

  return (
    <div
      style={{ clipPath: OUTER_CHAMFER_CLIP }}
      className={`relative overflow-hidden bg-gradient-to-b ${palette.steelTint} p-[6px] sm:p-[7px] border ${palette.outerRing} shadow-[0_14px_30px_rgba(0,0,0,0.75)] ${className}`}
    >
      {/* Top & bottom recessed LED slits embedded directly in the steel bezel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[2px] left-1/2 -translate-x-1/2 w-[38%] max-w-[140px] h-[3px] rounded-full z-20"
        style={{
          backgroundColor: palette.ledHex,
          boxShadow: `0 0 8px ${palette.ledGlow}`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[2px] left-1/2 -translate-x-1/2 w-[28%] max-w-[100px] h-[2.5px] rounded-full z-20 opacity-85"
        style={{
          backgroundColor: palette.ledHex,
          boxShadow: `0 0 6px ${palette.ledGlow}`,
        }}
      />

      {/* 4 corner gunmetal gussets + subtle recessed hex rivets matching v2 cards */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[3px] left-[3px] w-1.5 h-1.5 rounded-full bg-[#526578] border border-[#121a22] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] z-20"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[3px] right-[3px] w-1.5 h-1.5 rounded-full bg-[#526578] border border-[#121a22] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] z-20"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[3px] left-[3px] w-1.5 h-1.5 rounded-full bg-[#485a6c] border border-[#121a22] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] z-20"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[3px] right-[3px] w-1.5 h-1.5 rounded-full bg-[#485a6c] border border-[#121a22] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] z-20"
      />

      {/* Inner recessed dark matte slate blueprint chamber */}
      <div
        style={{
          clipPath: INNER_CHAMBER_CLIP,
          boxShadow: `inset 0 0 0 1px ${palette.innerEdge}, inset 0 2px 10px rgba(0,0,0,0.65)`,
        }}
        className={`relative h-full bg-gradient-to-b ${palette.chamberBg} overflow-hidden`}
      >
        {/* Ultra-subtle v2 blueprint crosshair grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-45"
          style={{
            backgroundImage:
              'linear-gradient(rgba(130, 170, 205, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(130, 170, 205, 0.06) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        {/* Content */}
        <div className={`relative z-10 h-full ${innerClassName}`}>{children}</div>
      </div>
    </div>
  );
};
