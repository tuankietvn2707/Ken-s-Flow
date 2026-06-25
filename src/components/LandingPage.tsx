import React from 'react';
import { BookOpen, CheckCircle, Shield, FileText, ArrowRight, Star, GraduationCap, Award, TrendingUp, Calendar, ChevronRight } from 'lucide-react';

interface LandingPageProps {
  onStartLogin: () => void;
}

export default function LandingPage({ onStartLogin }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between">
      {/* Navigation Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-100 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-sky-500 text-white p-2 rounded-xl shadow-md shadow-sky-500/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900 bg-gradient-to-r from-slate-900 to-sky-600 bg-clip-text text-transparent">
              TutorFlow
            </span>
          </div>
          
          <button
            onClick={onStartLogin}
            className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm shadow-lg shadow-sky-600/15 hover:shadow-sky-600/25 transition-all flex items-center gap-1.5 cursor-pointer outline-none"
          >
            Đăng nhập / Đăng ký
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-grow">
        <div className="max-w-7xl mx-auto px-6 pt-16 pb-20 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
            <div className="inline-flex items-center gap-1.5 bg-sky-50 border border-sky-100 rounded-full py-1.5 px-4 text-xs font-bold text-sky-700">
              <Star className="w-3.5 h-3.5 fill-sky-500 text-sky-500" />
              Nền Tảng Quản Lý Dạy Học Thông Minh
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 leading-tight tracking-tight">
              Quản lý lớp học thông minh & tối ưu cùng <span className="text-sky-600 underline decoration-sky-300 decoration-wavy decoration-2 underline-offset-4">TutorFlow</span>
            </h1>
            
            <p className="text-base sm:text-lg text-slate-500 font-medium leading-relaxed max-w-2xl mx-auto lg:mx-0">
              Giải pháp toàn diện hỗ trợ các Gia sư, Giáo viên tự do quản lý học sinh, buổi học, chấm điểm, tự động hóa bài tập trắc nghiệm và theo dõi doanh thu tài chính chuyên nghiệp nhất.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <button
                onClick={onStartLogin}
                className="px-8 py-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-base shadow-xl shadow-sky-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer outline-none"
              >
                Bắt đầu sử dụng ngay
                <ArrowRight className="w-5 h-5" />
              </button>
              
              <a
                href="#features"
                className="px-8 py-4 rounded-2xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 font-bold text-base hover:bg-slate-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer outline-none"
              >
                Khám phá tính năng
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>

            {/* Micro badges */}
            <div className="pt-4 grid grid-cols-3 gap-4 max-w-md mx-auto lg:mx-0">
              <div className="flex flex-col items-center lg:items-start">
                <span className="text-2xl font-black text-slate-900">100%</span>
                <span className="text-xs font-bold text-slate-400 uppercase">Bảo mật dữ liệu</span>
              </div>
              <div className="flex flex-col items-center lg:items-start">
                <span className="text-2xl font-black text-slate-900">Tự động</span>
                <span className="text-xs font-bold text-slate-400 uppercase">Chấm điểm quiz</span>
              </div>
              <div className="flex flex-col items-center lg:items-start">
                <span className="text-2xl font-black text-slate-900">Chuyên nghiệp</span>
                <span className="text-xs font-bold text-slate-400 uppercase">Tạo báo cáo</span>
              </div>
            </div>
          </div>

          {/* Visual Showcase Block */}
          <div className="lg:col-span-5 relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-sky-400 to-purple-400 rounded-3xl opacity-10 filter blur-[40px] transform rotate-6 scale-95"></div>
            <div className="relative bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl shadow-slate-200 space-y-6">
              
              {/* Fake dashboard widget 1 */}
              <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-sky-50 text-sky-600 rounded-xl flex items-center justify-center font-bold">
                    12
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-800">Lớp Toán học 12A</h4>
                    <p className="text-xs text-slate-400 font-bold">Sĩ số: 15 học sinh</p>
                  </div>
                </div>
                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black px-2.5 py-1 rounded-full border border-emerald-100">
                  Đang hoạt động
                </span>
              </div>

              {/* Fake dashboard widget 2 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                  <span>Tiến độ học tập khóa học</span>
                  <span className="text-sky-600">85%</span>
                </div>
                <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                  <div className="bg-sky-500 h-full rounded-full" style={{ width: '85%' }}></div>
                </div>
              </div>

              {/* Fake dashboard features snippet */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                  <TrendingUp className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                  <span className="text-xs font-black text-slate-700">Thống Kê Tài Chính</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                  <Calendar className="w-5 h-5 text-sky-500 mx-auto mb-1" />
                  <span className="text-xs font-black text-slate-700">Lịch Học Đồng Bộ</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <section id="features" className="bg-white py-20 border-y border-slate-100">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                Mọi công cụ bạn cần trên một nền tảng duy nhất
              </h2>
              <p className="text-slate-500 font-medium">
                TutorFlow được thiết kế tinh gọn nhưng đầy đủ, giúp giáo viên giải quyết toàn bộ các tác vụ thủ công hàng ngày để tập trung vào việc giảng dạy chất lượng cao.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Feature 1 */}
              <div className="bg-slate-50/50 hover:bg-white rounded-3xl border border-slate-100 hover:border-sky-100 hover:shadow-xl hover:shadow-sky-900/5 p-6 transition-all space-y-4 group">
                <div className="w-12 h-12 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-800">Quản lý Học Sinh</h3>
                <p className="text-sm text-slate-500 leading-relaxed font-medium">
                  Lưu trữ thông tin chi tiết từng học sinh, quản lý lộ trình học tập, nhận xét buổi học chi tiết.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="bg-slate-50/50 hover:bg-white rounded-3xl border border-slate-100 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-900/5 p-6 transition-all space-y-4 group">
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-800">Bài Tập Tự Động</h3>
                <p className="text-sm text-slate-500 leading-relaxed font-medium">
                  Giao bài tập trắc nghiệm và tự luận. Hệ thống tự động tính điểm thi trắc nghiệm ngay khi học sinh nộp bài.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="bg-slate-50/50 hover:bg-white rounded-3xl border border-slate-100 hover:border-emerald-100 hover:shadow-xl hover:shadow-emerald-900/5 p-6 transition-all space-y-4 group">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-800">Báo Cáo Tài Chính</h3>
                <p className="text-sm text-slate-500 leading-relaxed font-medium">
                  Quản lý học phí, chấm công giáo viên, tính lương tự động, đặt mục tiêu tài chính và phân tích doanh thu.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="bg-slate-50/50 hover:bg-white rounded-3xl border border-slate-100 hover:border-purple-100 hover:shadow-xl hover:shadow-purple-900/5 p-6 transition-all space-y-4 group">
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Calendar className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg text-slate-800">Đồng Bộ Google Lịch</h3>
                <p className="text-sm text-slate-500 leading-relaxed font-medium">
                  Kết nối trực tiếp với tài khoản Google để tự động đồng bộ thời khóa biểu, giúp bạn kiểm soát lịch dạy dễ dàng.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Elegant Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-12 gap-8 items-center border-b border-slate-800 pb-8 mb-8">
          <div className="md:col-span-6 space-y-3 text-center md:text-left">
            <div className="flex items-center gap-2 justify-center md:justify-start">
              <div className="bg-sky-500 text-white p-1.5 rounded-lg">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg text-white tracking-tight">TutorFlow</span>
            </div>
            <p className="text-xs text-slate-500 max-w-sm">
              TutorFlow mang lại sự chuyên nghiệp, tiện ích và độ tin cậy tuyệt đối cho giáo viên và trung tâm gia sư.
            </p>
          </div>

          <div className="md:col-span-6 flex flex-wrap justify-center md:justify-end gap-x-8 gap-y-4 text-xs font-bold uppercase tracking-wider">
            <a href="/privacy" className="hover:text-white transition-colors">
              Chính Sách Bảo Mật (Privacy Policy)
            </a>
            <a href="/terms" className="hover:text-white transition-colors">
              Điều Khoản Dịch Vụ (Terms of Service)
            </a>
            <span className="text-slate-600">|</span>
            <span className="text-slate-500 font-normal normal-case">Hỗ trợ: tuankietvn2707@gmail.com</span>
          </div>
        </div>

        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 TutorFlow. Tất cả quyền được bảo lưu.</p>
          <div className="flex items-center gap-1.5 text-[10px] bg-slate-800/50 border border-slate-800 px-3 py-1.5 rounded-full text-slate-400">
            <Shield className="w-3.5 h-3.5 text-sky-500" />
            <span>Nền tảng bảo mật đạt chuẩn Google OAuth</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
