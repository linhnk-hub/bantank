/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { FRAME_9SLICE_ASSET, useResponsivePanelAsset } from '../core/responsivePanel.ts';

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
 * Reusable armored popup/notification frame.
 * - Uses crisp fixed-corner 9-slice sprite (`v2_frame_9slice.webp`, 604×700) extracted from
 *   `frame_7251ac02.png` on desktop (`>= 640px`) so modal corners stay sharp at fixed scale.
 * - Uses aspect-matched mobile frame artwork on compact screens (`< 640px`).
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
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : false
  );

  useEffect(() => {
    const syncBreakpoint = () => {
      setIsDesktop(window.innerWidth >= 640);
    };
    syncBreakpoint();
    window.addEventListener('resize', syncBreakpoint);
    return () => window.removeEventListener('resize', syncBreakpoint);
  }, []);

  const isNineSliceFailed = Boolean(failedSrcs[FRAME_9SLICE_ASSET]);
  const useNineSlice = isDesktop && !isNineSliceFailed;
  const isImageFailed = useNineSlice ? false : Boolean(failedSrcs[panelAsset.src]);

  // Add subtle inner cushion beyond the steel rail inset so text never crowds painted bevels.
  const padX = Math.max(4.5, panelAsset.insetXPercent + (compact ? 0.5 : 1.0));
  const padY = Math.max(4.5, panelAsset.insetYPercent + (compact ? 0.5 : 1.0));

  return (
    <div
      ref={containerRef}
      data-modal-panel-asset={panelAsset.id}
      className={`relative isolate flex flex-col min-h-0 overflow-hidden bg-transparent ${
        isImageFailed
          ? `border-2 rounded-lg shadow-2xl ${TONE_FALLBACK_BORDER[tone]}`
          : `rounded-sm ${TONE_SHADOW_CLASSES[tone]}`
      } ${className}`}
    >
      {/* Subtle dark blueprint chamber background clipped cleanly inside the steel rails */}
      <div
        aria-hidden="true"
        style={
          isImageFailed
            ? undefined
            : {
                clipPath:
                  'polygon(16px 6px, calc(100% - 16px) 6px, calc(100% - 6px) 16px, calc(100% - 6px) calc(100% - 16px), calc(100% - 16px) calc(100% - 6px), 16px calc(100% - 6px), 6px calc(100% - 16px), 6px 16px)',
              }
        }
        className="pointer-events-none absolute inset-0 z-0 tactical-blueprint-bg"
      />

      <div
        className={`relative z-10 flex-1 min-h-0 flex flex-col ${innerClassName}`}
        style={
          isImageFailed
            ? undefined
            : useNineSlice
              ? {
                  paddingTop: compact ? '22px' : '26px',
                  paddingBottom: compact ? '22px' : '26px',
                  paddingLeft: compact ? '24px' : '28px',
                  paddingRight: compact ? '24px' : '28px',
                }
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

      {/* Top Overlay: Fixed-Corner 9-Slice on Desktop, Aspect-Matched Mobile Panel on Mobile */}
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
            className="pointer-events-none select-none absolute inset-0 z-40"
            style={{
              borderStyle: 'solid',
              borderWidth: 0,
              borderImageSource: `url(${FRAME_9SLICE_ASSET})`,
              borderImageSlice: '318 270 318 270',
              borderImageWidth: '118px 100px 118px 100px',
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
            className="pointer-events-none select-none absolute inset-0 z-40 w-full h-full object-fill"
          />
        )
      )}
    </div>
  );
};
