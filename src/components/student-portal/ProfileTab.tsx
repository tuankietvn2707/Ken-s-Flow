import React from 'react';
import { User, Briefcase, CheckCircle2, Calendar, Smartphone, Check } from 'lucide-react';
import { DefaultAvatar } from '../ui/DefaultAvatar';
import { Student } from '../../types';
import { NotificationPermissionState } from '../../hooks/useSystemNotifications';


interface ProfileTabProps {
  student: Student | null;
  studentFullName: string;
  sysPermission: NotificationPermissionState;
  requestSysPermission: () => Promise<NotificationPermissionState>;
  sendSysTestNotification: () => void;
  handleInstallClick: () => void;
  setActivePortalTab: (tab: 'home' | 'history' | 'homework' | 'payment' | 'profile') => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  student,
  studentFullName,
  sysPermission,
  requestSysPermission,
  sendSysTestNotification,
  handleInstallClick,
  setActivePortalTab
}) => {
  if (!student) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-32">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-sky-100 text-sky-600 shrink-0">
          <User className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-black text-xl tracking-tight text-sky-950">
            Thông Tin Học Viên
          </h3>
          <p className="text-xs text-slate-500 font-medium tracking-wide">
            Hồ sơ cá nhân và lộ trình học tập
          </p>
        </div>
      </div>

      {/* Top overview card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] flex flex-col sm:flex-row items-center gap-6">
        <div 
          className="w-28 h-36 bg-gradient-to-b from-slate-50 to-slate-100 border-2 border-slate-100 rounded-2xl overflow-hidden flex items-center justify-center text-6xl shrink-0 shadow-xs relative ring-4 ring-slate-50"
        >
          <span className="select-none filter drop-shadow-xs w-full h-full flex items-center justify-center">
            <DefaultAvatar gender={student.gender} />
          </span>
        </div>
        
        <div className="text-center sm:text-left space-y-2 flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-lg tracking-wider border bg-sky-50 text-sky-700 border-sky-100/60 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 inline-block"></span>
              Học viên chính thức
            </span>
          </div>
          <h4 className="text-2xl font-black text-slate-900 leading-tight tracking-tight">{studentFullName}</h4>
          <p className="text-sm text-slate-500 font-bold flex items-center justify-center sm:justify-start gap-1.5">
            <Briefcase className="w-4 h-4 text-slate-400" />
            Nghề nghiệp: 
            <span className="text-slate-800 font-extrabold">{student.occupation || 'Chưa cập nhật'}</span>
          </p>
        </div>
      </div>

      {/* Styled Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Column Card: Cooperation & Basic Info */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] space-y-4">
          <h5 className="font-extrabold text-xs px-3 py-1.5 rounded-xl inline-flex items-center gap-2 bg-sky-50 text-sky-700">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
            Thông Tin Đào Tạo
          </h5>
          <div className="space-y-3.5 text-sm">
            <div className="flex justify-between items-center py-1 border-b border-slate-50">
              <span className="text-slate-400 font-bold">Trạng thái</span>
              <span className="font-extrabold px-2.5 py-0.5 rounded-full text-xs bg-sky-50 text-sky-600">
                Học chính thức
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-50">
              <span className="text-slate-400 font-bold">Mã đối tác</span>
              <span className="text-slate-800 font-mono font-bold">TF-{student.id?.substring(0, 8).toUpperCase() || '—'}</span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-400 font-bold">Phân nhóm</span>
              <span className="text-slate-900 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-sky-500" />
                Lớp Chuyên Sâu
              </span>
            </div>
          </div>
        </div>

        {/* Right Column Card: Personal Details & Custom Badges */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] space-y-4">
          <h5 className="font-extrabold text-xs px-3 py-1.5 rounded-xl inline-flex items-center gap-2 bg-teal-50 text-teal-600">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
            Thông Tin Cá Nhân
          </h5>
          <div className="space-y-3.5 text-sm">
            <div className="flex justify-between items-center py-1 border-b border-slate-50">
              <span className="text-slate-400 font-bold">Năm sinh / Giới tính</span>
              <span className="text-slate-800 font-bold">
                {student.birthYear || '—'} / {student.gender === 'Female' ? 'Nữ' : student.gender === 'Male' ? 'Nam' : (student.gender || '—')}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-50">
              <span className="text-slate-400 font-bold">
                Trình độ hiện tại
              </span>
              <span className="font-extrabold px-2.5 py-0.5 rounded-full text-xs bg-amber-50 text-amber-600">
                {student.currentLevel || '—'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-400 font-bold">
                Mục tiêu
              </span>
              <span className="font-extrabold px-2.5 py-0.5 rounded-full text-xs bg-teal-50 text-teal-500">
                {student.goal || '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Schedule & Description Notes: Full Width Luxury Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] space-y-4 text-slate-700">
        <h6 className="font-extrabold text-xs px-3 py-1.5 rounded-xl inline-flex items-center gap-2 bg-slate-100/80 text-slate-700">
          <Calendar className="w-3.5 h-3.5 text-slate-500" />
          Lịch trình & Định hướng thống nhất
        </h6>
        <div className="flex items-center gap-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-100/60">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
              Lịch học cố định hàng tuần
            </p>
            <p className="text-sm font-extrabold text-slate-800 mt-0.5">
              {student.schedule || 'Thống nhất theo từng buổi'}
            </p>
          </div>
        </div>
        
        {student.notes && (
          <div className="pt-2">
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-2">
              Định hướng chương trình học
            </p>
            <div className="bg-slate-50/40 p-4 rounded-2xl border border-slate-100/60 text-xs md:text-sm text-slate-600 font-medium leading-relaxed italic relative pl-8">
              <span className="absolute left-3 top-3 text-2xl text-teal-200/80 font-serif leading-none select-none">“</span>
              {student.notes}
              <span className="absolute right-3 bottom-1 text-2xl text-teal-200/80 font-serif leading-none select-none">”</span>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Notification & Background Sync Card */}
      <div className="bg-gradient-to-tr from-sky-50 to-indigo-50/40 rounded-3xl p-6 border border-sky-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200/40">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm text-slate-900 uppercase tracking-tight">KÍCH HOẠT THÔNG BÁO & CHẠY NGẦM TRÊN ĐIỆN THOẠI</h4>
            <p className="text-xs text-slate-500 font-medium">Kích hoạt quyền để hệ thống thêm tùy chọn thông báo vào Cài đặt iOS/Android</p>
          </div>
        </div>
        
        <div className="text-xs text-slate-600 leading-relaxed space-y-2 text-left">
          <p className="font-semibold">
            💡 <strong>Mẹo quan trọng cho iPhone/iPad:</strong> Mặc định mục <strong className="text-slate-800">"Thông báo"</strong> và <strong className="text-slate-800">"Làm mới ứng dụng trong nền" (Background App Refresh)</strong> sẽ bị iOS ẩn đi trong phần Cài đặt máy.
          </p>
          <p className="font-semibold">
            Chỉ sau khi bạn nhấn vào nút <strong className="text-sky-600">"Yêu cầu quyền thông báo"</strong> bên dưới và chọn <strong className="text-emerald-600">Cho phép (Allow)</strong>, Apple mới tự động bổ sung đầy đủ các mục này vào màn hình Cài đặt cho ứng dụng!
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={async () => {
              const res = await requestSysPermission();
              if (res === 'granted') {
                sendSysTestNotification();
                alert('Cấp quyền thành công! Đã gửi thông báo thử nghiệm. Bạn có thể kiểm tra Cài đặt của iPhone ngay bây giờ!');
              } else {
                alert('Chưa bật được thông báo. Vui lòng kiểm tra quyền cài đặt trình duyệt hoặc hệ thống.');
              }
            }}
            className="flex-1 py-3 px-4 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs rounded-2xl transition-all shadow-xs cursor-pointer border-none text-center"
          >
            {sysPermission === 'granted' ? '🔔 Gửi thông báo thử nghiệm' : '✨ Yêu cầu quyền thông báo'}
          </button>
          {sysPermission === 'granted' && (
            <div className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-2xl text-xs font-black">
              <Check className="w-4 h-4" /> Đã cấp quyền
            </div>
          )}
        </div>
      </div>

      {/* Footer and controls */}
      <div className="bg-slate-50 border-t border-slate-100 p-5 flex justify-between gap-3 rounded-b-[32px] items-center">
        <button
          type="button"
          onClick={() => {
            handleInstallClick();
          }}
          className="flex items-center gap-2 px-4 py-3 text-sky-600 bg-sky-50 hover:bg-sky-100 rounded-2xl transition-all cursor-pointer font-bold text-xs"
        >
          <Smartphone className="w-4 h-4" />
          <span className="hidden sm:inline">Hướng dẫn cài đặt & sử dụng</span>
          <span className="sm:hidden">HD Cài đặt</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePortalTab('home')}
          className="px-6 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 hover:text-slate-800 text-xs font-bold rounded-2xl transition-all cursor-pointer border-none shadow-xs"
        >
          Quay về trang chủ
        </button>
      </div>
    </div>
  );
};
