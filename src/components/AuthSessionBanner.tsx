/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  AuthManager,
  getUserDisplayLabel,
  resolveUserRole,
  getRoleNameFrameClasses,
  getRoleTrademarkBadge,
} from '../core/authManager.ts';
import { SessionManager, type SessionStateSnapshot, type SessionStateStatus } from '../core/sessionManager.ts';
import { AvatarManager } from '../core/avatarManager.ts';
import {
  LogIn,
  LogOut,
  RefreshCw,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import { SessionAlertModal } from './SessionAlertModal.tsx';
import { TopMenuActionDrawer } from './TopMenuActionDrawer.tsx';
import { formatSentenceLineBreaks } from '../core/textFormat.ts';
import { useLanguage, type SupportedLanguage } from '../core/i18n.ts';
import { PlayerLevelManager } from '../core/playerLevelSystem.ts';

export interface SessionBadgeDisplay {
  label: string;
  badgeStyle: string;
  dotStyle: string;
}

export function formatAccountStatusMessage(
  rawMessage: string | null | undefined,
  status?: SessionStateStatus,
  lang: SupportedLanguage = 'vi'
): string {
  if (!rawMessage) {
    if (status === 'DISPLACED') {
      return lang === 'en'
        ? 'This account is currently active on another device. The current match is paused.'
        : 'Tài khoản này đang được mở trên một thiết bị khác. Trận đấu hiện tại đã tạm dừng.';
    }
    if (status === 'PAUSED_IDLE' || status === 'EXPIRED') {
      return lang === 'en'
        ? 'Account session paused due to inactivity. Please sign in again to continue.'
        : 'Tài khoản đã tạm dừng sau 5 phút không hoạt động. Vui lòng đăng nhập lại để tiếp tục.';
    }
    if (status === 'CONNECTION_LOST_UNVERIFIED') {
      return lang === 'en'
        ? 'Network connection lost while verifying account. Match is paused until reconnected.'
        : 'Mất kết nối mạng khi kiểm tra tài khoản. Trận đấu đang tạm dừng cho đến khi kết nối lại.';
    }
    return '';
  }

  return rawMessage
    .replace(/Phiên đăng nhập đã được mở trên một thiết bị khác/gi, 'Tài khoản này đang được mở trên một thiết bị khác')
    .replace(/Phiên làm việc đã tạm dừng sau 5 phút không hoạt động/gi, 'Tài khoản đã tạm dừng sau 5 phút không hoạt động')
    .replace(/Phiên đăng nhập/gi, 'Tài khoản')
    .replace(/Phiên làm việc/gi, 'Trạng thái online')
    .replace(/Phiên hoạt động/gi, 'Đã xác thực')
    .replace(/Bị chiếm phiên/gi, 'Đang mở ở thiết bị khác')
    .replace(/Phiên hết hạn/gi, 'Tạm dừng do ngưng thao tác')
    .replace(/quyền gia hạn phiên/gi, 'kết nối bảo mật tài khoản')
    .replace(/kích hoạt phiên/gi, 'kết nối máy chủ')
    .replace(/khởi tạo phiên/gi, 'kết nối máy chủ')
    .replace(/phiên chơi/gi, 'kết nối tài khoản');
}

export function getSessionBadgeInfo(
  status: SessionStateStatus,
  isProcessing: boolean,
  isHeartbeatInFlight: boolean,
  hasUser: boolean,
  lang: SupportedLanguage = 'vi'
): SessionBadgeDisplay {
  const isEn = lang === 'en';
  if (isProcessing && !hasUser) {
    return {
      label: isEn ? 'Signing in...' : 'Đang đăng nhập...',
      badgeStyle: 'bg-amber-950/80 text-amber-300 border-amber-800/80',
      dotStyle: 'bg-amber-400 animate-pulse',
    };
  }

  if (!hasUser) {
    return {
      label: isEn ? 'Not signed in' : 'Chưa đăng nhập',
      badgeStyle: 'bg-neutral-800 text-neutral-400 border-neutral-700',
      dotStyle: 'bg-neutral-500',
    };
  }

  // User is authenticated with Google
  switch (status) {
    case 'ACQUIRING':
      return {
        label: isEn ? 'Verifying account...' : 'Đang kiểm tra tài khoản...',
        badgeStyle: 'bg-amber-950/80 text-amber-300 border-amber-800/80',
        dotStyle: 'bg-amber-400 animate-pulse',
      };
    case 'ACTIVE':
      if (isHeartbeatInFlight) {
        return {
          label: isEn ? 'Checking connection...' : 'Đang kiểm tra kết nối...',
          badgeStyle: 'bg-sky-950/80 text-sky-300 border-sky-800/80',
          dotStyle: 'bg-sky-400 animate-pulse',
        };
      }
      return {
        label: '',
        badgeStyle: 'hidden',
        dotStyle: 'bg-emerald-400',
      };
    case 'CONNECTION_LOST_UNVERIFIED':
      return {
        label: isEn ? 'Connection lost' : 'Mất kết nối',
        badgeStyle: 'bg-amber-950/80 text-amber-300 border-amber-800/80',
        dotStyle: 'bg-amber-400',
      };
    case 'DISPLACED':
      return {
        label: isEn ? 'Active on another device' : 'Đang mở ở thiết bị khác',
        badgeStyle: 'bg-rose-950/80 text-rose-300 border-rose-800/80',
        dotStyle: 'bg-rose-500',
      };
    case 'PAUSED_IDLE':
    case 'EXPIRED':
      return {
        label: isEn ? 'Paused due to inactivity' : 'Tạm dừng do ngưng thao tác',
        badgeStyle: 'bg-rose-950/80 text-rose-300 border-rose-800/80',
        dotStyle: 'bg-rose-500',
      };
    case 'NO_SESSION':
      return {
        label: isEn ? 'Server disconnected' : 'Chưa kết nối máy chủ',
        badgeStyle: 'bg-amber-950/80 text-amber-300 border-amber-800/80',
        dotStyle: 'bg-amber-400',
      };
    case 'HEARTBEAT_REJECTED_UNCLASSIFIED':
    default:
      return {
        label: isEn ? 'Verification required' : 'Cần xác thực',
        badgeStyle: 'bg-amber-950/80 text-amber-300 border-amber-800/80',
        dotStyle: 'bg-amber-400 animate-pulse',
      };
  }
}

interface AuthSessionBannerProps {
  onStartMatchAllowedChange?: (allowed: boolean) => void;
  isBattleScreen?: boolean;
  onlineBattleExitMode?: boolean;
  onRequestExitOnlineMatch?: () => void;
  onTopMenuOpenChange?: (isOpen: boolean) => void;
  isSuperAdmin?: boolean;
  onOpenSettings?: () => void;
  onOpenFriends?: () => void;
  pendingFriendRequestsCount?: number;
  onOpenSupport?: () => void;
  onOpenContact?: () => void;
  onOpenDevTools?: () => void;
  onQuitToHome?: () => void;
}

export const AuthSessionBanner: React.FC<AuthSessionBannerProps> = ({
  onStartMatchAllowedChange,
  isBattleScreen = false,
  onlineBattleExitMode = false,
  onRequestExitOnlineMatch,
  onTopMenuOpenChange,
  isSuperAdmin = false,
  onOpenSettings,
  onOpenFriends,
  pendingFriendRequestsCount = 0,
  onOpenSupport,
  onOpenContact,
  onOpenDevTools,
  onQuitToHome,
}) => {
  const { lang: language, t } = useLanguage();
  const authManager = AuthManager.getInstance();
  const sessionManager = SessionManager.getInstance();
  const avatarManager = AvatarManager.getInstance();

  const levelMgr = PlayerLevelManager.getInstance();

  const [user, setUser] = useState(() => authManager.getCurrentUser());
  const [session, setSession] = useState<SessionStateSnapshot>(() => sessionManager.getSnapshot());
  const [, setAvatarTick] = useState(0);
  const [levelProgress, setLevelProgress] = useState(() =>
    levelMgr.getLevelProgressForUid(authManager.getCurrentUser()?.uid ?? null)
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (user?.uid) {
      avatarManager.observeUserMetadata(user.uid);
    }
    const unsubAuth = authManager.subscribe((u) => {
      setUser(u);
      if (u?.uid) {
        avatarManager.observeUserMetadata(u.uid);
      }
      if (u && sessionManager.getSnapshot().status === 'NO_SESSION') {
        sessionManager.acquireSession(u.uid);
      }
    });

    const unsubSession = sessionManager.subscribe((s) => {
      setSession(s);
      if (s.status === 'NO_SESSION' && s.message) {
        setFeedbackMsg({ type: 'error', text: formatAccountStatusMessage(s.message, s.status, language) });
      }
      if (onStartMatchAllowedChange) {
        onStartMatchAllowedChange(s.status === 'ACTIVE' || authManager.isTrialMode());
      }
    });

    const unsubAvatar = avatarManager.subscribe(() => {
      setAvatarTick((t) => t + 1);
    });

    const syncRank = () => {
      setLevelProgress(levelMgr.getLevelProgressForUid(authManager.getCurrentUser()?.uid ?? null));
    };
    syncRank();
    const unsubLevel = levelMgr.subscribeExternalSync(syncRank);

    return () => {
      unsubAuth();
      unsubSession();
      unsubAvatar();
      unsubLevel();
    };
  }, [authManager, sessionManager, avatarManager, levelMgr, user?.uid, onStartMatchAllowedChange, language]);

  const handleSignIn = async () => {
    setIsProcessing(true);
    setFeedbackMsg(null);
    try {
      const res = await authManager.signInWithGoogle();
      if (!res.isValid) {
        setFeedbackMsg({
          type: 'error',
          text: res.errorMessage || t('Đăng nhập không thành công.', 'Sign-in failed.'),
        });
      }
    } catch (e: any) {
      setFeedbackMsg({
        type: 'error',
        text: e?.message || t('Lỗi đăng nhập Google.', 'Google sign-in error.'),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSignOut = async () => {
    setIsProcessing(true);
    try {
      await sessionManager.releaseSessionAndSignOut();
      setFeedbackMsg({
        type: 'success',
        text: t('Đã đăng xuất an toàn.', 'Signed out safely.'),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRetryAcquire = async () => {
    if (!user) return;
    setIsProcessing(true);
    setFeedbackMsg(null);
    try {
      const res = await sessionManager.acquireSession(user.uid);
      if (!res.success && res.message) {
        setFeedbackMsg({
          type: 'error',
          text: formatAccountStatusMessage(res.message, session.status, language),
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReauth = async () => {
    setIsProcessing(true);
    setFeedbackMsg(null);
    try {
      const res = await sessionManager.handleUserReauthenticate();
      setFeedbackMsg({
        type: res.success ? 'success' : 'error',
        text: formatAccountStatusMessage(res.message, session.status, language),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const isTrialMode = authManager.isTrialMode();

  const badgeInfo = getSessionBadgeInfo(
    session.status,
    isProcessing,
    session.isHeartbeatInFlight ?? false,
    Boolean(user),
    language
  );

  const effectiveAvatarUrl = user
    ? avatarManager.getEffectivePlayerAvatarUrl({
        uid: user.uid,
        photoURL: user.photoURL,
      })
    : null;

  return (
    <>
      {/* Top Banner Status Bar — tucked inside panel chamber clearing corner cyan brackets */}
      <div className="relative mx-3 sm:mx-8 bg-[#08121d]/40 border-b border-[#5b87ab]/30 px-2 sm:px-3 pt-4 pb-2 sm:py-1.5 flex items-center justify-between gap-2 text-xs sm:text-sm text-[#EAF4FF] shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0">
          {user ? (
            (() => {
              const profileMeta = user.uid ? avatarManager.getUserMetadata(user.uid) : null;
              const effectiveUser = {
                ...user,
                displayName: profileMeta?.displayName || user.displayName,
              };
              const displayLabel = getUserDisplayLabel(effectiveUser);
              const userRole = resolveUserRole(user);
              void getRoleNameFrameClasses(userRole);
              const roleTrademarkBadge = getRoleTrademarkBadge(userRole);
              const rankLabel =
                levelProgress.xpVerificationStatus === 'VERIFIED'
                  ? language === 'en'
                    ? levelProgress.rankNameEn
                    : levelProgress.rankNameVi
                  : t('Chưa xác minh', 'Unverified');
              return (
                <div className="flex items-center gap-1.5 px-1 py-0.5 min-w-0">
                  {effectiveAvatarUrl ? (
                    <img
                      src={effectiveAvatarUrl}
                      alt={displayLabel}
                      className="w-6 h-6 rounded-full object-cover shrink-0 border border-[#7c9eb8]/60"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <UserCheck className="w-4 h-4 text-[#00F0FF] shrink-0" />
                  )}
                  <span className="inline-flex items-baseline font-bold text-[#FFB800] text-xs sm:text-sm min-w-0">
                    <span className="truncate max-w-[115px] xs:max-w-[145px] sm:max-w-[220px]">
                      {displayLabel}
                    </span>
                    {roleTrademarkBadge && (
                      <sup
                        data-testid="role-trademark-badge"
                        className="ml-0.5 text-[10px] font-black leading-none text-[#FFB800] select-none shrink-0"
                      >
                        {roleTrademarkBadge}
                      </sup>
                    )}
                  </span>
                  <span
                    data-testid="battle-header-player-rank"
                    className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#2a1d0b]/90 border border-[#d69128]/75 text-[10px] sm:text-xs font-bold text-[#ffcb66] shrink-0 whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,220,145,0.2)]"
                  >
                    {rankLabel}
                  </span>
                  {badgeInfo.label && (
                    <span className={`hidden sm:inline-block text-[11px] px-1.5 py-0.5 rounded font-medium shrink-0 ${badgeInfo.badgeStyle}`}>
                      {badgeInfo.label}
                    </span>
                  )}
                </div>
              );
            })()
          ) : isTrialMode ? (
            <div className="flex items-center gap-1.5 px-1 py-0.5 text-[#FFB800] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#FFB800] animate-pulse" />
              <span>
                {t('CHƠI THỬ', 'TRIAL PLAY')}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[#FFB800]">
              <span className={`w-2 h-2 rounded-full ${badgeInfo.dotStyle}`} />
              <AlertTriangle className="w-4 h-4" />
              <span>
                {isProcessing
                  ? t('Đang đăng nhập...', 'Signing in...')
                  : t(
                      'Chưa đăng nhập',
                      'Not signed in'
                    )}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {user && session.status === 'NO_SESSION' && (
            <button
              onClick={handleRetryAcquire}
              disabled={isProcessing}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFB800] hover:bg-amber-400 text-[#050510] transition-all font-bold text-xs active:scale-95 disabled:opacity-50"
              title={t('Thử kết nối lại', 'Retry connection')}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
              <span>{t('Kết nối', 'Connect')}</span>
            </button>
          )}

          {isBattleScreen && onlineBattleExitMode ? (
            <button
              type="button"
              data-testid="online-battle-exit-btn"
              onClick={() => onRequestExitOnlineMatch?.()}
              className="flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded bg-[#FF0055]/15 hover:bg-[#FF0055] border border-[#FF0055]/75 text-rose-200 hover:text-white font-btn font-black text-xs uppercase tracking-wider transition-all cursor-pointer active:scale-95 shrink-0 touch-manipulation"
              aria-label={t('Thoát', 'Exit')}
              title={t('Thoát trận đấu', 'Exit Match')}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Thoát', 'Exit')}</span>
            </button>
          ) : isBattleScreen ? (
            <TopMenuActionDrawer
              onOpenSettings={onOpenSettings}
              onOpenFriends={onOpenFriends}
              pendingFriendRequestsCount={pendingFriendRequestsCount}
              onOpenSupport={onOpenSupport}
              onOpenContact={onOpenContact}
              onOpenDevTools={onOpenDevTools}
              onExit={onQuitToHome ?? handleSignOut}
              exitLabel={t('Về trang chủ', 'Return Home')}
              isSuperAdmin={isSuperAdmin}
              isExitDisabled={isProcessing}
              hideSettings={isTrialMode}
              onOpenChange={onTopMenuOpenChange}
            />
          ) : user ? (
            <TopMenuActionDrawer
              onOpenSettings={onOpenSettings}
              onOpenFriends={onOpenFriends}
              pendingFriendRequestsCount={pendingFriendRequestsCount}
              onOpenSupport={onOpenSupport}
              onOpenContact={onOpenContact}
              onOpenDevTools={onOpenDevTools}
              onExit={handleSignOut}
              exitLabel={t('Thoát', 'Exit')}
              isSuperAdmin={isSuperAdmin}
              isExitDisabled={isProcessing}
              onOpenChange={onTopMenuOpenChange}
            />
          ) : (
            <button
              onClick={handleSignIn}
              disabled={isProcessing}
              className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#FFB800] hover:bg-amber-400 text-[#050510] font-bold transition-all shadow active:scale-95 disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {isProcessing
                  ? t('Đang xác thực...', 'Authenticating...')
                  : t('Đăng nhập Google', 'Sign in with Google')}
              </span>
            </button>
          )}
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`px-3 py-1.5 text-[11px] font-medium flex items-center justify-between ${
            feedbackMsg.type === 'error'
              ? 'bg-red-950/90 text-red-300 border-b border-red-800/80'
              : 'bg-emerald-950/90 text-emerald-300 border-b border-emerald-800/80'
          }`}
        >
          <span className="whitespace-pre-line">
            {formatSentenceLineBreaks(formatAccountStatusMessage(feedbackMsg.text, session.status, language))}
          </span>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="text-neutral-400 hover:text-white px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Protective Interruption Modal */}
      <SessionAlertModal
        session={session}
        isProcessing={isProcessing}
        onReauth={handleReauth}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />
    </>
  );
};
