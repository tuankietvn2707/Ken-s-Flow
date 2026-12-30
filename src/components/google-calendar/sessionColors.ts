import type { CSSProperties } from 'react';
import type { PastelColorConfig } from '../StudentManagementUtils';

// Keep the original Google Calendar color as an accent, including custom student colors.
export function sessionColors(
  color: Pick<PastelColorConfig, 'hex' | 'lightHex' | 'borderHex' | 'textHex'>,
  badge = false,
): CSSProperties {
  return {
    '--session-accent': color.hex,
    backgroundColor: `var(--session-fill, ${badge ? color.hex + '22' : color.lightHex})`,
    borderColor: `var(--session-line, ${color.borderHex})`,
    color: `var(--session-ink, ${color.textHex})`,
  } as CSSProperties;
}
