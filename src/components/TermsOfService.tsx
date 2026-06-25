import React from 'react';
import { FileText, ArrowLeft, Scale, ShieldAlert, CheckCircle } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-100 border border-slate-100 p-8 sm:p-12">
        
        {/* Header */}
        <div className="flex flex-col items-center text-center pb-8 border-b border-slate-100">
          <div className="bg-sky-50 p-4 rounded-2xl text-sky-600 mb-4 ring-4 ring-sky-50">
            <FileText className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Điều Khoản Dịch Vụ (Terms of Service)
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
              1. Chấp thuận điều khoản
            </h2>
            <p>
              Bằng việc truy cập hoặc sử dụng ứng dụng TutorFlow, bạn đồng ý tuân thủ và chịu sự ràng buộc bởi các Điều Khoản Dịch Vụ này. Nếu bạn không đồng ý với bất kỳ phần nào của các điều khoản này, vui lòng không sử dụng dịch vụ của chúng tôi.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              2. Sử dụng dịch vụ hợp pháp
            </h2>
            <p>
              Bạn đồng ý chỉ sử dụng TutorFlow cho các mục đích hợp pháp liên quan đến công tác quản lý dạy học, quản lý lớp học, theo dõi học phí, bài tập về nhà và tài chính cá nhân. Bạn không được:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Sử dụng dịch vụ cho bất kỳ mục đích trái pháp luật, xâm hại hoặc lừa đảo.</li>
              <li>Đăng tải hoặc đính kèm các tệp tin chứa mã độc, vi-rút, hoặc nội dung vi phạm bản quyền và thuần phong mỹ tục.</li>
              <li>Cố gắng truy cập trái phép vào tài khoản của người dùng khác hoặc máy chủ dịch vụ.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              3. Tài khoản và Bảo mật
            </h2>
            <p>
              Khi đăng nhập thông qua Google Sign-In hoặc Email, bạn có trách nhiệm bảo mật thông tin đăng nhập của mình. Bạn hoàn toàn chịu trách nhiệm cho tất cả các hoạt động diễn ra dưới tài khoản của bạn. Vui lòng thông báo cho chúng tôi ngay lập tức nếu phát hiện bất kỳ hành vi sử dụng trái phép nào đối với tài khoản của mình.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              4. Quyền sở hữu trí tuệ
            </h2>
            <p>
              Toàn bộ nội dung giao diện, thiết kế, lô-gô, mã nguồn của ứng dụng TutorFlow đều thuộc quyền sở hữu độc quyền của nhà phát triển. Bạn không được sao chép, phân phối hoặc tái tạo bất kỳ phần nào của dịch vụ khi chưa có sự đồng ý bằng văn bản từ chúng tôi.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              5. Miễn trừ trách nhiệm và Giới hạn nghĩa vụ
            </h2>
            <p>
              TutorFlow được cung cấp trên cơ sở "nguyên trạng" và "có sẵn". Chúng tôi cố gắng hết sức để duy trì dịch vụ hoạt động liên tục, ổn định và an toàn, tuy nhiên chúng tôi không bảo đảm dịch vụ sẽ hoàn toàn không có lỗi, không bị gián đoạn hoặc không có rủi ro về mất mát dữ liệu do các yếu tố bất khả kháng.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              6. Thay đổi điều khoản dịch vụ
            </h2>
            <p>
              Chúng tôi có quyền cập nhật hoặc thay đổi Điều Khoản Dịch Vụ này bất kỳ lúc nào để phản ánh các cải tiến về tính năng hoặc cập nhật quy định pháp lý. Mọi thay đổi sẽ có hiệu lực ngay khi được đăng tải trên trang này.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <span className="w-2 h-6 bg-sky-500 rounded-full"></span>
              7. Thông tin liên hệ
            </h2>
            <p>
              Nếu bạn có bất kỳ câu hỏi nào liên quan đến Điều Khoản Dịch Vụ này, vui lòng gửi phản hồi đến email:
            </p>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mt-2 flex items-center gap-3">
              <div className="bg-sky-500 text-white p-2 rounded-xl">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bộ phận pháp lý & Hỗ trợ</p>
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
