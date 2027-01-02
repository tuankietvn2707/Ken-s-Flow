import React, { useEffect, useRef, useState } from 'react';
import { CalendarCheck, LockKeyhole, X } from 'lucide-react';
import type { Student } from '../../../types';
import type { TimeSlot } from '../../../types/booking';
import { formatVietnameseDate } from '../../../services/booking/identityHelpers';

interface StudentPickerProps {
  students: Student[];
  value: string;
  onChange: (id: string) => void;
  optional?: boolean;
}
export function ReservationStudentPicker({ students, value, onChange, optional }: StudentPickerProps) {
  const name = (s: Student) => s.name?.trim() || [s.lastName, s.firstName].filter(Boolean).join(' ');
  const active = students
    .filter((s) => s.status !== 'inactive' && s.role !== 'client' && name(s))
    .sort((a, b) => name(a).localeCompare(name(b), 'vi'));
  return (
    <div className="space-y-2">
      <label className="block text-xs font-black text-slate-700">
        Học viên đặt trước
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={!optional}
          className="mt-2 block min-w-0 max-w-full w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-900"
        >
          <option value="">
            {optional ? 'Mở cho mọi học viên khi đến giờ đăng ký' : 'Chọn học viên'}
          </option>
          {active.map((s) => (
            <option key={s.id} value={s.id}>
              {name(s)} · {s.classCode || s.currentLevel || 'Học viên'} · {s.id.slice(-6)}
            </option>
          ))}
        </select>
      </label>
      {!active.length ? (
        <p className="text-xs text-amber-700">Chưa có học viên đang học.</p>
      ) : (
        (!optional || value) && (
          <p className="flex items-start gap-2 text-xs leading-5 text-teal-800">
            <LockKeyhole size={15} className="mt-0.5 shrink-0" />
            Học viên thấy ca đặt trước ngay. Khi tuần đó mở đăng ký, ca tự chuyển thành
            đã đăng ký và học viên có thể tự hủy. Các bạn khác chỉ thấy tên và hình con vật.
          </p>
        )
      )}
    </div>
  );
}

export function ReservationDialog({
  students,
  slot,
  onClose,
  onAssign,
}: {
  students: Student[];
  slot: TimeSlot;
  onClose: () => void;
  onAssign: (id: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="assign-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto w-[min(94vw,440px)] rounded-3xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-950/45"
    >
      <form
        className="space-y-5 p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!selected || saving) return;
          setSaving(true);
          setError('');
          try {
            await onAssign(selected);
            onClose();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Chưa thể gán ca. Vui lòng thử lại.');
            setSaving(false);
          }
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-slate-900" id="assign-heading">
            Đặt trước cho học viên
          </h2>
          <button
            type="button"
            className="rounded-xl p-2 text-slate-600"
            disabled={saving}
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-teal-100 bg-teal-50 p-4 font-bold text-teal-900">
          <CalendarCheck size={24} />
          <div>
            <div className="text-sm">{formatVietnameseDate(slot.date)}</div>
            <div className="text-xl tabular-nums">
              {slot.startTime} – {slot.endTime}
            </div>
          </div>
        </div>
        <fieldset className="min-w-0" disabled={saving}>
          <ReservationStudentPicker students={students} value={selected} onChange={select} />
        </fieldset>
        {error && (
          <p role="alert" className="text-sm font-bold text-rose-700">
            {error}
          </p>
        )}
        <button
          className="w-full rounded-xl bg-teal-700 px-4 py-3 font-bold text-white disabled:opacity-50"
          disabled={!selected || saving}
        >
          {saving ? 'Đang đặt…' : 'Xác nhận đặt trước'}
        </button>
      </form>
    </dialog>
  );
}
