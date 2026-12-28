import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { AlertTriangle, Smartphone, X } from 'lucide-react';
import { Student, StudentGroup } from '../../types';
import { getPastelColorConfig } from '../StudentManagementUtils';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { CalendarEvent } from './gcalTypes';

interface GoogleCalendarModalsProps {
  recordingEvent: {
    event: CalendarEvent;
    student?: Student;
    group?: StudentGroup;
    dateObj: Date;
  } | null;
  setRecordingEvent: React.Dispatch<
    React.SetStateAction<{
      event: CalendarEvent;
      student?: Student;
      group?: StudentGroup;
      dateObj: Date;
    } | null>
  >;
  recordTopic: string;
  setRecordTopic: React.Dispatch<React.SetStateAction<string>>;
  recordDuration: number;
  setRecordDuration: React.Dispatch<React.SetStateAction<number>>;
  isRecordingSubmitting: boolean;
  onQuickRecord: (e: React.FormEvent) => void;
  isAddModalOpen: boolean;
  setIsAddModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  students: Student[];
  groups?: StudentGroup[];
  selectedStudentId: string;
  setSelectedStudentId: React.Dispatch<React.SetStateAction<string>>;
  newSummary: string;
  setNewSummary: React.Dispatch<React.SetStateAction<string>>;
  newDate: string;
  setNewDate: React.Dispatch<React.SetStateAction<string>>;
  newStartTime: string;
  setNewStartTime: React.Dispatch<React.SetStateAction<string>>;
  newEndTime: string;
  setNewEndTime: React.Dispatch<React.SetStateAction<string>>;
  onAddEvent: (e: React.FormEvent) => void;
  showCapacitorCalendarInfo: boolean;
  setShowCapacitorCalendarInfo: React.Dispatch<React.SetStateAction<boolean>>;
  isTetTheme?: boolean;
}

export const GoogleCalendarModals: React.FC<GoogleCalendarModalsProps> = ({
  recordingEvent,
  setRecordingEvent,
  recordTopic,
  setRecordTopic,
  recordDuration,
  setRecordDuration,
  isRecordingSubmitting,
  onQuickRecord,
  isAddModalOpen,
  setIsAddModalOpen,
  students,
  groups = [],
  selectedStudentId,
  setSelectedStudentId,
  newSummary,
  setNewSummary,
  newDate,
  setNewDate,
  newStartTime,
  setNewStartTime,
  newEndTime,
  setNewEndTime,
  onAddEvent,
  showCapacitorCalendarInfo,
  setShowCapacitorCalendarInfo,
  isTetTheme = false,
}) => {
  const isGroupSelected = selectedStudentId.startsWith('group:');
  const selectedGroupObj = isGroupSelected
    ? groups.find((g) => g.id === selectedStudentId.slice('group:'.length))
    : undefined;

  return (
    <>
      <Modal
        isOpen={recordingEvent !== null}
        onClose={() => setRecordingEvent(null)}
        title="Ghi nhận lớp học"
      >
        {recordingEvent && (
          <form onSubmit={onQuickRecord} className="space-y-4 pt-4">
            <div
              className={`p-4 rounded-xl border mb-6 ${
                isTetTheme
                  ? 'bg-[#fff6df] border-[#e7c488]'
                  : recordingEvent.group
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-sky-50/50 border-sky-100'
              }`}
            >
              <p className="text-sm font-semibold mb-1">
                {recordingEvent.group ? (
                  <span className={`flex items-center gap-1.5 ${isTetTheme ? 'text-[#8c1d13]' : 'text-amber-900'}`}>
                    <span className={`w-2 h-2 rounded-full animate-pulse ${isTetTheme ? 'bg-[#c32b19]' : 'bg-amber-500'}`}></span>
                    Lớp học nhóm: <strong className={isTetTheme ? 'text-[#9b2116]' : 'text-amber-800'}>{recordingEvent.group.name}</strong> (
                    {recordingEvent.group.studentIds.length} học viên)
                  </span>
                ) : (
                  <span className={isTetTheme ? 'text-[#74382a]' : 'text-sky-900'}>
                    Học viên: <strong className={isTetTheme ? 'text-[#aa291c]' : 'text-sky-700'}>{recordingEvent.student?.name}</strong>
                  </span>
                )}
              </p>
              <p className={`text-sm font-medium ${isTetTheme ? 'text-[#8e4511]' : recordingEvent.group ? 'text-amber-800' : 'text-sky-800'}`}>
                Lịch học: {recordingEvent.dateObj.toLocaleDateString('vi-VN')}{' '}
                {recordingEvent.event.start.dateTime
                  ? `lúc ${recordingEvent.dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
                  : '(Cả ngày)'}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Chủ đề / Nội dung bài học</label>
              <Input
                required
                value={recordTopic}
                onChange={(e) => setRecordTopic(e.target.value)}
                placeholder="VD: Luyện đề Listening Test 1..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Thời lượng (số buổi quy đổi)</label>
              <Input
                type="number"
                step="0.5"
                min="0.5"
                required
                value={recordDuration}
                onChange={(e) => setRecordDuration(Number(e.target.value))}
              />
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button type="button" variant="outline" disabled={isRecordingSubmitting} onClick={() => setRecordingEvent(null)}>
                Hủy
              </Button>
              <Button type="submit" disabled={isRecordingSubmitting}>
                {isRecordingSubmitting ? 'Đang ghi nhận...' : 'Ghi nhận'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Thêm Lịch Học Trên Google Calendar">
        <form onSubmit={onAddEvent} className="p-1 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Chọn Nhóm hoặc Học Viên (Tự động gán màu Pastel & Tiêu đề)
            </label>
            <Select
              value={selectedStudentId}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedStudentId(val);
                if (val.startsWith('group:')) {
                  const grp = groups.find((g) => g.id === val.slice('group:'.length));
                  if (grp) {
                    const memberNames = (grp.studentIds || [])
                      .map((id) => {
                        const m = students.find((s) => s.id === id);
                        return m?.firstName || m?.name.split(/\s+/).slice(-1)[0];
                      })
                      .filter(Boolean)
                      .join(' & ');
                    setNewSummary(memberNames ? `${grp.name} (${memberNames})` : grp.name);
                  }
                } else if (val) {
                  const std = students.find((s) => s.id === val);
                  if (std) setNewSummary(`Lớp học: ${std.name}`);
                }
              }}
            >
              <option value="">-- Tự động nhận diện từ Tiêu đề hoặc chọn đối tượng --</option>
              {groups.length > 0 && (
                <optgroup label="Nhóm học">
                  {groups.map((g) => (
                    <option key={g.id} value={`group:${g.id}`}>
                      [Nhóm] {g.name} ({g.studentIds.length} học viên)
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Học viên">
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.goal ? `(${s.goal})` : ''}
                  </option>
                ))}
              </optgroup>
            </Select>

            {selectedGroupObj && (
              <div className="mt-2 flex items-center justify-between gap-2 p-2.5 rounded-xl border border-amber-200 bg-amber-50/70 text-xs font-bold text-amber-900">
                <span>Nhóm học: {selectedGroupObj.name}</span>
                <span>{selectedGroupObj.studentIds.length} thành viên</span>
              </div>
            )}

            {selectedStudentId &&
              !isGroupSelected &&
              (() => {
                const std = students.find((s) => s.id === selectedStudentId);
                const pastel = getPastelColorConfig(std?.targetColor);
                return (
                  <div
                    className="mt-2 flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs font-bold shadow-2xs"
                    style={{
                      backgroundColor: pastel.lightHex,
                      borderColor: pastel.borderHex,
                      color: pastel.textHex,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 shadow-2xs border border-white"
                        style={{ backgroundColor: pastel.hex }}
                      />
                      <span>Màu Pastel đồng bộ lên Google Calendar: {pastel.name}</span>
                    </div>
                    <span className="text-[11px] opacity-80">Mã màu GCal: #{pastel.colorId}</span>
                  </div>
                );
              })()}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Tiêu đề sự kiện</label>
            <Input
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Nhập tiêu đề, tên nhóm hoặc tên học viên (vd: Thư & Linh)..."
              required
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày diễn ra</label>
              <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Giờ bắt đầu</label>
              <Input type="time" value={newStartTime} onChange={(e) => setNewStartTime(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Giờ kết thúc</label>
              <Input type="time" value={newEndTime} onChange={(e) => setNewEndTime(e.target.value)} required />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-6">
            <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit">Lưu sự kiện & Đồng bộ Pastel</Button>
          </div>
        </form>
      </Modal>

      {showCapacitorCalendarInfo &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 z-50 my-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 font-bold">
                    <Smartphone className="w-5 h-5 text-sky-500" />
                    <span className="text-base text-slate-800">Đồng bộ Google Calendar di động</span>
                  </div>
                  <button
                    onClick={() => setShowCapacitorCalendarInfo(false)}
                    className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="flex gap-3 p-3.5 bg-sky-50/50 border border-sky-100/50 rounded-2xl">
                    <AlertTriangle className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Vì các giới hạn bảo mật Sandbox trên WebView di động (WKWebView), tính năng Đồng bộ trực tiếp Google Calendar qua Popup/Redirect <strong>không khả dụng</strong> trong ứng dụng di động đóng gói.
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Cách thiết lập đồng bộ lịch:
                    </h4>

                    <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0">
                        💡
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-800">Sử dụng Trình duyệt Web (Safari/Chrome)</p>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Bạn chỉ cần mở trình duyệt web (Safari trên iOS hoặc Chrome trên Android) trên điện thoại/máy tính của mình và truy cập địa chỉ:
                        </p>
                        <p className="text-xs font-semibold py-1.5 px-2 bg-slate-50 rounded-lg select-all text-sky-600 text-center">
                          https://ken-s-flow.vercel.app
                        </p>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Đăng nhập vào tài khoản của bạn tại đó rồi thực hiện kết nối với Google Calendar. Hệ thống sẽ tự động liên kết tài khoản và đồng bộ lịch học đồng thời cho cả ứng dụng điện thoại này!
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <Button
                    onClick={() => setShowCapacitorCalendarInfo(false)}
                    className="w-full py-4 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-sm rounded-xl font-bold text-white shadow-md"
                  >
                    Đã hiểu và tiếp tục
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>,
          document.body
        )}
    </>
  );
};
