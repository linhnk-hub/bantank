/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { useResponsivePanelAsset } from '../core/responsivePanel.ts';

export interface TacticalConsoleFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Responsive armored dark-steel command console casing backed by the aspect-matched
 * artwork in `public/panel/` (`9-16`, `3-4`, `1-1`, `4-3`, `16-9`).
 * Automatically picks the closest-matching panel as the device or container resizes
 * so steel borders, corner brackets, and cyan edge lights stay crisp and unclipped.
 */
export const TacticalConsoleFrame: React.FC<TacticalConsoleFrameProps> = ({
  children,
  className = '',
}) => {
  const chassisRef = useRef<HTMLDivElement | null>(null);
  const panelAsset = useResponsivePanelAsset(chassisRef);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const isImageFailed = Boolean(failedSrcs[panelAsset.src]);

  return (
    <div
      className={`relative h-[100dvh] max-h-[100dvh] w-full overflow-hidden flex items-center justify-center md:p-3 lg:p-4 tactical-outer-backdrop select-none ${className}`}
    >
      {/* Bounded Tactical Command Console Chassis */}
      <div
        ref={chassisRef}
        data-panel-asset={panelAsset.id}
        className={`relative w-full h-full md:max-w-[780px] md:max-h-[min(96dvh,860px)] overflow-hidden flex flex-col shadow-[0_20px_55px_rgba(0,0,0,0.85)] ${
          isImageFailed ? 'tactical-chassis-shell p-[6px] sm:p-[8px]' : 'bg-[#0c141d]'
        }`}
      >
        {/* Aspect-Matched Armored Panel Artwork (`public/panel/panel_*.png`) */}
        {!isImageFailed && (
          <img
            src={panelAsset.src}
            alt=""
            aria-hidden="true"
            decoding="async"
            draggable={false}
            onError={() =>
              setFailedSrcs((prev) => ({
                ...prev,
                [panelAsset.src]: true,
              }))
            }
            className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-fill"
          />
        )}

        {/* Inner Safe Content Chamber clearing the painted steel rails & cyan lights */}
        <div
          className={`relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden ${
            isImageFailed ? 'border border-[#3d566f]/85 bg-[#0c1724]' : ''
          }`}
          style={
            isImageFailed
              ? undefined
              : {
                  paddingTop: `${panelAsset.insetYPercent}%`,
                  paddingBottom: `${panelAsset.insetYPercent}%`,
                  paddingLeft: `${panelAsset.insetXPercent}%`,
                  paddingRight: `${panelAsset.insetXPercent}%`,
                }
          }
        >
          {isImageFailed && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 tactical-blueprint-bg"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 tactical-blueprint-crosshairs opacity-55"
              />
            </>
          )}

          {/* Main Console Content */}
          <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between overflow-hidden rounded-[2px]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
