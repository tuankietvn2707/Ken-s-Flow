import { AnonymousBooking } from './AnonymousBooking';
import React from 'react';
import { Clock, Lock, RefreshCw, Sparkles, X } from 'lucide-react';
import { TimeSlot } from '../../../types/booking';
import { WeekBookingStatus, WeekInfo } from '../../../utils/bookingScheduleUtils';
import { getMaskedStudentLabel, CuteAnimalAvatar } from '../../../utils/cuteAnimalMask';
import { soundEffects } from '../../../utils/soundEffects';
import { PastelColorConfig } from '../../StudentManagementUtils';

interface StudentBookingWeekBoardProps {
  activeTargetWeek: WeekInfo;
  activeWeekStatus: WeekBookingStatus;
  filteredSlots: TimeSlot[];
  checkIsMyBooking: (slot: TimeSlot) => boolean;
  actionSlotId: string | null;
  studentId: string;
  studentName: string;
  myPastelColor: PastelColorConfig;
  getSlotStudentPastelColor: (slot: TimeSlot) => PastelColorConfig;
  handleBook: (slot: TimeSlot) => void;
  setConfirmCancelSlot: React.Dispatch<React.SetStateAction<TimeSlot | null>>;
  setErrorMessage: React.Dispatch<React.SetStateAction<string | null>>;
}

export const StudentBookingWeekBoard: React.FC<StudentBookingWeekBoardProps> = ({
  activeTargetWeek,
  activeWeekStatus,
  filteredSlots,
  checkIsMyBooking,
  actionSlotId,
  studentId,
  studentName,
  myPastelColor,
  getSlotStudentPastelColor,
  handleBook,
  setConfirmCancelSlot,
  setErrorMessage,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black uppercase text-teal-800 bg-teal-100 px-3 py-1 rounded-full border border-teal-200">
            Bảng Lịch Tuần (Thứ 2 ➔ Chủ Nhật)
          </span>
          <span className="text-xs font-bold text-slate-500">
            {activeTargetWeek.label}
          </span>
        </div>
        <span className="text-xs font-medium text-slate-400 italic">
          Các ngày sẽ tự động xuống hàng linh hoạt theo kích thước màn hình
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1850px]:grid-cols-7 gap-4 items-start">
        {activeTargetWeek.days.map((day) => {
          const daySlots = filteredSlots
            .filter((s) => s.date === day.dateStr)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          const todayStr = new Date().toISOString().split('T')[0];
          const isToday = day.dateStr === todayStr;
          const freeCount = daySlots.filter((s) => s.status === 'available').length;

          return (
            <div
              key={day.dateStr}
              className={`rounded-2xl border-2 flex flex-col transition-all min-h-[360px] ${
                isToday
                  ? 'bg-gradient-to-b from-teal-50/70 to-white border-teal-400 border-b-[5px] border-b-teal-500 shadow-md ring-2 ring-teal-300/40'
                  : day.isWeekend
                  ? 'bg-amber-50/30 border-amber-200/90 border-b-[4px] border-b-amber-300'
                  : 'bg-slate-50/50 border-slate-200 border-b-[4px] border-b-slate-300'
              }`}
            >
              <div
                className={`p-3.5 border-b rounded-t-2xl flex flex-col justify-between gap-2 ${
                  isToday
                    ? 'bg-teal-700 text-white border-teal-800'
                    : day.isWeekend
                    ? 'bg-amber-100 text-amber-950 border-amber-200'
                    : 'bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider">
                    {day.shortName} - {day.dayName}
                  </span>
                  {isToday ? (
                    <span className="text-[9px] font-black bg-white text-teal-800 px-2 py-0.5 rounded-md shadow-xs whitespace-nowrap">
                      HÔM NAY
                    </span>
                  ) : (
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${
                        day.isWeekend ? 'bg-amber-200/80 text-amber-900' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {day.isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span className={`text-base font-black ${isToday ? 'text-teal-100' : 'text-slate-900'}`}>
                    {day.dateStr.split('-').slice(1).reverse().join('/')}
                  </span>
                  <span className="text-[11px] font-bold opacity-90">
                    {freeCount > 0 ? (
                      <span className={isToday ? 'text-teal-200 font-black' : 'text-emerald-700 font-black'}>
                        {freeCount} trống
                      </span>
                    ) : (
                      <span className="opacity-60">0 trống</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto max-h-[520px]">
                {daySlots.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 space-y-1">
                    <p className="text-xs font-medium italic">Không có ca</p>
                  </div>
                ) : (
                  daySlots.map((slot) => {
                    const isAvailable = slot.status === 'available';
                    const isMyBooking = slot.status === 'booked' && checkIsMyBooking(slot);
                    const isBookedByOther = slot.status === 'booked' && !isMyBooking;
                    const isBusy = actionSlotId === slot.id;
                    const maskInfo = getMaskedStudentLabel(slot, studentId, studentName);

                    return (
                      <div
                        key={slot.id}
                        style={
                          isMyBooking
                            ? {
                                backgroundColor: myPastelColor.lightHex,
                                borderColor: myPastelColor.borderHex,
                              }
                            : undefined
                        }
                        className={`p-3 rounded-xl border-2 transition-all duration-200 flex flex-col justify-between gap-2.5 ${
                          isMyBooking
                            ? 'border-b-[4px] shadow-xs ring-1 ring-black/5'
                            : isAvailable
                            ? 'bg-white border-emerald-200 border-b-[4px] border-b-emerald-300 hover:border-emerald-300 hover:scale-[1.01] shadow-xs'
                            : 'bg-slate-50 border-slate-200 border-b-[3px] border-b-slate-300 opacity-95'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          {isMyBooking ? (
                            <span
                              className="text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap text-white shadow-2xs"
                              style={{ backgroundColor: myPastelColor.hex }}
                            >
                              Lịch của bạn
                            </span>
                          ) : isAvailable ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap bg-emerald-100 text-emerald-800">
                              Trống
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap bg-slate-200 text-slate-700">
                              Đã giữ chỗ
                            </span>
                          )}

                          <span className="text-xs font-black text-slate-800 flex items-center gap-1 whitespace-nowrap">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{slot.startTime} - {slot.endTime}</span>
                          </span>
                        </div>

                        {isBookedByOther && slot.reservedByTutor && <AnonymousBooking />}
                        {isBookedByOther && !slot.reservedByTutor && (() => {
                          const otherColor = getSlotStudentPastelColor(slot);
                          return (
                            <div
                              className="p-2 rounded-lg border flex items-center justify-between gap-1.5 shadow-2xs"
                              style={{
                                backgroundColor: otherColor.lightHex,
                                borderColor: otherColor.borderHex,
                              }}
                              title={`Đã được đăng ký bởi ${maskInfo.animal.title}`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <CuteAnimalAvatar animal={maskInfo.animal} size="sm" />
                                <span
                                  className="text-xs font-black truncate"
                                  style={{ color: otherColor.hex }}
                                >
                                  {maskInfo.animal.name}
                                </span>
                              </div>
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
                                style={{ backgroundColor: otherColor.hex }}
                                title="Màu Google Calendar"
                              />
                            </div>
                          );
                        })()}

                        <div>
                          {isAvailable && (
                            activeWeekStatus.isOpen ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleBook(slot)}
                                className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                                )}
                                <span>Đặt Ca Này</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEffects.playClick();
                                  setErrorMessage(
                                    activeWeekStatus.message ||
                                      `Cổng đăng ký sẽ chính thức mở vào lúc 20:00 tối Thứ 7 để đăng ký cho ${activeTargetWeek.label}. Bạn hãy quay lại vào đúng 20:00 nhé!`
                                  );
                                }}
                                className="w-full py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                                title="Chế độ xem trước - Cổng đăng ký sẽ mở vào lúc 20:00 Thứ 7"
                              >
                                <Lock className="w-3 h-3 text-slate-500" />
                                <span>Mở 20:00 T7</span>
                              </button>
                            )
                          )}

                          {isMyBooking && slot.reservedByTutor && (
                        <span className="block rounded-lg bg-teal-50 px-2 py-2 text-xs font-bold text-teal-800">
                          Giáo viên đã đặt trước · Liên hệ giáo viên để đổi ca
                        </span>
                      )}
                      {isMyBooking && !slot.reservedByTutor && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                soundEffects.playClick();
                                setConfirmCancelSlot(slot);
                              }}
                              className="w-full py-1.5 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
                            >
                              {isBusy ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <X className="w-3.5 h-3.5" />
                              )}
                              <span>Hủy Ca Này</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
