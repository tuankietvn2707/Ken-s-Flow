import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowRight, Users, CheckSquare, DollarSign, Calendar, Laptop, 
  BarChart3, Box, ShieldCheck, QrCode, Smartphone, 
  Activity, Menu, X, GraduationCap, Sparkles, CheckCircle2, 
  Star, Clock, Zap, TrendingUp, ChevronDown, ChevronUp, 
  Lock, RefreshCw, Layers, Award, Flame, BellRing, PieChart,
  HelpCircle, ChevronRight, Check
} from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'motion/react';

interface LandingPageProps {
  onStartLogin: () => void;
}

export default function LandingPage({ onStartLogin }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTool, setActiveTool] = useState<number>(1);
  const [isAutoPlay, setIsAutoPlay] = useState<boolean>(true);

  // Interactive Attendance Demo State
  const [demoAttendance, setDemoAttendance] = useState([
    { id: 1, name: 'Nguyễn Minh An', status: 'present', streak: 12, avatar: '👨‍🎓' },
    { id: 2, name: 'Trần Gia Hân', status: 'present', streak: 8, avatar: '👩‍🎓' },
    { id: 3, name: 'Lê Hoàng Nam', status: 'excused', streak: 5, avatar: '🧑‍🎓' },
    { id: 4, name: 'Phạm Quỳnh Chi', status: 'present', streak: 15, avatar: '👧' },
  ]);

  // Interactive Quiz Demo State
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(1);
  const [quizChecked, setQuizChecked] = useState<boolean>(true);

  // ROI Calculator State
  const [studentCount, setStudentCount] = useState<number>(25);
  const [tuitionPerStudent, setTuitionPerStudent] = useState<number>(1500000);
  const [classesPerWeek, setClassesPerWeek] = useState<number>(4);

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const showcaseRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: showcaseRef,
    offset: ['start end', 'end start']
  });

  const smoothProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 24 });
  const rotateX = useTransform(smoothProgress, [0, 0.5, 1], [12, 0, -8]);
  const rotateY = useTransform(smoothProgress, [0, 0.5, 1], [-12, 0, 12]);
  const scale = useTransform(smoothProgress, [0, 0.5, 1], [0.96, 1, 0.96]);

  useEffect(() => {
    if (!isAutoPlay) return;
    const interval = setInterval(() => {
      if (document.hidden) return;
      setActiveTool((prev) => (prev % 4) + 1);
    }, 6000);
    return () => clearInterval(interval);
  }, [isAutoPlay]);

  const formatVND = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const savedHours = Math.round(studentCount * 0.9 + classesPerWeek * 3.2);
  const monthlyRevenue = studentCount * tuitionPerStudent;

  const toggleAttendanceStatus = (id: number) => {
    setDemoAttendance(prev => prev.map(item => {
      if (item.id === id) {
        const nextStatus = item.status === 'present' ? 'absent' : item.status === 'absent' ? 'excused' : 'present';
        return { ...item, status: nextStatus };
      }
      return item;
    }));
  };

  const faqs = [
    {
      q: 'TutorFlow có phù hợp cho gia sư cá nhân và các trung tâm dạy thêm không?',
      a: 'Hoàn toàn phù hợp! Dù bạn dạy 1 kèm 1, mở lớp nhóm 5-15 bạn hay quản lý nhiều lớp học cùng lúc, TutorFlow đều cung cấp đầy đủ công cụ điểm danh, tạo mã VietQR khớp tiền tự động và cổng tra cứu riêng biệt cho phụ huynh.'
    },
    {
      q: 'Tính năng VietQR tự động khớp học phí hoạt động như thế nào?',
      a: 'Hệ thống tự động sinh mã VietQR chuẩn Napas247 tương thích với hơn 50 ngân hàng tại Việt Nam (Vietcombank, MB, Techcombank, VPBank...). Mã QR đã tích hợp sẵn số tiền chính xác và cú pháp mã hóa giúp đối soát ngay lập tức.'
    },
    {
      q: 'Phụ huynh và học sinh có cần tạo tài khoản phức tạp không?',
      a: 'Không cần! Phụ huynh chỉ cần đường link riêng hoặc quét mã QR là có thể xem ngay báo cáo điểm danh từng buổi, nhận xét giáo viên, kết quả bài kiểm tra và lịch học mà không cần đăng ký tài khoản rườm rà.'
    },
    {
      q: 'TutorFlow có hoạt động tốt trên điện thoại di động không?',
      a: 'TutorFlow hỗ trợ công nghệ Progressive Web App (PWA), bạn có thể cài đặt trực tiếp lên màn hình chính iPhone/Android như một ứng dụng gốc, hoạt động mượt mà và hỗ trợ thông báo tức thì.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-600 selection:text-white flex flex-col justify-between overflow-x-hidden relative">
      
      {/* Background Decorative Gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 -left-20 w-96 h-96 bg-indigo-300/30 rounded-full blur-3xl" />
        <div className="absolute top-20 right-0 w-[500px] h-[500px] bg-sky-200/40 rounded-full blur-3xl" />
        <div className="absolute top-64 left-1/3 w-80 h-80 bg-violet-200/30 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-6 py-3.5 transition-all shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 p-0.5 shadow-md shadow-indigo-500/20 flex items-center justify-center">
                <img src="/icon.svg" alt="TutorFlow Logo" className="w-full h-full rounded-[10px] object-contain bg-white p-1" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-600 bg-clip-text text-transparent leading-tight">
                TutorFlow
              </span>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Hệ điều hành gia sư</span>
            </div>
            <div className="hidden md:flex items-center gap-1.5 ml-3 px-2.5 py-1 rounded-full bg-indigo-50/80 border border-indigo-100/80 text-[11px] font-semibold text-indigo-700 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              v1.11.1
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition-colors">Tính năng nổi bật</a>
            <a href="#interactive" className="hover:text-indigo-600 transition-colors">Trải nghiệm 3D</a>
            <a href="#workflow" className="hover:text-indigo-600 transition-colors">Quy trình</a>
            <a href="#roi" className="hover:text-indigo-600 transition-colors">Tính toán ROI</a>
            <a href="#faq" className="hover:text-indigo-600 transition-colors">Hỏi đáp</a>
          </nav>
          
          <div className="flex items-center gap-3">
            <button
              onClick={onStartLogin}
              className="group relative px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 text-white font-bold text-sm hover:from-indigo-700 hover:to-indigo-800 transition-all shadow-md shadow-indigo-500/25 active:scale-95 flex items-center gap-2"
            >
              <span>Vào ứng dụng</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden mt-3 pt-3 border-t border-slate-100 px-2 pb-4 flex flex-col gap-3"
            >
              <a 
                href="#features" 
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
              >
                Tính năng nổi bật
              </a>
              <a 
                href="#interactive" 
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
              >
                Trải nghiệm 3D
              </a>
              <a 
                href="#roi" 
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
              >
                Tính toán ROI
              </a>
              <a 
                href="#faq" 
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
              >
                Hỏi đáp
              </a>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-grow z-10">
        
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-24 lg:pt-20 lg:pb-28 grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <div className="lg:col-span-6 space-y-7 text-left">
            
            {/* Super Badge */}
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50 border border-indigo-100/90 rounded-full px-3.5 py-1.5 text-xs font-bold text-indigo-900 shadow-2xs">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600"></span>
              </span>
              <span className="bg-gradient-to-r from-indigo-600 to-sky-600 bg-clip-text text-transparent">
                NỀN TẢNG QUẢN LÝ DẠY HỌC 4.0
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-600 font-medium">Phiên bản v1.11.1</span>
            </div>
            
            {/* Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 leading-[1.12] tracking-tight">
              Dạy học đam mê.<br />
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 bg-clip-text text-transparent">
                Quản lý lớp & tài chính
              </span><br />
              thông minh vượt trội.
            </h1>
            
            {/* Description */}
            <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-xl">
              Giải phóng giáo viên và gia sư khỏi sổ sách rườm rà. Tự động hóa toàn diện từ 
              <span className="font-semibold text-slate-800"> điểm danh 1 chạm</span>, 
              <span className="font-semibold text-slate-800"> chấm trắc nghiệm siêu tốc</span>, 
              <span className="font-semibold text-slate-800"> đối soát học phí VietQR</span> đến 
              <span className="font-semibold text-slate-800"> báo cáo chuyên cần phụ huynh</span>.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
              <button
                onClick={onStartLogin}
                className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 text-white font-bold text-base hover:shadow-lg hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-2.5 active:scale-98"
              >
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>Bắt đầu miễn phí ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              
              <a
                href="#interactive"
                className="px-6 py-3.5 rounded-xl bg-white border border-slate-200/90 text-slate-700 font-bold text-base hover:bg-slate-50 hover:text-indigo-600 transition-all flex items-center justify-center gap-2 shadow-2xs"
              >
                <Box className="w-5 h-5 text-indigo-500" />
                <span>Trải nghiệm mô phỏng 3D</span>
              </a>
            </div>

            {/* Highlights bullet badges */}
            <div className="pt-3 flex flex-wrap items-center gap-y-2 gap-x-6 text-xs font-semibold text-slate-500">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Không cần cài đặt phức tạp</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Bảo mật dữ liệu trên Cloud</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Tương thích VietQR Napas247</span>
              </div>
            </div>
          </div>

          {/* Hero 3D Card Presentation with Vivid Colors */}
          <div className="lg:col-span-6 relative perspective-[2000px]">
            <motion.div
              animate={{ rotateY: [-3, 3, -3], rotateX: [2, -2, 2] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
              className="relative w-full h-[460px] preserve-3d"
            >
              {/* Background Glow */}
              <div className="absolute inset-4 bg-gradient-to-r from-indigo-500/20 via-sky-500/20 to-purple-500/20 rounded-3xl blur-2xl -z-10" />

              {/* Main Dashboard Card Preview */}
              <div className="absolute inset-2 bg-white rounded-2xl border border-slate-200/90 shadow-2xl p-6 flex flex-col justify-between overflow-hidden">
                
                {/* Header of mock card */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-base text-slate-900">Lớp Toán 12 Nâng Cao</h3>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">Trực tiếp</span>
                      </div>
                      <p className="text-xs text-slate-500 font-medium">18 Học sinh • Thứ 3, 5, 7 (18:00 - 19:30)</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-bold">
                    <Activity className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                    <span>Đang dạy</span>
                  </div>
                </div>

                {/* Simulated Metrics Inside Main Card */}
                <div className="grid grid-cols-3 gap-3 my-4">
                  <div className="bg-gradient-to-br from-indigo-50/70 to-indigo-100/40 p-3.5 rounded-xl border border-indigo-100">
                    <div className="flex items-center justify-between text-indigo-600 mb-1">
                      <span className="text-[11px] font-bold">Chuyên cần</span>
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="text-xl font-extrabold text-slate-900">18/18</div>
                    <div className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5 mt-0.5">
                      <TrendingUp className="w-3 h-3" /> 100% sĩ số
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-emerald-50/70 to-emerald-100/40 p-3.5 rounded-xl border border-emerald-100">
                    <div className="flex items-center justify-between text-emerald-600 mb-1">
                      <span className="text-[11px] font-bold">Thu học phí</span>
                      <DollarSign className="w-4 h-4" />
                    </div>
                    <div className="text-xl font-extrabold text-slate-900">27.0M</div>
                    <div className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5 mt-0.5">
                      <CheckCircle2 className="w-3 h-3" /> 18/18 đã đóng
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-amber-50/70 to-amber-100/40 p-3.5 rounded-xl border border-amber-100">
                    <div className="flex items-center justify-between text-amber-600 mb-1">
                      <span className="text-[11px] font-bold">Quiz TB</span>
                      <Award className="w-4 h-4" />
                    </div>
                    <div className="text-xl font-extrabold text-slate-900">8.9/10</div>
                    <div className="text-[10px] text-amber-600 font-semibold flex items-center gap-0.5 mt-0.5">
                      <Flame className="w-3 h-3" /> Top 1 nhóm
                    </div>
                  </div>
                </div>

                {/* Attendance Mini Live Feed */}
                <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-100 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Trạng thái điểm danh buổi #14</span>
                    <span className="text-indigo-600 text-[11px]">Đã chốt sổ lúc 18:15</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      <div className="w-7 h-7 rounded-full bg-indigo-500 text-white flex items-center justify-center text-xs font-bold border-2 border-white">AN</div>
                      <div className="w-7 h-7 rounded-full bg-sky-500 text-white flex items-center justify-center text-xs font-bold border-2 border-white">HA</div>
                      <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold border-2 border-white">NA</div>
                      <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold border-2 border-white">CH</div>
                    </div>
                    <span className="text-xs text-slate-500 font-medium">+14 học sinh khác đã có mặt</span>
                  </div>
                </div>
              </div>

              {/* Floating Element 1: VietQR Payment Success (Top Right) */}
              <motion.div
                animate={{ y: [-4, 4, -4] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-4 -right-4 bg-white/95 backdrop-blur-md rounded-2xl border border-emerald-200/90 shadow-xl p-3.5 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-emerald-700">+1.500.000đ</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-800">VietQR Napas247</div>
                  <div className="text-[10px] text-slate-500">Phụ huynh An đã chuyển khoản</div>
                </div>
              </motion.div>

              {/* Floating Element 2: Automated Quiz Graded (Bottom Left) */}
              <motion.div
                animate={{ y: [4, -4, 4] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-4 -left-4 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-xl p-3.5 flex items-center gap-3 border border-slate-800"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/30">
                  <Zap className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <div className="text-xs font-bold flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Chấm xong 18 bài
                  </div>
                  <div className="text-[11px] font-medium text-slate-200">Thời gian xử lý: 0.18s</div>
                  <div className="text-[10px] text-slate-400">Đã cập nhật vào portal học sinh</div>
                </div>
              </motion.div>

            </motion.div>
          </div>
        </section>

        {/* Live Metrics Counter Banner */}
        <section className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white py-10 px-6 border-y border-indigo-950">
          <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
            
            <div className="flex items-center gap-4 justify-center md:justify-start">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl lg:text-3xl font-black text-white">99.8%</div>
                <div className="text-xs font-medium text-slate-300">Tỷ lệ chuyên cần ghi nhận</div>
              </div>
            </div>

            <div className="flex items-center gap-4 justify-center md:justify-start">
              <div className="w-12 h-12 rounded-xl bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl lg:text-3xl font-black text-white">100%</div>
                <div className="text-xs font-medium text-slate-300">Chuẩn hóa VietQR Napas247</div>
              </div>
            </div>

            <div className="flex items-center gap-4 justify-center md:justify-start">
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl lg:text-3xl font-black text-white">15+ Giờ</div>
                <div className="text-xs font-medium text-slate-300">Tiết kiệm mỗi tháng/giáo viên</div>
              </div>
            </div>

            <div className="flex items-center gap-4 justify-center md:justify-start">
              <div className="w-12 h-12 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl lg:text-3xl font-black text-white">Google Sync</div>
                <div className="text-xs font-medium text-slate-300">Bảo mật OAuth & Calendar 2 chiều</div>
              </div>
            </div>

          </div>
        </section>

        {/* Core Features - Vivid Bento Grid */}
        <section id="features" className="py-24 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            
            <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                HỆ THỐNG TÍNH NĂNG TOÀN DIỆN
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Mọi công cụ bạn cần để quản trị lớp học chuyên nghiệp
              </h2>
              <p className="text-slate-600 text-base sm:text-lg">
                Tối ưu từng giây thao tác, mang lại trải nghiệm tiện nghi và minh bạch nhất cho cả gia sư, học sinh và phụ huynh.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              
              {/* Feature 1: Attendance */}
              <div className="group bg-gradient-to-b from-white to-emerald-50/30 border border-slate-200/90 hover:border-emerald-300 rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/5 flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                    <Users className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2.5">Điểm danh 1-chạm & Streak</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    Ghi nhận trạng thái có mặt, vắng phép, muộn chỉ với một cú chạm. Tự động cộng chuỗi ngày chuyên cần (Streak) tạo động lực học tập.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600">
                  <span>Có thông báo tự động</span>
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>

              {/* Feature 2: Auto Quiz Grading */}
              <div className="group bg-gradient-to-b from-white to-indigo-50/30 border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:shadow-indigo-500/5 flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                    <CheckSquare className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2.5">Chấm trắc nghiệm tự động</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    Tạo đề trắc nghiệm trực tuyến hoặc import ma trận đáp án. Học sinh nộp bài là có ngay điểm số, phổ điểm và giải thích chi tiết.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-600">
                  <span>Khớp đáp án trong 0.2s</span>
                  <Zap className="w-4 h-4" />
                </div>
              </div>

              {/* Feature 3: VietQR Napas247 */}
              <div className="group bg-gradient-to-b from-white to-sky-50/30 border border-slate-200/90 hover:border-sky-300 rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:shadow-sky-500/5 flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                    <DollarSign className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2.5">Hóa đơn VietQR chuẩn Napas</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    Tự động tính toán số buổi học thực tế, trừ buổi nghỉ có phép và sinh mã QR chuyển khoản chính xác tới từng đồng.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-600">
                  <span>Hơn 50 ngân hàng hỗ trợ</span>
                  <QrCode className="w-4 h-4" />
                </div>
              </div>

              {/* Feature 4: Google Calendar 2-way */}
              <div className="group bg-gradient-to-b from-white to-amber-50/30 border border-slate-200/90 hover:border-amber-300 rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:shadow-amber-500/5 flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2.5">Đồng bộ Google Calendar 2 chiều</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    Tự động đẩy toàn bộ lịch dạy lên Google Calendar của bạn, cảnh báo trùng lịch dạy và gửi thông báo nhắc trước giờ lên lớp 30 phút.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-600">
                  <span>Google OAuth 2.0 an toàn</span>
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>

              {/* Feature 5: Dedicated Portals */}
              <div className="group bg-gradient-to-b from-white to-violet-50/30 border border-slate-200/90 hover:border-violet-300 rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:shadow-violet-500/5 flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-violet-500/10 text-violet-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                    <Laptop className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2.5">Cổng Phụ huynh & Học sinh</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    Không gian tra cứu riêng biệt qua link mã hóa. Phụ huynh theo dõi sự tiến bộ, nhận xét của gia sư và lịch đóng tiền minh bạch.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-violet-600">
                  <span>Không cần cài app phức tạp</span>
                  <Smartphone className="w-4 h-4" />
                </div>
              </div>

              {/* Feature 6: Finance & Salary Analytics */}
              <div className="group bg-gradient-to-b from-white to-rose-50/30 border border-slate-200/90 hover:border-rose-300 rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:shadow-rose-500/5 flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2.5">Báo cáo Tài chính & Doanh thu</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    Thống kê trực quan thu nhập theo tháng, xuất phiếu lương, theo dõi chi tiêu cá nhân và lưu trữ lịch sử giao dịch an toàn.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-rose-600">
                  <span>Biểu đồ thời gian thực</span>
                  <PieChart className="w-4 h-4" />
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Interactive 3D Simulation Workspace */}
        <section id="interactive" ref={showcaseRef} className="py-24 px-6 max-w-7xl mx-auto overflow-hidden">
          
          <div className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold mb-3">
                <Box className="w-3.5 h-3.5 text-indigo-600" />
                KHÔNG GIAN LÀM VIỆC TƯƠNG TÁC 3D
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Thử nghiệm quy trình quản lý thực tế
              </h2>
              <p className="text-slate-600 max-w-xl text-base mt-2">
                Nhấp vào các nghiệp vụ bên dưới để trải nghiệm cách TutorFlow giải quyết công việc hàng ngày của bạn.
              </p>
            </div>
            
            {/* Interactive Module Tabs */}
            <div className="flex flex-wrap gap-2 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200/90 shadow-2xs">
              {[
                { id: 1, label: 'Điểm danh 1-chạm', icon: Users, color: 'text-emerald-600' },
                { id: 2, label: 'Chấm trắc nghiệm', icon: CheckSquare, color: 'text-indigo-600' },
                { id: 3, label: 'Thanh toán VietQR', icon: DollarSign, color: 'text-sky-600' },
                { id: 4, label: 'Lịch Google Sync', icon: Calendar, color: 'text-amber-600' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTool(tab.id); setIsAutoPlay(false); }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    activeTool === tab.id 
                      ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <tab.icon className={`w-3.5 h-3.5 ${tab.color}`} />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3D Perspective Box */}
          <motion.div 
            style={{ rotateX, rotateY, scale, perspective: 1500, transformStyle: 'preserve-3d' }}
            className="w-full max-w-5xl mx-auto min-h-[460px] bg-white border border-slate-200/90 rounded-3xl shadow-2xl relative p-6 sm:p-8"
          >
            {/* Soft border accent */}
            <div className="absolute inset-0 rounded-3xl pointer-events-none ring-1 ring-inset ring-slate-900/5"></div>
            
            <div className="w-full h-full border border-slate-100 rounded-2xl bg-gradient-to-b from-slate-50 to-white overflow-hidden shadow-inner p-6">
              
              <AnimatePresence mode="wait">
                
                {/* 1. Điểm danh tương tác */}
                {activeTool === 1 && (
                  <motion.div
                    key="tab-1"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">Mô phỏng lớp học</span>
                          <span className="text-xs text-slate-400">Thử click vào tên học sinh để đổi trạng thái</span>
                        </div>
                        <h4 className="text-lg font-bold text-slate-900 mt-1">Lớp Tiếng Anh Giao Tiếp K2</h4>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                          Có mặt: {demoAttendance.filter(s => s.status === 'present').length}/{demoAttendance.length}
                        </div>
                        <div className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
                          Có phép: {demoAttendance.filter(s => s.status === 'excused').length}
                        </div>
                      </div>
                    </div>

                    {/* Student List */}
                    <div className="grid sm:grid-cols-2 gap-3">
                      {demoAttendance.map((student) => (
                        <div 
                          key={student.id}
                          onClick={() => toggleAttendanceStatus(student.id)}
                          className="cursor-pointer bg-white border border-slate-200/80 hover:border-indigo-300 rounded-xl p-3.5 flex items-center justify-between transition-all hover:shadow-sm select-none"
                        >
                          <div className="flex items-center gap-3">
                            <div className="text-2xl">{student.avatar}</div>
                            <div>
                              <div className="font-bold text-sm text-slate-900">{student.name}</div>
                              <div className="text-xs text-amber-600 font-semibold flex items-center gap-1">
                                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                                Chuỗi {student.streak} buổi
                              </div>
                            </div>
                          </div>
                          <div>
                            {student.status === 'present' && (
                              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1">
                                <Check className="w-3 h-3" /> Có mặt
                              </span>
                            )}
                            {student.status === 'excused' && (
                              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                                Nghỉ phép
                              </span>
                            )}
                            {student.status === 'absent' && (
                              <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                                Vắng mặt
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between text-xs text-indigo-900 font-medium">
                      <span className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        Trạng thái điểm danh được đồng bộ tức thì lên cổng tra cứu của phụ huynh.
                      </span>
                    </div>
                  </motion.div>
                )}

                {/* 2. Chấm trắc nghiệm tương tác */}
                {activeTool === 2 && (
                  <motion.div
                    key="tab-2"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold">Chấm bài thông minh</span>
                        <h4 className="text-lg font-bold text-slate-900 mt-1">Đề kiểm tra 15 phút: Hàm số lũy thừa & Logarit</h4>
                      </div>
                      <span className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs font-bold">
                        Đã chấm: 10/10 điểm
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                      <div className="text-sm font-bold text-slate-800">
                        Câu hỏi 1: Tập xác định của hàm số y = log₂(x - 3) là?
                      </div>

                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {[
                          { id: 0, label: 'A. (3; +∞)', correct: true },
                          { id: 1, label: 'B. [3; +∞)', correct: false },
                          { id: 2, label: 'C. (-∞; 3)', correct: false },
                          { id: 3, label: 'D. R \\ {3}', correct: false }
                        ].map((opt) => (
                          <div
                            key={opt.id}
                            onClick={() => setSelectedAnswer(opt.id)}
                            className={`p-3 rounded-lg border text-xs font-semibold cursor-pointer transition-all flex items-center justify-between ${
                              opt.correct 
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900' 
                                : selectedAnswer === opt.id 
                                ? 'bg-rose-50 border-rose-200 text-rose-900' 
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {opt.correct && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                          </div>
                        ))}
                      </div>

                      <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                        <span className="font-bold">Giải thích:</span> Biểu thức dưới dấu logarit phải lớn hơn 0, tức là x - 3 &gt; 0 ⇔ x &gt; 3. Đáp án chính xác là A.
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* 3. Thanh toán VietQR tương tác */}
                {activeTool === 3 && (
                  <motion.div
                    key="tab-3"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">Hóa đơn điện tử</span>
                        <h4 className="text-lg font-bold text-slate-900 mt-1">Phiếu thu học phí Tháng 08/2026</h4>
                      </div>
                      <span className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Chuẩn Napas247
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-12 gap-6 items-center">
                      <div className="sm:col-span-4 flex flex-col items-center bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                        {/* Simulated QR */}
                        <div className="w-36 h-36 bg-slate-900 rounded-lg p-2 flex flex-col items-center justify-center text-white relative">
                          <QrCode className="w-28 h-28 text-white" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-8 h-8 bg-white rounded-md p-1 shadow-sm flex items-center justify-center">
                              <img src="/icon.svg" alt="TF" className="w-full h-full object-contain" />
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-slate-600 mt-2">Quét bằng App Ngân hàng</span>
                      </div>

                      <div className="sm:col-span-8 space-y-3">
                        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-500">Học sinh:</span>
                            <span className="font-bold text-slate-900">Nguyễn Minh An (Lớp 12A1)</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-500">Số buổi học thực tế:</span>
                            <span className="font-bold text-slate-900">12 buổi × 150.000đ</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-500">Trừ 1 buổi nghỉ phép:</span>
                            <span className="font-bold text-emerald-600">-150.000đ</span>
                          </div>
                          <div className="pt-2 border-t border-slate-100 flex justify-between items-baseline">
                            <span className="text-xs font-bold text-slate-700">Tổng thanh toán:</span>
                            <span className="text-lg font-black text-indigo-700">1.650.000đ</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* 4. Google Calendar tương tác */}
                {activeTool === 4 && (
                  <motion.div
                    key="tab-4"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">Lịch thông minh</span>
                        <h4 className="text-lg font-bold text-slate-900 mt-1">Đồng bộ lịch dạy Google Calendar</h4>
                      </div>
                      <span className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-bold flex items-center gap-1">
                        <RefreshCw className="w-3.5 h-3.5 text-indigo-600 animate-spin" /> Realtime 2 chiều
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="bg-white border border-indigo-200 rounded-xl p-3.5">
                        <div className="flex items-center justify-between text-xs font-bold text-indigo-600 mb-1">
                          <span>Hôm nay (Thứ 3)</span>
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        </div>
                        <div className="text-sm font-bold text-slate-900">Toán 12 Chuyên</div>
                        <div className="text-xs text-slate-500 mt-1">18:00 - 19:30 • Phòng A1</div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                          <span>Ngày mai (Thứ 4)</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900">Lý 11 Cơ Bản</div>
                        <div className="text-xs text-slate-500 mt-1">19:30 - 21:00 • Online Meet</div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                          <span>Thứ 5</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900">Toán 12 Chuyên</div>
                        <div className="text-xs text-slate-500 mt-1">18:00 - 19:30 • Phòng A1</div>
                      </div>
                    </div>

                    <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-center gap-3 text-xs text-amber-900">
                      <BellRing className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      <span>Thông báo tự động gửi trước mỗi ca dạy 30 phút để giáo viên và học sinh chuẩn bị tài liệu.</span>
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </motion.div>
        </section>

        {/* Workflow Comparison Section (Before & After) */}
        <section id="workflow" className="py-24 bg-gradient-to-b from-slate-50 via-indigo-50/20 to-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            
            <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                HIỆU QUẢ CHUYỂN ĐỔI SỐ
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Sự khác biệt vượt trội khi dùng TutorFlow
              </h2>
              <p className="text-slate-600 text-base sm:text-lg">
                So sánh giữa phương pháp ghi chép thủ công và quy trình số hóa tự động 100%.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
              
              {/* Old Way */}
              <div className="bg-white border border-rose-200/90 rounded-2xl p-7 shadow-xs relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-400"></div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                    ✕
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Cách quản lý truyền thống</h3>
                </div>

                <ul className="space-y-4 text-sm text-slate-600">
                  <li className="flex items-start gap-3">
                    <span className="text-rose-500 font-bold mt-0.5">✕</span>
                    <span>Sổ tay hoặc bảng tính Excel phân mảnh, dễ mất dữ liệu khi đổi máy.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-rose-500 font-bold mt-0.5">✕</span>
                    <span>Quên số buổi học thực tế, nhầm lẫn khi học sinh xin nghỉ phép.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-rose-500 font-bold mt-0.5">✕</span>
                    <span>Ngại nhắc học phí từng phụ huynh, mất nhiều thời gian đối soát sao kê.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-rose-500 font-bold mt-0.5">✕</span>
                    <span>Chấm bài trắc nghiệm thủ công từng câu, mất 1-2 tiếng mỗi tối.</span>
                  </li>
                </ul>
              </div>

              {/* TutorFlow Way */}
              <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-7 shadow-xl relative overflow-hidden border border-indigo-800">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-400 to-sky-400"></div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold border border-emerald-500/40">
                    ✓
                  </div>
                  <h3 className="text-lg font-bold text-white">Với TutorFlow v1.11.1</h3>
                </div>

                <ul className="space-y-4 text-sm text-slate-200">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>Dữ liệu lưu trữ Cloud Firebase an toàn, truy cập mọi lúc trên điện thoại và PC.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>Điểm danh 1 chạm, tự động trừ tiền buổi nghỉ có phép chính xác tuyệt đối.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>Mã VietQR tự điền số tiền và nội dung, phụ huynh quét là xong trong 3 giây.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>Hệ thống tự động chấm điểm và gửi nhận xét đến phụ huynh tức thì.</span>
                  </li>
                </ul>
              </div>

            </div>
          </div>
        </section>

        {/* ROI Calculator Section */}
        <section id="roi" className="py-24 bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-6">
            
            <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                MÁY TÍNH TIẾT KIỆM THỜI GIAN & TÀI CHÍNH
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Ước tính giá trị bạn nhận được mỗi tháng
              </h2>
              <p className="text-slate-600 text-base sm:text-lg">
                Kéo các thanh trượt theo quy mô lớp học của bạn để xem số giờ tiết kiệm dự kiến.
              </p>
            </div>

            <div className="bg-slate-50/90 border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-sm">
              <div className="grid md:grid-cols-12 gap-10 items-center">
                
                {/* Sliders Form */}
                <div className="md:col-span-7 space-y-7">
                  
                  {/* Slider 1: Students */}
                  <div>
                    <div className="flex justify-between items-center text-sm font-bold text-slate-800 mb-2">
                      <label className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-indigo-600" />
                        <span>Tổng số học sinh quản lý:</span>
                      </label>
                      <span className="px-3 py-1 rounded-md bg-indigo-50 text-indigo-700 font-extrabold text-sm border border-indigo-100">
                        {studentCount} học sinh
                      </span>
                    </div>
                    <input 
                      type="range" min="5" max="150" value={studentCount} 
                      onChange={(e) => setStudentCount(Number(e.target.value))}
                      className="w-full accent-indigo-600 h-2.5 bg-slate-200 rounded-full appearance-none outline-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-slate-400 font-medium mt-1">
                      <span>5 hs</span>
                      <span>50 hs</span>
                      <span>150 hs</span>
                    </div>
                  </div>

                  {/* Slider 2: Tuition */}
                  <div>
                    <div className="flex justify-between items-center text-sm font-bold text-slate-800 mb-2">
                      <label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-emerald-600" />
                        <span>Học phí trung bình / học sinh:</span>
                      </label>
                      <span className="px-3 py-1 rounded-md bg-emerald-50 text-emerald-700 font-extrabold text-sm border border-emerald-100">
                        {formatVND(tuitionPerStudent)}
                      </span>
                    </div>
                    <input 
                      type="range" min="300000" max="6000000" step="100000" value={tuitionPerStudent} 
                      onChange={(e) => setTuitionPerStudent(Number(e.target.value))}
                      className="w-full accent-emerald-600 h-2.5 bg-slate-200 rounded-full appearance-none outline-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-slate-400 font-medium mt-1">
                      <span>300.000đ</span>
                      <span>3.000.000đ</span>
                      <span>6.000.000đ</span>
                    </div>
                  </div>

                  {/* Slider 3: Classes Per Week */}
                  <div>
                    <div className="flex justify-between items-center text-sm font-bold text-slate-800 mb-2">
                      <label className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-amber-600" />
                        <span>Số ca dạy trong tuần:</span>
                      </label>
                      <span className="px-3 py-1 rounded-md bg-amber-50 text-amber-700 font-extrabold text-sm border border-amber-100">
                        {classesPerWeek} ca / tuần
                      </span>
                    </div>
                    <input 
                      type="range" min="1" max="25" value={classesPerWeek} 
                      onChange={(e) => setClassesPerWeek(Number(e.target.value))}
                      className="w-full accent-amber-600 h-2.5 bg-slate-200 rounded-full appearance-none outline-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-slate-400 font-medium mt-1">
                      <span>1 ca</span>
                      <span>12 ca</span>
                      <span>25 ca</span>
                    </div>
                  </div>

                </div>

                {/* Result Card */}
                <div className="md:col-span-5 bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-7 shadow-xl border border-indigo-800 space-y-6">
                  
                  <div>
                    <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-1">
                      Thời gian bạn tiết kiệm được
                    </div>
                    <div className="text-4xl font-black text-white flex items-baseline gap-2">
                      <span>{savedHours}</span>
                      <span className="text-base font-normal text-slate-300">giờ / tháng</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">Tương đương gần 2 ngày nghỉ trọn vẹn mỗi tháng!</p>
                  </div>

                  <div className="pt-4 border-t border-indigo-800/80">
                    <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-1">
                      Doanh thu vận hành an toàn
                    </div>
                    <div className="text-2xl font-black text-emerald-400">
                      {formatVND(monthlyRevenue)}
                      <span className="text-xs font-normal text-slate-300 ml-1">/ tháng</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Tránh 100% tình trạng sót học phí hoặc nhầm lẫn buổi học.</p>
                  </div>

                  <button
                    onClick={onStartLogin}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-sky-500 text-white font-bold text-sm hover:from-indigo-600 hover:to-sky-600 transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <span>Trải nghiệm ngay</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                </div>

              </div>
            </div>

          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-24 bg-slate-50/80 border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-6">
            
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                HỎI ĐÁP THƯỜNG GẶP
              </div>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Giải đáp mọi thắc mắc của bạn
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((faq, index) => (
                <div 
                  key={index}
                  className="bg-white border border-slate-200/90 rounded-xl overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4 font-bold text-slate-900 text-base hover:text-indigo-600 transition-colors"
                  >
                    <span>{faq.q}</span>
                    {openFaq === index ? (
                      <ChevronUp className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400 flex-shrink-0" />
                    )}
                  </button>

                  <AnimatePresence>
                    {openFaq === index && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3"
                      >
                        {faq.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

          </div>
        </section>

        {/* CTA Bottom Banner */}
        <section className="py-20 px-6 max-w-7xl mx-auto">
          <div className="relative rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-600 text-white p-8 sm:p-14 overflow-hidden shadow-2xl">
            {/* Background Decorative Shapes */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-white/10 rounded-full blur-2xl" />
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-80 h-80 bg-indigo-900/30 rounded-full blur-2xl" />

            <div className="relative z-10 max-w-2xl space-y-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold border border-white/25">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Bắt đầu hành trình số hóa lớp học
              </div>
              
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-tight">
                Sẵn sàng nâng tầm quản lý lớp học của bạn?
              </h2>

              <p className="text-slate-100 text-base sm:text-lg leading-relaxed">
                Tham gia cùng hàng trăm gia sư và giáo viên đang sử dụng TutorFlow để tiết kiệm thời gian, chuyên nghiệp hóa và an tâm tài chính.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <button
                  onClick={onStartLogin}
                  className="px-8 py-4 rounded-xl bg-white text-indigo-700 font-extrabold text-base hover:bg-slate-50 transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                >
                  <span>Đăng nhập trải nghiệm ngay</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 px-6 text-sm font-medium text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 p-1 flex items-center justify-center">
              <img src="/icon.svg" alt="TutorFlow Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="font-extrabold text-slate-900 text-base">TutorFlow</span>
              <p className="text-xs text-slate-400">Nền tảng quản lý dạy học & tài chính thông minh</p>
            </div>
          </div>

          <div className="text-xs text-slate-500 text-center">
            © 2026 TutorFlow. Bảo lưu mọi quyền. Phát triển cho giáo viên & gia sư Việt Nam.
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Version v1.11.4
          </div>

        </div>
      </footer>

    </div>
  );
}
