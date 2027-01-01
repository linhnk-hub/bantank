/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, type RefObject } from 'react';

export type PanelAssetId = 'portrait' | '1-1' | '4-3' | '16-9';

export interface PanelAssetSpec {
  id: PanelAssetId;
  src: string;
  width: number;
  height: number;
  ratio: number;
  /** Safe inner inset (% of container width) clearing left/right steel armor rails. */
  insetXPercent: number;
  /** Safe inner inset (% of container height) clearing top/bottom steel armor rails. */
  insetYPercent: number;
}

export const PANEL_ASSET_SPECS: readonly PanelAssetSpec[] = [
  {
    id: 'portrait',
    src: '/panel/v2_frame_outer.webp',
    width: 814,
    height: 1100,
    ratio: 814 / 1100,
    insetXPercent: 6.2,
    insetYPercent: 4.9,
  },
  {
    id: '1-1',
    src: '/panel/v2_panel_11.webp',
    width: 1024,
    height: 1024,
    ratio: 1,
    insetXPercent: 5.0,
    insetYPercent: 5.0,
  },
  {
    id: '4-3',
    src: '/panel/v2_panel_43.webp',
    width: 1152,
    height: 864,
    ratio: 4 / 3,
    insetXPercent: 4.5,
    insetYPercent: 5.6,
  },
  {
    id: '16-9',
    src: '/panel/v2_panel_169.webp',
    width: 1344,
    height: 756,
    ratio: 16 / 9,
    insetXPercent: 3.9,
    insetYPercent: 6.2,
  },
] as const;

export const SQUARE_PANEL_ASSET: PanelAssetSpec = PANEL_ASSET_SPECS[1];

export const BUTTON_ACTION_ASSETS = {
  primary: {
    src: '/button/v2_action_primary.webp',
    aspectClass: 'aspect-[658/207]',
  },
  danger: {
    src: '/button/v2_action_danger.webp',
    aspectClass: 'aspect-[658/207]',
  },
  cyan: {
    src: '/button/v2_action_cyan.webp',
    aspectClass: 'aspect-[658/207]',
  },
  emerald: {
    src: '/button/v2_action_emerald.webp',
    aspectClass: 'aspect-[658/207]',
  },
  secondary: {
    src: '/button/v2_action_secondary.webp',
    aspectClass: 'aspect-[658/207]',
  },
} as const;

export const HEADER_BAR_ASSET = '/panel/v2_header.webp';
export const INFO_BAR_ASSET = '/panel/v2_info.webp';
export const TAB_DOCK_ASSET = '/panel/v2_tab_dock.webp';
export const TAB_DOCK_SLOT_MASKS = {
  SOLO: '/panel/v2_tab_mask_solo.webp',
  COOP: '/panel/v2_tab_mask_coop.webp',
  VS: '/panel/v2_tab_mask_vs.webp',
} as const;
export const FRAME_9SLICE_ASSET = '/panel/v2_frame_9slice.webp';
export const FRAME_9SLICE_BLACK_ASSET = '/panel/v2_frame_9slice_black.webp';
export const PANEL_BLACK_ASSET_BY_ID: Record<PanelAssetId, string> = {
  portrait: '/panel/v2_frame_outer_black.webp',
  '1-1': '/panel/v2_panel_11_black.webp',
  '4-3': '/panel/v2_panel_43_black.webp',
  '16-9': '/panel/v2_panel_169_black.webp',
};
export const CARD_9SLICE_ASSETS = {
  cyan: '/panel/v2_card_cyan.webp',
  amber: '/panel/v2_card_amber.webp',
  rose: '/panel/v2_card_rose.webp',
  emerald: '/panel/v2_card_emerald.webp',
} as const;
export const DETAIL_CARD_CYAN_ASSET = '/panel/v2_detail_cyan.webp';
export const DETAIL_CARD_AMBER_ASSET = '/panel/v2_detail_amber.webp';
export const ARENA_TOP_PANEL_ASSET = '/panel/v2_arena_top.webp';
export const CONTROL_DECK_ASSET = '/panel/v2_control_deck.webp';

const UI_PRELOAD_IMAGE_CACHE = new Map<string, HTMLImageElement>();
let hasStartedUiPreload = false;

/**
 * Eagerly fetches and decodes all shared tactical frame, button, tab mask, card, and showcase
 * sprite assets in parallel so peer controls (e.g. Play Again + Home, SOLO + CO-OP + VS) paint
 * simultaneously with zero staggered pop-in or flicker when switching tabs/modals.
 */
export function preloadAllUiAssets(): void {
  if (typeof window === 'undefined' || hasStartedUiPreload) return;
  hasStartedUiPreload = true;

  const urls = [
    FRAME_9SLICE_ASSET,
    FRAME_9SLICE_BLACK_ASSET,
    PANEL_ASSET_SPECS[0].src,
    PANEL_ASSET_SPECS[1].src,
    PANEL_ASSET_SPECS[2].src,
    PANEL_ASSET_SPECS[3].src,
    PANEL_BLACK_ASSET_BY_ID.portrait,
    PANEL_BLACK_ASSET_BY_ID['1-1'],
    HEADER_BAR_ASSET,
    INFO_BAR_ASSET,
    TAB_DOCK_ASSET,
    TAB_DOCK_SLOT_MASKS.SOLO,
    TAB_DOCK_SLOT_MASKS.COOP,
    TAB_DOCK_SLOT_MASKS.VS,
    DETAIL_CARD_CYAN_ASSET,
    DETAIL_CARD_AMBER_ASSET,
    ARENA_TOP_PANEL_ASSET,
    CONTROL_DECK_ASSET,
    CARD_9SLICE_ASSETS.cyan,
    CARD_9SLICE_ASSETS.amber,
    CARD_9SLICE_ASSETS.rose,
    CARD_9SLICE_ASSETS.emerald,
    BUTTON_ACTION_ASSETS.primary.src,
    BUTTON_ACTION_ASSETS.secondary.src,
    BUTTON_ACTION_ASSETS.cyan.src,
    BUTTON_ACTION_ASSETS.emerald.src,
    BUTTON_ACTION_ASSETS.danger.src,
    '/assets/tanks/p1/p1_up.png',
    '/assets/tanks/p1/p1_right.png',
    '/assets/tanks/p2/p2_up.png',
    '/assets/tanks/p2/p2_left.png',
    '/assets/tanks/ai-p1/ai_p1_up.png',
    '/assets/tanks/ai-p1/ai_p1_right.png',
    '/assets/tanks/ai-p2/ai_p2_left.png',
  ];

  for (const url of urls) {
    if (UI_PRELOAD_IMAGE_CACHE.has(url)) continue;
    const img = new Image();
    img.decoding = 'sync';
    img.loading = 'eager';
    img.src = url;
    UI_PRELOAD_IMAGE_CACHE.set(url, img);
    if (typeof img.decode === 'function') {
      void img.decode().catch(() => {
        // Ignore transient decode errors; fallback handlers remain active on components
      });
    }
  }
}

/**
 * Selects the panel asset whose natural aspect ratio is closest (via symmetric log-ratio distance)
 * to the given container width and height so armored borders stay crisp with minimal distortion.
 */
export function selectPanelAssetForSize(width: number, height: number): PanelAssetSpec {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return SQUARE_PANEL_ASSET;
  }

  const targetRatio = width / height;
  const logTarget = Math.log(targetRatio);

  let best = PANEL_ASSET_SPECS[0];
  let bestDistance = Math.abs(logTarget - Math.log(best.ratio));

  for (let i = 1; i < PANEL_ASSET_SPECS.length; i += 1) {
    const candidate = PANEL_ASSET_SPECS[i];
    const distance = Math.abs(logTarget - Math.log(candidate.ratio));
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }

  return best;
}

export function selectPanelAssetForViewport(): PanelAssetSpec {
  if (typeof window === 'undefined') {
    return SQUARE_PANEL_ASSET;
  }
  return selectPanelAssetForSize(window.innerWidth, window.innerHeight);
}

/**
 * Tracks a container element's live size (falling back to window viewport dimensions)
 * and returns the best-matching armored panel asset from `public/panel/`.
 */
export function useResponsivePanelAsset(
  containerRef?: RefObject<HTMLElement | null>
): PanelAssetSpec {
  const [asset, setAsset] = useState<PanelAssetSpec>(() => selectPanelAssetForViewport());

  useEffect(() => {
    const update = () => {
      const el = containerRef?.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const next = selectPanelAssetForSize(rect.width, rect.height);
          setAsset((prev) => (prev.id === next.id ? prev : next));
          return;
        }
      }
      const next = selectPanelAssetForViewport();
      setAsset((prev) => (prev.id === next.id ? prev : next));
    };

    update();

    const el = containerRef?.current;
    if (typeof ResizeObserver !== 'undefined' && el) {
      const observer = new ResizeObserver(update);
      observer.observe(el);
      window.addEventListener('resize', update);
      window.addEventListener('orientationchange', update);
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', update);
        window.removeEventListener('orientationchange', update);
      };
    }

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [containerRef]);

  return asset;
}

export const SELECT_ON_ASSET = '/panel/select-on.webp';
export const SELECT_OFF_ASSET = '/panel/select-off.webp';
export const SELECT_OFF_FALLBACK_ASSET = '/panel/info.webp';

let cachedSelectOffStatus: 'unknown' | 'ok' | 'missing' = 'unknown';

/**
 * Resolves the unselected button/tab asset from `public/panel/select-off.png`,
 * caching availability across components and falling back to a desaturated
 * neutral-steel `/panel/info.png` plate if `select-off.png` is absent.
 */
export function useSelectOffAsset(): { src: string; isFallback: boolean; markError: () => void } {
  const [status, setStatus] = useState<'unknown' | 'ok' | 'missing'>(cachedSelectOffStatus);

  const markError = () => {
    cachedSelectOffStatus = 'missing';
    setStatus('missing');
  };

  if (status === 'missing') {
    return {
      src: SELECT_OFF_FALLBACK_ASSET,
      isFallback: true,
      markError,
    };
  }

  return {
    src: SELECT_OFF_ASSET,
    isFallback: false,
    markError,
  };
}

