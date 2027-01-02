import {db} from '../firebase';
import {useReservations} from './useReservations';
import {assignReservation,mergeSlots,removeSlot} from '../services/booking/privateBookings';
import { getStudentBookingWindow, isPendingReservation } from '../utils/bookingScheduleUtils';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { triggerSuccessToast } from '../components/ui/WaterDropletToast';
import {
  TimeSlot,
  SlotPreset,
  DEFAULT_WEEKDAY_PRESETS,
  DEFAULT_WEEKEND_PRESETS,
  BookingSystemConfig,
  DEFAULT_BOOKING_SYSTEM_CONFIG,
} from '../types/booking';
import {
  subscribeTimeSlotsByTutor,
  subscribeTimeSlotsByDateRange,
  subscribeBookingSystemConfig,
  fetchBookingSummaryCounts,
  type BookingSummaryCounts,
  updateBookingSystemConfig,
  createTimeSlot,
  batchCreateDirectSlots,
  deleteTimeSlot,
  cancelSlotBooking,
  formatVietnameseDate,
  cleanupPastClosedSlots,
  cleanupWeekSlots,
} from '../services/bookingService';
import {
  parseYYYYMMDD,
  getWeekInfoFromDate,
  getNextWeekInfo,
  isDateInWeek,
  getBatchWeeks,
} from '../utils/bookingScheduleUtils';
import { soundEffects } from '../utils/soundEffects';
import { Student } from '../types';
import { getStudentPastelColor } from '../components/StudentManagementUtils';
import { BookingConfirmModalState } from '../components/dashboard/booking/BookingConfirmAndPreviewModals';

export const useBookingManagerState = (tutorId: string, students: Student[] = []) => {
  const getSlotStudentPastelColor = (slot: TimeSlot) => {
    const matchedStudent = students.find((s) => {
      if (slot.bookedBy && s.id === slot.bookedBy) return true;
      if (!slot.reservedByTutor && slot.studentName) {
        const sFullName = `${s.lastName || ''} ${s.firstName || ''}`.trim().toLowerCase();
        const sName = (s.name || '').trim().toLowerCase();
        const target = slot.studentName.trim().toLowerCase();
        return sFullName === target || sName === target;
      }
      return false;
    });

    return getStudentPastelColor(
      matchedStudent?.id || slot.bookedBy || slot.studentName || 'student_default',
      matchedStudent?.customColor || matchedStudent?.color
    );
  };

  const [publicSlots, setSlots] = useState<TimeSlot[]>([]);
  const reservations = useReservations(tutorId, null);
  const [assigning, setAssigning] = useState<TimeSlot | null>(null);
  const handleAssign = async (studentId: string) => {
    if (!assigning) return;
    await assignReservation(db, tutorId, assigning, studentId);
    setSuccessMsg('Đã đặt trước cho ' + students.find((s) => s.id === studentId)?.name + '.');
  };
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsgState] = useState<string | null>(null);
  const setSuccessMsg = (msg: string | null) => {
    setSuccessMsgState(msg);
    if (msg) {
      triggerSuccessToast(msg, { title: 'Lịch đặt hẹn' });
    }
  };

  const [activeTab, setActiveTab] = useState<
    'list' | 'create-batch' | 'create-single' | 'customize-presets'
  >('list');
  const [calendarViewMode, setCalendarViewMode] = useState<'day-grouped' | 'week-board'>(
    'day-grouped'
  );
  const [filterStatus, setFilterStatus] = useState<'all' | 'available' | 'booked'>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [weekdayPresets, setWeekdayPresets] = useState<SlotPreset[]>(() => {
    try {
      const saved = localStorage.getItem(`tutorflow_booking_presets_${tutorId || 'default'}_wd`);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading weekday presets:', e);
    }
    return DEFAULT_WEEKDAY_PRESETS;
  });

  const [weekendPresets, setWeekendPresets] = useState<SlotPreset[]>(() => {
    try {
      const saved = localStorage.getItem(`tutorflow_booking_presets_${tutorId || 'default'}_we`);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading weekend presets:', e);
    }
    return DEFAULT_WEEKEND_PRESETS;
  });

  const savePresets = (wd: SlotPreset[], we: SlotPreset[]) => {
    setWeekdayPresets(wd);
    setWeekendPresets(we);
    try {
      localStorage.setItem(
        `tutorflow_booking_presets_${tutorId || 'default'}_wd`,
        JSON.stringify(wd)
      );
      localStorage.setItem(
        `tutorflow_booking_presets_${tutorId || 'default'}_we`,
        JSON.stringify(we)
      );
    } catch (e) {
      console.error('Error saving presets:', e);
    }
  };

  const [actionSlotId, setActionSlotId] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<BookingConfirmModalState | null>(null);

  const [singleDate, setSingleDate] = useState<string>(
    () => new Date().toISOString().split('T')[0]
  );
  const [singleStartTime, setSingleStartTime] = useState<string>('18:00');
  const [singleEndTime, setSingleEndTime] = useState<string>('19:30');
  const [singleNotes, setSingleNotes] = useState<string>('');
  const [isSubmittingSingle, setIsSubmittingSingle] = useState<boolean>(false);

  const [batchDates, setBatchDates] = useState<string[]>([]);
  const [batchMode, setBatchMode] = useState<'smart' | 'manual'>('smart');
  const [manualSelectedPresets, setManualSelectedPresets] = useState<string[]>([]);
  const [isSubmittingBatch, setIsSubmittingBatch] = useState<boolean>(false);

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

  const [bookingConfig, setBookingConfig] = useState<BookingSystemConfig>(
    DEFAULT_BOOKING_SYSTEM_CONFIG
  );
  const [isStudentPreviewOpen, setIsStudentPreviewOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!tutorId) return;
    const unsub = subscribeBookingSystemConfig(
      tutorId,
      (cfg) => setBookingConfig(cfg),
      (err) => console.warn('[BookingManager] Config subscription warning:', err)
    );
    return () => unsub();
  }, [tutorId]);

  const handleUpdateBookingConfig = async (configUpdate: Partial<BookingSystemConfig>) => {
    if (!tutorId) return;
    await updateBookingSystemConfig(tutorId, configUpdate);
  };

  const effectiveTime = useMemo(() => {
    if (bookingConfig.isTestMode && bookingConfig.simulatedDate) {
      const d = new Date(bookingConfig.simulatedDate);
      if (!isNaN(d.getTime())) return d;
    }
    return currentTime;
  }, [currentTime, bookingConfig]);

  const bookingGate = useMemo(() => getStudentBookingWindow(currentTime, bookingConfig), [currentTime, bookingConfig]);
  const isPending = (slot: TimeSlot) => isPendingReservation(slot, effectiveTime, bookingGate);
  const currentWeek = useMemo(() => getWeekInfoFromDate(effectiveTime), [effectiveTime]);
  const [selectedWeekDate, setSelectedWeekDate] = useState<Date>(() => new Date());
  const viewingWeek = useMemo(() => getWeekInfoFromDate(selectedWeekDate), [selectedWeekDate]);
  const nextWeek = useMemo(() => getNextWeekInfo(currentWeek), [currentWeek]);

  const [filterByViewingWeek, setFilterByViewingWeek] = useState<boolean>(true);
  const [isCleaningOldSlots, setIsCleaningOldSlots] = useState<boolean>(false);
  const [isAutoSchedulingWeek, setIsAutoSchedulingWeek] = useState<boolean>(false);

  const handleGoToCurrentWeek = () => {
    soundEffects.playClick();
    setSelectedWeekDate(new Date());
  };

  const handleGoToNextWeek = () => {
    soundEffects.playClick();
    const d = new Date(selectedWeekDate);
    d.setDate(d.getDate() + 7);
    setSelectedWeekDate(d);
  };

  const handleGoToPrevWeek = () => {
    soundEffects.playClick();
    const d = new Date(selectedWeekDate);
    d.setDate(d.getDate() - 7);
    setSelectedWeekDate(d);
  };

  const jumpToTargetNextWeek = () => {
    soundEffects.playClick();
    const d = new Date(currentWeek.startDate);
    d.setDate(d.getDate() + 7);
    setSelectedWeekDate(d);
  };

  const subscriptionRange = useMemo(() => {
    if (!filterByViewingWeek) return null;
    const isCurrentOrNext =
      (viewingWeek.year === currentWeek.year && viewingWeek.weekNumber === currentWeek.weekNumber) ||
      (viewingWeek.year === nextWeek.year && viewingWeek.weekNumber === nextWeek.weekNumber);
    if (isCurrentOrNext) {
      return {
        startDateStr: currentWeek.startDateStr,
        endDateStr: nextWeek.endDateStr,
      };
    }
    return {
      startDateStr: viewingWeek.startDateStr,
      endDateStr: viewingWeek.endDateStr,
    };
  }, [filterByViewingWeek, viewingWeek, currentWeek, nextWeek]);

  const slots = useMemo(
    () =>
      mergeSlots(
        publicSlots,
        reservations.filter(
          (slot) =>
            !subscriptionRange ||
            (slot.date >= subscriptionRange.startDateStr && slot.date <= subscriptionRange.endDateStr)
        )
      ),
    [publicSlots, reservations, subscriptionRange]
  );
  const bookedStudentsInSlots = useMemo(() => {
    const map = new Map<string, { id: string; name: string; color: any }>();
    slots.forEach((slot) => {
      if (slot.status === 'booked' && (slot.studentName || slot.bookedBy)) {
        const key = slot.bookedBy || slot.studentName || 'student';
        if (!map.has(key)) {
          const color = getSlotStudentPastelColor(slot);
          map.set(key, { id: key, name: slot.studentName || 'Học viên', color });
        }
      }
    });
    return Array.from(map.values());
  }, [slots, students]);

  useEffect(() => {
    if (!tutorId) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setErrorMsg(null);

    const onSlotsData = (incomingSlots: TimeSlot[]) => {
      if (cancelled) return;
      setSlots(incomingSlots);
      setIsLoading(false);
    };
    const onSlotsError = (err: Error) => {
      if (cancelled) return;
      setErrorMsg('Không thể tải danh sách lịch học: ' + err.message);
      setIsLoading(false);
    };

    const unsubscribe = subscriptionRange
      ? subscribeTimeSlotsByDateRange(
          tutorId,
          subscriptionRange.startDateStr,
          subscriptionRange.endDateStr,
          onSlotsData,
          onSlotsError
        )
      : subscribeTimeSlotsByTutor(tutorId, onSlotsData, onSlotsError);

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [tutorId, subscriptionRange]);

  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(t);
    }
  }, [successMsg]);

  useEffect(() => {
    if (errorMsg) {
      const t = setTimeout(() => setErrorMsg(null), 5000);
      return () => clearTimeout(t);
    }
  }, [errorMsg]);

  const [summaryCounts, setSummaryCounts] = useState<BookingSummaryCounts>({
    currentWeekCount: 0,
    nextWeekCount: 0,
    totalSlotsCount: 0,
    totalBookedCount: 0,
  });

  useEffect(() => {
    if (!tutorId) return;
    let cancelled = false;
    fetchBookingSummaryCounts(
      tutorId,
      currentWeek.startDateStr,
      currentWeek.endDateStr,
      nextWeek.startDateStr,
      nextWeek.endDateStr
    )
      .then((counts) => {
        if (!cancelled) setSummaryCounts(counts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    tutorId,
    currentWeek.startDateStr,
    currentWeek.endDateStr,
    nextWeek.startDateStr,
    nextWeek.endDateStr,
    publicSlots.length,
  ]);

  const viewingWeekSlots = useMemo(
    () => slots.filter((s) => isDateInWeek(s.date, viewingWeek)),
    [slots, viewingWeek]
  );
  const currentWeekSlots = useMemo(
    () => slots.filter((s) => isDateInWeek(s.date, currentWeek)),
    [slots, currentWeek]
  );
  const nextWeekSlots = useMemo(
    () => slots.filter((s) => isDateInWeek(s.date, nextWeek)),
    [slots, nextWeek]
  );
  const totalBookedAllWeeks = useMemo(
    () => slots.filter((s) => s.status === 'booked').length,
    [slots]
  );

  const isRangeCoveringCurrentWeek =
    !subscriptionRange ||
    (subscriptionRange.startDateStr <= currentWeek.startDateStr &&
      subscriptionRange.endDateStr >= currentWeek.endDateStr);
  const isRangeCoveringNextWeek =
    !subscriptionRange ||
    (subscriptionRange.startDateStr <= nextWeek.startDateStr &&
      subscriptionRange.endDateStr >= nextWeek.endDateStr);

  const currentWeekSlotsCount = isRangeCoveringCurrentWeek
    ? currentWeekSlots.length
    : summaryCounts.currentWeekCount + reservations.filter((s) => isDateInWeek(s.date, currentWeek)).length;
  const nextWeekSlotsCount = isRangeCoveringNextWeek
    ? nextWeekSlots.length
    : summaryCounts.nextWeekCount + reservations.filter((s) => isDateInWeek(s.date, nextWeek)).length;
  const totalSlotsAllWeeksCount = !filterByViewingWeek
    ? slots.length
    : Math.max(slots.length, summaryCounts.totalSlotsCount + reservations.length);
  const effectiveTotalBookedAllWeeks = !filterByViewingWeek
    ? totalBookedAllWeeks
    : Math.max(totalBookedAllWeeks, summaryCounts.totalBookedCount + reservations.length);

  const hasAutoSwitchedToWeekWithSlotsRef = useRef(false);
  useEffect(() => {
    if (hasAutoSwitchedToWeekWithSlotsRef.current || slots.length === 0) return;
    hasAutoSwitchedToWeekWithSlotsRef.current = true;
    const curCount = slots.filter((s) => isDateInWeek(s.date, currentWeek)).length;
    const nxtCount = slots.filter((s) => isDateInWeek(s.date, nextWeek)).length;
    if (curCount === 0 && nxtCount > 0) {
      setSelectedWeekDate(new Date(nextWeek.startDate));
    }
  }, [slots, currentWeek, nextWeek]);

  const stats = useMemo(() => {
    const targetList = filterByViewingWeek ? viewingWeekSlots : slots;
    const total = targetList.length;
    const booked = targetList.filter((s) => s.status === 'booked').length;
    const available = total - booked;
    const fillRate = total > 0 ? Math.round((booked / total) * 100) : 0;
    return { total, booked, available, fillRate };
  }, [slots, viewingWeekSlots, filterByViewingWeek]);

  const filteredSlots = useMemo(() => {
    return slots.filter((slot) => {
      if (filterByViewingWeek && !isDateInWeek(slot.date, viewingWeek)) return false;
      if (filterStatus !== 'all' && slot.status !== filterStatus) return false;
      if (filterDate && slot.date !== filterDate) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const student = (slot.studentName || '').toLowerCase();
        const notes = (slot.notes || '').toLowerCase();
        return student.includes(query) || notes.includes(query) || slot.date.includes(query);
      }
      return true;
    });
  }, [slots, filterByViewingWeek, viewingWeek, filterStatus, filterDate, searchQuery]);

  const groupedSlotsByDate = useMemo(() => {
    const map: Record<string, TimeSlot[]> = {};
    for (const slot of filteredSlots) {
      if (!map[slot.date]) map[slot.date] = [];
      map[slot.date].push(slot);
    }
    for (const dStr in map) {
      map[dStr].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return Object.keys(map)
      .sort()
      .map((dateStr) => ({ dateStr, slots: map[dateStr] }));
  }, [filteredSlots]);

  const batchWeeks = useMemo(() => getBatchWeeks(selectedWeekDate, 2), [selectedWeekDate]);

  const plannedBatchSlots = useMemo(() => {
    const items: Array<{
      date: string;
      startTime: string;
      endTime: string;
      label: string;
      isWeekend: boolean;
    }> = [];
    if (batchDates.length === 0) return items;

    for (const dateStr of batchDates) {
      const [y, m, d] = dateStr.split('-').map(Number);
      const dayIndex = new Date(y, m - 1, d).getDay();
      const isWeekend = dayIndex === 0 || dayIndex === 6;

      if (batchMode === 'smart') {
        const activePresets = isWeekend
          ? weekendPresets.filter((p) => p.enabled)
          : weekdayPresets.filter((p) => p.enabled);
        for (const preset of activePresets) {
          items.push({
            date: dateStr,
            startTime: preset.startTime,
            endTime: preset.endTime,
            label: preset.name,
            isWeekend,
          });
        }
      } else {
        const allPresets = [...weekdayPresets, ...weekendPresets];
        for (const pId of manualSelectedPresets) {
          const found = allPresets.find((p) => p.id === pId);
          if (found) {
            items.push({
              date: dateStr,
              startTime: found.startTime,
              endTime: found.endTime,
              label: found.name,
              isWeekend,
            });
          }
        }
      }
    }
    return items;
  }, [batchDates, batchMode, weekdayPresets, weekendPresets, manualSelectedPresets]);

  const handleResetPresetsToDefault = () => {
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'reset_presets',
      title: 'Khôi Phục Ca Mẫu Mặc Định',
      description:
        'Khôi phục toàn bộ ca dạy Thứ 2-6 (2 ca) và Thứ 7-CN (7 ca) về cấu hình mặc định ban đầu?',
      confirmText: 'Khôi Phục Mặc Định',
      cancelText: 'Hủy Bỏ',
      variant: 'warning',
    });
  };

  const handleAutoScheduleViewingWeek = () => {
    const activeWd = weekdayPresets.filter((p) => p.enabled);
    const activeWe = weekendPresets.filter((p) => p.enabled);
    if (activeWd.length === 0 && activeWe.length === 0) {
      setErrorMsg(
        'Không có ca dạy mẫu nào đang bật. Vui lòng bật ca mẫu trong mục "Cấu hình ca mẫu"!'
      );
      soundEffects.playError();
      return;
    }
    const totalSlotsToCreate = activeWd.length * 5 + activeWe.length * 2;
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'auto_schedule',
      title: `Lên Lịch Mẫu Cho Tuần ${viewingWeek.weekNumber}`,
      description: `Bạn muốn tự động lên lịch dạy cho Tuần ${viewingWeek.weekNumber} (${viewingWeek.startDateStr} đến ${viewingWeek.endDateStr})?`,
      subDescription: `• Thứ 2 - Thứ 6: ${activeWd.length} ca/ngày\n• Thứ 7 - Chủ Nhật: ${activeWe.length} ca/ngày\n• Tổng cộng: ${totalSlotsToCreate} ca dạy\n• Học viên sẽ được đăng ký khi cổng mở vào 20:00 Thứ 7!`,
      confirmText: 'Lên Lịch Ngay',
      cancelText: 'Để Sau',
      variant: 'primary',
    });
  };

  const handleCleanViewingWeekSlots = () => {
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'clean_week',
      title: `Xóa Ca Đăng Ký Chung Tuần ${viewingWeek.weekNumber}`,
      description: `Xác nhận xóa các ca trong danh sách chung của tuần ${viewingWeek.weekNumber} (${viewingWeek.startDateStr} - ${viewingWeek.endDateStr}) để sắp xếp lại từ đầu?`,
      subDescription:
        'Bao gồm ca học viên tự đăng ký. Các ca giáo viên đặt trước được giữ nguyên.',
      confirmText: 'Xóa ca chung',
      cancelText: 'Hủy Bỏ',
      variant: 'danger',
    });
  };

  const handleCleanPastClosedSlots = () => {
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'clean_past',
      title: 'Dọn Dẹp Ca Tuần Cũ Đã Chốt',
      description: `Dọn dẹp tất cả các ca học đã chốt trước Thứ Hai ngày ${currentWeek.startDateStr}?`,
      subDescription:
        'Giúp dọn sạch bộ nhớ và lưu trữ của các tuần trước đó để tập trung cho tuần hiện tại và tương lai.',
      confirmText: 'Dọn Dẹp Ngay',
      cancelText: 'Để Sau',
      variant: 'warning',
    });
  };

  const handleDeleteSlot = (slotId: string) => {
    const target = slots.find((s) => s.id === slotId);
    if (!target) return;
    soundEffects.playClick();
    const isBooked = target.status === 'booked';
    setConfirmModal({
      isOpen: true,
      type: 'delete_slot',
      title: isBooked ? 'Xác Nhận Xóa Khung Giờ Đã Đặt' : 'Xác Nhận Xóa Khung Giờ',
      description: isBooked
        ? `Khung giờ ${target.startTime} - ${target.endTime} (${formatVietnameseDate(target.date)}) ĐÃ CÓ học viên "${target.studentName}" đăng ký.\nBạn có chắc chắn muốn xóa vĩnh viễn không?`
        : `Bạn có chắc chắn muốn xóa khung giờ ${target.startTime} - ${target.endTime} (${formatVietnameseDate(target.date)})?`,
      subDescription: isBooked
        ? 'Lưu ý: Hành động này sẽ hủy lịch học của học viên và xóa hoàn toàn khung giờ này khỏi hệ thống.'
        : undefined,
      confirmText: 'Xóa Khung Giờ',
      cancelText: 'Giữ Lại',
      variant: 'danger',
      slot: target,
      slotId: target.id,
    });
  };

  const handleCancelBooking = (slot: TimeSlot) => {
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'cancel_booking',
      title: 'Xác Nhận Hủy Đặt Lịch Của Học Viên',
      description: `Hủy đăng ký của học viên "${slot.studentName}" cho khung giờ ${slot.startTime} - ${slot.endTime} ngày ${formatVietnameseDate(slot.date)}?`,
      subDescription:
        slot.reservedByTutor
          ? 'Ca này sẽ trở lại danh sách chung. Tên học viên và ghi chú riêng sẽ được xóa khỏi ca.'
          : 'Sau khi hủy, khung giờ sẽ được chuyển về trạng thái Còn Trống ngay lập tức để học viên khác có thể đăng ký.',
      confirmText: 'Xác Nhận Hủy Đặt (Mở Lại)',
      cancelText: 'Giữ Lịch Này',
      variant: 'warning',
      slot,
    });
  };

  const handleExecuteModalConfirm = async () => {
    if (!confirmModal) return;
    if (confirmModal.type === 'delete_slot' && confirmModal.slotId && confirmModal.slot) {
      try {
        setActionSlotId(confirmModal.slotId);
        soundEffects.playClick();
        await deleteTimeSlot(confirmModal.slot);
        soundEffects.playSuccess();
        setSuccessMsg('Đã xóa khung giờ thành công.');
      } catch (err: any) {
        soundEffects.playError();
        setErrorMsg('Không thể xóa slot: ' + (err.message || 'Lỗi không xác định'));
      } finally {
        setActionSlotId(null);
        setConfirmModal(null);
      }
    } else if (confirmModal.type === 'cancel_booking' && confirmModal.slot) {
      const slot = confirmModal.slot;
      try {
        setActionSlotId(slot.id);
        soundEffects.playClick();
        if (slot.reservedByTutor) await removeSlot(db, slot, true);
        else await cancelSlotBooking(slot.id, tutorId || slot.tutorId || 'tutor', true);
        soundEffects.playSuccess();
        setSuccessMsg(
          `Đã hủy đặt lịch của học viên ${slot.studentName || 'được chọn'}. Khung giờ đã chuyển về trạng thái Trống!`
        );
      } catch (err: any) {
        soundEffects.playError();
        setErrorMsg(err.message || 'Lỗi khi hủy đăng ký.');
      } finally {
        setActionSlotId(null);
        setConfirmModal(null);
      }
    } else if (confirmModal.type === 'clean_week') {
      try {
        setIsCleaningOldSlots(true);
        setErrorMsg(null);
        const deletedCount = await cleanupWeekSlots(
          tutorId,
          viewingWeek.startDateStr,
          viewingWeek.endDateStr
        );
        soundEffects.playSuccess();
        setSuccessMsg(`Đã xóa ${deletedCount} ca chung của Tuần ${viewingWeek.weekNumber}.`);
      } catch (err: any) {
        soundEffects.playError();
        setErrorMsg(err.message || 'Lỗi khi xóa ca của tuần.');
      } finally {
        setIsCleaningOldSlots(false);
        setConfirmModal(null);
      }
    } else if (confirmModal.type === 'clean_past') {
      try {
        setIsCleaningOldSlots(true);
        setErrorMsg(null);
        const deletedCount = await cleanupPastClosedSlots(tutorId, currentWeek.startDateStr);
        soundEffects.playSuccess();
        setSuccessMsg(`Đã dọn dẹp thành công ${deletedCount} ca học của các tuần cũ đã chốt!`);
      } catch (err: any) {
        soundEffects.playError();
        setErrorMsg(err.message || 'Lỗi khi dọn dẹp lịch tuần cũ.');
      } finally {
        setIsCleaningOldSlots(false);
        setConfirmModal(null);
      }
    } else if (confirmModal.type === 'auto_schedule') {
      const activeWd = weekdayPresets.filter((p) => p.enabled);
      const activeWe = weekendPresets.filter((p) => p.enabled);
      try {
        setIsAutoSchedulingWeek(true);
        setErrorMsg(null);
        const itemsToCreate: Array<{
          date: string;
          startTime: string;
          endTime: string;
          notes: string;
        }> = [];
        for (const day of viewingWeek.days) {
          for (const preset of day.isWeekend ? activeWe : activeWd) {
            itemsToCreate.push({
              date: day.dateStr,
              startTime: preset.startTime,
              endTime: preset.endTime,
              notes: preset.name,
            });
          }
        }
        const createdCount = await batchCreateDirectSlots(tutorId, itemsToCreate);
        soundEffects.playSuccess();
        setSuccessMsg(
          `Đã lên lịch thành công ${createdCount} ca dạy cho Tuần ${viewingWeek.weekNumber} (${viewingWeek.startDateStr} - ${viewingWeek.endDateStr})!`
        );
        setActiveTab('list');
      } catch (err: any) {
        soundEffects.playError();
        setErrorMsg(err.message || 'Lỗi khi tự động lên lịch cho tuần.');
      } finally {
        setIsAutoSchedulingWeek(false);
        setConfirmModal(null);
      }
    } else if (confirmModal.type === 'reset_presets') {
      savePresets(DEFAULT_WEEKDAY_PRESETS, DEFAULT_WEEKEND_PRESETS);
      soundEffects.playSuccess();
      setSuccessMsg('Đã khôi phục ca dạy về cấu hình mặc định chuẩn!');
      setConfirmModal(null);
    }
  };

  const handleOpenSingleSlotForDate = (dateStr: string) => {
    soundEffects.playClick();
    setSingleDate(dateStr);
    setActiveTab('create-single');
  };

  const toggleBatchDate = (dateStr: string) => {
    soundEffects.playClick();
    setBatchDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr]
    );
  };

  const handleQuickSelectDates = (
    type: 'week1' | 'week2' | 'weekdays' | 'weekend' | 'all' | 'clear'
  ) => {
    soundEffects.playClick();
    if (type === 'clear') return setBatchDates([]);
    const allDays = batchWeeks.flatMap((w) => w.days);
    if (type === 'all') return setBatchDates(allDays.map((d) => d.dateStr));
    if (type === 'week1' && batchWeeks[0])
      return setBatchDates(batchWeeks[0].days.map((d) => d.dateStr));
    if (type === 'week2' && batchWeeks[1])
      return setBatchDates(batchWeeks[1].days.map((d) => d.dateStr));
    if (type === 'weekdays')
      return setBatchDates(allDays.filter((d) => !d.isWeekend).map((d) => d.dateStr));
    if (type === 'weekend')
      return setBatchDates(allDays.filter((d) => d.isWeekend).map((d) => d.dateStr));
  };

  const handleCreateSingle = async (e: React.FormEvent, studentId?: string) => {
    e.preventDefault();
    if (!singleDate || !singleStartTime || !singleEndTime) {
      setErrorMsg('Vui lòng chọn ngày và giờ bắt đầu / kết thúc.');
      return;
    }
    if (singleStartTime >= singleEndTime) {
      setErrorMsg('Giờ bắt đầu phải sớm hơn giờ kết thúc.');
      return;
    }
    try {
      setIsSubmittingSingle(true);
      setErrorMsg(null);
      await createTimeSlot(
        {
          tutorId,
          date: singleDate,
          startTime: singleStartTime,
          endTime: singleEndTime,
          notes: singleNotes.trim(),
        },
        studentId
      );
      setSelectedWeekDate(parseYYYYMMDD(singleDate));
      setFilterDate('');
      setFilterStatus('all');
      setSearchQuery('');
      soundEffects.playSuccess();
      setSuccessMsg(
        studentId
          ? 'Đã đặt trước ca học cho học viên.'
          : `Đã mở thành công khung giờ ${singleStartTime} - ${singleEndTime} ngày ${singleDate}!`
      );
      setSingleNotes('');
      setActiveTab('list');
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi tạo khung giờ.');
    } finally {
      setIsSubmittingSingle(false);
    }
  };

  const handleCreateBatch = async () => {
    if (batchDates.length === 0)
      return setErrorMsg('Vui lòng chọn ít nhất một ngày trong danh sách.');
    if (plannedBatchSlots.length === 0)
      return setErrorMsg('Không có khung giờ nào được chọn để tạo.');
    try {
      setIsSubmittingBatch(true);
      setErrorMsg(null);
      const count = await batchCreateDirectSlots(
        tutorId,
        plannedBatchSlots.map((s) => ({
          date: s.date,
          startTime: s.startTime,
          endTime: s.endTime,
          notes: s.label,
        }))
      );
      soundEffects.playSuccess();
      setSuccessMsg(`Đã tạo thành công ${count} khung giờ trống cho ${batchDates.length} ngày!`);
      setBatchDates([]);
      setActiveTab('list');
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi tạo hàng loạt khung giờ.');
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  const handleTogglePreset = (type: 'weekday' | 'weekend', id: string) => {
    soundEffects.playClick();
    if (type === 'weekday') {
      savePresets(
        weekdayPresets.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p)),
        weekendPresets
      );
    } else {
      savePresets(
        weekdayPresets,
        weekendPresets.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
      );
    }
  };

  const handleUpdatePresetTime = (
    type: 'weekday' | 'weekend',
    id: string,
    field: 'startTime' | 'endTime' | 'name',
    val: string
  ) => {
    if (type === 'weekday') {
      savePresets(
        weekdayPresets.map((p) => (p.id === id ? { ...p, [field]: val } : p)),
        weekendPresets
      );
    } else {
      savePresets(
        weekdayPresets,
        weekendPresets.map((p) => (p.id === id ? { ...p, [field]: val } : p))
      );
    }
  };

  const handleAddPreset = (type: 'weekday' | 'weekend') => {
    soundEffects.playClick();
    const newId = `${type}_${Date.now()}`;
    const nextNumber = (type === 'weekday' ? weekdayPresets.length : weekendPresets.length) + 1;
    const newPreset: SlotPreset = {
      id: newId,
      name: `Ca ${nextNumber}`,
      startTime: type === 'weekday' ? '18:00' : '08:00',
      endTime: type === 'weekday' ? '19:30' : '09:30',
      applicableFor: type,
      enabled: true,
    };
    if (type === 'weekday') {
      savePresets([...weekdayPresets, newPreset], weekendPresets);
    } else {
      savePresets(weekdayPresets, [...weekendPresets, newPreset]);
    }
  };

  const handleDeletePreset = (type: 'weekday' | 'weekend', id: string) => {
    soundEffects.playClick();
    if (type === 'weekday') {
      if (weekdayPresets.length <= 1) {
        soundEffects.playError();
        return setErrorMsg('Cần giữ lại ít nhất 1 ca dạy mẫu cho các ngày trong tuần.');
      }
      savePresets(
        weekdayPresets.filter((p) => p.id !== id),
        weekendPresets
      );
      setSuccessMsg('Đã xóa ca mẫu thành công.');
    } else {
      if (weekendPresets.length <= 1) {
        soundEffects.playError();
        return setErrorMsg('Cần giữ lại ít nhất 1 ca dạy mẫu cho ngày cuối tuần.');
      }
      savePresets(
        weekdayPresets,
        weekendPresets.filter((p) => p.id !== id)
      );
      setSuccessMsg('Đã xóa ca mẫu thành công.');
    }
  };

  return {
    assigning,setAssigning,handleAssign,
    slots,
    isLoading,
    errorMsg,
    setErrorMsg,
    activeTab,
    setActiveTab,
    calendarViewMode,
    setCalendarViewMode,
    filterStatus,
    setFilterStatus,
    filterDate,
    setFilterDate,
    searchQuery,
    setSearchQuery,
    bookedStudentsInSlots,
    getSlotStudentPastelColor,
    weekdayPresets,
    weekendPresets,
    actionSlotId,
    confirmModal,
    setConfirmModal,
    singleDate,
    setSingleDate,
    singleStartTime,
    setSingleStartTime,
    singleEndTime,
    setSingleEndTime,
    singleNotes,
    setSingleNotes,
    isSubmittingSingle,
    batchDates,
    setBatchDates,
    batchMode,
    setBatchMode,
    manualSelectedPresets,
    setManualSelectedPresets,
    isSubmittingBatch,
    bookingConfig,
    isPending,
    handleUpdateBookingConfig,
    isStudentPreviewOpen,
    setIsStudentPreviewOpen,
    currentWeek,
    viewingWeek,
    nextWeek,
    filterByViewingWeek,
    setFilterByViewingWeek,
    isCleaningOldSlots,
    isAutoSchedulingWeek,
    viewingWeekSlots,
    currentWeekSlots,
    nextWeekSlots,
    currentWeekSlotsCount,
    nextWeekSlotsCount,
    totalSlotsAllWeeksCount,
    totalBookedAllWeeks: effectiveTotalBookedAllWeeks,
    stats,
    filteredSlots,
    groupedSlotsByDate,
    batchWeeks,
    plannedBatchSlots,
    handleGoToCurrentWeek,
    handleGoToNextWeek,
    handleGoToPrevWeek,
    jumpToTargetNextWeek,
    handleResetPresetsToDefault,
    handleAutoScheduleViewingWeek,
    handleCleanViewingWeekSlots,
    handleCleanPastClosedSlots,
    handleDeleteSlot,
    handleCancelBooking,
    handleExecuteModalConfirm,
    handleOpenSingleSlotForDate,
    toggleBatchDate,
    handleQuickSelectDates,
    handleCreateSingle,
    handleCreateBatch,
    handleTogglePreset,
    handleUpdatePresetTime,
    handleAddPreset,
    handleDeletePreset,
  };
};
