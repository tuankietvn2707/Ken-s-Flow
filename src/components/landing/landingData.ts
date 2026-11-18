export interface StoryChapter {
  id: number;
  index: string;
  kicker: string;
  title: string;
  highlight: string;
  description: string;
  metricValue: string;
  metricLabel: string;
  gradientText: string;
  accentBg: string;
  badgeGradient: string;
  glowColor: string;
}

export interface DemoStudent {
  id: number;
  name: string;
  grade: string;
  status: string;
  streak: number;
  initials: string;
  color: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 0,
    index: '01',
    kicker: 'Điểm danh 1 chạm & Chuỗi chuyên cần',
    title: 'Chốt sĩ số nhẹ tựa một chạm. Nuôi dưỡng cảm hứng học tập mỗi ngày.',
    highlight: 'Chuỗi Streak tự động',
    description:
      'Không còn sổ giấy hay bảng tính khô khan. Mỗi lần chạm tự động ghi nhận trạng thái Có mặt, Nghỉ phép hoặc Vắng mặt, đồng thời thắp sáng chuỗi ngày đi học liên tiếp (Streak) tạo động lực cho học sinh.',
    metricValue: '1.2 giây',
    metricLabel: 'Hoàn tất điểm danh cả lớp 20 học sinh và đồng bộ tức thì',
    gradientText: 'from-emerald-600 via-teal-500 to-sky-500',
    accentBg: 'from-emerald-500/20 via-teal-400/15 to-sky-400/20',
    badgeGradient: 'from-emerald-500 to-teal-500',
    glowColor: 'rgba(16, 185, 129, 0.22)'
  },
  {
    id: 1,
    index: '02',
    kicker: 'Khảo thí & Bài tập tương tác',
    title: 'Giao bài tập về nhà và chấm điểm trắc nghiệm siêu tốc trong 0.18 giây.',
    highlight: 'Trả lời giải tức thì',
    description:
      'Học sinh mở Trang chủ là thấy ngay danh sách câu hỏi bài tập trực quan. Ngay khi nộp bài, hệ thống tự động chấm điểm, phân tích câu sai kèm lời giải chi tiết và đồng bộ thẳng về bảng tổng quan.',
    metricValue: '0.18 giây',
    metricLabel: 'Tốc độ chấm bài và hiển thị đáp án chi tiết sau khi nộp',
    gradientText: 'from-indigo-600 via-violet-600 to-fuchsia-500',
    accentBg: 'from-indigo-500/20 via-violet-500/15 to-fuchsia-400/20',
    badgeGradient: 'from-indigo-600 to-violet-600',
    glowColor: 'rgba(99, 102, 241, 0.24)'
  },
  {
    id: 2,
    index: '03',
    kicker: 'Đối soát tài chính VietQR Napas247',
    title: 'Tính học phí chuẩn xác từng buổi. Quét mã thanh toán trong 3 giây.',
    highlight: 'Tự động trừ buổi nghỉ phép',
    description:
      'Hệ thống tự động tổng hợp số buổi học thực tế trong kỳ, khấu trừ chính xác các buổi nghỉ có phép và khởi tạo mã VietQR chuẩn Napas247. Phụ huynh quét mã bằng mọi ứng dụng ngân hàng mà không cần nhập tay.',
    metricValue: '100%',
    metricLabel: 'Tự động điền chính xác số tiền và nội dung chuyển khoản',
    gradientText: 'from-sky-600 via-blue-600 to-indigo-600',
    accentBg: 'from-sky-500/20 via-blue-500/15 to-indigo-500/20',
    badgeGradient: 'from-sky-500 to-indigo-600',
    glowColor: 'rgba(14, 165, 233, 0.24)'
  },
  {
    id: 3,
    index: '04',
    kicker: 'Cổng Phụ huynh & Google Calendar 2 chiều',
    title: 'Kết nối phụ huynh minh bạch. Đồng bộ lịch dạy đa thiết bị 24/7.',
    highlight: 'Không cần cài đặt phức tạp',
    description:
      'Phụ huynh theo dõi lộ trình học tập, nhận xét từng buổi và lịch đóng học phí qua liên kết riêng biệt. Toàn bộ ca dạy được đồng bộ hai chiều với Google Calendar và nhắc lịch trước 30 phút.',
    metricValue: '24/7',
    metricLabel: 'Đồng bộ thời gian thực giữa Máy tính, iPad và Điện thoại',
    gradientText: 'from-amber-500 via-orange-500 to-rose-500',
    accentBg: 'from-amber-400/20 via-orange-400/15 to-rose-400/20',
    badgeGradient: 'from-amber-500 to-rose-500',
    glowColor: 'rgba(245, 158, 11, 0.22)'
  }
];

export const INITIAL_DEMO_ATTENDANCE: DemoStudent[] = [
  { id: 1, name: 'Nguyễn Minh An', grade: 'Lớp 12A1', status: 'present', streak: 14, initials: 'MA', color: 'from-indigo-500 to-sky-500' },
  { id: 2, name: 'Trần Gia Hân', grade: 'Lớp 12A1', status: 'present', streak: 11, initials: 'GH', color: 'from-emerald-500 to-teal-500' },
  { id: 3, name: 'Lê Hoàng Nam', grade: 'Lớp 12A2', status: 'excused', streak: 6, initials: 'HN', color: 'from-amber-500 to-orange-500' },
  { id: 4, name: 'Phạm Quỳnh Chi', grade: 'Lớp 12A1', status: 'present', streak: 19, initials: 'QC', color: 'from-violet-500 to-fuchsia-500' }
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: 'TutorFlow phù hợp cho gia sư dạy kèm cá nhân hay các lớp học quy mô lớn?',
    a: 'Hệ thống được thiết kế linh hoạt cho cả hai mô hình: từ gia sư dạy kèm 1-1, nhóm nhỏ 5-15 học sinh cho đến giáo viên vận hành nhiều lớp luyện thi chuyên sâu cùng lúc. Mọi dữ liệu điểm danh, bài tập và học phí đều tự động phân tách rõ ràng theo từng lớp.'
  },
  {
    q: 'Dữ liệu lớp học và bài tập có được đồng bộ tức thì giữa máy tính và điện thoại không?',
    a: 'Có. TutorFlow sử dụng kiến trúc đồng bộ đám mây thời gian thực kết hợp bộ nhớ đệm thông minh. Khi bạn giao bài tập trên máy tính hoặc học sinh nộp bài trên điện thoại, kết quả và danh sách câu hỏi được cập nhật ngay lập tức trên mọi thiết bị mà không cần tải lại trang.'
  },
  {
    q: 'Cơ chế tính học phí và tạo mã VietQR Napas247 hoạt động như thế nào?',
    a: 'Dựa trên lịch sử điểm danh thực tế của từng học sinh, hệ thống tự động nhân đơn giá buổi học, trừ các buổi nghỉ có phép (tùy chọn) và khởi tạo mã VietQR chuẩn Napas247. Khi phụ huynh quét mã bằng ứng dụng ngân hàng bất kỳ, số tiền và nội dung chuyển khoản được điền sẵn chính xác 100%.'
  },
  {
    q: 'Phụ huynh và học sinh làm bài tập có cần cài đặt ứng dụng hay tạo tài khoản phức tạp không?',
    a: 'Hoàn toàn không. Bạn chỉ cần gửi đường dẫn riêng hoặc mã học sinh. Học sinh có thể truy cập ngay trên trình duyệt để xem lịch học, làm bài tập trắc nghiệm tương tác và xem giải thích chi tiết sau khi nộp bài.'
  }
];

export const formatVND = (amount: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
