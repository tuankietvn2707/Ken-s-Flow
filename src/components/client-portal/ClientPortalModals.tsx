import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Briefcase, Calendar, Smartphone, Check, ShieldCheck, Lock } from 'lucide-react';
import { PaymentSettings, Student } from '../../types';
import { triggerSuccessToast } from '../ui/WaterDropletToast';

interface ClientPortalModalsProps {
  student: Student;
  studentFullName: string;
  showStudentDetailsModal: boolean;
  setShowStudentDetailsModal: (val: boolean) => void;
  showWeeklyScheduleModal: boolean;
  setShowWeeklyScheduleModal: (val: boolean) => void;
  zoomedQr: boolean;
  setZoomedQr: (val: boolean) => void;
  showInstallGuide: boolean;
  setShowInstallGuide: (val: boolean) => void;
  installActiveTab: 'ios' | 'android' | 'desktop';
  setInstallActiveTab: (val: 'ios' | 'android' | 'desktop') => void;
  paymentSettings: PaymentSettings | null;
  unpaidTotal: number;
  qrNonce: number;
  isQrExpired: boolean;
  getVietQrBankId: (id: string) => string;
  getTransferNote: (suffix?: string) => string;
  sysPermission: NotificationPermission;
  requestSysPermission: () => Promise<NotificationPermission>;
  sendSysTestNotification: () => void;
}

export const ClientPortalModals: React.FC<ClientPortalModalsProps> = ({
  student,
  studentFullName,
  showStudentDetailsModal,
  setShowStudentDetailsModal,
  showWeeklyScheduleModal,
  setShowWeeklyScheduleModal,
  zoomedQr,
  setZoomedQr,
  showInstallGuide,
  setShowInstallGuide,
  installActiveTab,
  setInstallActiveTab,
  paymentSettings,
  unpaidTotal,
  qrNonce,
  isQrExpired,
  getVietQrBankId,
  getTransferNote,
  sysPermission,
  requestSysPermission,
  sendSysTestNotification,
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {showStudentDetailsModal && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-[32px] max-w-2xl w-full p-8 md:p-10 shadow-2xl relative border border-slate-100 text-left my-auto"
          >
            <button
              type="button"
              onClick={() => setShowStudentDetailsModal(false)}
              className="absolute right-5 top-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
            >
              <X className="w-6 h-6" />
            </button>

            <h3 className="text-xl font-black border-b border-slate-100 pb-5 mb-8 flex items-center gap-2">
              <span className="w-1.5 h-6 bg-gradient-to-b from-sky-400 to-teal-400 rounded-full"></span>
              <span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">
                HỒ SƠ KHÁCH HÀNG CHI TIẾT
              </span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Họ tên khách hàng
                </h4>
                <p className="text-base font-extrabold text-slate-800">{studentFullName}</p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Email
                </h4>
                <p className="text-base font-bold text-slate-700">{student.email || '—'}</p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Số điện thoại
                </h4>
                <p className="text-base font-bold text-slate-700">{student.phone || '—'}</p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Địa chỉ
                </h4>
                <p className="text-base font-bold text-slate-700 flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-slate-400" /> {student.address || '—'}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Nghề nghiệp / Lĩnh vực
                </h4>
                <p className="text-base font-bold text-slate-700">
                  <Briefcase className="w-4 h-4 inline mr-1 text-slate-400" />{' '}
                  {student.occupation || '—'}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Dịch vụ đang đăng ký
                </h4>
                <p className="text-base font-extrabold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded border border-sky-100 inline-block">
                  {student.currentLevel || 'Dịch vụ TutorFlow'}
                </p>
              </div>
              <div className="md:col-span-2">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Mục tiêu & Định hướng
                </h4>
                <p className="text-sm font-semibold text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">
                  {student.targetOutput || '—'}
                </p>
              </div>
              <div className="md:col-span-2">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Lịch làm việc cố định
                </h4>
                <p className="text-sm font-bold text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-sky-500" /> {student.fixedSchedule || '—'}
                </p>
              </div>
              <div className="md:col-span-2">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Mô tả chi tiết / Ghi chú
                </h4>
                <p className="text-sm font-semibold text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">
                  {student.notes || '—'}
                </p>
              </div>

              <div className="md:col-span-2 bg-gradient-to-tr from-sky-50 to-indigo-50/40 p-5 rounded-2xl border border-sky-100 space-y-4 text-left">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200/40 shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-tight">
                      KÍCH HOẠT THÔNG BÁO & CHẠY NGẦM TRÊN ĐIỆN THOẠI
                    </h4>
                    <p className="text-[10px] text-slate-500 font-semibold leading-tight">
                      Yêu cầu quyền để kích hoạt menu Thông báo trong Cài đặt iOS/Android
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-600 leading-relaxed space-y-1.5 font-semibold">
                  <p>
                    💡 <strong>Mẹo cho thiết bị iPhone/iPad:</strong> iOS sẽ ẩn hoàn toàn mục "Thông
                    báo" và "Làm mới ứng dụng trong nền" cho đến khi bạn yêu cầu quyền lần đầu.
                  </p>
                  <p>
                    Hãy nhấn nút dưới đây để cấp quyền và nhận thông báo đẩy tức thì từ hệ thống!
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await requestSysPermission();
                      if (res === 'granted') {
                        sendSysTestNotification();
                        triggerSuccessToast('Cấp quyền thành công! Đã gửi thông báo thử nghiệm.', {
                          title: 'Thông báo hệ thống',
                        });
                      } else {
                        triggerSuccessToast(
                          'Chưa bật được thông báo. Vui lòng kiểm tra cài đặt trình duyệt.',
                          { title: 'Cài đặt thông báo' }
                        );
                      }
                    }}
                    className="flex-1 py-2.5 px-4 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs rounded-xl transition-all shadow-xs cursor-pointer border-none text-center"
                  >
                    {sysPermission === 'granted'
                      ? '🔔 Gửi thông báo thử nghiệm'
                      : '✨ Yêu cầu quyền thông báo'}
                  </button>
                  {sysPermission === 'granted' && (
                    <div className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-xl text-xs font-black">
                      <Check className="w-4 h-4" /> Đã cấp quyền
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {showWeeklyScheduleModal && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-[32px] max-w-4xl w-full p-8 md:p-10 shadow-2xl relative border border-slate-100 text-left my-auto"
          >
            <button
              type="button"
              onClick={() => setShowWeeklyScheduleModal(false)}
              className="absolute right-5 top-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
            >
              <X className="w-6 h-6" />
            </button>

            <h3 className="text-xl font-black border-b border-slate-100 pb-5 mb-8 flex items-center gap-2">
              <span className="w-1.5 h-6 bg-gradient-to-b from-sky-400 to-teal-400 rounded-full"></span>
              <span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">
                LỊCH LÀM VIỆC ĐỊNH KỲ HÀNG TUẦN
              </span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
              {['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'].map(
                (day) => {
                  const scheduleText = student.fixedSchedule || '';
                  const hasDay = scheduleText.toLowerCase().includes(day.toLowerCase());
                  return (
                    <div
                      key={day}
                      className={`p-4 rounded-2xl border transition-all text-center flex flex-col items-center justify-center min-h-[140px] ${
                        hasDay
                          ? 'bg-sky-50/50 border-sky-200 text-sky-950 shadow-xs'
                          : 'bg-slate-50/40 border-slate-200 text-slate-400'
                      }`}
                    >
                      <span className="text-xs uppercase font-black tracking-wider block mb-2">
                        {day}
                      </span>
                      {hasDay ? (
                        <>
                          <div className="w-2 h-2 rounded-full bg-sky-500 mb-2 animate-pulse"></div>
                          <p className="text-xs font-extrabold leading-relaxed">Có lịch làm việc</p>
                          <span className="text-[10px] opacity-70 mt-1 block">
                            Xác nhận trực tiếp
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-semibold opacity-60">Trống</span>
                      )}
                    </div>
                  );
                }
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100">
              <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-sky-500" />
                Lịch học/làm việc thực tế tuần này (Từ giáo viên)
              </h4>

              {(() => {
                const getWeekStart = (d: Date) => {
                  const date = new Date(d);
                  const day = date.getDay();
                  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
                  const monday = new Date(date.setDate(diff));
                  monday.setHours(0, 0, 0, 0);
                  const year = monday.getFullYear();
                  const month = String(monday.getMonth() + 1).padStart(2, '0');
                  const dayStr = String(monday.getDate()).padStart(2, '0');
                  return `${year}-${month}-${dayStr}`;
                };

                const currentWeekStart = getWeekStart(new Date());
                const activeSyncedEvents = (student?.syncedEvents || []).filter(
                  (e) => e.weekStart === currentWeekStart && e.confirmed
                );

                const formatEventDateTime = (startDateTimeStr: string) => {
                  if (!startDateTimeStr) return { dayName: 'Lịch học', dateStr: '', timeStr: '' };
                  const d = new Date(startDateTimeStr);
                  const days = [
                    'Chủ Nhật',
                    'Thứ Hai',
                    'Thứ Ba',
                    'Thứ Tư',
                    'Thứ Năm',
                    'Thứ Sáu',
                    'Thứ Bảy',
                  ];
                  return {
                    dayName: days[d.getDay()],
                    dateStr: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
                    timeStr: d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                  };
                };

                if (activeSyncedEvents.length === 0) {
                  return (
                    <div className="p-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <p className="text-xs font-bold text-slate-500">
                        Chưa có lịch học thực tế nào được chốt tuần này
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                        Lịch học cụ thể được giáo viên sắp xếp sẽ hiển thị tự động tại đây.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeSyncedEvents.map((event) => {
                      const { dayName, dateStr, timeStr } = formatEventDateTime(
                        event.startDateTime
                      );
                      return (
                        <div
                          key={event.id}
                          className="bg-emerald-50/20 border border-emerald-100 rounded-2xl p-4 flex items-center justify-between gap-3 transition-all"
                        >
                          <div className="min-w-0 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                              <ShieldCheck className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-extrabold text-slate-800 text-xs">
                                  {dayName}
                                </span>
                                <span className="text-[9px] text-slate-400 font-bold bg-slate-100 px-1 py-0.5 rounded-md">
                                  {dateStr}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                                {event.summary}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 flex flex-col items-end">
                            <span className="font-mono text-xs font-extrabold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                              {timeStr}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </motion.div>
        </div>
      )}

      {zoomedQr && paymentSettings && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white rounded-[32px] p-6 max-w-sm w-full shadow-2xl relative text-center my-auto"
          >
            <button
              type="button"
              onClick={() => setZoomedQr(false)}
              className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
            >
              <X className="w-5 h-5" />
            </button>

            <h4 className="text-sm font-black text-slate-800 mb-4 mt-2">
              MÃ QR THANH TOÁN VIETQR CHUẨN
            </h4>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 inline-block relative">
              <img
                src={`https://img.vietqr.io/image/${getVietQrBankId(
                  paymentSettings.bankId
                )}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${
                  unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''
                }addInfo=${encodeURIComponent(
                  getTransferNote(qrNonce.toString().slice(-4))
                )}&accountName=${encodeURIComponent(paymentSettings.accountName)}&t=${qrNonce}`}
                alt="VietQR Zoomed"
                className={`w-72 h-72 object-contain mx-auto ${
                  isQrExpired ? 'filter blur-md opacity-20' : ''
                }`}
                referrerPolicy="no-referrer"
              />
              {isQrExpired && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-4">
                  <div className="bg-slate-900/90 text-rose-300 px-6 py-4 rounded-2xl flex flex-col items-center text-center backdrop-blur-sm shadow-xl">
                    <Lock className="w-8 h-8 mb-3 opacity-80" />
                    <p className="font-bold text-lg text-rose-200">Mã QR đã hết hạn!</p>
                    <p className="text-sm text-slate-300 mt-2 max-w-[250px]">
                      Đóng để tải lại mã QR động bảo mật mới.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-slate-500 font-bold mt-4 leading-relaxed px-4">
              Quét bằng app ngân hàng bất kỳ để hoàn thành chuyển khoản an toàn.
            </p>
          </motion.div>
        </div>
      )}

      {showInstallGuide && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-[32px] max-w-lg w-full p-8 shadow-2xl relative border border-slate-100 text-left my-auto"
          >
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="absolute right-5 top-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-4 mb-6 flex items-center gap-2">
              HƯỚNG DẪN CÀI ĐẶT ỨNG DỤNG (PWA)
            </h3>

            <div className="flex border-b border-slate-100 mb-6 gap-2">
              {(['ios', 'android', 'desktop'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInstallActiveTab(tab)}
                  className={`pb-2.5 px-4 text-xs font-extrabold capitalize border-b-2 transition-all cursor-pointer bg-transparent ${
                    installActiveTab === tab
                      ? 'border-sky-500 text-sky-500'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {tab === 'ios' ? 'iOS (iPhone/iPad)' : tab === 'android' ? 'Android' : 'Máy tính / PC'}
                </button>
              ))}
            </div>

            <div className="space-y-4 text-sm font-semibold text-slate-600">
              {installActiveTab === 'ios' && (
                <ol className="list-decimal pl-5 space-y-2.5 leading-relaxed">
                  <li>
                    Mở trình duyệt <strong className="text-slate-900">Safari</strong> trên iPhone
                    của bạn.
                  </li>
                  <li>
                    Nhấn vào biểu tượng <strong className="text-slate-900">Chia sẻ (Share)</strong>{' '}
                    (hình vuông có mũi tên lên) ở thanh công cụ dưới cùng.
                  </li>
                  <li>
                    Cuộn xuống và chọn{' '}
                    <strong className="text-slate-900">
                      "Thêm vào MH chính" (Add to Home Screen)
                    </strong>
                    .
                  </li>
                  <li>
                    Nhấn <strong className="text-slate-900">"Thêm" (Add)</strong> ở góc trên bên phải
                    để hoàn tất.
                  </li>
                </ol>
              )}

              {installActiveTab === 'android' && (
                <ol className="list-decimal pl-5 space-y-2.5 leading-relaxed">
                  <li>
                    Mở trình duyệt <strong className="text-slate-900">Google Chrome</strong> trên
                    điện thoại Android của bạn.
                  </li>
                  <li>
                    Nhấn vào biểu tượng{' '}
                    <strong className="text-slate-900">Ba dấu chấm dọc</strong> ở góc trên bên phải.
                  </li>
                  <li>
                    Chọn <strong className="text-slate-900">"Cài đặt ứng dụng" (Install app)</strong>{' '}
                    hoặc <strong className="text-slate-900">"Thêm vào MH chính"</strong>.
                  </li>
                  <li>
                    Xác nhận <strong className="text-slate-900">"Cài đặt"</strong> để hoàn tất.
                  </li>
                </ol>
              )}

              {installActiveTab === 'desktop' && (
                <ol className="list-decimal pl-5 space-y-2.5 leading-relaxed">
                  <li>
                    Mở trình duyệt{' '}
                    <strong className="text-slate-900">Google Chrome / Microsoft Edge</strong> trên
                    PC của bạn.
                  </li>
                  <li>
                    Nhìn lên thanh địa chỉ (URL), bạn sẽ thấy biểu tượng{' '}
                    <strong className="text-slate-900">
                      Cài đặt (hình máy tính kèm mũi tên tải xuống)
                    </strong>{' '}
                    ở góc phải.
                  </li>
                  <li>
                    Click vào biểu tượng đó và chọn{' '}
                    <strong className="text-slate-900">"Cài đặt" (Install)</strong>.
                  </li>
                  <li>
                    Biểu tượng phím tắt TutorFlow sẽ tự động xuất hiện trên màn hình Desktop của
                    bạn.
                  </li>
                </ol>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-8 w-full py-3 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm rounded-xl transition-colors shadow-xs cursor-pointer border-none text-center"
            >
              Đồng ý, tôi đã hiểu!
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
