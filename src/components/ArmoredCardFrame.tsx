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
    border: '#5d84a6',
    accent: '#3ee6ff',
    bracketStroke: 'rgba(98, 184, 232, 0.85)',
    bracketFill: 'rgba(76, 168, 218, 0.45)',
    grid: 'rgba(72, 152, 204, 0.16)',
    glow: 'from-transparent via-[#3ee6ff]/65 to-transparent',
    outerBorder: 'border-[#4d6f8e]/85',
    bg: 'from-[#152536] via-[#0c1826] to-[#07101b]',
  },
  amber: {
    border: '#8f7446',
    accent: '#ffb82e',
    bracketStroke: 'rgba(245, 190, 86, 0.82)',
    bracketFill: 'rgba(235, 168, 52, 0.36)',
    grid: 'rgba(220, 168, 72, 0.12)',
    glow: 'from-transparent via-[#ffb82e]/65 to-transparent',
    outerBorder: 'border-[#8f7446]/85',
    bg: 'from-[#1c1a14] via-[#12110e] to-[#0a0b0f]',
  },
  rose: {
    border: '#8f4d66',
    accent: '#ff4d80',
    bracketStroke: 'rgba(255, 96, 140, 0.82)',
    bracketFill: 'rgba(235, 68, 118, 0.34)',
    grid: 'rgba(235, 76, 128, 0.12)',
    glow: 'from-transparent via-[#ff4d80]/65 to-transparent',
    outerBorder: 'border-[#8f4d66]/85',
    bg: 'from-[#22121d] via-[#150c14] to-[#0b080e]',
  },
  emerald: {
    border: '#448573',
    accent: '#34d399',
    bracketStroke: 'rgba(74, 214, 168, 0.82)',
    bracketFill: 'rgba(52, 185, 140, 0.34)',
    grid: 'rgba(52, 196, 152, 0.12)',
    glow: 'from-transparent via-[#34d399]/65 to-transparent',
    outerBorder: 'border-[#448573]/85',
    bg: 'from-[#102422] via-[#0a181a] to-[#061013]',
  },
};

/**
 * Chamfered armored steel tactical card matching the mobile battle TouchControls dock.
 * Keeps generous inner clearance so titles and controls never crowd the frame rails.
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
      style={{
        clipPath:
          'polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)',
      }}
      className={`relative overflow-hidden bg-gradient-to-b border ${palette.bg} ${palette.outerBorder} shadow-[inset_0_1px_0_rgba(160,220,255,0.2),inset_0_-2px_12px_rgba(0,0,0,0.6),0_12px_28px_rgba(0,0,0,0.68)] ${className}`}
    >
      {/* Subtle tactical blueprint grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-50"
        style={{
          backgroundImage: `linear-gradient(${palette.grid} 1px, transparent 1px), linear-gradient(90deg, ${palette.grid} 1px, transparent 1px)`,
          backgroundSize: '18px 18px',
        }}
      />

      {/* Top steel bevel strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5 z-0 bg-gradient-to-b from-[#45637f]/65 to-transparent"
      />

      {/* Top beveled bracket SVG trim */}
      <svg
        viewBox="0 0 400 16"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[14px] w-full z-10 opacity-95"
        aria-hidden="true"
      >
        <path
          d="M0 2 L116 2 L128 10 L272 10 L284 2 L400 2"
          fill="none"
          stroke={palette.bracketStroke}
          strokeWidth="2"
        />
        <path d="M122 3 L134 13 L148 13 L140 5 Z" fill={palette.bracketFill} />
        <path d="M278 3 L266 13 L252 13 L260 5 Z" fill={palette.bracketFill} />
        <path d="M150 12 L250 12" stroke={palette.accent} strokeWidth="1.6" strokeOpacity="0.82" />
      </svg>

      {/* Bottom chamfered corner gussets & perimeter accent */}
      <svg
        viewBox="0 0 400 140"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
        aria-hidden="true"
      >
        <polygon points="0,0 16,0 0,16" fill={palette.bracketFill} opacity="0.55" />
        <polygon points="400,0 384,0 400,16" fill={palette.bracketFill} opacity="0.55" />
        <polygon points="0,124 16,140 0,140" fill="rgba(62, 92, 118, 0.72)" />
        <polygon points="400,124 384,140 400,140" fill="rgba(62, 92, 118, 0.72)" />
        <line x1="20" y1="139" x2="72" y2="139" stroke={palette.accent} strokeWidth="2" strokeOpacity="0.65" />
        <line x1="328" y1="139" x2="380" y2="139" stroke={palette.accent} strokeWidth="2" strokeOpacity="0.65" />
      </svg>

      {/* Metallic corner rivets placed safely in outer frame margin */}
      <span aria-hidden="true" className="tactical-rivet pointer-events-none absolute top-2 left-2 z-20" />
      <span aria-hidden="true" className="tactical-rivet pointer-events-none absolute top-2 right-2 z-20" />
      <span aria-hidden="true" className="tactical-rivet pointer-events-none absolute bottom-2 left-2 z-20" />
      <span aria-hidden="true" className="tactical-rivet pointer-events-none absolute bottom-2 right-2 z-20" />

      {/* Glowing lower accent bar */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-[1px] left-8 right-8 h-[2px] z-10 bg-gradient-to-r ${palette.glow}`}
      />

      {/* Content */}
      <div className={`relative z-10 ${innerClassName}`}>{children}</div>
    </div>
  );
};
