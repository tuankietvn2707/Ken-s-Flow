import React from 'react';
import { Calendar, Check, Flame, QrCode, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DemoStudent, formatVND, STORY_CHAPTERS } from './landingData';

interface LandingStorySectionProps {
  storyContainerRef: React.RefObject<HTMLDivElement | null>;
  activeChapter: number;
  jumpToChapter: (index: number) => void;
  demoAttendance: DemoStudent[];
  toggleAttendanceStatus: (id: number) => void;
  selectedAnswer: number;
  setSelectedAnswer: React.Dispatch<React.SetStateAction<number>>;
  deductExcusedInDemo: boolean;
  setDeductExcusedInDemo: React.Dispatch<React.SetStateAction<boolean>>;
  demoFinalTuition: number;
}

export const LandingStorySection: React.FC<LandingStorySectionProps> = ({
  storyContainerRef,
  activeChapter,
  jumpToChapter,
  demoAttendance,
  toggleAttendanceStatus,
  selectedAnswer,
  setSelectedAnswer,
  deductExcusedInDemo,
  setDeductExcusedInDemo,
  demoFinalTuition,
}) => {
  const currentStory = STORY_CHAPTERS[activeChapter];

  return (
    <section
      id="story"
      ref={storyContainerRef}
      className="relative h-[320vh] bg-gradient-to-b from-[#EEF4FF] via-[#F5F3FF] to-[#ECFEFF] border-y border-indigo-100"
    >
      <div className="sticky top-14 h-[calc(100vh-3.5rem)] flex flex-col justify-between overflow-hidden px-6 py-8 lg:py-10">
        <motion.div
          aria-hidden="true"
          animate={{ background: `radial-gradient(circle at 65% 50%, ${currentStory.glowColor}, transparent 65%)` }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none absolute inset-0 -z-10"
        />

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

        <div className="max-w-[1200px] w-full mx-auto my-auto grid lg:grid-cols-12 gap-8 lg:gap-12 items-center z-10">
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
                          { id: 3, label: 'D. y = 2', right: false },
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

        <div className="max-w-[1200px] w-full mx-auto flex items-center justify-between text-xs font-bold text-indigo-900/60 pt-3 border-t border-indigo-200/60 z-10">
          <span>Cuộn chuột để chuyển cảnh 3D tự động hoặc chọn trực tiếp từng chương</span>
          <span className="tabular-nums text-indigo-700">
            Chương 0{activeChapter + 1} / 04
          </span>
        </div>
      </div>
    </section>
  );
};
