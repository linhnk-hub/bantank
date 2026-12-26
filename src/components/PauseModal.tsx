/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { formatSentenceLineBreaks } from '../core/textFormat.ts';
import { useLanguage } from '../core/i18n.ts';
import { TacticalButton } from './TacticalButton.tsx';
import { TacticalModalPanel } from './TacticalModalPanel.tsx';

interface PauseModalProps {
  isOpen: boolean;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
  isTrialMode?: boolean;
  belowHeader?: boolean;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isOpen,
  onResume,
  onRestart,
  onQuitToMenu,
  isTrialMode = false,
  belowHeader = false,
}) => {
  const { t } = useLanguage();
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowQuitConfirm(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  void belowHeader;

  return (
    <div
      data-testid="pause-modal-overlay"
      className="fixed inset-0 z-[35] flex items-start justify-center overflow-y-auto bg-[#050510]/90 pt-16 sm:pt-20 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3 sm:px-4 select-none animate-neo-fade-in"
    >
      <TacticalModalPanel
        tone={showQuitConfirm ? 'danger' : 'cyan'}
        className="max-w-sm w-full max-h-[calc(100dvh-5.5rem)]"
        innerClassName="overflow-y-auto p-3 sm:p-4 text-center space-y-4 sm:space-y-5 scrollbar-thin"
      >
        {!showQuitConfirm ? (
          <>
            <div>
              <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/40 mb-2">
                <span className="font-hud font-black text-xl sm:text-2xl">||</span>
              </div>
              <h3 className="font-btn text-base sm:text-lg font-black tracking-wide text-[#EAF4FF] uppercase">
                {t('Tạm dừng chiến đấu', 'Battle Paused')}
              </h3>
            </div>

            <div className="space-y-2.5">
              <TacticalButton
                variant="primary"
                size="lg"
                fullWidth
                showChevron
                onClick={onResume}
              >
                <span>{t('TIẾP TỤC', 'RESUME')}</span>
              </TacticalButton>

              {!isTrialMode && (
                <TacticalButton
                  variant="danger"
                  size="md"
                  fullWidth
                  onClick={onRestart}
                >
                  <span>{t('CHƠI LẠI MÀN NÀY', 'RESTART STAGE')}</span>
                </TacticalButton>
              )}

              <TacticalButton
                variant={isTrialMode ? 'danger' : 'cyan'}
                size="md"
                fullWidth
                onClick={() => (isTrialMode ? onQuitToMenu() : setShowQuitConfirm(true))}
              >
                <span>{t('VỀ TRANG CHỦ', 'RETURN HOME')}</span>
              </TacticalButton>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/40">
              <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h4 className="font-btn text-sm font-bold text-[#EAF4FF]">{t('Xác nhận thoát', 'Confirm Exit')}</h4>
              <p className="text-xs text-neutral-300 mt-1 whitespace-pre-line">
                {formatSentenceLineBreaks(
                  t(
                    'Bạn có chắc chắn muốn thoát trận đấu?. Dữ liệu sẽ không được ghi nhận.',
                    'Are you sure you want to leave the battle?. Match progress will not be saved.'
                  )
                )}
              </p>
            </div>

            <div className="flex gap-2">
              <TacticalButton
                variant="primary"
                size="md"
                className="flex-1"
                onClick={() => setShowQuitConfirm(false)}
                innerClassName="text-[10px] sm:text-[11px]"
              >
                {t('TIẾP TỤC CHƠI', 'KEEP PLAYING')}
              </TacticalButton>
              <TacticalButton
                variant="danger"
                size="md"
                className="flex-1"
                onClick={() => {
                  setShowQuitConfirm(false);
                  onQuitToMenu();
                }}
                innerClassName="text-[10px] sm:text-[11px]"
              >
                {t('VỀ TRANG CHỦ', 'RETURN HOME')}
              </TacticalButton>
            </div>
          </div>
        )}
      </TacticalModalPanel>
    </div>
  );
};
