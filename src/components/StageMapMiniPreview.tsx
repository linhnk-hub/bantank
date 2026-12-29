/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TILE_TYPES } from '../core/types.ts';

interface StageMapMiniPreviewProps {
  map: number[][];
  sizePx?: number;
  responsive?: boolean;
  theme?: 'default' | 'tactical';
  locked?: boolean;
  showSpawns?: boolean;
  className?: string;
}

const TILE_COLOR_MAP: Record<number, string> = {
  [TILE_TYPES.EMPTY]: '#0c0c0f',
  [TILE_TYPES.BRICK]: '#b45309',
  [TILE_TYPES.STEEL]: '#94a3b8',
  [TILE_TYPES.WATER]: '#0284c7',
  [TILE_TYPES.GRASS]: '#15803d',
  [TILE_TYPES.ICE]: '#bae6fd',
  [TILE_TYPES.BASE]: '#f59e0b',
};

const TACTICAL_TILE_COLOR_MAP: Record<number, string> = {
  [TILE_TYPES.EMPTY]: '#16212f',
  [TILE_TYPES.BRICK]: '#b96728',
  [TILE_TYPES.STEEL]: '#9eb0c4',
  [TILE_TYPES.WATER]: '#0b6ea8',
  [TILE_TYPES.GRASS]: '#1f7a44',
  [TILE_TYPES.ICE]: '#a8d8f0',
  [TILE_TYPES.BASE]: '#f5a623',
};

export const StageMapMiniPreview: React.FC<StageMapMiniPreviewProps> = ({
  map,
  sizePx = 104,
  responsive = false,
  theme = 'default',
  locked = false,
  showSpawns = false,
  className = '',
}) => {
  const rows = Array.isArray(map) ? map.length : 13;
  const cols = Array.isArray(map) && Array.isArray(map[0]) ? map[0].length : 13;
  const isTactical = theme === 'tactical';
  const colorMap = isTactical ? TACTICAL_TILE_COLOR_MAP : TILE_COLOR_MAP;
  const floorBg = isTactical ? '#16212f' : '#0c0c0f';

  return (
    <div
      className={`relative overflow-hidden shrink-0 ${
        responsive ? 'w-full h-full aspect-square' : 'inline-block'
      } ${
        isTactical
          ? 'rounded-sm border border-[#3e5c78]/80 bg-[#16212f] shadow-[inset_0_0_16px_rgba(0,0,0,0.65)]'
          : 'rounded-lg border border-neutral-700/80 bg-neutral-950'
      } ${className}`}
      style={responsive ? undefined : { width: sizePx, height: sizePx }}
      aria-label="Xem trước bản đồ 13x13"
    >
      <svg
        viewBox={`0 0 ${cols} ${rows}`}
        width={responsive ? '100%' : sizePx}
        height={responsive ? '100%' : sizePx}
        preserveAspectRatio="xMidYMid meet"
        className={`block ${responsive ? 'w-full h-full' : ''} ${locked ? 'opacity-45 grayscale-[40%]' : ''}`}
        shapeRendering="crispEdges"
      >
        <rect x={0} y={0} width={cols} height={rows} fill={floorBg} />
        {isTactical && (
          <g stroke="#223246" strokeWidth={0.05} opacity={0.7}>
            {Array.from({ length: rows + 1 }).map((_, idx) => (
              <line key={`h-${idx}`} x1={0} y1={idx} x2={cols} y2={idx} />
            ))}
            {Array.from({ length: cols + 1 }).map((_, idx) => (
              <line key={`v-${idx}`} x1={idx} y1={0} x2={idx} y2={rows} />
            ))}
          </g>
        )}
        {Array.isArray(map) &&
          map.map((row, r) =>
            Array.isArray(row)
              ? row.map((tile, c) => {
                  if (tile === TILE_TYPES.EMPTY) return null;
                  const fill = colorMap[tile] || floorBg;
                  return (
                    <g key={`${r}-${c}`}>
                      <rect x={c} y={r} width={1} height={1} fill={fill} />
                      {tile === TILE_TYPES.BRICK && (
                        <>
                          <line
                            x1={c}
                            y1={r + 0.5}
                            x2={c + 1}
                            y2={r + 0.5}
                            stroke="#5a2b0d"
                            strokeWidth={0.11}
                          />
                          <line
                            x1={c + 0.5}
                            y1={r}
                            x2={c + 0.5}
                            y2={r + 0.5}
                            stroke="#5a2b0d"
                            strokeWidth={0.09}
                          />
                          <line
                            x1={c + 0.25}
                            y1={r + 0.5}
                            x2={c + 0.25}
                            y2={r + 1}
                            stroke="#5a2b0d"
                            strokeWidth={0.09}
                          />
                        </>
                      )}
                      {tile === TILE_TYPES.STEEL && (
                        <rect
                          x={c + 0.16}
                          y={r + 0.16}
                          width={0.68}
                          height={0.68}
                          fill="#e8f2fc"
                          opacity={isTactical ? 0.55 : 0.45}
                        />
                      )}
                      {tile === TILE_TYPES.BASE && (
                        <g>
                          <rect x={c} y={r} width={1} height={1} fill="#18222e" />
                          <image
                            href="/panel/eagle.webp"
                            x={c + 0.04}
                            y={r + 0.04}
                            width={0.92}
                            height={0.92}
                            preserveAspectRatio="xMidYMid meet"
                          />
                        </g>
                      )}
                    </g>
                  );
                })
              : null
          )}
        {showSpawns && (
          <>
            {isTactical ? (
              <>
                <rect x={0.1} y={0.1} width={0.8} height={0.8} fill="none" stroke="#53dcff" strokeWidth={0.11} opacity={0.85} />
                <rect x={6.1} y={0.1} width={0.8} height={0.8} fill="none" stroke="#53dcff" strokeWidth={0.11} opacity={0.85} />
                <rect x={12.1} y={0.1} width={0.8} height={0.8} fill="none" stroke="#53dcff" strokeWidth={0.11} opacity={0.85} />
                <rect x={3.1} y={12.1} width={0.8} height={0.8} fill="#d93b3b" stroke="#ffd27d" strokeWidth={0.1} />
                <rect x={9.1} y={12.1} width={0.8} height={0.8} fill="#d4a020" stroke="#7ff0ff" strokeWidth={0.1} opacity={0.9} />
              </>
            ) : (
              <>
                <circle cx={0.5} cy={0.5} r={0.26} fill="#ffffff" />
                <circle cx={6.5} cy={0.5} r={0.26} fill="#ffffff" />
                <circle cx={12.5} cy={0.5} r={0.26} fill="#ffffff" />
                <circle cx={3.5} cy={12.5} r={0.26} fill="#ef4444" />
                <circle cx={9.5} cy={12.5} r={0.26} fill="#eab308" />
              </>
            )}
          </>
        )}
      </svg>
    </div>
  );
};
