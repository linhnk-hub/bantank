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
import { CONTROL_DECK_ASSET } from '../core/responsivePanel.ts';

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
      <div className="absolute w-11 h-32 bg-[#0c1724] rounded-lg border border-[#4c6c88]/60 pointer-events-none" />
      <div className="absolute w-32 h-11 bg-[#0c1724] rounded-lg border border-[#4c6c88]/60 pointer-events-none" />

      {/* Center Pivot Indicator */}
      <div className="absolute w-8 h-8 rounded-full bg-[#07111c] border border-[#38d9ff]/50 pointer-events-none z-10 flex items-center justify-center shadow-inner">
        <div className="w-2.5 h-2.5 rounded-full bg-[#38d9ff] shadow-[0_0_6px_rgba(56,217,255,0.6)]" />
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
            ? 'bg-[#38d9ff] text-[#05121d] shadow-[0_0_12px_rgba(56,217,255,0.6)] scale-95'
            : 'bg-[#0c1724] text-[#d6e8f7]'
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
            ? 'bg-[#38d9ff] text-[#05121d] shadow-[0_0_12px_rgba(56,217,255,0.6)] scale-95'
            : 'bg-[#0c1724] text-[#d6e8f7]'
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
            ? 'bg-[#38d9ff] text-[#05121d] shadow-[0_0_12px_rgba(56,217,255,0.6)] scale-95'
            : 'bg-[#0c1724] text-[#d6e8f7]'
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
            ? 'bg-[#38d9ff] text-[#05121d] shadow-[0_0_12px_rgba(56,217,255,0.6)] scale-95'
            : 'bg-[#0c1724] text-[#d6e8f7]'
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
        {/* Outer Amber Targeting Halo Ring matching right v2 frame LED & primary button */}
        <svg
          viewBox="0 0 120 120"
          className="shoot-ring-spin absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="55"
            fill="none"
            stroke={isShooting ? 'rgba(255, 168, 56, 0.36)' : 'rgba(255, 148, 36, 0.2)'}
            strokeWidth="2"
          />
          <path
            d="M22 24 A49 49 0 0 1 88 18"
            fill="none"
            stroke={isShooting ? 'rgba(255, 204, 112, 0.9)' : 'rgba(255, 152, 38, 0.65)'}
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeDasharray="8 4"
          />
          <path
            d="M98 94 A49 49 0 0 1 36 103"
            fill="none"
            stroke={isShooting ? 'rgba(255, 204, 112, 0.88)' : 'rgba(255, 152, 38, 0.6)'}
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeDasharray="8 4"
          />
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke={isShooting ? 'rgba(255, 218, 148, 0.72)' : 'rgba(130, 150, 170, 0.42)'}
            strokeWidth="1.2"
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
              ? 'radial-gradient(circle at 42% 32%, #ffc15a 0%, #f07b0e 52%, #a83c00 100%)'
              : 'radial-gradient(circle at 42% 32%, #ffa834 0%, #df6608 58%, #963400 100%)',
            boxShadow: isShooting
              ? '0 0 24px rgba(255, 148, 32, 0.78), inset 0 2px 10px rgba(255, 236, 190, 0.55)'
              : '0 0 16px rgba(255, 136, 24, 0.42), inset 0 2px 8px rgba(255, 224, 156, 0.34)',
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
              ? 'border-[#fff0c8] scale-[0.93]'
              : 'border-[#ffcf80]/85'
          }`}
          aria-label={t('Bắn đạn', 'Fire')}
        >
          <Crosshair
            style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
            className="stroke-[2.2] drop-shadow-[0_1px_4px_rgba(48,18,0,0.6)]"
          />
          <span
            className={`${
              isCompact ? 'text-[10px]' : 'text-[13px]'
            } font-black tracking-widest uppercase leading-none drop-shadow-[0_1px_3px_rgba(48,18,0,0.65)]`}
          >
            {t('BẮN', 'FIRE')}
          </span>
        </button>
      </div>
      {showKeyboardHint && !isCompact && (
        <span className="font-hud text-[11px] text-[#8ba6be]">SPACE / J</span>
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
      className="battle-touch-lock notranslate w-full flex flex-col items-center justify-center gap-2.5"
    >
      {/* Hidden stage name for test compatibility */}
      <span data-testid="battle-hud-stage-name" className="hidden">
        {stageName}
      </span>

      {/* Graphic Machined Armored Timer Bezel (mounted flush at the arena/deck junction) */}
      <div className="relative w-[114px] sm:w-[142px] h-[36px] sm:h-[40px] flex flex-col items-center justify-center px-3 pt-0.5 pb-1.5 select-none">
        <svg
          viewBox="0 0 144 42"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="timerBezelSteel" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#4c5f72" />
              <stop offset="32%" stopColor="#2a3948" />
              <stop offset="100%" stopColor="#16212c" />
            </linearGradient>
            <linearGradient id="timerInnerChamber" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#09131d" />
              <stop offset="100%" stopColor="#0e1a27" />
            </linearGradient>
          </defs>
          {/* Outer chamfered trapezoid housing locked to top seam */}
          <polygon
            points="0,0 144,0 144,10 128,40 16,40 0,10"
            fill="url(#timerBezelSteel)"
            stroke="#5c768e"
            strokeWidth="1.2"
            strokeOpacity="0.85"
          />
          {/* Inner dark recessed readout screen */}
          <polygon
            points="7,3 137,3 137,10 124,35 20,35 7,10"
            fill="url(#timerInnerChamber)"
            stroke="#2c4154"
            strokeWidth="1"
          />
          {/* Left Cyan & Right Amber micro LED accents echoing v2 frame */}
          <line x1="16" y1="38" x2="48" y2="38" stroke="#38d9ff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
          <line x1="96" y1="38" x2="128" y2="38" stroke="#ff9429" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
          {/* Tiny corner hex rivets */}
          <circle cx="9" cy="7" r="1.4" fill="#7c96ae" opacity="0.85" />
          <circle cx="135" cy="7" r="1.4" fill="#7c96ae" opacity="0.85" />
        </svg>

        <span
          data-testid="battle-hud-timer"
          className={`relative z-10 font-hud inline-flex items-center gap-1 font-black tracking-wider tabular-nums leading-none text-[13px] sm:text-[15px] ${
            isCrit
              ? 'text-[#ff7866] animate-pulse'
              : isWarn
                ? 'text-[#ffc95c]'
                : 'text-[#f0f6fc]'
          }`}
        >
          <Clock
            className={`w-3.5 h-3.5 shrink-0 ${
              isCrit
                ? 'text-[#ff5d47]'
                : isWarn
                  ? 'text-[#ff9f2e]'
                  : 'text-[#38d9ff]'
            }`}
          />
          <span>{formatCountdownMMSS(remSec)}</span>
        </span>

        {/* Compact Cyan-to-Amber Remaining-Time Progress Bar */}
        <div className="relative z-10 mt-1 w-[80%] h-[4px] rounded-full bg-[#152232] overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-linear"
            style={{
              width: `${progressPct}%`,
              background: isCrit
                ? 'linear-gradient(90deg, #ff3d2e 0%, #ff8c42 100%)'
                : 'linear-gradient(90deg, #38d9ff 0%, #58b8e0 58%, #ff9429 100%)',
            }}
          />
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
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#111d2a]/85 border border-[#7d3b52]/50 min-w-0"
          >
            <span className="text-[#ff85a8] font-black text-[10px]">P1</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-white whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsP1?.lives ?? 0) > 0 ? 'text-[#ff4f7a] fill-[#ff4f7a]' : 'text-neutral-600'}`} />
              <span>{vsP1?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-vs-p2-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#111d2a]/85 border border-[#7d5e2b]/50 min-w-0"
          >
            <span className="text-[#ffc95c] font-black text-[10px]">P2</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#ffd166] whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsP2?.lives ?? 0) > 0 ? 'text-[#ff9f2e] fill-[#ff9f2e]' : 'text-neutral-600'}`} />
              <span>{vsP2?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-vs-ai1-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#111d2a]/85 border border-[#2d627d]/55 min-w-0"
          >
            <span className="text-[#5cd6ff] font-black text-[10px]">AI1</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#5cd6ff] whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsAi1?.lives ?? 0) > 0 ? 'text-[#38d9ff] fill-[#38d9ff]' : 'text-neutral-600'}`} />
              <span>{vsAi1?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-vs-ai2-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#111d2a]/85 border border-[#2b6870]/55 min-w-0"
          >
            <span className="text-[#9ee8ef] font-black text-[10px]">AI2</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#9ee8ef] whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsAi2?.lives ?? 0) > 0 ? 'text-[#7ce0e8] fill-[#7ce0e8]' : 'text-neutral-600'}`} />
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
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#111d2a]/85 border border-[#7d3b52]/50 min-w-0"
          >
            <span className="text-[#ff85a8] font-black text-[10px]">P1</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-white whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsP1?.lives ?? 0) > 0 ? 'text-[#ff4f7a] fill-[#ff4f7a]' : 'text-neutral-600'}`} />
              <span>{vsP1?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-vs-p2-lives"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#111d2a]/85 border border-[#7d5e2b]/50 min-w-0"
          >
            <span className="text-[#ffc95c] font-black text-[10px]">P2</span>
            <span className="inline-flex items-center gap-0.5 font-extrabold text-[#ffd166] whitespace-nowrap">
              <Heart className={`w-3 h-3 ${(vsP2?.lives ?? 0) > 0 ? 'text-[#ff9f2e] fill-[#ff9f2e]' : 'text-neutral-600'}`} />
              <span>{vsP2?.lives ?? 0}</span>
            </span>
          </div>
          <div
            data-testid="battle-hud-kills"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/55"
          >
            <Skull className="w-3.5 h-3.5 text-[#ff7ca0] shrink-0" />
            <span className="font-extrabold text-[#ff9bb6] whitespace-nowrap">{vsState.team1.totalKills}</span>
          </div>
          <div
            data-testid="battle-hud-vs-p2-kills"
            className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/55"
          >
            <Skull className="w-3.5 h-3.5 text-[#ffbe55] shrink-0" />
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
            <div className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#7d3b52]/50 min-w-0">
              <Heart className="w-2.5 h-2.5 text-[#ff4f7a] fill-[#ff4f7a] shrink-0" />
              <span className="font-extrabold text-[#ff8fb0] text-[10px] tracking-tight whitespace-nowrap">P1:{p1Lives}</span>
            </div>
            <div className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#2b6870]/55 min-w-0">
              <Heart className="w-2.5 h-2.5 text-[#38d9ff] fill-[#38d9ff] shrink-0" />
              <span className="font-extrabold text-[#78e3ff] text-[10px] tracking-tight whitespace-nowrap">P2:{p2Lives}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1 w-full min-w-0">
            <div
              data-testid="battle-hud-enemies-remaining"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/50 min-w-0 overflow-hidden"
            >
              <EnemyTankHudIcon className="w-3 h-3 shrink-0" />
              <span className="font-extrabold text-[#ffc95c] whitespace-nowrap">{remainingEnemies}</span>
            </div>
            <div
              data-testid="battle-hud-kills"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/50 min-w-0 overflow-hidden"
            >
              <Skull className="w-3 h-3 text-[#65ccf5] shrink-0" />
              <span className="font-extrabold text-[#7ad4ff] whitespace-nowrap">{enemiesKilled}</span>
            </div>
            <div
              data-testid="battle-hud-xp"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/50 min-w-0 overflow-hidden"
            >
              <span className="font-black text-[#4ed9d5] text-[9px] shrink-0">XP</span>
              <span className="font-extrabold text-[#4ed9d5] whitespace-nowrap">{xpScore}</span>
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
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#7d3b52]/50 min-w-0"
            >
              <Heart className="w-2.5 h-2.5 text-[#ff4f7a] fill-[#ff4f7a] shrink-0" />
              <span className="font-extrabold text-[#ff8fb0] text-[10px] tracking-tight whitespace-nowrap">P1:{p1Lives}</span>
            </div>
            <div className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#2b6870]/55 min-w-0">
              <Heart className="w-2.5 h-2.5 text-[#38d9ff] fill-[#38d9ff] shrink-0" />
              <span className="font-extrabold text-[#78e3ff] text-[10px] tracking-tight whitespace-nowrap">AI:{p2Lives}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1 w-full min-w-0">
            <div
              data-testid="battle-hud-enemies-remaining"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/50 min-w-0 overflow-hidden"
            >
              <EnemyTankHudIcon className="w-3 h-3 shrink-0" />
              <span className="font-extrabold text-[#ffc95c] whitespace-nowrap">{remainingEnemies}</span>
            </div>
            <div
              data-testid="battle-hud-kills"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/50 min-w-0 overflow-hidden"
            >
              <Skull className="w-3 h-3 text-[#65ccf5] shrink-0" />
              <span className="font-extrabold text-[#7ad4ff] whitespace-nowrap">{enemiesKilled}</span>
            </div>
            <div
              data-testid="battle-hud-xp"
              className="flex items-center justify-center gap-0.5 px-1 py-1 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/50 min-w-0 overflow-hidden"
            >
              <span className="font-black text-[#4ed9d5] text-[9px] shrink-0">XP</span>
              <span className="font-extrabold text-[#4ed9d5] whitespace-nowrap">{xpScore}</span>
            </div>
          </div>
        </div>
      ) : (
        /* Solo / Standard 2×2 clean steel tiles */
        <div className="grid grid-cols-2 gap-1.5 font-hud text-xs sm:text-sm leading-tight tabular-nums">
          {/* Lives */}
          <div
            data-testid="battle-hud-lives"
            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/55"
          >
            <Heart className="w-3.5 h-3.5 text-[#ff4f7a] fill-[#ff4f7a] shrink-0" />
            <span className="font-black text-white text-right whitespace-nowrap">
              {isTwoPlayer ? `${p1Lives}/${p2Lives}` : `×${p1Lives}`}
            </span>
          </div>

          {/* Remaining Enemies */}
          <div
            data-testid="battle-hud-enemies-remaining"
            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/55"
          >
            <EnemyTankHudIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="font-black text-[#ffc95c] text-right whitespace-nowrap">
              {remainingEnemies}
            </span>
          </div>

          {/* Kills */}
          <div
            data-testid="battle-hud-kills"
            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/55"
          >
            <Skull className="w-3.5 h-3.5 text-[#5cc8f5] shrink-0" />
            <span className="font-black text-[#6fd0ff] text-right whitespace-nowrap">
              {enemiesKilled}
            </span>
          </div>

          {/* XP */}
          <div
            data-testid="battle-hud-xp"
            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-md bg-[#111d2a]/85 border border-[#3a546c]/55"
          >
            <span className="font-black text-[#4ed9d5] text-[11px] sm:text-xs shrink-0">XP</span>
            <span className="font-black text-[#4ed9d5] text-right whitespace-nowrap">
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
  onPauseClick: _onPauseClick,
  isPaused,
  controlType = 'joystick',
  disablePause: _disablePause = false,
  gameState,
  difficulty = 'DEFAULT',
  localOnlineRole = null,
  showKeyboardHint = false,
  dockedTop = false,
  hideMetricsRow = false,
}) => {
  void _onPauseClick;
  void _disablePause;
  const [activeDirection, setActiveDirection] = useState<ActiveDirection>(null);
  const [isShooting, setIsShooting] = useState<boolean>(false);
  const [hasDeckError, setHasDeckError] = useState<boolean>(false);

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
      }}
      className={`battle-touch-lock notranslate relative w-full select-none overflow-hidden px-5 sm:px-8 pt-6 pb-9 sm:pt-7 sm:pb-11 ${
        hasDeckError
          ? dockedTop
            ? 'bg-gradient-to-b from-[#111d2a] via-[#0b131d] to-[#080f18] border-x border-b border-[#4a6278]/80'
            : 'rounded-xl bg-gradient-to-b from-[#111d2a] via-[#0b131d] to-[#080f18] border border-[#4a6278]/80'
          : 'bg-transparent'
      }`}
    >
      {/* Lightweight v2 Armored Control Deck WebP Backdrop (8.6 KB) */}
      {!hasDeckError && (
        <img
          src={CONTROL_DECK_ASSET}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="sync"
          draggable={false}
          onError={() => setHasDeckError(true)}
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-fill z-0"
        />
      )}

      {/* Main 3-Column Console Layout */}
      <div className="relative z-10 w-full flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Left: Cyan Gunmetal Joystick / D-Pad */}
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

        {/* Center Spacer (metrics rendered below timer badge in VS modes only) */}
        <div className="flex-1 min-w-0" />

        {/* Right: Amber Armored Shoot Button (outer halo matched to 112px joystick) */}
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

      {/* Graphic Timer Frame Badge Anchored Flush Center Right at Arena/Deck Junction */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[168px] sm:max-w-[224px] w-full">
        <BattleCenterHudStats
          gameState={gameState}
          difficulty={difficulty}
          localOnlineRole={localOnlineRole}
          hideMetricsRow={hideMetricsRow}
        />
      </div>
    </div>
  );
};
