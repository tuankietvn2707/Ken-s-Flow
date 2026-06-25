import React from 'react';
import { Shield, ArrowLeft, Lock, FileText, CheckCircle } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-100 border border-slate-100 p-8 sm:p-12">
        
        {/* Header */}
        <div className="flex flex-col items-center text-center pb-8 border-b border-slate-100">
          <div className="bg-sky-50 p-4 rounded-2xl text-sky-600 mb-4 ring-4 ring-sky-50">
            <Shield className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Chính Sách Bảo Mật (Privacy Policy)
          </h1>
          <p className="text-sm font-bold text-slate-400 mt-2 uppercase tracking-wider">
            TutorFlow - Quản Lý Giáo Viên & Học Sinh
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Cập nhật lần cuối: Ngày 24 tháng 6 năm 2026
          </p>
        </div>

        {/* Content */}
        <div className="mt-8 space-y-8 text-slate-600 leading-relaxed text-sm">
          
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              1. Giới thiệu tổng quan
            </h2>
            <p>
              TutorFlow cam kết bảo vệ quyền riêng tư và thông tin cá nhân của bạn. Chính Sách Bảo Mật này giải thích cách chúng tôi thu thập, sử dụng, lưu trữ và bảo vệ thông tin của bạn khi bạn sử dụng ứng dụng TutorFlow (bao gồm phiên bản web và các dịch vụ đi kèm).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              2. Thông tin chúng tôi thu thập
            </h2>
            <p>
              Chúng tôi thu thập các loại thông tin sau để cung cấp và cải thiện dịch vụ:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Thông tin tài khoản:</strong> Khi bạn đăng nhập bằng Google hoặc tài khoản email, chúng tôi nhận các thông tin công khai cơ bản như họ tên, địa chỉ email và ảnh đại diện.
              </li>
              <li>
                <strong>Dữ liệu giảng dạy & quản lý:</strong> Thông tin về lớp học, học sinh, điểm số, bài tập về nhà (bao gồm file đính kèm và kết quả bài thi trắc nghiệm).
              </li>
              <li>
                <strong>Thông tin tài chính:</strong> Các thông tin thanh toán học phí, thu chi, lương và mục tiêu tài chính cá nhân do bạn tự nhập và lưu trữ trên hệ thống.
              </li>
              <li>
                <strong>Dữ liệu tích hợp (Google Calendar):</strong> Nếu bạn kích hoạt tính năng đồng bộ Google Lịch, chúng tôi sẽ truy cập lịch trình để hiển thị và quản lý lịch học thuận tiện hơn. Chúng tôi cam kết không chia sẻ dữ liệu lịch của bạn cho bất kỳ bên thứ ba nào.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              3. Cách chúng tôi sử dụng thông tin
            </h2>
            <p>
              Thông tin thu thập được sử dụng cho các mục đích:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Cung cấp, vận hành và duy trì các tính năng của ứng dụng TutorFlow.</li>
              <li>Đồng bộ hóa lịch học với tài khoản Google Calendar khi bạn cho phép.</li>
              <li>Gửi các thông báo thời gian thực về bài tập, học phí giữa giáo viên và học sinh.</li>
              <li>Bảo mật tài khoản, ngăn chặn các hành vi giả mạo, gian lận hoặc truy cập trái phép.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              4. Bảo mật và lưu trữ dữ liệu
            </h2>
            <p>
              Dữ liệu của bạn được lưu trữ an toàn trên nền tảng cơ sở dữ liệu đám mây bảo mật cao của Firebase (được cung cấp bởi Google Cloud). Chúng tôi áp dụng các quy tắc bảo mật (Security Rules) nghiêm ngặt để đảm bảo chỉ những tài khoản có thẩm quyền mới được truy xuất và chỉnh sửa dữ liệu cá nhân tương ứng.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              5. Quyền của bạn đối với dữ liệu
            </h2>
            <p>
              Bạn có toàn quyền kiểm soát dữ liệu của mình:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Bạn có thể xem, chỉnh sửa hoặc xóa thông tin cá nhân trực tiếp từ giao diện ứng dụng.</li>
              <li>Bạn có thể hủy liên kết Google Calendar hoặc thu hồi quyền truy cập tài khoản Google bất kỳ lúc nào thông qua cài đặt tài khoản Google của bạn.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              6. Liên hệ chúng tôi
            </h2>
            <p>
              Nếu bạn có bất kỳ câu hỏi hoặc đóng góp ý kiến nào về Chính Sách Bảo Mật này, vui lòng liên hệ với nhà phát triển qua email:
            </p>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mt-2 flex items-center gap-3">
              <div className="bg-sky-500 text-white p-2 rounded-xl">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email hỗ trợ khách hàng</p>
                <p className="text-sm font-black text-slate-700">tuankietvn2707@gmail.com</p>
              </div>
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400">
          <p>© 2026 TutorFlow. All rights reserved.</p>
          <button 
            onClick={() => window.location.href = '/'}
            className="flex items-center gap-1.5 font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Quay lại Trang chủ
          </button>
        </div>

      </div>
    </div>
  );
}
