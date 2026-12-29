import { CURRENT_APP_VERSION } from '../../appVersion';
import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  QrCode,
  Sparkles,
  Zap,
} from 'lucide-react';
import { motion, AnimatePresence, MotionValue } from 'motion/react';

interface LandingHeroStageProps {
  heroRef: React.RefObject<HTMLDivElement | null>;
  heroScreenMode: 'overview' | 'quiz' | 'vietqr';
  setHeroScreenMode: React.Dispatch<React.SetStateAction<'overview' | 'quiz' | 'vietqr'>>;
  floatParallaxX: MotionValue<number>;
  floatParallaxY: MotionValue<number>;
  scrollRotateX: MotionValue<number>;
  tiltY: MotionValue<number>;
  heroScale: MotionValue<number>;
  heroTranslateY: MotionValue<number>;
  heroGlareX: MotionValue<string>;
  onHeroMouseMove: (e: React.MouseEvent<HTMLDivElement>) => void;
  onHeroMouseLeave: () => void;
  onStartLogin: () => void;
}

export const LandingHeroStage: React.FC<LandingHeroStageProps> = ({
  heroRef,
  heroScreenMode,
  setHeroScreenMode,
  floatParallaxX,
  floatParallaxY,
  scrollRotateX,
  tiltY,
  heroScale,
  heroTranslateY,
  heroGlareX,
  onHeroMouseMove,
  onHeroMouseLeave,
  onStartLogin,
}) => {
  return (
    <section
      ref={heroRef}
      onMouseMove={onHeroMouseMove}
      onMouseLeave={onHeroMouseLeave}
      className="relative pt-14 pb-24 lg:pt-20 lg:pb-32 px-6 max-w-[1240px] mx-auto"
    >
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

      <div className="max-w-4xl mx-auto text-center space-y-6">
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
          <span className="text-violet-600 tabular-nums">Phiên bản {CURRENT_APP_VERSION}</span>
        </motion.div>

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

      {/* 3D MULTI-LAYER HOLOGRAPHIC STUDIO STAGE */}
      <div className="mt-14 lg:mt-20 perspective-[2400px] relative">
        <motion.div
          style={{
            rotateX: scrollRotateX,
            rotateY: tiltY,
            scale: heroScale,
            y: heroTranslateY,
            transformStyle: 'preserve-3d',
          }}
          className="relative mx-auto max-w-5xl"
        >
          <div
            aria-hidden="true"
            style={{
              transform: 'translateZ(-40px)',
              background:
                'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.28) 0%, rgba(99, 102, 241, 0.22) 45%, transparent 72%)',
            }}
            className="absolute -inset-8 rounded-[48px] -z-10 pointer-events-none"
          />

          <div
            style={{ transform: 'translateZ(0px)' }}
            className="relative rounded-[32px] bg-gradient-to-b from-white/95 to-indigo-50/90 backdrop-blur-2xl p-2.5 sm:p-4 shadow-[0_35px_90px_-15px_rgba(67,56,202,0.22),0_0_0_1px_rgba(255,255,255,0.9)_inset] border border-indigo-200/80 overflow-hidden"
          >
            <motion.div
              aria-hidden="true"
              style={{ left: heroGlareX }}
              className="pointer-events-none absolute top-0 bottom-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent -skew-x-12 z-20"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-indigo-50/90 via-sky-50/90 to-violet-50/90 rounded-t-[22px] border-b border-indigo-100">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-400 inline-block shadow-2xs" />
                <span className="w-3 h-3 rounded-full bg-amber-400 inline-block shadow-2xs" />
                <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block shadow-2xs" />
                <span className="ml-2 text-xs font-extrabold bg-gradient-to-r from-indigo-700 to-sky-600 bg-clip-text text-transparent hidden sm:inline">
                  TutorFlow Vision 3D — Không gian điều hành trực quan
                </span>
              </div>

              <div className="flex items-center gap-1 bg-white/90 p-1 rounded-xl border border-indigo-100 shadow-2xs">
                {[
                  { id: 'overview', label: 'Tổng quan lớp học' },
                  { id: 'quiz', label: 'Chấm đề 0.18s' },
                  { id: 'vietqr', label: 'VietQR Napas247' },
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
                          { id: 3, text: 'D. D = ℝ \\ {3}', isCorrect: false },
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

      {/* 4-Column Quantitative Proof Strip */}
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
  );
};
