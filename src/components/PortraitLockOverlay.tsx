/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { useLanguage } from '../core/i18n.ts';

export interface PortraitLockOverlayProps {
  /** True when a phone or tablet is physically rotated into landscape orientation. */
  isActive: boolean;
  /** True when the user is on a touch mobile/tablet device (non-desktop). */
  isTouchDevice: boolean;
}

/**
 * Locks mobile & tablet devices to portrait orientation:
 * 1) Requests native Screen Orientation API lock ('portrait') where supported (Android Chrome / PWA).
 * 2) Renders a fullscreen blocking overlay on iOS/iPadOS/browsers that ignore OS orientation locks,
 *    requiring the player to rotate the device back upright before continuing.
 */
export const PortraitLockOverlay: React.FC<PortraitLockOverlayProps> = ({
  isActive,
  isTouchDevice,
}) => {
  const { t } = useLanguage();

  useEffect(() => {
    if (!isTouchDevice || typeof window === 'undefined') return;
    const orientation = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
      | undefined;
    if (orientation && typeof orientation.lock === 'function') {
      orientation.lock('portrait').catch(() => {
        // Browsers outside fullscreen/PWA reject orientation.lock(); the overlay enforces portrait visually.
      });
    }
  }, [isTouchDevice, isActive]);

  if (!isActive || !isTouchDevice) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Vui lòng xoay dọc màn hình', 'Please rotate to portrait')}
      data-testid="portrait-lock-overlay"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="battle-touch-lock fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-[#050510] px-6 text-center text-[#EAF4FF] select-none touch-none"
    >
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_75%_65%_at_50%_40%,rgba(0,240,255,0.12),rgba(5,5,16,0))]" />

      <div className="relative z-10 flex max-w-sm flex-col items-center gap-5">
        <div className="portrait-lock-icon-wrap flex h-24 w-24 items-center justify-center rounded-2xl border border-[#00F0FF]/45 bg-[#0b1626]/90 shadow-[0_0_28px_rgba(0,240,255,0.2)]">
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="h-14 w-14 text-[#FFB800]"
            aria-hidden="true"
          >
            <rect
              x="18"
              y="8"
              width="28"
              height="48"
              rx="5"
              stroke="currentColor"
              strokeWidth="3.2"
              fill="rgba(255,184,0,0.08)"
            />
            <line
              x1="28"
              y1="14"
              x2="36"
              y2="14"
              stroke="#00F0FF"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="32" cy="49" r="2.2" fill="#00F0FF" />
            <path
              d="M11 26C11 19 15 13 21 10"
              stroke="#00F0FF"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d="M53 38C53 45 49 51 43 54"
              stroke="#00F0FF"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>
        </div>

        <div className="flex flex-col items-center gap-2">
          <h2 className="font-btn text-xl font-black tracking-wide text-[#FFB800]">
            {t('Vui lòng xoay dọc màn hình', 'Rotate to Portrait Mode')}
          </h2>
          <p className="text-sm leading-relaxed text-[#EAF4FF]/80">
            {t(
              'Trò chơi được khóa ở chế độ màn hình dọc trên điện thoại và máy tính bảng. Hãy xoay thiết bị thẳng đứng lại để tiếp tục chơi.',
              'The game is locked to portrait orientation on phones and tablets. Please rotate your device upright to continue playing.'
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
