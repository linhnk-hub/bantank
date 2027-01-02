/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Info,
  LogOut,
  Menu,
  MessageSquare,
  Music,
  Settings,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { useLanguage } from '../core/i18n.ts';
import { SoundManager } from '../core/audio.ts';
import { MusicManager } from '../core/musicManager.ts';

export interface TopMenuActionDrawerProps {
  onOpenSettings?: () => void;
  onOpenFriends?: () => void;
  pendingFriendRequestsCount?: number;
  onOpenSupport?: () => void;
  onOpenContact?: () => void;
  onOpenDevTools?: () => void;
  onExit?: () => void;
  exitLabel?: string;
  isSuperAdmin?: boolean;
  isExitDisabled?: boolean;
  hideSettings?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /** When true, displays actions directly inline on desktop (`lg:`) while keeping the slide-out hamburger drawer on smaller screens. */
  desktopInline?: boolean;
}

/**
 * Unified Top Menu Horizontal Slide-Out Action Drawer:
 * - Hamburger 3-line button on the right
 * - Clicking toggles a smooth horizontal slide from right to left revealing BGM, SFX, Friends, Settings, Info, Contact, (QA), Exit
 */
export const TopMenuActionDrawer: React.FC<TopMenuActionDrawerProps> = ({
  onOpenSettings,
  onOpenFriends,
  pendingFriendRequestsCount = 0,
  onOpenSupport,
  onOpenContact,
  onOpenDevTools,
  onExit,
  exitLabel,
  isSuperAdmin = false,
  isExitDisabled = false,
  hideSettings = false,
  onOpenChange,
  desktopInline = false,
}) => {
  const { t } = useLanguage();
  const soundManager = SoundManager.getInstance();
  const musicManager = MusicManager.getInstance();
  const [isOpen, setIsOpen] = useState(false);
  const [isBgmMuted, setIsBgmMuted] = useState<boolean>(() => soundManager.isBgmMuted());
  const [isSfxMuted, setIsSfxMuted] = useState<boolean>(() => !soundManager.getSettings().sfxEnabled);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncAudio = () => {
      setIsBgmMuted(soundManager.isBgmMuted());
      setIsSfxMuted(!soundManager.getSettings().sfxEnabled);
    };
    syncAudio();
    const unsubSound = soundManager.subscribe(syncAudio);
    const unsubMusic = musicManager.subscribe(syncAudio);
    return () => {
      unsubSound();
      unsubMusic();
    };
  }, [soundManager, musicManager]);

  useEffect(() => {
    onOpenChange?.(isOpen);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, [isOpen]);

  const handleToggleBgm = () => {
    soundManager.unlock();
    soundManager.toggleBgmMute();
    musicManager.onVolumeOrToggleChanged();
    setIsBgmMuted(soundManager.isBgmMuted());
  };

  const handleToggleSfx = () => {
    soundManager.unlock();
    const current = soundManager.getSettings();
    const nextSfxEnabled = !current.sfxEnabled;
    soundManager.updateSettings({ sfxEnabled: nextSfxEnabled });
    setIsSfxMuted(!nextSfxEnabled);
  };

  const resolvedExitLabel = exitLabel || t('Thoát', 'Exit');

  return (
    <div
      ref={containerRef}
      data-testid="top-menu-action-drawer"
      className="flex items-center justify-end gap-1 shrink-0"
    >
      {/* Horizontal slide-out tray (always visible inline on lg+ when desktopInline is enabled) */}
      <div
        data-testid="top-menu-slide-tray"
        aria-hidden={desktopInline ? undefined : !isOpen}
        className={`flex items-center justify-end gap-0.5 sm:gap-1 ${
          desktopInline ? 'lg:max-w-none lg:opacity-100 lg:translate-x-0 lg:pointer-events-auto lg:gap-2' : ''
        } overflow-hidden transition-all duration-250 ease-out ${
          isOpen
            ? 'max-w-[420px] opacity-100 translate-x-0 pointer-events-auto mr-0.5'
            : 'max-w-0 opacity-0 translate-x-4 pointer-events-none'
        }`}
      >
        <button
          type="button"
          tabIndex={desktopInline ? 0 : isOpen ? 0 : -1}
          data-testid="top-menu-drawer-bgm-btn"
          onClick={handleToggleBgm}
          aria-pressed={isBgmMuted}
          aria-label={isBgmMuted ? t('Bật nhạc nền', 'Enable music') : t('Tắt nhạc nền', 'Mute music')}
          title={isBgmMuted ? t('Bật nhạc nền', 'Enable music') : t('Tắt nhạc nền', 'Mute music')}
          className={`relative flex items-center justify-center min-w-[32px] min-h-[32px] sm:min-w-[36px] sm:min-h-[36px] p-1 sm:p-1.5 bg-transparent border-0 shadow-none transition-colors cursor-pointer active:scale-95 shrink-0 touch-manipulation ${
            isBgmMuted ? 'text-[#FF0055] hover:text-rose-400' : 'text-[#00F0FF] hover:text-[#FFB800]'
          }`}
        >
          {isBgmMuted ? (
            <span className="relative inline-flex items-center justify-center w-4 h-4 shrink-0" aria-hidden="true">
              <Music className="w-4 h-4 opacity-90" />
              <span className="pointer-events-none absolute w-[16px] h-[1.75px] bg-[#FF0055] -rotate-45 rounded-full shadow-[0_0_0_1px_rgba(5,5,16,0.95)]" />
            </span>
          ) : (
            <Music className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          tabIndex={desktopInline ? 0 : isOpen ? 0 : -1}
          data-testid="top-menu-drawer-sfx-btn"
          onClick={handleToggleSfx}
          aria-pressed={isSfxMuted}
          aria-label={isSfxMuted ? t('Bật âm thanh', 'Enable sound') : t('Tắt âm thanh', 'Mute sound')}
          title={isSfxMuted ? t('Bật âm thanh', 'Enable sound') : t('Tắt âm thanh', 'Mute sound')}
          className={`flex items-center justify-center min-w-[32px] min-h-[32px] sm:min-w-[36px] sm:min-h-[36px] p-1 sm:p-1.5 bg-transparent border-0 shadow-none transition-colors cursor-pointer active:scale-95 shrink-0 touch-manipulation ${
            isSfxMuted ? 'text-[#FF0055] hover:text-rose-400' : 'text-[#00F0FF] hover:text-[#FFB800]'
          }`}
        >
          {isSfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {onOpenFriends && (
          <button
            type="button"
            tabIndex={desktopInline ? 0 : isOpen ? 0 : -1}
            data-testid="top-menu-drawer-friends-btn"
            onClick={() => {
              setIsOpen(false);
              onOpenFriends();
            }}
            aria-label={t('Bạn bè', 'Friends')}
            title={t('Bạn bè', 'Friends')}
            className="relative flex items-center justify-center min-w-[32px] min-h-[32px] sm:min-w-[36px] sm:min-h-[36px] p-1 sm:p-1.5 bg-transparent border-0 shadow-none text-[#00F0FF] hover:text-[#FFB800] transition-colors cursor-pointer active:scale-95 shrink-0 touch-manipulation"
          >
            <Users className="w-4 h-4" />
            {pendingFriendRequestsCount > 0 && (
              <span
                data-testid="top-menu-friends-badge"
                className="absolute top-0.5 right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#FF0055] text-white text-[9px] font-black leading-[14px] text-center"
              >
                {pendingFriendRequestsCount > 9 ? '9+' : pendingFriendRequestsCount}
              </span>
            )}
          </button>
        )}

        {!hideSettings && onOpenSettings && (
          <button
            type="button"
            tabIndex={desktopInline ? 0 : isOpen ? 0 : -1}
            data-testid="top-menu-drawer-settings-btn"
            onClick={() => {
              setIsOpen(false);
              onOpenSettings();
            }}
            aria-label={t('Thiết lập', 'Settings')}
            title={t('Thiết lập', 'Settings')}
            className="flex items-center justify-center min-w-[32px] min-h-[32px] sm:min-w-[36px] sm:min-h-[36px] p-1 sm:p-1.5 bg-transparent border-0 shadow-none text-[#00F0FF] hover:text-[#FFB800] transition-colors cursor-pointer active:scale-95 shrink-0 touch-manipulation"
          >
            <Settings className="w-4 h-4" />
          </button>
        )}

        {onOpenSupport && (
          <button
            type="button"
            tabIndex={desktopInline ? 0 : isOpen ? 0 : -1}
            data-testid="top-menu-drawer-info-btn"
            onClick={() => {
              setIsOpen(false);
              onOpenSupport();
            }}
            aria-label={t('Thông tin', 'Information')}
            title={t('Thông tin', 'Information')}
            className="flex items-center justify-center min-w-[36px] min-h-[36px] p-1.5 bg-transparent border-0 shadow-none text-[#00F0FF] hover:text-[#FFB800] transition-colors cursor-pointer active:scale-95 shrink-0 touch-manipulation"
          >
            <Info className="w-4 h-4" />
          </button>
        )}

        {onOpenContact && (
          <button
            type="button"
            tabIndex={desktopInline ? 0 : isOpen ? 0 : -1}
            data-testid="top-menu-drawer-contact-btn"
            onClick={() => {
              setIsOpen(false);
              onOpenContact();
            }}
            aria-label={t('Liên hệ', 'Contact')}
            title={t('Liên hệ', 'Contact')}
            className="flex items-center justify-center min-w-[36px] min-h-[36px] p-1.5 bg-transparent border-0 shadow-none text-[#00F0FF] hover:text-[#FFB800] transition-colors cursor-pointer active:scale-95 shrink-0 touch-manipulation"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        )}

        {isSuperAdmin && onOpenDevTools && (
          <button
            type="button"
            tabIndex={desktopInline ? 0 : isOpen ? 0 : -1}
            data-testid="top-menu-drawer-qa-btn"
            onClick={() => {
              setIsOpen(false);
              onOpenDevTools();
            }}
            aria-label="QA (Admin)"
            title="QA (Admin)"
            className="flex items-center justify-center min-w-[36px] min-h-[36px] p-1.5 bg-transparent border-0 shadow-none text-[#00F0FF] hover:text-[#FFB800] transition-colors cursor-pointer active:scale-95 shrink-0 touch-manipulation"
          >
            <Wrench className="w-4 h-4" />
          </button>
        )}

        {onExit && (
          <button
            type="button"
            tabIndex={desktopInline ? 0 : isOpen ? 0 : -1}
            data-testid="top-menu-drawer-exit-btn"
            onClick={() => {
              setIsOpen(false);
              onExit();
            }}
            disabled={isExitDisabled}
            aria-label={resolvedExitLabel}
            title={resolvedExitLabel}
            className="flex items-center justify-center min-w-[36px] min-h-[36px] p-1.5 bg-transparent border-0 shadow-none text-[#FF0055] hover:text-rose-400 transition-colors cursor-pointer active:scale-95 disabled:opacity-50 shrink-0 touch-manipulation"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 3-Line Hamburger Toggle Button (hidden on lg+ when desktopInline is enabled) */}
      <button
        type="button"
        data-testid="top-menu-hamburger-btn"
        aria-expanded={isOpen}
        aria-label={isOpen ? t('Đóng menu', 'Close menu') : t('Mở menu', 'Open menu')}
        title={isOpen ? t('Đóng menu', 'Close menu') : t('Menu chức năng', 'Menu')}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`${
          desktopInline ? 'flex lg:hidden' : 'flex'
        } items-center justify-center min-w-[36px] min-h-[36px] p-1.5 bg-transparent border-0 shadow-none transition-colors cursor-pointer active:scale-95 shrink-0 touch-manipulation ${
          isOpen ? 'text-[#00F0FF]' : 'text-[#EAF4FF] hover:text-[#FFB800]'
        }`}
      >
        {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
    </div>
  );
};
