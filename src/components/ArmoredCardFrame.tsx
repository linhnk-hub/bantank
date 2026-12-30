/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface ArmoredCardFrameProps {
  children: React.ReactNode;
  tone?: 'cyan' | 'amber' | 'rose' | 'emerald';
  active?: boolean;
  className?: string;
  innerClassName?: string;
}

const TONE_STYLES = {
  cyan: {
    ledHex: '#38d9ff',
    ledGlow: 'rgba(56, 217, 255, 0.42)',
    innerEdge: 'rgba(56, 217, 255, 0.18)',
    activeEdge: 'rgba(56, 217, 255, 0.56)',
    outerRing: 'border-[#334659]/90',
    activeOuterRing: 'border-[#38d9ff]/70',
    chamberBg: 'from-[#0c1622] via-[#0a131d] to-[#080f18]',
    steelTint: 'from-[#324252] via-[#222f3c] to-[#17212c]',
  },
  amber: {
    ledHex: '#ff9429',
    ledGlow: 'rgba(255, 148, 41, 0.40)',
    innerEdge: 'rgba(255, 148, 41, 0.18)',
    activeEdge: 'rgba(255, 184, 0, 0.58)',
    outerRing: 'border-[#4d463c]/90',
    activeOuterRing: 'border-[#ffb800]/75',
    chamberBg: 'from-[#11151d] via-[#0c1118] to-[#080c12]',
    steelTint: 'from-[#38404a] via-[#262d36] to-[#191f26]',
  },
  rose: {
    ledHex: '#ff4676',
    ledGlow: 'rgba(255, 70, 118, 0.42)',
    innerEdge: 'rgba(255, 70, 118, 0.20)',
    activeEdge: 'rgba(255, 70, 118, 0.60)',
    outerRing: 'border-[#4d3845]/90',
    activeOuterRing: 'border-[#ff4676]/75',
    chamberBg: 'from-[#14101a] via-[#0e0c14] to-[#08080e]',
    steelTint: 'from-[#3a3845] via-[#272934] to-[#1a1c25]',
  },
  emerald: {
    ledHex: '#34d399',
    ledGlow: 'rgba(52, 211, 153, 0.40)',
    innerEdge: 'rgba(52, 211, 153, 0.18)',
    activeEdge: 'rgba(52, 211, 153, 0.55)',
    outerRing: 'border-[#334d49]/90',
    activeOuterRing: 'border-emerald-400/70',
    chamberBg: 'from-[#0b181a] via-[#091316] to-[#070e11]',
    steelTint: 'from-[#314141] via-[#222f30] to-[#172123]',
  },
};

const OUTER_CHAMFER_CLIP =
  'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)';
const INNER_CHAMBER_CLIP =
  'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)';

/**
 * Sleek precision-machined dark-steel tactical frame aligned with the refined v2 chassis:
 * compact 8px corner chamfers, thin brushed gunmetal bezel, a single recessed top LED pipe,
 * and a calm matte slate interior chamber with zero visual clutter.
 */
export const ArmoredCardFrame: React.FC<ArmoredCardFrameProps> = ({
  children,
  tone = 'cyan',
  active = false,
  className = '',
  innerClassName = 'px-4 sm:px-5 py-3.5',
}) => {
  const palette = TONE_STYLES[tone];

  return (
    <div
      style={{ clipPath: OUTER_CHAMFER_CLIP }}
      className={`relative overflow-hidden bg-gradient-to-b ${palette.steelTint} p-[3px] sm:p-[4px] border transition-colors ${
        active ? palette.activeOuterRing : palette.outerRing
      } shadow-[0_10px_24px_rgba(0,0,0,0.65)] ${className}`}
    >
      {/* Single restrained recessed top LED accent pipe */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[1px] left-1/2 -translate-x-1/2 w-[26%] max-w-[96px] h-[2px] rounded-full z-20"
        style={{
          backgroundColor: palette.ledHex,
          opacity: active ? 1 : 0.72,
          boxShadow: `0 0 ${active ? '8px' : '5px'} ${palette.ledGlow}`,
        }}
      />

      {/* Clean recessed dark matte slate chamber */}
      <div
        style={{
          clipPath: INNER_CHAMBER_CLIP,
          boxShadow: `inset 0 0 0 1px ${
            active ? palette.activeEdge : palette.innerEdge
          }, inset 0 2px 8px rgba(0,0,0,0.6)`,
        }}
        className={`relative h-full bg-gradient-to-b ${palette.chamberBg} overflow-hidden`}
      >
        <div className={`relative z-10 h-full ${innerClassName}`}>{children}</div>
      </div>
    </div>
  );
};
