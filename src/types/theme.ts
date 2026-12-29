export type NationalDaySubStyle = 'classic-red' | 'crimson-gold' | 'clean-white' | 'flag-minimal';
export type ChristmasSubStyle = 'snow-blue' | 'winter-silver' | 'forest-pine' | 'festive-red';

export interface ThemeSettings {
  isNationalDayEnabled: boolean;
  subStyle: NationalDaySubStyle;
  activeThemeId: 'national-day' | 'default' | 'tet' | 'christmas';
  tetNight?: boolean;
  showTetBanner?: boolean;
  enableTetMotion?: boolean;
  enableFireworks?: boolean;
  christmasSubStyle?: ChristmasSubStyle;
  enableSnowfall?: boolean;
  // Christmas Background Music Settings
  enableChristmasMusic?: boolean;
  christmasMusicVolume?: number; // 0 to 1, default 0.35
  christmasMusicTrack?: 'jingle-bells' | 'we-wish-you' | 'silent-night' | 'custom';
  customChristmasMusicName?: string;
  customChristmasMusicData?: string; // base64 or audio URL
}
