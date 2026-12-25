/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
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
import { VS_TANK_COLOR_SPEC, type VsMode } from '../core/vsTypes.ts';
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
    unitLabelVi: 'P1 + A.I vs P2 + A.I',
    unitLabelEn: 'P1 + A.I vs P2 + A.I',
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
      ? t('Đấu Trường VS (13×13)', 'VS Arena (13×13)')
      : `Map ${formattedStageNum}: ${activeCampaignStage.name}`;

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
        <header className="relative z-40 shrink-0 mx-3 sm:mx-8 border-b border-[#5b87ab]/30 bg-[#08121d]/40 px-2 sm:px-3 py-1.5 sm:py-2">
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
            <div className="flex items-center justify-center gap-2.5 sm:gap-4 max-w-full">
              <GameLogo className="unified-game-logo logo-inline-row mode-select-logo drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]" />
              <h1
                data-testid="home-hero-title"
                className="font-btn text-[clamp(1.28rem,5.1vw,2.15rem)] sm:text-[clamp(1.75rem,4vw,2.5rem)] font-black uppercase leading-[0.98] tracking-tight text-left text-balance"
              >
                <span className="block tactical-title-gradient">
                  {t('CHIẾN TRƯỜNG', 'LEGENDARY')}
                </span>
                <span className="block tactical-title-gradient">
                  {t('HUYỀN THOẠI', 'BATTLEFIELD')}
                </span>
              </h1>
            </div>

            {/* Riveted 3-Column Armored Stats Plaque (/panel/info.png — natural 1029:309 ratio) */}
            <div
              data-testid="home-header-stats-bar"
              className={`relative w-full max-w-[264px] sm:max-w-[316px] flex items-center justify-center ${
                panelImgError.info
                  ? 'tactical-stats-plaque px-2.5 sm:px-4 py-1.5'
                  : 'aspect-[1029/309]'
              }`}
            >
              {!panelImgError.info ? (
                <img
                  src="/panel/info.png"
                  alt=""
                  aria-hidden="true"
                  decoding="async"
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
                <div className="flex flex-col items-center justify-center px-0.5 sm:px-2 gap-0.5">
                  <span className="text-[9px] sm:text-[10px] font-semibold text-slate-300 leading-none whitespace-nowrap">
                    {t('Quân hàm', 'Rank')}
                  </span>
                  <span className="inline-flex items-center gap-0.5 sm:gap-1 font-btn font-black text-[10px] sm:text-xs text-[#ffcb66] leading-tight whitespace-nowrap">
                    <Shield className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#f09e28] fill-[#f09e28]/25 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[66px] sm:max-w-none">{rankDisplayLabel}</span>
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center px-0.5 sm:px-2 gap-0.5">
                  <span className="text-[9px] sm:text-[10px] font-semibold text-slate-300 leading-none whitespace-nowrap">
                    {t('Kinh nghiệm', 'Experience')}
                  </span>
                  <span className="font-hud font-black text-[10px] sm:text-xs text-[#54ecff] tabular-nums leading-tight whitespace-nowrap">
                    {levelProgress.xpVerificationStatus === 'VERIFIED' && levelProgress.totalXp !== null
                      ? `${levelProgress.totalXp} XP`
                      : '--'}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center px-0.5 sm:px-2 gap-0.5">
                  <span className="text-[9px] sm:text-[10px] font-semibold text-slate-300 leading-none whitespace-nowrap">
                    {t('Sao', 'Stars')}
                  </span>
                  <span className="inline-flex items-center gap-0.5 sm:gap-1 font-hud font-black text-[10px] sm:text-xs text-[#ffeaad] tabular-nums leading-tight">
                    <span>{levelProgress.starBalance}</span>
                    <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#ffb82e] fill-[#ffb82e] shrink-0" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. 3-Tab Mode Selector Bar (no outer wrapper box; exact natural 4:1 ratio for select-on/off.png) */}
          <div
            role="tablist"
            aria-label={t('Chế độ chơi', 'Game modes')}
            className="w-full shrink-0 grid grid-cols-3 gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'SOLO'}
              data-testid="home-mode-solo-btn"
              disabled={isActionDisabled}
              onClick={() => handleTabSelect('SOLO')}
              className={`relative w-full ${
                activeTab !== 'SOLO' && selectOff.isFallback
                  ? 'aspect-[1029/309]'
                  : 'aspect-[4/1]'
              } flex items-center justify-center gap-1 sm:gap-2 px-[8%] font-btn text-[10px] xs:text-[11px] sm:text-sm font-black uppercase tracking-wider transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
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
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain"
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
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain"
                />
              )}
              <SingleTankIcon className={`relative z-10 w-3.5 h-2.5 sm:w-6 sm:h-4 shrink-0 ${activeTab === 'SOLO' ? 'text-[#7ef2ff]' : 'text-slate-400'}`} />
              <span className="relative z-10 leading-none">SOLO</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'COOP'}
              data-testid="home-mode-coop-toggle"
              disabled={isActionDisabled}
              onClick={() => handleTabSelect('COOP')}
              className={`relative w-full ${
                activeTab !== 'COOP' && selectOff.isFallback
                  ? 'aspect-[1029/309]'
                  : 'aspect-[4/1]'
              } flex items-center justify-center gap-1 sm:gap-2 px-[8%] font-btn text-[10px] xs:text-[11px] sm:text-sm font-black uppercase tracking-wider transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
                activeTab === 'COOP'
                  ? panelImgError.selectOn
                    ? 'rounded-sm border border-[#54ecff] tactical-tab-active-cyan text-white'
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
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain"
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
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain"
                />
              )}
              <DualTankIcon className={`relative z-10 w-4 h-2.5 sm:w-7 sm:h-4 shrink-0 ${activeTab === 'COOP' ? 'text-[#7ef2ff]' : 'text-slate-400'}`} />
              <span className="relative z-10 leading-none">CO-OP</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'VS'}
              data-testid="home-mode-vs-toggle"
              disabled={isActionDisabled}
              onClick={() => handleTabSelect('VS')}
              className={`relative w-full ${
                activeTab !== 'VS' && selectOff.isFallback
                  ? 'aspect-[1029/309]'
                  : 'aspect-[4/1]'
              } flex items-center justify-center gap-1 sm:gap-2 px-[8%] font-btn text-[10px] xs:text-[11px] sm:text-sm font-black uppercase tracking-wider transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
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
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain"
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
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain"
                />
              )}
              <CrossedSwordsIcon className={`relative z-10 w-3 h-3 sm:w-[18px] sm:h-[18px] shrink-0 ${activeTab === 'VS' ? 'text-[#ff85a4]' : 'text-slate-400'}`} />
              <span className="relative z-10 leading-none">VS</span>
            </button>
          </div>

          {/* 4. Armored Detail Panels (/panel/detail-map.png & /panel/detail-tank.png) */}
          <div className="relative w-full min-h-0 flex-1 max-h-[340px] sm:max-h-[365px] grid grid-cols-2 gap-2 sm:gap-3 items-center justify-items-center">
            {/* LEFT PANEL: BẢN ĐỒ */}
            <section
              aria-label={t('Bản đồ', 'Map')}
              className={`relative flex flex-col w-full h-full max-w-full max-h-full aspect-[779/828] min-h-0 ${
                panelImgError.detailMap
                  ? 'rounded-sm overflow-hidden tactical-panel-frame border border-[#3ee6ff]/55'
                  : ''
              }`}
            >
              {!panelImgError.detailMap && (
                <img
                  src="/panel/detail-map.png"
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  onError={() => markPanelError('detailMap')}
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.68)]"
                />
              )}

              {/* Header positioned inside the slanted cyan header tab */}
              <div
                className={
                  panelImgError.detailMap
                    ? 'tactical-panel-header-cyan px-2 sm:px-2.5 py-1 flex items-center gap-1.5 shrink-0'
                    : 'absolute top-[5.8%] left-[10%] w-[54%] h-[9.2%] z-10 flex items-center gap-1 sm:gap-1.5'
                }
              >
                <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#5ef0ff] shrink-0" aria-hidden="true" />
                <span className="font-btn text-[9px] xs:text-[10px] sm:text-xs font-black uppercase tracking-wider text-[#e2faff] truncate leading-none">
                  {t('BẢN ĐỒ', 'MAP')}
                </span>
              </div>

              {/* Tight Square Map Viewport inside armored inner body */}
              <div
                className={`relative z-10 flex-1 min-h-0 flex flex-col items-center justify-between gap-1 ${
                  panelImgError.detailMap ? 'p-1.5 sm:p-2' : 'pt-[18%] pb-[9%] px-[9%]'
                }`}
              >
                <div className="w-full flex-1 min-h-0 flex items-center justify-center">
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

                {/* Caption + Stage Stepper */}
                <div className="w-full shrink-0 flex items-center justify-between gap-1">
                  {activeTab !== 'VS' ? (
                    <button
                      type="button"
                      onClick={() => handleStageStep(-1)}
                      aria-label={t('Màn trước', 'Previous stage')}
                      className="w-4 h-4 sm:w-5 sm:h-5 rounded border border-[#4c6f8f]/75 bg-[#122030] hover:border-[#3ee6ff] hover:text-[#3ee6ff] text-slate-300 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                    >
                      <ChevronLeft className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    </button>
                  ) : (
                    <span className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  )}

                  <span className="text-[9px] xs:text-[10px] sm:text-[11px] font-semibold text-slate-200 truncate text-center leading-tight">
                    {activeMapCaption}
                  </span>

                  {activeTab !== 'VS' ? (
                    <button
                      type="button"
                      onClick={() => handleStageStep(1)}
                      aria-label={t('Màn sau', 'Next stage')}
                      className="w-4 h-4 sm:w-5 sm:h-5 rounded border border-[#4c6f8f]/75 bg-[#122030] hover:border-[#3ee6ff] hover:text-[#3ee6ff] text-slate-300 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                    >
                      <ChevronRight className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    </button>
                  ) : (
                    <span className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  )}
                </div>

                {/* Ultra-Compact 5x2 Stage Picker for SOLO */}
                {activeTab === 'SOLO' && (
                  <div
                    data-testid="home-solo-stages"
                    className="w-full shrink-0 grid grid-cols-5 gap-0.5 sm:gap-1"
                  >
                    {soloStages.map((stage) => {
                      const isUnlocked = isSuperAdmin || stage.id <= soloUnlockedStage;
                      const isCompleted = soloCompletedStages.has(stage.id);
                      const isSelected = stage.id === activeCampaignStage.id;
                      return (
                        <button
                          key={stage.id}
                          type="button"
                          data-testid={`home-solo-stage-btn-${stage.id}`}
                          disabled={!isUnlocked}
                          onClick={() => handleStagePick(stage.id)}
                          title={`${t('Màn', 'Stage')} ${stage.id}: ${stage.name}`}
                          className={`h-[18px] sm:h-[22px] rounded text-[9px] sm:text-[11px] font-hud font-bold border flex items-center justify-center transition-colors ${
                            !isUnlocked
                              ? 'bg-[#0b121c] border-[#263547] text-slate-600 cursor-not-allowed opacity-55'
                              : isSelected
                                ? 'bg-[#124861] border-[#4eeaff] text-white shadow-[0_0_8px_rgba(62,230,255,0.4)] cursor-pointer'
                                : isCompleted
                                  ? 'bg-[#1c2b3c] border-[#ffb82e]/70 text-white hover:border-[#ffb82e] cursor-pointer'
                                  : 'bg-[#111c29] border-[#3d566f] text-slate-300 hover:border-[#4eeaff]/80 hover:text-white cursor-pointer'
                          }`}
                        >
                          {isUnlocked ? stage.id : <Lock className="w-2.5 h-2.5" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* RIGHT PANEL: XE ĐANG CHỌN (no Tấn công / Giáp stars) */}
            <section
              aria-label={t('Xe đang chọn', 'Selected tank')}
              className={`relative flex flex-col w-full h-full max-w-full max-h-full aspect-[864/907] min-h-0 ${
                panelImgError.detailTank
                  ? 'rounded-sm overflow-hidden tactical-panel-frame border border-[#f5a623]/60'
                  : ''
              }`}
            >
              {!panelImgError.detailTank && (
                <img
                  src="/panel/detail-tank.png"
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                  onError={() => markPanelError('detailTank')}
                  className="pointer-events-none select-none absolute inset-0 z-0 w-full h-full object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.68)]"
                />
              )}

              {/* Header positioned inside the slanted amber header tab */}
              <div
                className={
                  panelImgError.detailTank
                    ? 'tactical-panel-header-amber px-2 sm:px-2.5 py-1 flex items-center gap-1.5 shrink-0'
                    : 'absolute top-[5.8%] left-[10%] w-[54%] h-[9.2%] z-10 flex items-center gap-1 sm:gap-1.5'
                }
              >
                <SingleTankIcon className="w-3.5 h-2.5 sm:w-4 sm:h-3 text-[#ffca52] shrink-0" />
                <span className="font-btn text-[9px] xs:text-[10px] sm:text-xs font-black uppercase tracking-wider text-[#fff2d4] truncate leading-none">
                  {t('XE ĐANG CHỌN', 'SELECTED TANK')}
                </span>
              </div>

              {/* Tank Resting Directly on Glowing Cyan Radar Turntable */}
              <div
                className={`relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center gap-1.5 ${
                  panelImgError.detailTank ? 'p-1.5 sm:p-2 bg-[#0d1826]' : 'pt-[18%] pb-[9%] px-[9%]'
                }`}
              >
                <div className="relative w-full flex-1 min-h-0 flex items-center justify-center overflow-hidden">
                  {/* Flat Perspective Cyan Holographic Radar Disc directly under treads */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[6%] bottom-[6%] h-[44%] rounded-full tactical-radar-disc opacity-85"
                  />

                  {!activeImgBroken ? (
                    activeShowcaseKey === 'VS_P1_AI_P2_AI' ? (
                      <div className="relative z-10 w-full h-full flex items-center justify-center gap-2 sm:gap-3.5 px-1">
                        <div className="flex flex-col items-center gap-1.5">
                          <div className="flex flex-col items-center">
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
                              className="w-11 h-11 sm:w-14 sm:h-14 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                            />
                            <span className={`font-hud text-[9px] sm:text-[10px] font-black leading-none mt-0.5 ${showcaseProfile.sprites[0].labelColorClass}`}>
                              {showcaseProfile.sprites[0].label}
                            </span>
                          </div>
                          <div className="flex flex-col items-center">
                            <img
                              src={showcaseProfile.sprites[1].src}
                              alt="AI 1"
                              decoding="async"
                              className="w-10 h-10 sm:w-12 sm:h-12 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                            />
                            <span className={`font-hud text-[9px] sm:text-[10px] font-black leading-none mt-0.5 ${showcaseProfile.sprites[1].labelColorClass}`}>
                              {showcaseProfile.sprites[1].label}
                            </span>
                          </div>
                        </div>

                        <span className="font-btn text-xs sm:text-sm font-black text-[#ff7a9e] drop-shadow-[0_0_8px_rgba(255,79,125,0.6)]">
                          VS
                        </span>

                        <div className="flex flex-col items-center gap-1.5">
                          <div className="flex flex-col items-center">
                            <img
                              src={showcaseProfile.sprites[2].src}
                              alt="P2"
                              decoding="async"
                              className="w-11 h-11 sm:w-14 sm:h-14 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                            />
                            <span className={`font-hud text-[9px] sm:text-[10px] font-black leading-none mt-0.5 ${showcaseProfile.sprites[2].labelColorClass}`}>
                              {showcaseProfile.sprites[2].label}
                            </span>
                          </div>
                          <div className="flex flex-col items-center">
                            <img
                              src={showcaseProfile.sprites[3].src}
                              alt="AI 2"
                              decoding="async"
                              className="w-10 h-10 sm:w-12 sm:h-12 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                            />
                            <span className={`font-hud text-[9px] sm:text-[10px] font-black leading-none mt-0.5 ${showcaseProfile.sprites[3].labelColorClass}`}>
                              {showcaseProfile.sprites[3].label}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative z-10 w-full h-full flex items-center justify-center gap-2 sm:gap-4 px-1">
                        {showcaseProfile.sprites.map((sp, idx) => (
                          <React.Fragment key={sp.src}>
                            {idx === 1 && showcaseProfile.isVsFormation && (
                              <span className="font-btn text-xs sm:text-sm font-black text-[#ff7a9e] drop-shadow-[0_0_8px_rgba(255,79,125,0.6)]">
                                VS
                              </span>
                            )}
                            <div className="flex flex-col items-center justify-center gap-1">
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
                                    ? 'w-24 h-24 sm:w-32 sm:h-32'
                                    : 'w-14 h-14 sm:w-20 sm:h-20'
                                } object-contain [image-rendering:pixelated] drop-shadow-[0_10px_16px_rgba(0,0,0,0.9)]`}
                              />
                              <span
                                className={`font-hud text-[10px] sm:text-xs font-black tracking-wider leading-none ${sp.labelColorClass} drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}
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

                {/* Sub-Mode Selectors inside card ONLY when CO-OP or VS is active */}
                {activeTab === 'COOP' && (
                  <div
                    data-testid="home-coop-submodes"
                    className="w-full shrink-0 grid grid-cols-1 gap-1"
                  >
                    <button
                      type="button"
                      data-testid="home-mode-card-coop-ai"
                      disabled={isActionDisabled}
                      onClick={() => handleCoopSubSelect('COOP_AI')}
                      className={`h-6 sm:h-7 px-2 rounded border flex items-center justify-center gap-1.5 text-[9px] sm:text-[11px] font-btn font-black uppercase transition-colors cursor-pointer ${
                        selectedCoopSubMode === 'COOP_AI'
                          ? 'bg-[#0e445c] border-[#4eeaff] text-white shadow-[0_0_8px_rgba(62,230,255,0.3)]'
                          : 'bg-[#101c2a] border-[#38526b] text-slate-300 hover:border-[#4eeaff]/70'
                      }`}
                    >
                      <Bot className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#54ecff] shrink-0" />
                      <span className="truncate">CO-OP P1 + A.I</span>
                    </button>

                    <button
                      type="button"
                      data-testid="home-mode-card-coop-online"
                      disabled={isActionDisabled}
                      onClick={() => handleCoopSubSelect('COOP_ONLINE')}
                      className={`h-6 sm:h-7 px-2 rounded border flex items-center justify-center gap-1.5 text-[9px] sm:text-[11px] font-btn font-black uppercase transition-colors cursor-pointer ${
                        selectedCoopSubMode === 'COOP_ONLINE'
                          ? 'bg-[#104735] border-emerald-400 text-white shadow-[0_0_8px_rgba(52,211,153,0.3)]'
                          : 'bg-[#101c2a] border-[#38526b] text-slate-300 hover:border-emerald-400/70'
                      }`}
                    >
                      <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">CO-OP P1 + P2 ONLINE</span>
                    </button>
                  </div>
                )}

                {activeTab === 'VS' && (
                  <div
                    data-testid="home-vs-submodes"
                    className="w-full shrink-0 grid grid-cols-1 gap-1"
                  >
                    <button
                      type="button"
                      data-testid="lobby-vs-p1-p2-btn"
                      disabled={isActionDisabled || !onStartVsMatch}
                      onClick={() => setSelectedVsSubMode('VS_P1_P2')}
                      className={`h-6 sm:h-7 px-2 rounded border flex items-center justify-center gap-1 text-[9px] sm:text-[11px] font-btn font-black uppercase transition-colors cursor-pointer ${
                        selectedVsSubMode === 'VS_P1_P2'
                          ? 'bg-[#5a142a] border-[#ff4f7d] text-white shadow-[0_0_8px_rgba(255,79,125,0.35)]'
                          : 'bg-[#161522] border-[#4c3846] text-slate-300 hover:border-[#ff4f7d]/70'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: VS_TANK_COLOR_SPEC.P1.hex }} />
                      <span className="truncate">P1 VS P2</span>
                      <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: VS_TANK_COLOR_SPEC.P2.hex }} />
                    </button>

                    <button
                      type="button"
                      data-testid="lobby-vs-ai-btn"
                      disabled={isActionDisabled || !onStartVsMatch}
                      onClick={() => setSelectedVsSubMode('VS_P1_AI_P2_AI')}
                      className={`h-6 sm:h-7 px-2 rounded border flex items-center justify-center gap-1 text-[9px] sm:text-[11px] font-btn font-black uppercase transition-colors cursor-pointer ${
                        selectedVsSubMode === 'VS_P1_AI_P2_AI'
                          ? 'bg-[#5a142a] border-[#ff4f7d] text-white shadow-[0_0_8px_rgba(255,79,125,0.35)]'
                          : 'bg-[#161522] border-[#4c3846] text-slate-300 hover:border-[#ff4f7d]/70'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: VS_TANK_COLOR_SPEC.P1.hex }} />
                      <span className="truncate">P1 + A.I VS P2 + A.I</span>
                      <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: VS_TANK_COLOR_SPEC.P2.hex }} />
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* 5. Primary Action Button (/panel/action.png) */}
          <div className="w-full shrink-0 flex items-center justify-center">
            <TacticalButton
              data-testid="home-deploy-btn"
              variant="primary"
              size="lg"
              fullWidth
              showChevron
              disabled={!canLaunch}
              onClick={handleLaunchBattle}
              className="max-w-[232px] sm:max-w-[268px] aspect-[1558/474]"
              innerClassName="text-base sm:text-lg"
            >
              <span>{t('VÀO TRẬN', 'DEPLOY')}</span>
            </TacticalButton>
          </div>
        </main>

        {/* Quiet Footer — tucked inside panel chamber clearing bottom corner cyan brackets */}
        <footer className="relative z-10 shrink-0 mx-3 sm:mx-8 border-t border-[#5b87ab]/25 bg-transparent px-4 py-1.5 text-center text-[11px] sm:text-xs text-[#7c94ab]">
          <span>© 2026 Bắn Tank Online</span>
        </footer>
      </div>
    </TacticalConsoleFrame>
  );
};
