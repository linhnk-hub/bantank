/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SQUARE_PANEL_ASSET } from '../core/responsivePanel.ts';

export interface ArenaPanelFrameProps {
  children: React.ReactNode;
  /** Bezel thickness in pixels around the square inner viewport. */
  bezelPx?: number;
  /** When true, flattens the bottom seam so TouchControls docks flush beneath as one unified console. */
  dockedBottom?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Chamfered dark-steel tactical frame for the always-square (1:1) battle canvas.
 * Uses `public/panel/panel_11.png` directly so it stays seamlessly unified with
 * `TacticalConsoleFrame` and preserves a crisp CSS/SVG fallback if the asset fails to load.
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
  const innerRadius = Math.max(3, Math.round(bezelPx * 0.35));
  const bottomPad = dockedBottom ? Math.max(8, bezelPx - 2) : bezelPx;

  return (
    <div
      data-testid="arena-panel-frame"
      data-panel-asset={SQUARE_PANEL_ASSET.id}
      data-docked-bottom={dockedBottom ? 'true' : 'false'}
      className={`relative box-border select-none overflow-hidden ${className}`}
      style={{
        paddingTop: `${bezelPx}px`,
        paddingRight: `${bezelPx}px`,
        paddingBottom: `${bottomPad}px`,
        paddingLeft: `${bezelPx}px`,
        clipPath: dockedBottom
          ? `polygon(${outerCut}px 0, calc(100% - ${outerCut}px) 0, 100% ${outerCut}px, 100% 100%, 0 100%, 0 ${outerCut}px)`
          : `polygon(${outerCut}px 0, calc(100% - ${outerCut}px) 0, 100% ${outerCut}px, 100% calc(100% - ${outerCut}px), calc(100% - ${outerCut}px) 100%, ${outerCut}px 100%, 0 calc(100% - ${outerCut}px), 0 ${outerCut}px)`,
        background: hasPanelError
          ? dockedBottom
            ? 'linear-gradient(180deg, #2b3a4b 0%, #1d2835 38%, #162230 78%, #122031 100%)'
            : 'linear-gradient(145deg, #2d3c4d 0%, #1d2835 38%, #151d27 68%, #253242 100%)'
          : '#0e161f',
        boxShadow: dockedBottom
          ? 'inset 0 1px 0 rgba(130, 175, 212, 0.35), inset 1px 0 0 rgba(105, 152, 190, 0.32), inset -1px 0 0 rgba(105, 152, 190, 0.32)'
          : 'inset 0 0 0 1px rgba(120, 165, 200, 0.35), 0 12px 32px rgba(0, 0, 0, 0.7)',
        ...style,
      }}
    >
      {/* Square Armored Panel Artwork Top Overlay (`public/panel/panel_11.png`) */}
      {!hasPanelError ? (
        <img
          src={SQUARE_PANEL_ASSET.src}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          draggable={false}
          onError={() => setHasPanelError(true)}
          className={`pointer-events-none select-none absolute left-0 right-0 top-0 z-20 w-full object-fill ${
            dockedBottom ? 'h-[103%]' : 'h-full'
          }`}
        />
      ) : (
        /* Vector Fallback Frame if image asset is unavailable */
        <svg
          viewBox="0 0 400 400"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="arenaCyanGlowH" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00d8ff" stopOpacity="0" />
              <stop offset="22%" stopColor="#3ee6ff" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#a6f5ff" stopOpacity="1" />
              <stop offset="78%" stopColor="#3ee6ff" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#00d8ff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="arenaCyanGlowV" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#00d8ff" stopOpacity="0" />
              <stop offset="22%" stopColor="#3ee6ff" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#a6f5ff" stopOpacity="1" />
              <stop offset="78%" stopColor="#3ee6ff" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#00d8ff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect
            x="7"
            y="7"
            width="386"
            height="386"
            rx="4"
            fill="none"
            stroke="#3e566e"
            strokeWidth="1.5"
            strokeOpacity="0.8"
          />
          <rect x="78" y="3.2" width="44" height="2.4" rx="1.2" fill="url(#arenaCyanGlowH)" opacity="0.88" />
          <rect x="278" y="3.2" width="44" height="2.4" rx="1.2" fill="url(#arenaCyanGlowH)" opacity="0.88" />
          <rect x="3.2" y="78" width="2.4" height="44" rx="1.2" fill="url(#arenaCyanGlowV)" opacity="0.88" />
          <rect x="394.4" y="78" width="2.4" height="44" rx="1.2" fill="url(#arenaCyanGlowV)" opacity="0.88" />
        </svg>
      )}

      {/* Subtle flush docking seam line bridging into TouchControls */}
      {dockedBottom && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-[#0b141f] z-20"
        />
      )}

      {/* Inner Dark-Slate Recessed Canvas Viewport (unobstructed square area) */}
      <div
        className="relative z-10 w-full aspect-square flex items-center justify-center overflow-hidden bg-[#141b23]"
        style={{
          borderRadius: `${innerRadius}px`,
          boxShadow:
            'inset 0 0 0 1px rgba(80, 128, 166, 0.45), inset 0 2px 10px rgba(0, 0, 0, 0.65)',
        }}
      >
        {children}
      </div>
    </div>
  );
};
