/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Heart,
  Skull,
  Clock,
} from 'lucide-react';
import { VirtualJoystick } from './VirtualJoystick.tsx';
import type { GameCoreState, InputState } from '../core/types.ts';
import {
  ENEMY_CONFIG,
  MATCH_TIMER_CONFIG,
  formatCountdownMMSS,
  getMatchDurationSecondsForDifficulty,
  getStartingLivesForDifficultyAndMode,
} from '../core/constants.ts';
import { SessionManager } from '../core/sessionManager.ts';
import { useLanguage } from '../core/i18n.ts';

export type ActiveDirection = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | null;

export { VirtualJoystick } from './VirtualJoystick.tsx';

/**
 * Shared hook to suppress iOS/iPadOS long-press magnifier, Copy/Translate callout,
 * and drag&drop ghost overlays via non-passive native DOM touch listeners.
 */
function useNativeTouchLock(ref: React.RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const suppress = (ev: Event) => {
      ev.preventDefault();
      if (typeof window !== 'undefined') {
        try {
          window.getSelection()?.removeAllRanges();
        } catch {
          // Ignore
        }
      }
    };

    el.addEventListener('touchstart', suppress, { passive: false });
    el.addEventListener('touchmove', suppress, { passive: false });
    el.addEventListener('touchend', suppress, { passive: false });
    el.addEventListener('touchcancel', suppress, { passive: false });
    el.addEventListener('gesturestart', suppress, { passive: false });
    el.addEventListener('selectstart', suppress, { passive: false });

    return () => {
      el.removeEventListener('touchstart', suppress);
      el.removeEventListener('touchmove', suppress);
      el.removeEventListener('touchend', suppress);
      el.removeEventListener('touchcancel', suppress);
      el.removeEventListener('gesturestart', suppress);
      el.removeEventListener('selectstart', suppress);
    };
  }, [ref]);
}

export interface VirtualDPadProps {
  activeDirection: ActiveDirection;
  onDirectionChange: (dir: ActiveDirection) => void;
}

export const VirtualDPad: React.FC<VirtualDPadProps> = ({
  activeDirection,
  onDirectionChange,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const activeDirRef = useRef<ActiveDirection>(activeDirection);
  activeDirRef.current = activeDirection;
  useNativeTouchLock(wrapRef);

  return (
    <div
      ref={wrapRef}
      translate="no"
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{
        touchAction: 'none',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
      }}
      className="battle-touch-lock notranslate relative w-32 h-32 flex items-center justify-center select-none touch-none shrink-0"
    >
      {/* D-Pad Cross Background */}
      <div className="absolute w-11 h-32 bg-[#0d1c2e] rounded-lg border border-[#3a6080]/55 pointer-events-none" />
      <div className="absolute w-32 h-11 bg-[#0d1c2e] rounded-lg border border-[#3a6080]/55 pointer-events-none" />

      {/* Center Pivot Indicator */}
      <div className="absolute w-8 h-8 rounded-full bg-[#07111e] border border-[#FFB800]/55 pointer-events-none z-10 flex items-center justify-center shadow-inner">
        <div className="w-2.5 h-2.5 rounded-full bg-[#FFB800] shadow-sm" />
      </div>

      {/* UP */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
          onDirectionChange('UP');
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
          if (activeDirRef.current === 'UP') onDirectionChange(null);
        }}
        onPointerCancel={(e) => {
          e.preventDefault();
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
          if (activeDirRef.current === 'UP') onDirectionChange(null);
        }}
        className={`absolute top-0 w-11 h-11 rounded-t-lg flex items-center justify-center z-20 transition-all ${
          activeDirection === 'UP'
            ? 'bg-[#FFB800] text-[#050510] shadow-lg scale-95'
            : 'bg-[#0d1c2e] text-[#EAF4FF]'
        }`}
        aria-label="Di chuyển Lên"
      >
        <ArrowUp className="w-5 h-5 stroke-[2.6]" />
      </button>

      {/* DOWN */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
          onDirectionChange('DOWN');
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
          if (activeDirRef.current === 'DOWN') onDirectionChange(null);
        }}
        onPointerCancel={(e) => {
          e.preventDefault();
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
          if (activeDirRef.current === 'DOWN') onDirectionChange(null);
        }}
        className={`absolute bottom-0 w-11 h-11 rounded-b-lg flex items-center justify-center z-20 transition-all ${
          activeDirection === 'DOWN'
            ? 'bg-[#FFB800] text-[#050510] shadow-lg scale-95'
            : 'bg-[#0d1c2e] text-[#EAF4FF]'
        }`}
        aria-label="Di chuyển Xuống"
      >
        <ArrowDown className="w-5 h-5 stroke-[2.6]" />
      </button>

      {/* LEFT */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
          onDirectionChange('LEFT');
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
          if (activeDirRef.current === 'LEFT') onDirectionChange(null);
        }}
        onPointerCancel={(e) => {
          e.preventDefault();
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
          if (activeDirRef.current === 'LEFT') onDirectionChange(null);
        }}
        className={`absolute left-0 w-11 h-11 rounded-l-lg flex items-center justify-center z-20 transition-all ${
          activeDirection === 'LEFT'
            ? 'bg-[#FFB800] text-[#050510] shadow-lg scale-95'
            : 'bg-[#0d1c2e] text-[#EAF4FF]'
        }`}
        aria-label="Di chuyển Trái"
      >
        <ArrowLeft className="w-5 h-5 stroke-[2.6]" />
      </button>

      {/* RIGHT */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
          onDirectionChange('RIGHT');
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
          if (activeDirRef.current === 'RIGHT') onDirectionChange(null);
        }}
        onPointerCancel={(e) => {
          e.preventDefault();
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
          if (activeDirRef.current === 'RIGHT') onDirectionChange(null);
        }}
        className={`absolute right-0 w-11 h-11 rounded-r-lg flex items-center justify-center z-20 transition-all ${
          activeDirection === 'RIGHT'
            ? 'bg-[#FFB800] text-[#050510] shadow-lg scale-95'
            : 'bg-[#0d1c2e] text-[#EAF4FF]'
        }`}
        aria-label="Di chuyển Phải"
      >
        <ArrowRight className="w-5 h-5 stroke-[2.6]" />
      </button>
    </div>
  );
};

export interface VirtualShootButtonProps {
  isShooting: boolean;
  onShootChange: (shooting: boolean) => void;
  size?: number;
  haloSize?: number;
  showKeyboardHint?: boolean;
}

export const VirtualShootButton: React.FC<VirtualShootButtonProps> = ({
  isShooting,
  onShootChange,
  size = 84,
  haloSize,
  showKeyboardHint = false,
}) => {
  const { t } = useLanguage();
  const wrapRef = useRef<HTMLDivElement>(null);
  useNativeTouchLock(wrapRef);

  const isCompact = size < 70;
  const iconSize = isCompact ? 20 : size >= 90 ? 30 : 28;
  const outerRingSize = haloSize ?? Math.round(size * 1.24);

  // Active continuous shoot activity recorder
  useEffect(() => {
    if (!isShooting) return;
    SessionManager.getInstance().recordUserActivity();
    const interval = setInterval(() => {
      SessionManager.getInstance().recordUserActivity();
    }, 1000);
    return () => clearInterval(interval);
  }, [isShooting]);

  // Global pointerup fallback
  useEffect(() => {
    const handleGlobalPointerUp = () => {
      if (isShooting) {
        onShootChange(false);
      }
    };
    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerUp);
    };
  }, [isShooting, onShootChange]);

  return (
    <div
      ref={wrapRef}
      translate="no"
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{
        touchAction: 'none',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
      }}
      className="battle-touch-lock notranslate flex flex-col items-center gap-1 select-none touch-none shrink-0"
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: `${outerRingSize}px`, height: `${outerRingSize}px` }}
      >
        {/* Outer Segmented Targeting Halo Ring matching attached reference */}
        <svg
          viewBox="0 0 120 120"
          className="shoot-ring-spin absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="rgba(255, 62, 108, 0.28)"
            strokeWidth="2.5"
          />
          <path
            d="M22 24 A49 49 0 0 1 88 18"
            fill="none"
            stroke="rgba(255, 92, 128, 0.65)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="6 3"
          />
          <path
            d="M98 94 A49 49 0 0 1 36 103"
            fill="none"
            stroke="rgba(255, 92, 128, 0.6)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="6 3"
          />
          <circle
            cx="60"
            cy="60"
            r="46"
            fill="none"
            stroke={isShooting ? 'rgba(255, 190, 205, 0.8)' : 'rgba(255, 96, 132, 0.55)'}
            strokeWidth="1.5"
          />
        </svg>

        <button
          type="button"
          draggable={false}
          style={{
            width: `${size}px`,
            height: `${size}px`,
            touchAction: 'none',
            WebkitTouchCallout: 'none',
            WebkitUserSelect: 'none',
            background: isShooting
              ? 'radial-gradient(circle at 42% 35%, #ff6b91 0%, #f01d59 55%, #b50c3d 100%)'
              : 'radial-gradient(circle at 42% 35%, #ff4775 0%, #e11d55 58%, #9e0e3a 100%)',
            boxShadow: isShooting
              ? '0 0 30px rgba(255, 48, 96, 0.88), inset 0 0 14px rgba(255, 224, 232, 0.55)'
              : '0 0 24px rgba(255, 32, 86, 0.62), inset 0 2px 10px rgba(255, 180, 198, 0.35)',
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            if (typeof window !== 'undefined') {
              try { window.getSelection()?.removeAllRanges(); } catch {}
            }
            SessionManager.getInstance().recordUserActivity();
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
            onShootChange(true);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
            onShootChange(false);
          }}
          onPointerCancel={(e) => {
            e.preventDefault();
            try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
            onShootChange(false);
          }}
          className={`font-btn relative z-10 rounded-full flex flex-col items-center justify-center gap-0.5 text-white border-2 transition-transform duration-75 ${
            isShooting
              ? 'border-[#ffe4ec] scale-[0.93]'
              : 'border-[#ff9bb6]/85'
          }`}
          aria-label={t('Bắn đạn', 'Fire')}
        >
          <Crosshair
            style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
            className="stroke-[2.2] drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
          />
          <span
            className={`${
              isCompact ? 'text-[10px]' : 'text-[13px]'
            } font-black tracking-widest uppercase leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]`}
          >
            {t('BẮN', 'FIRE')}
          </span>
        </button>
      </div>
      {showKeyboardHint && !isCompact && (
        <span className="font-hud text-[11px] text-[#7ea1bf]">SPACE / J</span>
      )}
    </div>
  );
};

export interface BattleCenterHudStatsProps {
  gameState?: GameCoreState | null;
  difficulty?: 'DEFAULT' | 'EXTREME';
  localOnlineRole?: 'HOST' | 'GUEST' | null;
  hideMetricsRow?: boolean;
}

const EnemyTankHudIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    className={className}
    style={{ shapeRendering: 'crispEdges' }}
    aria-hidden="true"
  >
    <rect x="2" y="3" width="2" height="11" fill="#c28e34" />
    <rect x="12" y="3" width="2" height="11" fill="#c28e34" />
    <rect x="4" y="4" width="8" height="9" fill="#f3be4e" />
    <rect x="7" y="1" width="2" height="4" fill="#ffe699" />
    <rect x="6" y="6" width="4" height="5" fill="#704b14" />
  </svg>
);

export const BattleCenterHudStats: React.FC<BattleCenterHudStatsProps> = ({
  gameState,
  difficulty = 'DEFAULT',
  localOnlineRole = null,
  hideMetricsRow = false,
}) => {
  const { t } = useLanguage();
  const stageId = gameState?.currentStageId ?? 1;
  const stageName = gameState?.currentStageName || `${t('Màn', 'Stage')} ${stageId}`;
  const isTwoPlayer =
    gameState?.gameMode === 'TWO_PLAYERS_AI' ||
    gameState?.gameMode === 'TWO_PLAYERS_ONLINE';
  const isCoopOnline = gameState?.gameMode === 'TWO_PLAYERS_ONLINE';
  const isCoopAi = gameState?.gameMode === 'TWO_PLAYERS_AI';

  const p1Lives =
    gameState?.p1State.lives ??
    getStartingLivesForDifficultyAndMode(
      gameState?.difficulty ?? difficulty,
      gameState?.gameMode ?? 'SOLO'
    );
  const p2Lives = gameState?.p2State?.lives ?? 0;

  const totalEnemies = ENEMY_CONFIG.TOTAL_COUNT;
  const sumCounts = (counts?: { BASIC: number; FAST: number; POWER: number; ARMOR: number }) =>
    counts ? counts.BASIC + counts.FAST + counts.POWER + counts.ARMOR : 0;
  const enemiesKilled =
    isCoopOnline && localOnlineRole === 'GUEST'
      ? sumCounts(gameState?.p2Stats?.defeatedCounts)
      : gameState?.totalDefeatedEnemies ?? sumCounts(gameState?.p1Stats?.defeatedCounts);
  const remainingEnemies = Math.max(
    0,
    totalEnemies - (gameState?.totalDefeatedEnemies ?? 0)
  );

  const xpScore =
    isCoopOnline && localOnlineRole === 'GUEST'
      ? gameState?.p2Stats?.score ?? 0
      : gameState?.p1Stats?.score ?? gameState?.score ?? 0;

  const vsState = gameState?.vsState ?? null;
  const isVsP1P2 = gameState?.gameMode === 'VS_P1_P2' && Boolean(vsState);
  const isVs2v2 = gameState?.gameMode === 'VS_P1_AI_P2_AI' && Boolean(vsState);
  const isVsModeHud = isVsP1P2 || isVs2v2;

  const vsP1 = vsState?.combatants.find((c) => c.role === 'P1');
  const vsP2 = vsState?.combatants.find((c) => c.role === 'P2');
  const vsAi1 = vsState?.combatants.find((c) => c.role === 'AI_1');
  const vsAi2 = vsState?.combatants.find((c) => c.role === 'AI_2');

  const maxSec = Math.max(
    1,
    isVsModeHud
      ? 120
      : gameState?.matchDurationSeconds ??
          getMatchDurationSecondsForDifficulty(gameState?.difficulty ?? difficulty)
  );
  const remSec = isVsModeHud && vsState
    ? vsState.phase === 'SUDDEN_DEATH'
      ? vsState.suddenDeathElapsedSeconds
      : vsState.normalRemainingSeconds
    : typeof gameState?.remainingSeconds === 'number'
      ? gameState.remainingSeconds
      : maxSec;
  const isCrit = isVsModeHud && vsState
    ? vsState.phase === 'SUDDEN_DEATH' || vsState.normalRemainingSeconds <= 20
    : remSec <= MATCH_TIMER_CONFIG.CRITICAL_THRESHOLD_S;
  const isWarn = !isCrit && remSec <= MATCH_TIMER_CONFIG.WARNING_THRESHOLD_S;

  const progressPct = isVsModeHud && vsState?.phase === 'SUDDEN_DEATH'
    ? 100
    : Math.max(0, Math.min(100, (remSec / maxSec) * 100));

  return (
    <div
      data-testid="battle-center-hud"
      translate="no"
      className={`battle-touch-lock notranslate w-full rounded-xl bg-gradient-to-b from-[#132236]/95 to-[#0c1828]/95 border border-[#3a6182]/75 shadow-[inset_0_1px_0_rgba(160,210,255,0.12),0_4px_14px_rgba(0,0,0,0.45)] flex flex-col gap-1.5 ${
        hideMetricsRow
          ? 'max-w-[104px] sm:max-w-[160px] px-1.5 py-2'
          : 'max-w-[168px] sm:max-w-[230px] px-2 py-2'
      }`}
    >
      {/* Hidden stage name for test compatibility */}
      <span data-testid="battle-hud-stage-name" className="hidden">
        {stageName}
      </span>

      {/* Top Row: Cyan Clock + Bold White Time */}
      <div className="flex flex-col items-center gap-1">
        <span
          data-testid="battle-hud-timer"
          className={`font-hud inline-flex items-center gap-1 font-black tracking-wider tabular-nums leading-none ${
            hideMetricsRow ? 'text-xs sm:text-base' : 'text-sm sm:text-base'
          } ${
            isCrit
              ? 'text-[#ff6b8b] animate-pulse'
              : isWarn
                ? 'text-[#ffd064]'
                : 'text-[#f2f7fc]'
          }`}
        >
          <Clock
            className={`w-4 h-4 shrink-0 ${
              isCrit
                ? 'text-[#ff4d79]'
                : isWarn
                  ? 'text-[#FFB800]'
                  : 'text-[#39d5ff]'
            }`}
          />
          <span>{formatCountdownMMSS(remSec)}</span>
        </span>

        {/* Thin Glowing Remaining-Time Progress Bar */}
        <div className="relative w-full h-1.5 rounded-full bg-[#1a2c40] overflow-hidden border border-[#2c4a66]/50">
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-linear"
            style={{
              width: `${progressPct}%`,
              background: isCrit
                ? 'linear-gradient(90deg, #ff2e63 0%, #ff7597 100%)'
                : 'linear-gradient(90deg, #27b9f5 0%, #6cf3f0 78%, #ffd166 100%)',
              boxShadow: isCrit
                ? '0 0 8px rgba(255,46,99,0.75)'
                : '0 0 8px rgba(56,222,255,0.6)',
            }}
          />
          {progressPct > 2 && progressPct < 99 && (
            <span
              className="pointer-events-none absolute top-0 bottom-0 w-1 rounded-full bg-[#ffd670]"
              style={{ left: `calc(${progressPct}% - 2px)` }}
            />
          )}
        </div>
      </div>

      {/* Tactical Metrics Grid (hidden when rendered in the single-row strip beneath stage title on mobile) */}
      {!hideMetricsRow && (isVs2v2 && vsState ? (
        <div
          data-testid="battle-hud-vs-2v2"
          className="grid grid-cols-2 gap-1 font-hud text-xs leading-tight tabular-nums"
        >
          <div
            data-testid="battle-hud-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#3c1428]/80 border border-[#b03563]/75 min-w-0"
          >
            <span className="text-[#ff7ca3] font-black text-[10px]">P1</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-white whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsP1?.lives ?? 0) > 0 ? 'text-[#ff3f70] fill-[#ff3f70]' : 'text-neutral-600'}`} />
              <span>{vsP1?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-vs-p2-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#3a2a14]/80 border border-[#a87e35]/75 min-w-0"
          >
            <span className="text-[#ffd166] font-black text-[10px]">P2</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#ffd166] whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsP2?.lives ?? 0) > 0 ? 'text-[#FFB800] fill-[#FFB800]' : 'text-neutral-600'}`} />
              <span>{vsP2?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-vs-ai1-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#11273d]/85 border border-[#2d6694]/80 min-w-0"
          >
            <span className="text-[#5bd4ff] font-black text-[10px]">AI1</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#5bd4ff] whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsAi1?.lives ?? 0) > 0 ? 'text-[#00F0FF] fill-[#00F0FF]' : 'text-neutral-600'}`} />
              <span>{vsAi1?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-vs-ai2-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#0e2d33]/85 border border-[#227a82]/80 min-w-0"
          >
            <span className="text-[#9ee8ef] font-black text-[10px]">AI2</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#9ee8ef] whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsAi2?.lives ?? 0) > 0 ? 'text-[#9ee8ef] fill-[#9ee8ef]' : 'text-neutral-600'}`} />
              <span>{vsAi2?.lives ?? 0}</span>
            </span>
          </div>
        </div>
      ) : isVsP1P2 && vsState ? (
        <div
          data-testid="battle-hud-vs-1v1"
          className="grid grid-cols-2 gap-1 font-hud text-xs leading-tight tabular-nums"
        >
          <div
            data-testid="battle-hud-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#3c1428]/80 border border-[#b03563]/75 min-w-0"
          >
            <span className="text-[#ff7ca3] font-black text-[10px]">P1</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-white whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsP1?.lives ?? 0) > 0 ? 'text-[#ff3f70] fill-[#ff3f70]' : 'text-neutral-600'}`} />
              <span>{vsP1?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-vs-p2-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#3a2a14]/80 border border-[#a87e35]/75 min-w-0"
          >
            <span className="text-[#ffd166] font-black text-[10px]">P2</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#ffd166] whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsP2?.lives ?? 0) > 0 ? 'text-[#FFB800] fill-[#FFB800]' : 'text-neutral-600'}`} />
              <span>{vsP2?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-kills"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#11273d]/85 border border-[#2d6694]/80"
          >
            <Skull className="w-3.5 h-3.5 text-[#ff6b8b] shrink-0" />
            <span className="font-extrabold text-[#ff9bb6] whitespace-nowrap">{vsState.team1.totalKills}</span>
          </div>
          <div
            data-testid="battle-hud-vs-p2-kills"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#0e2d33]/85 border border-[#227a82]/80"
          >
            <Skull className="w-3.5 h-3.5 text-[#ffd166] shrink-0" />
            <span className="font-extrabold text-[#ffd166] whitespace-nowrap">{vsState.team2.totalKills}</span>
          </div>
        </div>
      ) : isCoopOnline ? (
        <div
          data-testid="battle-hud-coop-online"
          className="flex flex-col gap-1 font-hud text-[11px] leading-tight tabular-nums min-w-0 overflow-hidden"
        >
          <div
            data-testid="battle-hud-lives"
            className="grid grid-cols-2 gap-1 w-full min-w-0"
          >
            <div className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#3c1428]/85 border border-[#b03563]/80 min-w-0">
              <Heart className="w-2.5 h-2.5 text-[#ff3f70] fill-[#ff3f70] shrink-0" />
              <span className="font-extrabold text-[#ff85a7] text-[10px] tracking-tight whitespace-nowrap">P1:{p1Lives}</span>
            </div>
            <div className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#112e34]/85 border border-[#2d8a86]/80 min-w-0">
              <Heart className="w-2.5 h-2.5 text-[#2dd4bf] fill-[#2dd4bf] shrink-0" />
              <span className="font-extrabold text-[#5eead4] text-[10px] tracking-tight whitespace-nowrap">P2:{p2Lives}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1 w-full min-w-0">
            <div
              data-testid="battle-hud-enemies-remaining"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#3a2a14]/85 border border-[#a87e35]/80 min-w-0 overflow-hidden"
            >
              <EnemyTankHudIcon className="w-3 h-3 shrink-0" />
              <span className="font-extrabold text-[#f7c95d] whitespace-nowrap">{remainingEnemies}</span>
            </div>
            <div
              data-testid="battle-hud-kills"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#11273d]/85 border border-[#2d6694]/80 min-w-0 overflow-hidden"
            >
              <Skull className="w-3 h-3 text-[#6cc5f0] shrink-0" />
              <span className="font-extrabold text-[#7ad4ff] whitespace-nowrap">{enemiesKilled}</span>
            </div>
            <div
              data-testid="battle-hud-xp"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#0e2d33]/85 border border-[#227a82]/80 min-w-0 overflow-hidden"
            >
              <span className="font-black text-[#43d5d1] text-[9px] shrink-0">XP</span>
              <span className="font-extrabold text-[#43d5d1] whitespace-nowrap">{xpScore}</span>
            </div>
          </div>
        </div>
      ) : isCoopAi ? (
        <div
          data-testid="battle-hud-coop-ai"
          className="flex flex-col gap-1 font-hud text-[11px] leading-tight tabular-nums min-w-0 overflow-hidden"
        >
          <div
            data-testid="battle-hud-coop-ai-summary"
            className="grid grid-cols-2 gap-1 w-full min-w-0"
          >
            <div
              data-testid="battle-hud-lives"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#3c1428]/85 border border-[#b03563]/80 min-w-0"
            >
              <Heart className="w-2.5 h-2.5 text-[#ff3f70] fill-[#ff3f70] shrink-0" />
              <span className="font-extrabold text-[#ff85a7] text-[10px] tracking-tight whitespace-nowrap">P1:{p1Lives}</span>
            </div>
            <div className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#112e34]/85 border border-[#2d8a86]/80 min-w-0">
              <Heart className="w-2.5 h-2.5 text-[#2dd4bf] fill-[#2dd4bf] shrink-0" />
              <span className="font-extrabold text-[#5eead4] text-[10px] tracking-tight whitespace-nowrap">AI:{p2Lives}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1 w-full min-w-0">
            <div
              data-testid="battle-hud-enemies-remaining"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#3a2a14]/85 border border-[#a87e35]/80 min-w-0 overflow-hidden"
            >
              <EnemyTankHudIcon className="w-3 h-3 shrink-0" />
              <span className="font-extrabold text-[#f7c95d] whitespace-nowrap">{remainingEnemies}</span>
            </div>
            <div
              data-testid="battle-hud-kills"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#11273d]/85 border border-[#2d6694]/80 min-w-0 overflow-hidden"
            >
              <Skull className="w-3 h-3 text-[#6cc5f0] shrink-0" />
              <span className="font-extrabold text-[#7ad4ff] whitespace-nowrap">{enemiesKilled}</span>
            </div>
            <div
              data-testid="battle-hud-xp"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#0e2d33]/85 border border-[#227a82]/80 min-w-0 overflow-hidden"
            >
              <span className="font-black text-[#43d5d1] text-[9px] shrink-0">XP</span>
              <span className="font-extrabold text-[#43d5d1] whitespace-nowrap">{xpScore}</span>
            </div>
          </div>
        </div>
      ) : (
        /* Solo / Standard 2×2 tinted tiles matching reference screenshot */
        <div className="grid grid-cols-2 gap-1.5 font-hud text-xs sm:text-sm leading-tight tabular-nums">
          {/* Lives */}
          <div
            data-testid="battle-hud-lives"
            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-md bg-[#3c1428]/85 border border-[#b03563]/80"
          >
            <Heart className="w-3.5 h-3.5 text-[#ff3b6b] fill-[#ff3b6b] shrink-0" />
            <span className="font-black text-white text-right whitespace-nowrap">
              {isTwoPlayer ? `${p1Lives}/${p2Lives}` : `×${p1Lives}`}
            </span>
          </div>

          {/* Remaining Enemies */}
          <div
            data-testid="battle-hud-enemies-remaining"
            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-md bg-[#3a2a14]/85 border border-[#a87e35]/80"
          >
            <EnemyTankHudIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="font-black text-[#f5c451] text-right whitespace-nowrap">
              {remainingEnemies}
            </span>
          </div>

          {/* Kills */}
          <div
            data-testid="battle-hud-kills"
            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-md bg-[#11273d]/85 border border-[#2d6694]/80"
          >
            <Skull className="w-3.5 h-3.5 text-[#6fc6f0] shrink-0" />
            <span className="font-black text-[#6fd0ff] text-right whitespace-nowrap">
              {enemiesKilled}
            </span>
          </div>

          {/* XP */}
          <div
            data-testid="battle-hud-xp"
            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-md bg-[#0e2d33]/85 border border-[#227a82]/80"
          >
            <span className="font-black text-[#3dd1cd] text-[11px] sm:text-xs shrink-0">XP</span>
            <span className="font-black text-[#3dd1cd] text-right whitespace-nowrap">
              {xpScore}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

export interface TouchControlsProps {
  onInputChange: (input: Partial<InputState>) => void;
  onPauseClick: () => void;
  isPaused: boolean;
  controlType?: 'joystick' | 'dpad';
  disablePause?: boolean;
  gameState?: GameCoreState | null;
  difficulty?: 'DEFAULT' | 'EXTREME';
  localOnlineRole?: 'HOST' | 'GUEST' | null;
  showKeyboardHint?: boolean;
  /** When true, joins flush under ArenaPanelFrame as one continuous armored console chassis. */
  dockedTop?: boolean;
  /** When true, displays only timer/progress in center dock so metrics live directly under the stage title on mobile. */
  hideMetricsRow?: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onInputChange,
  onPauseClick,
  isPaused,
  controlType = 'joystick',
  disablePause = false,
  gameState,
  difficulty = 'DEFAULT',
  localOnlineRole = null,
  showKeyboardHint = false,
  dockedTop = false,
  hideMetricsRow = false,
}) => {
  const { t } = useLanguage();
  const [activeDirection, setActiveDirection] = useState<ActiveDirection>(null);
  const [isShooting, setIsShooting] = useState<boolean>(false);

  const activeDirRef = useRef<ActiveDirection>(null);
  const isShootingRef = useRef<boolean>(false);

  // Release all inputs when paused or window blurs
  useEffect(() => {
    if (isPaused) {
      activeDirRef.current = null;
      isShootingRef.current = false;
      setActiveDirection(null);
      setIsShooting(false);
      onInputChange({ up: false, down: false, left: false, right: false, shoot: false });
    }
  }, [isPaused, onInputChange]);

  useEffect(() => {
    const handleBlur = () => {
      activeDirRef.current = null;
      isShootingRef.current = false;
      setActiveDirection(null);
      setIsShooting(false);
      onInputChange({ up: false, down: false, left: false, right: false, shoot: false });
    };
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [onInputChange]);

  const handleDirectionChange = useCallback(
    (dir: ActiveDirection) => {
      activeDirRef.current = dir;
      setActiveDirection(dir);
      onInputChange({
        up: dir === 'UP',
        down: dir === 'DOWN',
        left: dir === 'LEFT',
        right: dir === 'RIGHT',
      });
    },
    [onInputChange]
  );

  const handleShootChange = useCallback(
    (shooting: boolean) => {
      isShootingRef.current = shooting;
      setIsShooting(shooting);
      onInputChange({ shoot: shooting });
    },
    [onInputChange]
  );

  return (
    <div
      translate="no"
      draggable={false}
      data-docked-top={dockedTop ? 'true' : 'false'}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        ...(dockedTop
          ? {
              clipPath:
                'polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px))',
            }
          : {}),
      }}
      className={`battle-touch-lock notranslate relative w-full bg-gradient-to-b select-none overflow-hidden px-2 sm:px-5 pt-5 pb-3.5 ${
        dockedTop
          ? 'from-[#162738] via-[#0d1927] to-[#07101b] border-0 shadow-[inset_0_1px_0_rgba(120,210,255,0.22),inset_0_-2px_12px_rgba(0,0,0,0.6)]'
          : 'rounded-2xl border-2 border-[#4d6f8e]/85 from-[#152536] via-[#0c1826] to-[#07101b] shadow-[inset_0_1px_0_rgba(160,220,255,0.22),0_12px_30px_rgba(0,0,0,0.72)]'
      }`}
    >
      {/* Tactical Armored Blueprint Grid + Steel Side Backing */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(rgba(72,152,204,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(72,152,204,0.16) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5 z-0 bg-gradient-to-b from-[#3b5770]/75 to-transparent"
      />
      {/* Corner Metallic Rivets */}
      <span aria-hidden="true" className="tactical-rivet pointer-events-none absolute top-2 left-2.5 z-20" />
      <span aria-hidden="true" className="tactical-rivet pointer-events-none absolute bottom-2 left-2.5 z-20" />
      <span aria-hidden="true" className="tactical-rivet pointer-events-none absolute bottom-2 right-2.5 z-20" />
      {/* Cyan Lower Accent Segments matching /panel/*.png */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[1px] left-7 right-7 h-[2px] z-20 bg-gradient-to-r from-transparent via-[#3ee6ff]/60 to-transparent"
      />

      {/* Top Tactical Bevel Bracket Trim */}
      <svg
        viewBox="0 0 400 18"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[18px] w-full z-10 opacity-95"
        aria-hidden="true"
      >
        <path
          d="M0 2 L116 2 L128 11 L272 11 L284 2 L400 2"
          fill="none"
          stroke={dockedTop ? 'rgba(98, 184, 232, 0.85)' : 'rgba(86, 174, 224, 0.72)'}
          strokeWidth={dockedTop ? '2.2' : '1.8'}
        />
        <path d="M12 2 L32 10 L96 10 L106 2 Z" fill="rgba(52, 82, 108, 0.55)" />
        <path d="M122 3 L134 14 L148 14 L140 5 Z" fill="rgba(76, 168, 218, 0.55)" />
        <path d="M278 3 L266 14 L252 14 L260 5 Z" fill="rgba(76, 168, 218, 0.55)" />
        <path d="M148 13 L252 13" stroke="rgba(62, 230, 255, 0.72)" strokeWidth="1.6" />
      </svg>

      {/* Bottom Chamfered Steel Perimeter Line + Corner Gusset Plates */}
      {dockedTop && (
        <svg
          viewBox="0 0 400 140"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
          aria-hidden="true"
        >
          <polygon points="0,118 22,140 0,140" fill="rgba(62, 92, 118, 0.72)" />
          <polygon points="400,118 378,140 400,140" fill="rgba(62, 92, 118, 0.72)" />
          <polyline
            points="1,0 1,126 14,139 386,139 399,126 399,0"
            fill="none"
            stroke="#5d84a6"
            strokeWidth="2"
            strokeOpacity="0.82"
          />
          <line x1="18" y1="138" x2="72" y2="138" stroke="#3ee6ff" strokeWidth="1.8" strokeOpacity="0.65" />
          <line x1="328" y1="138" x2="382" y2="138" stroke="#3ee6ff" strokeWidth="1.8" strokeOpacity="0.65" />
        </svg>
      )}

      {/* Top-Right Compact Chamfered (Bo Chéo) Tactical Pause Corner Button */}
      {!disablePause && (
        <button
          type="button"
          data-testid="battle-center-pause-btn"
          onClick={onPauseClick}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 11px 100%, 0 calc(100% - 11px))',
          }}
          className={`group absolute top-0 right-0 z-30 w-10 h-8 flex items-center justify-center pl-1 pb-0.5 bg-gradient-to-bl from-[#1b4666] via-[#102b40] to-[#091826] hover:from-[#225880] hover:to-[#0d2336] shadow-[0_0_12px_rgba(56,208,255,0.26)] active:scale-95 transition-all cursor-pointer ${
            dockedTop ? 'rounded-tr-none' : 'rounded-tr-2xl'
          }`}
          aria-label={t('Tạm dừng', 'Pause')}
        >
          {/* Crisp Cyan Chamfered Border Accent */}
          <svg
            viewBox="0 0 40 32"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <polyline
              points="1,0 1,21 11,31 40,31"
              fill="none"
              stroke="rgba(86, 200, 245, 0.85)"
              strokeWidth="1.4"
            />
          </svg>
          <span className="relative z-10 flex items-center justify-center gap-1" aria-hidden="true">
            <span className="w-1 h-2.5 rounded-[1px] bg-[#9ae8ff] shadow-[0_0_6px_rgba(120,232,255,0.9)]" />
            <span className="w-1 h-2.5 rounded-[1px] bg-[#9ae8ff] shadow-[0_0_6px_rgba(120,232,255,0.9)]" />
          </span>
        </button>
      )}

      {/* Main 3-Column Console Layout */}
      <div className="relative z-10 w-full flex items-center justify-between gap-1.5 sm:gap-4 mt-1">
        {/* Left: Glowing Radar Joystick */}
        <div className="flex items-center justify-start shrink-0">
          {controlType === 'joystick' ? (
            <VirtualJoystick
              activeDirection={activeDirection}
              onDirectionChange={handleDirectionChange}
              size={112}
              knobSize={44}
              deadZone={12}
              disabled={isPaused}
            />
          ) : (
            <VirtualDPad
              activeDirection={activeDirection}
              onDirectionChange={handleDirectionChange}
            />
          )}
        </div>

        {/* Center: Battle Stats Console Card */}
        <div className="flex-1 flex items-center justify-center min-w-0">
          <BattleCenterHudStats
            gameState={gameState}
            difficulty={difficulty}
            localOnlineRole={localOnlineRole}
            hideMetricsRow={hideMetricsRow}
          />
        </div>

        {/* Right: Glowing Crimson Shoot Button (outer halo matched to 112px joystick) */}
        <div className="flex items-center justify-end shrink-0">
          <VirtualShootButton
            isShooting={isShooting}
            onShootChange={handleShootChange}
            size={96}
            haloSize={112}
            showKeyboardHint={showKeyboardHint}
          />
        </div>
      </div>
    </div>
  );
};
