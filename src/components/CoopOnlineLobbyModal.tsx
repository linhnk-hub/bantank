/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Globe,
  PlusCircle,
  LogIn,
  Copy,
  Check,
  Users,
  ShieldCheck,
  Play,
  AlertCircle,
  Loader2,
  UserCheck,
  Flame,
  Shield,
  Lock,
  Unlock,
  KeyRound,
  Map as MapIcon,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { TacticalButton } from './TacticalButton.tsx';
import { TacticalModalPanel } from './TacticalModalPanel.tsx';
import {
  CoopOnlineManager,
  getRoomModeLabelVi,
  type CoopRoomDocument,
  type CoopRoomMode,
  type CoopPlayerRole,
} from '../core/coopOnlineManager.ts';
import {
  resolveUserRole,
  getRoleNameFrameClasses,
  getRoleTrademarkBadge,
} from '../core/authManager.ts';
import { AvatarManager } from '../core/avatarManager.ts';
import { formatSentenceLineBreaks } from '../core/textFormat.ts';
import { StageProgressionManager } from '../core/stageProgression.ts';
import { StageManager } from '../core/stageManager.ts';
import { StageMapMiniPreview } from './StageMapMiniPreview.tsx';
import { VS_TANK_COLOR_SPEC } from '../core/vsTypes.ts';
import { useLanguage } from '../core/i18n.ts';

export type CoopLobbySubView = 'MAIN' | 'CREATE' | 'JOIN';

interface CoopOnlineLobbyPanelProps {
  user: User | null;
  roomMode?: CoopRoomMode;
  difficulty: 'DEFAULT' | 'EXTREME';
  onDifficultyChange?: (diff: 'DEFAULT' | 'EXTREME') => void;
  onBackToDifficulty: () => void;
  onOnlineMatchStarted: (room: CoopRoomDocument, role: 'HOST' | 'GUEST') => boolean | void;
  subView?: CoopLobbySubView;
  onSubViewChange?: (view: CoopLobbySubView) => void;
}

export const CoopOnlineLobbyPanel: React.FC<CoopOnlineLobbyPanelProps> = ({
  user,
  roomMode = 'COOP_ONLINE',
  difficulty,
  onDifficultyChange,
  onBackToDifficulty: _onBackToDifficulty,
  onOnlineMatchStarted,
  subView: controlledSubView,
  onSubViewChange,
}) => {
  const { t } = useLanguage();
  const isVsOnlineMode = roomMode === 'VS_P1_P2' || roomMode === 'VS_P1_AI_P2_AI';
  const coopManager = CoopOnlineManager.getInstance();
  const avatarManager = AvatarManager.getInstance();
  const [room, setRoom] = useState<CoopRoomDocument | null>(() => coopManager.getCurrentRoom());
  const [role, setRole] = useState<CoopPlayerRole>(() => coopManager.getRole());
  const [internalSubView, setInternalSubView] = useState<CoopLobbySubView>('MAIN');

  const subView = controlledSubView ?? internalSubView;
  const setSubView = (nextView: CoopLobbySubView) => {
    setInternalSubView(nextView);
    onSubViewChange?.(nextView);
  };

  // Create Room config state (M7.3.7 Mục VI.5.2)
  const [createDifficulty, setCreateDifficulty] = useState<'DEFAULT' | 'EXTREME'>(difficulty);
  const [createHasPassword, setCreateHasPassword] = useState<boolean>(true); // Mặc định: Có mật khẩu
  const [createPasswordInput, setCreatePasswordInput] = useState<string>('');
  const [userStageProgress, setUserStageProgress] = useState(() =>
    StageProgressionManager.getInstance().getUserStageProgressSnapshot(user?.uid)
  );
  const [createStageId, setCreateStageId] = useState<number>(() =>
    StageProgressionManager.getInstance().getUnlockedStageForUser(user?.uid, false)
  );

  // Join Room state (M7.3.7 Mục VI.5.3)
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinPasswordInput, setJoinPasswordInput] = useState('');
  const [needsPasswordForCode, setNeedsPasswordForCode] = useState<boolean>(false);
  const [kickedNotice, setKickedNotice] = useState<string | null>(() =>
    coopManager.getLastKickedNotice()
  );

  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [, setRoleTick] = useState(0);
  const [hostAvatarBroken, setHostAvatarBroken] = useState(false);
  const [guestAvatarBroken, setGuestAvatarBroken] = useState(false);

  const onOnlineMatchStartedRef = useRef(onOnlineMatchStarted);
  const onDifficultyChangeRef = useRef(onDifficultyChange);
  const launchedMatchKeyRef = useRef<string | null>(null);

  useEffect(() => {
    onOnlineMatchStartedRef.current = onOnlineMatchStarted;
  }, [onOnlineMatchStarted]);

  useEffect(() => {
    onDifficultyChangeRef.current = onDifficultyChange;
  }, [onDifficultyChange]);

  useEffect(() => {
    setCreateDifficulty(difficulty);
  }, [difficulty]);

  const stageManager = StageManager.getInstance();
  const [, setStageCatalogRev] = useState(0);

  useEffect(() => {
    return stageManager.subscribe(() => {
      setStageCatalogRev((r) => r + 1);
    });
  }, [stageManager]);

  useEffect(() => {
    const progMgr = StageProgressionManager.getInstance();
    const syncProg = () => {
      const snap = progMgr.getUserStageProgressSnapshot(user?.uid);
      setUserStageProgress(snap);
      setCreateStageId((prev) => (prev > snap.unlockedStage ? snap.unlockedStage : prev));
    };
    syncProg();
    return progMgr.subscribe(syncProg);
  }, [user?.uid]);

  useEffect(() => {
    const handleRoomTransition = (
      updatedRoom: CoopRoomDocument | null,
      updatedRole: CoopPlayerRole
    ) => {
      if (
        updatedRoom &&
        updatedRoom.status === 'PLAYING' &&
        (updatedRole === 'HOST' || updatedRole === 'GUEST')
      ) {
        const matchKey = `${updatedRoom.roomCode}:${updatedRoom.createdAt}`;
        if (launchedMatchKeyRef.current !== matchKey) {
          onDifficultyChangeRef.current?.(updatedRoom.difficulty);
          const started = onOnlineMatchStartedRef.current(updatedRoom, updatedRole);
          if (started !== false) {
            launchedMatchKeyRef.current = matchKey;
          }
        }
      } else {
        launchedMatchKeyRef.current = null;
      }
    };

    const unsub = coopManager.subscribe((updatedRoom, updatedRole) => {
      setRoom(updatedRoom);
      setRole(updatedRole);
      setKickedNotice(coopManager.getLastKickedNotice());
      if (updatedRoom) {
        if (updatedRoom.hostUid) {
          void avatarManager.fetchUserMetadataOnce(updatedRoom.hostUid).then(() => {
            setRoleTick((t) => t + 1);
          });
        }
        if (updatedRoom.guestUid) {
          void avatarManager.fetchUserMetadataOnce(updatedRoom.guestUid).then(() => {
            setRoleTick((t) => t + 1);
          });
        }
      }
      handleRoomTransition(updatedRoom, updatedRole);
    });

    handleRoomTransition(coopManager.getCurrentRoom(), coopManager.getRole());
    const unsubAvatar = avatarManager.subscribe(() => {
      setHostAvatarBroken(false);
      setGuestAvatarBroken(false);
      setRoleTick((t) => t + 1);
    });

    return () => {
      unsub();
      unsubAvatar();
    };
  }, [coopManager, avatarManager]);

  // Fail-safe cho cả Chủ phòng (P1) và Khách (P2) khi phòng chờ đã có 2 người:
  // chủ động đồng bộ trạng thái Sẵn sàng & trạng thái vào trận từ máy chủ đề phòng snapshot/P2P bị trễ
  useEffect(() => {
    if (!room || room.status !== 'WAITING' || !room.guestUid) {
      return;
    }
    const pollIntervalMs = room.hostReady && room.guestReady ? 1200 : 2000;
    const pollTimer = setInterval(() => {
      void coopManager.refreshRoomFromCloud(true);
    }, pollIntervalMs);
    return () => clearInterval(pollTimer);
  }, [coopManager, role, room?.roomCode, room?.status, room?.guestUid, room?.hostReady, room?.guestReady]);

  const handleConfirmCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    coopManager.clearLastKickedNotice();
    setKickedNotice(null);
    setIsBusy(true);
    try {
      const effectiveDifficulty = isVsOnlineMode ? 'DEFAULT' : createDifficulty;
      onDifficultyChange?.(effectiveDifficulty);
      const res = await coopManager.createRoom(user, effectiveDifficulty, undefined, {
        roomMode,
        hasPassword: createHasPassword,
        password: createHasPassword ? createPasswordInput : undefined,
        stageId: isVsOnlineMode ? 1 : createStageId,
      });
      if (!res.success) {
        setErrorMsg(res.message || 'Không thể tạo phòng.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoinRoomByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    coopManager.clearLastKickedNotice();
    setKickedNotice(null);
    setIsBusy(true);
    try {
      const res = await coopManager.joinRoom(joinCodeInput, user, Date.now(), {
        expectedRoomMode: roomMode,
        password: joinPasswordInput.trim() ? joinPasswordInput : undefined,
      });
      if (!res.success) {
        if (res.errorCode === 'PASSWORD_REQUIRED' || res.errorCode === 'WRONG_PASSWORD') {
          setNeedsPasswordForCode(true);
        }
        setErrorMsg(res.message || 'Không thể tham gia phòng.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleKickGuest = async () => {
    if (!room || role !== 'HOST' || !room.guestUid) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const res = await coopManager.kickGuest();
      if (!res.success) {
        setErrorMsg(res.message || 'Không thể mời P2 ra khỏi phòng.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!room || !coopManager.isRoomSignalingReady()) return;
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleToggleReady = async () => {
    if (!room || !role) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const currentReady = role === 'HOST' ? room.hostReady : room.guestReady;
      const res = await coopManager.setPlayerReady(!currentReady);
      if (!res.success) {
        setErrorMsg(res.message || 'Lỗi cập nhật trạng thái Sẵn sàng.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleHostStartMatch = async () => {
    if (!room || !user || role !== 'HOST') return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      onDifficultyChange?.(room.difficulty);
      const res = await coopManager.startOnlineMatch(user.uid);
      if (!res.success) {
        setErrorMsg(res.message || 'Chưa thể bắt đầu trận đấu.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleRetryWebRTC = async () => {
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const res = await coopManager.retryWebRTCConnection();
      if (!res.success && res.message) {
        setErrorMsg(res.message);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const signalingReady = coopManager.isRoomSignalingReady();

  // ===========================================================================
  // CHƯA Ở TRONG PHÒNG CHỜ: ĐIỀU HƯỚNG 3 BƯỚC (MAIN / CREATE / JOIN)
  // ===========================================================================
  if (
    !room ||
    !signalingReady ||
    room.status === 'FINISHED' ||
    room.status === 'ABANDONED' ||
    room.status === 'EXPIRED'
  ) {
    return (
      <div className="space-y-4">
        {kickedNotice && (
          <div
            data-testid="coop-lobby-kicked-notice"
            className="p-3 rounded-xl bg-amber-950/75 border border-amber-500/50 text-amber-200 text-xs flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="whitespace-pre-line">{formatSentenceLineBreaks(kickedNotice)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                coopManager.clearLastKickedNotice();
                setKickedNotice(null);
              }}
              className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-[11px] shrink-0 whitespace-nowrap cursor-pointer"
            >
              {t('Đóng', 'Close')}
            </button>
          </div>
        )}

        {room && (room.status === 'ABANDONED' || room.status === 'EXPIRED') && (
          <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-2">
            <span className="whitespace-pre-line">
              {formatSentenceLineBreaks(
                room.disconnectReason || t('Phòng chơi trước đã kết thúc.', 'Previous room has ended.')
              )}
            </span>
            <button
              type="button"
              onClick={() => void coopManager.leaveRoom()}
              className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-[11px] cursor-pointer"
            >
              {t('Đóng', 'Close')}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span className="whitespace-pre-line">{formatSentenceLineBreaks(errorMsg)}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="p-1 rounded hover:bg-red-900/60 text-red-200 hover:text-white shrink-0 cursor-pointer"
              aria-label={t('Đóng', 'Close')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* MÀN HÌNH ĐẦU TIÊN (MAIN): CHỈ HIỂN THỊ 2 LỰA CHỌN CHÍNH: 1. TẠO PHÒNG & 2. THAM GIA PHÒNG */}
        {subView === 'MAIN' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {/* 1. TẠO PHÒNG */}
            <TacticalModalPanel
              tone="cyan"
              compact
              className="w-full"
              innerClassName="p-4 sm:p-5 flex flex-col justify-between space-y-3.5 h-full"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-btn text-base sm:text-lg font-black uppercase tracking-wider text-[#EAF4FF]">
                    {t('1. TẠO PHÒNG', '1. CREATE ROOM')}
                  </h3>
                  <span className="font-btn text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#051624] text-[#00F0FF] border border-[#00F0FF]/40 shrink-0">
                    {t('Chủ Phòng • P1', 'Room Host • P1')}
                  </span>
                </div>
                <p className="text-xs text-[#EAF4FF]/80 leading-relaxed">
                  {isVsOnlineMode
                    ? t(
                        'Tạo phòng đấu đối kháng và cài đặt bảo mật phòng.',
                        'Create an online PvP room and configure room security mode (Password-protected or Public).'
                      )
                    : t(
                        'Thiết lập độ khó và cài đặt bảo mật phòng chơi.',
                        'Configure campaign difficulty (Casual / Challenge) and room security mode (Password-protected or Public).'
                      )}
                </p>
              </div>

              <TacticalButton
                data-testid="coop-lobby-open-create-btn"
                variant="cyan"
                size="lg"
                fullWidth
                onClick={() => {
                  setErrorMsg(null);
                  setSubView('CREATE');
                }}
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>{t('TẠO PHÒNG', 'CREATE ROOM')}</span>
              </TacticalButton>
            </TacticalModalPanel>

            {/* 2. THAM GIA PHÒNG */}
            <TacticalModalPanel
              tone="amber"
              compact
              className="w-full"
              innerClassName="p-4 sm:p-5 flex flex-col justify-between space-y-3.5 h-full"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-btn text-base sm:text-lg font-black uppercase tracking-wider text-[#EAF4FF]">
                    {t('2. THAM GIA PHÒNG', '2. JOIN ROOM')}
                  </h3>
                  <span className="font-btn text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#120e05] text-[#FFB800] border border-[#FFB800]/40 shrink-0">
                    {isVsOnlineMode
                      ? t('Đối thủ • P2', 'Opponent • P2')
                      : t('Đồng đội • P2', 'Partner • P2')}
                  </span>
                </div>
                <p className="text-xs text-[#EAF4FF]/80 leading-relaxed">
                  {t('Nhập mã phòng để vào.', 'Enter a room code.')}
                </p>
              </div>

              <TacticalButton
                data-testid="coop-lobby-open-join-btn"
                variant="primary"
                size="lg"
                fullWidth
                showChevron
                onClick={() => {
                  setErrorMsg(null);
                  setSubView('JOIN');
                }}
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{t('THAM GIA PHÒNG', 'JOIN ROOM')}</span>
              </TacticalButton>
            </TacticalModalPanel>
          </div>
        )}

        {/* LUỒNG 1: TẠO PHÒNG (M7.3.7 MỤC VI.5.2) */}
        {subView === 'CREATE' && (
          <TacticalModalPanel
            tone="cyan"
            compact
            className="w-full"
            innerClassName="p-3.5 sm:p-5"
          >
            <form
              onSubmit={handleConfirmCreateRoom}
              className="space-y-3.5 sm:space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#3ee6ff]/25 pb-2">
                <h3 className="font-btn text-sm sm:text-base font-black uppercase tracking-wider text-white">
                  {t('CẤU HÌNH PHÒNG', 'ROOM CONFIGURATION')}
                </h3>
              </div>

              {/* 1. Độ khó (inline arrow stepper + dynamic description directly below) */}
              {!isVsOnlineMode && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-btn text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-300 shrink-0">
                      {t('Độ khó', 'Difficulty')}
                    </label>
                    <div
                      className={`flex items-center justify-between gap-1.5 min-w-[168px] sm:min-w-[196px] px-1 py-1 rounded border transition-colors ${
                        createDifficulty === 'DEFAULT'
                          ? 'border-amber-400/75 bg-[#201606]/90 shadow-[0_0_10px_rgba(255,184,0,0.22)]'
                          : 'border-rose-400/75 bg-[#2a0916]/90 shadow-[0_0_10px_rgba(255,0,85,0.25)]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-label={t('Độ khó trước', 'Previous difficulty')}
                        onClick={() =>
                          setCreateDifficulty(
                            createDifficulty === 'DEFAULT' ? 'EXTREME' : 'DEFAULT'
                          )
                        }
                        className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95 ${
                          createDifficulty === 'DEFAULT'
                            ? 'border-amber-400/75 bg-amber-950/90 hover:bg-amber-900 text-amber-200'
                            : 'border-rose-400/75 bg-rose-950/90 hover:bg-rose-900 text-rose-200'
                        }`}
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span
                        className={`font-btn text-xs sm:text-sm font-black truncate text-center px-1 ${
                          createDifficulty === 'DEFAULT' ? 'text-amber-200' : 'text-rose-200'
                        }`}
                      >
                        {createDifficulty === 'DEFAULT'
                          ? t('Giải trí', 'Casual')
                          : t('Thử thách', 'Challenge')}
                      </span>
                      <button
                        type="button"
                        aria-label={t('Độ khó tiếp theo', 'Next difficulty')}
                        onClick={() =>
                          setCreateDifficulty(
                            createDifficulty === 'DEFAULT' ? 'EXTREME' : 'DEFAULT'
                          )
                        }
                        className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95 ${
                          createDifficulty === 'DEFAULT'
                            ? 'border-amber-400/75 bg-amber-950/90 hover:bg-amber-900 text-amber-200'
                            : 'border-rose-400/75 bg-rose-950/90 hover:bg-rose-900 text-rose-200'
                        }`}
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-300 leading-snug text-right">
                    {createDifficulty === 'DEFAULT'
                      ? t('3 mạng • 120s • Cân bằng', '3 Lives • 120s • Balanced')
                      : t('1 mạng • 60s • Áp lực cao', '1 Life • 60s • High pressure')}
                  </p>
                </div>
              )}

              {isVsOnlineMode && (
                <div className="p-3 rounded-xl bg-[#050510] border border-[#FF0055]/45 space-y-1.5 text-xs">
                  <div className="font-btn font-black text-[#FF0055] uppercase tracking-wider">
                    {roomMode === 'VS_P1_P2' ? 'VS ONLINE • P1 VS P2' : 'VS ONLINE • P1 + A.I VS P2 + A.I'}
                  </div>
                  <p className="text-[11px] text-neutral-300 leading-relaxed">
                    {t(
                      '3 mạng • 2 phút (120s) • Hồi sinh 3s • Khiên 2s • Vòng bo xuất hiện trong hiệp phụ • Không có Hòa.',
                      '3 lives • 2 min (120s) • 3s respawn • 2s shield • Safe zone shrinks in overtime • No Draw.'
                    )}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-btn font-bold flex items-center gap-1 ${VS_TANK_COLOR_SPEC.P1.badgeBgClass} ${VS_TANK_COLOR_SPEC.P1.badgeBorderClass} ${VS_TANK_COLOR_SPEC.P1.badgeTextClass}`}>
                      <span className={`w-2 h-2 rounded-full ${VS_TANK_COLOR_SPEC.P1.dotClass}`} />
                      P1
                    </span>
                    {roomMode === 'VS_P1_AI_P2_AI' && (
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-btn font-bold flex items-center gap-1 ${VS_TANK_COLOR_SPEC.AI_1.badgeBgClass} ${VS_TANK_COLOR_SPEC.AI_1.badgeBorderClass} ${VS_TANK_COLOR_SPEC.AI_1.badgeTextClass}`}>
                        <span className={`w-2 h-2 rounded-full ${VS_TANK_COLOR_SPEC.AI_1.dotClass}`} />
                        A.I 1
                      </span>
                    )}
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-btn font-bold flex items-center gap-1 ${VS_TANK_COLOR_SPEC.P2.badgeBgClass} ${VS_TANK_COLOR_SPEC.P2.badgeBorderClass} ${VS_TANK_COLOR_SPEC.P2.badgeTextClass}`}>
                      <span className={`w-2 h-2 rounded-full ${VS_TANK_COLOR_SPEC.P2.dotClass}`} />
                      P2
                    </span>
                    {roomMode === 'VS_P1_AI_P2_AI' && (
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-btn font-bold flex items-center gap-1 ${VS_TANK_COLOR_SPEC.AI_2.badgeBgClass} ${VS_TANK_COLOR_SPEC.AI_2.badgeBorderClass} ${VS_TANK_COLOR_SPEC.AI_2.badgeTextClass}`}>
                        <span className={`w-2 h-2 rounded-full ${VS_TANK_COLOR_SPEC.AI_2.dotClass}`} />
                        A.I 2
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 2. Mật khẩu (inline Có / Không stepper) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-btn text-xs sm:text-sm font-extrabold uppercase tracking-wider text-sky-300 shrink-0">
                    {t('Mật khẩu', 'Password')}
                  </label>
                  <div
                    className={`flex items-center justify-between gap-1.5 min-w-[168px] sm:min-w-[196px] px-1 py-1 rounded border transition-colors ${
                      createHasPassword
                        ? 'border-sky-400/75 bg-[#0a2338]/90 shadow-[0_0_10px_rgba(56,189,248,0.22)]'
                        : 'border-emerald-400/75 bg-[#09291f]/90 shadow-[0_0_10px_rgba(52,211,153,0.22)]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={t('Chuyển chế độ mật khẩu', 'Toggle password mode')}
                      onClick={() => setCreateHasPassword((prev) => !prev)}
                      className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95 ${
                        createHasPassword
                          ? 'border-sky-400/75 bg-[#103450] hover:bg-[#194d75] text-sky-200'
                          : 'border-emerald-400/75 bg-[#0f4131] hover:bg-[#165b45] text-emerald-200'
                      }`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span
                      className={`font-btn text-xs sm:text-sm font-black truncate text-center px-1 ${
                        createHasPassword ? 'text-sky-200' : 'text-emerald-200'
                      }`}
                    >
                      {createHasPassword ? t('Có', 'Yes') : t('Không', 'No')}
                    </span>
                    <button
                      type="button"
                      aria-label={t('Chuyển chế độ mật khẩu', 'Toggle password mode')}
                      onClick={() => setCreateHasPassword((prev) => !prev)}
                      className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer shrink-0 transition-colors active:scale-95 ${
                        createHasPassword
                          ? 'border-sky-400/75 bg-[#103450] hover:bg-[#194d75] text-sky-200'
                          : 'border-emerald-400/75 bg-[#0f4131] hover:bg-[#165b45] text-emerald-200'
                      }`}
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {createHasPassword && (
                  <div className="p-2.5 sm:p-3 rounded-lg bg-[#050d18] border border-sky-500/35 space-y-1.5">
                    <label className="block text-[11px] font-bold text-sky-200 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                      <span>
                        {t(
                          'Nhập mật khẩu phòng (3 – 32 ký tự):',
                          'Enter room password (3 – 32 characters):'
                        )}
                      </span>
                    </label>
                    <input
                      type="password"
                      maxLength={32}
                      value={createPasswordInput}
                      onChange={(e) => setCreatePasswordInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-700 focus:border-sky-400 focus:outline-none text-xs sm:text-sm font-mono text-white"
                    />
                  </div>
                )}
              </div>

              {/* 3. Chọn Màn chiến dịch (chỉ hiển thị cho CO-OP ONLINE) */}
              {!isVsOnlineMode && (() => {
                const liveStageSpecs = stageManager.getLiveCampaignStageViews();
                const chosenSpec = stageManager.getLiveCampaignStageView(createStageId);
                return (
                  <div className="space-y-2">
                    <label className="block font-btn text-xs sm:text-sm font-extrabold uppercase tracking-wider text-emerald-300">
                      {t('Chọn màn chơi', 'Select Stage')}
                    </label>
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                      {liveStageSpecs.map((stage) => {
                        const isUnlocked = stage.id <= userStageProgress.unlockedStage;
                        const isSelected = createStageId === stage.id;
                        return (
                          <button
                            key={stage.id}
                            type="button"
                            onClick={() => {
                              if (!isUnlocked) {
                                setErrorMsg(
                                  t(
                                    `Màn ${stage.id} đang bị khóa. Cần hoàn thành Màn ${stage.id - 1} để mở khóa.`,
                                    `Stage ${stage.id} is locked. Complete Stage ${stage.id - 1} to unlock.`
                                  )
                                );
                                return;
                              }
                              setErrorMsg(null);
                              setCreateStageId(stage.id);
                            }}
                            className={`min-h-[34px] py-1 px-1 rounded border text-center transition-all flex items-center justify-center ${
                              !isUnlocked
                                ? 'bg-neutral-950/60 border-neutral-800 text-neutral-600 cursor-not-allowed opacity-65'
                                : isSelected
                                  ? 'bg-amber-500 border-amber-300 text-black font-black cursor-pointer'
                                  : 'bg-neutral-950 border-neutral-700 text-neutral-200 hover:border-amber-500/60 cursor-pointer'
                            }`}
                          >
                            <span className="text-xs font-hud font-extrabold leading-none">
                              {stage.id}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#050d18]/90 border border-[#3a6282]/45 flex items-center gap-2.5">
                      <div className="shrink-0">
                        <StageMapMiniPreview map={chosenSpec.map} sizePx={64} showSpawns />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-btn font-black text-xs sm:text-sm text-white truncate">
                          {chosenSpec.name}
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug whitespace-pre-line">
                          {formatSentenceLineBreaks(chosenSpec.terrainFocus)}
                        </p>
                        <div className="text-[10px] font-hud text-amber-300/90">
                          {t('30 địch:', '30 Enemies:')} Basic {chosenSpec.enemyComposition.BASIC} • Fast {chosenSpec.enemyComposition.FAST} • Power {chosenSpec.enemyComposition.POWER} • Armor {chosenSpec.enemyComposition.ARMOR}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-[#3ee6ff]/20">
                <TacticalButton
                  type="submit"
                  variant="cyan"
                  size="lg"
                  showChevron
                  disabled={isBusy}
                  className="w-full max-w-[276px]"
                >
                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <PlusCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{t('XÁC NHẬN TẠO PHÒNG', 'CONFIRM CREATE ROOM')}</span>
                </TacticalButton>
              </div>
            </form>
          </TacticalModalPanel>
        )}

        {/* LUỒNG 2: THAM GIA PHÒNG BẰNG MÃ PHÒNG (VÀO NHANH ĐÃ TẮT) */}
        {subView === 'JOIN' && (
          <div className="max-w-lg mx-auto">
            <TacticalModalPanel
              tone="cyan"
              compact
              className="w-full"
              innerClassName="p-4 sm:p-5"
            >
              <form
                onSubmit={handleJoinRoomByCode}
                className="flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <h3 className="font-btn text-base font-black uppercase tracking-wider text-white border-b border-[#3ee6ff]/25 pb-2">
                    {t('VÀO BẰNG MÃ PHÒNG', 'JOIN WITH ROOM CODE')}
                  </h3>

                  <div>
                    <label className="block text-[10px] text-neutral-300 mb-1 uppercase font-bold">
                      {t('Mã phòng:', 'Room Code:')}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={joinCodeInput}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
                        setJoinCodeInput(digits);
                      }}
                      placeholder={t('VD: 4829', 'e.g. 4829')}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 focus:border-sky-400 focus:outline-none text-center font-mono text-sm font-black tracking-[0.25em] text-sky-300 uppercase placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:text-neutral-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-neutral-300 mb-1 uppercase font-bold flex items-center justify-between">
                      <span>
                        {t('Mật khẩu phòng (Nếu phòng có khóa):', 'Room Password (if locked):')}
                      </span>
                      {needsPasswordForCode && (
                        <span className="text-amber-300 font-mono">
                          {t('Bắt buộc nhập mật khẩu', 'Password required')}
                        </span>
                      )}
                    </label>
                    <input
                      type="password"
                      maxLength={32}
                      value={joinPasswordInput}
                      onChange={(e) => setJoinPasswordInput(e.target.value)}
                      placeholder={t(
                        'Để trống nếu không có mật khẩu',
                        'Leave blank if public room'
                      )}
                      className={`w-full px-3.5 py-2 rounded-xl bg-neutral-950 border text-xs font-mono text-white focus:outline-none ${
                        needsPasswordForCode
                          ? 'border-amber-500 focus:border-amber-400'
                          : 'border-neutral-700 focus:border-sky-400'
                      }`}
                    />
                  </div>
                </div>

                <TacticalButton
                  type="submit"
                  variant="cyan"
                  size="lg"
                  fullWidth
                  showChevron
                  disabled={isBusy || !/^[0-9]{4}$/.test(joinCodeInput.trim())}
                >
                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <LogIn className="w-4 h-4 shrink-0" />
                  )}
                  <span>{t('XÁC NHẬN VÀO PHÒNG', 'CONFIRM JOIN ROOM')}</span>
                </TacticalButton>
              </form>
            </TacticalModalPanel>
          </div>
        )}
      </div>
    );
  }

  // ===========================================================================
  // ĐANG Ở TRONG PHÒNG CHỜ (WAITING) — HẠNG MỤC 5 & HẠNG MỤC 6
  // ===========================================================================
  const bothPresent = Boolean(room.hostUid && room.guestUid);
  const p2pConnected = room.rtcConnectionState === 'CONNECTED';
  const bothReady = Boolean(bothPresent && room.hostReady && room.guestReady && p2pConnected);
  const myReady = role === 'HOST' ? room.hostReady : room.guestReady;

  const hostRole = resolveUserRole({
    uid: room.hostUid,
    email: role === 'HOST' ? user?.email : null,
  });
  const guestRole = resolveUserRole({
    uid: room.guestUid,
    email: role === 'GUEST' ? user?.email : null,
  });
  const hostFrameClasses = getRoleNameFrameClasses(hostRole);
  const guestFrameClasses = getRoleNameFrameClasses(guestRole);
  const hostTrademarkBadge = getRoleTrademarkBadge(hostRole);
  const guestTrademarkBadge = getRoleTrademarkBadge(guestRole);
  const resolvedHostName =
    avatarManager.getUserMetadata(room.hostUid)?.displayName || room.hostDisplayName;
  const resolvedGuestName =
    (room.guestUid ? avatarManager.getUserMetadata(room.guestUid)?.displayName : null) ||
    room.guestDisplayName ||
    t('Chiến Binh P2', 'Warrior P2');

  // Thông điệp trạng thái phòng chờ chính xác theo tiến trình thực tế (Sửa lỗi Hạng mục 6 - Mục VII.6.1 & VII.6.2)
  const lobbyStatusSummaryText = !bothPresent
    ? t('Đang chờ P2 tham gia phòng...', 'Waiting for P2 to join the room...')
    : room.hostReady && room.guestReady
      ? t(
          'Tất cả đã Sẵn sàng! P1 có thể Bắt đầu trận đấu.',
          'Both players are Ready! P1 can start the match.'
        )
      : room.hostReady && !room.guestReady
        ? t(
            'P1 đã Sẵn sàng — Đang chờ P2.',
            'P1 is Ready — Waiting for P2 to click Ready.'
          )
        : !room.hostReady && room.guestReady
          ? isVsOnlineMode || (room.roomMode && room.roomMode !== 'COOP_ONLINE')
            ? t(
                'P2 đã Sẵn sàng — Đang chờ P1.',
                'P2 is Ready — Waiting for P1.'
              )
            : t(
                'P2 đã Sẵn sàng — Đang chờ P1.',
                'P2 is Ready — Waiting for P1.'
              )
          : t(
              'P2 đã vào phòng! Bấm Sẵn sàng để vào trận.',
              'P2 joined the room! Click Ready to deploy.'
            );

  void lobbyStatusSummaryText;

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-neutral-900/95 border border-sky-500/40 space-y-4 shadow-2xl">
      {/* Room Header & Code */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 pb-3 border-b border-neutral-800">
        <div className="flex flex-col gap-2 w-full sm:w-auto sm:flex-row sm:items-start sm:gap-2.5 min-w-0">
          {/* Row 1 (Mobile): Globe + Title on left, Room Code badge pinned right */}
          <div className="flex items-center justify-between gap-2 w-full sm:w-auto min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 shrink-0">
                <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-white truncate">
                {room.roomMode && room.roomMode !== 'COOP_ONLINE'
                  ? t('PHÒNG CHỜ', 'WAITING ROOM')
                  : t('PHÒNG CHỜ CO-OP', 'CO-OP LOBBY')}
              </div>
            </div>

            {/* Mobile Room Code Badge — right-aligned on row 1 */}
            <button
              type="button"
              data-testid="mobile-room-code-badge"
              onClick={handleCopyCode}
              title={t('Copy mã phòng', 'Copy room code')}
              className="sm:hidden text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border bg-sky-950/80 text-sky-300 border-sky-500/45 inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform shrink-0 whitespace-nowrap"
            >
              <span>{t('MÃ PHÒNG:', 'CODE:')}</span>
              <span className="font-mono tracking-wider text-sky-200">{room.roomCode}</span>
              {copied ? (
                <Check className="w-3 h-3 text-emerald-400 shrink-0" />
              ) : (
                <Copy className="w-3 h-3 text-sky-300 shrink-0" />
              )}
            </button>
          </div>

          {/* Row 2 (Mobile): Evenly aligned room status pills; on Desktop sits under title */}
          <div className="grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap gap-1.5 w-full sm:w-auto sm:mt-0.5">
            <span
              className={`text-[10px] font-black uppercase px-2 py-1 sm:py-0.5 rounded-lg sm:rounded border flex items-center justify-center text-center whitespace-nowrap ${
                room.hasPassword
                  ? 'bg-sky-950/80 text-sky-300 border-sky-500/40'
                  : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
              }`}
            >
              {room.hasPassword
                ? t('CÓ MẬT KHẨU', 'LOCKED ROOM')
                : t('PHÒNG CÔNG KHAI', 'PUBLIC ROOM')}
            </span>

            {room.roomMode && room.roomMode !== 'COOP_ONLINE' ? (
              <span className="text-[10px] font-black uppercase px-2 py-1 sm:py-0.5 rounded-lg sm:rounded border bg-rose-950/80 text-rose-300 border-rose-500/45 flex items-center justify-center text-center whitespace-nowrap">
                {room.roomMode === 'VS_P1_P2' ? 'P1 VS P2' : 'P1 + A.I VS P2 + A.I'}
              </span>
            ) : (
              <span
                className={`text-[10px] font-black uppercase px-2 py-1 sm:py-0.5 rounded-lg sm:rounded border flex items-center justify-center text-center whitespace-nowrap ${
                  room.difficulty === 'EXTREME'
                    ? 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                    : 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                }`}
                title={t(
                  'Độ khó phòng do Chủ phòng (P1) thiết lập',
                  'Room difficulty configured by Host (P1)'
                )}
              >
                {room.difficulty === 'EXTREME'
                  ? t('Độ khó: Thử thách', 'Challenge')
                  : t('Độ khó: Giải trí', 'Casual')}
              </span>
            )}
          </div>
        </div>

        {/* Desktop Room Code Box */}
        <div className="hidden sm:flex items-center gap-2 bg-neutral-950 border border-sky-500/40 rounded-xl px-3 py-1.5 shrink-0">
          <div>
            <div className="text-[9px] uppercase tracking-wider text-neutral-500 font-bold">
              {t('Mã phòng', 'Room Code')}
            </div>
            <div className="font-mono text-base font-black tracking-[0.2em] text-sky-300">
              {room.roomCode}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="p-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 transition-all cursor-pointer"
            title={t('Copy mã phòng', 'Copy room code')}
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="whitespace-pre-line">{formatSentenceLineBreaks(errorMsg)}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="p-1 rounded hover:bg-red-900/60 text-red-200 hover:text-white shrink-0 cursor-pointer"
            aria-label={t('Đóng', 'Close')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {bothPresent && (
        <div
          className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
            room.rtcConnectionState === 'CONNECTED'
              ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
              : room.rtcConnectionState === 'FAILED'
                ? 'bg-red-950/70 border-red-500/50 text-red-200'
                : 'bg-sky-950/50 border-sky-500/40 text-sky-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {room.rtcConnectionState === 'CONNECTED' ? (
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : room.rtcConnectionState === 'FAILED' ? (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <Loader2 className="w-4 h-4 animate-spin text-sky-400 shrink-0" />
            )}
            <span className="whitespace-pre-line">
              {room.rtcConnectionState === 'CONNECTED'
                ? t('Kết nối máy chủ thành công!', 'Server connection established!')
                : room.rtcConnectionState === 'FAILED'
                  ? formatSentenceLineBreaks(
                      coopManager.getWebrtcErrorMessage() ||
                        t(
                          'Kết nối máy chủ thất bại. Kết nối lại hoặc rời phòng.',
                          'Server connection failed. Reconnect or leave room.'
                        )
                    )
                  : t('Đang kết nối máy chủ', 'Connecting to server...')}
            </span>
          </div>
          {room.rtcConnectionState === 'FAILED' && (
            <button
              type="button"
              onClick={handleRetryWebRTC}
              disabled={isBusy}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-black text-[11px] uppercase tracking-wider shrink-0 cursor-pointer"
            >
              {t('Kết nối lại', 'Reconnect')}
            </button>
          )}
        </div>
      )}

      {/* Selected Stage Banner + Host Stage Switcher (only for CO-OP ONLINE; VS ONLINE displays standardized VS Arena & Tank Colors) */}
      {room.roomMode && room.roomMode !== 'COOP_ONLINE' ? (
        <div
          data-testid="vs-lobby-rules-panel"
          className="p-3.5 rounded-xl bg-neutral-950/85 border border-rose-500/40 space-y-2"
        >
          <div className="text-xs font-btn font-black text-rose-300 uppercase">
            {t('Luật chơi', 'Rules')}
          </div>
          <p className="text-[11px] text-neutral-300 leading-snug">
            {t(
              '3 mạng • 2 phút (120s) • Vòng bo xuất hiện trong hiệp phụ • Rời trận bị xử thua ngay.',
              '3 lives • 2 min (120s) • Safe zone shrinks in overtime • Leaving forfeits immediately.'
            )}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <span className={`px-2 py-0.5 rounded border text-[10px] font-btn font-bold flex items-center gap-1 ${VS_TANK_COLOR_SPEC.P1.badgeBgClass} ${VS_TANK_COLOR_SPEC.P1.badgeBorderClass} ${VS_TANK_COLOR_SPEC.P1.badgeTextClass}`}>
              <span className={`w-2 h-2 rounded-full ${VS_TANK_COLOR_SPEC.P1.dotClass}`} />
              P1
            </span>
            {room.roomMode === 'VS_P1_AI_P2_AI' && (
              <span className={`px-2 py-0.5 rounded border text-[10px] font-btn font-bold flex items-center gap-1 ${VS_TANK_COLOR_SPEC.AI_1.badgeBgClass} ${VS_TANK_COLOR_SPEC.AI_1.badgeBorderClass} ${VS_TANK_COLOR_SPEC.AI_1.badgeTextClass}`}>
                <span className={`w-2 h-2 rounded-full ${VS_TANK_COLOR_SPEC.AI_1.dotClass}`} />
                A.I 1
              </span>
            )}
            <span className={`px-2 py-0.5 rounded border text-[10px] font-btn font-bold flex items-center gap-1 ${VS_TANK_COLOR_SPEC.P2.badgeBgClass} ${VS_TANK_COLOR_SPEC.P2.badgeBorderClass} ${VS_TANK_COLOR_SPEC.P2.badgeTextClass}`}>
              <span className={`w-2 h-2 rounded-full ${VS_TANK_COLOR_SPEC.P2.dotClass}`} />
              P2
            </span>
            {room.roomMode === 'VS_P1_AI_P2_AI' && (
              <span className={`px-2 py-0.5 rounded border text-[10px] font-btn font-bold flex items-center gap-1 ${VS_TANK_COLOR_SPEC.AI_2.badgeBgClass} ${VS_TANK_COLOR_SPEC.AI_2.badgeBorderClass} ${VS_TANK_COLOR_SPEC.AI_2.badgeTextClass}`}>
                <span className={`w-2 h-2 rounded-full ${VS_TANK_COLOR_SPEC.AI_2.dotClass}`} />
                A.I 2
              </span>
            )}
          </div>
        </div>
      ) : (() => {
        const lobbyStageId = room.selectedStageId ?? 1;
        const liveStageSpecs = stageManager.getLiveCampaignStageViews();
        const lobbyStageSpec = stageManager.getLiveCampaignStageView(lobbyStageId);
        return (
          <div
            data-testid="coop-lobby-stage-panel"
            className="p-3.5 rounded-xl bg-neutral-950/85 border border-neutral-800 space-y-2.5"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300 font-mono uppercase">
                <MapIcon className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {t('Màn chơi:', 'Stage:')} {lobbyStageSpec.name}
                </span>
              </div>
              <span className="text-[10px] font-mono text-neutral-400">
                {role === 'HOST'
                  ? t('P1 chọn Màn', 'P1 selects Stage')
                  : t('Đồng bộ từ P1', 'Synced from P1')}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <StageMapMiniPreview map={lobbyStageSpec.map} sizePx={68} showSpawns />
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-[11px] text-neutral-300 leading-snug whitespace-pre-line">
                  {formatSentenceLineBreaks(lobbyStageSpec.terrainFocus)}
                </p>
                <div className="text-[10px] font-mono text-neutral-400">
                  {t('30 tank địch:', '30 Enemy Tanks:')} Basic {lobbyStageSpec.enemyComposition.BASIC} • Fast {lobbyStageSpec.enemyComposition.FAST} • Power {lobbyStageSpec.enemyComposition.POWER} • Armor {lobbyStageSpec.enemyComposition.ARMOR}
                </div>
              </div>
            </div>

            {role === 'HOST' && (
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 pt-1">
                {liveStageSpecs.map((stage) => {
                  const isUnlocked = stage.id <= userStageProgress.unlockedStage;
                  const isSelected = lobbyStageId === stage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      disabled={isBusy}
                      data-testid={`coop-lobby-stage-btn-${stage.id}`}
                      onClick={() => {
                        if (!isUnlocked) {
                          setErrorMsg(
                            t(
                              `Màn ${stage.id} đang bị khóa. Cần hoàn thành Màn ${stage.id - 1} để mở khóa.`,
                              `Stage ${stage.id} is locked. Complete Stage ${stage.id - 1} to unlock.`
                            )
                          );
                          return;
                        }
                        setErrorMsg(null);
                        const res = coopManager.setRoomStage(stage.id, user?.uid);
                        if (!res.success) {
                          setErrorMsg(
                            res.message ||
                              t(
                                `Không thể chọn Màn ${stage.id}.`,
                                `Unable to select Stage ${stage.id}.`
                              )
                          );
                        }
                      }}
                      className={`py-1.5 rounded-lg border text-[10px] font-mono font-extrabold flex items-center justify-center gap-0.5 transition-all ${
                        !isUnlocked
                          ? 'bg-neutral-900/60 border-neutral-800 text-neutral-600 cursor-not-allowed opacity-60'
                          : isSelected
                            ? 'bg-amber-500 border-amber-300 text-black cursor-pointer'
                            : 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:border-amber-500/60 cursor-pointer'
                      }`}
                    >
                      <span>S{stage.id}</span>
                      {!isUnlocked && <Lock className="w-2.5 h-2.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* 2 Player Slots */}
      {(() => {
        const rawHostAvatarUrl = avatarManager.getEffectivePlayerAvatarUrl({
          uid: room.hostUid,
          photoURL: role === 'HOST' ? user?.photoURL : null,
        });
        const hostAvatarUrl =
          rawHostAvatarUrl && !hostAvatarBroken ? rawHostAvatarUrl : '/avatar/ava01.png';
        const rawGuestAvatarUrl = room.guestUid
          ? avatarManager.getEffectivePlayerAvatarUrl({
              uid: room.guestUid,
              photoURL: role === 'GUEST' ? user?.photoURL : null,
            })
          : null;
        const guestAvatarUrl = room.guestUid
          ? rawGuestAvatarUrl && !guestAvatarBroken
            ? rawGuestAvatarUrl
            : '/avatar/ava03.png'
          : null;

        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Slot P1: Host */}
            <div className="p-3.5 rounded-xl bg-neutral-950/80 border border-amber-500/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-amber-500/20 border border-amber-500/40 overflow-hidden flex items-center justify-center text-amber-300 shrink-0">
                  {hostAvatarUrl ? (
                    <img
                      src={hostAvatarUrl}
                      alt={room.hostDisplayName}
                      data-testid="coop-lobby-host-avatar"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={() => {
                        if (!hostAvatarBroken) setHostAvatarBroken(true);
                      }}
                    />
                  ) : (
                    <UserCheck className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                    {t('P1 (Chủ phòng)', 'P1 (Host)')}
                  </div>
                  <div
                    className={`mt-0.5 inline-flex items-baseline px-2 py-0.5 rounded-md bg-neutral-900 text-xs font-bold text-white max-w-[165px] ${hostFrameClasses}`}
                  >
                    <span className="truncate">{resolvedHostName}</span>
                    {hostTrademarkBadge && (
                      <sup
                        data-testid="role-trademark-badge"
                        className="ml-0.5 text-[9px] font-black leading-none text-amber-300 select-none shrink-0"
                      >
                        {hostTrademarkBadge}
                      </sup>
                    )}
                  </div>
                </div>
              </div>
              <span
                className={`w-[112px] h-[28px] px-2 rounded border text-[10px] font-black uppercase inline-flex items-center justify-center text-center shrink-0 whitespace-nowrap ${
                  room.hostReady
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
                    : 'bg-neutral-900 text-neutral-400 border-neutral-700'
                }`}
              >
                {room.hostReady
                  ? t('Đã sẵn sàng', 'Ready')
                  : t('Chưa sẵn sàng', 'Not Ready')}
              </span>
            </div>

            {/* Slot P2: Guest */}
            <div
              className={`p-3.5 rounded-xl bg-neutral-950/80 border flex items-center justify-between gap-2 ${
                room.guestUid ? 'border-emerald-500/40' : 'border-dashed border-neutral-800'
              }`}
            >
              {room.guestUid ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/20 border border-emerald-500/40 overflow-hidden flex items-center justify-center text-emerald-300 shrink-0">
                      {guestAvatarUrl ? (
                        <img
                          src={guestAvatarUrl}
                          alt={resolvedGuestName}
                          data-testid="coop-lobby-guest-avatar"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          onError={() => {
                            if (!guestAvatarBroken) setGuestAvatarBroken(true);
                          }}
                        />
                      ) : (
                        <Users className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                        {isVsOnlineMode || (room.roomMode && room.roomMode !== 'COOP_ONLINE')
                          ? t('P2 (Đối thủ)', 'P2 (Opponent)')
                          : t('P2 (Đồng đội)', 'P2 (Partner)')}
                      </div>
                      <div
                        className={`mt-0.5 inline-flex items-baseline px-2 py-0.5 rounded-md bg-neutral-900 text-xs font-bold text-white max-w-[165px] ${guestFrameClasses}`}
                      >
                        <span className="truncate">{resolvedGuestName}</span>
                        {guestTrademarkBadge && (
                          <sup
                            data-testid="role-trademark-badge"
                            className="ml-0.5 text-[9px] font-black leading-none text-amber-300 select-none shrink-0"
                          >
                            {guestTrademarkBadge}
                          </sup>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span
                      className={`w-[112px] h-[28px] px-2 rounded border text-[10px] font-black uppercase inline-flex items-center justify-center text-center shrink-0 whitespace-nowrap ${
                        room.guestReady
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
                          : 'bg-neutral-900 text-neutral-400 border-neutral-700'
                      }`}
                    >
                      {room.guestReady
                        ? t('Đã sẵn sàng', 'Ready')
                        : t('Chưa sẵn sàng', 'Not Ready')}
                    </span>
                    {role === 'HOST' && room.status === 'WAITING' && (
                      <TacticalButton
                        data-testid="coop-lobby-kick-guest-btn"
                        variant="danger"
                        size="sm"
                        disabled={isBusy}
                        onClick={handleKickGuest}
                        title={t(
                          'Mời người chơi P2 ra khỏi phòng',
                          'Remove P2 from the room'
                        )}
                        className="w-[112px] shrink-0"
                        innerClassName="text-[10px] py-1 px-2 whitespace-nowrap"
                      >
                        <span>{t('Mời ra', 'Kick')}</span>
                      </TacticalButton>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2.5 text-neutral-500 py-1">
                  <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                  <span className="text-xs">
                    {t('Đang chờ P2 tham gia phòng...', 'Waiting for P2 to join the room...')}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Action Buttons — aligned left on mobile so Ready/Unready is never blocked by bottom-right Online button */}
      <div className="flex flex-wrap items-center justify-start sm:justify-end gap-3 pt-2 border-t border-neutral-800">
        <div className="flex items-center gap-2.5">
          <TacticalButton
            variant={myReady ? 'secondary' : 'emerald'}
            size="md"
            onClick={handleToggleReady}
            disabled={isBusy || (role === 'GUEST' && !room.guestUid)}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{myReady ? t('Hủy sẵn sàng', 'Unready') : t('Sẵn sàng', 'Ready')}</span>
          </TacticalButton>

          {role === 'HOST' && (
            <TacticalButton
              variant="primary"
              size="md"
              showChevron
              onClick={handleHostStartMatch}
              disabled={isBusy || !bothReady}
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>{t('Vào trận', 'Start Match')}</span>
            </TacticalButton>
          )}
        </div>
      </div>
    </div>
  );
};
