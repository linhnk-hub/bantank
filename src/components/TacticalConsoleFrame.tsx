/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface TacticalConsoleFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Outer armored dark-steel command console perimeter matching the tactical demo:
 * - Brushed gunmetal steel bezel with chamfered L-corner brackets
 * - Fine blueprint radial + crosshair grid backdrop
 * - Recessed cyan energy strips along left/right/top/bottom rails
 * - Riveted edge clamps & diagonal ventilation notches
 */
export const TacticalConsoleFrame: React.FC<TacticalConsoleFrameProps> = ({
  children,
  className = '',
}) => {
  return (
    <div
      className={`relative h-[100dvh] max-h-[100dvh] w-full overflow-hidden flex flex-col tactical-chassis-shell select-none ${className}`}
    >
      {/* Subtle perimeter steel rail & glowing cyan strips (pure GPU vector, non-interactive) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 tactical-blueprint-bg"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 tactical-blueprint-crosshairs opacity-45"
      />

      {/* Perimeter Armored Steel Trim Overlay */}
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 w-full h-full"
      >
        <defs>
          <linearGradient id="tcCyanH" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00d8ff" stopOpacity="0" />
            <stop offset="25%" stopColor="#3ee6ff" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#b0f7ff" stopOpacity="1" />
            <stop offset="75%" stopColor="#3ee6ff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#00d8ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tcCyanV" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#00d8ff" stopOpacity="0" />
            <stop offset="25%" stopColor="#3ee6ff" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#b0f7ff" stopOpacity="1" />
            <stop offset="75%" stopColor="#3ee6ff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#00d8ff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Outer bevel line */}
        <rect
          x="1"
          y="1"
          width="998"
          height="998"
          fill="none"
          stroke="#5c7894"
          strokeWidth="2"
          strokeOpacity="0.6"
        />

        {/* Top & Bottom recessed cyan energy bars */}
        <rect x="240" y="3" width="130" height="4" rx="2" fill="url(#tcCyanH)" opacity="0.85" />
        <rect x="630" y="3" width="130" height="4" rx="2" fill="url(#tcCyanH)" opacity="0.85" />
        <rect x="240" y="993" width="130" height="4" rx="2" fill="url(#tcCyanH)" opacity="0.8" />
        <rect x="630" y="993" width="130" height="4" rx="2" fill="url(#tcCyanH)" opacity="0.8" />

        {/* Left & Right recessed cyan energy bars */}
        <rect x="3" y="210" width="4" height="150" rx="2" fill="url(#tcCyanV)" opacity="0.82" />
        <rect x="3" y="640" width="4" height="150" rx="2" fill="url(#tcCyanV)" opacity="0.82" />
        <rect x="993" y="210" width="4" height="150" rx="2" fill="url(#tcCyanV)" opacity="0.82" />
        <rect x="993" y="640" width="4" height="150" rx="2" fill="url(#tcCyanV)" opacity="0.82" />
      </svg>

      {/* Corner Steel Brackets with rivets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-7 h-7 sm:w-9 sm:h-9 z-30 border-t-[3px] border-l-[3px] border-[#6b8aa8]/80 rounded-tl-sm"
      >
        <span className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#0d141d] ring-1 ring-[#7898b6]/75" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 w-7 h-7 sm:w-9 sm:h-9 z-30 border-t-[3px] border-r-[3px] border-[#6b8aa8]/80 rounded-tr-sm"
      >
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#0d141d] ring-1 ring-[#7898b6]/75" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 w-7 h-7 sm:w-9 sm:h-9 z-30 border-b-[3px] border-l-[3px] border-[#6b8aa8]/80 rounded-bl-sm"
      >
        <span className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#0d141d] ring-1 ring-[#7898b6]/75" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 sm:w-9 sm:h-9 z-30 border-b-[3px] border-r-[3px] border-[#6b8aa8]/80 rounded-br-sm"
      >
        <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#0d141d] ring-1 ring-[#7898b6]/75" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between">
        {children}
      </div>
    </div>
  );
};
