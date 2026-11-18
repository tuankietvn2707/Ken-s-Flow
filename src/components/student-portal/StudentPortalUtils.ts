import { PaymentSettings, Student } from '../../types';

export type PortalTabType = 'home' | 'booking' | 'history' | 'homework' | 'payment' | 'profile';

export const STUDENT_PORTAL_TAB_ORDER: PortalTabType[] = [
  'home',
  'booking',
  'history',
  'homework',
  'payment',
  'profile',
];

export const STUDENT_PORTAL_TAB_TITLES: Record<PortalTabType, string> = {
  home: 'Trang chủ | Cổng Học Viên',
  booking: 'Đặt lịch học | Cổng Học Viên',
  history: 'Lịch sử buổi học | Cổng Học Viên',
  homework: 'Bài tập về nhà | Cổng Học Viên',
  payment: 'Học phí & Thanh toán | Cổng Học Viên',
  profile: 'Hồ sơ cá nhân | Cổng Học Viên',
};

export const parsePortalTabFromUrl = (): PortalTabType => {
  if (typeof window === 'undefined') return 'home';

  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get('tab')?.toLowerCase();
  if (tabParam) {
    if (['booking', 'bookings', 'dat-lich'].includes(tabParam)) return 'booking';
    if (['history', 'classes', 'sessions', 'lich-su'].includes(tabParam)) return 'history';
    if (['homework', 'assignments', 'bai-tap'].includes(tabParam)) return 'homework';
    if (['payment', 'payments', 'tuition', 'thanh-toan', 'hoc-phi'].includes(tabParam)) return 'payment';
    if (['profile', 'account', 'ho-so'].includes(tabParam)) return 'profile';
    if (['home', 'dashboard', 'trang-chu'].includes(tabParam)) return 'home';
  }

  const pathParts = window.location.pathname.split('/').filter(Boolean);
  if (pathParts.length >= 4) {
    const subSegment = pathParts[3].toLowerCase();
    if (['booking', 'bookings', 'dat-lich'].includes(subSegment)) return 'booking';
    if (['history', 'classes', 'sessions', 'lich-su'].includes(subSegment)) return 'history';
    if (['homework', 'assignments', 'bai-tap'].includes(subSegment)) return 'homework';
    if (['payment', 'payments', 'tuition', 'thanh-toan', 'hoc-phi'].includes(subSegment)) return 'payment';
    if (['profile', 'account', 'ho-so'].includes(subSegment)) return 'profile';
    if (['home', 'dashboard', 'trang-chu'].includes(subSegment)) return 'home';
  }

  return 'home';
};

export const getPortalWeekStart = (d: Date): string => {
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

export const getVietQrBankId = (id: string): string => {
  const mapping: Record<string, string> = {
    mbbank: 'MB',
    tcb: 'TCB',
    vcb: 'VCB',
    bidv: 'BIDV',
    vtb: 'ICB',
    acb: 'ACB',
    tpb: 'TPB',
    vpb: 'VPB',
    shb: 'SHB',
    stb: 'STB',
    vba: 'VBA',
    vib: 'VIB',
    hdb: 'HDB',
    msb: 'MSB',
    ocb: 'OCB',
  };
  return mapping[id.toLowerCase()] || id.toUpperCase();
};

export const buildStudentTransferNote = (
  paymentSettings: PaymentSettings | null,
  student: Student | null,
  studentFullName: string,
  suffix?: string
): string => {
  if (!paymentSettings || !student) return '';
  const template = paymentSettings.transferNoteTemplate || 'TTHocphi [Tên học sinh]';
  let base = template
    .replace(/\[Tên học sinh\]/g, studentFullName)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .toUpperCase();
  if (suffix) {
    base += ` ${suffix}`;
  }
  return base;
};

export const sanitizeForFirestore = (data: any): any => {
  if (data === undefined) return null;
  if (data === null || typeof data !== 'object') return data;
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForFirestore(item)).filter((item) => item !== undefined);
  }
  const sanitized: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      sanitized[key] = sanitizeForFirestore(value);
    }
  }
  return sanitized;
};
