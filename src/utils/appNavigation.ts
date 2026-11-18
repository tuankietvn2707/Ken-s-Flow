export const TAB_ROUTES: Record<string, string> = {
  dashboard: '/',
  students: '/students',
  classes: '/classes',
  homework: '/homework',
  booking: '/booking',
  finances: '/finances',
  salary: '/salary',
};

export const ROUTE_TO_TAB: Record<string, string> = {
  '/': 'dashboard',
  '/dashboard': 'dashboard',
  '/students': 'students',
  '/classes': 'classes',
  '/classes-services': 'classes',
  '/homework': 'homework',
  '/booking': 'booking',
  '/bookings': 'booking',
  '/finances': 'finances',
  '/finance': 'finances',
  '/salary': 'salary',
};

export const TAB_TITLES: Record<string, string> = {
  dashboard: 'TutorFlow - Modern Tutoring Management',
  students: 'Học viên | TutorFlow',
  classes: 'Lớp học & Dịch vụ | TutorFlow',
  homework: 'Bài tập về nhà | TutorFlow',
  booking: 'Lịch đặt hẹn | TutorFlow',
  finances: 'Quản lý tài chính | TutorFlow',
  salary: 'Bảng lương | TutorFlow',
};

export const TAB_ORDER = [
  'dashboard',
  'students',
  'classes',
  'homework',
  'booking',
  'finances',
  'salary',
];

export const getTabFromPathname = (pathname: string): string => {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  return ROUTE_TO_TAB[cleanPath] || 'dashboard';
};
