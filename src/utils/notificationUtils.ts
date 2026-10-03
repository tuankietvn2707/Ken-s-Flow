/**
 * Notification formatting and parser utilities for TutorFlow
 */

export function formatRelativeTime(dateInput: string | number | Date | null | undefined): string {
  if (!dateInput) return 'Vừa xong';
  
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'Mới đây';

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSec < 45) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  if (diffHours < 24) return `${diffHours} giờ trước`;
  if (diffDays === 1) {
    const hours = String(date.getHours()).padStart(2, '0');
    const mins = String(date.getMinutes()).padStart(2, '0');
    return `Hôm qua ${hours}:${mins}`;
  }
  if (diffDays < 7) return `${diffDays} ngày trước`;

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${mins} · ${day}/${month}/${year}`;
}

export interface ParsedStudentNotification {
  category: 'grade' | 'homework' | 'payment' | 'booking' | 'system';
  title: string;
  subtitle?: string;
  badgeText?: string;
  badgeColor?: string;
  highlightText?: string;
  comment?: string;
  grade?: string;
  dateStr?: string;
  classId?: string;
}

/**
 * Intelligently parse notification text for Student Portal
 */
export function parseStudentNotification(notif: any): ParsedStudentNotification {
  const msg = notif.message || '';
  const type = notif.type || '';
  const classId = notif.classId;

  // 1. Grade / Feedback notification:
  // e.g.: "Môn học ngày 29/9/2026 đã được phản hồi. Đánh giá: 54/54. Nhận xét: Em cố gắng luyện phát âm hơn nhé! Chúc em học tốt!"
  if (type === 'grade' || msg.includes('đã được phản hồi') || msg.includes('Đánh giá:')) {
    let dateStr = '';
    const dateMatch = msg.match(/ngày\s+([0-9\/\.\-]+)/i);
    if (dateMatch) dateStr = dateMatch[1];

    let grade = '';
    const gradeMatch = msg.match(/Đánh giá:\s*([^\.]+)/i);
    if (gradeMatch) grade = gradeMatch[1].trim();

    let comment = '';
    const commentMatch = msg.match(/Nhận xét:\s*([^\$]+)$/i);
    if (commentMatch) comment = commentMatch[1].trim();

    return {
      category: 'grade',
      title: 'Đánh giá buổi học',
      subtitle: dateStr ? `Buổi học ngày ${dateStr}` : 'Nhận xét từ giáo viên',
      badgeText: grade ? `⭐ ${grade}` : 'Đã nhận xét',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      comment: comment && comment !== 'Không có' ? comment : undefined,
      grade,
      dateStr,
      classId
    };
  }

  // 2. Homework assigned:
  // e.g.: 'Tuấn Kiệt vừa gửi bài tập cho bạn với tựa đề là: "UNIT 3 - GETTING STARTED"'
  if (type === 'homework' || type === 'homework_assigned' || msg.includes('gửi bài tập cho bạn') || msg.includes('giao bài tập')) {
    let topic = '';
    const topicMatch = msg.match(/"([^"]+)"/) || msg.match(/tựa đề là:\s*(.+)$/i);
    if (topicMatch) topic = topicMatch[1].trim();

    let teacherName = 'Giáo viên';
    const teacherMatch = msg.match(/^([^v]+)\s+vừa gửi bài tập/i);
    if (teacherMatch) teacherName = teacherMatch[1].trim();

    return {
      category: 'homework',
      title: 'Bài tập mới được giao',
      subtitle: `${teacherName} vừa gửi bài tập cho bạn`,
      badgeText: 'Bài tập',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
      highlightText: topic || notif.title || 'Chủ đề bài tập',
      classId
    };
  }

  // 3. Payment:
  if (type === 'payment' || msg.toLowerCase().includes('học phí') || msg.toLowerCase().includes('thanh toán')) {
    return {
      category: 'payment',
      title: notif.title || 'Thông báo học phí',
      subtitle: msg,
      badgeText: 'Học phí',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-200/80',
      classId
    };
  }

  // 4. Booking:
  if (type.startsWith('booking') || msg.toLowerCase().includes('lịch học') || msg.toLowerCase().includes('ca học')) {
    return {
      category: 'booking',
      title: notif.title || 'Thông tin lịch học',
      subtitle: msg,
      badgeText: 'Lịch học',
      badgeColor: 'bg-teal-50 text-teal-700 border-teal-200/80',
      classId
    };
  }

  // 5. Default
  return {
    category: 'system',
    title: notif.title || 'Thông báo từ hệ thống',
    subtitle: msg,
    classId
  };
}

export interface ParsedTeacherNotification {
  category: 'homework_submit' | 'homework_draft' | 'payment' | 'booking' | 'expense' | 'schedule' | 'system';
  studentName?: string;
  topic?: string;
  amount?: number;
  title: string;
  badgeText?: string;
  badgeColor?: string;
  summaryText: string;
}

/**
 * Intelligently parse notification text for Teacher Dashboard
 */
export function parseTeacherNotification(notif: any): ParsedTeacherNotification {
  const msg = notif.message || '';
  const type = notif.type || '';

  // 1. Homework submitted by student:
  // e.g.: "Trần Ngọc Kim Thư đã nộp bài tập cho chủ đề: ÔN TẬP UNIT 1 - PRESENT SIMPLE TENSE."
  if (type === 'homework_submit' || msg.includes('đã nộp bài tập')) {
    let studentName = notif.studentName || '';
    let topic = notif.topic || '';

    if (!studentName) {
      const match = msg.match(/^(.+?)\s+đã nộp bài tập/i);
      if (match) studentName = match[1].trim();
    }
    if (!topic) {
      const topicMatch = msg.match(/chủ đề:\s*([^\.]+)/i);
      if (topicMatch) topic = topicMatch[1].trim();
    }

    return {
      category: 'homework_submit',
      studentName: studentName || 'Học viên',
      topic: topic || 'Chủ đề bài tập',
      title: studentName || 'Học viên nộp bài',
      badgeText: 'Đã nộp bài',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      summaryText: topic ? `Chủ đề: ${topic}` : 'Đã hoàn thành bài tập được giao.'
    };
  }

  // 2. Homework draft saved:
  if (type === 'homework_draft' || msg.includes('lưu nháp')) {
    let studentName = notif.studentName || '';
    let topic = notif.topic || '';
    if (!studentName) {
      const match = msg.match(/^(.+?)\s+lưu nháp/i);
      if (match) studentName = match[1].trim();
    }
    return {
      category: 'homework_draft',
      studentName: studentName || 'Học viên',
      topic: topic || 'Chủ đề',
      title: studentName || 'Lưu nháp',
      badgeText: 'Đang làm',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200/80',
      summaryText: topic ? `Đang lưu nháp chủ đề: ${topic}` : 'Học viên đang làm bài tập dở dang.'
    };
  }

  // 3. Payment reported:
  if (type === 'payment' || msg.includes('báo học phí') || msg.includes('học phí')) {
    const studentName = notif.studentName || 'Học viên';
    const amount = notif.amount;
    const formattedAmount = amount 
      ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
      : null;

    return {
      category: 'payment',
      studentName,
      amount,
      title: `${studentName} báo học phí`,
      badgeText: 'Thanh toán',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-200/80',
      summaryText: formattedAmount 
        ? `Đã báo chuyển khoản số tiền: ${formattedAmount}` 
        : (msg || 'Đã gửi thông báo hoàn tất học phí.')
    };
  }

  // 4. Booking Ca học:
  if (type === 'booking_add') {
    return {
      category: 'booking',
      title: notif.studentName || 'Học viên',
      badgeText: 'Đăng ký ca',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      summaryText: msg || 'Đã đăng ký ca học mới.'
    };
  }
  if (type === 'booking_cancel') {
    return {
      category: 'booking',
      title: notif.studentName || 'Học viên',
      badgeText: 'Hủy ca',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-200/80',
      summaryText: msg || 'Đã hủy đăng ký ca học.'
    };
  }
  if (type === 'booking_change') {
    return {
      category: 'booking',
      title: notif.studentName || 'Học viên',
      badgeText: 'Đổi ca',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
      summaryText: msg || 'Đã thay đổi lịch ca học.'
    };
  }

  // 5. Expense reminder:
  if (type === 'expense_reminder' || msg.toLowerCase().includes('chi tiêu')) {
    return {
      category: 'expense',
      title: 'Nhắc nhở tài chính',
      badgeText: 'Chi tiêu',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200/80',
      summaryText: msg || 'Đã đến giờ ghi nhận và cân đối các khoản chi tiêu trong ngày!'
    };
  }

  // Default:
  return {
    category: 'system',
    title: notif.title || 'Thông báo mới',
    summaryText: msg || 'Bạn có thông báo mới từ hệ thống.'
  };
}
