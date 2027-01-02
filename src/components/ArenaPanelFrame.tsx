/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ARENA_TOP_PANEL_ASSET, SQUARE_PANEL_ASSET } from '../core/responsivePanel.ts';

export interface ArenaPanelFrameProps {
  children: React.ReactNode;
  /** Bezel thickness in pixels around the square inner viewport (used for fallback & standalone corner radius). */
  bezelPx?: number;
  /** When true, switches to straight bottom rails so TouchControls docks seamlessly beneath as one unified console. */
  dockedBottom?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Chamfered dark-steel tactical frame for the always-square (1:1) battle canvas.
 * When `dockedBottom` is true, renders `v2_arena_top.webp` (straight bottom rails, zero notch)
 * so it merges pixel-seamlessly with `v2_control_deck.webp` directly underneath.
 */
export const ArenaPanelFrame: React.FC<ArenaPanelFrameProps> = ({
  children,
  bezelPx = 14,
  dockedBottom = false,
  className = '',
  style,
}) => {
  const [hasPanelError, setHasPanelError] = useState(false);
  const outerCut = Math.max(10, Math.round(bezelPx * 1.15));
  const innerRadius = Math.max(3, Math.round(bezelPx * 0.3));
  const frameSrc = dockedBottom ? ARENA_TOP_PANEL_ASSET : SQUARE_PANEL_ASSET.src;

  return (
    <div
      data-testid="arena-panel-frame"
      data-panel-asset={dockedBottom ? 'v2-arena-top' : SQUARE_PANEL_ASSET.id}
      data-docked-bottom={dockedBottom ? 'true' : 'false'}
      className={`relative isolate box-border select-none overflow-hidden ${className}`}
      style={{
        paddingTop: hasPanelError ? `${bezelPx}px` : '5%',
        paddingRight: hasPanelError ? `${bezelPx}px` : '5%',
        paddingBottom: dockedBottom ? '0px' : hasPanelError ? `${bezelPx}px` : '5%',
        paddingLeft: hasPanelError ? `${bezelPx}px` : '5%',
        clipPath: hasPanelError
          ? dockedBottom
            ? `polygon(${outerCut}px 0, calc(100% - ${outerCut}px) 0, 100% ${outerCut}px, 100% 100%, 0 100%, 0 ${outerCut}px)`
            : `polygon(${outerCut}px 0, calc(100% - ${outerCut}px) 0, 100% ${outerCut}px, 100% calc(100% - ${outerCut}px), calc(100% - ${outerCut}px) 100%, ${outerCut}px 100%, 0 calc(100% - ${outerCut}px), 0 ${outerCut}px)`
          : undefined,
        background: hasPanelError
          ? dockedBottom
            ? 'linear-gradient(180deg, #2b3a4b 0%, #1d2835 38%, #162230 78%, #122031 100%)'
            : 'linear-gradient(145deg, #2d3c4d 0%, #1d2835 38%, #151d27 68%, #253242 100%)'
          : 'transparent',
        boxShadow: hasPanelError
          ? dockedBottom
            ? 'inset 0 1px 0 rgba(130, 175, 212, 0.35), inset 1px 0 0 rgba(105, 152, 190, 0.32), inset -1px 0 0 rgba(105, 152, 190, 0.32)'
            : 'inset 0 0 0 1px rgba(120, 165, 200, 0.35), 0 12px 32px rgba(0, 0, 0, 0.7)'
          : undefined,
        ...style,
      }}
    >
      {/* Seamless Armored Panel Artwork Overlay (`v2_arena_top.webp` when docked, `v2_panel_11.webp` standalone) */}
      {!hasPanelError ? (
        <img
          src={frameSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          draggable={false}
          onError={() => setHasPanelError(true)}
          className="pointer-events-none select-none absolute inset-0 z-30 w-full h-full object-fill"
        />
      ) : (
        /* Vector Fallback Frame if image asset is unavailable */
        <svg
          viewBox="0 0 400 400"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full z-30"
          aria-hidden="true"
        >
          <rect
            x="7"
            y="7"
            width="386"
            height={dockedBottom ? '393' : '386'}
            rx="4"
            fill="none"
            stroke="#4a637a"
            strokeWidth="1.5"
            strokeOpacity="0.8"
          />
        </svg>
      )}

      {/* Inner Dark-Slate Recessed Canvas Viewport (unobstructed square area, flush bottom when docked) */}
      <div
        className="relative z-0 w-full aspect-square flex items-center justify-center overflow-hidden bg-[#141b23]"
        style={{
          borderRadius: dockedBottom
            ? `${innerRadius}px ${innerRadius}px 0 0`
            : `${innerRadius}px`,
          boxShadow: dockedBottom
            ? 'inset 0 2px 10px rgba(0, 0, 0, 0.55)'
            : 'inset 0 0 0 1px rgba(80, 128, 166, 0.45), inset 0 2px 10px rgba(0, 0, 0, 0.65)',
        }}
      >
        {children}
      </div>
    </div>
  );
};
