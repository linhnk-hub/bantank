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
 * Heavy armored dark-steel command console casing matching the tactical demo:
 * - Centered compact console housing (max-w-[780px] on desktop/tablet, edge-to-edge on phone)
 * - Brushed gunmetal steel bezel with chamfered L-corner armor plates & rivets
 * - Fine blueprint radial + crosshair grid backdrop inside the bay
 * - Recessed cyan energy light bars along top/bottom/left/right machined channels
 */
export const TacticalConsoleFrame: React.FC<TacticalConsoleFrameProps> = ({
  children,
  className = '',
}) => {
  return (
    <div
      className={`relative h-[100dvh] max-h-[100dvh] w-full overflow-hidden flex items-center justify-center md:p-3 lg:p-4 tactical-outer-backdrop select-none ${className}`}
    >
      {/* Bounded Tactical Command Console Chassis */}
      <div className="relative w-full h-full md:max-w-[780px] md:max-h-[min(96dvh,860px)] md:rounded-md overflow-hidden flex flex-col tactical-chassis-shell p-[6px] sm:p-[8px]">
        {/* Inner Recessed Blueprint Chamber */}
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden border border-[#3d566f]/85 bg-[#0c1724] shadow-[inset_0_0_32px_rgba(0,0,0,0.8)]">
          {/* Blueprint Grid & Crosshair Overlays */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 tactical-blueprint-bg"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 tactical-blueprint-crosshairs opacity-55"
          />

          {/* Main Console Content */}
          <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between">
            {children}
          </div>
        </div>

        {/* Glowing Cyan Perimeter Light Inserts Embedded in the Steel Rails */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[2px] left-1/2 -translate-x-1/2 w-[54%] flex items-center justify-between z-30"
        >
          <span className="h-[3px] w-16 sm:w-24 rounded-full bg-gradient-to-r from-transparent via-[#54ecff] to-transparent shadow-[0_0_8px_#3ee6ff]" />
          <span className="h-[3px] w-16 sm:w-24 rounded-full bg-gradient-to-r from-transparent via-[#54ecff] to-transparent shadow-[0_0_8px_#3ee6ff]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[2px] left-1/2 -translate-x-1/2 w-[54%] flex items-center justify-between z-30"
        >
          <span className="h-[3px] w-16 sm:w-24 rounded-full bg-gradient-to-r from-transparent via-[#54ecff] to-transparent shadow-[0_0_8px_#3ee6ff]" />
          <span className="h-[3px] w-16 sm:w-24 rounded-full bg-gradient-to-r from-transparent via-[#54ecff] to-transparent shadow-[0_0_8px_#3ee6ff]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[2px] top-1/2 -translate-y-1/2 h-[54%] flex flex-col items-center justify-between z-30"
        >
          <span className="w-[3px] h-14 sm:h-24 rounded-full bg-gradient-to-b from-transparent via-[#54ecff] to-transparent shadow-[0_0_8px_#3ee6ff]" />
          <span className="w-[3px] h-14 sm:h-24 rounded-full bg-gradient-to-b from-transparent via-[#54ecff] to-transparent shadow-[0_0_8px_#3ee6ff]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[2px] top-1/2 -translate-y-1/2 h-[54%] flex flex-col items-center justify-between z-30"
        >
          <span className="w-[3px] h-14 sm:h-24 rounded-full bg-gradient-to-b from-transparent via-[#54ecff] to-transparent shadow-[0_0_8px_#3ee6ff]" />
          <span className="w-[3px] h-14 sm:h-24 rounded-full bg-gradient-to-b from-transparent via-[#54ecff] to-transparent shadow-[0_0_8px_#3ee6ff]" />
        </div>

        {/* Corner Chamfered Armor Plates with Rivets */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-7 h-7 sm:w-9 sm:h-9 z-30 border-t-[4px] border-l-[4px] border-[#7894b0] bg-[#2a3949]/40"
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        >
          <span className="tactical-rivet absolute top-1.5 left-1.5" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-7 h-7 sm:w-9 sm:h-9 z-30 border-t-[4px] border-r-[4px] border-[#7894b0] bg-[#2a3949]/40"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}
        >
          <span className="tactical-rivet absolute top-1.5 right-1.5" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-7 h-7 sm:w-9 sm:h-9 z-30 border-b-[4px] border-l-[4px] border-[#7894b0] bg-[#2a3949]/40"
          style={{ clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }}
        >
          <span className="tactical-rivet absolute bottom-1.5 left-1.5" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 sm:w-9 sm:h-9 z-30 border-b-[4px] border-r-[4px] border-[#7894b0] bg-[#2a3949]/40"
          style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }}
        >
          <span className="tactical-rivet absolute bottom-1.5 right-1.5" />
        </div>
      </div>
    </div>
  );
};
