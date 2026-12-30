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

  const ringColor = isDragging ? 'rgba(116, 232, 255, 0.96)' : 'rgba(56, 217, 255, 0.78)';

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
      {/* Subtle Rotating Cyan Targeting Halo Ring matching left v2 frame LED */}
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
          stroke={isDragging ? 'rgba(56, 217, 255, 0.36)' : 'rgba(72, 198, 240, 0.18)'}
          strokeWidth="2"
        />
        <path
          d="M22 25 A58 58 0 0 1 92 15"
          fill="none"
          stroke={isDragging ? 'rgba(110, 232, 255, 0.88)' : 'rgba(56, 217, 255, 0.62)'}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="8 4"
        />
        <path
          d="M106 103 A58 58 0 0 1 36 113"
          fill="none"
          stroke={isDragging ? 'rgba(110, 232, 255, 0.85)' : 'rgba(56, 217, 255, 0.58)'}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="8 4"
        />
      </svg>

      {/* Clean Brushed Gunmetal Radar Base SVG */}
      <svg
        viewBox="0 0 128 128"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="joyRadarBg" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="rgba(18, 30, 44, 0.66)" />
            <stop offset="72%" stopColor="rgba(10, 19, 30, 0.82)" />
            <stop offset="100%" stopColor="rgba(6, 12, 20, 0.94)" />
          </radialGradient>
        </defs>

        {/* Outer steel bevel ring */}
        <circle
          cx="64"
          cy="64"
          r="53"
          fill="url(#joyRadarBg)"
          stroke="rgba(114, 142, 168, 0.62)"
          strokeWidth="1.6"
        />
        {/* Recessed inner ring */}
        <circle
          cx="64"
          cy="64"
          r="46"
          fill="none"
          stroke="rgba(78, 108, 134, 0.36)"
          strokeWidth="1"
        />

        {/* Minimal orthogonal center crosshairs */}
        <line x1="64" y1="22" x2="64" y2="38" stroke="rgba(120, 158, 188, 0.32)" strokeWidth="1" />
        <line x1="64" y1="90" x2="64" y2="106" stroke="rgba(120, 158, 188, 0.32)" strokeWidth="1" />
        <line x1="22" y1="64" x2="38" y2="64" stroke="rgba(120, 158, 188, 0.32)" strokeWidth="1" />
        <line x1="90" y1="64" x2="106" y2="64" stroke="rgba(120, 158, 188, 0.32)" strokeWidth="1" />

        {/* Directional Chevron Arrows */}
        <path
          d="M58 22 L64 15 L70 22"
          fill="none"
          stroke={activeDirection === 'UP' ? '#38d9ff' : 'rgba(148, 178, 204, 0.72)'}
          strokeWidth={activeDirection === 'UP' ? '2.6' : '1.9'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M58 106 L64 113 L70 106"
          fill="none"
          stroke={activeDirection === 'DOWN' ? '#38d9ff' : 'rgba(148, 178, 204, 0.72)'}
          strokeWidth={activeDirection === 'DOWN' ? '2.6' : '1.9'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22 58 L15 64 L22 70"
          fill="none"
          stroke={activeDirection === 'LEFT' ? '#38d9ff' : 'rgba(148, 178, 204, 0.72)'}
          strokeWidth={activeDirection === 'LEFT' ? '2.6' : '1.9'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M106 58 L113 64 L106 70"
          fill="none"
          stroke={activeDirection === 'RIGHT' ? '#38d9ff' : 'rgba(148, 178, 204, 0.72)'}
          strokeWidth={activeDirection === 'RIGHT' ? '2.6' : '1.9'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Subtle Center Anchor Ring */}
      <div
        className="pointer-events-none absolute rounded-full"
        style={{
          width: `${Math.round(knobSize * 1.06)}px`,
          height: `${Math.round(knobSize * 1.06)}px`,
          border: '1px solid rgba(56, 217, 255, 0.24)',
          boxShadow: 'inset 0 0 8px rgba(56, 217, 255, 0.12)',
        }}
      />

      {/* Machined Gunmetal + Cyan Ring Thumbstick Knob */}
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
            ? 'radial-gradient(circle at 40% 35%, rgba(62, 185, 224, 0.42) 0%, rgba(16, 46, 68, 0.9) 62%, rgba(9, 24, 38, 0.96) 100%)'
            : 'radial-gradient(circle at 40% 35%, rgba(56, 128, 168, 0.34) 0%, rgba(16, 30, 44, 0.9) 65%, rgba(8, 16, 26, 0.96) 100%)',
          boxShadow: isDragging
            ? '0 0 18px rgba(56, 217, 255, 0.62), inset 0 1px 6px rgba(170, 240, 255, 0.35)'
            : '0 0 12px rgba(56, 217, 255, 0.34), inset 0 1px 4px rgba(130, 215, 245, 0.2)',
        }}
        className="absolute rounded-full pointer-events-none flex items-center justify-center"
      >
        <div
          className="rounded-full"
          style={{
            width: `${Math.round(knobSize * 0.4)}px`,
            height: `${Math.round(knobSize * 0.4)}px`,
            border: `1.5px solid ${isDragging ? 'rgba(176, 242, 255, 0.82)' : 'rgba(104, 218, 250, 0.45)'}`,
            background: isDragging ? 'rgba(56, 217, 255, 0.18)' : 'rgba(56, 217, 255, 0.06)',
          }}
        />
      </div>
    </div>
  );
};
