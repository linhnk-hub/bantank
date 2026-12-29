/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Music, ShieldAlert, Wrench } from 'lucide-react';
import { GameLogo } from './GameLogo.tsx';
import { LanguageSelector } from './LanguageSelector.tsx';
import { QuickAudioToggleButton } from './QuickAudioToggleButton.tsx';
import { TacticalConsoleFrame } from './TacticalConsoleFrame.tsx';
import { SoundManager } from '../core/audio.ts';
import { MusicManager, type HomeBackgroundVideoConfig } from '../core/musicManager.ts';
import {
  MaintenanceManager,
  buildMaintenanceNoticeMessage,
  type SystemMaintenanceConfigDocument,
} from '../core/maintenanceManager.ts';
import { formatSentenceLineBreaks } from '../core/textFormat.ts';
import { useLanguage } from '../core/i18n.ts';

export const HOME_INTRO_REVEAL_DELAY_MS = 5000;

export interface WelcomeScreenProps {
  onSignIn: () => Promise<void>;
  onStartTrialMode?: () => void;
  isProcessing: boolean;
  isAuthChecking?: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  onClearFeedback: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onSignIn,
  onStartTrialMode,
  isProcessing,
  isAuthChecking = false,
  errorMessage,
  successMessage,
  onClearFeedback,
}) => {
  const { t } = useLanguage();
  const musicManager = MusicManager.getInstance();
  const maintenanceMgr = MaintenanceManager.getInstance();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const introTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasScheduledIntroRef = useRef<boolean>(false);
  const [isIntroUiVisible, setIsIntroUiVisible] = useState<boolean>(false);
  const [maintenanceConfig, setMaintenanceConfig] = useState<SystemMaintenanceConfigDocument>(() =>
    maintenanceMgr.getConfig()
  );
  const [homeVideoConfig, setHomeVideoConfig] = useState<HomeBackgroundVideoConfig | null>(() =>
    musicManager.getHomeVideoConfig()
  );
  const [homeVideoUrl, setHomeVideoUrl] = useState<string | null>(() =>
    musicManager.getHomeVideoUrl()
  );
  const [isHomeVideoLoading, setIsHomeVideoLoading] = useState<boolean>(() =>
    musicManager.isHomeVideoLoading()
  );
  const [homeVideoError, setHomeVideoError] = useState<string | null>(() =>
    musicManager.getHomeVideoError()
  );
  const [isVideoBuffering, setIsVideoBuffering] = useState<boolean>(() =>
    Boolean(musicManager.getHomeVideoUrl()) && !musicManager.isHomeVideoLoaded()
  );
  const [isAwaitingAudioUnlock, setIsAwaitingAudioUnlock] = useState<boolean>(() =>
    musicManager.isAwaitingAutoplayUnlock() && !SoundManager.getInstance().isHomeBgmMuted()
  );
  const [hasWelcomeArt, setHasWelcomeArt] = useState<boolean>(true);
  const [hasLoginBtnArt, setHasLoginBtnArt] = useState<boolean>(true);
  const [hasTrialBtnArt, setHasTrialBtnArt] = useState<boolean>(true);

  // Gate 2C Task 3: Deterministic 5.000s Home intro timeline (mount-scoped, immune to rerenders & slow video load)
  useEffect(() => {
    if (hasScheduledIntroRef.current) return;
    hasScheduledIntroRef.current = true;
    introTimerRef.current = setTimeout(() => {
      introTimerRef.current = null;
      setIsIntroUiVisible(true);
    }, HOME_INTRO_REVEAL_DELAY_MS);

    return () => {
      if (introTimerRef.current !== null) {
        clearTimeout(introTimerRef.current);
        introTimerRef.current = null;
      }
      hasScheduledIntroRef.current = false;
    };
  }, []);

  useEffect(() => {
    SoundManager.getInstance().unlock();
    musicManager.syncMenuPlayback();
  }, [musicManager]);

  useEffect(() => {
    const unsubMaint = maintenanceMgr.subscribe(() => {
      setMaintenanceConfig(maintenanceMgr.getConfig());
    });
    return unsubMaint;
  }, [maintenanceMgr]);

  useEffect(() => {
    const syncAudioPrompt = () => {
      setIsAwaitingAudioUnlock(
        musicManager.isAwaitingAutoplayUnlock() && !SoundManager.getInstance().isHomeBgmMuted()
      );
    };
    syncAudioPrompt();
    const unsubSound = SoundManager.getInstance().subscribe(syncAudioPrompt);
    const unsubMusic = musicManager.subscribe(() => {
      const nextConfig = musicManager.getHomeVideoConfig();
      const nextUrl = musicManager.getHomeVideoUrl();
      setHomeVideoConfig(nextConfig);
      setHomeVideoUrl((prevUrl) => {
        if (nextUrl && nextUrl !== prevUrl && !musicManager.isHomeVideoLoaded(nextUrl)) {
          setIsVideoBuffering(true);
        } else if (!nextUrl || musicManager.isHomeVideoLoaded(nextUrl)) {
          setIsVideoBuffering(false);
        }
        return nextUrl;
      });
      setIsHomeVideoLoading(musicManager.isHomeVideoLoading());
      setHomeVideoError(musicManager.getHomeVideoError());
      syncAudioPrompt();
    });
    return () => {
      unsubSound();
      unsubMusic();
    };
  }, [musicManager]);

  const tryPlayIntroVideo = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    el.defaultMuted = true;
    // Prevent unrelated React rerenders from interrupting or restarting active intro playback
    if (!el.paused && el.readyState >= 2) return;
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Ignore strict browser policy errors; fallback listeners remain active
      });
    }
  };

  useEffect(() => {
    if (homeVideoConfig?.isEnabled && homeVideoUrl) {
      tryPlayIntroVideo();
    }
  }, [homeVideoConfig?.isEnabled, homeVideoUrl]);

  useEffect(() => {
    const handleVisibility = () => {
      const el = videoRef.current;
      if (!el) return;
      if (document.visibilityState === 'hidden') {
        el.pause();
      } else if (homeVideoConfig?.isEnabled) {
        tryPlayIntroVideo();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [homeVideoConfig?.isEnabled]);

  const isMaintenanceActive = Boolean(maintenanceConfig.isActive);
  const maintenanceNoticeText =
    maintenanceConfig.message ||
    buildMaintenanceNoticeMessage(maintenanceConfig.startAtMs, maintenanceConfig.endAtMs);
  const effectiveVideoSrc = musicManager.getHomeVideoPlaybackSrc() || homeVideoUrl;

  const introBackdrop = (
    <>
      {/* Full-screen Intro Background Video (edge-to-edge underneath the top-layer armored panel frame) */}
      {homeVideoConfig?.isEnabled && effectiveVideoSrc && (
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <video
            ref={videoRef}
            key={homeVideoConfig.videoId || 'intro-bantank'}
            src={effectiveVideoSrc}
            autoPlay
            muted
            playsInline
            preload="metadata"
            loop={homeVideoConfig.loop !== false}
            style={{ opacity: isIntroUiVisible ? homeVideoConfig.opacity : 1 }}
            className="w-full h-full object-cover transition-opacity duration-[1200ms] ease-out"
            onLoadStart={() => {
              if (!musicManager.isHomeVideoLoaded(homeVideoUrl)) {
                setIsVideoBuffering(true);
              }
            }}
            onLoadedMetadata={(e) => {
              const savedTime = musicManager.getHomeVideoPlaybackTime();
              if (savedTime > 0 && Math.abs(e.currentTarget.currentTime - savedTime) > 0.5) {
                try {
                  e.currentTarget.currentTime = savedTime;
                } catch {
                  // ignore seek error
                }
              }
            }}
            onLoadedData={() => {
              musicManager.markHomeVideoLoaded(homeVideoUrl);
              setIsVideoBuffering(false);
              tryPlayIntroVideo();
              musicManager.syncMenuPlayback();
            }}
            onCanPlay={() => {
              musicManager.markHomeVideoLoaded(homeVideoUrl);
              setIsVideoBuffering(false);
              tryPlayIntroVideo();
            }}
            onCanPlayThrough={() => {
              musicManager.preloadStaticHomeVideoOnce();
            }}
            onPlaying={() => {
              musicManager.markHomeVideoLoaded(homeVideoUrl);
              setIsVideoBuffering(false);
              musicManager.syncMenuPlayback();
            }}
            onTimeUpdate={(e) => {
              musicManager.setHomeVideoPlaybackTime(e.currentTarget.currentTime);
            }}
            onError={() => setIsVideoBuffering(false)}
          />
          <div
            className={`absolute inset-0 bg-gradient-to-b from-[#050510]/72 via-[#050510]/50 to-[#050510]/88 transition-opacity duration-[1200ms] ease-out ${
              isIntroUiVisible ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      )}

      {/* Background Ambience: Neo-Retro tactical grid and radial glow (fades in gradually with foreground UI at 5.000s) */}
      <div
        className={`absolute inset-0 z-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(255,184,0,0.16),rgba(5,5,16,0))] pointer-events-none transition-opacity duration-[1400ms] ease-out ${
          isIntroUiVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        className={`absolute inset-0 z-0 bg-grid-pattern pointer-events-none transition-opacity duration-[1400ms] ease-out ${
          isIntroUiVisible ? 'opacity-20' : 'opacity-0'
        }`}
      />
    </>
  );

  return (
    <TacticalConsoleFrame backdrop={introBackdrop}>
      <div
        data-testid="welcome-screen-root"
        data-intro-phase={isIntroUiVisible ? 'revealed' : 'intro-only'}
        className="relative h-full w-full flex flex-col justify-between text-[#EAF4FF] font-body select-none overflow-hidden"
      >

      {/* iOS/iPadOS Safari Autoplay Unlock Prompt during 0-5s intro (shown only while browser policy holds unmuted audio) */}
      {!isIntroUiVisible && isAwaitingAudioUnlock && (
        <div className="absolute top-3 right-4 sm:right-8 z-20 pointer-events-auto">
          <button
            type="button"
            data-testid="welcome-ios-audio-unlock-btn"
            onClick={() => {
              SoundManager.getInstance().unlock();
              musicManager.unlockFromUserGesture();
            }}
            className="flex items-center gap-1 px-1 py-0.5 h-[28px] min-h-[28px] bg-transparent border-0 shadow-none text-[#FFB800] hover:text-[#00F0FF] text-[10.5px] sm:text-[11px] font-btn font-bold cursor-pointer active:scale-95 touch-manipulation whitespace-nowrap"
          >
            <Music className="w-3.5 h-3.5 text-[#FFB800] animate-pulse shrink-0" />
            <span>{t('Chạm để nghe nhạc', 'Tap to listen')}</span>
          </button>
        </div>
      )}

      {/* Top Controls Bar: Home-only Music Toggle + Language Selector (tucked inside panel chamber clearing corner cyan brackets) */}
      <div
        data-testid="welcome-top-controls"
        aria-hidden={!isIntroUiVisible}
        className={`relative z-20 mx-3 sm:mx-8 border-b border-[#5b87ab]/25 bg-[#08121d]/30 px-2 sm:px-3 pt-2.5 pb-2 sm:py-2 flex items-center justify-end gap-2.5 shrink-0 transition-opacity duration-[1400ms] ease-out delay-300 ${
          isIntroUiVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {isAwaitingAudioUnlock ? (
          <button
            type="button"
            tabIndex={isIntroUiVisible ? 0 : -1}
            data-testid="welcome-ios-audio-unlock-btn"
            onClick={() => {
              SoundManager.getInstance().unlock();
              musicManager.unlockFromUserGesture();
            }}
            className="flex items-center gap-1 px-1 py-0.5 h-[28px] min-h-[28px] bg-transparent border-0 shadow-none text-[#FFB800] hover:text-[#00F0FF] text-[10.5px] sm:text-[11px] font-btn font-bold cursor-pointer active:scale-95 touch-manipulation whitespace-nowrap"
          >
            <Music className="w-3.5 h-3.5 text-[#FFB800] animate-pulse shrink-0" />
            <span>{t('Chạm để nghe nhạc', 'Tap to listen')}</span>
          </button>
        ) : (
          <QuickAudioToggleButton
            compact
            frameless
            scope="HOME"
            className="!w-[28px] !h-[28px] !min-w-[28px] !min-h-[28px] !p-0"
          />
        )}
        <LanguageSelector compact frameless />
      </div>

      {/* Notifications: Auth checking / Logout notice / Error alert (revealed cleanly with Home UI at 5.000s) */}
      <div
        aria-hidden={!isIntroUiVisible}
        className={`relative z-20 max-w-xl mx-auto w-full px-3 sm:px-4 pt-1 sm:pt-2 shrink-0 transition-opacity duration-[1400ms] ease-out delay-300 ${
          isIntroUiVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {isAuthChecking && (
          <div className="mb-2 px-3 py-1 rounded bg-[#0b0d1e]/90 border border-[#00F0FF]/30 text-center text-[11px] font-mono text-[#FFB800]/90">
            {t('Đang kiểm tra trạng thái kết nối...', 'Checking connection status...')}
          </div>
        )}

        {successMessage && (
          <div className="mb-2 p-3.5 neo-bevel-card border border-[#00F0FF]/60 text-[#EAF4FF] text-xs sm:text-sm flex items-center justify-between shadow-xl animate-fade-in">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#00F0FF] shrink-0" />
              <span className="font-medium whitespace-pre-line">
                {formatSentenceLineBreaks(successMessage)}
              </span>
            </div>
            <button
              type="button"
              tabIndex={isIntroUiVisible ? 0 : -1}
              onClick={onClearFeedback}
              className="text-[#00F0FF] hover:text-white text-xs min-w-[36px] min-h-[36px] px-2 py-1"
            >
              ✕
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="mb-2 p-3.5 neo-bevel-card neo-bevel-red text-[#EAF4FF] text-xs sm:text-sm flex items-center justify-between shadow-xl animate-fade-in">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-[#FF0055] shrink-0" />
              <span className="font-medium whitespace-pre-line">
                {formatSentenceLineBreaks(errorMessage)}
              </span>
            </div>
            <button
              type="button"
              tabIndex={isIntroUiVisible ? 0 : -1}
              onClick={onClearFeedback}
              className="text-[#FF0055] hover:text-white text-xs min-w-[36px] min-h-[36px] px-2 py-1"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Main Welcome Content — Mounted in final layout positions from 0.000s for ZERO vertical layout shift on 5.000s fade-in */}
      <main
        data-testid="welcome-foreground-ui"
        aria-hidden={!isIntroUiVisible}
        className={`relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center px-3 sm:px-6 py-2 max-w-5xl mx-auto w-full ${
          isIntroUiVisible ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div className="flex flex-col items-center text-center max-w-3xl w-full">
          {/* Top Hero Artwork: public/welcome.png (+10% visual scale on mobile without pushing buttons, back-and-forth light sheen) */}
          {hasWelcomeArt ? (
            <div
              data-testid="welcome-art-container"
              style={{
                width: 'clamp(310px, min(94vw, 52dvh), 560px)',
              }}
              className={`relative inline-block max-w-full bg-transparent transition-opacity duration-[1500ms] ease-out ${
                isIntroUiVisible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className="relative w-full scale-[1.14] md:scale-[1.06] origin-bottom lg:scale-100">
                <img
                  src="/welcome.webp"
                  alt={t('Bắn Tank Online – Chiến trường huyền thoại', 'Ban Tank Online – Legendary Battlefield')}
                  data-testid="welcome-art-image"
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setHasWelcomeArt(false)}
                  className="relative z-10 block w-full h-auto bg-transparent object-contain select-none pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  style={{
                    WebkitMaskImage: "url('/welcome.webp')",
                    maskImage: "url('/welcome.webp')",
                    WebkitMaskSize: 'contain',
                    maskSize: 'contain',
                    WebkitMaskRepeat: 'no-repeat',
                    maskRepeat: 'no-repeat',
                    WebkitMaskPosition: 'center',
                    maskPosition: 'center',
                  }}
                  className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
                >
                  <div className="welcome-light-sweep welcome-light-sweep-gold absolute -inset-y-6 left-0 w-[42%]" />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div
                data-testid="welcome-intro-logo"
                className={`flex justify-center items-center p-0 m-0 transition-opacity duration-[1500ms] ease-out delay-0 ${
                  isIntroUiVisible ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <GameLogo />
              </div>

              <h1
                data-testid="welcome-intro-slogan"
                className={`inline-flex items-center justify-center p-0 m-0 leading-none transition-opacity duration-[1500ms] ease-out delay-200 ${
                  isIntroUiVisible ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <img
                  src="/slogan.webp"
                  alt={t('Chiến trường huyền thoại', 'Legendary Tank Battlefield')}
                  data-testid="welcome-slogan-image"
                  decoding="sync"
                  referrerPolicy="no-referrer"
                  className="block w-auto max-w-[340px] sm:max-w-[460px] h-auto object-contain p-0 m-0 drop-shadow-lg select-none pointer-events-none"
                  draggable={false}
                />
              </h1>
            </>
          )}

          {/* Action Buttons Placed Below welcome.png: blank public/login.png & public/trial.png with translated system text */}
          <div
            data-testid="welcome-intro-actions"
            style={{
              width: 'clamp(260px, min(82vw, 44dvh), 410px)',
            }}
            className={`relative z-20 max-w-full flex flex-col items-center px-1 ${
              hasWelcomeArt ? '-mt-[2%] mb-2' : 'mt-3 mb-4 gap-3'
            } ${!hasLoginBtnArt || !hasTrialBtnArt ? 'gap-3' : ''} transition-opacity duration-[1500ms] ease-out delay-[350ms] ${
              isIntroUiVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {hasLoginBtnArt ? (
              <button
                type="button"
                tabIndex={isIntroUiVisible ? 0 : -1}
                data-testid="welcome-google-signin-btn"
                aria-label={isProcessing ? t('Đang kết nối...', 'Connecting...') : t('Đăng nhập', 'Sign In')}
                onClick={isIntroUiVisible && !isMaintenanceActive ? onSignIn : undefined}
                disabled={!isIntroUiVisible || isProcessing || isMaintenanceActive}
                className={`welcome-login-btn group relative w-full min-h-[48px] flex items-center justify-center bg-transparent p-0 border-0 focus-visible:outline-none touch-manipulation ${
                  isMaintenanceActive
                    ? 'opacity-35 grayscale pointer-events-none cursor-not-allowed'
                    : 'disabled:opacity-65 cursor-pointer disabled:cursor-not-allowed'
                }`}
              >
                <img
                  src="/login.webp"
                  alt=""
                  data-testid="welcome-login-btn-image"
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setHasLoginBtnArt(false)}
                  className="welcome-login-img relative z-10 block w-full h-auto object-contain select-none pointer-events-none"
                />

                {/* Shield Icon Hover Glow Overlay (pixel-aligned to login.webp shield at 18.8%-24.4%, 40.6%-58.3%) */}
                <img
                  src="/login.webp"
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(ellipse 4.2% 13.5% at 21.6% 49.5%, #000 58%, transparent 100%)',
                    maskImage:
                      'radial-gradient(ellipse 4.2% 13.5% at 21.6% 49.5%, #000 58%, transparent 100%)',
                  }}
                  className="welcome-icon-glow welcome-icon-glow-warm pointer-events-none select-none absolute inset-0 z-[15] block w-full h-full object-contain"
                />

                {/* Arrow Icon Hover Glow Overlay (pixel-aligned to login.webp >> at 77.5%-83.4%, 38.9%-56.6%) */}
                <img
                  src="/login.webp"
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(ellipse 4.2% 13.5% at 80.5% 48.5%, #000 58%, transparent 100%)',
                    maskImage:
                      'radial-gradient(ellipse 4.2% 13.5% at 80.5% 48.5%, #000 58%, transparent 100%)',
                  }}
                  className="welcome-icon-glow welcome-icon-glow-warm pointer-events-none select-none absolute inset-0 z-[15] block w-full h-full object-contain"
                />

                {/* Masked Back-and-forth Light Sheen */}
                <span
                  aria-hidden="true"
                  style={{
                    WebkitMaskImage: "url('/login.webp')",
                    maskImage: "url('/login.webp')",
                    WebkitMaskSize: 'contain',
                    maskSize: 'contain',
                    WebkitMaskRepeat: 'no-repeat',
                    maskRepeat: 'no-repeat',
                    WebkitMaskPosition: 'center',
                    maskPosition: 'center',
                  }}
                  className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
                >
                  <span className="welcome-light-sweep welcome-light-sweep-warm absolute -inset-y-4 left-0 w-[38%]" />
                </span>

                {/* Localized System Label Centered Inside Blank Button Bar */}
                <span
                  data-testid="welcome-signin-gradient-text"
                  className="pointer-events-none absolute inset-y-0 left-[25%] right-[22%] z-30 flex items-center justify-center gap-1.5 font-btn font-black uppercase tracking-wider text-[#FFF3D1] whitespace-nowrap drop-shadow-[0_2px_3px_rgba(68,18,0,0.92)] text-[clamp(0.84rem,3.6vw,1.15rem)] sm:text-[clamp(0.95rem,2.2vw,1.2rem)]"
                >
                  {isProcessing && (
                    <span className="w-3.5 h-3.5 border-2 border-[#FFF3D1]/40 border-t-[#FFF3D1] rounded-full animate-spin shrink-0" />
                  )}
                  <span className="truncate">
                    {isProcessing
                      ? t('ĐANG KẾT NỐI...', 'CONNECTING...')
                      : t('ĐĂNG NHẬP', 'SIGN IN')}
                  </span>
                </span>
              </button>
            ) : (
              <button
                type="button"
                tabIndex={isIntroUiVisible ? 0 : -1}
                data-testid="welcome-google-signin-btn"
                onClick={isIntroUiVisible && !isMaintenanceActive ? onSignIn : undefined}
                disabled={!isIntroUiVisible || isProcessing || isMaintenanceActive}
                className={`w-full min-h-[50px] py-3 px-4 neo-clip-corner welcome-google-gradient-btn active:translate-y-[1px] bg-[#FFB800] text-white font-btn font-extrabold text-sm sm:text-base whitespace-nowrap shadow-[0_0_22px_rgba(255,94,0,0.55)] transition-transform duration-150 flex items-center justify-center gap-2.5 border-2 border-[#EAF4FF]/90 touch-manipulation ${
                  isMaintenanceActive
                    ? 'opacity-35 grayscale pointer-events-none cursor-not-allowed'
                    : 'disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed'
                }`}
              >
                {isProcessing && (
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin shrink-0" />
                )}
                <span
                  data-testid="welcome-signin-gradient-text"
                  className="tracking-wider uppercase font-black drop-shadow-[0_1px_2px_rgba(5,5,16,0.9)]"
                >
                  {isProcessing
                    ? t('ĐANG KẾT NỐI...', 'CONNECTING...')
                    : t('ĐĂNG NHẬP', 'SIGN IN')}
                </span>
              </button>
            )}

            {onStartTrialMode &&
              (hasTrialBtnArt ? (
                <button
                  type="button"
                  tabIndex={isIntroUiVisible ? 0 : -1}
                  data-testid="welcome-trial-play-btn"
                  aria-label={t('Chơi thử', 'Trial Play')}
                  onClick={isIntroUiVisible && !isMaintenanceActive ? onStartTrialMode : undefined}
                  disabled={!isIntroUiVisible || isProcessing || isMaintenanceActive}
                  className={`welcome-trial-btn group relative w-full min-h-[48px] flex items-center justify-center bg-transparent p-0 border-0 focus-visible:outline-none touch-manipulation ${
                    hasLoginBtnArt ? '-mt-[11%]' : ''
                  } ${
                    isMaintenanceActive
                      ? 'opacity-35 grayscale pointer-events-none cursor-not-allowed'
                      : 'cursor-pointer disabled:opacity-50'
                  }`}
                >
                  <img
                    src="/trial.webp"
                    alt=""
                    data-testid="welcome-trial-btn-image"
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setHasTrialBtnArt(false)}
                    className="welcome-trial-img relative z-10 block w-full h-auto object-contain select-none pointer-events-none"
                  />

                  {/* Gamepad Icon Hover Glow Overlay (pixel-aligned to trial.webp gamepad at 18.3%-25.0%, 43.4%-56.8%) */}
                  <img
                    src="/trial.webp"
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    style={{
                      WebkitMaskImage:
                        'radial-gradient(ellipse 4.8% 12.5% at 21.7% 50.0%, #000 58%, transparent 100%)',
                      maskImage:
                        'radial-gradient(ellipse 4.8% 12.5% at 21.7% 50.0%, #000 58%, transparent 100%)',
                    }}
                    className="welcome-icon-glow welcome-icon-glow-cyan pointer-events-none select-none absolute inset-0 z-[15] block w-full h-full object-contain"
                  />

                  {/* Arrow Icon Hover Glow Overlay (pixel-aligned to trial.webp >> at 77.5%-83.4%, 38.9%-56.6%) */}
                  <img
                    src="/trial.webp"
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    style={{
                      WebkitMaskImage:
                        'radial-gradient(ellipse 4.2% 13.5% at 80.5% 48.5%, #000 58%, transparent 100%)',
                      maskImage:
                        'radial-gradient(ellipse 4.2% 13.5% at 80.5% 48.5%, #000 58%, transparent 100%)',
                    }}
                    className="welcome-icon-glow welcome-icon-glow-cyan pointer-events-none select-none absolute inset-0 z-[15] block w-full h-full object-contain"
                  />

                  {/* Masked Hover/Touch Color Tint & Back-and-forth Light Sheen */}
                  <span
                    aria-hidden="true"
                    style={{
                      WebkitMaskImage: "url('/trial.webp')",
                      maskImage: "url('/trial.webp')",
                      WebkitMaskSize: 'contain',
                      maskSize: 'contain',
                      WebkitMaskRepeat: 'no-repeat',
                      maskRepeat: 'no-repeat',
                      WebkitMaskPosition: 'center',
                      maskPosition: 'center',
                    }}
                    className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
                  >
                    <span className="welcome-light-sweep welcome-light-sweep-cyan absolute -inset-y-4 left-0 w-[38%]" />
                  </span>

                  {/* Localized System Label Centered Inside Blank Button Bar */}
                  <span
                    data-testid="welcome-trial-label-text"
                    className="pointer-events-none absolute inset-y-0 left-[25%] right-[22%] z-30 flex items-center justify-center font-btn font-black uppercase tracking-wider text-[#B6FAFF] whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,28,38,0.95)] text-[clamp(0.84rem,3.6vw,1.15rem)] sm:text-[clamp(0.95rem,2.2vw,1.2rem)] transition-colors duration-150"
                  >
                    {t('CHƠI THỬ', 'TRIAL PLAY')}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  tabIndex={isIntroUiVisible ? 0 : -1}
                  data-testid="welcome-trial-play-btn"
                  onClick={isIntroUiVisible && !isMaintenanceActive ? onStartTrialMode : undefined}
                  disabled={!isIntroUiVisible || isProcessing || isMaintenanceActive}
                  className={`w-full min-h-[50px] py-3 px-4 neo-clip-corner active:translate-y-[1px] font-btn font-extrabold text-sm sm:text-base whitespace-nowrap border-2 transition-transform duration-150 flex items-center justify-center gap-2 touch-manipulation bg-[#0b0d1e]/95 text-[#00F0FF] border-[#00F0FF]/70 shadow-[0_0_16px_rgba(0,240,255,0.2)] ${
                    isMaintenanceActive
                      ? 'opacity-35 grayscale pointer-events-none cursor-not-allowed'
                      : 'cursor-pointer disabled:opacity-50'
                  }`}
                >
                  <span className="tracking-wider uppercase font-black">
                    {t('CHƠI THỬ', 'TRIAL PLAY')}
                  </span>
                </button>
              ))}
          </div>

          {/* Active System Maintenance Notice */}
          {isMaintenanceActive && (
            <div
              data-testid="welcome-maintenance-banner"
              className={`w-full max-w-md mt-2.5 mb-2 p-3.5 neo-bevel-card neo-bevel-amber text-[#EAF4FF] text-xs sm:text-sm flex flex-col items-center gap-2 shadow-xl transition-opacity duration-[1500ms] ease-out delay-300 ${
                isIntroUiVisible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className="flex items-center gap-2 font-extrabold text-[#FFB800] uppercase tracking-wider font-btn">
                <Wrench className="w-4 h-4 text-[#FFB800] animate-spin shrink-0" />
                <span>{t('HỆ THỐNG ĐANG BẢO TRÌ', 'SYSTEM UNDER MAINTENANCE')}</span>
              </div>
              <p className="text-center text-[#EAF4FF] leading-relaxed font-medium whitespace-pre-line">
                {formatSentenceLineBreaks(maintenanceNoticeText)}
              </p>
              <div className="pt-1 border-t border-[#FFB800]/30 w-full flex flex-col items-center gap-1.5">
                <span className="text-[10px] text-[#FFB800]/80">
                  {t(
                    'Quản trị viên (Admin) vẫn có thể đăng nhập để kết thúc bảo trì:',
                    'Administrators can still sign in to end maintenance:'
                  )}
                </span>
                <button
                  type="button"
                  tabIndex={isIntroUiVisible ? 0 : -1}
                  data-testid="welcome-admin-maintenance-signin-btn"
                  onClick={isIntroUiVisible ? onSignIn : undefined}
                  disabled={isProcessing || !isIntroUiVisible}
                  className="px-3 py-1.5 min-h-[40px] bg-[#FFB800]/20 hover:bg-[#FFB800]/30 border border-[#FFB800]/60 text-[#FFB800] text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer font-btn"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-[#FFB800]" />
                  <span>{t('Đăng nhập (Admin)', 'Admin Sign In')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Video loading indicator (only visible after 5.000s if still buffering so 0.000s-4.999s stays strictly video-only) */}
      {isIntroUiVisible &&
        homeVideoConfig?.isEnabled &&
        !homeVideoError &&
        (isHomeVideoLoading || (Boolean(homeVideoUrl) && isVideoBuffering)) && (
          <div
            data-testid="home-video-loading-banner"
            role="status"
            aria-live="polite"
            className="relative z-10 w-full border-t border-[#FFB800]/30 bg-[#050510]/92 px-4 py-2 text-xs text-[#FFB800] flex items-center justify-center gap-2 shrink-0"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFB800] shrink-0" />
            <span>{t('Đang tải Video intro...', 'Loading intro video...')}</span>
          </div>
        )}

      {/* Footer — Gradual fade-in cleanly at 5.000s tucked inside panel chamber clearing bottom corner cyan brackets */}
      <footer
        aria-hidden={!isIntroUiVisible}
        className={`relative z-10 shrink-0 mx-3 sm:mx-8 border-t border-[#5b87ab]/25 bg-transparent px-4 pt-1.5 pb-4 sm:pb-3 text-center text-[11px] sm:text-xs text-[#7c94ab] transition-opacity duration-[1400ms] ease-out delay-[350ms] ${
          isIntroUiVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-3 flex-wrap">
          <span className="text-[#EAF4FF]/80">© 2026 Bắn Tank Online</span>
        </div>
      </footer>
      </div>
    </TacticalConsoleFrame>
  );
};
