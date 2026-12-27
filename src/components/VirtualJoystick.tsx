/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { ActiveDirection } from './TouchControls.tsx';
import { SessionManager } from '../core/sessionManager.ts';

export interface VirtualJoystickProps {
  activeDirection: ActiveDirection;
  onDirectionChange: (dir: ActiveDirection) => void;
  size?: number; // Outer base diameter in px (default: 120)
  knobSize?: number; // Knob diameter in px (default: 46)
  deadZone?: number; // Dead zone radius in px (default: 12)
  disabled?: boolean;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  activeDirection,
  onDirectionChange,
  size = 120,
  knobSize = 46,
  deadZone = 12,
  disabled = false,
}) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const activeDirRef = useRef<ActiveDirection>(activeDirection);
  activeDirRef.current = activeDirection;

  // Knob visual offset from center in px
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const maxRadius = (size - knobSize) / 2 + 2;

  const clearTextSelection = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.getSelection()?.removeAllRanges();
      } catch {
        // Ignore selection errors in restricted environments
      }
    }
  }, []);

  const resetJoystick = useCallback(() => {
    pointerIdRef.current = null;
    setIsDragging(false);
    setKnobPos({ x: 0, y: 0 });
    if (activeDirRef.current !== null) {
      activeDirRef.current = null;
      onDirectionChange(null);
    }
  }, [onDirectionChange]);

  // Prevent iOS/iPadOS long-press magnifier, copy callout, and drag&drop via non-passive touch listeners
  useEffect(() => {
    const el = baseRef.current;
    if (!el) return;

    const preventNativeTouch = (ev: Event) => {
      ev.preventDefault();
      clearTextSelection();
    };

    el.addEventListener('touchstart', preventNativeTouch, { passive: false });
    el.addEventListener('touchmove', preventNativeTouch, { passive: false });
    el.addEventListener('touchend', preventNativeTouch, { passive: false });
    el.addEventListener('touchcancel', preventNativeTouch, { passive: false });
    el.addEventListener('gesturestart', preventNativeTouch, { passive: false });
    el.addEventListener('selectstart', preventNativeTouch, { passive: false });

    return () => {
      el.removeEventListener('touchstart', preventNativeTouch);
      el.removeEventListener('touchmove', preventNativeTouch);
      el.removeEventListener('touchend', preventNativeTouch);
      el.removeEventListener('touchcancel', preventNativeTouch);
      el.removeEventListener('gesturestart', preventNativeTouch);
      el.removeEventListener('selectstart', preventNativeTouch);
    };
  }, [clearTextSelection]);

  // When disabled or external reset occurs
  useEffect(() => {
    if (disabled) {
      resetJoystick();
    }
  }, [disabled, resetJoystick]);

  // Safety: reset on window blur
  useEffect(() => {
    const handleBlur = () => resetJoystick();
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [resetJoystick]);

  const processPointerCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (!baseRef.current) return;
      SessionManager.getInstance().recordUserActivity();
      const rect = baseRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const rawDx = clientX - centerX;
      const rawDy = clientY - centerY;
      const distance = Math.sqrt(rawDx * rawDx + rawDy * rawDy);

      let visualX = rawDx;
      let visualY = rawDy;
      if (distance > maxRadius) {
        const factor = maxRadius / distance;
        visualX = rawDx * factor;
        visualY = rawDy * factor;
      }
      setKnobPos({ x: visualX, y: visualY });

      if (distance < deadZone) {
        if (activeDirRef.current !== null) {
          activeDirRef.current = null;
          onDirectionChange(null);
        }
        return;
      }

      // Dominant Axis Calculation (Strict 4-Way, ZERO diagonal)
      const absX = Math.abs(rawDx);
      const absY = Math.abs(rawDy);
      const currentDir = activeDirRef.current;

      let newDir: ActiveDirection = null;
      const isCurrentlyVertical = currentDir === 'UP' || currentDir === 'DOWN';
      const isCurrentlyHorizontal = currentDir === 'LEFT' || currentDir === 'RIGHT';

      let pickVertical = absY >= absX;
      if (isCurrentlyVertical && absX < absY * 1.25) {
        pickVertical = true;
      } else if (isCurrentlyHorizontal && absY < absX * 1.25) {
        pickVertical = false;
      }

      if (pickVertical) {
        newDir = rawDy < 0 ? 'UP' : 'DOWN';
      } else {
        newDir = rawDx < 0 ? 'LEFT' : 'RIGHT';
      }

      if (newDir !== currentDir) {
        activeDirRef.current = newDir;
        onDirectionChange(newDir);
      }
    },
    [deadZone, maxRadius, onDirectionChange]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      e.preventDefault();
      clearTextSelection();
      pointerIdRef.current = e.pointerId;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on older WebKit
      }
      setIsDragging(true);
      processPointerCoords(e.clientX, e.clientY);
    },
    [disabled, clearTextSelection, processPointerCoords]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging || pointerIdRef.current !== e.pointerId) return;
      e.preventDefault();
      processPointerCoords(e.clientX, e.clientY);
    },
    [isDragging, processPointerCoords]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (pointerIdRef.current === e.pointerId) {
        e.preventDefault();
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        resetJoystick();
      }
    },
    [resetJoystick]
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (pointerIdRef.current === e.pointerId) {
        e.preventDefault();
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        resetJoystick();
      }
    },
    [resetJoystick]
  );

  const ringColor = isDragging ? 'rgba(255, 198, 92, 0.92)' : 'rgba(244, 184, 88, 0.72)';

  return (
    <div
      ref={baseRef}
      translate="no"
      draggable={false}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        touchAction: 'none',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
      }}
      className={`battle-touch-lock notranslate relative rounded-full select-none touch-none shrink-0 flex items-center justify-center ${
        isDragging ? 'brightness-110' : ''
      }`}
      role="group"
      aria-label="Virtual Joystick 4 hướng"
    >
      {/* Rotating Golden Targeting Halo Ring matching the Shoot button */}
      <svg
        viewBox="0 0 128 128"
        className="shoot-ring-spin absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <circle
          cx="64"
          cy="64"
          r="60"
          fill="none"
          stroke={isDragging ? 'rgba(255, 212, 102, 0.48)' : 'rgba(255, 192, 64, 0.30)'}
          strokeWidth="2.5"
        />
        <path
          d="M21 25 A58 58 0 0 1 94 15"
          fill="none"
          stroke={isDragging ? 'rgba(255, 224, 120, 0.88)' : 'rgba(255, 198, 72, 0.72)'}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray="6 3"
        />
        <path
          d="M107 103 A58 58 0 0 1 34 113"
          fill="none"
          stroke={isDragging ? 'rgba(255, 224, 120, 0.85)' : 'rgba(255, 198, 72, 0.68)'}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray="6 3"
        />
      </svg>

      {/* Concentric Tactical Radar Base SVG matching reference dock */}
      <svg
        viewBox="0 0 128 128"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="joyRadarBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(16, 30, 48, 0.58)" />
            <stop offset="68%" stopColor="rgba(26, 44, 64, 0.36)" />
            <stop offset="100%" stopColor="rgba(12, 24, 38, 0.78)" />
          </radialGradient>
        </defs>

        {/* Outer bevel ring */}
        <circle
          cx="64"
          cy="64"
          r="53"
          fill="url(#joyRadarBg)"
          stroke="rgba(130, 158, 186, 0.65)"
          strokeWidth="1.5"
        />
        {/* Secondary recessed ring */}
        <circle
          cx="64"
          cy="64"
          r="48"
          fill="none"
          stroke="rgba(130, 158, 186, 0.45)"
          strokeWidth="1.2"
        />

        {/* Faint diagonal & orthogonal radar guides */}
        <line x1="25" y1="25" x2="103" y2="103" stroke="rgba(130,158,186,0.16)" strokeWidth="1" />
        <line x1="103" y1="25" x2="25" y2="103" stroke="rgba(130,158,186,0.16)" strokeWidth="1" />
        <line x1="64" y1="15" x2="64" y2="113" stroke="rgba(130,158,186,0.28)" strokeWidth="1" />
        <line x1="15" y1="64" x2="113" y2="64" stroke="rgba(130,158,186,0.28)" strokeWidth="1" />

        {/* Directional Chevron Arrows */}
        {/* UP */}
        <path
          d="M58 22 L64 15 L70 22"
          fill="none"
          stroke={activeDirection === 'UP' ? '#FFB800' : 'rgba(170,192,214,0.82)'}
          strokeWidth={activeDirection === 'UP' ? '2.6' : '2'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* DOWN */}
        <path
          d="M58 106 L64 113 L70 106"
          fill="none"
          stroke={activeDirection === 'DOWN' ? '#FFB800' : 'rgba(170,192,214,0.82)'}
          strokeWidth={activeDirection === 'DOWN' ? '2.6' : '2'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* LEFT */}
        <path
          d="M22 58 L15 64 L22 70"
          fill="none"
          stroke={activeDirection === 'LEFT' ? '#FFB800' : 'rgba(170,192,214,0.82)'}
          strokeWidth={activeDirection === 'LEFT' ? '2.6' : '2'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* RIGHT */}
        <path
          d="M106 58 L113 64 L106 70"
          fill="none"
          stroke={activeDirection === 'RIGHT' ? '#FFB800' : 'rgba(170,192,214,0.82)'}
          strokeWidth={activeDirection === 'RIGHT' ? '2.6' : '2'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Faint Center Anchor Glow Ring */}
      <div
        className="pointer-events-none absolute rounded-full"
        style={{
          width: `${Math.round(knobSize * 1.06)}px`,
          height: `${Math.round(knobSize * 1.06)}px`,
          border: '1.5px solid rgba(255, 184, 72, 0.34)',
          boxShadow:
            '0 0 18px rgba(255, 168, 48, 0.25), inset 0 0 10px rgba(255, 168, 48, 0.16)',
        }}
      />

      {/* Active Glowing Amber Ring Thumbstick Knob */}
      <div
        style={{
          width: `${knobSize}px`,
          height: `${knobSize}px`,
          transform: `translate3d(${knobPos.x}px, ${knobPos.y}px, 0) scale(${isDragging ? 0.94 : 1})`,
          transition: isDragging
            ? 'none'
            : 'transform 0.16s cubic-bezier(0.18, 0.89, 0.32, 1.28)',
          border: `2px solid ${ringColor}`,
          background: isDragging
            ? 'radial-gradient(circle, rgba(255,212,112,0.28) 0%, rgba(255,168,42,0.14) 60%, rgba(255,148,28,0.06) 100%)'
            : 'radial-gradient(circle, rgba(255,198,92,0.16) 0%, rgba(255,160,36,0.08) 65%, rgba(0,0,0,0) 100%)',
          boxShadow: isDragging
            ? '0 0 22px rgba(255,176,48,0.72), inset 0 0 12px rgba(255,214,120,0.42)'
            : '0 0 16px rgba(255,168,42,0.45), inset 0 0 8px rgba(255,196,92,0.22)',
        }}
        className="absolute rounded-full pointer-events-none flex items-center justify-center"
      >
        <div
          className="rounded-full"
          style={{
            width: `${Math.round(knobSize * 0.42)}px`,
            height: `${Math.round(knobSize * 0.42)}px`,
            border: `1.5px solid ${isDragging ? 'rgba(255,232,168,0.75)' : 'rgba(255,198,96,0.4)'}`,
          }}
        />
      </div>
    </div>
  );
};
