import React from 'react';
import { MoonStar, Sun } from 'lucide-react';
import type { ThemeSettings } from '../../types/theme';
import { persistThemeSettings } from '../../utils/storageHygiene';
import { switchTetLight } from './tetDusk';

interface Props {
  settings: ThemeSettings;
  setSettings: React.Dispatch<React.SetStateAction<ThemeSettings>>;
}

// This display preference belongs to the teacher's device, not the shared portal theme.
export function TetLightSwitch({ settings, setSettings }: Props) {
  const night = settings.tetNight === true;
  return (
    <div className="tet-light-switch" role="group" aria-label="Ánh sáng trang chủ giáo viên">
      {([false, true] as const).map((dark) => {
        const Icon = dark ? MoonStar : Sun;
        return (
          <button
            key={String(dark)}
            type="button"
            aria-pressed={night === dark}
            onClick={(event) => {
              if (night === dark) return;
              const next = { ...settings, tetNight: dark };
              switchTetLight(event.currentTarget, dark && settings.enableTetMotion !== false, () => {
                setSettings(next);
                persistThemeSettings('tutorflow_theme_settings', next);
              });
            }}
          >
            <Icon size={15} aria-hidden="true" />
            {dark ? 'Đêm' : 'Sáng'}
          </button>
        );
      })}
    </div>
  );
}
