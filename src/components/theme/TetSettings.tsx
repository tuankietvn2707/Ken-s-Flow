import { TetMusicControls } from './TetMusic';
import React from 'react';
import { Flower2 } from 'lucide-react';
import type { ThemeSettings } from '../../types/theme';

type Props = {
  settings: ThemeSettings;
  lightSwitch?: React.ReactNode;
  onToggle: () => void;
  onChange: (option: 'showTetBanner' | 'enableTetMotion') => void;
};

export function TetSettings({ settings, onToggle, onChange, lightSwitch }: Props) {
  const enabled = settings.activeThemeId === 'tet';
  const banner = settings.showTetBanner !== false;
  return (
    <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
      <div className="flex items-center gap-3">
        <Flower2 className="shrink-0 text-red-700" />
        <div className="flex-1">
          <h4 className="text-sm font-black text-red-900">Tết Nguyên Đán 2027</h4>
          <p className="text-xs font-bold text-amber-900">Khai Xuân Đón Lộc</p>
        </div>
        <button
          type="button"
          aria-pressed={enabled}
          onClick={onToggle}
          className="shrink-0 cursor-pointer rounded-xl bg-red-700 hover:bg-red-800 px-3 py-2 text-xs font-black text-white"
        >
          {enabled ? 'Tắt Tết' : 'Bật Tết'}
        </button>
      </div>
      {enabled && (
        <div className="mt-3 border-t border-amber-200 pt-2 text-sm font-bold text-amber-950">
          {lightSwitch && (
            <div className="flex flex-wrap items-center justify-between gap-2 py-1">
              <span>Trang chủ giáo viên</span>
              {lightSwitch}
            </div>
          )}
          <label className="flex items-center gap-2 py-1 cursor-pointer">
            <input
              type="checkbox"
              className="accent-red-700"
              checked={banner}
              onChange={() => onChange('showTetBanner')}
            />
            Hiện banner chúc mừng năm mới
          </label>
          <label className="flex items-center gap-2 py-1 cursor-pointer">
            <input
              type="checkbox"
              className="accent-red-700"
              checked={settings.enableTetMotion !== false}
              onChange={() => onChange('enableTetMotion')}
            />
            Hiệu ứng hoa rơi & chuyển động Tết
          </label>
          <TetMusicControls />
        </div>
      )}
    </section>
  );
}
