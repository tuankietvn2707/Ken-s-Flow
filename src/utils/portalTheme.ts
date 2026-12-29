import type { ThemeSettings, NationalDaySubStyle, ChristmasSubStyle } from '../types/theme';

export const portalThemePath = (tutorId: string) => `users/${tutorId}/settings/portal_theme`;

export const themeNames = {
  default: 'Tiêu chuẩn',
  tet: 'Tết Đinh Mùi 2027',
  'national-day': 'Quốc khánh 2/9',
  christmas: 'Giáng sinh',
} satisfies Record<ThemeSettings['activeThemeId'], string>;

const nationalStyles: NationalDaySubStyle[] = [
  'classic-red',
  'crimson-gold',
  'clean-white',
  'flag-minimal',
];
const christmasStyles: ChristmasSubStyle[] = ['snow-blue', 'winter-silver', 'forest-pine', 'festive-red'];

// Only visual preferences may cross the teacher/student boundary. Never copy
// the whole settings object (it can include custom audio and device data).
export function visualTheme(settings: ThemeSettings) {
  const id = settings.activeThemeId;
  return {
    activeThemeId: id,
    isNationalDayEnabled: id === 'national-day',
    subStyle: nationalStyles.includes(settings.subStyle) ? settings.subStyle : nationalStyles[0],
    showTetBanner: settings.showTetBanner !== false,
    enableTetMotion: settings.enableTetMotion !== false,
    enableFireworks: settings.enableFireworks === true,
    christmasSubStyle:
      settings.christmasSubStyle && christmasStyles.includes(settings.christmasSubStyle)
        ? settings.christmasSubStyle
        : christmasStyles[2],
    enableSnowfall: settings.enableSnowfall !== false,
  };
}

export type VisualTheme = ReturnType<typeof visualTheme>;

export function readSharedTheme(data: unknown): VisualTheme | null {
  if (
    !data ||
    typeof data !== 'object' ||
    !('enabled' in data) ||
    data.enabled !== true ||
    !('appearance' in data) ||
    !data.appearance ||
    typeof data.appearance !== 'object'
  )
    return null;
  const value = data.appearance;
  if (
    !('activeThemeId' in value) ||
    typeof value.activeThemeId !== 'string' ||
    !Object.hasOwn(themeNames, value.activeThemeId)
  )
    return null;
  return visualTheme(value as ThemeSettings);
}

export function studentTheme(personal: ThemeSettings, shared: VisualTheme | null): ThemeSettings {
  if (!shared) return personal;
  return {
    ...personal,
    ...shared,
    // A remote visual change must never start music on a student's device.
    enableChristmasMusic: false,
  };
}
