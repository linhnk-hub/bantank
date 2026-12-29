/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  Shield,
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
import { VS_ARENA_MAP } from '../core/vsMap.ts';
import { useLanguage } from '../core/i18n.ts';
import { getSessionBadgeInfo } from './AuthSessionBanner.tsx';
import { TopMenuActionDrawer } from './TopMenuActionDrawer.tsx';
import { GameLogo } from './GameLogo.tsx';
import { TacticalConsoleFrame } from './TacticalConsoleFrame.tsx';
import { StageMapMiniPreview } from './StageMapMiniPreview.tsx';
import { TacticalButton } from './TacticalButton.tsx';
import type { VsMode } from '../core/vsTypes.ts';
import {
  SELECT_ON_ASSET,
  useSelectOffAsset,
} from '../core/responsivePanel.ts';

export type LobbyCardMode = 'SOLO' | 'COOP_AI' | 'COOP_ONLINE';
type ModeTab = 'SOLO' | 'COOP' | 'VS';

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
  footerOnlineSlot?: React.ReactNode;
}

const SingleTankIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 20" fill="none" className={className} aria-hidden="true">
    <path d="M16 6h14v2.5H16z" fill="currentColor" opacity="0.95" />
    <path d="M8 6.5c0-1.1.9-2 2-2h7.5c1.1 0 2 .9 2 2V10H8V6.5z" fill="currentColor" />
    <rect x="3" y="10" width="21" height="4.5" rx="2" fill="currentColor" />
    <rect x="1.5" y="13.5" width="24" height="4.5" rx="2.25" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="5" cy="15.75" r="1" fill="currentColor" />
    <circle cx="9.5" cy="15.75" r="1" fill="currentColor" />
    <circle cx="14" cy="15.75" r="1" fill="currentColor" />
    <circle cx="18.5" cy="15.75" r="1" fill="currentColor" />
    <circle cx="22.5" cy="15.75" r="1" fill="currentColor" />
  </svg>
);

const DualTankIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-5' }) => (
  <svg viewBox="0 0 38 20" fill="none" className={className} aria-hidden="true">
    <g opacity="0.58">
      <path d="M22 4.5h12v2H22z" fill="currentColor" />
      <rect x="16" y="3.5" width="8" height="4.5" rx="1.2" fill="currentColor" />
      <rect x="12" y="8" width="16" height="3.5" rx="1.75" fill="currentColor" />
    </g>
    <g>
      <path d="M14 8.5h11v2H14z" fill="currentColor" />
      <rect x="7" y="7" width="8.5" height="4.5" rx="1.3" fill="currentColor" />
      <rect x="2.5" y="11.5" width="18" height="4" rx="2" fill="currentColor" />
      <rect x="1.5" y="14.5" width="20" height="3.8" rx="1.9" stroke="currentColor" strokeWidth="1.4" />
    </g>
  </svg>
);

const CrossedSwordsIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M4 20l4.5-4.5" />
    <path d="M6.5 13.5l4 4" />
    <path d="M9.5 14.5L19 5l1-1-1 1-4.5 1.5L7.5 13.5" />
    <path d="M20 20l-4.5-4.5" />
    <path d="M17.5 13.5l-4 4" />
    <path d="M14.5 14.5L5 5 4 4l1 1 4.5 1.5 7 7" />
  </svg>
);

interface TankSpriteEntry {
  src: string;
  label: string;
  labelColorClass: string;
}

interface ShowcaseProfile {
  sprites: TankSpriteEntry[];
  isVsFormation?: boolean;
  unitLabelVi: string;
  unitLabelEn: string;
}

const SHOWCASE_PROFILES: Record<'SOLO' | 'COOP_AI' | 'COOP_ONLINE' | 'VS_P1_P2' | 'VS_P1_AI_P2_AI', ShowcaseProfile> = {
  SOLO: {
    sprites: [
      { src: '/assets/tanks/p1/p1_up.png', label: 'P1', labelColorClass: 'text-[#ff7070]' },
    ],
    unitLabelVi: 'Xe tăng P1',
    unitLabelEn: 'Player 1 Tank',
  },
  COOP_AI: {
    sprites: [
      { src: '/assets/tanks/p1/p1_up.png', label: 'P1', labelColorClass: 'text-[#ff7070]' },
      { src: '/assets/tanks/ai-p1/ai_p1_up.png', label: 'A.I', labelColorClass: 'text-[#6ee7ff]' },
    ],
    unitLabelVi: 'P1 + A.I',
    unitLabelEn: 'P1 + A.I',
  },
  COOP_ONLINE: {
    sprites: [
      { src: '/assets/tanks/p1/p1_up.png', label: 'P1', labelColorClass: 'text-[#ff7070]' },
      { src: '/assets/tanks/p2/p2_up.png', label: 'P2', labelColorClass: 'text-[#ffd84d]' },
    ],
    unitLabelVi: 'P1 + P2 Online',
    unitLabelEn: 'P1 + P2 Online',
  },
  VS_P1_P2: {
    sprites: [
      { src: '/assets/tanks/p1/p1_right.png', label: 'P1', labelColorClass: 'text-[#ff7070]' },
      { src: '/assets/tanks/p2/p2_left.png', label: 'P2', labelColorClass: 'text-[#ffd84d]' },
    ],
    isVsFormation: true,
    unitLabelVi: 'P1 vs P2',
    unitLabelEn: 'P1 vs P2',
  },
  VS_P1_AI_P2_AI: {
    sprites: [
      { src: '/assets/tanks/p1/p1_right.png', label: 'P1', labelColorClass: 'text-[#ff7070]' },
      { src: '/assets/tanks/ai-p1/ai_p1_right.png', label: 'AI 1', labelColorClass: 'text-[#6ee7ff]' },
      { src: '/assets/tanks/p2/p2_left.png', label: 'P2', labelColorClass: 'text-[#ffd84d]' },
      { src: '/assets/tanks/ai-p2/ai_p2_left.png', label: 'AI 2', labelColorClass: 'text-[#ffd84d]' },
    ],
    isVsFormation: true,
    unitLabelVi: 'P1-A.I vs P2-A.I',
    unitLabelEn: 'P1-A.I vs P2-A.I',
  },
}; 

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  user,
  session,
  isProcessing,
  selectedLobbyMode,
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
  footerOnlineSlot,
}) => {
  const { lang, t } = useLanguage();
  const avatarManager = AvatarManager.getInstance();
  const playerStatsMgr = PlayerStatsManager.getInstance();
  const levelMgr = PlayerLevelManager.getInstance();
  const effectiveUid = user.uid || '';

  const [avatarError, setAvatarError] = useState(false);
  const [showcaseImgError, setShowcaseImgError] = useState<Record<string, boolean>>({});
  const [panelImgError, setPanelImgError] = useState<Record<string, boolean>>({});
  const markPanelError = (key: string) =>
    setPanelImgError((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  const selectOff = useSelectOffAsset();
  const [isTopMenuOpen, setIsTopMenuOpen] = useState(false);
  const [, setAvatarTick] = useState(0);
  const [playerStats, setPlayerStats] = useState(() =>
    playerStatsMgr.getPlayerStatisticsSnapshot(effectiveUid)
  );
  const [levelProgress, setLevelProgress] = useState<PlayerLevelProgressInfo>(() =>
    levelMgr.getLevelProgressForUid(effectiveUid)
  );

  const initialTab: ModeTab =
    selectedLobbyMode === 'COOP_AI' || selectedLobbyMode === 'COOP_ONLINE' ? 'COOP' : 'SOLO';
  const [activeTab, setActiveTab] = useState<ModeTab>(initialTab);
  const [selectedCoopSubMode, setSelectedCoopSubMode] = useState<'COOP_AI' | 'COOP_ONLINE'>(
    selectedLobbyMode === 'COOP_ONLINE' ? 'COOP_ONLINE' : 'COOP_AI'
  );
  const [selectedVsSubMode, setSelectedVsSubMode] = useState<VsMode>('VS_P1_P2');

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

  const [selectedStageId, setSelectedStageId] = useState<number>(1);

  useEffect(() => {
    if (!isSuperAdmin && selectedStageId > soloUnlockedStage) {
      setSelectedStageId(soloUnlockedStage);
    }
  }, [isSuperAdmin, soloUnlockedStage, selectedStageId]);

  const activeCampaignStage =
    soloStages.find((s) => s.id === selectedStageId) || soloStages[0];

  const isSelectedStageUnlocked =
    activeTab !== 'SOLO' || isSuperAdmin || activeCampaignStage.id <= soloUnlockedStage;

  const activeMapMatrix = activeTab === 'VS' ? VS_ARENA_MAP : activeCampaignStage.map;
  const formattedStageNum = String(activeCampaignStage.id).padStart(2, '0');
  const activeMapCaption =
    activeTab === 'VS'
      ? t('Đấu Trường', 'Arena')
      : `${formattedStageNum}: ${activeCampaignStage.name}`;

  const activeShowcaseKey =
    activeTab === 'SOLO'
      ? 'SOLO'
      : activeTab === 'COOP'
        ? selectedCoopSubMode
        : selectedVsSubMode;
  const showcaseProfile = SHOWCASE_PROFILES[activeShowcaseKey];
  const activeImgBroken = Boolean(showcaseImgError[activeShowcaseKey]);

  const handleTabSelect = (tab: ModeTab) => {
    setActiveTab(tab);
    if (tab === 'SOLO') {
      onSelectLobbyMode('SOLO');
    } else if (tab === 'COOP') {
      onSelectLobbyMode(selectedCoopSubMode);
    }
  };

  const handleCoopSubSelect = (mode: 'COOP_AI' | 'COOP_ONLINE') => {
    setSelectedCoopSubMode(mode);
    setActiveTab('COOP');
    onSelectLobbyMode(mode);
  };

  const handleStageStep = (delta: number) => {
    if (!soloStages.length) return;
    const maxAllowed = activeTab === 'SOLO' && !isSuperAdmin ? soloUnlockedStage : soloStages.length;
    setSelectedStageId((prev) => {
      const next = prev + delta;
      if (next < 1) return maxAllowed;
      if (next > maxAllowed) return 1;
      return next;
    });
  };

  const handleStagePick = (stageId: number) => {
    if (activeTab === 'SOLO' && !isSuperAdmin && stageId > soloUnlockedStage) return;
    setSelectedStageId(stageId);
  };

  const handleLaunchBattle = () => {
    if (isActionDisabled) return;
    if (activeTab === 'SOLO') {
      if (!isSuperAdmin && activeCampaignStage.id > soloUnlockedStage) return;
      onSelectLobbyMode('SOLO');
      if (onStartSoloDirect) {
        onStartSoloDirect(activeCampaignStage.id);
      } else {
        onConfirmMode('SOLO');
      }
      return;
    }
    if (activeTab === 'COOP') {
      onSelectLobbyMode(selectedCoopSubMode);
      onConfirmMode(selectedCoopSubMode);
      return;
    }
    onStartVsMatch?.(selectedVsSubMode);
  };

  const canLaunch =
    !isActionDisabled &&
    isSelectedStageUnlocked &&
    (activeTab !== 'VS' || Boolean(onStartVsMatch));

  return (
    <TacticalConsoleFrame>
      <div
        data-testid="mode-selection-root"
        className="relative h-full w-full flex flex-col justify-between text-[#EAF4FF] select-none overflow-hidden pb-[max(0.15rem,env(safe-area-inset-bottom))]"
      >
        {/* Top Armored Header Bar — tucked inside panel chamber clearing corner cyan brackets */}
        <header className="relative z-20 shrink-0 mx-3 sm:mx-8 border-b border-[#5b87ab]/30 bg-[#08121d]/40 px-2 sm:px-3 pt-5 pb-2 sm:py-2">
          <div className="w-full flex items-center justify-between gap-2 min-w-0">
            {/* Left: Avatar Ring + Display Name + Rank Tag */}
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`${
                  isTopMenuOpen ? 'hidden sm:flex' : 'flex'
                } items-center gap-2 min-w-0`}
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full p-[2px] bg-gradient-to-b from-[#a7c2dc] via-[#4a6178] to-[#1c2836] shadow-[0_2px_6px_rgba(0,0,0,0.7)] shrink-0 flex items-center justify-center">
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#0e1722] flex items-center justify-center">
                    {resolvedAvatarUrl && !avatarError ? (
                      <img
                        src={resolvedAvatarUrl}
                        alt={displayLabel}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarError(true)}
                      />
                    ) : (
                      <UserCheck className="w-4 h-4 text-[#7bdfff]" />
                    )}
                  </div>
                </div>

                <span className="inline-flex items-baseline font-bold text-[#f3f7fc] text-xs sm:text-sm min-w-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                  <span className="truncate max-w-[115px] xs:max-w-[160px] sm:max-w-[230px]">
                    {displayLabel}
                  </span>
                  {roleTrademarkBadge && (
                    <sup
                      data-testid="role-trademark-badge"
                      className="ml-0.5 text-[9px] font-black leading-none text-[#ffb82e] select-none shrink-0"
                    >
                      {roleTrademarkBadge}
                    </sup>
                  )}
                </span>

                <span
                  data-testid="top-menu-player-level"
                  className="inline-flex items-center px-2 py-0.5 rounded bg-[#2a1d0b]/90 border border-[#d69128]/75 text-[10px] sm:text-xs font-bold text-[#ffcb66] shrink-0 shadow-[inset_0_1px_0_rgba(255,220,145,0.2)]"
                  title={playerStats.levelSystemLabel}
                >
                  {rankDisplayLabel}
                </span>

                {badgeInfo.label && (
                  <span
                    className={`hidden md:inline-block text-[10px] px-2 py-0.5 rounded font-medium shrink-0 ${badgeInfo.badgeStyle}`}
                  >
                    {badgeInfo.label}
                  </span>
                )}
              </div>

              {session.status === 'NO_SESSION' && onRetryAcquire && (
                <TacticalButton
                  variant="primary"
                  size="sm"
                  onClick={onRetryAcquire}
                  disabled={isProcessing}
                  className="shrink-0 w-[108px]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                  <span>{t('Kết nối', 'Connect')}</span>
                </TacticalButton>
              )}
            </div>

            {/* Right: Existing Hamburger Action Drawer */}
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

        {/* Compact Centered Console Body (no vertical void stretching) */}
        <main className="relative z-10 flex-1 min-h-0 w-full max-w-[660px] lg:max-w-[700px] mx-auto px-2.5 sm:px-5 py-1 sm:py-2 flex flex-col items-center justify-center gap-1.5 sm:gap-2 overflow-hidden">
          {/* 1. Hero Brand Row + 2. Riveted Stats Plaque */}
          <div
            data-testid="mode-selection-hero"
            className="w-full shrink-0 flex flex-col items-center gap-1.5 sm:gap-2"
          >
            <div className="flex items-center justify-center gap-3 sm:gap-4 max-w-full">
              <GameLogo
                sheen
                className="unified-game-logo logo-inline-row mode-select-logo drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
              />
              <h1
                data-testid="home-hero-title"
                className="font-btn text-[clamp(1.38rem,5.4vw,2.25rem)] sm:text-[clamp(1.88rem,4.2vw,2.65rem)] font-black uppercase leading-[1.24] tracking-normal text-left pr-1"
              >
                <span className="block py-0.5 tactical-title-gradient-sheen">
                  {t('CHIẾN TRƯỜNG', 'LEGENDARY')}
                </span>
                <span className="block py-0.5 tactical-title-gradient-sheen">
                  {t('HUYỀN THOẠI', 'BATTLEFIELD')}
                </span>
              </h1>
            </div>

            {/* Riveted 3-Column Armored Stats Plaque (/panel/info.png — natural 1029:309 ratio) */}
            <div
              data-testid="home-header-stats-bar"
              className={`relative w-full max-w-[332px] sm:max-w-[392px] flex items-center justify-center ${
                panelImgError.info
                  ? 'tactical-stats-plaque px-3 sm:px-4 py-2'
                  : 'aspect-[1029/309]'
              }`}
            >
              {!panelImgError.info ? (
                <img
                  src="/panel/info.webp"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  draggable={false}
                  onError={() => markPanelError('info')}
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.62)]"
                />
              ) : (
                <>
                  <span aria-hidden="true" className="tactical-rivet absolute top-1.5 left-2" />
                  <span aria-hidden="true" className="tactical-rivet absolute top-1.5 right-2" />
                  <span aria-hidden="true" className="tactical-rivet absolute bottom-1.5 left-2" />
                  <span aria-hidden="true" className="tactical-rivet absolute bottom-1.5 right-2" />
                </>
              )}

              <div
                className={`relative z-10 w-full grid grid-cols-3 divide-x divide-[#5a738d]/45 ${
                  panelImgError.info ? '' : 'px-[7%] py-[6%]'
                }`}
              >
                <div className="flex flex-col items-center justify-center px-1 sm:px-2 gap-0.5 sm:gap-1">
                  <span className="text-[10px] sm:text-xs font-semibold text-slate-200 leading-none whitespace-nowrap">
                    {t('Quân hàm', 'Rank')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-btn font-black text-xs sm:text-sm text-[#ffcb66] leading-tight whitespace-nowrap">
                    <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#f09e28] fill-[#f09e28]/25 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[76px] sm:max-w-none">{rankDisplayLabel}</span>
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center px-1 sm:px-2 gap-0.5 sm:gap-1">
                  <span className="text-[10px] sm:text-xs font-semibold text-slate-200 leading-none whitespace-nowrap">
                    {t('Kinh nghiệm', 'Experience')}
                  </span>
                  <span className="font-hud font-black text-xs sm:text-sm text-[#54ecff] tabular-nums leading-tight whitespace-nowrap">
                    {levelProgress.xpVerificationStatus === 'VERIFIED' && levelProgress.totalXp !== null
                      ? `${levelProgress.totalXp} XP`
                      : '--'}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center px-1 sm:px-2 gap-0.5 sm:gap-1">
                  <span className="text-[10px] sm:text-xs font-semibold text-slate-200 leading-none whitespace-nowrap">
                    {t('Sao', 'Stars')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-hud font-black text-xs sm:text-sm text-[#ffeaad] tabular-nums leading-tight">
                    <span>{levelProgress.starBalance}</span>
                    <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#ffb82e] fill-[#ffb82e] shrink-0" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. 3-Tab Mode Selector Bar (enlarged ergonomic tap height & bold text) */}
          <div
            role="tablist"
            aria-label={t('Chế độ chơi', 'Game modes')}
            className="w-full shrink-0 grid grid-cols-3 gap-1.5 sm:gap-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'SOLO'}
              data-testid="home-mode-solo-btn"
              disabled={isActionDisabled}
              onClick={() => handleTabSelect('SOLO')}
              className={`relative w-full min-h-[46px] sm:min-h-[54px] flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 font-btn text-sm sm:text-lg font-black uppercase tracking-wider transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
                activeTab === 'SOLO'
                  ? panelImgError.selectOn
                    ? 'rounded-sm border border-[#54ecff] tactical-tab-active-cyan text-white'
                    : 'bg-transparent text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.62)]'
                  : panelImgError.selectOff
                    ? 'rounded-sm border border-[#4a6075]/75 bg-[#15202d]/85 text-slate-300 hover:text-white'
                    : 'bg-transparent text-slate-300 hover:text-white drop-shadow-[0_3px_8px_rgba(0,0,0,0.5)]'
              }`}
            >
              {activeTab === 'SOLO' && !panelImgError.selectOn && (
                <img
                  src={SELECT_ON_ASSET}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  onError={() => markPanelError('selectOn')}
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-fill"
                />
              )}
              {activeTab !== 'SOLO' && !panelImgError.selectOff && (
                <img
                  src={selectOff.src}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  onError={() =>
                    selectOff.isFallback ? markPanelError('selectOff') : selectOff.markError()
                  }
                  style={
                    selectOff.isFallback
                      ? { filter: 'saturate(0.32) brightness(0.92)' }
                      : undefined
                  }
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-fill"
                />
              )}
              <SingleTankIcon className={`relative z-10 w-4 h-3 sm:w-6 sm:h-4 shrink-0 ${activeTab === 'SOLO' ? 'text-[#7ef2ff]' : 'text-slate-400'}`} />
              <span className="relative z-10 leading-none">SOLO</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'COOP'}
              data-testid="home-mode-coop-toggle"
              disabled={isActionDisabled}
              onClick={() => handleTabSelect('COOP')}
              className={`relative w-full min-h-[46px] sm:min-h-[54px] flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 font-btn text-sm sm:text-lg font-black uppercase tracking-wider transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
                activeTab === 'COOP'
                  ? panelImgError.selectOn
                    ? 'rounded-sm border border-emerald-400 bg-emerald-900/75 shadow-[0_0_14px_rgba(52,211,153,0.45)] text-white'
                    : 'bg-transparent text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.62)]'
                  : panelImgError.selectOff
                    ? 'rounded-sm border border-[#4a6075]/75 bg-[#15202d]/85 text-slate-300 hover:text-white'
                    : 'bg-transparent text-slate-300 hover:text-white drop-shadow-[0_3px_8px_rgba(0,0,0,0.5)]'
              }`}
            >
              {activeTab === 'COOP' && !panelImgError.selectOn && (
                <img
                  src={SELECT_ON_ASSET}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  onError={() => markPanelError('selectOn')}
                  style={{ filter: 'hue-rotate(-52deg) saturate(1.28) brightness(1.04)' }}
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-fill"
                />
              )}
              {activeTab !== 'COOP' && !panelImgError.selectOff && (
                <img
                  src={selectOff.src}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  onError={() =>
                    selectOff.isFallback ? markPanelError('selectOff') : selectOff.markError()
                  }
                  style={
                    selectOff.isFallback
                      ? { filter: 'saturate(0.32) brightness(0.92)' }
                      : undefined
                  }
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-fill"
                />
              )}
              <DualTankIcon className={`relative z-10 w-5 h-3.5 sm:w-7 sm:h-4 shrink-0 ${activeTab === 'COOP' ? 'text-emerald-300' : 'text-slate-400'}`} />
              <span className="relative z-10 leading-none">CO-OP</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'VS'}
              data-testid="home-mode-vs-toggle"
              disabled={isActionDisabled}
              onClick={() => handleTabSelect('VS')}
              className={`relative w-full min-h-[46px] sm:min-h-[54px] flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 font-btn text-sm sm:text-lg font-black uppercase tracking-wider transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
                activeTab === 'VS'
                  ? panelImgError.selectOn
                    ? 'rounded-sm border border-[#ff5682] tactical-tab-active-red text-white'
                    : 'bg-transparent text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.62)]'
                  : panelImgError.selectOff
                    ? 'rounded-sm border border-[#4a6075]/75 bg-[#15202d]/85 text-slate-300 hover:text-white'
                    : 'bg-transparent text-slate-300 hover:text-white drop-shadow-[0_3px_8px_rgba(0,0,0,0.5)]'
              }`}
            >
              {activeTab === 'VS' && !panelImgError.selectOn && (
                <img
                  src={SELECT_ON_ASSET}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  onError={() => markPanelError('selectOn')}
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-fill"
                  style={{ filter: 'hue-rotate(148deg) saturate(1.3)' }}
                />
              )}
              {activeTab !== 'VS' && !panelImgError.selectOff && (
                <img
                  src={selectOff.src}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  onError={() =>
                    selectOff.isFallback ? markPanelError('selectOff') : selectOff.markError()
                  }
                  style={
                    selectOff.isFallback
                      ? { filter: 'saturate(0.32) brightness(0.92)' }
                      : undefined
                  }
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-fill"
                />
              )}
              <CrossedSwordsIcon className={`relative z-10 w-3.5 h-3.5 sm:w-[18px] sm:h-[18px] shrink-0 ${activeTab === 'VS' ? 'text-[#ff85a4]' : 'text-slate-400'}`} />
              <span className="relative z-10 leading-none">VS</span>
            </button>
          </div>

          {/* 4. Unified Armored Detail Panels (/panel/detail.png for both Map & Selected Tank) */}
          <div className="relative w-full max-w-[600px] shrink-0 grid grid-cols-2 gap-2 sm:gap-3.5 items-center justify-items-center">
            {/* LEFT PANEL: MÀN CHƠI */}
            <section
              aria-label={t('Màn chơi', 'Stage')}
              className={`relative flex flex-col w-full max-w-[274px] aspect-[779/828] overflow-hidden ${
                panelImgError.detail
                  ? 'rounded-sm tactical-panel-frame border border-[#3ee6ff]/55'
                  : ''
              }`}
            >
              {!panelImgError.detail && (
                <img
                  src="/panel/detail.webp"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  draggable={false}
                  onError={() => markPanelError('detail')}
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.68)]"
                />
              )}

              {/* Header positioned inside the slanted cyan header tab (no leading icon) */}
              <div
                className={
                  panelImgError.detail
                    ? 'tactical-panel-header-cyan px-2 sm:px-2.5 py-1 flex items-center shrink-0'
                    : 'absolute top-[5.8%] left-[10.5%] w-[58%] h-[9%] z-10 flex items-center'
                }
              >
                <span className="font-btn text-[10px] xs:text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#e2faff] truncate leading-none">
                  {t('MÀN CHƠI', 'STAGE')}
                </span>
              </div>

              {/* Tight Square Map Viewport inside armored inner body */}
              <div
                className={`relative z-10 w-full h-full min-h-0 flex flex-col items-center justify-between gap-1.5 overflow-hidden ${
                  panelImgError.detail ? 'p-1.5 sm:p-2' : 'pt-[19%] pb-[8%] px-[8.5%]'
                }`}
              >
                <div className="w-full flex-1 min-h-0 flex items-center justify-center overflow-hidden">
                  <div className="h-full max-h-full aspect-square max-w-full">
                    <StageMapMiniPreview
                      map={activeMapMatrix}
                      theme="tactical"
                      responsive
                      showSpawns
                      locked={!isSelectedStageUnlocked}
                    />
                  </div>
                </div>

                {/* Highlighted Map Stepper Bar */}
                <div className="w-full shrink-0 flex items-center justify-between gap-1 px-1 py-0.5 sm:py-1 rounded border border-[#3ee6ff]/70 bg-[#0b2338]/92 shadow-[0_0_10px_rgba(62,230,255,0.22),inset_0_1px_0_rgba(126,242,255,0.25)]">
                  {activeTab !== 'VS' ? (
                    <button
                      type="button"
                      onClick={() => handleStageStep(-1)}
                      aria-label={t('Màn trước', 'Previous stage')}
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded border border-[#54ecff]/75 bg-[#103450] hover:bg-[#194d75] text-[#9ff4ff] flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95"
                    >
                      <ChevronLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                  ) : (
                    <span className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                  )}

                  <span className="font-btn text-[9px] xs:text-[10px] sm:text-[11px] font-bold text-[#e8fcff] truncate text-center leading-tight px-0.5">
                    {activeMapCaption}
                  </span>

                  {activeTab !== 'VS' ? (
                    <button
                      type="button"
                      onClick={() => handleStageStep(1)}
                      aria-label={t('Màn sau', 'Next stage')}
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded border border-[#54ecff]/75 bg-[#103450] hover:bg-[#194d75] text-[#9ff4ff] flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95"
                    >
                      <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                  ) : (
                    <span className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                  )}
                </div>
              </div>
            </section>

            {/* RIGHT PANEL: THÔNG TIN (shares /panel/detail.png with Stage panel) */}
            <section
              aria-label={t('Thông tin', 'Info')}
              className={`relative flex flex-col w-full max-w-[274px] aspect-[779/828] overflow-hidden ${
                panelImgError.detail
                  ? 'rounded-sm tactical-panel-frame border border-[#3ee6ff]/55'
                  : ''
              }`}
            >
              {!panelImgError.detail && (
                <img
                  src="/panel/detail.webp"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  draggable={false}
                  onError={() => markPanelError('detail')}
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.68)]"
                />
              )}

              {/* Header positioned inside the slanted cyan header tab (no leading icon) */}
              <div
                className={
                  panelImgError.detail
                    ? 'tactical-panel-header-cyan px-2 sm:px-2.5 py-1 flex items-center shrink-0'
                    : 'absolute top-[5.8%] left-[10.5%] w-[60%] h-[9%] z-10 flex items-center'
                }
              >
                <span className="font-btn text-[10px] xs:text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#e2faff] truncate leading-none">
                  {t('THÔNG TIN', 'INFO')}
                </span>
              </div>

              {/* Tank Showcase + Unified Highlighted Sub-Mode Stepper */}
              <div
                className={`relative z-10 w-full h-full min-h-0 flex flex-col items-center justify-between gap-1.5 overflow-hidden ${
                  panelImgError.detail ? 'p-1.5 sm:p-2 bg-[#0d1826]' : 'pt-[19%] pb-[8%] px-[8.5%]'
                }`}
              >
                <div className="relative w-full h-full flex-1 min-h-0 flex items-center justify-center overflow-hidden">
                  {/* Flat Perspective Cyan Holographic Radar Disc directly under treads */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[6%] bottom-[6%] h-[44%] rounded-full tactical-radar-disc opacity-85"
                  />

                  {!activeImgBroken ? (
                    activeShowcaseKey === 'VS_P1_AI_P2_AI' ? (
                      <div className="relative z-10 w-full h-full flex items-center justify-center gap-1.5 sm:gap-3 px-0.5">
                        <div className="flex flex-col items-center gap-1">
                          <div className="flex flex-col items-center">
                            <span className="relative inline-flex shrink-0">
                              <img
                                src={showcaseProfile.sprites[0].src}
                                alt="P1"
                                decoding="async"
                                onError={() =>
                                  setShowcaseImgError((prev) => ({
                                    ...prev,
                                    [activeShowcaseKey]: true,
                                  }))
                                }
                                className="w-8 h-8 sm:w-11 sm:h-11 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 tactical-masked-tank-sheen mix-blend-screen"
                                style={{
                                  WebkitMaskImage: `url(${showcaseProfile.sprites[0].src})`,
                                  maskImage: `url(${showcaseProfile.sprites[0].src})`,
                                  WebkitMaskSize: 'contain',
                                  maskSize: 'contain',
                                  WebkitMaskRepeat: 'no-repeat',
                                  maskRepeat: 'no-repeat',
                                  WebkitMaskPosition: 'center',
                                  maskPosition: 'center',
                                }}
                              />
                            </span>
                            <span className={`font-hud text-[8px] sm:text-[9.5px] font-black leading-none mt-0.5 ${showcaseProfile.sprites[0].labelColorClass}`}>
                              {showcaseProfile.sprites[0].label}
                            </span>
                          </div>
                          <div className="flex flex-col items-center">
                            <span className="relative inline-flex shrink-0">
                              <img
                                src={showcaseProfile.sprites[1].src}
                                alt="AI 1"
                                decoding="async"
                                className="w-7 h-7 sm:w-10 sm:h-10 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 tactical-masked-tank-sheen mix-blend-screen"
                                style={{
                                  WebkitMaskImage: `url(${showcaseProfile.sprites[1].src})`,
                                  maskImage: `url(${showcaseProfile.sprites[1].src})`,
                                  WebkitMaskSize: 'contain',
                                  maskSize: 'contain',
                                  WebkitMaskRepeat: 'no-repeat',
                                  maskRepeat: 'no-repeat',
                                  WebkitMaskPosition: 'center',
                                  maskPosition: 'center',
                                }}
                              />
                            </span>
                            <span className={`font-hud text-[8px] sm:text-[9.5px] font-black leading-none mt-0.5 ${showcaseProfile.sprites[1].labelColorClass}`}>
                              {showcaseProfile.sprites[1].label}
                            </span>
                          </div>
                        </div>

                        <span className="font-btn text-[10px] sm:text-sm font-black text-[#ff7a9e] drop-shadow-[0_0_8px_rgba(255,79,125,0.6)]">
                          VS
                        </span>

                        <div className="flex flex-col items-center gap-1">
                          <div className="flex flex-col items-center">
                            <span className="relative inline-flex shrink-0">
                              <img
                                src={showcaseProfile.sprites[2].src}
                                alt="P2"
                                decoding="async"
                                className="w-8 h-8 sm:w-11 sm:h-11 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 tactical-masked-tank-sheen mix-blend-screen"
                                style={{
                                  WebkitMaskImage: `url(${showcaseProfile.sprites[2].src})`,
                                  maskImage: `url(${showcaseProfile.sprites[2].src})`,
                                  WebkitMaskSize: 'contain',
                                  maskSize: 'contain',
                                  WebkitMaskRepeat: 'no-repeat',
                                  maskRepeat: 'no-repeat',
                                  WebkitMaskPosition: 'center',
                                  maskPosition: 'center',
                                }}
                              />
                            </span>
                            <span className={`font-hud text-[8px] sm:text-[9.5px] font-black leading-none mt-0.5 ${showcaseProfile.sprites[2].labelColorClass}`}>
                              {showcaseProfile.sprites[2].label}
                            </span>
                          </div>
                          <div className="flex flex-col items-center">
                            <span className="relative inline-flex shrink-0">
                              <img
                                src={showcaseProfile.sprites[3].src}
                                alt="AI 2"
                                decoding="async"
                                className="w-7 h-7 sm:w-10 sm:h-10 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 tactical-masked-tank-sheen mix-blend-screen"
                                style={{
                                  WebkitMaskImage: `url(${showcaseProfile.sprites[3].src})`,
                                  maskImage: `url(${showcaseProfile.sprites[3].src})`,
                                  WebkitMaskSize: 'contain',
                                  maskSize: 'contain',
                                  WebkitMaskRepeat: 'no-repeat',
                                  maskRepeat: 'no-repeat',
                                  WebkitMaskPosition: 'center',
                                  maskPosition: 'center',
                                }}
                              />
                            </span>
                            <span className={`font-hud text-[8px] sm:text-[9.5px] font-black leading-none mt-0.5 ${showcaseProfile.sprites[3].labelColorClass}`}>
                              {showcaseProfile.sprites[3].label}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative z-10 w-full h-full flex items-center justify-center gap-1.5 sm:gap-3.5 px-0.5">
                        {showcaseProfile.sprites.map((sp, idx) => (
                          <React.Fragment key={sp.src}>
                            {idx === 1 && showcaseProfile.isVsFormation && (
                              <span className="font-btn text-[10px] sm:text-sm font-black text-[#ff7a9e] drop-shadow-[0_0_8px_rgba(255,79,125,0.6)]">
                                VS
                              </span>
                            )}
                            <div className="flex flex-col items-center justify-center gap-1">
                              <span className="relative inline-flex shrink-0">
                                <img
                                  src={sp.src}
                                  alt={sp.label}
                                  decoding="async"
                                  onError={() =>
                                    setShowcaseImgError((prev) => ({
                                      ...prev,
                                      [activeShowcaseKey]: true,
                                    }))
                                  }
                                  className={`${
                                    showcaseProfile.sprites.length === 1
                                      ? 'w-16 h-16 sm:w-24 sm:h-24'
                                      : 'w-11 h-11 sm:w-[4.25rem] sm:h-[4.25rem]'
                                  } object-contain [image-rendering:pixelated] drop-shadow-[0_10px_16px_rgba(0,0,0,0.9)]`}
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 tactical-masked-tank-sheen mix-blend-screen"
                                  style={{
                                    WebkitMaskImage: `url(${sp.src})`,
                                    maskImage: `url(${sp.src})`,
                                    WebkitMaskSize: 'contain',
                                    maskSize: 'contain',
                                    WebkitMaskRepeat: 'no-repeat',
                                    maskRepeat: 'no-repeat',
                                    WebkitMaskPosition: 'center',
                                    maskPosition: 'center',
                                  }}
                                />
                              </span>
                              <span
                                className={`font-hud text-[9.5px] sm:text-xs font-black tracking-wider leading-none ${sp.labelColorClass} drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}
                              >
                                {sp.label}
                              </span>
                            </div>
                          </React.Fragment>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="relative z-10 flex flex-col items-center justify-center gap-1 text-center p-2">
                      <SingleTankIcon className="w-16 h-10 text-[#ffb82e]" />
                      <span className="text-[11px] font-bold text-slate-300">
                        {lang === 'en' ? showcaseProfile.unitLabelEn : showcaseProfile.unitLabelVi}
                      </span>
                    </div>
                  )}
                </div>

                {/* Unified Highlighted Sub-Mode Stepper matching the Map stepper */}
                {activeTab === 'COOP' ? (
                  <div
                    data-testid="home-coop-submodes"
                    className="w-full shrink-0 flex items-center justify-between gap-1 px-1 py-0.5 sm:py-1 rounded border border-emerald-400/75 bg-[#09291f]/92 shadow-[0_0_10px_rgba(52,211,153,0.28),inset_0_1px_0_rgba(110,231,183,0.25)]"
                  >
                    <button
                      type="button"
                      data-testid="home-mode-card-coop-ai"
                      disabled={isActionDisabled}
                      aria-label={t('Chế độ CO-OP trước', 'Previous CO-OP mode')}
                      onClick={() =>
                        handleCoopSubSelect(
                          selectedCoopSubMode === 'COOP_AI' ? 'COOP_ONLINE' : 'COOP_AI'
                        )
                      }
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded border border-emerald-400/75 bg-[#0f4131] hover:bg-[#165b45] text-emerald-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95 disabled:opacity-50"
                    >
                      <ChevronLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <span className="font-btn text-[9px] xs:text-[10px] sm:text-[11px] font-bold uppercase text-emerald-100 truncate text-center leading-tight px-0.5">
                      {selectedCoopSubMode === 'COOP_AI' ? 'P1 + A.I' : 'P1 + P2 ONLINE'}
                    </span>
                    <button
                      type="button"
                      data-testid="home-mode-card-coop-online"
                      disabled={isActionDisabled}
                      aria-label={t('Chế độ CO-OP tiếp theo', 'Next CO-OP mode')}
                      onClick={() =>
                        handleCoopSubSelect(
                          selectedCoopSubMode === 'COOP_AI' ? 'COOP_ONLINE' : 'COOP_AI'
                        )
                      }
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded border border-emerald-400/75 bg-[#0f4131] hover:bg-[#165b45] text-emerald-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95 disabled:opacity-50"
                    >
                      <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                ) : activeTab === 'VS' ? (
                  <div
                    data-testid="home-vs-submodes"
                    className="w-full shrink-0 flex items-center justify-between gap-1 px-1 py-0.5 sm:py-1 rounded border border-[#ff5682]/75 bg-[#311020]/92 shadow-[0_0_10px_rgba(255,79,125,0.24),inset_0_1px_0_rgba(255,150,180,0.22)]"
                  >
                    <button
                      type="button"
                      data-testid="lobby-vs-p1-p2-btn"
                      disabled={isActionDisabled || !onStartVsMatch}
                      aria-label={t('Chế độ VS trước', 'Previous VS mode')}
                      onClick={() =>
                        setSelectedVsSubMode(
                          selectedVsSubMode === 'VS_P1_P2' ? 'VS_P1_AI_P2_AI' : 'VS_P1_P2'
                        )
                      }
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded border border-[#ff7096]/75 bg-[#4d1730] hover:bg-[#691f41] text-[#ffc2d3] flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95 disabled:opacity-50"
                    >
                      <ChevronLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <span className="font-btn text-[9px] xs:text-[10px] sm:text-[11px] font-bold uppercase text-[#ffe8ef] truncate text-center leading-tight px-0.5">
                      {selectedVsSubMode === 'VS_P1_P2' ? 'P1 VS P2' : 'P1-A.I VS P2-A.I'}
                    </span>
                    <button
                      type="button"
                      data-testid="lobby-vs-ai-btn"
                      disabled={isActionDisabled || !onStartVsMatch}
                      aria-label={t('Chế độ VS tiếp theo', 'Next VS mode')}
                      onClick={() =>
                        setSelectedVsSubMode(
                          selectedVsSubMode === 'VS_P1_P2' ? 'VS_P1_AI_P2_AI' : 'VS_P1_P2'
                        )
                      }
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded border border-[#ff7096]/75 bg-[#4d1730] hover:bg-[#691f41] text-[#ffc2d3] flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95 disabled:opacity-50"
                    >
                      <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="w-full shrink-0 flex items-center justify-center px-1 py-0.5 sm:py-1 min-h-[26px] sm:min-h-[34px] rounded border border-[#3ee6ff]/40 bg-[#0b1f32]/80">
                    <span className="font-btn text-[9px] xs:text-[10px] sm:text-[11px] font-bold uppercase text-[#b8efff] truncate leading-tight">
                      {lang === 'en' ? showcaseProfile.unitLabelEn : showcaseProfile.unitLabelVi}
                    </span>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* 5. Primary Action Button (/button/action1.png) */}
          <div className="w-full shrink-0 flex items-center justify-center pt-0.5">
            <TacticalButton
              data-testid="home-deploy-btn"
              variant="primary"
              size="lg"
              fullWidth
              showChevron
              disabled={!canLaunch}
              onClick={handleLaunchBattle}
              className="max-w-[254px] sm:max-w-[292px]"
              innerClassName="text-xl sm:text-2xl"
            >
              <span>{t('VÀO TRẬN', 'DEPLOY')}</span>
            </TacticalButton>
          </div>
        </main>

        {/* Quiet Footer — Online button anchored cleanly directly below copyright line across all devices */}
        <footer className="relative z-10 shrink-0 mx-3 sm:mx-8 border-t border-[#5b87ab]/25 bg-transparent px-4 pt-1.5 pb-1.5 sm:pb-1 text-center text-[11px] sm:text-xs text-[#7c94ab] flex flex-col items-center gap-1">
          <span>© 2026 Bắn Tank Online</span>
          {footerOnlineSlot && (
            <div className="flex items-center justify-center">{footerOnlineSlot}</div>
          )}
        </footer>
      </div>
    </TacticalConsoleFrame>
  );
};
