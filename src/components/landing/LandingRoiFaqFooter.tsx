import { CURRENT_APP_VERSION } from '../../appVersion';
import React from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FAQ_ITEMS, formatVND } from './landingData';

interface LandingRoiFaqFooterProps {
  studentCount: number;
  setStudentCount: React.Dispatch<React.SetStateAction<number>>;
  tuitionPerStudent: number;
  setTuitionPerStudent: React.Dispatch<React.SetStateAction<number>>;
  classesPerWeek: number;
  setClassesPerWeek: React.Dispatch<React.SetStateAction<number>>;
  savedHours: number;
  monthlyRevenue: number;
  openFaq: number | null;
  setOpenFaq: React.Dispatch<React.SetStateAction<number | null>>;
  onStartLogin: () => void;
}

export const LandingRoiFaqFooter: React.FC<LandingRoiFaqFooterProps> = ({
  studentCount,
  setStudentCount,
  tuitionPerStudent,
  setTuitionPerStudent,
  classesPerWeek,
  setClassesPerWeek,
  savedHours,
  monthlyRevenue,
  openFaq,
  setOpenFaq,
  onStartLogin,
}) => {
  return (
    <>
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
            {FAQ_ITEMS.map((faq, index) => (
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
            <span className="font-extrabold text-indigo-600">Version {CURRENT_APP_VERSION}</span>
          </div>
        </div>
      </footer>
    </>
  );
};
