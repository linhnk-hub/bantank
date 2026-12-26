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
  /** Optional full-bleed background layer rendered edge-to-edge beneath both content and the top-layer armored panel frame. */
  backdrop?: React.ReactNode;
}

/**
 * Full-viewport responsive armored dark-steel command console casing backed by
 * aspect-matched transparent-center artwork in `public/panel/` (`1-1`, `4-3`, `16-9`).
 * The panel artwork renders as a non-interactive top border overlay above screen
 * content (while remaining underneath modal dialogs and popups).
 */
export const TacticalConsoleFrame: React.FC<TacticalConsoleFrameProps> = ({
  children,
  className = '',
  allowScroll = false,
  innerClassName = '',
  backdrop,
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
      {/* Subtle dark blueprint chamber background visible through the panel's transparent center */}
      <div
        aria-hidden="true"
        className={`pointer-events-none ${allowScroll ? 'fixed' : 'absolute'} inset-0 z-0 tactical-blueprint-bg`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none ${allowScroll ? 'fixed' : 'absolute'} inset-0 z-0 tactical-blueprint-crosshairs opacity-45`}
      />

      {/* Full-bleed edge-to-edge backdrop layer (sits under UI content & top-layer armored panel frame) */}
      {backdrop && (
        <div
          aria-hidden="true"
          className={`pointer-events-none ${allowScroll ? 'fixed' : 'absolute'} inset-0 z-0 overflow-hidden`}
        >
          {backdrop}
        </div>
      )}

      {/* Inner Safe Content Chamber clearing the painted steel rails & cyan lights.
          Intentionally has NO z-index stacking context so fixed modals inside children stay above the panel border overlay. */}
      <div
        className={`relative flex-1 min-h-0 flex flex-col ${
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
        {/* Main Console Content (below top panel overlay) */}
        <div
          className={`relative flex-1 min-h-0 flex flex-col justify-between rounded-[2px] ${
            allowScroll ? 'overflow-x-hidden' : 'overflow-hidden'
          } ${innerClassName}`}
        >
          {children}
        </div>
      </div>

      {/* Top Overlay: Aspect-Matched Armored Panel Frame (`public/panel/panel_*.png`) */}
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
          } inset-0 z-30 w-full h-full object-fill`}
        />
      )}
    </div>
  );
};
