/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { useResponsivePanelAsset } from '../core/responsivePanel.ts';

export type TacticalModalTone = 'default' | 'amber' | 'cyan' | 'emerald' | 'danger';

export interface TacticalModalPanelProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  tone?: TacticalModalTone;
  /** Optional override for extra inner padding beyond the painted frame rail inset. */
  compact?: boolean;
}

const TONE_SHADOW_CLASSES: Record<TacticalModalTone, string> = {
  default: 'drop-shadow-[0_18px_40px_rgba(0,0,0,0.88)]',
  amber: 'drop-shadow-[0_18px_40px_rgba(0,0,0,0.88)] drop-shadow-[0_0_24px_rgba(255,184,0,0.16)]',
  cyan: 'drop-shadow-[0_18px_40px_rgba(0,0,0,0.88)] drop-shadow-[0_0_24px_rgba(0,224,255,0.18)]',
  emerald: 'drop-shadow-[0_18px_40px_rgba(0,0,0,0.88)] drop-shadow-[0_0_24px_rgba(52,211,153,0.18)]',
  danger: 'drop-shadow-[0_18px_40px_rgba(0,0,0,0.88)] drop-shadow-[0_0_26px_rgba(255,0,85,0.22)]',
};

const TONE_FALLBACK_BORDER: Record<TacticalModalTone, string> = {
  default: 'border-[#5a7590]',
  amber: 'border-[#FFB800]/75',
  cyan: 'border-[#00F0FF]/65',
  emerald: 'border-emerald-400/70',
  danger: 'border-[#FF0055]/80',
};

/**
 * Reusable armored popup/notification frame backed by aspect-matched transparent-center
 * panel artwork from `public/panel/` (`1-1`, `4-3`, `16-9`).
 * The border frame renders as a non-interactive top overlay above dialog content.
 */
export const TacticalModalPanel: React.FC<TacticalModalPanelProps> = ({
  children,
  className = '',
  innerClassName = '',
  tone = 'default',
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelAsset = useResponsivePanelAsset(containerRef);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const isImageFailed = Boolean(failedSrcs[panelAsset.src]);

  // Add subtle inner cushion beyond the steel rail inset so text never crowds painted bevels.
  const padX = Math.max(4.5, panelAsset.insetXPercent + (compact ? 0.5 : 1.0));
  const padY = Math.max(4.5, panelAsset.insetYPercent + (compact ? 0.5 : 1.0));

  return (
    <div
      ref={containerRef}
      data-modal-panel-asset={panelAsset.id}
      className={`relative flex flex-col min-h-0 overflow-hidden bg-[#0c141d] ${
        isImageFailed
          ? `border-2 rounded-lg shadow-2xl ${TONE_FALLBACK_BORDER[tone]}`
          : `rounded-sm ${TONE_SHADOW_CLASSES[tone]}`
      } ${className}`}
    >
      {/* Subtle dark blueprint chamber background visible through the panel's transparent center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 tactical-blueprint-bg"
      />

      <div
        className={`relative z-10 flex-1 min-h-0 flex flex-col ${innerClassName}`}
        style={
          isImageFailed
            ? undefined
            : {
                paddingTop: `${padY}%`,
                paddingBottom: `${padY}%`,
                paddingLeft: `${padX}%`,
                paddingRight: `${padX}%`,
              }
        }
      >
        {children}
      </div>

      {/* Top Overlay: Armored Panel Border (`public/panel/panel_*.png`) */}
      {!isImageFailed && (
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
          className="pointer-events-none select-none absolute inset-0 z-20 w-full h-full object-fill"
        />
      )}
    </div>
  );
};
