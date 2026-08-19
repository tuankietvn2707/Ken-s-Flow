export interface PastelColorConfig {
  id: string;
  name: string;
  hex: string;
  lightHex: string;
  borderHex: string;
  textHex: string;
  colorId: string; // Google Calendar API colorId (1-11)
  tailwindBg: string;
  tailwindText: string;
  tailwindBorder: string;
  gradient: string;
}

export const PASTEL_PALETTE: PastelColorConfig[] = [
  {
    id: 'pastel-baby-blue',
    name: 'Xanh Baby (Baby Blue)',
    hex: '#A0C4FF',
    lightHex: '#EDF4FF',
    borderHex: '#BFD7FF',
    textHex: '#1E40AF',
    colorId: '9', // Blueberry / Soft Blue
    tailwindBg: 'bg-blue-50/90',
    tailwindText: 'text-blue-900',
    tailwindBorder: 'border-blue-200',
    gradient: 'from-blue-400 to-sky-500'
  },
  {
    id: 'pastel-pink',
    name: 'Hồng Phấn (Pastel Pink)',
    hex: '#FFD6E0',
    lightHex: '#FFF0F3',
    borderHex: '#FFCCD5',
    textHex: '#9D174D',
    colorId: '4', // Flamingo / Pastel Pink
    tailwindBg: 'bg-pink-50/90',
    tailwindText: 'text-pink-900',
    tailwindBorder: 'border-pink-200',
    gradient: 'from-pink-400 to-rose-400'
  },
  {
    id: 'pastel-mint',
    name: 'Bạc Hà (Pastel Mint)',
    hex: '#CAFFBF',
    lightHex: '#F0FFF0',
    borderHex: '#B7E4C7',
    textHex: '#065F46',
    colorId: '2', // Sage / Mint Green
    tailwindBg: 'bg-emerald-50/90',
    tailwindText: 'text-emerald-900',
    tailwindBorder: 'border-emerald-200',
    gradient: 'from-emerald-400 to-teal-400'
  },
  {
    id: 'pastel-lavender',
    name: 'Tím Oải Hương (Lavender)',
    hex: '#BDB2FF',
    lightHex: '#F5F3FF',
    borderHex: '#DDD6FE',
    textHex: '#5B21B6',
    colorId: '3', // Grape / Lavender Purple
    tailwindBg: 'bg-purple-50/90',
    tailwindText: 'text-purple-900',
    tailwindBorder: 'border-purple-200',
    gradient: 'from-purple-400 to-indigo-400'
  },
  {
    id: 'pastel-butter',
    name: 'Vàng Bơ (Butter Yellow)',
    hex: '#FDFFB6',
    lightHex: '#FEFCE8',
    borderHex: '#FEF08A',
    textHex: '#854D0E',
    colorId: '5', // Banana / Soft Yellow
    tailwindBg: 'bg-yellow-50/90',
    tailwindText: 'text-yellow-950',
    tailwindBorder: 'border-yellow-200',
    gradient: 'from-amber-300 to-yellow-400'
  },
  {
    id: 'pastel-peach',
    name: 'Cam Đào (Pastel Peach)',
    hex: '#FFD6A5',
    lightHex: '#FFF7ED',
    borderHex: '#FED7AA',
    textHex: '#9A3412',
    colorId: '6', // Tangerine / Soft Orange
    tailwindBg: 'bg-orange-50/90',
    tailwindText: 'text-orange-950',
    tailwindBorder: 'border-orange-200',
    gradient: 'from-orange-400 to-amber-400'
  },
  {
    id: 'pastel-cyan',
    name: 'Ngọc Bích (Pastel Cyan)',
    hex: '#9BF6FF',
    lightHex: '#ECFEFF',
    borderHex: '#A5F3FC',
    textHex: '#155E75',
    colorId: '7', // Peacock / Cyan
    tailwindBg: 'bg-cyan-50/90',
    tailwindText: 'text-cyan-950',
    tailwindBorder: 'border-cyan-200',
    gradient: 'from-cyan-400 to-teal-400'
  },
  {
    id: 'pastel-sage',
    name: 'Xanh Xô Thơm (Soft Sage)',
    hex: '#D8F3DC',
    lightHex: '#F0FDF4',
    borderHex: '#BBF7D0',
    textHex: '#166534',
    colorId: '10', // Basil / Herbal Green
    tailwindBg: 'bg-green-50/90',
    tailwindText: 'text-green-950',
    tailwindBorder: 'border-green-200',
    gradient: 'from-teal-400 to-emerald-500'
  },
  {
    id: 'pastel-coral',
    name: 'San Hô Nhạt (Soft Coral)',
    hex: '#FFCCD5',
    lightHex: '#FFF1F2',
    borderHex: '#FECDD3',
    textHex: '#9F1239',
    colorId: '11', // Tomato / Soft Red
    tailwindBg: 'bg-rose-50/90',
    tailwindText: 'text-rose-950',
    tailwindBorder: 'border-rose-200',
    gradient: 'from-rose-400 to-pink-500'
  },
  {
    id: 'pastel-slate',
    name: 'Xám Sương Băng (Ice Grey)',
    hex: '#E2ECE9',
    lightHex: '#F8FAFC',
    borderHex: '#E2E8F0',
    textHex: '#334155',
    colorId: '8', // Graphite / Soft Grey
    tailwindBg: 'bg-slate-50/90',
    tailwindText: 'text-slate-900',
    tailwindBorder: 'border-slate-200',
    gradient: 'from-slate-400 to-zinc-500'
  },
  {
    id: 'pastel-melon',
    name: 'Dưa Lưới Mềm (Soft Melon)',
    hex: '#FFE5D9',
    lightHex: '#FFF5F0',
    borderHex: '#FFD3C2',
    textHex: '#9A3412',
    colorId: '6', // Tangerine
    tailwindBg: 'bg-amber-50/90',
    tailwindText: 'text-amber-950',
    tailwindBorder: 'border-amber-200',
    gradient: 'from-orange-300 to-rose-300'
  },
  {
    id: 'pastel-periwinkle',
    name: 'Tím Dừa Nước (Periwinkle)',
    hex: '#D0D1FF',
    lightHex: '#EEF0FF',
    borderHex: '#C5C7FF',
    textHex: '#3730A3',
    colorId: '1', // Lavender / Blue-Purple
    tailwindBg: 'bg-indigo-50/90',
    tailwindText: 'text-indigo-950',
    tailwindBorder: 'border-indigo-200',
    gradient: 'from-indigo-400 to-violet-400'
  },
];

/**
 * Get the Google Calendar colorId corresponding to a pastel color hex
 */
export const getGoogleCalendarColorId = (colorHexOrId?: string): string => {
  if (!colorHexOrId) return '1';
  
  const found = PASTEL_PALETTE.find(
    p => p.id === colorHexOrId || p.hex.toLowerCase() === colorHexOrId.toLowerCase()
  );
  if (found) return found.colorId;

  // Map arbitrary hex if needed
  const normalized = colorHexOrId.toLowerCase();
  if (normalized.includes('blue') || normalized.includes('sky')) return '9';
  if (normalized.includes('green') || normalized.includes('mint')) return '2';
  if (normalized.includes('purple') || normalized.includes('violet')) return '3';
  if (normalized.includes('pink') || normalized.includes('rose')) return '4';
  if (normalized.includes('yellow')) return '5';
  if (normalized.includes('orange') || normalized.includes('peach')) return '6';
  if (normalized.includes('cyan') || normalized.includes('teal')) return '7';
  if (normalized.includes('red') || normalized.includes('coral')) return '11';

  return '1';
};

/**
 * Find Pastel Config by Hex or ID
 */
export const getPastelColorConfig = (colorHexOrId?: string): PastelColorConfig => {
  if (!colorHexOrId) return PASTEL_PALETTE[0];
  
  const found = PASTEL_PALETTE.find(
    p => p.id === colorHexOrId || p.hex.toLowerCase() === colorHexOrId.toLowerCase()
  );
  if (found) return found;

  // If it's a custom hex string, construct a dynamic pastel config
  if (colorHexOrId.startsWith('#')) {
    return {
      id: 'custom',
      name: 'Màu tùy chỉnh',
      hex: colorHexOrId,
      lightHex: `${colorHexOrId}25`,
      borderHex: `${colorHexOrId}60`,
      textHex: '#1E293B',
      colorId: getGoogleCalendarColorId(colorHexOrId),
      tailwindBg: 'bg-slate-50',
      tailwindText: 'text-slate-900',
      tailwindBorder: 'border-slate-200',
      gradient: 'from-sky-400 to-indigo-400'
    };
  }

  return PASTEL_PALETTE[0];
};

export const avatarColors = [
  'bg-gradient-to-br from-blue-300 via-sky-300 to-indigo-400 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-pink-300 via-rose-300 to-fuchsia-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-emerald-300 via-teal-300 to-cyan-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-purple-300 via-violet-300 to-indigo-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-amber-300 via-yellow-200 to-orange-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-orange-300 via-amber-200 to-rose-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-cyan-300 via-sky-300 to-teal-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-teal-300 via-emerald-300 to-green-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-rose-300 via-pink-200 to-orange-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-violet-300 via-purple-300 to-pink-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-sky-300 via-cyan-200 to-blue-300 text-slate-800 shadow-2xs border border-white',
  'bg-gradient-to-br from-indigo-300 via-violet-200 to-sky-300 text-slate-800 shadow-2xs border border-white',
];

export const getStudentPastelColor = (id: string, customColor?: string): PastelColorConfig => {
  if (customColor) {
    const pastel = getPastelColorConfig(customColor);
    if (pastel) return pastel;
  }
  let hash = 0;
  for (let i = 0; i < (id || '').length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  hash = hash ^ (hash >>> 16);
  
  const index = Math.abs(hash) % PASTEL_PALETTE.length;
  return PASTEL_PALETTE[index];
};

export const getAvatarColor = (id: string, customColor?: string) => {
  const pastel = getStudentPastelColor(id, customColor);
  return `${pastel.tailwindBg} ${pastel.tailwindText} shadow-2xs border ${pastel.tailwindBorder}`;
};

export const getLevelBadgeStyle = (level?: string) => {
  if (!level) return {
    bg: 'bg-slate-100/90 text-slate-700 border-slate-200',
    dot: 'bg-slate-400'
  };
  
  const l = level.toLowerCase();
  if (l.includes('ielts') || l.includes('toefl') || l.includes('c1') || l.includes('c2') || l.includes('cao cấp') || l.includes('advanced')) {
    return {
      bg: 'bg-purple-50 text-purple-900 border-purple-200/80 shadow-2xs',
      dot: 'bg-purple-400'
    };
  }
  if (l.includes('toeic') || l.includes('b2') || l.includes('trung cấp') || l.includes('intermediate')) {
    return {
      bg: 'bg-blue-50 text-blue-900 border-blue-200/80 shadow-2xs',
      dot: 'bg-blue-400'
    };
  }
  if (l.includes('giao tiếp') || l.includes('b1') || l.includes('tiền trung cấp') || l.includes('pre-inter')) {
    return {
      bg: 'bg-emerald-50 text-emerald-900 border-emerald-200/80 shadow-2xs',
      dot: 'bg-emerald-400'
    };
  }
  if (l.includes('mất gốc') || l.includes('cơ bản') || l.includes('a1') || l.includes('a2') || l.includes('starter') || l.includes('beginner')) {
    return {
      bg: 'bg-amber-50 text-amber-950 border-amber-200/80 shadow-2xs',
      dot: 'bg-amber-400'
    };
  }
  if (l.includes('trẻ em') || l.includes('kid') || l.includes('thiếu nhi') || l.includes('phổ thông') || l.includes('lớp')) {
    return {
      bg: 'bg-rose-50 text-rose-900 border-rose-200/80 shadow-2xs',
      dot: 'bg-rose-400'
    };
  }

  return {
    bg: 'bg-teal-50 text-teal-900 border-teal-200/80 shadow-2xs',
    dot: 'bg-teal-400'
  };
};
