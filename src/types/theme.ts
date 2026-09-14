export type NationalDaySubStyle = 'classic-red' | 'crimson-gold' | 'clean-white' | 'flag-minimal';
export type ChristmasSubStyle = 'snow-blue' | 'winter-silver' | 'forest-pine' | 'festive-red';

export interface ThemeSettings {
  isNationalDayEnabled: boolean;
  subStyle: NationalDaySubStyle;
  activeThemeId: 'national-day' | 'default' | 'tet' | 'christmas';
  enableFireworks?: boolean;
  christmasSubStyle?: ChristmasSubStyle;
  enableSnowfall?: boolean;
}
