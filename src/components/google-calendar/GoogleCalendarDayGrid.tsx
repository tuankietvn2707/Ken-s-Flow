import React from 'react';
import { Check, CheckCircle2, Clock, ExternalLink, EyeOff, Flower2, Sparkles, Trash2, Users } from 'lucide-react';
import { ClassSession, Student, StudentGroup } from '../../types';
import { getPastelColorConfig, PASTEL_PALETTE } from '../StudentManagementUtils';
import { CalendarEvent, CalendarMatchSource, WeekDayInfo } from './gcalTypes';

export interface MatchedEventItem {
  event: CalendarEvent;
  matchedGroup: StudentGroup | null;
  matchedStudent: Student | null;
  matchSource?: CalendarMatchSource | null;
  matchReason?: string;
}

interface GoogleCalendarDayGridProps {
  weekDays: WeekDayInfo[];
  matchedEventsWithMeta: MatchedEventItem[];
  students: Student[];
  classes: ClassSession[];
  accessToken: string | null;
  isTetTheme?: boolean;
  isChristmasTheme: boolean;
  isNationalDayTheme: boolean;
  canRecord: boolean;
  onOpenRecordModal: (
    event: CalendarEvent,
    student: Student | undefined,
    group: StudentGroup | undefined,
    dateObj: Date
  ) => void;
  onDeleteEvent: (e: React.MouseEvent, eventId: string) => void;
  onIgnoreEvent?: (e: React.MouseEvent, eventId: string) => void;
  onToggleConfirmEvent: (eventId: string, studentOrGroupId: string, confirmed: boolean, isGroup?: boolean) => void;
}

export const GoogleCalendarDayGrid: React.FC<GoogleCalendarDayGridProps> = ({
  weekDays,
  matchedEventsWithMeta,
  students,
  classes,
  accessToken,
  isTetTheme = false,
  isChristmasTheme,
  isNationalDayTheme,
  canRecord,
  onOpenRecordModal,
  onDeleteEvent,
  onIgnoreEvent,
  onToggleConfirmEvent,
}) => {
  const groupedEvents = Array.from({ length: 7 }, () => [] as MatchedEventItem[]);
  matchedEventsWithMeta.forEach((item) => {
    const startStr = item.event.start.dateTime || item.event.start.date;
    const dateObj = startStr ? new Date(startStr) : new Date();
    let day = dateObj.getDay();
    day = day === 0 ? 6 : day - 1;
    groupedEvents[day].push(item);
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-7 gap-2.5 sm:gap-3.5">
      {weekDays.map((dayInfo, index) => {
        const dayItems = groupedEvents[index];
        const isToday = dayInfo.isToday;

        return (
          <div
            key={dayInfo.short}
            className={`flex flex-col rounded-[20px] sm:rounded-[26px] p-2 sm:p-2.5 border-2 transition-all duration-300 ${
              isToday
                ? isTetTheme
                  ? 'bg-gradient-to-b from-[#fff2d2] to-[#fffaf0] border-[#e2a44c] border-b-[5px] sm:border-b-[6px] border-b-[#aa291c] shadow-[0_8px_22px_rgba(170,41,28,0.12)]'
                  : isChristmasTheme
                    ? 'bg-sky-50/70 border-sky-300 border-b-[5px] sm:border-b-[6px] border-b-sky-400 shadow-sm'
                    : isNationalDayTheme
                      ? 'bg-red-50/60 border-red-300 border-b-[5px] sm:border-b-[6px] border-b-red-400 shadow-sm'
                      : 'bg-indigo-50/50 border-indigo-300 border-b-[5px] sm:border-b-[6px] border-b-indigo-400 shadow-sm'
                : isTetTheme
                  ? 'bg-[#fffdf8]/95 border-[#ead1a7] border-b-[4px] sm:border-b-[5px] border-b-[#d7b277]'
                  : 'bg-white/80 border-slate-200/80 border-b-[4px] sm:border-b-[5px] border-b-slate-300/80'
            }`}
          >
            <div
              className={`flex items-center justify-between px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-xl sm:rounded-2xl border ${
                dayItems.length === 0 ? 'mb-1.5 md:mb-2.5' : 'mb-2 sm:mb-2.5'
              } ${
                isToday
                  ? isTetTheme
                    ? 'bg-gradient-to-r from-[#aa291c] via-[#c32b19] to-[#d97706] text-[#fff6d6] border-[#f5c876]/70 shadow-xs'
                    : isChristmasTheme
                      ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white border-sky-500 shadow-xs'
                      : isNationalDayTheme
                        ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white border-red-500 shadow-xs'
                        : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-500 shadow-xs'
                  : isTetTheme
                    ? 'bg-[#fff5de] text-[#6d3423] border-[#ebd1a4]'
                    : 'bg-slate-100/90 text-slate-700 border-slate-200/80'
              }`}
            >
              <div className="flex items-center sm:flex-col sm:items-start gap-2 sm:gap-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-xs tracking-tight uppercase">{dayInfo.short}</span>
                  {isToday && (
                    <span
                      className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                        isTetTheme
                          ? 'bg-[#ffe399]/25 text-[#fff6d6] border border-[#ffe399]/40'
                          : 'bg-white/25 text-white'
                      }`}
                    >
                      Hôm nay
                    </span>
                  )}
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    isToday
                      ? isTetTheme
                        ? 'text-[#ffe8ad]'
                        : 'text-white/85'
                      : isTetTheme
                        ? 'text-[#9e7758]'
                        : 'text-slate-400'
                  }`}
                >
                  {dayInfo.dateDisplay}
                </span>
              </div>

              <span
                className={`text-[11px] font-black px-2 py-0.5 rounded-xl border ${
                  isToday
                    ? isTetTheme
                      ? 'bg-[#fff8e4] text-[#9b2116] border-[#f5c876]'
                      : 'bg-white text-indigo-700 border-white/80'
                    : dayItems.length > 0
                      ? isTetTheme
                        ? 'bg-[#fffdf6] text-[#8c1d13] border-[#e7c488] shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 shadow-2xs'
                      : isTetTheme
                        ? 'bg-[#f6e8ca]/70 text-[#a58262] border-transparent'
                        : 'bg-slate-200/60 text-slate-400 border-transparent'
                }`}
              >
                {dayItems.length} ca
              </span>
            </div>

            <div className="flex flex-col gap-2 sm:gap-2.5 flex-1 min-h-0 md:min-h-[135px]">
              {dayItems.length === 0 ? (
                <div
                  className={`flex-1 flex flex-col items-center justify-center text-center py-2 md:py-6 px-2 rounded-xl md:rounded-2xl border border-dashed gap-1 ${
                    isTetTheme
                      ? 'border-[#e7c995] bg-[#fffaf0]/75'
                      : 'border-slate-200/70 bg-slate-50/40'
                  }`}
                >
                  {isTetTheme && <Flower2 className="w-3.5 h-3.5 text-[#d99b44]/70 hidden md:block" />}
                  <span className={`text-[11px] md:text-xs font-bold ${isTetTheme ? 'text-[#9e7a5a]' : 'text-slate-400'}`}>
                    Trống lịch dạy
                  </span>
                </div>
              ) : (
                dayItems.map(({ event, matchedGroup, matchedStudent, matchSource, matchReason }) => {
                  const startStr = event.start.dateTime || event.start.date;
                  const dateObj = startStr ? new Date(startStr) : new Date();
                  const isAllDay = !event.start.dateTime;

                  const pastel = matchedGroup
                    ? PASTEL_PALETTE[3] || getPastelColorConfig()
                    : matchedStudent
                    ? getPastelColorConfig(matchedStudent.targetColor)
                    : event.colorId
                    ? PASTEL_PALETTE.find((p) => p.colorId === event.colorId) || getPastelColorConfig()
                    : getPastelColorConfig();

                  const endStr = event.end?.dateTime || event.end?.date;
                  const endDateObj = endStr ? new Date(endStr) : null;

                  let durationBadge = '';
                  if (!isAllDay && endDateObj) {
                    const diffHours =
                      Math.round(((endDateObj.getTime() - dateObj.getTime()) / (1000 * 60 * 60)) * 10) / 10;
                    if (diffHours > 0 && diffHours <= 12) durationBadge = `${diffHours}h`;
                  }

                  const yyyy = dateObj.getFullYear();
                  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
                  const dd = String(dateObj.getDate()).padStart(2, '0');
                  const isoDate = `${yyyy}-${mm}-${dd}`;
                  const timeStr = event.start.dateTime
                    ? dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                    : '';

                  const isRecorded = matchedGroup
                    ? classes?.some((c) => c.groupId === matchedGroup.id && c.date === isoDate && (!c.time || c.time === timeStr))
                    : matchedStudent
                    ? classes?.some((c) => c.studentId === matchedStudent.id && c.date === isoDate && (!c.time || c.time === timeStr))
                    : false;

                  const isConfirmed = matchedGroup
                    ? matchedGroup.studentIds.length > 0 &&
                      matchedGroup.studentIds.every((sId) => {
                        const s = students.find((st) => st.id === sId);
                        return s?.syncedEvents?.some((se) => se.id === event.id && se.confirmed);
                      })
                    : matchedStudent?.syncedEvents?.find((se) => se.id === event.id)?.confirmed || false;

                  const initials = matchedStudent
                    ? matchedStudent.name
                        .split(' ')
                        .filter(Boolean)
                        .slice(-2)
                        .map((w) => w[0]?.toUpperCase())
                        .join('')
                    : '';

                  const groupMemberShortNames = matchedGroup
                    ? (matchedGroup.studentIds || [])
                        .map((id) => {
                          const m = students.find((s) => s.id === id);
                          if (!m) return null;
                          return m.firstName || m.name.split(/\s+/).slice(-1)[0];
                        })
                        .filter(Boolean)
                        .join(', ')
                    : '';

                  const showSmartBadge =
                    matchSource === 'ai' || matchSource === 'smart_group' || matchSource === 'smart_student' || matchSource === 'manual';

                  return (
                    <div
                      key={event.id}
                      onClick={() => {
                        if (!canRecord) return;
                        if (matchedGroup) {
                          onOpenRecordModal(event, undefined, matchedGroup, dateObj);
                        } else if (matchedStudent) {
                          onOpenRecordModal(event, matchedStudent, undefined, dateObj);
                        }
                      }}
                      className={`group flex flex-col justify-between border-2 border-b-[4px] sm:border-b-[5px] rounded-[16px] sm:rounded-[20px] p-2.5 sm:p-3 transition-all duration-200 relative overflow-hidden hover:-translate-y-0.5 hover:shadow-md ${
                        canRecord ? 'cursor-pointer' : ''
                      }`}
                      style={{
                        backgroundColor: pastel ? pastel.lightHex : '#FFFFFF',
                        borderColor: pastel ? pastel.borderHex : '#E2E8F0',
                        borderBottomColor: pastel ? pastel.hex : '#CBD5E1',
                      }}
                    >
                      <div
                        className="absolute -top-6 -right-6 w-16 h-16 rounded-full opacity-25 pointer-events-none"
                        style={{ backgroundColor: pastel ? pastel.hex : '#A0C4FF' }}
                      />

                      <div className="relative z-10 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-1.5">
                          {matchedGroup ? (
                            <div className="flex flex-col gap-1 min-w-0 flex-1">
                              <span className="inline-flex items-start gap-1 px-2 py-0.5 rounded-lg bg-amber-100/95 text-amber-900 border border-amber-300 text-[10px] font-black uppercase tracking-wide leading-tight w-fit max-w-full">
                                <Users className="w-3 h-3 shrink-0 text-amber-700 mt-0.5" />
                                <span className="line-clamp-2 break-words">
                                  {matchedGroup.name} ({matchedGroup.studentIds.length})
                                </span>
                              </span>
                              {groupMemberShortNames && (
                                <span className="text-[10px] font-bold text-amber-800/85 truncate pl-0.5">
                                  {groupMemberShortNames}
                                </span>
                              )}
                            </div>
                          ) : matchedStudent ? (
                            <div className="inline-flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-5 h-5 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-black shadow-2xs border border-white/80"
                                style={{
                                  backgroundColor: pastel ? pastel.hex : '#E2E8F0',
                                  color: pastel ? pastel.textHex : '#1E293B',
                                }}
                              >
                                {initials || 'HV'}
                              </span>
                              <span
                                className="text-[11px] font-black uppercase tracking-tight truncate"
                                style={{ color: pastel ? pastel.textHex : '#334155' }}
                              >
                                {matchedStudent.name}
                              </span>
                            </div>
                          ) : null}

                          <div className="flex items-center gap-0.5 shrink-0 opacity-70 group-hover:opacity-100 transition-opacity">
                            {onIgnoreEvent && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onIgnoreEvent(e, event.id);
                                }}
                                className="p-1 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-700 transition-colors cursor-pointer"
                                title="Ẩn lịch cá nhân (không phải buổi dạy)"
                              >
                                <EyeOff className="w-3 h-3" />
                              </button>
                            )}
                            <a
                              href={event.htmlLink}
                              onClick={(e) => e.stopPropagation()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded-lg hover:bg-white/80 text-slate-500 hover:text-indigo-600 transition-colors"
                              title="Mở trong Google Calendar"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            {accessToken && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteEvent(e, event.id);
                                }}
                                className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                title="Xóa sự kiện"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <h4
                          className="font-extrabold text-[13px] line-clamp-2 leading-snug"
                          style={{ color: pastel ? pastel.textHex : '#0F172A' }}
                        >
                          {event.summary || '(Không có tiêu đề)'}
                        </h4>

                        {showSmartBadge && (
                          <div
                            className={`inline-flex items-center gap-1 text-[9.5px] font-extrabold border px-1.5 py-0.5 rounded-md w-fit max-w-full ${
                              isTetTheme
                                ? 'text-[#97500e] bg-[#fff3d2]/95 border-[#ecc67c]'
                                : 'text-violet-700 bg-violet-50/90 border-violet-200/80'
                            }`}
                            title={matchReason || 'Nhận diện thông minh'}
                          >
                            <Sparkles className={`w-2.5 h-2.5 shrink-0 ${isTetTheme ? 'text-[#c97a16]' : 'text-violet-500'}`} />
                            <span className="truncate">
                              {matchSource === 'ai'
                                ? 'AI nhận diện'
                                : matchSource === 'manual'
                                ? 'Đã gán thủ công'
                                : 'Khớp thông minh'}
                            </span>
                          </div>
                        )}

                        <div
                          className={`rounded-xl px-2.5 py-1.5 border flex flex-col gap-1 shadow-2xs ${
                            isTetTheme
                              ? 'bg-[#fffdf8]/90 border-[#ebd3aa]/70'
                              : 'bg-white/85 border-black/5'
                          }`}
                        >
                          <div className={`flex items-center justify-between gap-1 text-[11px] font-bold ${isTetTheme ? 'text-[#613324]' : 'text-slate-700'}`}>
                            <div className="flex items-center gap-1 min-w-0">
                              <Clock
                                className="w-3 h-3 shrink-0"
                                style={{ color: pastel ? pastel.textHex : '#64748B' }}
                              />
                              <span className="truncate">
                                {isAllDay
                                  ? 'Cả ngày'
                                  : `${dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}${
                                      endDateObj
                                        ? ` - ${endDateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
                                        : ''
                                    }`}
                              </span>
                            </div>
                            {durationBadge && (
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.2 rounded-md shrink-0 ${
                                  isTetTheme ? 'bg-[#fff0c8] text-[#8e4511]' : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {durationBadge}
                              </span>
                            )}
                          </div>

                          {isRecorded && (
                            <div
                              className={`flex items-center gap-1 text-[10px] font-extrabold pt-0.5 border-t ${
                                isTetTheme
                                  ? 'text-[#146554] border-[#f0dfc0]'
                                  : 'text-emerald-700 border-slate-100'
                              }`}
                            >
                              <CheckCircle2 className={`w-3 h-3 shrink-0 ${isTetTheme ? 'text-[#146554]' : 'text-emerald-500'}`} />
                              <span>Đã ghi sổ buổi học</span>
                            </div>
                          )}
                        </div>

                        {matchedGroup ? (
                          <div className="pt-1 flex items-center justify-between gap-1 flex-wrap">
                            {isConfirmed ? (
                              <>
                                <div
                                  className={`flex items-center gap-1 text-white text-[10px] font-black px-2 py-1 rounded-xl shadow-2xs whitespace-nowrap ${
                                    isTetTheme ? 'bg-[#b45309]' : 'bg-amber-600'
                                  }`}
                                >
                                  <Check className="w-3 h-3 stroke-[3] shrink-0" />
                                  <span>Đã chốt nhóm</span>
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleConfirmEvent(event.id, matchedGroup.id, false, true);
                                  }}
                                  className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-lg hover:bg-white/60 transition-colors cursor-pointer whitespace-nowrap ${
                                    isTetTheme ? 'text-[#8a5b42] hover:text-[#aa291c]' : 'text-slate-500 hover:text-rose-600'
                                  }`}
                                >
                                  Hoàn tác
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleConfirmEvent(event.id, matchedGroup.id, true, true);
                                }}
                                className={`w-full text-white text-[11px] font-black py-1.5 px-2.5 rounded-xl border border-b-[3px] active:border-b active:translate-y-[1px] shadow-2xs transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                  isTetTheme
                                    ? 'bg-gradient-to-r from-[#c97a16] to-[#d97706] hover:from-[#b4670e] hover:to-[#c26305] border-[#f2c46d] border-b-[#8e4511]'
                                    : 'bg-amber-500 hover:bg-amber-600 border-amber-400 border-b-amber-700'
                                }`}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>Chốt nhóm ({matchedGroup.studentIds.length})</span>
                              </button>
                            )}
                          </div>
                        ) : matchedStudent ? (
                          <div className="pt-1 flex items-center justify-between gap-1 flex-wrap">
                            {isConfirmed ? (
                              <>
                                <div
                                  className={`flex items-center gap-1 text-white text-[10px] font-black px-2 py-1 rounded-xl shadow-2xs whitespace-nowrap ${
                                    isTetTheme ? 'bg-[#146554]' : 'bg-emerald-600'
                                  }`}
                                >
                                  <Check className="w-3 h-3 stroke-[3] shrink-0" />
                                  <span>Đã xác nhận</span>
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleConfirmEvent(event.id, matchedStudent.id, false);
                                  }}
                                  className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-lg hover:bg-white/60 transition-colors cursor-pointer whitespace-nowrap ${
                                    isTetTheme ? 'text-[#8a5b42] hover:text-[#aa291c]' : 'text-slate-500 hover:text-rose-600'
                                  }`}
                                >
                                  Hoàn tác
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleConfirmEvent(event.id, matchedStudent.id, true);
                                }}
                                className={`w-full text-[11px] font-black py-1.5 px-2.5 rounded-xl border border-b-[3px] active:border-b active:translate-y-[1px] shadow-2xs transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                  isTetTheme
                                    ? 'bg-[#fffdf7] hover:bg-[#aa291c] text-[#7c291b] hover:text-[#fff6d6] border-[#e7c488] border-b-[#c99b52] hover:border-[#c32b19] hover:border-b-[#6f120b]'
                                    : 'bg-white/95 hover:bg-indigo-600 text-slate-800 hover:text-white border-slate-200/90 border-b-slate-300 hover:border-indigo-500 hover:border-b-indigo-800'
                                }`}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>Xác nhận lịch</span>
                              </button>
                            )}
                          </div>
                        ) : null}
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
  );
};
