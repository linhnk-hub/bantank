/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  ChevronDown,
  Globe,
  Lock,
  RefreshCw,
  Star,
  UserCheck,
} from 'lucide-react';
import type { SessionStateSnapshot } from '../core/sessionManager.ts';
import {
  getRoleNameFrameClasses,
  getRoleTrademarkBadge,
  getUserDisplayLabel,
  resolveUserRole,
} from '../core/authManager.ts';
import { AvatarManager } from '../core/avatarManager.ts';
import { PlayerStatsManager } from '../core/playerStatsManager.ts';
import {
  PlayerLevelManager,
  type PlayerLevelProgressInfo,
} from '../core/playerLevelSystem.ts';
import { StageProgressionManager } from '../core/stageProgression.ts';
import { StageManager } from '../core/stageManager.ts';
import { useLanguage } from '../core/i18n.ts';
import { getSessionBadgeInfo } from './AuthSessionBanner.tsx';
import { TopMenuActionDrawer } from './TopMenuActionDrawer.tsx';
import { GameLogo } from './GameLogo.tsx';
import { VS_TANK_COLOR_SPEC, type VsMode } from '../core/vsTypes.ts';

export type LobbyCardMode = 'SOLO' | 'COOP_AI' | 'COOP_ONLINE';
type ExpandedMenuGroup = 'SOLO' | 'COOP' | 'VS' | null;

export interface MainMenuScreenProps {
  user: {
    uid?: string;
    email: string | null;
    emailVerified?: boolean;
    displayName?: string | null;
    photoURL?: string | null;
    role?: string | null;
  };
  session: SessionStateSnapshot;
  isProcessing: boolean;
  selectedLobbyMode: LobbyCardMode;
  onSelectLobbyMode: (mode: LobbyCardMode) => void;
  onConfirmMode: (mode: LobbyCardMode) => void;
  onStartSoloDirect?: (stageId?: number) => void;
  onStartVsMatch?: (mode: VsMode) => void;
  onPlay?: () => void;
  onSignOut: () => void;
  onRetryAcquire?: () => void;
  difficulty: 'DEFAULT' | 'EXTREME';
  onDifficultyChange: (d: 'DEFAULT' | 'EXTREME') => void;
  onOpenSettings: () => void;
  onOpenFriends?: () => void;
  pendingFriendRequestsCount?: number;
  onOpenSupport?: () => void;
  onOpenContact?: () => void;
  onOpenDevTools: () => void;
  isSuperAdmin?: boolean;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  user,
  session,
  isProcessing,
  onSelectLobbyMode,
  onConfirmMode,
  onStartSoloDirect,
  onStartVsMatch,
  onSignOut,
  onRetryAcquire,
  onOpenSettings,
  onOpenFriends,
  pendingFriendRequestsCount = 0,
  onOpenSupport,
  onOpenContact,
  onOpenDevTools,
  isSuperAdmin = false,
}) => {
  const { lang, t } = useLanguage();
  const avatarManager = AvatarManager.getInstance();
  const playerStatsMgr = PlayerStatsManager.getInstance();
  const levelMgr = PlayerLevelManager.getInstance();
  const effectiveUid = user.uid || '';

  const [avatarError, setAvatarError] = useState(false);
  const [isTopMenuOpen, setIsTopMenuOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<ExpandedMenuGroup>(null);
  const [, setAvatarTick] = useState(0);
  const [playerStats, setPlayerStats] = useState(() =>
    playerStatsMgr.getPlayerStatisticsSnapshot(effectiveUid)
  );
  const [levelProgress, setLevelProgress] = useState<PlayerLevelProgressInfo>(() =>
    levelMgr.getLevelProgressForUid(effectiveUid)
  );

  useEffect(() => {
    avatarManager.observeCatalog();
    if (effectiveUid) {
      avatarManager.observeUserMetadata(effectiveUid);
    }
    const unsubAvatar = avatarManager.subscribe(() => {
      setAvatarTick((tick) => tick + 1);
      setAvatarError(false);
    });
    return unsubAvatar;
  }, [avatarManager, effectiveUid]);

  useEffect(() => {
    const syncStats = () => {
      setPlayerStats(playerStatsMgr.getPlayerStatisticsSnapshot(effectiveUid));
      setLevelProgress(levelMgr.getLevelProgressForUid(effectiveUid));
    };
    syncStats();
    if (effectiveUid) {
      void playerStatsMgr.refreshCloudUserStatsOnce(effectiveUid);
    }
    const unsubStats = playerStatsMgr.subscribe(syncStats);
    const unsubLevel = levelMgr.subscribeExternalSync(syncStats);
    return () => {
      unsubStats();
      unsubLevel();
    };
  }, [playerStatsMgr, levelMgr, effectiveUid]);

  const resolvedAvatarUrl = avatarManager.getEffectivePlayerAvatarUrl({
    uid: effectiveUid,
    photoURL: user?.photoURL,
  });

  useEffect(() => {
    setAvatarError(false);
  }, [resolvedAvatarUrl]);

  const profileMeta = effectiveUid ? avatarManager.getUserMetadata(effectiveUid) : null;
  const effectiveUser = {
    ...user,
    displayName: profileMeta?.displayName || user.displayName,
  };
  const displayLabel = getUserDisplayLabel(effectiveUser);
  const userRole = resolveUserRole(user);
  void getRoleNameFrameClasses(userRole);
  const roleTrademarkBadge = getRoleTrademarkBadge(userRole);

  const badgeInfo = getSessionBadgeInfo(
    session.status,
    isProcessing,
    session.isHeartbeatInFlight ?? false,
    Boolean(user),
    lang
  );

  const isSessionDisplacedOrExpired =
    session.status === 'DISPLACED' ||
    session.status === 'PAUSED_IDLE' ||
    session.status === 'EXPIRED';
  const isSessionUnverified =
    session.status === 'CONNECTION_LOST_UNVERIFIED' ||
    session.status === 'HEARTBEAT_REJECTED_UNCLASSIFIED';
  const isActionDisabled = isProcessing || isSessionDisplacedOrExpired || isSessionUnverified;

  const rankDisplayLabel =
    levelProgress.xpVerificationStatus === 'VERIFIED'
      ? lang === 'en'
        ? levelProgress.rankNameEn
        : levelProgress.rankNameVi
      : t('Chưa xác minh', 'Unverified');

  const stageProgressionMgr = StageProgressionManager.getInstance();
  const stageMgr = StageManager.getInstance();
  const [, setStageProgTick] = useState(0);

  useEffect(() => {
    return stageProgressionMgr.subscribe(() => {
      setStageProgTick((tick) => tick + 1);
    });
  }, [stageProgressionMgr]);

  const soloUnlockedStage = effectiveUid
    ? Math.min(10, Math.max(1, stageProgressionMgr.getUnlockedStageForUser(effectiveUid, isSuperAdmin)))
    : 1;
  const soloCompletedStages = new Set<number>(
    effectiveUid
      ? [
          ...stageProgressionMgr.getUserStageProgressSnapshot(effectiveUid).completedStages,
          ...stageProgressionMgr.getUserPerModeStageProgressSnapshot(effectiveUid).SOLO.completedStages,
        ]
      : []
  );
  const soloStages = stageMgr.getLiveCampaignStageViews();

  const handleSoloStageSelect = (stageId: number) => {
    if (isActionDisabled) return;
    if (!isSuperAdmin && stageId > soloUnlockedStage) return;
    onSelectLobbyMode('SOLO');
    if (onStartSoloDirect) {
      onStartSoloDirect(stageId);
    } else {
      onConfirmMode('SOLO');
    }
  };

  const handleCoopSubSelect = (mode: 'COOP_AI' | 'COOP_ONLINE') => {
    if (isActionDisabled) return;
    onSelectLobbyMode(mode);
    onConfirmMode(mode);
  };

  const handleVsSubSelect = (mode: VsMode) => {
    if (isActionDisabled) return;
    onStartVsMatch?.(mode);
  };

  return (
    <div
      data-testid="mode-selection-root"
      className="relative h-[100dvh] max-h-[100dvh] w-full flex flex-col justify-between bg-[#050510] text-[#EAF4FF] select-none overflow-hidden pb-[max(0.25rem,env(safe-area-inset-bottom))]"
    >
      {/* Tactical Neo-Retro Background Layers */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(255,184,0,0.16),rgba(0,240,255,0.06),rgba(5,5,16,0))] pointer-events-none" />
      <div className="fixed inset-0 bg-grid-pattern opacity-35 pointer-events-none" />

      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 w-full border-b border-[#00F0FF]/25 bg-[#050510]/96 px-2.5 sm:px-4 lg:px-6 pt-[max(0.45rem,env(safe-area-inset-top))] pb-1.5 lg:py-2 shrink-0 shadow-[0_4px_20px_rgba(0,0,0,0.75)]">
        <div className="max-w-6xl lg:max-w-[1440px] mx-auto flex items-center justify-between gap-2 min-w-0">
          {/* Left: Player Avatar, Display Name, Military Rank */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 lg:gap-3 min-w-0">
            <div
              className={`${
                isTopMenuOpen ? 'hidden sm:flex' : 'flex'
              } items-center gap-1.5 sm:gap-2 lg:gap-3 px-1 py-0.5 min-w-0`}
            >
              {resolvedAvatarUrl && !avatarError ? (
                <img
                  src={resolvedAvatarUrl}
                  alt={displayLabel}
                  className="w-7 h-7 lg:w-9 lg:h-9 rounded-full object-cover shrink-0 border border-[#FFB800]/40"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <UserCheck className="w-4 h-4 lg:w-5 lg:h-5 text-[#00F0FF] shrink-0" />
              )}

              <span className="inline-flex items-baseline font-bold text-[#FFB800] text-sm sm:text-base lg:text-xl min-w-0">
                <span className="truncate max-w-[110px] xs:max-w-[150px] sm:max-w-[210px] lg:max-w-[280px]">
                  {displayLabel}
                </span>
                {roleTrademarkBadge && (
                  <sup
                    data-testid="role-trademark-badge"
                    className="ml-0.5 text-[10px] lg:text-xs font-black leading-none text-[#FFB800] select-none shrink-0"
                  >
                    {roleTrademarkBadge}
                  </sup>
                )}
              </span>

              <span
                data-testid="top-menu-player-level"
                className="inline-flex items-center px-2 py-0.5 lg:px-3 lg:py-1 rounded bg-[#0b0d1e] border border-[#FFB800]/35 text-[11px] lg:text-sm font-bold text-[#FFB800] shrink-0"
                title={playerStats.levelSystemLabel}
              >
                {rankDisplayLabel}
              </span>

              {badgeInfo.label && (
                <span
                  className={`hidden md:inline-block text-xs lg:text-sm px-1.5 py-0.5 lg:px-2.5 lg:py-1 rounded font-medium shrink-0 ${badgeInfo.badgeStyle}`}
                >
                  {badgeInfo.label}
                </span>
              )}
            </div>

            {session.status === 'NO_SESSION' && onRetryAcquire && (
              <button
                type="button"
                onClick={onRetryAcquire}
                disabled={isProcessing}
                className="flex items-center gap-1 px-2 py-1 rounded bg-[#FFB800] hover:bg-amber-400 text-[#050510] transition-all font-bold text-xs active:scale-95 disabled:opacity-50 cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                <span>{t('Kết nối', 'Connect')}</span>
              </button>
            )}
          </div>

          {/* Right: Unified Horizontal Slide-Out Action Drawer */}
          <TopMenuActionDrawer
            onOpenSettings={onOpenSettings}
            onOpenFriends={onOpenFriends}
            pendingFriendRequestsCount={pendingFriendRequestsCount}
            onOpenSupport={onOpenSupport}
            onOpenContact={onOpenContact}
            onOpenDevTools={onOpenDevTools}
            onExit={onSignOut}
            exitLabel={t('Đăng xuất', 'Sign Out')}
            isSuperAdmin={isSuperAdmin}
            isExitDisabled={isProcessing}
            onOpenChange={setIsTopMenuOpen}
          />
        </div>
      </header>

      {/* Main Content Area — Top-anchored so clicking any mode card never shifts logo or buttons */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-start overflow-hidden px-3 sm:px-6 lg:px-8 pt-2 sm:pt-3 lg:pt-3 pb-1.5 sm:pb-2 max-w-5xl lg:max-w-[1440px] mx-auto w-full animate-neo-fade-in">
        {/* Hero Brand & Clean Header Progression Stats (Fixed Top Anchor) */}
        <div
          data-testid="mode-selection-hero"
          className="w-full shrink-0 flex flex-col items-center text-center mb-2 sm:mb-3 lg:mb-3"
        >
          <div className="flex items-center justify-center gap-2.5 sm:gap-4 lg:gap-5 mb-1 lg:mb-1.5 max-w-full">
            <GameLogo className="unified-game-logo logo-inline-row mode-select-logo" />
            <div className="text-left min-w-0">
              <div className="text-[10px] sm:text-[11px] lg:text-sm font-hud font-bold uppercase tracking-[0.2em] text-[#00F0FF]">
                BẮN TANK ONLINE
              </div>
              {/* Section XI: Mobile title ~10% smaller & nowrap so "thoại" never orphan-wraps; Desktop scaled +30% */}
              <h1
                data-testid="home-hero-title"
                className="font-btn text-[clamp(1.02rem,3.85vw,1.65rem)] sm:text-[clamp(1.3rem,4.5vw,2.25rem)] lg:text-[clamp(1.7rem,4.5vw,2.95rem)] whitespace-nowrap font-black text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-[#FFB800] to-amber-600 tracking-tight sm:tracking-wide uppercase leading-tight neo-glitch-text"
              >
                {t('CHIẾN TRƯỜNG HUYỀN THOẠI', 'LEGENDARY BATTLEFIELD')}
              </h1>
            </div>
          </div>

          {/* Stacked Progression Bar: Rank below Quân hàm, XP below Kinh nghiệm, Stars + Star icon below Sao */}
          <div
            data-testid="home-header-stats-bar"
            className="mt-1 lg:mt-1.5 inline-grid grid-cols-3 divide-x divide-neutral-800 rounded-lg lg:rounded-xl neo-bevel-card border border-[#00F0FF]/30 text-xs sm:text-sm lg:text-base overflow-hidden"
          >
            <div className="flex flex-col items-center justify-center px-3 sm:px-5 lg:px-7 py-1 lg:py-1.5 gap-0.5">
              <span className="text-[10px] sm:text-xs lg:text-xs text-neutral-400 font-semibold leading-tight">
                {t('Quân hàm', 'Rank')}
              </span>
              <span className="font-btn font-black text-[#FFB800] leading-tight">
                {rankDisplayLabel}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center px-3 sm:px-5 lg:px-7 py-1 lg:py-1.5 gap-0.5">
              <span className="text-[10px] sm:text-xs lg:text-xs text-neutral-400 font-semibold leading-tight">
                {t('Kinh nghiệm', 'Experience')}
              </span>
              <span className="font-hud font-bold text-[#00F0FF] leading-tight">
                {levelProgress.xpVerificationStatus === 'VERIFIED' && levelProgress.totalXp !== null
                  ? `${levelProgress.totalXp} XP`
                  : '--'}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center px-3 sm:px-5 lg:px-7 py-1 lg:py-1.5 gap-0.5">
              <span className="text-[10px] sm:text-xs lg:text-xs text-neutral-400 font-semibold leading-tight">
                {t('Sao', 'Stars')}
              </span>
              <span className="font-hud font-black text-yellow-300 inline-flex items-center gap-1 lg:gap-1.5 leading-tight">
                <span>{levelProgress.starBalance}</span>
                <Star className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#FFB800] fill-[#FFB800] shrink-0" aria-hidden="true" />
              </span>
            </div>
          </div>
        </div>

        {/* NEO-RETRO 3-Card Home Mode Flow (SOLO | CO-OP | VS) — Hard height limit, no outer scroll */}
        <div className="w-full flex-1 min-h-0 overflow-hidden">
          <div
            data-testid="home-mode-cards-grid"
            className="w-full h-full grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3.5 lg:gap-6 items-start content-start overflow-hidden"
          >
            {/* 1. SOLO — Expands Campaign Stage List (Màn 1–10) */}
            <div
              data-testid="home-mode-card-solo"
              className={`relative neo-bevel-card rounded-xl lg:rounded-2xl border transition-colors duration-150 overflow-hidden flex flex-col ${
                expandedGroup === 'SOLO'
                  ? 'border-[#FFB800] neo-bevel-amber'
                  : 'border-[#FFB800]/60 hover:border-[#FFB800]'
              }`}
            >
              <button
                type="button"
                data-testid="home-mode-solo-btn"
                aria-expanded={expandedGroup === 'SOLO'}
                disabled={isActionDisabled}
                onClick={() =>
                  setExpandedGroup((prev) => (prev === 'SOLO' ? null : 'SOLO'))
                }
                className="group relative w-full shrink-0 text-left px-3.5 py-2 sm:px-4 sm:py-2.5 lg:px-6 lg:py-4 flex flex-col justify-end h-[66px] sm:h-[76px] md:h-[104px] lg:h-[clamp(112px,17.5dvh,164px)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] transition-transform overflow-hidden"
              >
                {/* Full-Bleed Static Background (30% Reduced Brightness) + TV Signal Layer */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
                  <img
                    src="/solo.png"
                    alt=""
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover object-center tv-card-bg-static"
                  />
                  <div className="absolute inset-0 bg-[#050510]/30 transition-colors duration-200 group-hover:bg-[#050510]/15" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050510]/80 via-[#050510]/20 to-[#050510]/10" />
                  <div className="absolute inset-0 tv-card-scanlines opacity-40" />
                  <div className="absolute inset-x-0 top-0 h-12 tv-card-scanline-sweep" />
                  <div className="absolute inset-x-0 top-[36%] h-2.5 tv-card-glitch-bar" />
                </div>

                <div className="relative z-10 mt-auto flex items-center gap-2.5 lg:gap-4">
                  <span
                    data-testid="home-mode-solo-arrow"
                    className={`w-7 h-7 lg:w-12 lg:h-12 rounded-lg lg:rounded-xl border flex items-center justify-center text-[#FFB800] transition-all duration-200 shrink-0 ${
                      expandedGroup === 'SOLO'
                        ? 'rotate-180 bg-[#FFB800]/25 border-[#FFB800] shadow-[0_0_16px_rgba(255,184,0,0.65)]'
                        : 'bg-[#050510]/75 border-[#FFB800]/60 shadow-[0_0_10px_rgba(255,184,0,0.25)] group-hover:bg-[#FFB800]/20 group-hover:border-[#FFB800] group-hover:shadow-[0_0_14px_rgba(255,184,0,0.5)]'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4 lg:w-6 lg:h-6" />
                  </span>
                  <h2
                    className={`font-btn text-xl sm:text-2xl lg:text-[2.6rem] font-black transition-colors uppercase tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] leading-tight ${
                      expandedGroup === 'SOLO'
                        ? 'text-[#FFB800]'
                        : 'text-[#EAF4FF] group-hover:text-[#FFB800]'
                    }`}
                  >
                    SOLO
                  </h2>
                </div>
              </button>

              {expandedGroup === 'SOLO' && (
                <div
                  data-testid="home-solo-stages"
                  className="relative z-10 px-2 py-1.5 sm:px-2.5 sm:py-2 lg:px-3 lg:py-2 border-t border-[#FFB800]/25 bg-[#050510]/95 grid grid-cols-2 gap-1.5 lg:gap-1.5 overflow-hidden max-h-[270px] lg:max-h-[clamp(210px,calc(100dvh-420px),275px)] animate-neo-expand"
                >
                  {soloStages.map((stage) => {
                    const isUnlocked = isSuperAdmin || stage.id <= soloUnlockedStage;
                    const isCompleted = soloCompletedStages.has(stage.id);
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        data-testid={`home-solo-stage-btn-${stage.id}`}
                        disabled={isActionDisabled || !isUnlocked}
                        onClick={() => handleSoloStageSelect(stage.id)}
                        className={`h-[37px] sm:h-[40px] lg:h-[clamp(36px,5.2dvh,45px)] px-2 py-1 lg:px-2.5 lg:py-1 rounded-lg border flex items-center justify-between gap-1 text-left transition-colors ${
                          !isUnlocked
                            ? 'bg-[#060710] border-neutral-800/80 text-neutral-600 cursor-not-allowed opacity-50'
                            : isCompleted
                              ? 'bg-[#11162a] hover:bg-[#FFB800]/20 border-[#FFB800]/70 hover:border-[#FFB800] text-white cursor-pointer active:scale-[0.99]'
                              : 'bg-[#0b0d1e] hover:bg-[#FFB800]/15 border-[#FFB800]/45 hover:border-[#FFB800] text-neutral-300 cursor-pointer active:scale-[0.99]'
                        }`}
                      >
                        <div className="min-w-0 leading-tight">
                          <div
                            className={`font-btn text-[11px] lg:text-xs font-black uppercase truncate ${
                              !isUnlocked
                                ? 'text-neutral-600'
                                : isCompleted
                                  ? 'text-white'
                                  : 'text-neutral-300'
                            }`}
                          >
                            {t(`Màn ${stage.id}`, `Stage ${stage.id}`)}
                          </div>
                          <div
                            className={`text-[9px] lg:text-[10px] truncate ${
                              !isUnlocked
                                ? 'text-neutral-600'
                                : isCompleted
                                  ? 'text-neutral-200'
                                  : 'text-neutral-400'
                            }`}
                          >
                            {stage.name}
                          </div>
                        </div>
                        {isUnlocked ? (
                          <ArrowRight
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isCompleted ? 'text-[#FFB800]' : 'text-[#FFB800]/75'
                            }`}
                          />
                        ) : (
                          <Lock className="w-3 h-3 text-neutral-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. CO-OP — Expands CO-OP A.I & CO-OP ONLINE */}
            <div
              data-testid="home-mode-card-coop"
              className={`relative neo-bevel-card rounded-xl lg:rounded-2xl border transition-colors duration-150 overflow-hidden flex flex-col ${
                expandedGroup === 'COOP'
                  ? 'border-[#00F0FF] neo-bevel-cyan'
                  : 'border-[#00F0FF]/60 hover:border-[#00F0FF]'
              }`}
            >
              <button
                type="button"
                data-testid="home-mode-coop-toggle"
                aria-expanded={expandedGroup === 'COOP'}
                disabled={isActionDisabled}
                onClick={() =>
                  setExpandedGroup((prev) => (prev === 'COOP' ? null : 'COOP'))
                }
                className="group relative w-full shrink-0 text-left px-3.5 py-2 sm:px-4 sm:py-2.5 lg:px-6 lg:py-4 flex flex-col justify-end h-[66px] sm:h-[76px] md:h-[104px] lg:h-[clamp(112px,17.5dvh,164px)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] transition-transform overflow-hidden"
              >
                {/* Full-Bleed Static Background (30% Reduced Brightness) + TV Signal Layer */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
                  <img
                    src="/coop.png"
                    alt=""
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover object-center tv-card-bg-static"
                  />
                  <div className="absolute inset-0 bg-[#050510]/30 transition-colors duration-200 group-hover:bg-[#050510]/15" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050510]/80 via-[#050510]/20 to-[#050510]/10" />
                  <div className="absolute inset-0 tv-card-scanlines opacity-40" />
                  <div
                    style={{ animationDelay: '-1.4s' }}
                    className="absolute inset-x-0 top-0 h-12 tv-card-scanline-sweep"
                  />
                  <div
                    style={{ animationDelay: '-2.1s' }}
                    className="absolute inset-x-0 top-[48%] h-2.5 tv-card-glitch-bar"
                  />
                </div>

                <div className="relative z-10 mt-auto flex items-center gap-2.5 lg:gap-4">
                  <span
                    data-testid="home-mode-coop-arrow"
                    className={`w-7 h-7 lg:w-12 lg:h-12 rounded-lg lg:rounded-xl border flex items-center justify-center text-[#00F0FF] transition-all duration-200 shrink-0 ${
                      expandedGroup === 'COOP'
                        ? 'rotate-180 bg-[#00F0FF]/25 border-[#00F0FF] shadow-[0_0_16px_rgba(0,240,255,0.65)]'
                        : 'bg-[#050510]/75 border-[#00F0FF]/60 shadow-[0_0_10px_rgba(0,240,255,0.25)] group-hover:bg-[#00F0FF]/20 group-hover:border-[#00F0FF] group-hover:shadow-[0_0_14px_rgba(0,240,255,0.5)]'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4 lg:w-6 lg:h-6" />
                  </span>
                  <h2
                    className={`font-btn text-xl sm:text-2xl lg:text-[2.6rem] font-black transition-colors uppercase tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] leading-tight ${
                      expandedGroup === 'COOP'
                        ? 'text-[#00F0FF]'
                        : 'text-[#EAF4FF] group-hover:text-[#00F0FF]'
                    }`}
                  >
                    CO-OP
                  </h2>
                </div>
              </button>

              {expandedGroup === 'COOP' && (
                <div
                  data-testid="home-coop-submodes"
                  className="relative z-10 px-2.5 py-2 lg:px-3.5 lg:py-2.5 border-t border-[#00F0FF]/25 bg-[#050510]/95 grid grid-cols-1 gap-1.5 lg:gap-2 overflow-hidden animate-neo-expand"
                >
                  <button
                    type="button"
                    data-testid="home-mode-card-coop-ai"
                    disabled={isActionDisabled}
                    onClick={() => handleCoopSubSelect('COOP_AI')}
                    className="w-full min-h-[40px] lg:min-h-[48px] px-3 py-2 lg:px-3.5 lg:py-2.5 rounded-lg bg-[#0b0d1e] hover:bg-[#00F0FF]/15 border border-[#00F0FF]/45 hover:border-[#00F0FF] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-2 lg:gap-3 min-w-0">
                      <Bot className="w-4 h-4 lg:w-5 lg:h-5 text-[#00F0FF] shrink-0" />
                      <div className="min-w-0">
                        <div className="font-btn text-xs sm:text-sm lg:text-base font-black text-white uppercase">
                          CO-OP P1 + A.I
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 lg:w-5 lg:h-5 text-[#00F0FF] shrink-0" />
                  </button>

                  <button
                    type="button"
                    data-testid="home-mode-card-coop-online"
                    disabled={isActionDisabled}
                    onClick={() => handleCoopSubSelect('COOP_ONLINE')}
                    className="w-full min-h-[40px] lg:min-h-[48px] px-3 py-2 lg:px-3.5 lg:py-2.5 rounded-lg bg-[#0b0d1e] hover:bg-emerald-500/15 border border-emerald-400/45 hover:border-emerald-400 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-2 lg:gap-3 min-w-0">
                      <Globe className="w-4 h-4 lg:w-5 lg:h-5 text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-btn text-xs sm:text-sm lg:text-base font-black text-white uppercase">
                          CO-OP P1 + P2 ONLINE
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 lg:w-5 lg:h-5 text-emerald-400 shrink-0" />
                  </button>
                </div>
              )}
            </div>

            {/* 3. VS — Expands P1 VS P2 & P1 + A.I VS P2 + A.I (2-Device Online Lobby) */}
            <div
              data-testid="home-mode-card-vs"
              className={`relative neo-bevel-card rounded-xl lg:rounded-2xl border transition-colors duration-150 overflow-hidden flex flex-col ${
                expandedGroup === 'VS'
                  ? 'border-[#FF0055] neo-bevel-red'
                  : 'border-[#FF0055]/60 hover:border-[#FF0055]'
              }`}
            >
              <button
                type="button"
                data-testid="home-mode-vs-toggle"
                aria-expanded={expandedGroup === 'VS'}
                disabled={isActionDisabled}
                onClick={() =>
                  setExpandedGroup((prev) => (prev === 'VS' ? null : 'VS'))
                }
                className="group relative w-full shrink-0 text-left px-3.5 py-2 sm:px-4 sm:py-2.5 lg:px-6 lg:py-4 flex flex-col justify-end h-[66px] sm:h-[76px] md:h-[104px] lg:h-[clamp(112px,17.5dvh,164px)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] transition-transform overflow-hidden"
              >
                {/* Full-Bleed Static Background (30% Reduced Brightness) + TV Signal Layer */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
                  <img
                    src="/vs.png"
                    alt=""
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover object-center tv-card-bg-static"
                  />
                  <div className="absolute inset-0 bg-[#050510]/30 transition-colors duration-200 group-hover:bg-[#050510]/15" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050510]/80 via-[#050510]/20 to-[#050510]/10" />
                  <div className="absolute inset-0 tv-card-scanlines opacity-40" />
                  <div
                    style={{ animationDelay: '-2.7s' }}
                    className="absolute inset-x-0 top-0 h-12 tv-card-scanline-sweep"
                  />
                  <div
                    style={{ animationDelay: '-3.6s' }}
                    className="absolute inset-x-0 top-[28%] h-2.5 tv-card-glitch-bar"
                  />
                </div>

                <div className="relative z-10 mt-auto flex items-center gap-2.5 lg:gap-4">
                  <span
                    data-testid="home-mode-vs-arrow"
                    className={`w-7 h-7 lg:w-12 lg:h-12 rounded-lg lg:rounded-xl border flex items-center justify-center text-[#FF0055] transition-all duration-200 shrink-0 ${
                      expandedGroup === 'VS'
                        ? 'rotate-180 bg-[#FF0055]/25 border-[#FF0055] shadow-[0_0_16px_rgba(255,0,85,0.65)]'
                        : 'bg-[#050510]/75 border-[#FF0055]/60 shadow-[0_0_10px_rgba(255,0,85,0.25)] group-hover:bg-[#FF0055]/20 group-hover:border-[#FF0055] group-hover:shadow-[0_0_14px_rgba(255,0,85,0.5)]'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4 lg:w-6 lg:h-6" />
                  </span>
                  <h2
                    className={`font-btn text-xl sm:text-2xl lg:text-[2.6rem] font-black transition-colors uppercase tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] leading-tight ${
                      expandedGroup === 'VS'
                        ? 'text-[#FF0055]'
                        : 'text-[#EAF4FF] group-hover:text-[#FF0055]'
                    }`}
                  >
                    VS
                  </h2>
                </div>
              </button>

              {expandedGroup === 'VS' && (
                <div
                  data-testid="home-vs-submodes"
                  className="relative z-10 px-2.5 py-2 lg:px-3.5 lg:py-2.5 border-t border-[#FF0055]/25 bg-[#050510]/95 grid grid-cols-1 gap-1.5 lg:gap-2 overflow-hidden animate-neo-expand"
                >
                  <button
                    type="button"
                    data-testid="lobby-vs-p1-p2-btn"
                    disabled={isActionDisabled || !onStartVsMatch}
                    onClick={() => handleVsSubSelect('VS_P1_P2')}
                    className="w-full min-h-[40px] lg:min-h-[48px] px-3 py-2 lg:px-3.5 lg:py-2.5 rounded-lg bg-[#0b0d1e] hover:bg-[#FF0055]/15 border border-[#FF0055]/45 hover:border-[#FF0055] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-50 active:scale-[0.99]"
                  >
                    <div className="min-w-0">
                      <div className="font-btn text-xs sm:text-sm lg:text-base font-black text-white uppercase flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 lg:w-3 lg:h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: VS_TANK_COLOR_SPEC.P1.hex }}
                        />
                        <span>P1 VS P2</span>
                        <span
                          className="w-2.5 h-2.5 lg:w-3 lg:h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: VS_TANK_COLOR_SPEC.P2.hex }}
                        />
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 lg:w-5 lg:h-5 text-[#FF0055] shrink-0" />
                  </button>

                  <button
                    type="button"
                    data-testid="lobby-vs-ai-btn"
                    disabled={isActionDisabled || !onStartVsMatch}
                    onClick={() => handleVsSubSelect('VS_P1_AI_P2_AI')}
                    className="w-full min-h-[40px] lg:min-h-[48px] px-3 py-2 lg:px-3.5 lg:py-2.5 rounded-lg bg-[#0b0d1e] hover:bg-[#FF0055]/15 border border-[#FF0055]/45 hover:border-[#FF0055] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-50 active:scale-[0.99]"
                  >
                    <div className="min-w-0">
                      <div className="font-btn text-xs sm:text-sm lg:text-base font-black text-white uppercase flex items-center gap-1.5 flex-wrap">
                        <span
                          className="w-2.5 h-2.5 lg:w-3 lg:h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: VS_TANK_COLOR_SPEC.P1.hex }}
                        />
                        <span
                          className="w-2.5 h-2.5 lg:w-3 lg:h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: VS_TANK_COLOR_SPEC.P1.hex }}
                        />
                        <span>P1 + A.I VS P2 + A.I</span>
                        <span
                          className="w-2.5 h-2.5 lg:w-3 lg:h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: VS_TANK_COLOR_SPEC.P2.hex }}
                        />
                        <span
                          className="w-2.5 h-2.5 lg:w-3 lg:h-3 rounded-xs shrink-0"
                          style={{ backgroundColor: VS_TANK_COLOR_SPEC.P2.hex }}
                        />
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 lg:w-5 lg:h-5 text-[#FF0055] shrink-0" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full border-t border-neutral-800 bg-[#050510]/90 px-4 py-1.5 text-center text-xs text-[#687386] shrink-0">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-3">
          <span>© 2026 Bắn Tank Online</span>
        </div>
      </footer>
    </div>
  );
};
