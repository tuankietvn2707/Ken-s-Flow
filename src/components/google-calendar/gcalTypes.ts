import { Student, StudentGroup } from '../../types';

export interface CalendarEvent {
  id: string;
  summary: string;
  colorId?: string;
  start: {
    dateTime?: string;
    date?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
  };
  htmlLink: string;
}

export interface WeekDayInfo {
  short: string;
  full: string;
  dateDisplay: string;
  dayNumber: string;
  monthNumber: string;
  isoDate: string;
  isToday: boolean;
}

export const normalizeCalendarStr = (str: string) =>
  str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd');

export const getMatchedGroup = (groups: StudentGroup[], summary?: string): StudentGroup | null => {
  if (!summary || !groups.length) return null;
  const lowerSummary = normalizeCalendarStr(summary).trim();

  return (
    groups.find((g) => {
      const gName = normalizeCalendarStr(g.name).trim();
      if (!gName) return false;
      return lowerSummary.includes(gName);
    }) || null
  );
};

export const getMatchedStudent = (students: Student[], summary?: string): Student | null => {
  if (!summary || !students.length) return null;
  const lowerSummary = normalizeCalendarStr(summary);

  const matchedStudent = students.find((s) => {
    const name = normalizeCalendarStr(s.name);
    const full = normalizeCalendarStr(`${s.lastName || ''} ${s.firstName || ''}`.trim());

    const createWordRegex = (word: string) => {
      if (!word) return null;
      const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i');
    };

    const getCombinations = (str: string) => {
      const words = str.split(/\s+/).filter(Boolean);
      const combs: string[] = [];
      if (words.length >= 2) {
        combs.push(words.join(' '));
        if (words.length >= 3) {
          combs.push(words.slice(-2).join(' '));
          combs.push(words.slice(0, 2).join(' '));
        }
      } else if (words.length === 1) {
        combs.push(words[0]);
      }
      return combs;
    };

    const allCombs = Array.from(new Set([...getCombinations(name), ...getCombinations(full)]));
    return allCombs.some((comb) => {
      const regex = createWordRegex(comb);
      return regex && regex.test(lowerSummary);
    });
  });

  return matchedStudent || null;
};

export const getWeekStart = (d: Date) => {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  monday.setHours(0, 0, 0, 0);

  const year = monday.getFullYear();
  const month = String(monday.getMonth() + 1).padStart(2, '0');
  const dayStr = String(monday.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayStr}`;
};

export const formatSyncedTime = (isoString: string | null) => {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${hours}:${minutes} · ${day}/${month}`;
  } catch {
    return '';
  }
};
