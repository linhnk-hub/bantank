/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { EnemyBreakdownTable } from './EnemyBreakdownTable.tsx';
import type { GameCoreState } from '../core/types.ts';
import type { CoopPostStageReadyState } from '../core/coopOnlineManager.ts';
import { SCORE_VALUES } from '../core/scoreManager.ts';
import { TOTAL_CAMPAIGN_STAGES } from '../core/campaignStages.ts';
import { getStartingLivesForDifficultyAndMode } from '../core/constants.ts';
import { AuthManager } from '../core/authManager.ts';
import {
  PlayerLevelManager,
  calculateStageAchievementBonus,
  type PlayerLevelProgressInfo,
} from '../core/playerLevelSystem.ts';
import { useLanguage } from '../core/i18n.ts';
import { TacticalButton } from './TacticalButton.tsx';
import { TacticalModalPanel } from './TacticalModalPanel.tsx';

export interface StageClearModalProps {
  isOpen: boolean;
  state: GameCoreState | null;
  onNextStageOrReplay: () => void;
  onQuitToMenu: () => void;
  onReturnToLobby?: () => void;
  isReturningToLobby?: boolean;
  returnToLobbyError?: string | null;
  onDismissReturnError?: () => void;
  isTrialMode?: boolean;
  localOnlineRole?: 'HOST' | 'GUEST' | null;
  postStageReady?: CoopPostStageReadyState | null;
  onTogglePostStageReady?: () => void;
  hasTeammateLeft?: boolean;
}

export const StageClearModal: React.FC<StageClearModalProps> = ({
  isOpen,
  state,
  onNextStageOrReplay,
  onQuitToMenu,
  onReturnToLobby,
  isReturningToLobby = false,
  returnToLobbyError = null,
  onDismissReturnError,
  isTrialMode = false,
  localOnlineRole = null,
  postStageReady = null,
  onTogglePostStageReady,
  hasTeammateLeft = false,
}) => {
  const { lang, t } = useLanguage();
  const levelMgr = PlayerLevelManager.getInstance();
  const currentUser = AuthManager.getInstance().getCurrentUser();
  const uid = currentUser?.uid ?? null;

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
  const stageName = state.currentStageName || `Stage ${stageId}`;
  const isFinalStage = stageId >= TOTAL_CAMPAIGN_STAGES;
  const isCoopOnline = state.gameMode === 'TWO_PLAYERS_ONLINE';
  const isTwoPlayers =
    state.gameMode === 'TWO_PLAYERS_AI' || state.gameMode === 'TWO_PLAYERS_ONLINE';
  const isOnlineGuest = isCoopOnline && localOnlineRole === 'GUEST';

  const p1Counts = state.p1Stats?.defeatedCounts ?? state.defeatedCounts ?? {
    BASIC: 0,
    FAST: 0,
    POWER: 0,
    ARMOR: 0,
  };
  const p2Counts = state.p2Stats?.defeatedCounts ?? {
    BASIC: 0,
    FAST: 0,
    POWER: 0,
    ARMOR: 0,
  };

  const p1StageXp =
    state.p1Stats?.stageScore ??
    p1Counts.BASIC * SCORE_VALUES.BASIC +
      p1Counts.FAST * SCORE_VALUES.FAST +
      p1Counts.POWER * SCORE_VALUES.POWER +
      p1Counts.ARMOR * SCORE_VALUES.ARMOR;
  const p2StageXp =
    state.p2Stats?.stageScore ??
    p2Counts.BASIC * SCORE_VALUES.BASIC +
      p2Counts.FAST * SCORE_VALUES.FAST +
      p2Counts.POWER * SCORE_VALUES.POWER +
      p2Counts.ARMOR * SCORE_VALUES.ARMOR;

  const localStageXp = isOnlineGuest ? p2StageXp : p1StageXp;
  const startingLives = getStartingLivesForDifficultyAndMode(
    state.difficulty ?? 'DEFAULT',
    state.gameMode ?? 'SOLO'
  );
  const localRemainingLives = isOnlineGuest
    ? (state.p2State?.lives ?? startingLives)
    : (state.p1State?.lives ?? startingLives);
  const localLivesLost = Math.max(0, startingLives - localRemainingLives);

  const achievementBonus = calculateStageAchievementBonus({
    isStageClear: true,
    livesLost: localLivesLost,
    stageElapsedSeconds: state.stageElapsedSeconds ?? 0,
    matchDurationSeconds: state.matchDurationSeconds ?? 120,
  });

  const hasMatchingPostStageReady = Boolean(
    postStageReady &&
      postStageReady.stageId === stageId &&
      postStageReady.stageRunSeq === state.stageRunSeq
  );
  const hostReady = hasMatchingPostStageReady ? Boolean(postStageReady?.hostReady) : false;
  const guestReady = hasMatchingPostStageReady ? Boolean(postStageReady?.guestReady) : false;
  const localReady = isOnlineGuest ? guestReady : hostReady;

  const rankLabel =
    levelProgress.xpVerificationStatus === 'VERIFIED'
      ? lang === 'en'
        ? levelProgress.rankNameEn
        : levelProgress.rankNameVi
      : t('Chưa xác minh', 'Unverified');

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#050510]/90 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3 sm:px-4 select-none animate-in fade-in duration-150">
      <TacticalModalPanel
        tone="amber"
        className="w-full max-w-lg max-h-[calc(100dvh-2rem)] my-auto"
        innerClassName="overflow-y-auto p-3 sm:p-4 text-[#EAF4FF]"
      >
        {/* Header (aligned with GameOverModal) */}
        <div className="text-center border-b border-neutral-800 pt-3 sm:pt-4 pb-3.5 mb-3.5">
          <h2 className="font-btn text-3xl font-black text-[#FFB800] uppercase tracking-wider">
            {t('CHIẾN THẮNG', 'VICTORY')}
          </h2>
          <div className="font-hud text-xs font-bold tracking-widest uppercase text-[#FFB800] mt-1.5">
            {isFinalStage
              ? t(
                  `HOÀN THÀNH TOÀN BỘ ${TOTAL_CAMPAIGN_STAGES} MÀN CHIẾN DỊCH`,
                  `COMPLETED ALL ${TOTAL_CAMPAIGN_STAGES} CAMPAIGN STAGES`
                )
              : t(
                  `Hoàn thành màn ${stageId}: ${stageName}`,
                  `Completed Stage ${stageId}: ${stageName}`
                )}
          </div>
        </div>

        {/* Detailed Enemy Breakdown Table (upper Experience row hidden here; total shown below) */}
        <EnemyBreakdownTable state={state} isTrialMode={isTrialMode} hideTotalRow />

        {/* Achievement Bonus, Total XP, Stars & Military Rank (Hidden in Trial Mode) */}
        {!isTrialMode && (
          <div className="bg-[#050510]/90 border border-[#FFB800]/30 rounded-xl p-3.5 sm:p-4 mb-4 space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-300 font-bold">
                {t('XP tiêu diệt địch:', 'Combat Kill XP:')}
              </span>
              <span className="font-hud font-bold text-[#EAF4FF] shrink-0">
                +{localStageXp} XP
              </span>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-neutral-300 font-bold">
                  {t('XP thưởng thành tích màn:', 'Stage Achievement Bonus XP:')}
                </div>
                <div className="text-[11px] text-amber-300/90 mt-0.5">
                  {lang === 'en' ? achievementBonus.labelEn : achievementBonus.labelVi}
                </div>
              </div>
              <span
                className={`font-hud font-bold shrink-0 ${
                  achievementBonus.bonusXp > 0 ? 'text-emerald-400' : 'text-neutral-400'
                }`}
              >
                +{achievementBonus.bonusXp} XP
              </span>
            </div>

            <div className="border-t border-neutral-800 pt-2.5 flex items-center justify-between gap-2">
              <span className="text-neutral-200 font-bold">
                {t('Tổng điểm kinh nghiệm:', 'Total Experience:')}
              </span>
              <span className="font-hud font-black text-[#FFB800] shrink-0">
                +{localStageXp + achievementBonus.bonusXp} XP
              </span>
            </div>

            <div className="border-t border-neutral-800 pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="bg-[#0b0d1e] border border-neutral-800 rounded-lg p-2.5">
                <div className="text-[10px] uppercase font-bold text-neutral-400">
                  <span>{t('Tổng sao hiện tại', 'Current Stars')}</span>
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-yellow-300 font-black font-hud text-sm">
                    {levelProgress.starBalance} ⭐
                  </span>
                </div>
              </div>

              <div className="bg-[#0b0d1e] border border-neutral-800 rounded-lg p-2.5">
                <div className="text-[10px] uppercase font-bold text-neutral-400">
                  <span>{t('Quân hàm hiện tại', 'Military Rank')}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-[#FFB800] font-btn font-black text-sm truncate">
                    {rankLabel}
                  </span>
                  <span className="text-[11px] font-hud text-neutral-400 shrink-0">
                    {levelProgress.xpVerificationStatus === 'VERIFIED' &&
                    levelProgress.totalXp !== null
                      ? `${levelProgress.totalXp} XP`
                      : '--'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Co-op Online Post-Stage Ready Sync Panel */}
        {isCoopOnline && !isFinalStage && !hasTeammateLeft && (
          <div
            data-testid="stageclear-coop-ready-panel"
            className="mb-4 p-3.5 rounded-xl bg-[#050510]/90 border border-[#00F0FF]/35 space-y-2.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#00F0FF] uppercase">
                {t('Đồng bộ qua màn Co-op Online', 'Co-op Online Stage Sync')}
              </span>
              <span className="text-neutral-400">
                P1: {hostReady ? t('Sẵn sàng', 'Ready') : t('Đang chờ', 'Waiting')} • P2:{' '}
                {guestReady ? t('Sẵn sàng', 'Ready') : t('Đang chờ', 'Waiting')}
              </span>
            </div>
            {onTogglePostStageReady && (
              <TacticalButton
                variant="primary"
                size="md"
                fullWidth
                onClick={onTogglePostStageReady}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {localReady
                    ? t('ĐÃ SẴN SÀNG MÀN TIẾP THEO', 'READY FOR NEXT STAGE')
                    : t('SẴN SÀNG MÀN TIẾP THEO', 'READY FOR NEXT STAGE')}
                </span>
              </TacticalButton>
            )}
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
          <div className="flex flex-col items-center gap-2.5">
            <div className="w-full py-2.5 px-4 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs font-semibold text-center leading-relaxed">
              {t('Bạn đã hoàn thành chế độ CHƠI THỬ.', 'You have completed TRIAL MODE.')}
              <br />
              {t(
                'Hãy đăng ký tài khoản để tiếp tục trải nghiệm các chế độ thú vị khác.',
                'Please register an account to continue exploring other exciting modes.'
              )}
            </div>
            <TacticalButton
              variant="primary"
              size="md"
              fullWidth
              showChevron
              onClick={onNextStageOrReplay}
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
          <div className="flex flex-col items-center gap-2.5">
            {(() => {
              const showSyncReadyAbove = Boolean(isCoopOnline && !isFinalStage && onTogglePostStageReady);
              const showNextBtn = !isCoopOnline || isFinalStage || !isOnlineGuest;
              const showLobbyBtn = Boolean(isCoopOnline && onReturnToLobby);
              const actionOrder = ['primary', 'danger', 'cyan', 'emerald'] as const;
              let idx = showSyncReadyAbove ? 1 : 0;
              const nextVariant = showNextBtn ? actionOrder[Math.min(idx++, 3)] : 'primary';
              const lobbyVariant = showLobbyBtn ? actionOrder[Math.min(idx++, 3)] : 'danger';
              const homeVariant = actionOrder[Math.min(idx, 3)];
              return (
                <>
                  {showNextBtn && (
                    <TacticalButton
                      variant={nextVariant}
                      size="md"
                      fullWidth
                      showChevron
                      onClick={onNextStageOrReplay}
                      innerClassName="text-[9.5px] sm:text-[10.5px] tracking-wide"
                    >
                      {isFinalStage
                        ? t('CHƠI LẠI TỪ MÀN 1', 'PLAY AGAIN FROM STAGE 1')
                        : t('TIẾP TỤC MÀN TIẾP THEO', 'NEXT STAGE')}
                    </TacticalButton>
                  )}

                  {showLobbyBtn && onReturnToLobby && (
                    <TacticalButton
                      variant={lobbyVariant}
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
                    variant={homeVariant}
                    size="md"
                    fullWidth
                    onClick={onQuitToMenu}
                  >
                    <span>{t('VỀ TRANG CHỦ', 'RETURN HOME')}</span>
                  </TacticalButton>
                </>
              );
            })()}
          </div>
        )}
      </TacticalModalPanel>
    </div>
  );
};
