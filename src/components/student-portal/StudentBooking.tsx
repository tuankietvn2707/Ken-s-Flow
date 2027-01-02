import { db } from '../../firebase';
import { mergeSlots, visibleWeekSlots, watchOccupiedTimes } from '../../services/booking/privateBookings';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowRight, Calendar, Lock, RefreshCw, Timer } from 'lucide-react';
import confetti from 'canvas-confetti';
import { triggerSuccessToast } from '../ui/WaterDropletToast';
import {
  TimeSlot,
  BookingSystemConfig,
  DEFAULT_BOOKING_SYSTEM_CONFIG,
} from '../../types/booking';
import {
  subscribeTimeSlotsByTutor,
  subscribeBookingSystemConfig,
  fetchBookingConfigFromServer,
  fetchTimeSlotsFromServer,
  bookSlot,
  cancelSlotBooking,
  isSlotOwnedByStudent,
  formatVietnameseDate,
} from '../../services/bookingService';
import {
  getStudentBookingWindow,
  toHoChiMinhTime,
  parseYYYYMMDD,
  getWeekBookingStatus,
  WeekBookingStatus,
  getWeekInfoFromDate,
  getNextWeekInfo,
  WeekInfo,
} from '../../utils/bookingScheduleUtils';
import { soundEffects } from '../../utils/soundEffects';
import { getStudentPastelColor } from '../StudentManagementUtils';
import { StudentBookingHeader } from './booking/StudentBookingHeader';
import { StudentBookingWeekBoard } from './booking/StudentBookingWeekBoard';
import { StudentBookingDayList } from './booking/StudentBookingDayList';
import { StudentCancelBookingModal } from './booking/StudentCancelBookingModal';

interface StudentBookingProps {
  tutorId: string;
  studentId: string;
  studentName: string;
  privateSlots?:TimeSlot[];
  studentAliases?: string[];
  studentColor?: string;
  isTutorPreview?: boolean;
  onClose?: () => void;
}

export const StudentBooking: React.FC<StudentBookingProps> = ({
  tutorId,
  studentId,
  studentName,
  privateSlots = [],
  studentAliases = [],
  studentColor,
  isTutorPreview = false,
  onClose,
}) => {
  const [publicSlots, setSlots] = useState<TimeSlot[]>([]);
  const slots = useMemo(
    () =>
      mergeSlots(
        publicSlots,
        privateSlots.filter((s) => s.tutorId === tutorId && s.bookedBy === studentId)
      ),
    [publicSlots, privateSlots, tutorId, studentId]
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionSlotId, setActionSlotId] = useState<string | null>(null);
  const [calendarViewMode, setCalendarViewMode] = useState<'day-grouped' | 'week-board'>('day-grouped');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setSuccessMessage = useCallback((msg: string | null) => {
    if (msg) {
      triggerSuccessToast(msg, { title: 'Lịch học' });
    }
  }, []);

  const [filterMode, setFilterMode] = useState<'all' | 'available' | 'my_slots'>('all');
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [timeOfDayFilter, setTimeOfDayFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
  const [confirmCancelSlot, setConfirmCancelSlot] = useState<TimeSlot | null>(null);

  const checkIsMyBooking = useCallback(
    (slot: TimeSlot) => isSlotOwnedByStudent(slot, studentId, studentName, { aliases: studentAliases }),
    [studentId, studentName, studentAliases]
  );

  const myPastelColor = useMemo(
    () => getStudentPastelColor(studentId, studentColor),
    [studentId, studentColor]
  );

  const getSlotStudentPastelColor = (slot: TimeSlot) => {
    if (checkIsMyBooking(slot)) return myPastelColor;
    return getStudentPastelColor(slot.bookedBy || slot.studentName || slot.animalId || slot.id);
  };

  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const handleTick = () => {
      if (!document.hidden) setCurrentTime(new Date());
    };
    const timer = setInterval(handleTick, 1000);
    const handleVisibility = () => {
      if (!document.hidden) setCurrentTime(new Date());
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const [bookingConfig, setBookingConfig] = useState<BookingSystemConfig>(DEFAULT_BOOKING_SYSTEM_CONFIG);
  useEffect(() => {
    if (!tutorId) return;
    const unsub = subscribeBookingSystemConfig(
      tutorId,
      (cfg) => setBookingConfig(cfg),
      (err) => console.warn('[StudentBooking] Config subscription warning:', err)
    );
    return () => unsub();
  }, [tutorId]);

  const bookingWindow = useMemo(
    () => getStudentBookingWindow(currentTime, bookingConfig),
    [currentTime, bookingConfig]
  );

  useEffect(() => {
    if (!tutorId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const unsubscribe = subscribeTimeSlotsByTutor(
      tutorId,
      (updatedSlots) => {
        setSlots(updatedSlots);
        setIsLoading(false);
      },
      (err) => {
        setErrorMessage('Không thể kết nối danh sách lịch: ' + err.message);
        setIsLoading(false);
      }
    );
    return () => unsubscribe();
  }, [tutorId]);

  useEffect(() => {
    if (errorMessage) {
      const t = setTimeout(() => setErrorMessage(null), 6000);
      return () => clearTimeout(t);
    }
  }, [errorMessage]);

  const currentWeekInfo = useMemo(() => getWeekInfoFromDate(toHoChiMinhTime(currentTime)), [currentTime]);
  const nextWeekInfo = useMemo(() => getNextWeekInfo(currentWeekInfo), [currentWeekInfo]);

  const currentWeekSlots = useMemo(
    () => slots.filter((s) => s.date >= currentWeekInfo.startDateStr && s.date <= currentWeekInfo.endDateStr),
    [slots, currentWeekInfo]
  );
  const nextWeekSlots = useMemo(
    () => slots.filter((s) => s.date >= nextWeekInfo.startDateStr && s.date <= nextWeekInfo.endDateStr),
    [slots, nextWeekInfo]
  );

  const currentWeekAvailableCount = useMemo(
    () => currentWeekSlots.filter((s) => s.status === 'available').length,
    [currentWeekSlots]
  );
  const nextWeekAvailableCount = useMemo(
    () => nextWeekSlots.filter((s) => s.status === 'available').length,
    [nextWeekSlots]
  );

  const [selectedWeekTab, setSelectedWeekTab] = useState<'auto' | 'current' | 'next'>('auto');

  const currentWeekStatus: WeekBookingStatus = useMemo(
    () => getWeekBookingStatus(currentWeekInfo, currentTime, bookingConfig),
    [currentWeekInfo, currentTime, bookingConfig]
  );
  const nextWeekStatus: WeekBookingStatus = useMemo(
    () => getWeekBookingStatus(nextWeekInfo, currentTime, bookingConfig),
    [nextWeekInfo, currentTime, bookingConfig]
  );

  const activeTargetWeek: WeekInfo = useMemo(() => {
    if (selectedWeekTab === 'next') return nextWeekInfo;
    if (selectedWeekTab === 'current') return currentWeekInfo;
    return bookingWindow.targetWeek;
  }, [selectedWeekTab, nextWeekInfo, currentWeekInfo, bookingWindow.targetWeek]);

  const activeWeekStatus: WeekBookingStatus = useMemo(
    () => getWeekBookingStatus(activeTargetWeek, currentTime, bookingConfig),
    [activeTargetWeek, currentTime, bookingConfig]
  );

  const monday = activeTargetWeek.startDateStr;
  const open = activeWeekStatus.isOpen;
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [occupied, setOccupied] = useState<{ tutor: string; week: string; slots: TimeSlot[] }>();
  useEffect(() => {
    if (!tutorId || !open) {
      setOccupied(undefined);
      return;
    }
    return watchOccupiedTimes(db, tutorId, monday,
      times => setOccupied({ tutor: tutorId, week: monday, slots: times }),
      () => {
        setOccupied(undefined);
        setErrorMessage('Không tải được các ca đã đặt trước. Vui lòng kiểm tra kết nối.');
      }
    );
  }, [tutorId, monday, open, refreshIndex]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleManualRefresh = async () => {
    if (!tutorId || isRefreshing) return;
    setIsRefreshing(true);
    setRefreshIndex(n => n + 1);
    soundEffects.playClick();
    try {
      const [freshCfg, freshSlots] = await Promise.all([
        fetchBookingConfigFromServer(tutorId),
        fetchTimeSlotsFromServer(tutorId),
      ]);
      if (freshCfg) setBookingConfig(freshCfg);
      if (freshSlots && freshSlots.length >= 0) setSlots(freshSlots);
      soundEffects.playSuccess();
      setSuccessMessage('Đã đồng bộ dữ liệu lịch học mới nhất từ máy chủ!');
    } catch (e) {
      console.warn('Lỗi khi làm mới dữ liệu:', e);
      setErrorMessage('Không thể tải lại lịch từ máy chủ. Vui lòng kiểm tra kết nối mạng!');
    } finally {
      setIsRefreshing(false);
    }
  };

  const targetWeekSlots = useMemo(() => {
    if (bookingConfig.mode === 'manual_closed') return [];
    const scheduled = slots.filter(slot => slot.date >= monday && slot.date <= activeTargetWeek.endDateStr);
    const times = occupied?.tutor === tutorId && occupied.week === monday ? occupied.slots : [];
    return visibleWeekSlots(scheduled, times, open);
  }, [slots, bookingConfig.mode, monday, activeTargetWeek.endDateStr, open, occupied, tutorId]);

  const stats = useMemo(() => {
    const total = targetWeekSlots.length;
    const mySlots = targetWeekSlots.filter((s) => s.status === 'booked' && checkIsMyBooking(s));
    const available = targetWeekSlots.filter((s) => s.status === 'available');
    return { total, myCount: mySlots.length, availableCount: available.length };
  }, [targetWeekSlots, checkIsMyBooking]);

  const allMyBookedSlots = useMemo(
    () => slots.filter((s) => s.status === 'booked' && checkIsMyBooking(s)),
    [slots, checkIsMyBooking]
  );

  const otherWeeksMySlots = useMemo(
    () =>
      allMyBookedSlots.filter(
        (s) => s.date < activeTargetWeek.startDateStr || s.date > activeTargetWeek.endDateStr
      ),
    [allMyBookedSlots, activeTargetWeek]
  );

  const uniqueDates = useMemo(
    () => Array.from(new Set(targetWeekSlots.map((s) => s.date))).sort(),
    [targetWeekSlots]
  );

  const getTimeOfDay = (timeStr: string): 'morning' | 'afternoon' | 'evening' => {
    const hour = parseInt(timeStr.split(':')[0], 10) || 0;
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    return 'evening';
  };

  const filteredSlots = useMemo(() => {
    return targetWeekSlots.filter((slot) => {
      if (selectedDate !== 'all' && slot.date !== selectedDate) return false;
      if (filterMode === 'available' && slot.status !== 'available') return false;
      if (filterMode === 'my_slots') {
        if (slot.status !== 'booked') return false;
        if (!checkIsMyBooking(slot)) return false;
      }
      if (timeOfDayFilter !== 'all' && getTimeOfDay(slot.startTime) !== timeOfDayFilter) return false;
      return true;
    });
  }, [targetWeekSlots, selectedDate, filterMode, timeOfDayFilter, checkIsMyBooking]);

  const groupedSlots = useMemo(() => {
    const groups: { [date: string]: TimeSlot[] } = {};
    filteredSlots.forEach((slot) => {
      if (!groups[slot.date]) groups[slot.date] = [];
      groups[slot.date].push(slot);
    });
    Object.keys(groups).forEach((date) => {
      groups[date].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return groups;
  }, [filteredSlots]);

  const handleBook = async (slot: TimeSlot) => {
    if (actionSlotId || slot.status !== 'available') return;
    const slotWeek = getWeekInfoFromDate(parseYYYYMMDD(slot.date), toHoChiMinhTime(currentTime));
    const slotWeekStatus = getWeekBookingStatus(slotWeek, currentTime, bookingConfig);

    if (!slotWeekStatus.isOpen) {
      soundEffects.playWrong();
      setErrorMessage(
        slotWeekStatus.message ||
          `Cổng đăng ký cho Tuần ${slotWeek.weekNumber} hiện chưa mở! Hệ thống sẽ chính thức mở vào lúc 20:00 tối Thứ 7.`
      );
      return;
    }

    if (slot.date < activeTargetWeek.startDateStr || slot.date > activeTargetWeek.endDateStr) {
      soundEffects.playWrong();
      setErrorMessage(
        `Ca học ngày ${formatVietnameseDate(slot.date)} không nằm trong ${activeTargetWeek.label}. Vui lòng chuyển tab sang tuần tương ứng để đăng ký!`
      );
      return;
    }

    try {
      setActionSlotId(slot.id);
      setErrorMessage(null);
      soundEffects.playClick();

      const res = await bookSlot(slot.id, studentId, studentName);
      soundEffects.playSuccess();
      try {
        confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
      } catch {}

      setSuccessMessage(res.message);
      triggerSuccessToast(res.message || 'Bạn đã đặt lịch học thành công!', {
        title: 'Đặt lịch thành công',
        subText: `${formatVietnameseDate(slot.date)} • ${slot.startTime} - ${slot.endTime}`,
      });
    } catch (err: any) {
      console.error('[StudentBooking] Lỗi khi đăng ký:', err);
      soundEffects.playWrong();
      setErrorMessage(err.message || 'Đã có lỗi xảy ra trong quá trình đặt lịch. Vui lòng thử lại!');
    } finally {
      setActionSlotId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!confirmCancelSlot) return;
    try {
      setActionSlotId(confirmCancelSlot.id);
      setErrorMessage(null);
      soundEffects.playClick();

      const week = getWeekInfoFromDate(parseYYYYMMDD(confirmCancelSlot.date));
      if (!getWeekBookingStatus(week, new Date(), bookingConfig).isOpen) {
        setConfirmCancelSlot(null);
        throw new Error('Cổng đăng ký tuần này chưa mở hoặc đã đóng.');
      }
      const res = await cancelSlotBooking(
        confirmCancelSlot.id,
        studentId || studentName,
        isTutorPreview || studentId === 'test_student_preview_mode',
        { studentName, aliases: studentAliases,
          reservation: confirmCancelSlot.reservedByTutor ? confirmCancelSlot : undefined }
      );
      soundEffects.playSuccess();
      setSuccessMessage(res.message);
      triggerSuccessToast(res.message || 'Đã hủy lịch học thành công!', { title: 'Hủy lịch thành công' });
      setConfirmCancelSlot(null);
    } catch (err: any) {
      console.error('[StudentBooking] Lỗi khi hủy đăng ký:', err);
      soundEffects.playWrong();
      setConfirmCancelSlot(null);
      setErrorMessage(err.code === 'permission-denied'
        ? 'Không thể hủy ca này. Hãy kiểm tra lại thời gian mở đăng ký và lịch của bạn.'
        : err.message || 'Không thể hủy lịch học. Vui lòng thử lại!');
    } finally {
      setActionSlotId(null);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-8">
      <StudentBookingHeader
        studentName={studentName}
        onClose={onClose}
        stats={stats}
        otherWeeksMySlotsCount={otherWeeksMySlots.length}
        allMyBookedSlotsCount={allMyBookedSlots.length}
        errorMessage={errorMessage}
        setErrorMessage={setErrorMessage}
        activeWeekStatus={activeWeekStatus}
        activeTargetWeek={activeTargetWeek}
        bookingWindow={bookingWindow}
        bookingConfig={bookingConfig}
        currentWeekInfo={currentWeekInfo}
        nextWeekInfo={nextWeekInfo}
        currentWeekStatus={currentWeekStatus}
        nextWeekStatus={nextWeekStatus}
        currentWeekAvailableCount={currentWeekAvailableCount}
        nextWeekAvailableCount={nextWeekAvailableCount}
        setSelectedWeekTab={setSelectedWeekTab}
        isRefreshing={isRefreshing}
        handleManualRefresh={handleManualRefresh}
        myPastelColor={myPastelColor}
        filterMode={filterMode}
        setFilterMode={setFilterMode}
        targetWeekSlots={targetWeekSlots}
        calendarViewMode={calendarViewMode}
        setCalendarViewMode={setCalendarViewMode}
        timeOfDayFilter={timeOfDayFilter}
        setTimeOfDayFilter={setTimeOfDayFilter}
        uniqueDates={uniqueDates}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
      />

      {isLoading ? (
        <div className="py-20 text-center text-slate-400 space-y-3 bg-white rounded-3xl border border-slate-200">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
          <p className="text-sm font-bold text-slate-600">Đang tải danh sách lịch học...</p>
        </div>
      ) : activeWeekStatus.statusType === 'closed' || activeWeekStatus.statusType === 'transition' ? (
        <div className="py-16 px-6 text-center bg-gradient-to-b from-amber-50/90 via-white to-orange-50/40 rounded-3xl border-2 border-amber-300 border-b-[6px] border-b-amber-400 space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-amber-500 text-white flex items-center justify-center mx-auto shadow-md shadow-amber-500/20">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className="text-lg sm:text-xl font-black text-slate-900">
              {bookingConfig.mode === 'manual_closed'
                ? 'Cổng Đăng Ký Đang Tạm Khóa'
                : bookingConfig.mode === 'manual_finalized'
                  ? 'Lịch Đăng Ký Đã Được Chốt'
                  : activeWeekStatus.statusBadge || 'Cổng Đang Tạm Khóa Để Chốt & Reset Lịch'}
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{activeWeekStatus.message}</p>
          </div>
          {activeWeekStatus.statusType === 'transition' && (activeWeekStatus.secondsRemaining ?? 0) > 0 && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black shadow-xs">
              <Timer className="w-4 h-4 text-amber-700 animate-spin" />
              <span>
                Chính thức mở sau:{' '}
                <span className="font-mono text-sm font-black">{activeWeekStatus.formattedCountdown}</span>
              </span>
            </div>
          )}
        </div>
      ) : filteredSlots.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-dashed border-slate-200 p-6 space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {targetWeekSlots.length === 0
              ? `Chưa có ca học nào trong ${activeTargetWeek.label}`
              : 'Không tìm thấy khung giờ nào phù hợp'}
          </h3>
          <div className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
            {targetWeekSlots.length === 0 && activeTargetWeek.weekNumber === currentWeekInfo.weekNumber ? (
              <div className="space-y-3">
                <p>
                  Tuần {currentWeekInfo.weekNumber} hiện chưa có ca học nào mở thêm. Cổng đăng ký cho{' '}
                  <strong className="text-slate-900">Tuần {nextWeekInfo.weekNumber}</strong> sẽ chính thức mở
                  vào lúc 20:00 tối Thứ 7.
                </p>
                {nextWeekSlots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      setSelectedWeekTab('next');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition-all shadow-xs cursor-pointer"
                  >
                    <span>
                      Xem trước {nextWeekSlots.length} ca Tuần {nextWeekInfo.weekNumber} (Mở 20:00 T7)
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : filterMode === 'my_slots' ? (
              otherWeeksMySlots.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-slate-700 font-medium">
                    Bạn chưa có ca học nào trong{' '}
                    <strong className="text-slate-900">Tuần {activeTargetWeek.weekNumber}</strong>, nhưng bạn
                    đang có{' '}
                    <strong className="text-indigo-600 font-black">
                      {otherWeeksMySlots.length} ca học đã đăng ký
                    </strong>{' '}
                    an toàn ở tuần khác!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      setSelectedWeekTab(
                        activeTargetWeek.weekNumber === currentWeekInfo.weekNumber ? 'next' : 'current'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition-all shadow-xs cursor-pointer"
                  >
                    <span>
                      Xem {otherWeeksMySlots.length} ca ở Tuần{' '}
                      {activeTargetWeek.weekNumber === currentWeekInfo.weekNumber
                        ? nextWeekInfo.weekNumber
                        : currentWeekInfo.weekNumber}{' '}
                      ngay
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                'Bạn chưa đăng ký ca học nào trong tuần này. Hãy chuyển sang mục "Trống" để chọn khung giờ phù hợp nhé!'
              )
            ) : (
              'Hiện chưa có ca học nào theo bộ lọc này. Bạn hãy thử chọn ngày khác hoặc xem tất cả các ca nhé!'
            )}
          </div>
          {(filterMode !== 'all' || selectedDate !== 'all' || timeOfDayFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('all');
                setSelectedDate('all');
                setTimeOfDayFilter('all');
              }}
              className="mt-2 px-4 py-2.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              Xem tất cả các ca trong tuần
            </button>
          )}
        </div>
      ) : calendarViewMode === 'week-board' ? (
        <StudentBookingWeekBoard
          activeTargetWeek={activeTargetWeek}
          activeWeekStatus={activeWeekStatus}
          filteredSlots={filteredSlots}
          checkIsMyBooking={checkIsMyBooking}
          actionSlotId={actionSlotId}
          studentId={studentId}
          studentName={studentName}
          myPastelColor={myPastelColor}
          getSlotStudentPastelColor={getSlotStudentPastelColor}
          handleBook={handleBook}
          setConfirmCancelSlot={setConfirmCancelSlot}
          setErrorMessage={setErrorMessage}
        />
      ) : (
        <StudentBookingDayList
          groupedSlots={groupedSlots}
          activeWeekStatus={activeWeekStatus}
          activeTargetWeek={activeTargetWeek}
          checkIsMyBooking={checkIsMyBooking}
          actionSlotId={actionSlotId}
          studentId={studentId}
          studentName={studentName}
          myPastelColor={myPastelColor}
          getSlotStudentPastelColor={getSlotStudentPastelColor}
          handleBook={handleBook}
          setConfirmCancelSlot={setConfirmCancelSlot}
          setErrorMessage={setErrorMessage}
        />
      )}

      <StudentCancelBookingModal
        confirmCancelSlot={confirmCancelSlot}
        actionSlotId={actionSlotId}
        onClose={() => setConfirmCancelSlot(null)}
        onConfirmCancel={handleConfirmCancel}
      />
    </div>
  );
};

export default StudentBooking;
