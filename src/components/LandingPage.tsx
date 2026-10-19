import React, { useState, useRef } from 'react';
import {
  ArrowRight, Users, CheckSquare, DollarSign, Calendar,
  QrCode, Smartphone, Menu, X, GraduationCap, CheckCircle2,
  Zap, TrendingUp, ChevronDown, Flame, ChevronRight, Check,
  Sparkles, Award, Layers, ShieldCheck, BarChart3
} from 'lucide-react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useMotionValueEvent
} from 'motion/react';
import {
  getSavedStudentPortalSession,
  parseStudentPortalFromUrlOrText,
  syncStudentPortalPwaState
} from '../utils/studentPortalPwa';

interface LandingPageProps {
  onStartLogin: () => void;
}

const STORY_CHAPTERS = [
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

export default function LandingPage({ onStartLogin }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedPortal] = useState(() => getSavedStudentPortalSession());
  const [showStudentLinkModal, setShowStudentLinkModal] = useState(false);
  const [studentLinkInput, setStudentLinkInput] = useState('');
  const [studentLinkError, setStudentLinkError] = useState('');
  const [isStandaloneMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (window.navigator as any).standalone === true
    );
  });

  const handleOpenSavedPortal = () => {
    if (!savedPortal) return;
    syncStudentPortalPwaState(savedPortal.tutorId, savedPortal.studentId, savedPortal.studentName);
    window.location.href = `/shared/${savedPortal.tutorId}/${savedPortal.studentId}`;
  };

  const handleBindStudentLink = (e: React.FormEvent) => {
    e.preventDefault();
    setStudentLinkError('');
    const parsed = parseStudentPortalFromUrlOrText(studentLinkInput);
    if (!parsed) {
      setStudentLinkError('Đường dẫn chưa hợp lệ. Hãy dán đúng đường link Cổng Học Viên do Giáo viên gửi (ví dụ: https://.../shared/.../...).');
      return;
    }
    syncStudentPortalPwaState(parsed.tutorId, parsed.studentId);
    window.location.href = `/shared/${parsed.tutorId}/${parsed.studentId}`;
  };

  // Hero 3D Interactive Mode
  const [heroScreenMode, setHeroScreenMode] = useState<'overview' | 'quiz' | 'vietqr'>('overview');

  // Interactive 3D Mouse Tilt for Hero Hardware Stage
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const tiltX = useSpring(useTransform(mouseY, [-0.5, 0.5], [9, -9]), { stiffness: 150, damping: 22 });
  const tiltY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-12, 12]), { stiffness: 150, damping: 22 });
  const floatParallaxX = useSpring(useTransform(mouseX, [-0.5, 0.5], [-18, 18]), { stiffness: 120, damping: 20 });
  const floatParallaxY = useSpring(useTransform(mouseY, [-0.5, 0.5], [-14, 14]), { stiffness: 120, damping: 20 });

  const rafMouseRef = useRef<number | null>(null);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (rafMouseRef.current !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;
    rafMouseRef.current = requestAnimationFrame(() => {
      const xPos = (clientX - rect.left) / rect.width - 0.5;
      const yPos = (clientY - rect.top) / rect.height - 0.5;
      mouseX.set(xPos);
      mouseY.set(yPos);
      rafMouseRef.current = null;
    });
  };

  const handleHeroMouseLeave = () => {
    if (rafMouseRef.current !== null) {
      cancelAnimationFrame(rafMouseRef.current);
      rafMouseRef.current = null;
    }
    mouseX.set(0);
    mouseY.set(0);
  };

  // Sticky Apple Scrollytelling state
  const storyContainerRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState<number>(0);

  // Interactive Sandbox state
  const [activeSandboxTab, setActiveSandboxTab] = useState<number>(0);
  const [demoAttendance, setDemoAttendance] = useState([
    { id: 1, name: 'Nguyễn Minh An', grade: 'Lớp 12A1', status: 'present', streak: 14, initials: 'MA', color: 'from-indigo-500 to-sky-500' },
    { id: 2, name: 'Trần Gia Hân', grade: 'Lớp 12A1', status: 'present', streak: 11, initials: 'GH', color: 'from-emerald-500 to-teal-500' },
    { id: 3, name: 'Lê Hoàng Nam', grade: 'Lớp 12A2', status: 'excused', streak: 6, initials: 'HN', color: 'from-amber-500 to-orange-500' },
    { id: 4, name: 'Phạm Quỳnh Chi', grade: 'Lớp 12A1', status: 'present', streak: 19, initials: 'QC', color: 'from-violet-500 to-fuchsia-500' }
  ]);
  const [selectedAnswer, setSelectedAnswer] = useState<number>(0);
  const [deductExcusedInDemo, setDeductExcusedInDemo] = useState<boolean>(true);
  const [selectedBank, setSelectedBank] = useState<'VCB' | 'TCB' | 'MB' | 'ACB'>('VCB');
  const [comparisonMode, setComparisonMode] = useState<'after' | 'before'>('after');

  // ROI Calculator state
  const [studentCount, setStudentCount] = useState<number>(30);
  const [tuitionPerStudent, setTuitionPerStudent] = useState<number>(1500000);
  const [classesPerWeek, setClassesPerWeek] = useState<number>(6);

  // FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Global page scroll progress
  const { scrollYProgress: pageScrollProgress } = useScroll();
  const smoothPageProgress = useSpring(pageScrollProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  // Hero 3D scroll unfolding
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });
  const smoothHeroScroll = useSpring(heroScrollProgress, { stiffness: 90, damping: 24 });
  const scrollRotateX = useTransform(smoothHeroScroll, [0, 0.45, 1], [16, 0, -8]);
  const heroScale = useTransform(smoothHeroScroll, [0, 0.45, 1], [0.94, 1.01, 0.96]);
  const heroTranslateY = useTransform(smoothHeroScroll, [0, 0.5, 1], [24, 0, -35]);
  const heroGlareX = useTransform(smoothHeroScroll, [0, 0.65], ['-30%', '130%']);

  // Apple Sticky Scrollytelling progress
  const { scrollYProgress: storyScrollProgress } = useScroll({
    target: storyContainerRef,
    offset: ['start start', 'end end']
  });

  useMotionValueEvent(storyScrollProgress, 'change', (latest) => {
    if (latest < 0.25) {
      if (activeChapter !== 0) setActiveChapter(0);
    } else if (latest < 0.5) {
      if (activeChapter !== 1) setActiveChapter(1);
    } else if (latest < 0.75) {
      if (activeChapter !== 2) setActiveChapter(2);
    } else {
      if (activeChapter !== 3) setActiveChapter(3);
    }
  });

  const jumpToChapter = (chapterIndex: number) => {
    setActiveChapter(chapterIndex);
    if (!storyContainerRef.current) return;
    const rect = storyContainerRef.current.getBoundingClientRect();
    const absoluteTop = window.scrollY + rect.top;
    const scrollableDistance = storyContainerRef.current.offsetHeight - window.innerHeight;
    const targetScroll = absoluteTop + (scrollableDistance * (chapterIndex + 0.12)) / 4;
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  const formatVND = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const savedHours = Math.round(studentCount * 0.85 + classesPerWeek * 2.8);
  const monthlyRevenue = studentCount * tuitionPerStudent;
  const demoFinalTuition = deductExcusedInDemo ? 1650000 : 1800000;

  const toggleAttendanceStatus = (id: number) => {
    setDemoAttendance((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextStatus =
            item.status === 'present' ? 'absent' : item.status === 'absent' ? 'excused' : 'present';
          const nextStreak =
            nextStatus === 'present' ? item.streak + 1 : Math.max(0, item.streak - 1);
          return { ...item, status: nextStatus, streak: nextStreak };
        }
        return item;
      })
    );
  };

  const currentStory = STORY_CHAPTERS[activeChapter];

  const faqs = [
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

  return (
    <div
      style={{ overflowX: 'clip' }}
      className="min-h-screen bg-[#F6F9FF] text-indigo-950 font-sans selection:bg-indigo-600 selection:text-white flex flex-col justify-between relative"
    >
      {/* Top Rainbow Aurora Scroll Progress Line */}
      <motion.div
        style={{ scaleX: smoothPageProgress }}
        className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500 origin-left z-[60]"
      />

      {/* Zero-CPU Static Radial Aurora Background Mesh (No continuous blur repainting) */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 12% 14%, rgba(56, 189, 248, 0.18), transparent 42%), radial-gradient(circle at 88% 24%, rgba(168, 85, 247, 0.15), transparent 45%), radial-gradient(circle at 42% 85%, rgba(16, 185, 129, 0.14), transparent 42%)'
        }}
        className="pointer-events-none fixed inset-0 -z-10"
      />

      {/* Top Navigation Bar — Strict 3-Zone Contract with Crystal Glass */}
      <header className="sticky top-0 z-50 bg-white/75 backdrop-blur-2xl border-b border-indigo-100/80 px-6 py-3.5 shadow-[0_4px_30px_rgba(79,70,229,0.04)] transition-all">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#"
            className="text-xl font-black tracking-tight whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-indigo-600 rounded-xl"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-sky-500 to-teal-400 p-0.5 shadow-md shadow-indigo-500/20 flex items-center justify-center">
              <img src="/icon.svg" alt="TutorFlow" className="w-full h-full rounded-[10px] bg-white p-1 object-contain" />
            </div>
            <span className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-500 bg-clip-text text-transparent">
              TutorFlow
            </span>
          </a>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-indigo-900/70">
            <a
              href="#story"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-indigo-500"
            >
              Hành trình 3D
            </a>
            <a
              href="#bento"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-indigo-500"
            >
              Không gian Bento
            </a>
            <a
              href="#interactive"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-indigo-500"
            >
              Tương tác trực tiếp
            </a>
            <a
              href="#roi"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-indigo-500"
            >
              Đo lường hiệu suất
            </a>
            <a
              href="#faq"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-indigo-500"
            >
              Giải đáp
            </a>
          </nav>

          {/* Zone 3: Primary Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            {savedPortal ? (
              <button
                type="button"
                onClick={handleOpenSavedPortal}
                className="px-4 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Cổng Học Viên{savedPortal.studentName ? `: ${savedPortal.studentName}` : ''}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowStudentLinkModal(true)}
                className="hidden sm:flex px-4 py-2 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200/80 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 items-center gap-1.5 cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Cổng Học Viên</span>
              </button>
            )}
            <button
              onClick={onStartLogin}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500 text-white text-xs font-bold hover:shadow-lg hover:shadow-indigo-500/30 hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <span>Vào ứng dụng</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Mở menu điều hướng"
              className="md:hidden p-2 rounded-xl text-indigo-900 hover:bg-indigo-50 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Standalone / Saved Student Portal Quick Banner */}
        {(savedPortal || isStandaloneMode) && (
          <div className="max-w-[1200px] mx-auto mt-2.5 pt-2.5 border-t border-indigo-100/80 flex flex-wrap items-center justify-between gap-2 text-xs">
            {savedPortal ? (
              <>
                <div className="flex items-center gap-2 text-indigo-950 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    Phát hiện Cổng Học Viên đã lưu{savedPortal.studentName ? ` (${savedPortal.studentName})` : ''}.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleOpenSavedPortal}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span>Mở thẳng Trang chủ Học viên</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-indigo-950 font-bold">
                  <GraduationCap className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>Bạn là Học viên vừa mở từ Màn hình chính? Liên kết cổng cá nhân 1 lần để vào thẳng mỗi khi mở app.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStudentLinkModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span>Nhập liên kết Học viên</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="md:hidden max-w-[1200px] mx-auto pt-3 mt-3 border-t border-indigo-100 flex flex-col gap-1 pb-2"
            >
              {[
                { href: '#story', label: 'Hành trình 3D' },
                { href: '#bento', label: 'Không gian Bento' },
                { href: '#interactive', label: 'Tương tác trực tiếp' },
                { href: '#roi', label: 'Đo lường hiệu suất' },
                { href: '#faq', label: 'Giải đáp' }
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl text-sm font-bold text-indigo-900 hover:bg-indigo-50/80 whitespace-nowrap"
                >
                  {item.label}
                </a>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-grow">
        {/* =====================================================================
            SECTION 1: ETHEREAL 3D SPATIAL HERO & INTERACTIVE HOLOGRAPHIC STAGE
           ===================================================================== */}
        <section
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
          className="relative pt-14 pb-24 lg:pt-20 lg:pb-32 px-6 max-w-[1240px] mx-auto"
        >
          {/* Floating Ambient 3D Decorative Glass Orbs */}
          <motion.div
            aria-hidden="true"
            style={{ x: floatParallaxX, y: floatParallaxY }}
            className="hidden lg:flex pointer-events-none absolute top-12 left-6 w-16 h-16 rounded-2xl bg-gradient-to-br from-white/90 to-sky-100/70 backdrop-blur-xl border border-white shadow-[0_20px_50px_rgba(14,165,233,0.18)] items-center justify-center rotate-12"
          >
            <GraduationCap className="w-8 h-8 text-sky-500" />
          </motion.div>

          <div
            aria-hidden="true"
            className="hidden lg:flex pointer-events-none absolute top-24 right-8 w-16 h-16 rounded-2xl bg-gradient-to-br from-white/95 to-violet-100/80 border border-white shadow-[0_20px_50px_rgba(139,92,246,0.18)] items-center justify-center -rotate-6"
          >
            <Zap className="w-8 h-8 text-violet-500" />
          </div>

          {/* Centered Luminous Keynote Typography */}
          <div className="max-w-4xl mx-auto text-center space-y-6">
            {/* Unboxed Metadata Kicker */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold text-indigo-600/90 tracking-tight"
            >
              <span className="bg-gradient-to-r from-indigo-600 via-sky-500 to-teal-500 bg-clip-text text-transparent">
                Hệ điều hành dạy học thông minh
              </span>
              <span aria-hidden="true" className="text-indigo-300">·</span>
              <span className="text-sky-600">Đồng bộ đám mây thời gian thực</span>
              <span aria-hidden="true" className="text-indigo-300">·</span>
              <span className="text-violet-600 tabular-nums">Phiên bản v1.32.8</span>
            </motion.div>

            {/* Vivid Multi-Tone Gradient Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              style={{ textWrap: 'balance', fontSize: 'clamp(2.4rem, 5vw, 4.4rem)' }}
              className="font-black leading-[1.08] tracking-tight text-indigo-950"
            >
              Thăng hoa cảm hứng dạy học.{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 bg-clip-text text-transparent">
                Tự động hóa lớp học & tài chính
              </span>{' '}
              <span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-indigo-600 bg-clip-text text-transparent">
                tuyệt đẹp.
              </span>
            </motion.h1>

            {/* Airy Colorful Lead Copy */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="text-base sm:text-lg lg:text-xl text-indigo-900/75 font-medium leading-relaxed max-w-2xl mx-auto"
            >
              Trải nghiệm không gian quản trị 3D mượt mà: từ{' '}
              <span className="font-bold text-emerald-600">điểm danh 1 chạm</span>,{' '}
              <span className="font-bold text-indigo-600">chấm bài trắc nghiệm 0.18 giây</span> đến{' '}
              <span className="font-bold text-sky-600">khớp lệnh học phí VietQR Napas247</span>.
            </motion.p>

            {/* Luminous Gradient Primary CTA + Secondary Action */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <button
                onClick={onStartLogin}
                className="px-8 py-4 rounded-full bg-gradient-to-r from-indigo-600 via-sky-500 to-indigo-600 bg-[length:200%_100%] hover:bg-right text-white font-extrabold text-base shadow-[0_16px_40px_-8px_rgba(79,70,229,0.45)] hover:shadow-[0_20px_50px_-6px_rgba(14,165,233,0.55)] hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 active:scale-98"
              >
                <Sparkles className="w-5 h-5 text-amber-200" />
                <span>Khởi tạo lớp học miễn phí</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#story"
                className="px-7 py-4 rounded-full bg-white/85 backdrop-blur-xl border border-indigo-200/80 text-indigo-700 hover:text-indigo-950 hover:border-indigo-300 font-bold text-base shadow-sm transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span>Cuộn khám phá không gian 3D</span>
                <ChevronRight className="w-4 h-4 text-sky-500" />
              </a>
            </motion.div>
          </div>

          {/* ===============================================================
              3D MULTI-LAYER HOLOGRAPHIC STUDIO STAGE (preserve-3d + translateZ)
             =============================================================== */}
          <div className="mt-14 lg:mt-20 perspective-[2400px] relative">
            <motion.div
              style={{
                rotateX: scrollRotateX,
                rotateY: tiltY,
                scale: heroScale,
                y: heroTranslateY,
                transformStyle: 'preserve-3d'
              }}
              className="relative mx-auto max-w-5xl"
            >
              {/* LAYER -1 (translateZ -40px): Vivid Aurora Backlight Glow (Zero-blur radial gradient) */}
              <div
                aria-hidden="true"
                style={{
                  transform: 'translateZ(-40px)',
                  background:
                    'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.28) 0%, rgba(99, 102, 241, 0.22) 45%, transparent 72%)'
                }}
                className="absolute -inset-8 rounded-[48px] -z-10 pointer-events-none"
              />

              {/* LAYER 0 (translateZ 0px): Main Crystal Titanium Studio Frame */}
              <div
                style={{ transform: 'translateZ(0px)' }}
                className="relative rounded-[32px] bg-gradient-to-b from-white/95 to-indigo-50/90 backdrop-blur-2xl p-2.5 sm:p-4 shadow-[0_35px_90px_-15px_rgba(67,56,202,0.22),0_0_0_1px_rgba(255,255,255,0.9)_inset] border border-indigo-200/80 overflow-hidden"
              >
                {/* Dynamic Specular Light Sweep on Scroll */}
                <motion.div
                  aria-hidden="true"
                  style={{ left: heroGlareX }}
                  className="pointer-events-none absolute top-0 bottom-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent -skew-x-12 z-20"
                />

                {/* Crystal Top Bar inside 3D Monitor */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-indigo-50/90 via-sky-50/90 to-violet-50/90 rounded-t-[22px] border-b border-indigo-100">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-400 inline-block shadow-2xs" />
                    <span className="w-3 h-3 rounded-full bg-amber-400 inline-block shadow-2xs" />
                    <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block shadow-2xs" />
                    <span className="ml-2 text-xs font-extrabold bg-gradient-to-r from-indigo-700 to-sky-600 bg-clip-text text-transparent hidden sm:inline">
                      TutorFlow Vision 3D — Không gian điều hành trực quan
                    </span>
                  </div>

                  {/* Interactive 3D Screen Switcher */}
                  <div className="flex items-center gap-1 bg-white/90 p-1 rounded-xl border border-indigo-100 shadow-2xs">
                    {[
                      { id: 'overview', label: 'Tổng quan lớp học' },
                      { id: 'quiz', label: 'Chấm đề 0.18s' },
                      { id: 'vietqr', label: 'VietQR Napas247' }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setHeroScreenMode(tab.id as 'overview' | 'quiz' | 'vietqr')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          heroScreenMode === tab.id
                            ? 'bg-gradient-to-r from-indigo-600 to-sky-500 text-white shadow-xs'
                            : 'text-indigo-800/70 hover:text-indigo-950'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inner 3D Monitor Canvas */}
                <div className="bg-white/95 rounded-b-[22px] p-5 sm:p-8 text-left min-h-[390px] flex flex-col justify-between">
                  <AnimatePresence mode="wait">
                    {heroScreenMode === 'overview' && (
                      <motion.div
                        key="hero-overview"
                        initial={{ opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -12, scale: 0.98 }}
                        transition={{ duration: 0.22 }}
                        className="space-y-6"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-indigo-100/70">
                          <div>
                            <div className="text-xs font-bold text-sky-600">
                              Ca dạy Chiều Thứ Năm · Phòng A1 · Đã đồng bộ Cloud
                            </div>
                            <h2 className="text-xl sm:text-2xl font-black bg-gradient-to-r from-indigo-950 via-indigo-800 to-sky-700 bg-clip-text text-transparent mt-1">
                              Lớp Toán 12 Chuyên — Luyện đề Đại học Quốc gia
                            </h2>
                          </div>
                          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3.5 py-2 rounded-xl tabular-nums">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>Sĩ số: 18/18 học sinh có mặt</span>
                          </div>
                        </div>

                        {/* 3 Vivid Gradient Metric Cards */}
                        <div className="grid sm:grid-cols-3 gap-4">
                          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-teal-50/50 to-white border border-emerald-200/70 shadow-xs">
                            <div className="text-xs font-bold text-emerald-700">Chuyên cần & Chuỗi Streak</div>
                            <div className="text-3xl font-black bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mt-2 tabular-nums">
                              99.4%
                            </div>
                            <div className="text-xs text-emerald-800/80 font-medium mt-2">
                              Trung bình <strong className="tabular-nums">14 buổi</strong> đi học liên tiếp
                            </div>
                          </div>

                          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-violet-50/50 to-white border border-indigo-200/70 shadow-xs">
                            <div className="text-xs font-bold text-indigo-700">Bài tập về nhà đã chấm</div>
                            <div className="text-3xl font-black bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent mt-2 tabular-nums">
                              18 / 18
                            </div>
                            <div className="text-xs text-indigo-800/80 font-medium mt-2">
                              Điểm trung bình lớp: <strong className="tabular-nums">8.9 / 10</strong>
                            </div>
                          </div>

                          <div className="p-5 rounded-2xl bg-gradient-to-br from-sky-50/90 via-blue-50/50 to-white border border-sky-200/70 shadow-xs">
                            <div className="text-xs font-bold text-sky-700">Doanh thu học phí tháng 10</div>
                            <div className="text-3xl font-black bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-transparent mt-2 tabular-nums">
                              27.0M
                            </div>
                            <div className="text-xs text-sky-800/80 font-medium mt-2">
                              Tự động khớp mã <strong>VietQR Napas247</strong>
                            </div>
                          </div>
                        </div>

                        {/* Interactive Bottom Strip */}
                        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/80 via-sky-50/80 to-emerald-50/80 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <span className="font-semibold text-indigo-900">
                            Mọi câu hỏi bài tập và trạng thái điểm danh được đồng bộ thời gian thực sang Cổng Học sinh.
                          </span>
                          <button
                            type="button"
                            onClick={() => setHeroScreenMode('quiz')}
                            className="font-extrabold text-indigo-600 hover:text-sky-600 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>Thử chấm bài 0.18s</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {heroScreenMode === 'quiz' && (
                      <motion.div
                        key="hero-quiz"
                        initial={{ opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -12, scale: 0.98 }}
                        transition={{ duration: 0.22 }}
                        className="space-y-5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-indigo-100">
                          <div>
                            <div className="text-xs font-bold text-violet-600">
                              Trình làm bài tương tác · Hiển thị trực tiếp trên Trang chủ Học sinh
                            </div>
                            <h3 className="text-lg sm:text-xl font-black text-indigo-950 mt-0.5">
                              Chuyên đề: Hàm số Lũy thừa, Mũ và Logarit
                            </h3>
                          </div>
                          <div className="text-xs font-extrabold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl tabular-nums">
                            Chấm tự động: 0.18 giây · 10/10 Điểm
                          </div>
                        </div>

                        <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/60 via-white to-sky-50/60 border border-indigo-100 space-y-4">
                          <div className="text-sm font-extrabold text-indigo-950">
                            Câu 1. Tập xác định D của hàm số y = log₂(x - 3) là tập hợp nào sau đây?
                          </div>
                          <div className="grid sm:grid-cols-2 gap-3">
                            {[
                              { id: 0, text: 'A. D = (3; +∞)', isCorrect: true },
                              { id: 1, text: 'B. D = [3; +∞)', isCorrect: false },
                              { id: 2, text: 'C. D = (-∞; 3)', isCorrect: false },
                              { id: 3, text: 'D. D = ℝ \\ {3}', isCorrect: false }
                            ].map((opt) => (
                              <div
                                key={opt.id}
                                className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                                  opt.isCorrect
                                    ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-300 text-emerald-900 shadow-2xs'
                                    : 'bg-white border-indigo-100 text-indigo-900/70'
                                }`}
                              >
                                <span>{opt.text}</span>
                                {opt.isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                              </div>
                            ))}
                          </div>
                          <div className="text-xs text-indigo-900/80 font-medium pt-1">
                            <strong className="text-indigo-700">Giải thích chi tiết:</strong> Biểu thức dưới dấu logarit xác định khi và chỉ khi x - 3 &gt; 0 ⇔ x &gt; 3. Vậy tập xác định là D = (3; +∞).
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {heroScreenMode === 'vietqr' && (
                      <motion.div
                        key="hero-vietqr"
                        initial={{ opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -12, scale: 0.98 }}
                        transition={{ duration: 0.22 }}
                        className="space-y-5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-indigo-100">
                          <div>
                            <div className="text-xs font-bold text-sky-600">
                              Phiếu báo học phí điện tử · Tương thích hơn 50 ngân hàng
                            </div>
                            <h3 className="text-lg sm:text-xl font-black text-indigo-950 mt-0.5">
                              Học sinh: Nguyễn Minh An — Kỳ học phí Tháng 10
                            </h3>
                          </div>
                          <div className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl tabular-nums">
                            Đã tự động trừ 1 buổi nghỉ phép (-150.000đ)
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-12 gap-6 items-center bg-gradient-to-br from-sky-50/70 via-white to-indigo-50/70 p-5 rounded-2xl border border-sky-200/80">
                          <div className="sm:col-span-4 flex flex-col items-center">
                            <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 p-3 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
                              <QrCode className="w-24 h-24" />
                            </div>
                            <span className="text-[11px] font-bold text-indigo-700 mt-2">
                              Chuẩn VietQR Napas247
                            </span>
                          </div>
                          <div className="sm:col-span-8 space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-indigo-100">
                              <span className="text-indigo-900/60 font-medium">Số buổi đi học thực tế:</span>
                              <span className="font-extrabold text-indigo-950 tabular-nums">11 buổi × 150.000đ</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-indigo-100">
                              <span className="text-indigo-900/60 font-medium">Nội dung chuyển khoản tự động:</span>
                              <span className="font-mono font-bold text-indigo-700">TF MINHAN T10</span>
                            </div>
                            <div className="flex justify-between items-baseline pt-2">
                              <span className="font-bold text-indigo-900">Tổng học phí khớp lệnh:</span>
                              <span className="text-2xl font-black bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent tabular-nums">
                                1.650.000đ
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* LAYER +1 (translateZ +55px): Floating 3D Satellite Card Top-Right */}
              <div
                style={{ transform: 'translateZ(55px)' }}
                className="hidden md:flex absolute -top-6 -right-6 bg-white/95 rounded-2xl border border-emerald-200 shadow-[0_20px_50px_rgba(16,185,129,0.22)] p-3.5 items-center gap-3 z-30"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/25">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-emerald-600 tabular-nums">+1.650.000đ · VietQR</div>
                  <div className="text-[11px] font-bold text-indigo-950">Phụ huynh Minh An vừa thanh toán</div>
                </div>
              </div>

              {/* LAYER +2 (translateZ +70px): Floating 3D Satellite Card Bottom-Left */}
              <div
                style={{ transform: 'translateZ(70px)' }}
                className="hidden md:flex absolute -bottom-6 -left-6 bg-white/95 rounded-2xl border border-indigo-200 shadow-[0_20px_50px_rgba(79,70,229,0.22)] p-3.5 items-center gap-3 z-30"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/25">
                  <Award className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent tabular-nums">
                    Chấm xong 18/18 bài (0.18s)
                  </div>
                  <div className="text-[11px] font-bold text-indigo-900/75">Đã gửi lời giải chi tiết tới học sinh</div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Full-Width 4-Column Colorful Quantitative Proof Strip */}
          <div className="mt-20 pt-10 border-t border-indigo-200/60 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent tabular-nums tracking-tight">
                99.8%
              </div>
              <div className="text-sm font-bold text-indigo-950 mt-1">Độ chính xác đối soát buổi học</div>
              <div className="text-xs text-indigo-900/60 font-medium mt-0.5">Tự động lưu lịch sử có mặt & nghỉ phép</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent tabular-nums tracking-tight">
                0.18s
              </div>
              <div className="text-sm font-bold text-indigo-950 mt-1">Tốc độ chấm bài trắc nghiệm</div>
              <div className="text-xs text-indigo-900/60 font-medium mt-0.5">Trả điểm và lời giải chi tiết ngay khi nộp</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-sky-600 to-blue-600 bg-clip-text text-transparent tabular-nums tracking-tight">
                50+ Ngân hàng
              </div>
              <div className="text-sm font-bold text-indigo-950 mt-1">Tương thích chuẩn VietQR Napas247</div>
              <div className="text-xs text-indigo-900/60 font-medium mt-0.5">Tự động điền đúng số tiền và cú pháp</div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent tabular-nums tracking-tight">
                18.5 Giờ
              </div>
              <div className="text-sm font-bold text-indigo-950 mt-1">Tiết kiệm trung bình mỗi tháng</div>
              <div className="text-xs text-indigo-900/60 font-medium mt-0.5">Giải phóng khỏi sổ sách và nhập liệu Excel</div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            SECTION 2: LUMINOUS AURORA STICKY SCROLLYTELLING (4 CHAPTERS)
           ===================================================================== */}
        <section
          id="story"
          ref={storyContainerRef}
          className="relative h-[320vh] bg-gradient-to-b from-[#EEF4FF] via-[#F5F3FF] to-[#ECFEFF] border-y border-indigo-100"
        >
          <div className="sticky top-14 h-[calc(100vh-3.5rem)] flex flex-col justify-between overflow-hidden px-6 py-8 lg:py-10">
            {/* Dynamic Chapter-Reactive Aurora Light Field */}
            <motion.div
              aria-hidden="true"
              animate={{ background: `radial-gradient(circle at 65% 50%, ${currentStory.glowColor}, transparent 65%)` }}
              transition={{ duration: 0.6 }}
              className="pointer-events-none absolute inset-0 -z-10"
            />

            {/* Top Chapter Navigation Bar inside Sticky Stage */}
            <div className="max-w-[1200px] w-full mx-auto flex flex-wrap items-center justify-between gap-4 border-b border-indigo-200/60 pb-4 z-10">
              <div className="text-xs sm:text-sm font-bold bg-gradient-to-r from-indigo-700 via-sky-600 to-violet-600 bg-clip-text text-transparent">
                Trải nghiệm cuộn 3D tương tác · 4 trụ cột vận hành lớp học
              </div>

              <div className="flex items-center gap-1.5 bg-white/80 backdrop-blur-xl p-1.5 rounded-full border border-indigo-100 shadow-xs">
                {STORY_CHAPTERS.map((chap, idx) => (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => jumpToChapter(idx)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                      activeChapter === idx
                        ? `bg-gradient-to-r ${chap.badgeGradient} text-white shadow-sm`
                        : 'text-indigo-900/65 hover:text-indigo-950'
                    }`}
                  >
                    {chap.index}. {chap.kicker.split('&')[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Pinned 2-Column 3D Stage */}
            <div className="max-w-[1200px] w-full mx-auto my-auto grid lg:grid-cols-12 gap-8 lg:gap-12 items-center z-10">
              {/* Left Column: Expressive Gradient Narrative */}
              <div className="lg:col-span-5 space-y-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeChapter}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-5"
                  >
                    <div className={`text-xs sm:text-sm font-extrabold bg-gradient-to-r ${currentStory.gradientText} bg-clip-text text-transparent`}>
                      Chương {currentStory.index} · {currentStory.kicker}
                    </div>

                    <h2
                      style={{ textWrap: 'balance' }}
                      className="text-2xl sm:text-3xl lg:text-4xl font-black text-indigo-950 leading-[1.15] tracking-tight"
                    >
                      {currentStory.title}{' '}
                      <span className={`bg-gradient-to-r ${currentStory.gradientText} bg-clip-text text-transparent`}>
                        {currentStory.highlight}.
                      </span>
                    </h2>

                    <p className="text-sm sm:text-base text-indigo-900/75 font-medium leading-relaxed">
                      {currentStory.description}
                    </p>

                    <div className="pt-4 border-t border-indigo-200/70 flex items-baseline gap-4">
                      <div className={`text-3xl sm:text-4xl font-black bg-gradient-to-r ${currentStory.gradientText} bg-clip-text text-transparent tabular-nums shrink-0`}>
                        {currentStory.metricValue}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-indigo-900/70">
                        {currentStory.metricLabel}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Chapter Progress Rail */}
                <div className="grid grid-cols-4 gap-2.5 pt-2">
                  {STORY_CHAPTERS.map((chap, idx) => (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => jumpToChapter(idx)}
                      aria-label={`Chuyển đến phần ${chap.index}`}
                      className="h-2 rounded-full bg-indigo-200/60 overflow-hidden cursor-pointer text-left"
                    >
                      <div
                        className={`h-full transition-all duration-500 bg-gradient-to-r ${chap.badgeGradient} ${
                          idx <= activeChapter ? 'w-full' : 'w-0'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Column: 3D Perspective Card Morphing Per Chapter */}
              <div className="lg:col-span-7 perspective-[1800px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeChapter}
                    initial={{ opacity: 0, rotateY: -12, rotateX: 6, scale: 0.94, y: 20 }}
                    animate={{ opacity: 1, rotateY: 0, rotateX: 0, scale: 1, y: 0 }}
                    exit={{ opacity: 0, rotateY: 12, rotateX: -6, scale: 0.94, y: -20 }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="relative rounded-[32px] bg-white/90 backdrop-blur-2xl border border-white shadow-[0_30px_80px_-15px_rgba(79,70,229,0.18)] p-6 sm:p-8 min-h-[380px] flex flex-col justify-between"
                  >
                    {/* Chapter 01: 1-Tap Attendance & Streak */}
                    {activeChapter === 0 && (
                      <div className="space-y-5">
                        <div className="flex items-center justify-between border-b border-indigo-100 pb-4">
                          <div>
                            <div className="text-xs font-bold text-emerald-600">
                              Bảng điểm danh tương tác · Nhấn vào học sinh để đổi trạng thái
                            </div>
                            <div className="text-lg font-black text-indigo-950 mt-0.5">
                              Lớp Tiếng Anh Giao Tiếp K12
                            </div>
                          </div>
                          <div className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl tabular-nums">
                            Có mặt: {demoAttendance.filter((s) => s.status === 'present').length}/{demoAttendance.length}
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3.5">
                          {demoAttendance.map((student) => (
                            <button
                              key={student.id}
                              type="button"
                              onClick={() => toggleAttendanceStatus(student.id)}
                              className="p-3.5 rounded-2xl bg-gradient-to-br from-white to-indigo-50/40 hover:to-sky-50/70 border border-indigo-100 hover:border-indigo-300 flex items-center justify-between text-left transition-all shadow-2xs hover:shadow-md cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${student.color} text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs`}>
                                  {student.initials}
                                </div>
                                <div>
                                  <div className="text-sm font-extrabold text-indigo-950">{student.name}</div>
                                  <div className="text-xs text-amber-600 font-bold flex items-center gap-1 tabular-nums">
                                    <Flame className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                                    <span>Chuỗi {student.streak} buổi</span>
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`text-xs font-extrabold px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 ${
                                  student.status === 'present'
                                    ? 'bg-emerald-100/80 text-emerald-800'
                                    : student.status === 'excused'
                                    ? 'bg-amber-100/80 text-amber-800'
                                    : 'bg-rose-100/80 text-rose-800'
                                }`}
                              >
                                {student.status === 'present'
                                  ? 'Có mặt'
                                  : student.status === 'excused'
                                  ? 'Nghỉ phép'
                                  : 'Vắng mặt'}
                              </span>
                            </button>
                          ))}
                        </div>

                        <div className="pt-2 text-xs font-semibold text-indigo-900/70 flex items-center justify-between">
                          <span>Tự động lưu đám mây ngay khi chạm · Không lo mất dữ liệu trên PC & Mobile</span>
                          <span className="text-emerald-600 font-extrabold">Đã đồng bộ Cloud</span>
                        </div>
                      </div>
                    )}

                    {/* Chapter 02: Instant Quiz & Homework Sync */}
                    {activeChapter === 1 && (
                      <div className="space-y-5">
                        <div className="flex items-center justify-between border-b border-indigo-100 pb-4">
                          <div>
                            <div className="text-xs font-bold text-indigo-600">
                              Đồng bộ câu hỏi sang Trang chủ & Trang tổng quan Học sinh
                            </div>
                            <div className="text-lg font-black text-indigo-950 mt-0.5">
                              Bài tập: Khảo sát sự biến thiên và vẽ đồ thị hàm số
                            </div>
                          </div>
                          <div className="text-xs font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl tabular-nums">
                            Đã nộp: 18/18
                          </div>
                        </div>

                        <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/50 via-white to-violet-50/50 border border-indigo-100 space-y-3.5">
                          <div className="text-xs font-bold text-indigo-600">
                            Chọn thử một đáp án để trải nghiệm chấm điểm 0.18 giây:
                          </div>
                          <div className="text-sm font-extrabold text-indigo-950">
                            Cho hàm số y = x³ - 3x + 2. Giá trị cực đại của hàm số bằng bao nhiêu?
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            {[
                              { id: 0, label: 'A. y = 4 (Đúng)', right: true },
                              { id: 1, label: 'B. y = 0', right: false },
                              { id: 2, label: 'C. y = -1', right: false },
                              { id: 3, label: 'D. y = 2', right: false }
                            ].map((ans) => (
                              <button
                                key={ans.id}
                                type="button"
                                onClick={() => setSelectedAnswer(ans.id)}
                                className={`p-3 rounded-xl border text-xs font-extrabold text-left transition-all cursor-pointer flex items-center justify-between ${
                                  selectedAnswer === ans.id
                                    ? ans.right
                                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900 shadow-2xs'
                                      : 'bg-rose-50 border-rose-300 text-rose-900'
                                    : 'bg-white border-indigo-100 text-indigo-900 hover:border-indigo-300'
                                }`}
                              >
                                <span>{ans.label}</span>
                                {selectedAnswer === ans.id && <Check className="w-4 h-4 shrink-0" />}
                              </button>
                            ))}
                          </div>
                          <div className="text-xs font-medium text-indigo-900/80 pt-1">
                            <strong className="text-indigo-700">Lời giải tự động:</strong> Ta có y&apos; = 3x² - 3 = 0 ⇔ x = ±1. Tại x = -1 thì giá trị cực đại y_CĐ = (-1)³ - 3(-1) + 2 = 4.
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Chapter 03: VietQR Napas247 */}
                    {activeChapter === 2 && (
                      <div className="space-y-5">
                        <div className="flex items-center justify-between border-b border-indigo-100 pb-4">
                          <div>
                            <div className="text-xs font-bold text-sky-600">
                              Tự động khấu trừ buổi nghỉ có phép chính xác 100%
                            </div>
                            <div className="text-lg font-black text-indigo-950 mt-0.5">
                              Phiếu báo học phí điện tử · Chuẩn Napas247
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDeductExcusedInDemo(!deductExcusedInDemo)}
                            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-bold cursor-pointer shadow-xs transition-transform active:scale-95"
                          >
                            {deductExcusedInDemo ? 'Đang trừ 1 buổi nghỉ phép' : 'Tính nguyên 12 buổi'}
                          </button>
                        </div>

                        <div className="grid sm:grid-cols-12 gap-5 items-center">
                          <div className="sm:col-span-4 flex flex-col items-center p-4 rounded-2xl bg-gradient-to-br from-indigo-600 via-sky-500 to-teal-400 text-white shadow-lg shadow-sky-500/20">
                            <QrCode className="w-24 h-24 text-white" />
                            <div className="text-[11px] font-extrabold mt-2">VietQR Tự động</div>
                          </div>
                          <div className="sm:col-span-8 space-y-2.5 text-xs">
                            <div className="flex justify-between py-2 border-b border-indigo-100">
                              <span className="text-indigo-900/65 font-medium">Học sinh:</span>
                              <span className="font-extrabold text-indigo-950">Nguyễn Minh An · Lớp Toán 12</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-indigo-100">
                              <span className="text-indigo-900/65 font-medium">Tổng số ca trong kỳ:</span>
                              <span className="font-extrabold text-indigo-950 tabular-nums">12 buổi × 150.000đ</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-indigo-100">
                              <span className="text-indigo-900/65 font-medium">Khấu trừ nghỉ có phép:</span>
                              <span className="font-extrabold text-emerald-600 tabular-nums">
                                {deductExcusedInDemo ? '-150.000đ (1 buổi)' : '0đ'}
                              </span>
                            </div>
                            <div className="flex justify-between items-baseline pt-2">
                              <span className="text-indigo-950 font-bold">Số tiền khớp lệnh QR:</span>
                              <span className="text-2xl font-black bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-transparent tabular-nums">
                                {formatVND(demoFinalTuition)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Chapter 04: Parent Portal & Google Calendar Sync */}
                    {activeChapter === 3 && (
                      <div className="space-y-5">
                        <div className="flex items-center justify-between border-b border-indigo-100 pb-4">
                          <div>
                            <div className="text-xs font-bold text-amber-600">
                              Cổng tra cứu Phụ huynh & Google Calendar OAuth 2.0
                            </div>
                            <div className="text-lg font-black text-indigo-950 mt-0.5">
                              Đồng bộ lịch dạy và tiến độ học tập đa nền tảng
                            </div>
                          </div>
                          <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                            Trực tuyến 24/7
                          </span>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/70 to-sky-50/70 border border-indigo-100 space-y-2">
                            <div className="text-xs font-extrabold text-indigo-700 flex items-center gap-1.5">
                              <Smartphone className="w-4 h-4 text-sky-500" />
                              <span>Cổng Học sinh & Phụ huynh</span>
                            </div>
                            <p className="text-xs text-indigo-900/80 font-medium leading-relaxed">
                              Hiển thị đầy đủ danh sách câu hỏi bài tập ngay trên Trang chủ và Trang tổng quan. Phụ huynh xem điểm số, nhận xét từng buổi mà không cần tạo tài khoản.
                            </p>
                          </div>

                          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/70 to-rose-50/70 border border-amber-200/70 space-y-2">
                            <div className="text-xs font-extrabold text-amber-700 flex items-center gap-1.5">
                              <Calendar className="w-4 h-4 text-amber-500" />
                              <span>Đồng bộ Google Calendar 2 chiều</span>
                            </div>
                            <p className="text-xs text-indigo-900/80 font-medium leading-relaxed">
                              Tự động đẩy ca dạy lên lịch điện thoại của giáo viên, kiểm tra xung đột ca dạy và gửi thông báo nhắc trước giờ vào lớp 30 phút.
                            </p>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50 border border-indigo-100 flex items-center justify-between text-xs font-bold text-indigo-900">
                          <span>Hỗ trợ cài đặt Progressive Web App (PWA) lên màn hình chính iOS & Android</span>
                          <span className="text-indigo-600">Chuẩn Native</span>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Bottom Scroll Cue */}
            <div className="max-w-[1200px] w-full mx-auto flex items-center justify-between text-xs font-bold text-indigo-900/60 pt-3 border-t border-indigo-200/60 z-10">
              <span>Cuộn chuột để chuyển cảnh 3D tự động hoặc chọn trực tiếp từng chương</span>
              <span className="tabular-nums text-indigo-700">
                Chương 0{activeChapter + 1} / 04
              </span>
            </div>
          </div>
        </section>

        {/* =====================================================================
            SECTION 3: COLORFUL 3D BENTO GRID & DIGITAL TRANSFORMATION
           ===================================================================== */}
        <section id="bento" className="py-24 lg:py-32 px-6 max-w-[1200px] mx-auto">
          <div className="max-w-3xl mb-14 space-y-3">
            <div className="text-xs sm:text-sm font-extrabold bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 bg-clip-text text-transparent">
              Kiến trúc hệ sinh thái toàn diện
            </div>
            <h2
              style={{ textWrap: 'balance' }}
              className="text-3xl sm:text-4xl lg:text-5xl font-black text-indigo-950 tracking-tight leading-[1.1]"
            >
              Mọi mảnh ghép vận hành lớp học,{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 bg-clip-text text-transparent">
                tinh chỉnh sắc nét đến từng chi tiết.
              </span>
            </h2>
            <p className="text-base sm:text-lg text-indigo-900/70 font-medium leading-relaxed">
              Không còn cảnh chuyển đổi qua lại giữa nhiều ứng dụng rời rạc. TutorFlow kết nối liền mạch dữ liệu từ lúc điểm danh cho đến khi hoàn tất thu học phí.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Bento 1: Span 8 — Real-time Cloud Persistence */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-8 rounded-[32px] bg-gradient-to-br from-white via-white to-indigo-50/70 border border-indigo-100 shadow-[0_20px_50px_rgba(79,70,229,0.07)] p-7 sm:p-9 flex flex-col justify-between gap-8"
            >
              <div className="space-y-3 max-w-2xl">
                <div className="text-xs font-extrabold text-indigo-600">
                  01. Đồng bộ đám mây & Bảo toàn dữ liệu
                </div>
                <h3 className="text-2xl sm:text-3xl font-black text-indigo-950 tracking-tight">
                  Lưu trữ tức thì trên đám mây.{' '}
                  <span className="bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
                    Không bao giờ mất dữ liệu khi đổi thiết bị.
                  </span>
                </h3>
                <p className="text-sm sm:text-base text-indigo-900/75 font-medium leading-relaxed">
                  Mỗi thao tác thêm buổi học, giao bài tập hay cập nhật học phí đều được ghi nhận trực tiếp lên cơ sở dữ liệu thời gian thực và đồng bộ xuyên suốt giữa trang Tổng quan giáo viên và Cổng học sinh.
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-indigo-100">
                <div className="p-3.5 rounded-2xl bg-white/80 border border-indigo-100/80">
                  <div className="text-xs font-bold text-indigo-900/60">Độ trễ đồng bộ</div>
                  <div className="text-xl font-black bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent mt-1 tabular-nums">
                    &lt; 120ms
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/80 border border-indigo-100/80">
                  <div className="text-xs font-bold text-indigo-900/60">Cơ chế lưu trữ</div>
                  <div className="text-xl font-black bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent mt-1">
                    Cloud + Bộ đệm
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/80 border border-indigo-100/80">
                  <div className="text-xs font-bold text-indigo-900/60">Sao lưu dự phòng</div>
                  <div className="text-xl font-black bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent mt-1">
                    Excel (.xlsx) 1 chạm
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Bento 2: Span 4 — Sapphire Gradient Interactive Bank QR Selector */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35, delay: 0.05 }}
              className="lg:col-span-4 rounded-[32px] bg-gradient-to-br from-indigo-600 via-indigo-700 to-sky-600 text-white p-7 sm:p-9 shadow-[0_24px_60px_rgba(79,70,229,0.28)] flex flex-col justify-between gap-6"
            >
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-sky-200">02. Thanh toán thông minh</div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                  Tích hợp hơn 50 ngân hàng chuẩn VietQR Napas247.
                </h3>
                <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
                  Chọn ngân hàng nhận học phí của bạn để xem cú pháp đối soát tự động:
                </p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-1.5 bg-white/15 backdrop-blur-md p-1 rounded-xl">
                  {(['VCB', 'TCB', 'MB', 'ACB'] as const).map((bank) => (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setSelectedBank(bank)}
                      className={`py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                        selectedBank === bank
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {bank}
                    </button>
                  ))}
                </div>

                <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-xs space-y-1.5">
                  <div className="flex justify-between text-indigo-100">
                    <span>Ngân hàng thụ hưởng:</span>
                    <span className="font-extrabold text-white">{selectedBank} Napas247</span>
                  </div>
                  <div className="flex justify-between text-indigo-100">
                    <span>Trạng thái mã QR:</span>
                    <span className="font-extrabold text-emerald-300">Khớp số tiền tự động</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Bento 3: Span 4 — Student Portal & Homework Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-4 rounded-[32px] bg-gradient-to-br from-white via-white to-emerald-50/60 border border-emerald-200/70 shadow-[0_20px_50px_rgba(16,185,129,0.07)] p-7 sm:p-9 flex flex-col justify-between gap-6"
            >
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-emerald-600">03. Trải nghiệm học sinh</div>
                <h3 className="text-xl sm:text-2xl font-black text-indigo-950 tracking-tight">
                  Hiển thị trực quan câu hỏi bài tập ngay trên Trang chủ học sinh.
                </h3>
                <p className="text-xs sm:text-sm text-indigo-900/75 font-medium leading-relaxed">
                  Học sinh mở cổng tra cứu là thấy ngay danh sách bài tập cần làm, xem trước câu hỏi và bắt đầu làm bài chỉ với một cú nhấp chuột.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs space-y-2 text-xs">
                <div className="font-extrabold text-indigo-950">Xem trước câu hỏi trên Trang chủ:</div>
                <div className="text-indigo-900/75 font-medium truncate">
                  Câu 1: Tìm tập xác định của hàm số y = log₂(x - 3)...
                </div>
                <div className="text-emerald-600 font-extrabold pt-1">
                  Đồng bộ 100% với mục Quản lý bài tập
                </div>
              </div>
            </motion.div>

            {/* Bento 4: Span 8 — Interactive Before / After Digital Transformation */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35, delay: 0.05 }}
              className="lg:col-span-8 rounded-[32px] bg-gradient-to-br from-white via-white to-sky-50/70 border border-indigo-100 shadow-[0_20px_50px_rgba(14,165,233,0.07)] p-7 sm:p-9 flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-extrabold text-sky-600">04. So sánh hiệu quả chuyển đổi số</div>
                  <h3 className="text-xl sm:text-2xl font-black text-indigo-950 tracking-tight mt-1">
                    Sự khác biệt giữa quản lý thủ công và tự động hóa cùng TutorFlow
                  </h3>
                </div>

                {/* Segmented Toggle Control */}
                <div className="flex items-center gap-1 p-1 bg-indigo-50/90 border border-indigo-100 rounded-xl shrink-0">
                  <button
                    type="button"
                    onClick={() => setComparisonMode('after')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      comparisonMode === 'after'
                        ? 'bg-gradient-to-r from-indigo-600 to-sky-500 text-white shadow-xs'
                        : 'text-indigo-900/70 hover:text-indigo-950'
                    }`}
                  >
                    Với TutorFlow v1.32.8
                  </button>
                  <button
                    type="button"
                    onClick={() => setComparisonMode('before')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      comparisonMode === 'before'
                        ? 'bg-rose-500 text-white shadow-xs'
                        : 'text-indigo-900/70 hover:text-indigo-950'
                    }`}
                  >
                    Sổ sách & Excel cũ
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {comparisonMode === 'after' ? (
                  <motion.div
                    key="comp-after"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="grid sm:grid-cols-2 gap-4 pt-2"
                  >
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-white border border-emerald-200/80 space-y-1">
                      <div className="text-xs font-extrabold text-emerald-700">Điểm danh & Học phí tự động</div>
                      <p className="text-xs text-indigo-900/75 font-medium leading-relaxed">
                        Chạm 1 lần để điểm danh, tự động trừ tiền buổi nghỉ phép và xuất mã VietQR chính xác từng đồng.
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-white border border-indigo-200/80 space-y-1">
                      <div className="text-xs font-extrabold text-indigo-700">Chấm bài & Báo cáo tức thì</div>
                      <p className="text-xs text-indigo-900/75 font-medium leading-relaxed">
                        Học sinh làm bài trực tuyến, hệ thống tự chấm trong 0.18 giây và hiển thị ngay trên bảng tổng quan.
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="comp-before"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="grid sm:grid-cols-2 gap-4 pt-2"
                  >
                    <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 space-y-1">
                      <div className="text-xs font-extrabold text-rose-700">Dễ nhầm lẫn số buổi & Thất thoát</div>
                      <p className="text-xs text-indigo-900/75 font-medium leading-relaxed">
                        Ghi chép rời rạc trên sổ tay hoặc nhiều sheet Excel khiến cuối tháng mất hàng giờ cộng sổ và đối soát sao kê.
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 space-y-1">
                      <div className="text-xs font-extrabold text-rose-700">Mất 1–2 giờ mỗi tối chấm bài</div>
                      <p className="text-xs text-indigo-900/75 font-medium leading-relaxed">
                        So khớp đáp án trắc nghiệm bằng tay và nhắn tin báo điểm riêng lẻ cho từng phụ huynh rất tốn thời gian.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* =====================================================================
            SECTION 4: INTERACTIVE SANDBOX ("THỬ NGHIỆM TRỰC TIẾP")
           ===================================================================== */}
        <section id="interactive" className="py-24 bg-white/80 backdrop-blur-xl border-y border-indigo-100 px-6">
          <div className="max-w-[1200px] mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
              <div className="space-y-3 max-w-2xl">
                <div className="text-xs sm:text-sm font-extrabold bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
                  Không gian tương tác trực tiếp
                </div>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="text-3xl sm:text-4xl font-black text-indigo-950 tracking-tight"
                >
                  Chạm thử vào từng nghiệp vụ{' '}
                  <span className="bg-gradient-to-r from-indigo-600 via-sky-500 to-teal-500 bg-clip-text text-transparent">
                    ngay trên trang.
                  </span>
                </h2>
              </div>

              {/* Clean Segmented Tab Control */}
              <div className="flex flex-wrap items-center gap-1.5 bg-indigo-50/90 border border-indigo-100 p-1.5 rounded-2xl">
                {[
                  { id: 0, label: '01. Điểm danh & Streak' },
                  { id: 1, label: '02. Chấm bài trắc nghiệm' },
                  { id: 2, label: '03. Tạo mã VietQR' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSandboxTab(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      activeSandboxTab === tab.id
                        ? 'bg-gradient-to-r from-indigo-600 to-sky-500 text-white shadow-sm'
                        : 'text-indigo-900/70 hover:text-indigo-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[32px] bg-gradient-to-br from-indigo-50/50 via-white to-sky-50/50 border border-indigo-100 p-6 sm:p-10 shadow-[0_20px_60px_rgba(79,70,229,0.06)]">
              <AnimatePresence mode="wait">
                {activeSandboxTab === 0 && (
                  <motion.div
                    key="sandbox-0"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-indigo-100">
                      <div>
                        <h3 className="text-lg font-black text-indigo-950">
                          Danh sách học sinh ca chiều (Nhấn vào thẻ để đổi trạng thái)
                        </h3>
                        <p className="text-xs text-indigo-900/65 font-medium mt-0.5">
                          Hệ thống tự động tính lại chuỗi chuyên cần (Streak) và số buổi tính học phí.
                        </p>
                      </div>
                      <div className="text-xs font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-3.5 py-1.5 rounded-xl tabular-nums">
                        Có mặt: {demoAttendance.filter((s) => s.status === 'present').length} · Nghỉ phép:{' '}
                        {demoAttendance.filter((s) => s.status === 'excused').length} · Vắng:{' '}
                        {demoAttendance.filter((s) => s.status === 'absent').length}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      {demoAttendance.map((student) => (
                        <button
                          key={student.id}
                          type="button"
                          onClick={() => toggleAttendanceStatus(student.id)}
                          className="p-4 rounded-2xl bg-white border border-indigo-100 hover:border-indigo-300 flex items-center justify-between text-left transition-all shadow-2xs hover:shadow-md cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${student.color} text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs`}>
                              {student.initials}
                            </div>
                            <div>
                              <div className="text-sm font-extrabold text-indigo-950">{student.name}</div>
                              <div className="text-xs text-indigo-900/65 font-semibold mt-0.5 tabular-nums">
                                {student.grade} · <span className="text-amber-600">Chuỗi {student.streak} buổi liên tiếp</span>
                              </div>
                            </div>
                          </div>

                          <span
                            className={`text-xs font-extrabold px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 ${
                              student.status === 'present'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : student.status === 'excused'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {student.status === 'present'
                              ? 'Có mặt'
                              : student.status === 'excused'
                              ? 'Nghỉ phép'
                              : 'Vắng mặt'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeSandboxTab === 1 && (
                  <motion.div
                    key="sandbox-1"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-indigo-100">
                      <div>
                        <h3 className="text-lg font-black text-indigo-950">
                          Mô phỏng chấm bài tập về nhà tự động
                        </h3>
                        <p className="text-xs text-indigo-900/65 font-medium mt-0.5">
                          Chọn một phương án bên dưới để xem cách học sinh nhận kết quả và giải thích tức thì.
                        </p>
                      </div>
                      <div className="text-xs font-extrabold text-indigo-600 tabular-nums">
                        Tốc độ phản hồi: 0.18 giây
                      </div>
                    </div>

                    <div className="p-6 rounded-2xl bg-white border border-indigo-100 space-y-4">
                      <div className="text-sm sm:text-base font-extrabold text-indigo-950">
                        Câu hỏi: Tập xác định của hàm số y = log₂(x - 3) là tập hợp nào dưới đây?
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {[
                          { id: 0, label: 'A. (3; +∞)', correct: true },
                          { id: 1, label: 'B. [3; +∞)', correct: false },
                          { id: 2, label: 'C. (-∞; 3)', correct: false },
                          { id: 3, label: 'D. ℝ \\ {3}', correct: false }
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedAnswer(opt.id)}
                            className={`p-3.5 rounded-xl border text-xs font-extrabold text-left transition-all cursor-pointer flex items-center justify-between ${
                              selectedAnswer === opt.id
                                ? opt.correct
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                  : 'bg-rose-50 border-rose-300 text-rose-900'
                                : 'bg-indigo-50/40 border-indigo-100 text-indigo-900 hover:bg-indigo-50'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {selectedAnswer === opt.id && (
                              <span>{opt.correct ? 'Chính xác' : 'Chưa đúng'}</span>
                            )}
                          </button>
                        ))}
                      </div>
                      <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 text-xs text-indigo-900 font-medium">
                        <strong className="text-indigo-700">Giải thích chi tiết:</strong> Biểu thức dưới dấu logarit phải dương: x - 3 &gt; 0 ⇔ x &gt; 3. Đáp án đúng là A.
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeSandboxTab === 2 && (
                  <motion.div
                    key="sandbox-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-indigo-100">
                      <div>
                        <h3 className="text-lg font-black text-indigo-950">
                          Mô phỏng tự động tính học phí & xuất mã VietQR
                        </h3>
                        <p className="text-xs text-indigo-900/65 font-medium mt-0.5">
                          Thử bật/tắt khấu trừ buổi nghỉ có phép để xem tổng tiền cập nhật tức thì.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeductExcusedInDemo(!deductExcusedInDemo)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 text-white text-xs font-extrabold cursor-pointer shadow-sm hover:opacity-95 transition-all whitespace-nowrap shrink-0"
                      >
                        {deductExcusedInDemo ? 'Đang trừ 1 buổi nghỉ phép (-150.000đ)' : 'Tính đủ 12 buổi (1.800.000đ)'}
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-12 gap-6 items-center bg-white p-6 rounded-2xl border border-indigo-100">
                      <div className="sm:col-span-4 flex flex-col items-center">
                        <div className="w-36 h-36 rounded-2xl bg-gradient-to-br from-indigo-600 via-sky-500 to-teal-400 p-4 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                          <QrCode className="w-28 h-28" />
                        </div>
                        <span className="text-xs font-bold text-indigo-700 mt-2">
                          Chuẩn VietQR Napas247
                        </span>
                      </div>
                      <div className="sm:col-span-8 space-y-3 text-xs sm:text-sm">
                        <div className="flex justify-between py-2 border-b border-indigo-50">
                          <span className="text-indigo-900/65 font-medium">Học sinh:</span>
                          <span className="font-extrabold text-indigo-950">Nguyễn Minh An (Lớp 12A1)</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-indigo-50">
                          <span className="text-indigo-900/65 font-medium">Đơn giá mỗi buổi:</span>
                          <span className="font-extrabold text-indigo-950 tabular-nums">150.000đ × 12 buổi</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-indigo-50">
                          <span className="text-indigo-900/65 font-medium">Khấu trừ buổi nghỉ có phép:</span>
                          <span className="font-extrabold text-emerald-600 tabular-nums">
                            {deductExcusedInDemo ? '-150.000đ' : '0đ'}
                          </span>
                        </div>
                        <div className="flex justify-between items-baseline pt-2">
                          <span className="font-bold text-indigo-900">Tổng thanh toán:</span>
                          <span className="text-2xl font-black bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent tabular-nums">
                            {formatVND(demoFinalTuition)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* =====================================================================
            SECTION 5: QUANTITATIVE ROI & TIME-VALUE CALCULATOR
           ===================================================================== */}
        <section id="roi" className="py-24 lg:py-32 px-6 max-w-[1200px] mx-auto">
          <div className="max-w-3xl mb-14 space-y-3">
            <div className="text-xs sm:text-sm font-extrabold bg-gradient-to-r from-emerald-600 to-sky-600 bg-clip-text text-transparent">
              Đo lường hiệu quả vận hành
            </div>
            <h2
              style={{ textWrap: 'balance' }}
              className="text-3xl sm:text-4xl font-black text-indigo-950 tracking-tight"
            >
              Ước tính quỹ thời gian và doanh thu{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 bg-clip-text text-transparent">
                được tối ưu mỗi tháng.
              </span>
            </h2>
            <p className="text-base text-indigo-900/70 font-medium">
              Kéo thanh trượt theo quy mô học sinh và số ca dạy trong tuần của bạn để xem mức tiết kiệm thực tế.
            </p>
          </div>

          <div className="rounded-[32px] bg-white border border-indigo-100 p-7 sm:p-12 shadow-[0_24px_60px_rgba(79,70,229,0.07)] grid lg:grid-cols-12 gap-10 items-center">
            {/* Sliders */}
            <div className="lg:col-span-7 space-y-8">
              <div>
                <div className="flex justify-between items-baseline text-sm font-extrabold text-indigo-950 mb-2.5">
                  <label htmlFor="slider-students">Tổng số học sinh đang theo học</label>
                  <span className="text-lg font-black bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent tabular-nums">
                    {studentCount} học sinh
                  </span>
                </div>
                <input
                  id="slider-students"
                  type="range"
                  min="5"
                  max="150"
                  value={studentCount}
                  onChange={(e) => setStudentCount(Number(e.target.value))}
                  className="w-full accent-indigo-600 h-2.5 bg-indigo-100 rounded-full cursor-pointer"
                />
                <div className="flex justify-between text-xs font-semibold text-indigo-900/50 mt-1.5 tabular-nums">
                  <span>5 học sinh</span>
                  <span>75 học sinh</span>
                  <span>150 học sinh</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-baseline text-sm font-extrabold text-indigo-950 mb-2.5">
                  <label htmlFor="slider-tuition">Học phí trung bình mỗi học sinh / tháng</label>
                  <span className="text-lg font-black bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent tabular-nums">
                    {formatVND(tuitionPerStudent)}
                  </span>
                </div>
                <input
                  id="slider-tuition"
                  type="range"
                  min="300000"
                  max="6000000"
                  step="100000"
                  value={tuitionPerStudent}
                  onChange={(e) => setTuitionPerStudent(Number(e.target.value))}
                  className="w-full accent-emerald-600 h-2.5 bg-emerald-100 rounded-full cursor-pointer"
                />
                <div className="flex justify-between text-xs font-semibold text-indigo-900/50 mt-1.5 tabular-nums">
                  <span>300.000đ</span>
                  <span>3.000.000đ</span>
                  <span>6.000.000đ</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-baseline text-sm font-extrabold text-indigo-950 mb-2.5">
                  <label htmlFor="slider-classes">Số ca dạy trong tuần</label>
                  <span className="text-lg font-black bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent tabular-nums">
                    {classesPerWeek} ca / tuần
                  </span>
                </div>
                <input
                  id="slider-classes"
                  type="range"
                  min="1"
                  max="25"
                  value={classesPerWeek}
                  onChange={(e) => setClassesPerWeek(Number(e.target.value))}
                  className="w-full accent-violet-600 h-2.5 bg-violet-100 rounded-full cursor-pointer"
                />
                <div className="flex justify-between text-xs font-semibold text-indigo-900/50 mt-1.5 tabular-nums">
                  <span>1 ca</span>
                  <span>12 ca</span>
                  <span>25 ca</span>
                </div>
              </div>
            </div>

            {/* Result Summary Panel — Vivid Royal Indigo & Sky Gradient */}
            <div className="lg:col-span-5 rounded-[28px] bg-gradient-to-br from-indigo-600 via-indigo-700 to-sky-600 text-white p-7 sm:p-9 shadow-[0_24px_50px_rgba(79,70,229,0.3)] space-y-6">
              <div>
                <div className="text-xs font-bold text-sky-200">
                  Quỹ thời gian tiết kiệm được mỗi tháng
                </div>
                <div className="text-4xl sm:text-5xl font-black text-white mt-1.5 tabular-nums">
                  {savedHours} giờ
                </div>
                <div className="text-xs text-indigo-100 mt-1 tabular-nums">
                  Tương đương {savedHours * 12} giờ làm việc sổ sách được giải phóng mỗi năm.
                </div>
              </div>

              <div className="pt-5 border-t border-white/20">
                <div className="text-xs font-bold text-sky-200">
                  Doanh thu học phí được đối soát tự động
                </div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-300 mt-1.5 tabular-nums">
                  {formatVND(monthlyRevenue)}
                  <span className="text-xs font-semibold text-indigo-100 ml-1.5">/ tháng</span>
                </div>
                <div className="text-xs text-indigo-100 mt-1">
                  Loại bỏ hoàn toàn sai sót khi cộng buổi học và kiểm tra chuyển khoản.
                </div>
              </div>

              <button
                type="button"
                onClick={onStartLogin}
                className="w-full py-3.5 px-6 rounded-xl bg-white text-indigo-700 font-extrabold text-sm hover:bg-indigo-50 shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Bắt đầu tối ưu lớp học ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* =====================================================================
            SECTION 6: FAQ & LUMINOUS AURORA FINALE CTA
           ===================================================================== */}
        <section id="faq" className="py-24 bg-white/75 backdrop-blur-xl border-t border-indigo-100 px-6">
          <div className="max-w-3xl mx-auto">
            <div className="mb-12 space-y-2">
              <div className="text-xs sm:text-sm font-extrabold bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
                Câu hỏi thường gặp
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-indigo-950 tracking-tight">
                Mọi điều bạn cần biết về TutorFlow
              </h2>
            </div>

            <div className="divide-y divide-indigo-100 border-y border-indigo-100">
              {faqs.map((faq, index) => (
                <div key={index} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    className="w-full text-left flex items-center justify-between gap-4 font-extrabold text-indigo-950 text-base sm:text-lg hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-indigo-400 shrink-0 transition-transform duration-200 ${
                        openFaq === index ? 'rotate-180 text-indigo-600' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {openFaq === index && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="pt-3 text-sm sm:text-base text-indigo-900/75 font-medium leading-relaxed">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Luminous Aurora Finale CTA */}
        <section className="py-20 px-6 max-w-[1200px] mx-auto">
          <div className="rounded-[36px] bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 text-white p-10 sm:p-16 text-center space-y-6 relative overflow-hidden shadow-[0_30px_80px_-15px_rgba(79,70,229,0.4)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[650px] h-[320px] bg-white/20 blur-3xl rounded-full"
            />
            <div className="relative z-10 max-w-2xl mx-auto space-y-5">
              <div className="text-xs font-extrabold text-sky-100 tracking-wide">
                Sẵn sàng chuyển đổi số lớp học của bạn
              </div>
              <h2
                style={{ textWrap: 'balance' }}
                className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.1]"
              >
                Bắt đầu trải nghiệm chuẩn mực quản lý dạy học chuyên nghiệp ngay hôm nay.
              </h2>
              <p className="text-indigo-50 text-base sm:text-lg font-medium leading-relaxed">
                Khởi tạo lớp học đầu tiên trong 30 giây. Đồng bộ đám mây tức thì trên cả máy tính và điện thoại.
              </p>
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={onStartLogin}
                  className="px-8 py-4 rounded-full bg-white text-indigo-700 font-black text-base hover:bg-indigo-50 hover:scale-105 transition-all flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xl"
                >
                  <span>Đăng nhập vào ứng dụng</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white/80 backdrop-blur-md border-t border-indigo-100 py-10 px-6 text-xs text-indigo-900/65 font-medium">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/icon.svg" alt="TutorFlow" className="w-5 h-5 rounded-md object-contain" />
            <span className="font-black bg-gradient-to-r from-indigo-700 to-sky-600 bg-clip-text text-transparent">
              TutorFlow
            </span>
            <span aria-hidden="true">·</span>
            <span>Nền tảng quản lý dạy học & tài chính thông minh</span>
          </div>

          <div className="flex items-center gap-3 tabular-nums">
            <span>© 2026 TutorFlow</span>
            <span aria-hidden="true">·</span>
            <span className="font-extrabold text-indigo-600">Version v1.33.0</span>
          </div>
        </div>
      </footer>

      {/* Modal liên kết nhanh Cổng Học Viên cho thiết bị đã ghim màn hình chính */}
      <AnimatePresence>
        {showStudentLinkModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-indigo-950/50 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setShowStudentLinkModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 12, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-6 border-2 border-indigo-100 border-b-[6px] border-b-indigo-200 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-indigo-950">Truy cập Cổng Học Viên</h3>
                    <p className="text-xs text-indigo-900/60 font-semibold">Tự động lưu cho biểu tượng Màn hình chính</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStudentLinkModal(false)}
                  className="p-1.5 rounded-xl text-indigo-400 hover:text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-indigo-900/80 leading-relaxed font-medium">
                Dán đường dẫn Cổng Học Viên mà Giáo viên đã gửi cho bạn vào ô bên dưới. Hệ thống sẽ ghi nhớ vĩnh viễn để mỗi lần bạn mở ứng dụng từ màn hình chính sẽ vào thẳng trang cá nhân của bạn:
              </p>

              <form onSubmit={handleBindStudentLink} className="space-y-3">
                <input
                  type="text"
                  value={studentLinkInput}
                  onChange={(e) => {
                    setStudentLinkInput(e.target.value);
                    setStudentLinkError('');
                  }}
                  placeholder="https://.../shared/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-indigo-100 focus:border-sky-500 outline-none text-xs font-mono text-indigo-950 bg-indigo-50/40"
                />
                {studentLinkError && (
                  <p className="text-xs font-bold text-rose-600">{studentLinkError}</p>
                )}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowStudentLinkModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-extrabold shadow-md hover:opacity-95 cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Vào Trang Chủ Học Viên</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
