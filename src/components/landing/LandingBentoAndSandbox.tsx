import { CURRENT_APP_VERSION } from '../../appVersion';
import React from 'react';
import { QrCode } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DemoStudent, formatVND } from './landingData';

interface LandingBentoAndSandboxProps {
  selectedBank: 'VCB' | 'TCB' | 'MB' | 'ACB';
  setSelectedBank: React.Dispatch<React.SetStateAction<'VCB' | 'TCB' | 'MB' | 'ACB'>>;
  comparisonMode: 'after' | 'before';
  setComparisonMode: React.Dispatch<React.SetStateAction<'after' | 'before'>>;
  activeSandboxTab: number;
  setActiveSandboxTab: React.Dispatch<React.SetStateAction<number>>;
  demoAttendance: DemoStudent[];
  toggleAttendanceStatus: (id: number) => void;
  selectedAnswer: number;
  setSelectedAnswer: React.Dispatch<React.SetStateAction<number>>;
  deductExcusedInDemo: boolean;
  setDeductExcusedInDemo: React.Dispatch<React.SetStateAction<boolean>>;
  demoFinalTuition: number;
}

export const LandingBentoAndSandbox: React.FC<LandingBentoAndSandboxProps> = ({
  selectedBank,
  setSelectedBank,
  comparisonMode,
  setComparisonMode,
  activeSandboxTab,
  setActiveSandboxTab,
  demoAttendance,
  toggleAttendanceStatus,
  selectedAnswer,
  setSelectedAnswer,
  deductExcusedInDemo,
  setDeductExcusedInDemo,
  demoFinalTuition,
}) => {
  return (
    <>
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
                  Với TutorFlow {CURRENT_APP_VERSION}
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

            <div className="flex flex-wrap items-center gap-1.5 bg-indigo-50/90 border border-indigo-100 p-1.5 rounded-2xl">
              {[
                { id: 0, label: '01. Điểm danh & Streak' },
                { id: 1, label: '02. Chấm bài trắc nghiệm' },
                { id: 2, label: '03. Tạo mã VietQR' },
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
                        { id: 3, label: 'D. ℝ \\ {3}', correct: false },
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
    </>
  );
};
