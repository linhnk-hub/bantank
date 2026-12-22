/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { InputState } from '../core/types.ts';

export interface GamepadSample extends InputState {
  connected: boolean;
  gamepadId: string | null;
  justPressedStart: boolean;
}

const STICK_DEADZONE = 0.35;
const AXIS_DPAD_THRESHOLD = 0.5;
const BUTTON_VALUE_THRESHOLD = 0.5;

// Standard W3C Gamepad button indices (Xbox / PlayStation / MFi / Generic Bluetooth)
const BTN_A_FIRE = 0;
const BTN_START_PAUSE = 9;
const BTN_DPAD_UP = 12;
const BTN_DPAD_DOWN = 13;
const BTN_DPAD_LEFT = 14;
const BTN_DPAD_RIGHT = 15;

const EMPTY_SAMPLE: GamepadSample = {
  connected: false,
  gamepadId: null,
  up: false,
  down: false,
  left: false,
  right: false,
  shoot: false,
  justPressedStart: false,
};

function isButtonPressed(pad: Gamepad, index: number): boolean {
  const btn = pad.buttons[index];
  if (!btn) return false;
  return Boolean(btn.pressed || btn.value > BUTTON_VALUE_THRESHOLD);
}

/**
 * Automatic Gamepad API manager supporting Desktop PC, Tablet/iPad, and Mobile Bluetooth/USB controllers.
 * Maps Left Analog Stick / D-Pad to 4-way movement, Button A to fire, and Start button to pause/resume.
 */
export class GamepadManager {
  private static instance: GamepadManager | null = null;
  private listenersAttached = false;
  private activeGamepadIndex: number | null = null;
  private lastStartPressed = false;
  private lastSample: GamepadSample = { ...EMPTY_SAMPLE };

  private readonly handleConnected = (e: GamepadEvent): void => {
    if (typeof e.gamepad?.index === 'number') {
      this.activeGamepadIndex = e.gamepad.index;
    }
  };

  private readonly handleDisconnected = (e: GamepadEvent): void => {
    if (this.activeGamepadIndex === e.gamepad?.index) {
      this.activeGamepadIndex = null;
      this.lastStartPressed = false;
      this.lastSample = { ...EMPTY_SAMPLE };
    }
  };

  public static getInstance(): GamepadManager {
    if (!GamepadManager.instance) {
      GamepadManager.instance = new GamepadManager();
    }
    return GamepadManager.instance;
  }

  /**
   * Attaches window gamepad connection listeners (idempotent, SSR-safe).
   */
  public ensureListeners(): void {
    if (this.listenersAttached || typeof window === 'undefined') return;
    window.addEventListener('gamepadconnected', this.handleConnected);
    window.addEventListener('gamepaddisconnected', this.handleDisconnected);
    this.listenersAttached = true;
  }

  public destroyListeners(): void {
    if (!this.listenersAttached || typeof window === 'undefined') return;
    window.removeEventListener('gamepadconnected', this.handleConnected);
    window.removeEventListener('gamepaddisconnected', this.handleDisconnected);
    this.listenersAttached = false;
    this.activeGamepadIndex = null;
    this.lastStartPressed = false;
    this.lastSample = { ...EMPTY_SAMPLE };
  }

  public resetPauseLatch(): void {
    this.lastStartPressed = false;
  }

  private getActiveGamepad(): Gamepad | null {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }

    let pads: (Gamepad | null)[];
    try {
      pads = Array.from(navigator.getGamepads() ?? []);
    } catch {
      return null;
    }

    if (this.activeGamepadIndex !== null) {
      const preferred = pads[this.activeGamepadIndex];
      if (preferred && preferred.connected) {
        return preferred;
      }
      this.activeGamepadIndex = null;
    }

    for (const pad of pads) {
      if (pad && pad.connected) {
        this.activeGamepadIndex = pad.index;
        return pad;
      }
    }

    return null;
  }

  /**
   * Polls the currently connected gamepad and returns directional, fire, and edge-triggered Start state.
   */
  public poll(): GamepadSample {
    this.ensureListeners();

    const pad = this.getActiveGamepad();
    if (!pad) {
      this.lastStartPressed = false;
      this.lastSample = { ...EMPTY_SAMPLE };
      return this.lastSample;
    }

    // 1. D-Pad buttons (standard mapping: 12 Up, 13 Down, 14 Left, 15 Right)
    let up = isButtonPressed(pad, BTN_DPAD_UP);
    let down = isButtonPressed(pad, BTN_DPAD_DOWN);
    let left = isButtonPressed(pad, BTN_DPAD_LEFT);
    let right = isButtonPressed(pad, BTN_DPAD_RIGHT);

    // Fallback for generic USB/Android controllers exposing D-Pad on axes[6]/axes[7]
    if (!up && !down && !left && !right && pad.axes.length >= 8) {
      const ax6 = pad.axes[6] ?? 0;
      const ax7 = pad.axes[7] ?? 0;
      if (Math.abs(ax6) > AXIS_DPAD_THRESHOLD || Math.abs(ax7) > AXIS_DPAD_THRESHOLD) {
        if (Math.abs(ax6) >= Math.abs(ax7)) {
          left = ax6 < -AXIS_DPAD_THRESHOLD;
          right = ax6 > AXIS_DPAD_THRESHOLD;
        } else {
          up = ax7 < -AXIS_DPAD_THRESHOLD;
          down = ax7 > AXIS_DPAD_THRESHOLD;
        }
      }
    }

    // 2. Left Analog Stick (dominant-axis 4-way movement with deadzone)
    if (!up && !down && !left && !right && pad.axes.length >= 2) {
      const lx = pad.axes[0] ?? 0;
      const ly = pad.axes[1] ?? 0;
      if (Math.abs(lx) > STICK_DEADZONE || Math.abs(ly) > STICK_DEADZONE) {
        if (Math.abs(lx) >= Math.abs(ly)) {
          left = lx < -STICK_DEADZONE;
          right = lx > STICK_DEADZONE;
        } else {
          up = ly < -STICK_DEADZONE;
          down = ly > STICK_DEADZONE;
        }
      }
    }

    // 3. Fire: Button A (index 0)
    const shoot = isButtonPressed(pad, BTN_A_FIRE);

    // 4. Pause / Resume: Start button (index 9), edge-triggered
    const startDown = isButtonPressed(pad, BTN_START_PAUSE);
    const justPressedStart = startDown && !this.lastStartPressed;
    this.lastStartPressed = startDown;

    this.lastSample = {
      connected: true,
      gamepadId: pad.id || null,
      up,
      down,
      left,
      right,
      shoot,
      justPressedStart,
    };

    return this.lastSample;
  }

  public getLastSample(): GamepadSample {
    return this.lastSample;
  }
}
