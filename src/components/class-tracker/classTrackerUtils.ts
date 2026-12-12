import { parseDateSafe } from '../../types';

const AVATAR_COLORS = [
  'bg-red-50/80 text-red-600',
  'bg-orange-50/80 text-orange-600',
  'bg-amber-50/80 text-amber-600',
  'bg-green-50/80 text-green-600',
  'bg-emerald-50/80 text-emerald-600',
  'bg-teal-50/80 text-teal-600',
  'bg-cyan-50/80 text-cyan-600',
  'bg-blue-50/80 text-blue-600',
  'bg-indigo-50/80 text-indigo-600',
  'bg-violet-50/80 text-violet-600',
  'bg-purple-50/80 text-purple-600',
  'bg-fuchsia-50/80 text-fuchsia-600',
  'bg-pink-50/80 text-pink-600',
  'bg-rose-50/80 text-rose-600',
];

export const MORNING_PRESETS = ['07:30', '08:00', '09:30', '10:00'];
export const AFTERNOON_PRESETS = ['13:30', '14:00', '15:30', '16:30'];
export const EVENING_PRESETS = ['18:00', '19:30', '20:00', '20:30'];

export const getStudentColor = (id: string) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

export const calculateTimeRange = (startTime: string | undefined, durationSessions: number) => {
  if (!startTime) return '';
  const [hours, minutes] = startTime.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return startTime;

  const totalMinutes = hours * 60 + minutes + durationSessions * 90;
  const endHours = Math.floor(totalMinutes / 60) % 24;
  const endMinutes = Math.round(totalMinutes % 60);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${startTime} - ${pad(endHours)}:${pad(endMinutes)}`;
};

export const formatThousandSeparator = (val: string | number | undefined | null) => {
  if (val === undefined || val === null) return '';
  const numStr = val.toString().replace(/[^0-9]/g, '');
  if (!numStr) return '';
  return new Intl.NumberFormat('en-US').format(Number(numStr));
};

export const formatVietnameseDate = (dateStr: string) => {
  const d = parseDateSafe(dateStr);
  if (isNaN(d.getTime())) return { dayOfWeek: '---', dateDisplay: dateStr };
  const shortDays = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const dayOfWeek = shortDays[d.getDay()];
  const dateDisplay = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1)
    .toString()
    .padStart(2, '0')}/${d.getFullYear()}`;
  return { dayOfWeek, dateDisplay };
};

export interface ClassFormData {
  studentId: string;
  type: 'class' | 'exam_solve';
  date: string;
  time: string;
  topic: string;
  duration: string;
  unitFee: string;
  examPrice: string;
  strengths: string;
  weaknesses: string;
  mistakes: string;
  remedies: string;
  nextLessonPrep: string;
}
