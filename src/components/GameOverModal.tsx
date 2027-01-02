/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EnemyBreakdownTable } from './EnemyBreakdownTable.tsx';
import type { GameCoreState } from '../core/types.ts';
import type { CoopRematchReadyState } from '../core/coopOnlineManager.ts';
import { AuthManager } from '../core/authManager.ts';
import {
  PlayerLevelManager,
  type PlayerLevelProgressInfo,
} from '../core/playerLevelSystem.ts';
import { useLanguage } from '../core/i18n.ts';
import { TacticalButton } from './TacticalButton.tsx';
import { TacticalModalPanel } from './TacticalModalPanel.tsx';

export interface GameOverModalProps {
  isOpen: boolean;
  state: GameCoreState | null;
  onRestart: () => void;
  onQuitToMenu: () => void;
  onReturnToLobby?: () => void;
  isReturningToLobby?: boolean;
  returnToLobbyError?: string | null;
  onDismissReturnError?: () => void;
  isTrialMode?: boolean;
  localOnlineRole?: 'HOST' | 'GUEST' | null;
  rematchReady?: CoopRematchReadyState | null;
  onRequestRematchPrompt?: () => void;
  onToggleRematchReady?: () => void;
  hasTeammateLeft?: boolean;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  state,
  onRestart,
  onQuitToMenu,
  onReturnToLobby,
  isReturningToLobby = false,
  returnToLobbyError = null,
  onDismissReturnError,
  isTrialMode = false,
  localOnlineRole = null,
  rematchReady = null,
  onRequestRematchPrompt,
  onToggleRematchReady,
  hasTeammateLeft = false,
}) => {
  const { lang, t } = useLanguage();
  const levelMgr = PlayerLevelManager.getInstance();
  const uid = AuthManager.getInstance().getCurrentUser()?.uid ?? null;

  const [levelProgress, setLevelProgress] = useState<PlayerLevelProgressInfo>(() =>
    levelMgr.getLevelProgressForUid(uid)
  );

  useEffect(() => {
    const sync = () => {
      const latestUid = AuthManager.getInstance().getCurrentUser()?.uid ?? null;
      setLevelProgress(levelMgr.getLevelProgressForUid(latestUid));
    };
    sync();
    return levelMgr.subscribeExternalSync(sync);
  }, [levelMgr, isOpen, state?.tickCount]);

  if (!isOpen || !state) return null;

  const stageId = state.currentStageId ?? 1;
  const isCoopOnline = state.gameMode === 'TWO_PLAYERS_ONLINE';
  const isTwoPlayers =
    state.gameMode === 'TWO_PLAYERS_AI' || state.gameMode === 'TWO_PLAYERS_ONLINE';
  const isOnlineGuest = isCoopOnline && localOnlineRole === 'GUEST';

  const stageTotalXp =
    (state.p1Stats?.stageScore ?? state.score ?? 0) + (state.p2Stats?.stageScore ?? 0);

  const reasonText = state.gameOverReason
    ? state.gameOverReason
    : state.isTimeoutGameOver
      ? t('HẾT THỜI GIAN — CĂN CỨ THẤT THỦ', 'TIME EXPIRED — BASE OVERRUN')
      : state.terrain?.isBaseDestroyed
        ? t('CĂN CỨ ĐẠI BÀNG ĐÃ BỊ PHÁ HỦY', 'EAGLE BASE DESTROYED')
        : t('TOÀN BỘ XE TANK ĐÃ BỊ TIÊU DIỆT', 'ALL BATTLE TANKS DESTROYED');

  const rankLabel =
    levelProgress.xpVerificationStatus === 'VERIFIED'
      ? lang === 'en'
        ? levelProgress.rankNameEn
        : levelProgress.rankNameVi
      : t('Chưa xác minh', 'Unverified');

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#050510]/92 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3 sm:px-4 select-none animate-in fade-in duration-150">
      <TacticalModalPanel
        tone="danger"
        className="w-full max-w-md max-h-[calc(100dvh-2rem)] my-auto"
        innerClassName="overflow-y-auto p-3 sm:p-4 text-[#EAF4FF]"
      >
        {/* Header */}
        <div className="text-center border-b border-neutral-800 pt-3 sm:pt-4 pb-3.5 mb-3.5">
          <h2 className="font-btn text-3xl font-black text-[#FF0055] uppercase tracking-wider">
            {t('THẤT BẠI', 'GAME OVER')}
          </h2>
          <div className="font-hud text-xs font-bold tracking-widest uppercase text-[#FF0055] mt-1.5">
            {reasonText}
          </div>
        </div>

        {/* Detailed Enemy Breakdown Table (Unified with StageClearModal) */}
        <EnemyBreakdownTable state={state} isTrialMode={isTrialMode} />

        {/* Progression Summary (Hidden in Trial Mode) */}
        {!isTrialMode && (
          <div className="bg-[#050510]/90 border border-neutral-800 rounded-xl p-3.5 mb-3.5 space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between items-center">
              <span className="font-bold text-neutral-300">
                {t('Tổng điểm kinh nghiệm:', 'Total Experience:')}
              </span>
              <span className="font-hud font-bold text-[#FFB800]">+{stageTotalXp} XP</span>
            </div>

            <div className="border-t border-neutral-800 pt-2.5 grid grid-cols-2 gap-2 text-xs">
              <div className="bg-[#0b0d1e] border border-neutral-800 rounded-lg p-2.5">
                <div className="text-[10px] uppercase font-bold text-neutral-400">
                  <span>{t('Tổng sao hiện tại', 'Current Stars')}</span>
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="font-hud font-black text-yellow-300 text-sm">
                    {levelProgress.starBalance} ⭐
                  </span>
                </div>
              </div>

              <div className="bg-[#0b0d1e] border border-neutral-800 rounded-lg p-2.5">
                <div className="text-[10px] uppercase font-bold text-neutral-400">
                  <span>{t('Quân hàm hiện tại', 'Current Rank')}</span>
                </div>
                <div className="mt-1 font-btn font-black text-[#FFB800] text-sm truncate">
                  {rankLabel}
                </div>
              </div>
            </div>
          </div>
        )}

        {returnToLobbyError && (
          <div className="mb-3 p-2.5 rounded-lg bg-red-950/60 border border-[#FF0055]/40 text-red-300 text-xs flex items-center justify-between gap-2">
            <span className="flex-1 text-center">{returnToLobbyError}</span>
            {onDismissReturnError && (
              <button
                type="button"
                onClick={onDismissReturnError}
                className="p-1 rounded hover:bg-red-900/60 text-red-200 hover:text-white shrink-0 cursor-pointer"
                aria-label={t('Đóng', 'Close')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Action Buttons */}
        {isTrialMode ? (
          <div className="flex flex-col items-center gap-2 pb-2.5">
            <TacticalButton
              variant="primary"
              size="md"
              fullWidth
              showChevron
              onClick={onRestart}
            >
              <span>{t('CHƠI LẠI', 'PLAY AGAIN')}</span>
            </TacticalButton>
            <TacticalButton
              variant="danger"
              size="md"
              fullWidth
              onClick={onQuitToMenu}
            >
              <span>{t('VỀ TRANG CHỦ', 'RETURN HOME')}</span>
            </TacticalButton>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 pb-2.5">
            {isCoopOnline && !hasTeammateLeft && rematchReady?.requestedByHost &&
            rematchReady.stageId === stageId &&
            rematchReady.stageRunSeq === state.stageRunSeq ? (
              <div
                data-testid="coop-gameover-rematch-ready-panel"
                className="w-full p-3.5 rounded-xl bg-[#050510] border-2 border-[#00F0FF]/60 space-y-2.5"
              >
                <div className="text-center">
                  <div className="font-btn text-xs font-black uppercase tracking-wider text-[#00F0FF]">
                    {isOnlineGuest
                      ? t(
                          'Chủ phòng (P1) mời chơi lại màn này!',
                          'Host (P1) invited to replay this stage!'
                        )
                      : t('Xác nhận Sẵn sàng chơi lại', 'Confirm Ready to Replay')}
                  </div>
                  <p className="text-[11px] text-neutral-300 mt-0.5">
                    {t(
                      'Cả 2 người chơi cùng bấm Sẵn sàng để vào lại trận.',
                      'Both players must click Ready to re-enter the stage.'
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div
                    className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${
                      rematchReady.hostReady
                        ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#0b0d1e] border-neutral-800 text-neutral-400'
                    }`}
                  >
                    <span className="font-bold">P1</span>
                    <span className="font-black">
                      {rematchReady.hostReady ? t('Sẵn sàng', 'Ready') : t('Đang chờ', 'Waiting')}
                    </span>
                  </div>
                  <div
                    className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${
                      rematchReady.guestReady
                        ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#0b0d1e] border-neutral-800 text-neutral-400'
                    }`}
                  >
                    <span className="font-bold">P2</span>
                    <span className="font-black">
                      {rematchReady.guestReady ? t('Sẵn sàng', 'Ready') : t('Đang chờ', 'Waiting')}
                    </span>
                  </div>
                </div>

                {onToggleRematchReady && (() => {
                  const myReady = isOnlineGuest ? rematchReady.guestReady : rematchReady.hostReady;
                  return (
                    <TacticalButton
                      data-testid="coop-gameover-rematch-ready-btn"
                      variant="primary"
                      size="md"
                      fullWidth
                      onClick={onToggleRematchReady}
                    >
                      <span>
                        {myReady
                          ? t('HỦY SẴN SÀNG', 'CANCEL READY')
                          : t('SẴN SÀNG CHƠI LẠI', 'READY TO REPLAY')}
                      </span>
                    </TacticalButton>
                  );
                })()}
              </div>
            ) : isOnlineGuest ? (
              <div className="w-full py-3 px-4 rounded-lg bg-[#050510] border border-neutral-700 text-[#FFB800] font-bold text-xs text-center">
                {t(
                  'Đang chờ Chủ phòng (P1) bấm Chơi lại...',
                  'Waiting for Room Host (P1) to click Play Again...'
                )}
              </div>
            ) : (
              <TacticalButton
                data-testid="gameover-restart-btn"
                variant="primary"
                size="md"
                fullWidth
                showChevron
                onClick={
                  isCoopOnline && !hasTeammateLeft && onRequestRematchPrompt
                    ? onRequestRematchPrompt
                    : onRestart
                }
              >
                <span>{t('CHƠI LẠI', 'PLAY AGAIN')}</span>
              </TacticalButton>
            )}

            {isCoopOnline && onReturnToLobby && (
              <TacticalButton
                variant={isOnlineGuest && !(rematchReady?.requestedByHost && rematchReady.stageId === stageId && rematchReady.stageRunSeq === state.stageRunSeq) ? 'primary' : 'danger'}
                size="md"
                fullWidth
                onClick={onReturnToLobby}
                disabled={isReturningToLobby}
                innerClassName="text-[9.5px] sm:text-[10.5px] tracking-wide"
              >
                {isReturningToLobby
                  ? t('Đang về phòng Co-op...', 'Returning to Lobby...')
                  : t('VỀ PHÒNG CHỜ CO-OP', 'RETURN TO CO-OP LOBBY')}
              </TacticalButton>
            )}

            <TacticalButton
              variant={
                isCoopOnline && onReturnToLobby && !(isOnlineGuest && !(rematchReady?.requestedByHost && rematchReady.stageId === stageId && rematchReady.stageRunSeq === state.stageRunSeq))
                  ? 'cyan'
                  : 'danger'
              }
              size="md"
              fullWidth
              onClick={onQuitToMenu}
            >
              <span>{t('VỀ TRANG CHỦ', 'RETURN HOME')}</span>
            </TacticalButton>
          </div>
        )}
      </TacticalModalPanel>
    </div>
  );
};
