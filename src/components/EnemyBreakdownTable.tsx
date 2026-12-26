/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { GameCoreState } from '../core/types.ts';
import { SCORE_VALUES } from '../core/scoreManager.ts';
import { useLanguage } from '../core/i18n.ts';

export interface EnemyBreakdownTableProps {
  state: GameCoreState;
  isTrialMode?: boolean;
  hideTotalRow?: boolean;
  className?: string;
}

export const EnemyBreakdownTable: React.FC<EnemyBreakdownTableProps> = ({
  state,
  isTrialMode = false,
  hideTotalRow = false,
  className = '',
}) => {
  const { t } = useLanguage();
  const isTwoPlayers =
    state.gameMode === 'TWO_PLAYERS_AI' || state.gameMode === 'TWO_PLAYERS_ONLINE';

  const p1Counts = state.p1Stats?.defeatedCounts ?? state.defeatedCounts ?? {
    BASIC: 0,
    FAST: 0,
    POWER: 0,
    ARMOR: 0,
  };
  const p2Counts = state.p2Stats?.defeatedCounts ?? {
    BASIC: 0,
    FAST: 0,
    POWER: 0,
    ARMOR: 0,
  };

  const p1StageXp =
    state.p1Stats?.stageScore ??
    p1Counts.BASIC * SCORE_VALUES.BASIC +
      p1Counts.FAST * SCORE_VALUES.FAST +
      p1Counts.POWER * SCORE_VALUES.POWER +
      p1Counts.ARMOR * SCORE_VALUES.ARMOR;
  const p2StageXp =
    state.p2Stats?.stageScore ??
    p2Counts.BASIC * SCORE_VALUES.BASIC +
      p2Counts.FAST * SCORE_VALUES.FAST +
      p2Counts.POWER * SCORE_VALUES.POWER +
      p2Counts.ARMOR * SCORE_VALUES.ARMOR;

  const rows = [
    {
      label: 'Basic Tank',
      unitXp: SCORE_VALUES.BASIC,
      p1Count: p1Counts.BASIC,
      p2Count: p2Counts.BASIC,
      color: 'text-slate-100',
    },
    {
      label: 'Fast Tank',
      unitXp: SCORE_VALUES.FAST,
      p1Count: p1Counts.FAST,
      p2Count: p2Counts.FAST,
      color: 'text-sky-300',
    },
    {
      label: 'Power Tank',
      unitXp: SCORE_VALUES.POWER,
      p1Count: p1Counts.POWER,
      p2Count: p2Counts.POWER,
      color: 'text-emerald-300',
    },
    {
      label: 'Armor Tank',
      unitXp: SCORE_VALUES.ARMOR,
      p1Count: p1Counts.ARMOR,
      p2Count: p2Counts.ARMOR,
      color: 'text-amber-500',
    },
  ];

  const primaryLabel =
    isTrialMode || !isTwoPlayers ? t('Tiêu diệt', 'Kills') : t('P1 Diệt', 'P1 Kills');
  const labelColClass = isTwoPlayers ? 'col-span-6' : 'col-span-7';
  const primaryColClass = isTwoPlayers ? 'col-span-3' : 'col-span-5';

  return (
    <div
      className={`bg-[#050510]/90 border border-neutral-800 rounded-xl p-3.5 sm:p-4 mb-4 ${className}`}
    >
      <div className="grid grid-cols-12 text-xs font-bold uppercase text-neutral-400 border-b border-neutral-800 pb-2 mb-2">
        <div className={labelColClass}>{t('Loại Xe Địch', 'Enemy Type')}</div>
        <div className={`${primaryColClass} text-right text-red-400`}>{primaryLabel}</div>
        {isTwoPlayers && (
          <div className="col-span-3 text-right text-[#00F0FF]">
            {state.gameMode === 'TWO_PLAYERS_AI'
              ? t('A.I Diệt', 'A.I Kills')
              : t('P2 Diệt', 'P2 Kills')}
          </div>
        )}
      </div>

      <div className="space-y-2 text-xs sm:text-sm">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-12 items-center">
            <div className={`${labelColClass} font-semibold ${r.color}`}>
              {r.label}{' '}
              <span className="text-[11px] text-neutral-500 font-hud">({r.unitXp} XP)</span>
            </div>
            <div className={`${primaryColClass} text-right font-hud`}>
              <span className="text-neutral-200">{r.p1Count}</span>
              <span className="text-neutral-500 text-[11px] ml-1">
                ({r.p1Count * r.unitXp} XP)
              </span>
            </div>
            {isTwoPlayers && (
              <div className="col-span-3 text-right font-hud">
                <span className="text-neutral-200">{r.p2Count}</span>
                <span className="text-neutral-500 text-[11px] ml-1">
                  ({r.p2Count * r.unitXp} XP)
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {!hideTotalRow && (
        <div className="border-t border-neutral-800 mt-3 pt-3 grid grid-cols-12 items-center text-xs sm:text-sm font-bold">
          <div className={`${labelColClass} text-neutral-300`}>
            {t('Điểm kinh nghiệm', 'Experience Points')}
          </div>
          <div className={`${primaryColClass} text-right font-hud text-[#FFB800]`}>
            +{p1StageXp} XP
          </div>
          {isTwoPlayers && (
            <div className="col-span-3 text-right font-hud text-[#00F0FF]">
              +{p2StageXp} XP
            </div>
          )}
        </div>
      )}
    </div>
  );
};
