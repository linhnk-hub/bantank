/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { FRAME_9SLICE_ASSET, useResponsivePanelAsset } from '../core/responsivePanel.ts';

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
 * Full-viewport responsive armored dark-steel command console casing.
 * - On desktop (`>= 640px`), renders a 2x-supersampled 9-slice sprite (`v2_frame_9slice.webp`, 604×700)
 *   extracted directly from `frame_7251ac02.png` with fixed crisp corners (`135px × 159px`) and
 *   seamless straight-rail horizontal/vertical stretching so corners never blur or distort.
 * - On mobile (`< 640px`), uses aspect-matched viewport artwork (`v2_frame_outer.webp` / `v2_panel_*`).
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
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : false
  );

  useEffect(() => {
    const syncBreakpoint = () => {
      setIsDesktop(window.innerWidth >= 640);
    };
    syncBreakpoint();
    window.addEventListener('resize', syncBreakpoint);
    window.addEventListener('orientationchange', syncBreakpoint);
    return () => {
      window.removeEventListener('resize', syncBreakpoint);
      window.removeEventListener('orientationchange', syncBreakpoint);
    };
  }, []);

  const isNineSliceFailed = Boolean(failedSrcs[FRAME_9SLICE_ASSET]);
  const useNineSlice = isDesktop && !isNineSliceFailed;
  const isImageFailed = useNineSlice ? false : Boolean(failedSrcs[panelAsset.src]);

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
            : useNineSlice
              ? {
                  paddingTop: 'max(min(30px, 5.5dvh), env(safe-area-inset-top))',
                  paddingBottom: 'max(min(28px, 5dvh), env(safe-area-inset-bottom))',
                  paddingLeft: 'max(min(30px, 4vw), env(safe-area-inset-left))',
                  paddingRight: 'max(min(30px, 4vw), env(safe-area-inset-right))',
                }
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

      {/* Top Overlay: Crisp Fixed-Corner 9-Slice on Desktop (`>= 640px`), Responsive Bitmap on Mobile */}
      {useNineSlice ? (
        <>
          <img
            src={FRAME_9SLICE_ASSET}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="sync"
            onError={() =>
              setFailedSrcs((prev) => ({
                ...prev,
                [FRAME_9SLICE_ASSET]: true,
              }))
            }
            className="sr-only"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none select-none fixed inset-0 z-30"
            style={{
              borderStyle: 'solid',
              borderWidth: 0,
              borderImageSource: `url(${FRAME_9SLICE_ASSET})`,
              borderImageSlice: '318 270 318 270',
              borderImageWidth: '159px 135px 159px 135px',
              borderImageRepeat: 'stretch',
            }}
          />
        </>
      ) : (
        !isImageFailed && (
          <img
            src={panelAsset.src}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="sync"
            draggable={false}
            onError={() =>
              setFailedSrcs((prev) => ({
                ...prev,
                [panelAsset.src]: true,
              }))
            }
            className="pointer-events-none select-none fixed inset-0 z-30 w-full h-full object-fill"
          />
        )
      )}
    </div>
  );
};
