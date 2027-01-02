import { AnonymousBooking } from './AnonymousBooking';
import React from 'react';
import { Check, Clock3, FileText, Lock, RefreshCw, Sparkles, Star, X } from 'lucide-react';
import { TimeSlot } from '../../../types/booking';
import { formatVietnameseDate } from '../../../services/booking/identityHelpers';
import { WeekBookingStatus, WeekInfo, pad2 } from '../../../utils/bookingScheduleUtils';
import { getMaskedStudentLabel, CuteAnimalAvatar, CuteAnimalSvgIcon } from '../../../utils/cuteAnimalMask';
import { soundEffects } from '../../../utils/soundEffects';
import { PastelColorConfig } from '../../StudentManagementUtils';

interface StudentBookingDayListProps {
  groupedSlots: { [date: string]: TimeSlot[] };
  activeWeekStatus: WeekBookingStatus;
  activeTargetWeek: WeekInfo;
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

export const StudentBookingDayList: React.FC<StudentBookingDayListProps> = ({
  groupedSlots,
  activeWeekStatus,
  activeTargetWeek,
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
    <div className="space-y-6">
      {(Object.entries(groupedSlots) as [string, TimeSlot[]][]).map(([dateStr, daySlots]) => {
        const [y, m, d] = dateStr.split('-').map(Number);
        const dateObj = new Date(y, m - 1, d);
        const dayIndex = dateObj.getDay();
        const isWeekend = dayIndex === 0 || dayIndex === 6;
        const todayStr = new Date().toISOString().split('T')[0];
        const isToday = dateStr === todayStr;

        const freeSlotsCount = daySlots.filter((s) => s.status === 'available').length;
        const mySlotsCount = daySlots.filter((s) => s.status === 'booked' && checkIsMyBooking(s)).length;

        return (
          <div
            key={dateStr}
            className={`rounded-2xl sm:rounded-[28px] border-2 transition-all p-3.5 sm:p-6 space-y-3 sm:space-y-4 ${
              isToday
                ? 'bg-gradient-to-br from-teal-50/60 via-white to-slate-50/40 border-teal-300 border-b-[4px] sm:border-b-[6px] border-b-teal-400 shadow-sm ring-1 ring-teal-200/50'
                : isWeekend
                ? 'bg-gradient-to-br from-amber-50/40 via-white to-slate-50/30 border-amber-200 border-b-[4px] sm:border-b-[6px] border-b-amber-300 shadow-xs'
                : 'bg-white border-slate-200 border-b-[4px] sm:border-b-[6px] border-b-slate-300 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 sm:pb-3.5 gap-2">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div
                  className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center font-black shadow-xs border-2 ${
                    isToday
                      ? 'bg-teal-700 text-white border-teal-800'
                      : isWeekend
                      ? 'bg-amber-500 text-white border-amber-600'
                      : 'bg-indigo-600 text-white border-indigo-700'
                  }`}
                >
                  <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider leading-none">
                    {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][dayIndex]}
                  </span>
                  <span className="text-xs sm:text-base font-black leading-tight">{pad2(d)}</span>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-lg font-black text-slate-900">
                      {formatVietnameseDate(dateStr)}
                    </h3>
                    {isToday && (
                      <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black bg-teal-100 text-teal-800 border border-teal-300">
                        Hôm nay
                      </span>
                    )}
                    <span
                      className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black ${
                        isWeekend
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                    </span>
                  </div>

                  <p className="hidden sm:block text-xs text-slate-500 font-medium mt-0.5">
                    Tổng cộng {daySlots.length} ca học trong ngày
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
                {freeSlotsCount > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    <span>{freeSlotsCount} trống</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold bg-slate-100 text-slate-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                    <span>Hết ca</span>
                  </span>
                )}

                {mySlotsCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <Star className="w-3 h-3 fill-indigo-500 text-indigo-500" />
                    <span>{mySlotsCount} của bạn</span>
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
              {daySlots.map((slot) => {
                const isAvailable = slot.status === 'available';
                const isMyBooking = slot.status === 'booked' && checkIsMyBooking(slot);
                const isBookedByOther = slot.status === 'booked' && !isMyBooking;
                const isBusy = actionSlotId === slot.id;

                const maskInfo = getMaskedStudentLabel(slot, studentId, studentName);
                const otherColor = getSlotStudentPastelColor(slot);

                return (
                  <div
                    key={slot.id}
                    style={
                      isMyBooking
                        ? {
                            backgroundColor: myPastelColor.lightHex,
                            borderColor: myPastelColor.borderHex,
                            borderBottomColor: myPastelColor.hex,
                          }
                        : undefined
                    }
                    className={`p-3.5 sm:p-4 rounded-xl sm:rounded-[22px] border-2 transition-all duration-300 flex flex-col justify-between gap-2.5 sm:gap-3.5 relative ${
                      isMyBooking
                        ? 'border-b-[5px] shadow-sm hover:-translate-y-0.5 ring-1 ring-black/5'
                        : isAvailable
                        ? 'bg-white border-emerald-200 border-b-[4px] sm:border-b-[5px] border-b-emerald-300/90 hover:border-emerald-300 hover:border-b-emerald-400 hover:-translate-y-0.5 shadow-xs'
                        : 'bg-slate-50/90 border-slate-200 border-b-[3px] sm:border-b-[4px] border-b-slate-300/80 opacity-95'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2 sm:mb-2.5">
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-800 bg-white/90 px-2.5 py-1 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs">
                          <Clock3 className="w-3.5 h-3.5 text-slate-500" />
                          <span>
                            {slot.startTime} - {slot.endTime}
                          </span>
                        </div>

                        {isMyBooking && (
                          <span
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-2xs"
                            style={{ backgroundColor: myPastelColor.hex }}
                          >
                            <Check className="w-3 h-3 stroke-[3]" /> Của bạn
                          </span>
                        )}

                        {isAvailable && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span>Trống</span>
                          </span>
                        )}

                        {isBookedByOther && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                            <Lock className="w-3 h-3 text-slate-400" /> Đã đặt
                          </span>
                        )}
                      </div>

                      {isBookedByOther && !slot.reservedByTutor && (
                        <div
                          className="p-2 sm:p-2.5 rounded-xl border mb-2 flex items-center justify-between gap-2 shadow-2xs"
                          style={{
                            backgroundColor: otherColor.lightHex,
                            borderColor: otherColor.borderHex,
                          }}
                          title={`Khung giờ này đã được đăng ký bởi ${maskInfo.animal.title}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CuteAnimalAvatar animal={maskInfo.animal} size="sm" />
                            <div className="min-w-0">
                              <div className="text-[9px] uppercase font-bold text-slate-500 leading-tight">
                                Học viên giữ chỗ
                              </div>
                              <div className="text-xs font-black truncate" style={{ color: otherColor.hex }}>
                                {maskInfo.animal.title}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-md bg-white/90 border border-slate-200 shadow-2xs">
                            <span
                              className="w-2.5 h-2.5 rounded-full ring-1 ring-white"
                              style={{ backgroundColor: otherColor.hex }}
                            />
                            <span className="text-[10px] font-bold text-slate-600">G-Cal</span>
                          </div>
                        </div>
                      )}

                      {isMyBooking && (
                        <div
                          className="p-2.5 sm:p-3 rounded-xl border mb-2 flex items-center justify-between gap-2 shadow-2xs bg-white/90"
                          style={{ borderColor: myPastelColor.borderHex }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-white shadow-2xs flex items-center justify-center shrink-0"
                              style={{ backgroundColor: myPastelColor.hex }}
                            >
                              <Star className="w-4 h-4 fill-white text-white" />
                            </div>
                            <div className="min-w-0">
                              <div
                                className="text-[9px] uppercase font-black tracking-wider leading-tight"
                                style={{ color: myPastelColor.hex }}
                              >
                                Lịch của bạn • Google Calendar
                              </div>
                              <div className="text-xs font-black text-slate-900 truncate">
                                {studentName} (Chính bạn)
                              </div>
                            </div>
                          </div>
                          <span
                            className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
                            style={{ backgroundColor: myPastelColor.hex }}
                          />
                        </div>
                      )}

                      {slot.notes && (
                        <div className="flex items-start gap-1.5 text-xs text-slate-600 bg-slate-50/80 p-2 rounded-xl border border-slate-100 mb-2 font-medium">
                          <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-2 italic">{slot.notes}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      {isAvailable && (
                        activeWeekStatus.isOpen ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleBook(slot)}
                            className="w-full py-2 sm:py-2.5 px-3 sm:px-4 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:translate-y-0.5 transition-all shadow-xs border-2 border-emerald-500 border-b-4 border-b-emerald-800 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Đang đặt...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 text-emerald-200" />
                                <span>Chọn ca này</span>
                              </>
                            )}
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
                            className="w-full py-2.5 px-4 rounded-xl text-xs font-black text-indigo-900 bg-indigo-50 hover:bg-indigo-100 active:translate-y-0.5 transition-all border-2 border-indigo-200 border-b-4 border-b-indigo-400 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                            title="Chế độ xem trước - Cổng đăng ký sẽ mở vào lúc 20:00 Thứ 7"
                          >
                            <Lock className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Mở đăng ký 20:00 T7 (Xem trước)</span>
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
                          className="w-full py-2 sm:py-2.5 px-3 sm:px-4 rounded-xl text-xs font-black text-rose-700 bg-rose-50 hover:bg-rose-100 active:translate-y-0.5 transition-all border-2 border-rose-200 border-b-4 border-b-rose-300 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <X className="w-4 h-4 stroke-[2.5]" />
                          )}
                          <span>Hủy ca này</span>
                        </button>
                      )}

                      {isBookedByOther && slot.reservedByTutor && (
                        <AnonymousBooking />
                      )}
                      {isBookedByOther && !slot.reservedByTutor && (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2 px-3 rounded-xl text-xs font-bold text-slate-600 bg-slate-100/90 border border-slate-200/80 cursor-not-allowed text-center truncate select-none flex items-center justify-center gap-2"
                          title={`Đã được đăng ký bởi ${maskInfo.animal.title}`}
                        >
                          <CuteAnimalSvgIcon type={maskInfo.animal.iconType} className="w-4 h-4 shrink-0" />
                          <span className="text-slate-500 font-medium">Đã đăng ký:</span>
                          <span className="text-slate-800 font-bold truncate">{maskInfo.animal.name}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
