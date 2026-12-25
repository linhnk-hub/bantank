/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useResponsivePanelAsset } from '../core/responsivePanel.ts';

export interface TacticalConsoleFrameProps {
  children: React.ReactNode;
  className?: string;
  /** When true, outer container expands vertically with page scroll while keeping the armored panel fixed behind it. */
  allowScroll?: boolean;
  /** Optional class applied to the inner safe chamber wrapper (inside the steel rails). */
  innerClassName?: string;
}

/**
 * Full-viewport responsive armored dark-steel command console casing backed by
 * aspect-matched artwork in `public/panel/` (`9-16`, `3-4`, `1-1`, `4-3`, `16-9`).
 * Picks the closest panel to the actual device viewport so PC monitors cleanly
 * display `panel_16-9.png` or `panel_4-3.png`, tablets display `3-4`/`4-3`,
 * and phones display `9-16` without distorted borders.
 */
export const TacticalConsoleFrame: React.FC<TacticalConsoleFrameProps> = ({
  children,
  className = '',
  allowScroll = false,
  innerClassName = '',
}) => {
  const panelAsset = useResponsivePanelAsset();
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const isImageFailed = Boolean(failedSrcs[panelAsset.src]);

  return (
    <div
      data-panel-asset={panelAsset.id}
      className={`relative w-full flex flex-col select-none ${
        allowScroll ? 'min-h-[100dvh] overflow-x-hidden' : 'h-[100dvh] max-h-[100dvh] overflow-hidden'
      } ${
        isImageFailed ? 'tactical-chassis-shell p-[6px] sm:p-[8px]' : 'bg-[#0c141d]'
      } ${className}`}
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
          className={`pointer-events-none select-none ${
            allowScroll ? 'fixed' : 'absolute'
          } inset-0 z-0 w-full h-full object-fill`}
        />
      )}

      {/* Inner Safe Content Chamber clearing the painted steel rails & cyan lights */}
      <div
        className={`relative z-10 flex-1 min-h-0 flex flex-col ${
          allowScroll ? '' : 'overflow-hidden'
        } ${isImageFailed ? 'border border-[#3d566f]/85 bg-[#0c1724]' : ''}`}
        style={
          isImageFailed
            ? undefined
            : {
                paddingTop: `max(${panelAsset.insetYPercent}%, env(safe-area-inset-top))`,
                paddingBottom: `max(${panelAsset.insetYPercent}%, env(safe-area-inset-bottom))`,
                paddingLeft: `max(${panelAsset.insetXPercent}%, env(safe-area-inset-left))`,
                paddingRight: `max(${panelAsset.insetXPercent}%, env(safe-area-inset-right))`,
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
        <div
          className={`relative z-10 flex-1 min-h-0 flex flex-col justify-between rounded-[2px] ${
            allowScroll ? 'overflow-x-hidden' : 'overflow-hidden'
          } ${innerClassName}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
