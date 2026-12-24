/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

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
 * Chamfered dark-steel tactical frame matching the battle reference panel
 * and the redesigned console dock:
 * - Octagonal beveled metallic armor chassis (or flat-bottom seamless unit when dockedBottom=true)
 * - Corner armor brackets with rivets & diagonal vent notches
 * - Mid-edge steel clamps on all 4 sides
 * - Soft glowing cyan energy strips recessed along the outer channels
 * - Zero overlap over the inner square Phaser canvas (all 4 shield rims stay clear)
 */
export const ArenaPanelFrame: React.FC<ArenaPanelFrameProps> = ({
  children,
  bezelPx = 14,
  dockedBottom = false,
  className = '',
  style,
}) => {
  const outerCut = Math.max(12, Math.round(bezelPx * 1.45));
  const innerRadius = Math.max(4, Math.round(bezelPx * 0.4));
  const bottomPad = dockedBottom ? Math.max(8, bezelPx - 2) : bezelPx;

  return (
    <div
      data-testid="arena-panel-frame"
      data-docked-bottom={dockedBottom ? 'true' : 'false'}
      className={`relative box-border select-none ${className}`}
      style={{
        paddingTop: `${bezelPx}px`,
        paddingRight: `${bezelPx}px`,
        paddingBottom: `${bottomPad}px`,
        paddingLeft: `${bezelPx}px`,
        clipPath: dockedBottom
          ? `polygon(${outerCut}px 0, calc(100% - ${outerCut}px) 0, 100% ${outerCut}px, 100% 100%, 0 100%, 0 ${outerCut}px)`
          : `polygon(${outerCut}px 0, calc(100% - ${outerCut}px) 0, 100% ${outerCut}px, 100% calc(100% - ${outerCut}px), calc(100% - ${outerCut}px) 100%, ${outerCut}px 100%, 0 calc(100% - ${outerCut}px), 0 ${outerCut}px)`,
        background: dockedBottom
          ? 'linear-gradient(180deg, #2b3a4b 0%, #1d2835 38%, #162230 78%, #122031 100%)'
          : 'linear-gradient(145deg, #2d3c4d 0%, #1d2835 38%, #151d27 68%, #253242 100%)',
        boxShadow: dockedBottom
          ? 'inset 0 1px 0 rgba(130, 175, 212, 0.38), inset 1px 0 0 rgba(105, 152, 190, 0.34), inset -1px 0 0 rgba(105, 152, 190, 0.34)'
          : 'inset 0 0 0 1px rgba(120, 165, 200, 0.35), 0 12px 32px rgba(0, 0, 0, 0.7)',
        ...style,
      }}
    >
      {/* Precision Beveled Armor Frame Overlay (non-interactive, pure GPU vector) */}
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

        {/* Outer metallic bevel perimeter line */}
        {dockedBottom ? (
          <polyline
            points="1.5,400 1.5,14 14,1.5 386,1.5 398.5,14 398.5,400"
            fill="none"
            stroke="#5c7894"
            strokeWidth="1.6"
            strokeOpacity="0.82"
          />
        ) : (
          <polygon
            points="14,1.5 386,1.5 398.5,14 398.5,386 386,398.5 14,398.5 1.5,386 1.5,14"
            fill="none"
            stroke="#5c7894"
            strokeWidth="1.6"
            strokeOpacity="0.82"
          />
        )}

        {/* Secondary recessed groove frame */}
        <rect
          x="7"
          y="7"
          width="386"
          height="386"
          rx="4"
          fill="none"
          stroke="#0d131a"
          strokeWidth="2.2"
        />
        <rect
          x="8.2"
          y="8.2"
          width="383.6"
          height="383.6"
          rx="3"
          fill="none"
          stroke="#3e566e"
          strokeWidth="0.9"
          strokeOpacity="0.7"
        />

        {/* Mid-edge steel clamps (Top, Bottom, Left, Right) */}
        <g fill="#2b3a4b" stroke="#5a7691" strokeWidth="1" strokeOpacity="0.75">
          {/* Top Clamp */}
          <polygon points="154,1 246,1 240,8.5 160,8.5" />
          {/* Bottom Clamp */}
          <polygon points="154,399 246,399 240,391.5 160,391.5" />
          {/* Left Clamp */}
          <polygon points="1,154 8.5,160 8.5,240 1,246" />
          {/* Right Clamp */}
          <polygon points="399,154 391.5,160 391.5,240 399,246" />
        </g>

        {/* Corner armored L-brackets */}
        <g fill="#2c3b4c" stroke="#607e9a" strokeWidth="1" strokeOpacity="0.8">
          <polygon points="13,1 66,1 58,8 17,8 8,17 8,58 1,66 1,13" />
          <polygon points="387,1 334,1 342,8 383,8 392,17 392,58 399,66 399,13" />
          {dockedBottom ? (
            <>
              <polygon points="1,399 66,399 58,392 17,392 8,383 8,342 1,334" />
              <polygon points="399,399 334,399 342,392 383,392 392,383 392,342 399,334" />
            </>
          ) : (
            <>
              <polygon points="13,399 66,399 58,392 17,392 8,383 8,342 1,334 1,387" />
              <polygon points="387,399 334,399 342,392 383,392 392,383 392,342 399,334 399,387" />
            </>
          )}
        </g>

        {/* Recessed rivets */}
        <g fill="#0e141b" stroke="#6d8ca8" strokeWidth="0.65" strokeOpacity="0.7">
          {/* Corner rivets */}
          <circle cx="22" cy="4.6" r="1.35" />
          <circle cx="4.6" cy="22" r="1.35" />
          <circle cx="378" cy="4.6" r="1.35" />
          <circle cx="395.4" cy="22" r="1.35" />
          <circle cx="22" cy="395.4" r="1.35" />
          <circle cx="4.6" cy="378" r="1.35" />
          <circle cx="378" cy="395.4" r="1.35" />
          <circle cx="395.4" cy="378" r="1.35" />
          {/* Clamp rivets */}
          <circle cx="164" cy="4.6" r="1.25" />
          <circle cx="236" cy="4.6" r="1.25" />
          <circle cx="164" cy="395.4" r="1.25" />
          <circle cx="236" cy="395.4" r="1.25" />
          <circle cx="4.6" cy="164" r="1.25" />
          <circle cx="4.6" cy="236" r="1.25" />
          <circle cx="395.4" cy="164" r="1.25" />
          <circle cx="395.4" cy="236" r="1.25" />
        </g>

        {/* Diagonal tactical vent stripes flanking top/bottom */}
        <g stroke="#0f161e" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85">
          <line x1="129" y1="2.5" x2="133" y2="6.8" />
          <line x1="134" y1="2.5" x2="138" y2="6.8" />
          <line x1="139" y1="2.5" x2="143" y2="6.8" />
          <line x1="257" y1="6.8" x2="261" y2="2.5" />
          <line x1="262" y1="6.8" x2="266" y2="2.5" />
          <line x1="267" y1="6.8" x2="271" y2="2.5" />
          <line x1="129" y1="397.5" x2="133" y2="393.2" />
          <line x1="134" y1="397.5" x2="138" y2="393.2" />
          <line x1="139" y1="397.5" x2="143" y2="393.2" />
          <line x1="257" y1="393.2" x2="261" y2="397.5" />
          <line x1="262" y1="393.2" x2="266" y2="397.5" />
          <line x1="267" y1="393.2" x2="271" y2="397.5" />
        </g>

        {/* Subtle Glowing Cyan Energy Accent Bars — Top & Bottom */}
        <rect x="78" y="3.2" width="44" height="2.4" rx="1.2" fill="url(#arenaCyanGlowH)" opacity="0.88" />
        <rect x="278" y="3.2" width="44" height="2.4" rx="1.2" fill="url(#arenaCyanGlowH)" opacity="0.88" />
        <rect x="78" y="394.4" width="44" height="2.4" rx="1.2" fill="url(#arenaCyanGlowH)" opacity="0.88" />
        <rect x="278" y="394.4" width="44" height="2.4" rx="1.2" fill="url(#arenaCyanGlowH)" opacity="0.88" />

        {/* Subtle Glowing Cyan Energy Accent Bars — Left & Right */}
        <rect x="3.2" y="78" width="2.4" height="44" rx="1.2" fill="url(#arenaCyanGlowV)" opacity="0.88" />
        <rect x="3.2" y="278" width="2.4" height="44" rx="1.2" fill="url(#arenaCyanGlowV)" opacity="0.88" />
        <rect x="394.4" y="78" width="2.4" height="44" rx="1.2" fill="url(#arenaCyanGlowV)" opacity="0.88" />
        <rect x="394.4" y="278" width="2.4" height="44" rx="1.2" fill="url(#arenaCyanGlowV)" opacity="0.88" />

        {/* Fine inner cyan corner L-accents */}
        <g fill="none" stroke="#47d8f5" strokeWidth="1.25" strokeOpacity="0.62" strokeLinecap="round">
          <polyline points="10.5,32 10.5,18 18,10.5 32,10.5" />
          <polyline points="389.5,32 389.5,18 382,10.5 368,10.5" />
          <polyline points="10.5,368 10.5,382 18,389.5 32,389.5" />
          <polyline points="389.5,368 389.5,382 382,389.5 368,389.5" />
        </g>

        {/* Flush docking seam accent bridging directly into TouchControls */}
        {dockedBottom && (
          <line
            x1="1"
            y1="399"
            x2="399"
            y2="399"
            stroke="#0b141f"
            strokeWidth="2"
          />
        )}
      </svg>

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
