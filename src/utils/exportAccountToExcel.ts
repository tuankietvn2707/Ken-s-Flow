import * as XLSX from 'xlsx';
import { Student, ClassSession, StudentGroup, Transaction, FinanceHistoryRecord, SalarySlip, Goal } from '../types';

export interface ExportAccountDataParams {
  user?: { email?: string | null; displayName?: string | null; uid?: string } | null;
  students: Student[];
  classes: ClassSession[];
  groups?: StudentGroup[];
  transactions?: Transaction[];
  financeHistory?: FinanceHistoryRecord[];
  salarySlips?: SalarySlip[];
  goals?: Goal[];
  initialBalance?: { cash: number; banking: number };
  appVersion?: string;
}

export function exportAccountDataToExcel(params: ExportAccountDataParams): void {
  const {
    user,
    students = [],
    classes = [],
    groups = [],
    transactions = [],
    financeHistory = [],
    salarySlips = [],
    goals = [],
    initialBalance = { cash: 0, banking: 0 },
    appVersion = 'v1.32.7'
  } = params;

  const now = new Date();
  const exportTimeString = now.toLocaleString('vi-VN');
  const dateSuffix = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;

  const studentMap = new Map<string, Student>();
  students.forEach(s => studentMap.set(s.id, s));

  const groupMap = new Map<string, StudentGroup>();
  groups.forEach(g => groupMap.set(g.id, g));

  // --- Calculate Key Metrics for Overview Sheet ---
  const activeStudentsCount = students.filter(s => s.status !== 'inactive').length;
  const clientCount = students.filter(s => s.role === 'client').length;
  
  const unpaidClasses = classes.filter(c => !c.isPaid && !c.isSupplementary);
  const paidClasses = classes.filter(c => c.isPaid && !c.isSupplementary);
  
  const totalUnpaidOwed = unpaidClasses.reduce((sum, c) => {
    if (c.type === 'exam_solve') return sum + (c.examPrice || 0);
    const std = studentMap.get(c.studentId);
    return sum + (std?.fee || 0) * (c.duration !== undefined ? Number(c.duration) : 1);
  }, 0);

  const totalPaidRevenue = financeHistory.reduce((sum, h) => sum + (h.amount || 0), 0);

  const totalIncomeTx = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + (t.amount || 0), 0);
  const totalExpenseTx = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  // --- Sheet 1: TỔNG QUAN TÀI KHOẢN ---
  const overviewRows = [
    ['TỔNG QUAN TÀI KHOẢN & SAO LƯU HỆ THỐNG TUTORFLOW'],
    ['Thời điểm xuất file:', exportTimeString],
    ['Tài khoản người dùng:', user?.email || 'Chưa cập nhật'],
    ['Tên hiển thị:', user?.displayName || user?.email?.split('@')[0] || 'Gia sư TutorFlow'],
    ['Mã tài khoản (UID):', user?.uid || ''],
    ['Phiên bản ứng dụng:', appVersion],
    [],
    ['CHỈ SỐ THỐNG KÊ QUAN TRỌNG', 'SỐ LƯỢNG / GIÁ TRỊ', 'ĐƠN VỊ TÍNH'],
    ['Tổng số học viên & khách hàng', students.length, 'người'],
    ['- Học viên đang học hoạt động', activeStudentsCount, 'học viên'],
    ['- Khách dịch vụ giải đề', clientCount, 'khách hàng'],
    ['Tổng số nhóm học viên', groups.length, 'nhóm'],
    ['Tổng số buổi học đã ghi nhận', classes.length, 'buổi'],
    ['- Số buổi chưa thu học phí', unpaidClasses.length, 'buổi'],
    ['- Tổng số tiền công nợ chưa thu', totalUnpaidOwed, 'VND'],
    ['- Tổng học phí đã thanh toán (Lịch sử)', totalPaidRevenue, 'VND'],
    ['Số dư ban đầu (Tiền mặt)', initialBalance.cash || 0, 'VND'],
    ['Số dư ban đầu (Tài khoản ngân hàng)', initialBalance.banking || 0, 'VND'],
    ['Tổng thu sổ quỹ (Cá nhân)', totalIncomeTx, 'VND'],
    ['Tổng chi sổ quỹ (Cá nhân)', totalExpenseTx, 'VND'],
    ['Số phiếu lương đã lưu', salarySlips.length, 'phiếu'],
    ['Mục tiêu tài chính đang theo dõi', goals.length, 'mục tiêu'],
    [],
    ['Ghi chú bảo mật:', 'File này chứa toàn bộ dữ liệu quản lý học viên, lịch học và tài chính cá nhân của bạn. Vui lòng bảo quản cẩn thận để bảo mật thông tin.']
  ];
  const wsOverview = XLSX.utils.aoa_to_sheet(overviewRows);
  wsOverview['!cols'] = [{ wch: 35 }, { wch: 40 }, { wch: 20 }];

  // --- Sheet 2: DANH SÁCH HỌC VIÊN & KHÁCH HÀNG ---
  const studentsHeader = [
    'STT',
    'Mã ID',
    'Họ và tên',
    'Phân loại',
    'Học phí/buổi (VND)',
    'Chu kỳ thu (buổi)',
    'Số điện thoại',
    'Email',
    'Năm sinh',
    'Giới tính',
    'Trình độ hiện tại',
    'Mục tiêu học tập',
    'Lịch học cố định',
    'Trạng thái',
    'Ghi chú'
  ];

  const studentsRows = students.map((s, idx) => [
    idx + 1,
    s.id,
    s.name,
    s.role === 'client' ? 'Khách giải đề' : 'Học viên 1-1',
    s.fee || 0,
    s.feeCycle || 8,
    s.phone || '',
    s.email || '',
    s.birthYear || '',
    s.gender || '',
    s.currentLevel || '',
    s.goal || '',
    s.schedule || s.fixedSchedule || '',
    s.status === 'inactive' ? 'Tạm ngưng' : 'Đang học',
    s.notes || ''
  ]);
  const wsStudents = XLSX.utils.aoa_to_sheet([studentsHeader, ...studentsRows]);
  wsStudents['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 24 },
    { wch: 16 },
    { wch: 18 },
    { wch: 16 },
    { wch: 15 },
    { wch: 25 },
    { wch: 10 },
    { wch: 10 },
    { wch: 18 },
    { wch: 25 },
    { wch: 25 },
    { wch: 14 },
    { wch: 30 }
  ];

  // --- Sheet 3: NHẬT KÝ BUỔI HỌC & DỊCH VỤ ---
  const classesHeader = [
    'STT',
    'Mã buổi học',
    'Ngày học',
    'Giờ học',
    'Học viên',
    'Nhóm học viên',
    'Loại',
    'Chủ đề / Nội dung bài học',
    'Thời lượng (ca/buổi)',
    'Học phí / Doanh thu (VND)',
    'Trạng thái thu phí',
    'Điểm mạnh',
    'Điểm yếu',
    'Lỗi sai cần lưu ý',
    'Hướng khắc phục',
    'Chuẩn bị bài sau',
    'Bài tập về nhà',
    'Mã nhóm buổi học (GroupSessionId)'
  ];

  const classesRows = classes.map((c, idx) => {
    const std = studentMap.get(c.studentId);
    const studentName = std?.name || 'Không xác định';
    const groupName = c.groupName || (c.groupId ? groupMap.get(c.groupId)?.name : '') || '';
    
    let price = 0;
    if (c.type === 'exam_solve') {
      price = c.examPrice || 0;
    } else {
      price = (std?.fee || 0) * (c.duration !== undefined ? Number(c.duration) : 1);
    }

    return [
      idx + 1,
      c.id,
      c.date,
      c.time || '',
      studentName,
      groupName,
      c.type === 'exam_solve' ? 'Giải đề' : (c.isSupplementary ? 'Bài tập giao riêng' : 'Buổi học'),
      c.topic || '',
      c.duration !== undefined ? c.duration : 1,
      price,
      c.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán',
      c.strengths || '',
      c.weaknesses || '',
      c.mistakes || '',
      c.remedies || '',
      c.nextLessonPrep || '',
      c.homework || (c.homeworkFile ? `File: ${c.homeworkFile.name}` : (c.homeworkQuiz?.length ? `Quiz: ${c.homeworkQuiz.length} câu` : '')),
      c.groupSessionId || ''
    ];
  });
  const wsClasses = XLSX.utils.aoa_to_sheet([classesHeader, ...classesRows]);
  wsClasses['!cols'] = [
    { wch: 6 },
    { wch: 30 },
    { wch: 12 },
    { wch: 10 },
    { wch: 24 },
    { wch: 20 },
    { wch: 14 },
    { wch: 30 },
    { wch: 14 },
    { wch: 18 },
    { wch: 16 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 25 },
    { wch: 25 }
  ];

  // --- Sheet 4: NHÓM HỌC VIÊN ---
  const groupsHeader = [
    'STT',
    'Mã nhóm',
    'Tên nhóm',
    'Số lượng thành viên',
    'Danh sách thành viên',
    'Tổng học phí 1 buổi (VND)',
    'Ghi chú'
  ];

  const groupsRows = groups.map((g, idx) => {
    const memberNames = (g.studentIds || [])
      .map(id => studentMap.get(id)?.name)
      .filter(Boolean)
      .join(', ');

    const totalFee = (g.studentIds || []).reduce((sum, id) => {
      return sum + (studentMap.get(id)?.fee || 0);
    }, 0);

    return [
      idx + 1,
      g.id,
      g.name,
      g.studentIds ? g.studentIds.length : 0,
      memberNames,
      totalFee,
      g.notes || ''
    ];
  });
  const wsGroups = XLSX.utils.aoa_to_sheet([groupsHeader, ...groupsRows]);
  wsGroups['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 24 },
    { wch: 15 },
    { wch: 40 },
    { wch: 22 },
    { wch: 30 }
  ];

  // --- Sheet 5: LỊCH SỬ THU HỌC PHÍ ---
  const historyHeader = [
    'STT',
    'Mã đợt thu',
    'Thời gian thanh toán',
    'Học viên',
    'Số buổi thanh toán',
    'Tổng tiền thu (VND)',
    'Danh sách mã buổi học'
  ];

  const historyRows = financeHistory.map((h, idx) => [
    idx + 1,
    h.id,
    h.timestamp ? new Date(h.timestamp).toLocaleString('vi-VN') : '',
    h.studentName || studentMap.get(h.studentId)?.name || 'Không xác định',
    h.unpaidSessions || (h.classIds ? h.classIds.length : 0),
    h.amount || 0,
    (h.classIds || []).join(', ')
  ]);
  const wsHistory = XLSX.utils.aoa_to_sheet([historyHeader, ...historyRows]);
  wsHistory['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 22 },
    { wch: 24 },
    { wch: 16 },
    { wch: 18 },
    { wch: 45 }
  ];

  // --- Sheet 6: SỔ THU CHI CÁ NHÂN ---
  const txHeader = [
    'STT',
    'Mã giao dịch',
    'Ngày giao dịch',
    'Phân loại',
    'Danh mục',
    'Số tiền (VND)',
    'Phương thức',
    'Diễn giải / Ghi chú'
  ];

  const txRows = transactions.map((t, idx) => [
    idx + 1,
    t.id,
    t.date,
    t.type === 'income' ? 'Thu nhập (+)' : 'Chi tiêu (-)',
    t.category || '',
    t.amount || 0,
    t.source === 'banking' ? 'Chuyển khoản ngân hàng' : 'Tiền mặt',
    t.description || ''
  ]);
  const wsTx = XLSX.utils.aoa_to_sheet([txHeader, ...txRows]);
  wsTx['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 14 },
    { wch: 16 },
    { wch: 20 },
    { wch: 18 },
    { wch: 22 },
    { wch: 35 }
  ];

  // --- Sheet 7: BẢNG LƯƠNG GIA SƯ ---
  const salaryHeader = [
    'STT',
    'Mã phiếu lương',
    'Kỳ lương (Tháng)',
    'Ngày nhận',
    'Nơi chi trả / Trung tâm',
    'Hình thức',
    'Lương cơ bản (VND)',
    'Phụ cấp (VND)',
    'Thưởng (VND)',
    'Ghi chú thưởng',
    'Khấu trừ (BHXH+BHYT+Thuế)',
    'Thực lĩnh (VND)',
    'Trạng thái',
    'Ghi chú'
  ];

  const salaryRows = salarySlips.map((s, idx) => {
    const totalAllowances = (s.allowances || []).reduce((sum, a) => sum + (a.amount || 0), 0);
    const totalDeductions = (s.bhxh || 0) + (s.bhyt || 0) + (s.bhtn || 0) + (s.incomeTax || 0) + 
      ((s.otherDeductions || []).reduce((sum, d) => sum + (d.amount || 0), 0));
    const netSalary = (s.baseSalary || 0) + totalAllowances + (s.bonus || 0) - totalDeductions;

    return [
      idx + 1,
      s.id,
      s.month,
      s.receivedDate || '',
      s.companyName || '',
      s.paymentMethod === 'banking' ? 'Chuyển khoản' : 'Tiền mặt',
      s.baseSalary || 0,
      totalAllowances,
      s.bonus || 0,
      s.bonusNote || '',
      totalDeductions,
      netSalary,
      s.status === 'received' ? 'Đã nhận' : 'Đang chờ',
      s.notes || ''
    ];
  });
  const wsSalary = XLSX.utils.aoa_to_sheet([salaryHeader, ...salaryRows]);
  wsSalary['!cols'] = [
    { wch: 6 },
    { wch: 25 },
    { wch: 14 },
    { wch: 14 },
    { wch: 24 },
    { wch: 15 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 22 },
    { wch: 18 },
    { wch: 14 },
    { wch: 25 }
  ];

  // --- Sheet 8: MỤC TIÊU TÀI CHÍNH ---
  const goalsHeader = [
    'STT',
    'Mã mục tiêu',
    'Tên mục tiêu',
    'Số tiền mục tiêu (VND)',
    'Đã tích lũy (VND)',
    'Tiến độ (%)',
    'Hạn chót',
    'Trạng thái'
  ];

  const goalsRows = goals.map((g, idx) => {
    const progress = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
    return [
      idx + 1,
      g.id,
      g.name,
      g.targetAmount || 0,
      g.currentAmount || 0,
      `${progress}%`,
      g.deadline || '',
      progress >= 100 ? 'Đã hoàn thành' : 'Đang thực hiện'
    ];
  });
  const wsGoals = XLSX.utils.aoa_to_sheet([goalsHeader, ...goalsRows]);
  wsGoals['!cols'] = [
    { wch: 6 },
    { wch: 25 },
    { wch: 30 },
    { wch: 20 },
    { wch: 20 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 }
  ];

  // --- Sheet 9: NGÂN HÀNG CÂU HỎI & BÀI TẬP (Quiz Questions from classes) ---
  const quizRows: any[][] = [];
  classes.forEach(c => {
    if (c.homeworkQuiz && Array.isArray(c.homeworkQuiz)) {
      c.homeworkQuiz.forEach((q, qIdx) => {
        const std = studentMap.get(c.studentId);
        quizRows.push([
          quizRows.length + 1,
          q.id || `q_${c.id}_${qIdx}`,
          c.date,
          std?.name || '',
          c.topic || '',
          q.type || 'multiple-choice',
          q.questionText || '',
          Array.isArray(q.options) ? q.options.join(' | ') : '',
          q.type === 'multiple-choice' && q.options && q.correctOptionIndex !== undefined ? q.options[q.correctOptionIndex] : (q.correctText || (q.clozeAnswers ? q.clozeAnswers.join(', ') : '')),
          q.explanation || ''
        ]);
      });
    }
  });

  const quizHeader = [
    'STT',
    'Mã câu hỏi',
    'Ngày buổi học',
    'Học viên',
    'Chủ đề bài học',
    'Dạng câu hỏi',
    'Nội dung câu hỏi',
    'Các đáp án lựa chọn',
    'Đáp án đúng',
    'Giải thích chi tiết'
  ];
  const wsQuiz = XLSX.utils.aoa_to_sheet([quizHeader, ...quizRows]);
  wsQuiz['!cols'] = [
    { wch: 6 },
    { wch: 25 },
    { wch: 14 },
    { wch: 20 },
    { wch: 25 },
    { wch: 16 },
    { wch: 45 },
    { wch: 35 },
    { wch: 25 },
    { wch: 35 }
  ];

  // --- Construct Workbook ---
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsOverview, '1. Tổng quan tài khoản');
  XLSX.utils.book_append_sheet(wb, wsStudents, '2. Học viên & Khách hàng');
  XLSX.utils.book_append_sheet(wb, wsClasses, '3. Nhật ký buổi học');
  XLSX.utils.book_append_sheet(wb, wsGroups, '4. Nhóm học viên');
  XLSX.utils.book_append_sheet(wb, wsHistory, '5. Lịch sử thu học phí');
  XLSX.utils.book_append_sheet(wb, wsTx, '6. Thu chi cá nhân');
  XLSX.utils.book_append_sheet(wb, wsSalary, '7. Bảng lương');
  XLSX.utils.book_append_sheet(wb, wsGoals, '8. Mục tiêu tài chính');
  if (quizRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, wsQuiz, '9. Bài tập & Quiz');
  }

  // --- File Download ---
  const safeName = (user?.displayName || user?.email?.split('@')[0] || 'TutorFlow')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');

  const fileName = `TutorFlow_Backup_${safeName}_${dateSuffix}.xlsx`;

  XLSX.writeFile(wb, fileName);
}
