import type { Student } from '../../../types';
import { ReservationStudentPicker } from './ReservationDialog';
import React from 'react';
import { Plus, RefreshCw, X } from 'lucide-react';
import { soundEffects } from '../../../utils/soundEffects';

interface BookingSingleSlotTabProps {
  students: Student[];
  singleDate: string;
  setSingleDate: (v: string) => void;
  singleStartTime: string;
  setSingleStartTime: (v: string) => void;
  singleEndTime: string;
  setSingleEndTime: (v: string) => void;
  singleNotes: string;
  setSingleNotes: (v: string) => void;
  isSubmittingSingle: boolean;
  onSubmit: (e: React.FormEvent, studentId?: string) => void;
  onCancel: () => void;
}

export const BookingSingleSlotTab: React.FC<BookingSingleSlotTabProps> = ({
  students,
  singleDate,
  setSingleDate,
  singleStartTime,
  setSingleStartTime,
  singleEndTime,
  setSingleEndTime,
  singleNotes,
  setSingleNotes,
  isSubmittingSingle,
  onSubmit,
  onCancel,
}) => {
  const [studentId, select] = React.useState('');
  return (
    <form
      onSubmit={(event) => onSubmit(event, studentId || undefined)}
      className="bg-white rounded-[28px] p-6 sm:p-8 border-2 border-slate-200 border-b-[6px] border-b-slate-300 shadow-sm space-y-6"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-600" /> Thêm Một Khung Giờ Học Cụ Thể
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Thiết lập một ca học riêng biệt cho một ngày bất kỳ.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            onCancel();
          }}
          className="text-slate-400 hover:text-slate-600 p-2"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
            Ngày Dạy (YYYY-MM-DD)
          </label>
          <input
            type="date"
            value={singleDate}
            onChange={(e) => setSingleDate(e.target.value)}
            required
            className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-sm font-bold text-slate-800"
          />
        </div>
        <div>
          <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
            Giờ Bắt Đầu (HH:mm)
          </label>
          <input
            type="time"
            value={singleStartTime}
            onChange={(e) => setSingleStartTime(e.target.value)}
            required
            className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-sm font-bold text-slate-800"
          />
        </div>
        <div>
          <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
            Giờ Kết Thúc (HH:mm)
          </label>
          <input
            type="time"
            value={singleEndTime}
            onChange={(e) => setSingleEndTime(e.target.value)}
            required
            className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-sm font-bold text-slate-800"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
          Ghi chú thêm cho ca học (Tùy chọn)
        </label>
        <input
          type="text"
          value={singleNotes}
          onChange={(e) => setSingleNotes(e.target.value)}
          placeholder="VD: Ca phụ đạo 1 kèm 1, Luyện phát âm cấp tốc..."
          className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-sm font-medium"
        />
      </div>

      <ReservationStudentPicker optional students={students} value={studentId} onChange={select} />
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            onCancel();
          }}
          className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isSubmittingSingle}
          className="px-6 py-2.5 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all shadow-md border-2 border-indigo-500 border-b-4 border-b-indigo-800 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
        >
          {isSubmittingSingle ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" /> Đang lưu...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" /> {studentId ? 'Đặt trước cho học viên' : 'Mở Khung Giờ'}
            </>
          )}
        </button>
      </div>
    </form>
  );
};
