import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, CheckCircle, Shield, FileText, ArrowRight, Star, GraduationCap, Award, 
  TrendingUp, Calendar, ChevronRight, Users, CheckCircle2, Zap, BarChart3, Clock, 
  Sparkles, Calculator, Laptop, Smartphone, ChevronDown, Check, ExternalLink, Layers, 
  RefreshCw, Sliders, DollarSign, Flame, Bot, CheckSquare, ArrowUpRight, Play, Pause,
  PieChart as PieIcon, Lock, HeartHandshake, UserCheck, MessageSquare, HelpCircle,
  Eye, Compass, MousePointer, ScanLine
} from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'motion/react';

interface LandingPageProps {
  onStartLogin: () => void;
}

export default function LandingPage({ onStartLogin }: LandingPageProps) {
  // Active demo tool tab (1: Student & Attendance, 2: Auto Quiz, 3: Finance & VietQR, 4: Google Calendar)
  const [activeTool, setActiveTool] = useState<number>(1);
  const [isAutoPlay, setIsAutoPlay] = useState<boolean>(true);

  // 3D Mouse Parallax Tilt for Hero Card
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const heroCardRef = useRef<HTMLDivElement>(null);

  // ROI Calculator state
  const [studentCount, setStudentCount] = useState<number>(28);
  const [tuitionPerStudent, setTuitionPerStudent] = useState<number>(1500000);

  // Interactive Quiz State Demo
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({
    1: 'A', 2: 'B', 3: 'C', 4: 'A', 5: 'D'
  });
  const correctAnswers: Record<number, string> = { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'D' };
  
  // Attendance Demo State
  const [attendance, setAttendance] = useState<Record<number, boolean>>({
    1: true, 2: true, 3: false, 4: true, 5: true
  });

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(1);

  // Scroll Ref for Showcase Section
  const showcaseRef = useRef<HTMLDivElement>(null);
  
  // Scroll animation hooks
  const { scrollYProgress } = useScroll({
    target: showcaseRef,
    offset: ['start end', 'end start']
  });

  const smoothProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 20 });
  const perspectiveRotateX = useTransform(smoothProgress, [0, 0.5, 1], [15, 0, -15]);
  const cardScale = useTransform(smoothProgress, [0.1, 0.5, 0.9], [0.96, 1.02, 0.96]);

  // Mouse move handler for 3D hero tilt
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!heroCardRef.current) return;
    const rect = heroCardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setMousePos({ x, y });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0 });
  };

  // Auto rotate tools if autoplay is enabled
  useEffect(() => {
    if (!isAutoPlay) return;
    const interval = setInterval(() => {
      if (document.hidden) return;
      setActiveTool((prev) => (prev % 4) + 1);
    }, 4000);
    return () => clearInterval(interval);
  }, [isAutoPlay]);

  // Scroll detection to transform active tool as user scrolls inside showcase section
  useEffect(() => {
    const handleScroll = () => {
      if (!showcaseRef.current) return;
      const rect = showcaseRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      
      if (rect.top <= viewportHeight * 0.7 && rect.bottom >= viewportHeight * 0.3) {
        const totalHeight = rect.height;
        const scrolled = viewportHeight * 0.7 - rect.top;
        const progress = Math.min(Math.max(scrolled / totalHeight, 0), 1);
        
        if (progress < 0.25 && activeTool !== 1 && !isAutoPlay) setActiveTool(1);
        else if (progress >= 0.25 && progress < 0.5 && activeTool !== 2 && !isAutoPlay) setActiveTool(2);
        else if (progress >= 0.5 && progress < 0.75 && activeTool !== 3 && !isAutoPlay) setActiveTool(3);
        else if (progress >= 0.75 && activeTool !== 4 && !isAutoPlay) setActiveTool(4);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeTool, isAutoPlay]);

  // Format currency helper
  const formatVND = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const calculatedRevenue = studentCount * tuitionPerStudent;
  const savedHours = Math.round(studentCount * 0.9 + 10);

  const quizScore = Object.keys(quizAnswers).reduce((acc, qId) => {
    const id = Number(qId);
    return quizAnswers[id] === correctAnswers[id] ? acc + 2 : acc;
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-sky-500 selection:text-white flex flex-col justify-between overflow-x-hidden relative">
      
      {/* Light Theme Clean Grid Pattern & Ambient 3D Glowing Blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[radial-gradient(#e2e8f0_1.2px,transparent_1.2px)] [background-size:28px_28px] opacity-70">
        <motion.div 
          animate={{ 
            scale: [1, 1.25, 1],
            opacity: [0.35, 0.55, 0.35],
            x: [0, 40, 0],
            y: [0, -30, 0]
          }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 -left-32 w-[550px] h-[550px] bg-sky-200/60 rounded-full blur-[130px]"
        />
        <motion.div 
          animate={{ 
            scale: [1.2, 1, 1.2],
            opacity: [0.25, 0.45, 0.25],
            x: [0, -40, 0],
            y: [0, 50, 0]
          }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1/3 -right-32 w-[600px] h-[600px] bg-indigo-200/50 rounded-full blur-[140px]"
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.3, 1],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-10 left-1/3 w-[650px] h-[650px] bg-teal-200/40 rounded-full blur-[150px]"
        />
      </div>

      {/* Sticky Header Navigation (White Theme Glass) */}
      <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-8 py-3.5 transition-all shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <motion.div 
              whileHover={{ rotate: 12, scale: 1.08 }}
              className="p-0.5 rounded-2xl shadow-lg shadow-sky-500/25 ring-1 ring-white/50 overflow-hidden"
            >
              <img src="/icon.svg" alt="TutorFlow Logo" className="w-9 h-9 rounded-xl object-contain" />
            </motion.div>
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-sky-700 bg-clip-text text-transparent">
                TutorFlow
              </span>
              <span className="text-[10px] font-bold text-sky-600 tracking-wider uppercase">Smart Tutor Platform</span>
            </div>

            {/* Version Badge */}
            <div className="hidden sm:flex items-center gap-1.5 ml-3 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>v1.21.5</span>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-bold text-slate-600">
            <a href="#features" className="hover:text-sky-600 transition-colors">Tính Năng</a>
            <a href="#3d-showcase" className="hover:text-sky-600 transition-colors">Trình Diễn 3D</a>
            <a href="#roi-calculator" className="hover:text-sky-600 transition-colors">Tính Hiệu Quả (ROI)</a>
            <a href="#testimonials" className="hover:text-sky-600 transition-colors">Đánh Giá</a>
            <a href="#faq" className="hover:text-sky-600 transition-colors">Hỏi Đáp</a>
          </nav>
          
          <div className="flex items-center gap-3">
            <button
              onClick={onStartLogin}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-sky-500/20 hover:shadow-lg hover:shadow-sky-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer border border-white/20"
            >
              <span>Đăng nhập / Đăng ký</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-grow relative z-10">
        
        {/* HERO SECTION WITH 3D PERSPECTIVE TILT STAGE */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-20 pb-20 grid lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
            
            {/* Top Tagline */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 bg-sky-50 border border-sky-200/80 rounded-full py-2 px-4 text-xs font-bold text-sky-800 shadow-xs backdrop-blur-md"
            >
              <Sparkles className="w-4 h-4 text-sky-600" />
              <span>Nền Tảng Quản Lý Dạy Học & Tài Chính Hàng Đầu 4.0</span>
            </motion.div>
            
            {/* Main Headline */}
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 leading-[1.15] tracking-tight"
            >
              Quản lý lớp học thông minh & tối ưu tài chính cùng{' '}
              <span className="bg-gradient-to-r from-sky-600 via-teal-600 to-indigo-600 bg-clip-text text-transparent underline decoration-sky-300 decoration-wavy decoration-2 underline-offset-8">
                TutorFlow
              </span>
            </motion.h1>
            
            {/* Sub-paragraph */}
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-base sm:text-lg text-slate-600 font-medium leading-relaxed max-w-2xl mx-auto lg:mx-0"
            >
              Giải pháp toàn diện hỗ trợ Gia sư, Giáo viên tự do & Trung tâm quản lý học sinh, tự động hóa điểm danh, giao bài tập trắc nghiệm tự chấm, đồng bộ Google Lịch và kiểm soát học phí VietQR tự động.
            </motion.p>

            {/* Action Buttons */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start"
            >
              <button
                onClick={onStartLogin}
                className="px-8 py-4 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-black text-base shadow-xl shadow-sky-500/25 hover:scale-[1.03] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer border border-white/30"
              >
                <span>Bắt đầu miễn phí ngay</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              
              <a
                href="#3d-showcase"
                className="px-8 py-4 rounded-2xl bg-white border border-slate-200 text-slate-800 hover:text-sky-700 font-bold text-base hover:bg-slate-50 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Compass className="w-5 h-5 text-sky-600" />
                <span>Trải nghiệm Trình diễn 3D</span>
              </a>
            </motion.div>

            {/* Live Stats Ticker */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-200/80"
            >
              <div className="bg-white/80 p-3.5 rounded-2xl border border-slate-200/80 text-center lg:text-left shadow-xs">
                <span className="text-2xl font-black text-sky-600 block">10,000+</span>
                <span className="text-[11px] font-bold text-slate-500 uppercase">Buổi học đã quản lý</span>
              </div>
              <div className="bg-white/80 p-3.5 rounded-2xl border border-slate-200/80 text-center lg:text-left shadow-xs">
                <span className="text-2xl font-black text-emerald-600 block">99.8%</span>
                <span className="text-[11px] font-bold text-slate-500 uppercase">Chính xác học phí</span>
              </div>
              <div className="bg-white/80 p-3.5 rounded-2xl border border-slate-200/80 text-center lg:text-left shadow-xs">
                <span className="text-2xl font-black text-indigo-600 block">0.5 Giây</span>
                <span className="text-[11px] font-bold text-slate-500 uppercase">Chấm xong trắc nghiệm</span>
              </div>
              <div className="bg-white/80 p-3.5 rounded-2xl border border-slate-200/80 text-center lg:text-left shadow-xs">
                <span className="text-2xl font-black text-purple-600 block">100%</span>
                <span className="text-[11px] font-bold text-slate-500 uppercase">Chuẩn Google OAuth</span>
              </div>
            </motion.div>
          </div>

          {/* Right Column: 3D Interactive Mouse-Parallax Card Stage */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="lg:col-span-5 relative perspective-[1200px]"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            {/* Ambient 3D Glow Backing */}
            <div className="absolute -inset-2 bg-gradient-to-tr from-sky-400 via-indigo-400 to-teal-300 rounded-[36px] opacity-25 blur-2xl animate-pulse"></div>

            {/* 3D Tilting Card Container */}
            <motion.div
              ref={heroCardRef}
              style={{
                transformStyle: 'preserve-3d',
                rotateY: mousePos.x * 20,
                rotateX: -mousePos.y * 20,
              }}
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              className="relative bg-white/90 backdrop-blur-2xl border border-slate-200/80 rounded-[32px] p-6 shadow-[0_20px_50px_rgba(8,_112,_184,_0.12)] space-y-5 transition-all duration-300 hover:shadow-[0_40px_80px_rgba(14,_165,_233,_0.2)] hover:border-sky-300"
            >
              
              {/* Header inside mock - pops out a bit */}
              <div 
                className="flex items-center justify-between pb-4 border-b border-slate-100 transition-transform duration-300"
                style={{ transform: 'translateZ(30px)' }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50 border border-sky-200 text-sky-600 flex items-center justify-center font-black shadow-md shadow-sky-500/10">
                    12A
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">Lớp Luyện Thi THPT QG Toán</h3>
                    <p className="text-xs text-slate-500 font-semibold">Sĩ số: 18 Học sinh • Lịch: T3 - T5 (18:00)</p>
                  </div>
                </div>
                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black px-3 py-1.5 rounded-full border border-emerald-200 shadow-sm flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  Đang diễn ra
                </span>
              </div>

              {/* Live floating metric 1 with 3D Translation */}
              <div 
                className="bg-gradient-to-br from-white to-sky-50/80 p-5 rounded-2xl border border-sky-100 space-y-3 shadow-lg shadow-sky-900/5 transition-transform duration-300"
                style={{ transform: 'translateZ(50px)' }}
              >
                <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    Thu học phí tháng này
                  </span>
                  <span className="text-emerald-700 font-black text-sm bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">18.500.000 VNĐ</span>
                </div>
                <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden shadow-inner">
                  <motion.div 
                    initial={{ width: '0%' }}
                    animate={{ width: '88%' }}
                    transition={{ duration: 1.5, ease: 'easeOut', delay: 0.5 }}
                    className="bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-500 h-full rounded-full relative"
                  >
                    <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                  </motion.div>
                </div>
                <div className="flex justify-between text-[10px] font-bold text-slate-500">
                  <span>Đã hoàn thành 16/18 học sinh</span>
                  <span className="text-amber-600">Còn 2 học sinh chưa đóng</span>
                </div>
              </div>

              {/* 3D Floating Grid Items */}
              <div 
                className="grid grid-cols-2 gap-3 transition-transform duration-300"
                style={{ transform: 'translateZ(40px)' }}
              >
                <div className="bg-gradient-to-br from-sky-50 to-white border border-sky-200/80 p-3.5 rounded-2xl flex items-center gap-3 shadow-md shadow-sky-500/5 hover:-translate-y-1 transition-transform">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-sky-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-sky-500/20">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 block uppercase">Quiz Toán 12</span>
                    <span className="text-xs font-black text-sky-800">18/18 Đã nộp</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-indigo-50 to-white border border-indigo-200/80 p-3.5 rounded-2xl flex items-center gap-3 shadow-md shadow-indigo-500/5 hover:-translate-y-1 transition-transform">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 block uppercase">Google Calendar</span>
                    <span className="text-xs font-black text-indigo-800">Đã đồng bộ</span>
                  </div>
                </div>
              </div>

              {/* Floating 3D Toast Badge */}
              <motion.div 
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transform: 'translateZ(70px)' }}
                className="bg-white/95 backdrop-blur-md border border-emerald-200 p-3.5 rounded-2xl flex items-center justify-between text-xs text-slate-800 shadow-xl shadow-emerald-500/15"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200 shrink-0">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
                  </div>
                  <span className="font-bold text-[11px] text-slate-700">Vừa nhận học phí từ PH Minh An</span>
                </div>
                <span className="text-emerald-700 font-black text-[12px] bg-gradient-to-r from-emerald-50 to-teal-50 px-2.5 py-1 rounded-lg border border-emerald-200 shadow-sm">
                  +1.200.000đ
                </span>
              </motion.div>

              {/* Interactive mouse hint indicator */}
              <div 
                className="text-[10px] font-bold text-slate-400 text-center flex items-center justify-center gap-1.5 pt-2 transition-transform duration-300"
                style={{ transform: 'translateZ(20px)' }}
              >
                <MousePointer className="w-3 h-3 text-sky-500" />
                <span>Di chuột qua khung để cảm nhận chiều sâu 3D</span>
              </div>

            </motion.div>
          </motion.div>
        </section>

        {/* CORE FEATURES GRID (WHITE THEME 3D CARDS) */}
        <section id="features" className="py-20 bg-white border-y border-slate-200/80 relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
              <span className="text-xs font-extrabold tracking-widest text-sky-700 uppercase bg-sky-50 px-3.5 py-1.5 rounded-full border border-sky-200">
                Hệ Sinh Thái Toàn Diện
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Mọi công cụ bạn cần trên một nền tảng duy nhất
              </h2>
              <p className="text-slate-600 font-medium text-sm sm:text-base leading-relaxed">
                TutorFlow giúp bạn giảm bớt 90% các tác vụ quản lý thủ công hàng ngày, từ điểm danh, chấm bài tập đến kiểm soát công nợ và thu học phí.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              
              {/* Feature Card 1 */}
              <motion.div 
                whileHover={{ y: -8, scale: 1.02 }}
                className="bg-slate-50/80 rounded-3xl border border-slate-200/90 p-6 space-y-4 hover:bg-white hover:border-sky-400 hover:shadow-xl hover:shadow-sky-500/10 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-sky-500 text-white flex items-center justify-center shadow-md shadow-sky-500/30 group-hover:scale-110 transition-transform">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-900">Quản Lý Học Sinh & Lớp</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                  Quản lý danh sách học sinh, lộ trình học tập, nhận xét chi tiết sau buổi học, điểm danh và lưu trữ lịch sử tham gia.
                </p>
              </motion.div>

              {/* Feature Card 2 */}
              <motion.div 
                whileHover={{ y: -8, scale: 1.02 }}
                className="bg-slate-50/80 rounded-3xl border border-slate-200/90 p-6 space-y-4 hover:bg-white hover:border-indigo-400 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/30 group-hover:scale-110 transition-transform">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-900">Bài Tập Trắc Nghiệm Tự Chấm</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                  Tạo đề thi trắc nghiệm online, hệ thống tự động chấm điểm, tính tỷ lệ đúng/sai và gửi thông báo kết quả tức thì.
                </p>
              </motion.div>

              {/* Feature Card 3 */}
              <motion.div 
                whileHover={{ y: -8, scale: 1.02 }}
                className="bg-slate-50/80 rounded-3xl border border-slate-200/90 p-6 space-y-4 hover:bg-white hover:border-emerald-400 hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-900">Báo Cáo Tài Chính & VietQR</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                  Theo dõi công nợ học phí, tự động tính lương gia sư, tạo hóa đơn trực quan và mã VietQR chuyển khoản chính xác từng đồng.
                </p>
              </motion.div>

              {/* Feature Card 4 */}
              <motion.div 
                whileHover={{ y: -8, scale: 1.02 }}
                className="bg-slate-50/80 rounded-3xl border border-slate-200/90 p-6 space-y-4 hover:bg-white hover:border-purple-400 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/30 group-hover:scale-110 transition-transform">
                  <Calendar className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-900">Đồng Bộ Google Calendar</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                  Kết nối trực tiếp Google OAuth để đồng bộ lịch dạy định kỳ, tự động gửi nhắc nhở giúp gia sư không bao giờ trùng lịch.
                </p>
              </motion.div>

            </div>
          </div>
        </section>

        {/* SCROLL-DRIVEN TOOL SHOWCASE SECTION (WHITE THEME 3D STAGE) */}
        <section 
          id="3d-showcase" 
          ref={showcaseRef}
          className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative scroll-mt-20"
        >
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
            <span className="text-xs font-extrabold tracking-widest text-indigo-700 uppercase bg-indigo-50 px-3.5 py-1.5 rounded-full border border-indigo-200">
              Trình Diễn Công Cụ Khả Năng Cuộn (3D Showcase)
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Tự động thay đổi Layout & Giao diện khi bạn lướt xuống
            </h2>
            <p className="text-slate-600 font-medium text-sm sm:text-base">
              Khi bạn lướt cuộn trang web hoặc bấm chọn từng tính năng bên dưới, màn hình thiết bị 3D sẽ thay đổi giao diện và nội dung tương tác trực tiếp!
            </p>
          </div>

          {/* Interactive Navigation Tabs for Tools */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-8">
            {[
              { id: 1, label: '1. Điểm danh & Lớp học', icon: Users, color: 'text-sky-600 border-sky-300' },
              { id: 2, label: '2. Quiz & Auto-Grading', icon: CheckSquare, color: 'text-indigo-600 border-indigo-300' },
              { id: 3, label: '3. Tài chính & VietQR', icon: DollarSign, color: 'text-emerald-600 border-emerald-300' },
              { id: 4, label: '4. Google Calendar OAuth', icon: Calendar, color: 'text-purple-600 border-purple-300' },
            ].map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  onClick={() => {
                    setActiveTool(tool.id);
                    setIsAutoPlay(false);
                  }}
                  className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer flex items-center gap-2 border ${
                    isActive 
                      ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-lg shadow-sky-500/20 border-sky-400 scale-105' 
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900 shadow-2xs'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  <span>{tool.label}</span>
                </button>
              );
            })}

            {/* Auto Play Toggle button */}
            <button
              onClick={() => setIsAutoPlay(!isAutoPlay)}
              className={`p-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                isAutoPlay 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-2xs' 
                  : 'bg-white text-slate-500 border-slate-200'
              }`}
              title={isAutoPlay ? 'Đang tự động chuyển' : 'Tạm dừng tự động chuyển'}
            >
              {isAutoPlay ? <Pause className="w-4 h-4 text-emerald-600" /> : <Play className="w-4 h-4 text-slate-400" />}
              <span className="hidden sm:inline">{isAutoPlay ? 'Tự động' : 'Thủ công'}</span>
            </button>
          </div>

          {/* Interactive 3D Device Container */}
          <motion.div 
            style={{
              scale: cardScale,
              rotateX: perspectiveRotateX,
              transformStyle: 'preserve-3d',
            }}
            className="bg-white border-2 border-slate-100 rounded-[36px] p-4 sm:p-8 shadow-[0_35px_80px_rgba(8,_112,_184,_0.15)] backdrop-blur-xl relative overflow-visible transition-shadow hover:shadow-[0_45px_100px_rgba(14,_165,_233,_0.2)]"
          >
            {/* Outer Device Edge Glint */}
            <div className="absolute inset-0 rounded-[36px] border border-white/60 pointer-events-none" style={{ transform: 'translateZ(1px)' }}></div>
            
            <div style={{ transform: 'translateZ(20px)', transformStyle: 'preserve-3d' }} className="relative z-10">
              {/* Top Bar inside mockup */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6 text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-rose-400/90 shadow-sm inline-block"></span>
                    <span className="w-3.5 h-3.5 rounded-full bg-amber-400/90 shadow-sm inline-block"></span>
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-400/90 shadow-sm inline-block"></span>
                  </div>
                  <div className="bg-slate-100/80 px-4 py-1.5 rounded-lg border border-slate-200/50 flex items-center gap-2 shadow-inner">
                    <Lock className="w-3 h-3 text-emerald-600" />
                    <span className="font-mono text-[11px] text-slate-500 hidden sm:inline">tutorflow.app/demo-workspace</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="bg-gradient-to-r from-sky-50 to-indigo-50 px-3 py-1.5 rounded-full text-[11px] font-black text-sky-700 border border-sky-200 shadow-sm">
                    {activeTool === 1 && 'Giao diện: Điểm danh & Học sinh'}
                    {activeTool === 2 && 'Giao diện: Chấm Bài Tập Trắc Nghiệm'}
                    {activeTool === 3 && 'Giao diện: Báo cáo Tài chính & VietQR'}
                    {activeTool === 4 && 'Giao diện: Đồng bộ Google Calendar'}
                  </span>
                </div>
              </div>

              {/* Dynamic Layout Animation Container */}
              <AnimatePresence mode="wait">
                
                {/* TOOL 1: STUDENT & ATTENDANCE MOCK */}
                {activeTool === 1 && (
                  <motion.div
                    key="tool-1"
                    initial={{ opacity: 0, y: 15, rotateX: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, rotateX: -10, scale: 0.98 }}
                    transition={{ duration: 0.4, type: 'spring', damping: 20 }}
                    className="space-y-6"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div 
                      className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-slate-50 to-white p-5 rounded-2xl border border-slate-200 shadow-sm"
                      style={{ transform: 'translateZ(10px)' }}
                    >
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                          <Users className="w-5 h-5 text-sky-600" />
                          Danh sách Học sinh - Lớp Toán 12A
                        </h3>
                        <p className="text-xs text-slate-500 font-medium">Bấm vào checkbox để thử nghiệm điểm danh trực tiếp!</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-3.5 py-1.5 rounded-xl border border-emerald-200 shadow-sm">
                          Có mặt: {Object.values(attendance).filter(Boolean).length} / 5
                        </span>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" style={{ transform: 'translateZ(20px)' }}>
                      {[
                        { id: 1, name: 'Nguyễn Văn Minh', grade: 'Toán 12', streak: '🔥 12 Buổi' },
                        { id: 2, name: 'Trần Thị Mai', grade: 'Toán 12', streak: '🔥 15 Buổi' },
                        { id: 3, name: 'Lê Hoàng Anh', grade: 'Toán 12', streak: '⚡ 8 Buổi' },
                        { id: 4, name: 'Phạm Đức Hòa', grade: 'Toán 12', streak: '🔥 20 Buổi' },
                        { id: 5, name: 'Vũ Ngọc Khánh', grade: 'Toán 12', streak: '🔥 10 Buổi' },
                      ].map((st) => {
                        const isPresent = attendance[st.id];
                        return (
                          <div 
                            key={st.id}
                            onClick={() => setAttendance(prev => ({ ...prev, [st.id]: !prev[st.id] }))}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 hover:-translate-y-1 ${
                              isPresent 
                                ? 'bg-gradient-to-br from-emerald-50/80 to-teal-50/40 border-emerald-300 text-slate-900 shadow-md shadow-emerald-500/10' 
                                : 'bg-gradient-to-br from-rose-50/50 to-white border-rose-200 text-slate-500 shadow-sm'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shadow-sm ${
                                isPresent ? 'bg-emerald-500 text-white' : 'bg-rose-200 text-rose-700'
                              }`}>
                                {st.name.charAt(0)}
                              </div>
                              <div>
                                <h4 className="font-extrabold text-xs text-slate-900">{st.name}</h4>
                                <p className="text-[10px] text-slate-500 font-bold">{st.streak}</p>
                              </div>
                            </div>

                            <div className={`w-6 h-6 rounded-xl flex items-center justify-center border-2 transition-colors ${
                              isPresent ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-500/20' : 'bg-white border-slate-300 text-transparent'
                            }`}>
                              <Check className="w-4 h-4 stroke-[3]" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* TOOL 2: AUTO QUIZ & GRADING MOCK */}
                {activeTool === 2 && (
                  <motion.div
                    key="tool-2"
                    initial={{ opacity: 0, y: 15, rotateX: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, rotateX: -10, scale: 0.98 }}
                    transition={{ duration: 0.4, type: 'spring', damping: 20 }}
                    className="space-y-6"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div 
                      className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-slate-50 to-white p-5 rounded-2xl border border-slate-200 shadow-sm"
                      style={{ transform: 'translateZ(10px)' }}
                    >
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                          <CheckSquare className="w-5 h-5 text-indigo-600" />
                          Chấm Điểm Bài Tập Trắc Nghiệm Tự Động
                        </h3>
                        <p className="text-xs text-slate-500 font-medium">Bấm chọn đáp án bên dưới để xem hệ thống chấm điểm thời gian thực!</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right bg-white px-4 py-2 rounded-xl border border-indigo-100 shadow-sm">
                          <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider">Điểm số tự động</span>
                          <span className="text-xl font-black text-indigo-600">{quizScore} / 10 Điểm</span>
                        </div>
                      </div>
                    </div>

                    {/* Question cards inside demo */}
                    <div className="grid md:grid-cols-2 gap-5" style={{ transform: 'translateZ(25px)' }}>
                      {[
                        { id: 1, q: 'Câu 1: Hàm số y = x^3 - 3x đồng biến trên khoảng nào?', options: ['A. (-∞, -1) và (1, +∞)', 'B. (-1, 1)', 'C. (0, 2)', 'D. (-∞, 0)'] },
                        { id: 2, q: 'Câu 2: Nguyên hàm của f(x) = e^x là gì?', options: ['A. e^x + C', 'B. e^x', 'C. ln|x| + C', 'D. 1/x + C'] },
                      ].map((question) => (
                        <div key={question.id} className="bg-gradient-to-br from-slate-50 to-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 hover:-translate-y-1 transition-transform">
                          <h4 className="font-extrabold text-xs text-slate-900 leading-relaxed">{question.q}</h4>
                          <div className="grid grid-cols-2 gap-2.5">
                            {question.options.map((opt) => {
                              const letter = opt.charAt(0);
                              const isSelected = quizAnswers[question.id] === letter;
                              const isCorrect = correctAnswers[question.id] === letter;
                              return (
                                <button
                                  key={letter}
                                  onClick={() => setQuizAnswers(prev => ({ ...prev, [question.id]: letter }))}
                                  className={`px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer border-2 ${
                                    isSelected 
                                      ? (isCorrect ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/20 scale-[1.02]' : 'bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-500/20 scale-[1.02]')
                                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* TOOL 3: FINANCE & VIETQR MOCK */}
                {activeTool === 3 && (
                  <motion.div
                    key="tool-3"
                    initial={{ opacity: 0, y: 15, rotateX: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, rotateX: -10, scale: 0.98 }}
                    transition={{ duration: 0.4, type: 'spring', damping: 20 }}
                    className="grid lg:grid-cols-12 gap-6 items-center"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div className="lg:col-span-7 space-y-5" style={{ transform: 'translateZ(10px)' }}>
                      <h3 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                        <DollarSign className="w-6 h-6 text-emerald-600" />
                        Quản Lý Học Phí & Mã Chuyển Khoản VietQR Chuẩn
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed font-medium">
                        Hệ thống tự động tính tổng học phí cần thu theo số buổi học thực tế, phát hành hóa đơn thu tiền và mã QR VietQR tự động điền đúng số tiền + nội dung chuyển khoản.
                      </p>

                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div className="bg-gradient-to-br from-emerald-50 to-white p-4 rounded-2xl border border-emerald-200 shadow-sm hover:-translate-y-1 transition-transform">
                          <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1 tracking-wider">Đã thu học phí</span>
                          <span className="text-xl font-black text-emerald-600">24.500.000 VNĐ</span>
                        </div>
                        <div className="bg-gradient-to-br from-amber-50 to-white p-4 rounded-2xl border border-amber-200 shadow-sm hover:-translate-y-1 transition-transform">
                          <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1 tracking-wider">Còn nợ đợt này</span>
                          <span className="text-xl font-black text-amber-600">1.200.000 VNĐ</span>
                        </div>
                      </div>
                    </div>

                    <div 
                      className="lg:col-span-5 bg-gradient-to-br from-slate-50 to-white p-6 rounded-3xl border border-slate-200 text-center space-y-4 shadow-xl shadow-slate-200/50"
                      style={{ transform: 'translateZ(30px)' }}
                    >
                      <span className="text-xs font-black text-sky-700 uppercase tracking-widest block bg-sky-50 py-1.5 rounded-lg border border-sky-100">Mã VietQR Minh Họa</span>
                      <div className="bg-white p-4 rounded-3xl inline-block shadow-md border border-slate-100">
                        <div className="w-36 h-36 bg-slate-50 rounded-2xl flex flex-col items-center justify-center text-slate-400 font-bold text-xs border-2 border-dashed border-slate-300 gap-2">
                          <ScanLine className="w-8 h-8 text-slate-300" />
                          <span>[VietQR Auto]</span>
                        </div>
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200 p-2.5 shadow-sm">
                        <p className="text-[11px] font-bold text-slate-500">Nội dung chuyển khoản:</p>
                        <p className="text-sm text-emerald-700 font-mono font-black mt-0.5">TF HP TOAN12 MINHAN</p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* TOOL 4: GOOGLE CALENDAR SYNC MOCK */}
                {activeTool === 4 && (
                  <motion.div
                    key="tool-4"
                    initial={{ opacity: 0, y: 15, rotateX: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, rotateX: -10, scale: 0.98 }}
                    transition={{ duration: 0.4, type: 'spring', damping: 20 }}
                    className="space-y-6"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div 
                      className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-slate-50 to-white p-5 rounded-2xl border border-slate-200 shadow-sm"
                      style={{ transform: 'translateZ(10px)' }}
                    >
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-purple-600" />
                          Đồng Bộ Trực Tiếp Với Google Calendar (OAuth 2.0)
                        </h3>
                        <p className="text-xs text-slate-500 font-medium">Lịch dạy trên TutorFlow sẽ tự động cập nhật vào ứng dụng Google Lịch trên điện thoại gia sư!</p>
                      </div>
                      <span className="bg-purple-50 text-purple-700 text-xs font-black px-4 py-2 rounded-xl border border-purple-200 shadow-sm flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                        Đã kết nối Google
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4" style={{ transform: 'translateZ(20px)' }}>
                      {[
                        { day: 'Thứ Hai', time: '18:00 - 19:30', class: 'Toán 12A (Luyện đề)', status: 'Đã nhắc nhở', bg: 'from-purple-50' },
                        { day: 'Thứ Tư', time: '19:30 - 21:00', class: 'Toán 11B (Đại số)', status: 'Lịch tự động', bg: 'from-sky-50' },
                        { day: 'Thứ Sáu', time: '18:00 - 19:30', class: 'Toán 12A (Hình học)', status: 'Đã xác nhận', bg: 'from-emerald-50' },
                      ].map((item, idx) => (
                        <div key={idx} className={`bg-gradient-to-br ${item.bg} to-white p-5 rounded-2xl border border-slate-200 space-y-3 shadow-md hover:-translate-y-1 transition-transform`}>
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-black text-slate-800">{item.day}</span>
                            <span className="text-[10px] font-extrabold text-slate-600 bg-white px-2.5 py-1 rounded-full border border-slate-200 shadow-sm">{item.status}</span>
                          </div>
                          <div>
                            <h4 className="font-extrabold text-sm text-slate-900">{item.class}</h4>
                            <p className="text-[11px] font-mono font-bold text-slate-500 mt-1 flex items-center gap-1.5">
                              <Clock className="w-3 h-3" />
                              {item.time}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </section>

        {/* TUTOR ROI / EFFICIENCY CALCULATOR (WHITE THEME 3D) */}
        <section id="roi-calculator" className="py-20 bg-white border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
              <span className="text-xs font-extrabold tracking-widest text-emerald-700 uppercase bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200">
                Công Cụ Tính Toán Hiệu Quả (ROI)
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Ước tính thời gian & doanh thu TutorFlow mang lại cho bạn
              </h2>
              <p className="text-slate-600 font-medium text-sm sm:text-base">
                Kéo thanh trượt bên dưới theo mô hình lớp học thực tế của bạn để xem thời gian tiết kiệm được mỗi tháng!
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-center bg-slate-50/80 border border-slate-200 p-6 sm:p-10 rounded-[32px] shadow-lg">
              
              {/* Sliders Area */}
              <div className="lg:col-span-6 space-y-8">
                
                {/* Slider 1: Student count */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-extrabold text-slate-800">
                      Số lượng học sinh đang quản lý:
                    </label>
                    <span className="text-lg font-black text-sky-700 bg-sky-50 px-3 py-1 rounded-xl border border-sky-200 shadow-2xs">
                      {studentCount} Học sinh
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={studentCount}
                    onChange={(e) => setStudentCount(Number(e.target.value))}
                    className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
                  />
                  <div className="flex justify-between text-[11px] font-bold text-slate-400">
                    <span>5 HS</span>
                    <span>50 HS</span>
                    <span>100 HS</span>
                  </div>
                </div>

                {/* Slider 2: Tuition per student */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-extrabold text-slate-800">
                      Học phí trung bình / học sinh / tháng:
                    </label>
                    <span className="text-lg font-black text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200 shadow-2xs">
                      {formatVND(tuitionPerStudent)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="300000"
                    max="5000000"
                    step="100000"
                    value={tuitionPerStudent}
                    onChange={(e) => setTuitionPerStudent(Number(e.target.value))}
                    className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                  <div className="flex justify-between text-[11px] font-bold text-slate-400">
                    <span>300.000đ</span>
                    <span>2.500.000đ</span>
                    <span>5.000.000đ</span>
                  </div>
                </div>

              </div>

              {/* Calculated Results Area */}
              <div className="lg:col-span-6 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-md space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Thời gian tiết kiệm</span>
                    <span className="text-2xl sm:text-3xl font-black text-sky-600">~{savedHours} Giờ</span>
                    <span className="text-[10px] text-slate-500 block mt-1">/ Mỗi tháng làm việc</span>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Doanh thu quản lý</span>
                    <span className="text-lg sm:text-xl font-black text-emerald-600 truncate block">
                      {formatVND(calculatedRevenue)}
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-1">/ Doanh số học phí</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-700">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Giảm 95% tình trạng bỏ sót công nợ hoặc chậm đóng học phí</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Không còn mất thời gian thủ công chấm từng bài thi trắc nghiệm</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Tạo ấn tượng chuyên nghiệp tuyệt đối với Học sinh & Phụ huynh</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* TESTIMONIALS SECTION */}
        <section id="testimonials" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <span className="text-xs font-extrabold tracking-widest text-amber-700 uppercase bg-amber-50 px-3.5 py-1.5 rounded-full border border-amber-200">
              Cảm Nhận Từ Thầy Cô
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Được tin dùng bởi hơn 1,200+ Gia sư & Giáo viên tự do
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Thầy Hoàng Nam',
                role: 'Gia sư Luyện thi Toán THPT QG',
                content: 'TutorFlow giúp tôi tiết kiệm 2 tiếng mỗi ngày cho việc chấm bài trắc nghiệm và điểm danh. Phụ huynh cũng rất thích mã VietQR tự động thu học phí!',
                rating: 5,
              },
              {
                name: 'Cô Thu Trang',
                role: 'Giáo viên Tiếng Anh Tự do',
                content: 'Tính năng tự động đồng bộ Google Calendar cực kỳ tiện lợi. Tôi không còn lo bị lỡ hay trùng lịch dạy giữa các trung tâm nữa.',
                rating: 5,
              },
              {
                name: 'Thầy Đức Minh',
                role: 'Chủ Trung Tâm Gia Sư Minh Trí',
                content: 'Hệ thống báo cáo tài chính và theo dõi lương vô cùng minh bạch. Giao diện trực quan, học sinh làm bài tập trực tiếp dễ dàng.',
                rating: 5,
              },
            ].map((item, index) => (
              <motion.div 
                key={index}
                whileHover={{ y: -6 }}
                className="bg-white p-6 rounded-3xl border border-slate-200 shadow-md hover:shadow-xl hover:border-sky-300 transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex gap-1 text-amber-400">
                    {[...Array(item.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed italic font-medium">
                    "{item.content}"
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 text-white font-extrabold text-sm flex items-center justify-center shadow-xs">
                    {item.name.charAt(4) || item.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs text-slate-900">{item.name}</h4>
                    <p className="text-[11px] text-slate-500 font-medium">{item.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* FAQ ACCORDION SECTION */}
        <section id="faq" className="py-20 bg-white border-t border-slate-200/80">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="text-center space-y-4 mb-12">
              <span className="text-xs font-extrabold tracking-widest text-sky-700 uppercase bg-sky-50 px-3.5 py-1.5 rounded-full border border-sky-200">
                Giải Đáp Thắc Mắc
              </span>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                Câu hỏi thường gặp về TutorFlow
              </h2>
            </div>

            <div className="space-y-4">
              {[
                {
                  id: 1,
                  q: 'TutorFlow có miễn phí dùng thử không?',
                  a: 'Có! Bạn có thể đăng ký sử dụng đầy đủ tất cả các tính năng quản lý học sinh, điểm danh, bài tập trắc nghiệm và mã VietQR hoàn toàn miễn phí.'
                },
                {
                  id: 2,
                  q: 'Tính năng bài tập trắc nghiệm hoạt động như thế nào?',
                  a: 'Bạn chỉ cần nhập danh sách câu hỏi trắc nghiệm hoặc đáp án. Học sinh sẽ làm bài trực tiếp trên link dành cho học sinh, hệ thống tự động chấm điểm và báo kết quả ngay lập tức.'
                },
                {
                  id: 3,
                  q: 'Mã chuyển khoản VietQR có chính xác nội dung & số tiền không?',
                  a: 'Hoàn toàn chính xác! Hệ thống tự động tạo mã VietQR theo chuẩn Napas247, điền sẵn chính xác số tiền công nợ và nội dung chuyển khoản mã học sinh.'
                },
                {
                  id: 4,
                  q: 'Lịch dạy có bị lỡ khi đồng bộ Google Calendar không?',
                  a: 'TutorFlow sử dụng kết nối bảo mật Google OAuth 2.0 để đẩy lịch học trực tiếp vào Google Lịch trên điện thoại của bạn, giúp nhận thông báo nhắc nhở trước giờ học.'
                }
              ].map((faq) => {
                const isOpen = openFaq === faq.id;
                return (
                  <div key={faq.id} className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                      className="w-full p-5 text-left flex justify-between items-center gap-4 cursor-pointer font-extrabold text-sm text-slate-900 hover:text-sky-700 transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <HelpCircle className="w-4 h-4 text-sky-600 shrink-0" />
                        {faq.q}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                        >
                          <div className="px-5 pb-5 text-xs text-slate-600 font-medium leading-relaxed border-t border-slate-200/60 pt-3">
                            {faq.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* BOTTOM CTA BANNER */}
        <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-sky-950 text-white rounded-[36px] p-8 sm:p-14 text-center space-y-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/20 rounded-full blur-3xl pointer-events-none"></div>
            
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight max-w-2xl mx-auto">
              Sẵn sàng trải nghiệm quản lý lớp học đỉnh cao cùng TutorFlow?
            </h2>
            <p className="text-slate-300 font-medium text-sm sm:text-base max-w-xl mx-auto">
              Bắt đầu tiết kiệm thời gian, tự động hóa học phí và mang lại sự chuyên nghiệp cho lớp học của bạn ngay hôm nay.
            </p>

            <div className="pt-2">
              <button
                onClick={onStartLogin}
                className="px-9 py-4 rounded-2xl bg-gradient-to-r from-sky-400 to-teal-400 hover:from-sky-300 hover:to-teal-300 text-slate-950 font-black text-base shadow-xl hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer inline-flex items-center gap-2.5"
              >
                <span>Bắt đầu ngay miễn phí</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-8 px-4 sm:px-8 text-xs font-semibold text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src="/icon.svg" alt="TutorFlow Logo" className="w-5 h-5 rounded-md object-contain" />
            <span className="font-extrabold text-slate-900">TutorFlow Platform</span>
            <span>© 2026. Tất cả quyền lợi được bảo lưu.</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 border border-slate-200 rounded-full select-none text-slate-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Version v1.21.5</span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
