import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Search,
  Filter,
  RefreshCw,
  CalendarPlus,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  LayoutGrid,
  Columns,
  Sparkles,
  Users,
  X,
  Sliders,
  Settings2,
  RotateCcw,
  Check,
  ArrowRight,
  Sun,
  Moon,
  Coffee,
  Info,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  FileText,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { triggerSuccessToast } from '../ui/WaterDropletToast';
import {
  TimeSlot,
  SlotPreset,
  DEFAULT_WEEKDAY_PRESETS,
  DEFAULT_WEEKEND_PRESETS,
  BookingSystemConfig,
  DEFAULT_BOOKING_SYSTEM_CONFIG,
} from '../../types/booking';
import {
  subscribeTimeSlotsByTutor,
  subscribeBookingSystemConfig,
  updateBookingSystemConfig,
  createTimeSlot,
  batchCreateDirectSlots,
  deleteTimeSlot,
  cancelSlotBooking,
  formatVietnameseDate,
  cleanupPastClosedSlots,
  cleanupWeekSlots,
} from '../../services/bookingService';
import {
  getWeekInfoFromDate,
  getNextWeekInfo,
  getPreviousWeekInfo,
  getStudentBookingWindow,
  isDateInWeek,
  getBatchWeeks,
  WeekInfo,
  pad2,
} from '../../utils/bookingScheduleUtils';
import { soundEffects } from '../../utils/soundEffects';
import { BookingControlPanel } from './BookingControlPanel';
import { StudentBooking } from '../student-portal/StudentBooking';
import { Student } from '../../types';
import { getStudentPastelColor } from '../StudentManagementUtils';

interface BookingManagerProps {
  tutorId: string;
  tutorName?: string;
  students?: Student[];
}

export const BookingManager: React.FC<BookingManagerProps> = ({ tutorId, tutorName, students = [] }) => {
  // Helper lấy màu đồng bộ Google Calendar cho học viên đã đăng ký
  const getSlotStudentPastelColor = (slot: TimeSlot) => {
    const matchedStudent = students.find((s) => {
      if (slot.bookedBy && s.id === slot.bookedBy) return true;
      if (slot.studentName) {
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
  // Real-time slots state
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsgState] = useState<string | null>(null);
  const setSuccessMsg = (msg: string | null) => {
    setSuccessMsgState(msg);
    if (msg) {
      triggerSuccessToast(msg, { title: 'Lịch đặt hẹn' });
    }
  };

  // Tabs & Views: 'list' | 'create-batch' | 'create-single' | 'customize-presets'
  const [activeTab, setActiveTab] = useState<'list' | 'create-batch' | 'create-single' | 'customize-presets'>('list');

  // Chế độ xem lịch kiểu Google Calendar: 'day-grouped' (từng nhóm ngày) hoặc 'week-board' (bảng 7 cột T2->CN)
  const [calendarViewMode, setCalendarViewMode] = useState<'day-grouped' | 'week-board'>('day-grouped');

  // Filters
  const [filterStatus, setFilterStatus] = useState<'all' | 'available' | 'booked'>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Danh sách các học viên đã đăng ký ca để hiển thị chú giải màu Google Calendar
  const bookedStudentsInSlots = useMemo(() => {
    const map = new Map<string, { id: string; name: string; color: any }>();
    slots.forEach((slot) => {
      if (slot.status === 'booked' && (slot.studentName || slot.bookedBy)) {
        const key = slot.bookedBy || slot.studentName || 'student';
        if (!map.has(key)) {
          const color = getSlotStudentPastelColor(slot);
          map.set(key, {
            id: key,
            name: slot.studentName || 'Học viên',
            color,
          });
        }
      }
    });
    return Array.from(map.values());
  }, [slots, students]);

  // 1. Cấu hình Ca dạy Mẫu (Tùy chỉnh & Lưu trữ LocalStorage)
  const presetsStorageKey = useMemo(() => `tutorflow_booking_presets_${tutorId || 'default'}`, [tutorId]);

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

  // Tự động lưu cấu hình ca dạy vào localStorage khi thay đổi
  const savePresets = (wd: SlotPreset[], we: SlotPreset[]) => {
    setWeekdayPresets(wd);
    setWeekendPresets(we);
    try {
      localStorage.setItem(`tutorflow_booking_presets_${tutorId || 'default'}_wd`, JSON.stringify(wd));
      localStorage.setItem(`tutorflow_booking_presets_${tutorId || 'default'}_we`, JSON.stringify(we));
    } catch (e) {
      console.error('Error saving presets:', e);
    }
  };

  // Action Loading states
  const [actionSlotId, setActionSlotId] = useState<string | null>(null);

  // Custom Confirmation Modal State to completely replace blocked window.confirm in iframe sandbox
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'delete_slot' | 'cancel_booking' | 'clean_week' | 'clean_past' | 'auto_schedule' | 'reset_presets';
    title: string;
    description: string;
    subDescription?: string;
    confirmText: string;
    cancelText?: string;
    variant: 'danger' | 'warning' | 'primary';
    slotId?: string;
    slot?: TimeSlot;
  } | null>(null);

  // Khôi phục về mặc định của yêu cầu
  const handleResetPresetsToDefault = () => {
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'reset_presets',
      title: 'Khôi Phục Ca Mẫu Mặc Định',
      description: 'Khôi phục toàn bộ ca dạy Thứ 2-6 (2 ca) và Thứ 7-CN (7 ca) về cấu hình mặc định ban đầu?',
      confirmText: 'Khôi Phục Mặc Định',
      cancelText: 'Hủy Bỏ',
      variant: 'warning',
    });
  };

  const executeResetPresets = () => {
    savePresets(DEFAULT_WEEKDAY_PRESETS, DEFAULT_WEEKEND_PRESETS);
    soundEffects.playSuccess();
    setSuccessMsg('Đã khôi phục ca dạy về cấu hình mặc định chuẩn!');
    setConfirmModal(null);
  };

  // Single Slot Form State
  const [singleDate, setSingleDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [singleStartTime, setSingleStartTime] = useState<string>('18:00');
  const [singleEndTime, setSingleEndTime] = useState<string>('19:30');
  const [singleNotes, setSingleNotes] = useState<string>('');
  const [isSubmittingSingle, setIsSubmittingSingle] = useState<boolean>(false);

  // Batch Creator Form State
  const [batchDates, setBatchDates] = useState<string[]>([]);
  const [batchMode, setBatchMode] = useState<'smart' | 'manual'>('smart');
  const [manualSelectedPresets, setManualSelectedPresets] = useState<string[]>([]);
  const [isSubmittingBatch, setIsSubmittingBatch] = useState<boolean>(false);

  // 2026 Calendar & Weekly Cycle Management
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const handleTick = () => {
      if (!document.hidden) {
        setCurrentTime(new Date());
      }
    };
    const timer = setInterval(handleTick, 1000);
    const handleVisibility = () => {
      if (!document.hidden) {
        setCurrentTime(new Date());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Cấu hình điều khiển mở/đóng/chốt hệ thống từ giáo viên (Real-time Sync)
  const [bookingConfig, setBookingConfig] = useState<BookingSystemConfig>(DEFAULT_BOOKING_SYSTEM_CONFIG);
  const [isStudentPreviewOpen, setIsStudentPreviewOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!tutorId) return;
    const unsub = subscribeBookingSystemConfig(
      tutorId,
      (cfg) => {
        setBookingConfig(cfg);
      },
      (err) => {
        console.warn('[BookingManager] Config subscription warning:', err);
      }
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

  const currentWeek = useMemo(() => getWeekInfoFromDate(effectiveTime), [effectiveTime]);
  const [selectedWeekDate, setSelectedWeekDate] = useState<Date>(() => new Date());
  const viewingWeek = useMemo(() => getWeekInfoFromDate(selectedWeekDate), [selectedWeekDate]);
  const nextWeek = useMemo(() => getNextWeekInfo(currentWeek), [currentWeek]);
  const prevWeek = useMemo(() => getPreviousWeekInfo(currentWeek), [currentWeek]);
  const bookingWindow = useMemo(() => getStudentBookingWindow(currentTime, bookingConfig), [currentTime, bookingConfig]);

  // Bộ lọc theo tuần đang xem (Mặc định: true để giáo viên xem rõ từng tuần 2026)
  const [filterByViewingWeek, setFilterByViewingWeek] = useState<boolean>(true);
  const [isCleaningOldSlots, setIsCleaningOldSlots] = useState<boolean>(false);
  const [isAutoSchedulingWeek, setIsAutoSchedulingWeek] = useState<boolean>(false);

  // Lưu ý: Đã loại bỏ tự động xóa ca cũ trong useEffect để đảm bảo an toàn tuyệt đối cho dữ liệu ca học.
  // Việc xóa chỉ thực hiện khi giáo viên chủ động bấm nút xác nhận dọn dẹp.

  // Điều hướng tuần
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

  // Tự động lên lịch nhanh cho tuần đang xem (7 ngày: T2-T6 áp dụng ca thường, T7-CN áp dụng ca cuối tuần)
  const handleAutoScheduleViewingWeek = () => {
    const activeWd = weekdayPresets.filter((p) => p.enabled);
    const activeWe = weekendPresets.filter((p) => p.enabled);

    if (activeWd.length === 0 && activeWe.length === 0) {
      setErrorMsg('Không có ca dạy mẫu nào đang bật. Vui lòng bật ca mẫu trong mục "Cấu hình ca mẫu"!');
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

  const executeAutoScheduleViewingWeek = async () => {
    const activeWd = weekdayPresets.filter((p) => p.enabled);
    const activeWe = weekendPresets.filter((p) => p.enabled);

    try {
      setIsAutoSchedulingWeek(true);
      setErrorMsg(null);

      const itemsToCreate: Array<{ date: string; startTime: string; endTime: string; notes: string }> = [];

      // viewingWeek.days có 7 ngày từ Thứ 2 (index 0) đến Chủ nhật (index 6)
      for (const day of viewingWeek.days) {
        const isWeekend = day.isWeekend;
        const presetsToUse = isWeekend ? activeWe : activeWd;

        for (const preset of presetsToUse) {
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
      setSuccessMsg(`Đã lên lịch thành công ${createdCount} ca dạy cho Tuần ${viewingWeek.weekNumber} (${viewingWeek.startDateStr} - ${viewingWeek.endDateStr})!`);
      setActiveTab('list');
    } catch (err: any) {
      soundEffects.playError();
      setErrorMsg(err.message || 'Lỗi khi tự động lên lịch cho tuần.');
    } finally {
      setIsAutoSchedulingWeek(false);
      setConfirmModal(null);
    }
  };

  // Xóa toàn bộ ca của tuần đang xem
  const handleCleanViewingWeekSlots = () => {
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'clean_week',
      title: `Xóa Toàn Bộ Ca Dạy Tuần ${viewingWeek.weekNumber}`,
      description: `Xác nhận xóa toàn bộ ca dạy của Tuần ${viewingWeek.weekNumber} (${viewingWeek.startDateStr} - ${viewingWeek.endDateStr}) để sắp xếp lại từ đầu?`,
      subDescription: 'Lưu ý: Tất cả các ca dạy (kể cả ca đã có học viên đăng ký) trong tuần này sẽ bị xóa khỏi lịch.',
      confirmText: 'Xóa Sạch Tuần Này',
      cancelText: 'Hủy Bỏ',
      variant: 'danger',
    });
  };

  const executeCleanViewingWeekSlots = async () => {
    try {
      setIsCleaningOldSlots(true);
      setErrorMsg(null);
      const deletedCount = await cleanupWeekSlots(tutorId, viewingWeek.startDateStr, viewingWeek.endDateStr);
      soundEffects.playSuccess();
      setSuccessMsg(`Đã xóa sạch ${deletedCount} ca của Tuần ${viewingWeek.weekNumber}.`);
    } catch (err: any) {
      soundEffects.playError();
      setErrorMsg(err.message || 'Lỗi khi xóa ca của tuần.');
    } finally {
      setIsCleaningOldSlots(false);
      setConfirmModal(null);
    }
  };

  // Dọn dẹp ca tuần cũ đã chốt
  const handleCleanPastClosedSlots = () => {
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'clean_past',
      title: 'Dọn Dẹp Ca Tuần Cũ Đã Chốt',
      description: `Dọn dẹp tất cả các ca học đã chốt trước Thứ Hai ngày ${currentWeek.startDateStr}?`,
      subDescription: 'Giúp dọn sạch bộ nhớ và lưu trữ của các tuần trước đó để tập trung cho tuần hiện tại và tương lai.',
      confirmText: 'Dọn Dẹp Ngay',
      cancelText: 'Để Sau',
      variant: 'warning',
    });
  };

  const executeCleanPastClosedSlots = async () => {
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
  };

  // 1. Lắng nghe Firestore Real-time
  useEffect(() => {
    if (!tutorId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = subscribeTimeSlotsByTutor(
      tutorId,
      (incomingSlots) => {
        setSlots(incomingSlots);
        setIsLoading(false);
      },
      (err) => {
        setErrorMsg('Không thể tải danh sách lịch học: ' + err.message);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [tutorId]);

  // Tự động tắt thông báo sau 4 giây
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

  // Slots của tuần đang xem
  const viewingWeekSlots = useMemo(() => {
    return slots.filter((s) => isDateInWeek(s.date, viewingWeek));
  }, [slots, viewingWeek]);

  // Slots của tuần hiện tại (Tuần 39)
  const currentWeekSlots = useMemo(() => {
    return slots.filter((s) => isDateInWeek(s.date, currentWeek));
  }, [slots, currentWeek]);

  // Slots của tuần sau (Tuần 40)
  const nextWeekSlots = useMemo(() => {
    return slots.filter((s) => isDateInWeek(s.date, nextWeek));
  }, [slots, nextWeek]);

  // Tổng số ca đã có học viên đăng ký trên tất cả các tuần
  const totalBookedAllWeeks = useMemo(() => {
    return slots.filter((s) => s.status === 'booked').length;
  }, [slots]);

  // Tự động nhận diện tuần có dữ liệu khi mở ứng dụng:
  // Nếu tuần hiện tại chưa có ca nào, nhưng tuần sau đã có ca, tự động điều hướng sang tuần sau để người dùng thấy ngay ca học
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

  // Thống kê nhanh (Tính theo tuần đang xem nếu đang bật lọc tuần)
  const stats = useMemo(() => {
    const targetList = filterByViewingWeek ? viewingWeekSlots : slots;
    const total = targetList.length;
    const booked = targetList.filter((s) => s.status === 'booked').length;
    const available = total - booked;
    const fillRate = total > 0 ? Math.round((booked / total) * 100) : 0;
    return { total, booked, available, fillRate };
  }, [slots, viewingWeekSlots, filterByViewingWeek]);

  // Lọc slots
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

  // Phân nhóm danh sách Slot theo từng Ngày (Google Calendar Day-grouped)
  const groupedSlotsByDate = useMemo(() => {
    const map: Record<string, TimeSlot[]> = {};
    for (const slot of filteredSlots) {
      if (!map[slot.date]) {
        map[slot.date] = [];
      }
      map[slot.date].push(slot);
    }
    // Sắp xếp các slot trong mỗi ngày theo thời gian bắt đầu
    for (const dStr in map) {
      map[dStr].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    // Sắp xếp các ngày theo thứ tự tăng dần
    const sortedDates = Object.keys(map).sort();
    return sortedDates.map((dateStr) => ({
      dateStr,
      slots: map[dateStr],
    }));
  }, [filteredSlots]);

  // Danh sách 2 tuần chuẩn cho Batch Creator (Mỗi tuần luôn bắt đầu từ Thứ Hai và kết thúc vào Chủ Nhật)
  const batchWeeks = useMemo(() => {
    return getBatchWeeks(selectedWeekDate, 2);
  }, [selectedWeekDate]);

  // Mở nhanh form tạo 1 ca cho ngày cụ thể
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

  // Quick Select Ngày theo chuẩn tuần Thứ 2 -> Chủ Nhật
  const handleQuickSelectDates = (type: 'week1' | 'week2' | 'weekdays' | 'weekend' | 'all' | 'clear') => {
    soundEffects.playClick();
    if (type === 'clear') {
      setBatchDates([]);
      return;
    }
    const allDays = batchWeeks.flatMap((w) => w.days);
    if (type === 'all') {
      setBatchDates(allDays.map((d) => d.dateStr));
      return;
    }
    if (type === 'week1' && batchWeeks[0]) {
      setBatchDates(batchWeeks[0].days.map((d) => d.dateStr));
      return;
    }
    if (type === 'week2' && batchWeeks[1]) {
      setBatchDates(batchWeeks[1].days.map((d) => d.dateStr));
      return;
    }
    if (type === 'weekdays') {
      setBatchDates(allDays.filter((d) => !d.isWeekend).map((d) => d.dateStr));
      return;
    }
    if (type === 'weekend') {
      setBatchDates(allDays.filter((d) => d.isWeekend).map((d) => d.dateStr));
      return;
    }
  };

  // Tính trước các slot sẽ sinh ra trong Batch Creator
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
      const dateObj = new Date(y, m - 1, d);
      const dayIndex = dateObj.getDay();
      const isWeekend = dayIndex === 0 || dayIndex === 6;

      if (batchMode === 'smart') {
        // Áp dụng thông minh theo Thứ 2-6 (2 ca) hoặc Thứ 7-CN (7 ca)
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
        // Áp dụng thủ công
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

  // Xử lý tạo 1 slot
  const handleCreateSingle = async (e: React.FormEvent) => {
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
      await createTimeSlot({
        tutorId,
        date: singleDate,
        startTime: singleStartTime,
        endTime: singleEndTime,
        notes: singleNotes.trim(),
      });
      soundEffects.playSuccess();
      setSuccessMsg(`Đã mở thành công khung giờ ${singleStartTime} - ${singleEndTime} ngày ${singleDate}!`);
      setSingleNotes('');
      setActiveTab('list');
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi tạo khung giờ.');
    } finally {
      setIsSubmittingSingle(false);
    }
  };

  // Xử lý tạo hàng loạt (Batch)
  const handleCreateBatch = async () => {
    if (batchDates.length === 0) {
      setErrorMsg('Vui lòng chọn ít nhất một ngày trong danh sách.');
      return;
    }
    if (plannedBatchSlots.length === 0) {
      setErrorMsg('Không có khung giờ nào được chọn để tạo.');
      return;
    }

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

  // Xóa slot: Sử dụng Confirm Modal thay vì window.confirm bị chặn trong iframe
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
      slotId: target.id,
    });
  };

  const executeDeleteSlot = async (slotId: string) => {
    try {
      setActionSlotId(slotId);
      soundEffects.playClick();
      await deleteTimeSlot(slotId);
      soundEffects.playSuccess();
      setSuccessMsg('Đã xóa khung giờ thành công.');
    } catch (err: any) {
      soundEffects.playError();
      setErrorMsg('Không thể xóa slot: ' + (err.message || 'Lỗi không xác định'));
    } finally {
      setActionSlotId(null);
      setConfirmModal(null);
    }
  };

  // Giáo viên hủy đăng ký thay học viên: Sử dụng Confirm Modal thay vì window.confirm
  const handleCancelBooking = (slot: TimeSlot) => {
    soundEffects.playClick();
    setConfirmModal({
      isOpen: true,
      type: 'cancel_booking',
      title: 'Xác Nhận Hủy Đặt Lịch Của Học Viên',
      description: `Hủy đăng ký của học viên "${slot.studentName}" cho khung giờ ${slot.startTime} - ${slot.endTime} ngày ${formatVietnameseDate(slot.date)}?`,
      subDescription: 'Sau khi hủy, khung giờ sẽ được chuyển về trạng thái Còn Trống ngay lập tức để học viên khác có thể đăng ký.',
      confirmText: 'Xác Nhận Hủy Đặt (Mở Lại)',
      cancelText: 'Giữ Lịch Này',
      variant: 'warning',
      slot,
    });
  };

  const executeCancelBooking = async (slot: TimeSlot) => {
    try {
      setActionSlotId(slot.id);
      soundEffects.playClick();
      await cancelSlotBooking(slot.id, tutorId || slot.tutorId || 'tutor', true);
      soundEffects.playSuccess();
      setSuccessMsg(`Đã hủy đặt lịch của học viên ${slot.studentName || 'được chọn'}. Khung giờ đã chuyển về trạng thái Trống!`);
    } catch (err: any) {
      soundEffects.playError();
      setErrorMsg(err.message || 'Lỗi khi hủy đăng ký.');
    } finally {
      setActionSlotId(null);
      setConfirmModal(null);
    }
  };

  // Trình điều hướng hành động khi người dùng bấm Xác nhận trên Modal
  const handleExecuteModalConfirm = async () => {
    if (!confirmModal) return;
    if (confirmModal.type === 'delete_slot' && confirmModal.slotId) {
      await executeDeleteSlot(confirmModal.slotId);
    } else if (confirmModal.type === 'cancel_booking' && confirmModal.slot) {
      await executeCancelBooking(confirmModal.slot);
    } else if (confirmModal.type === 'clean_week') {
      await executeCleanViewingWeekSlots();
    } else if (confirmModal.type === 'clean_past') {
      await executeCleanPastClosedSlots();
    } else if (confirmModal.type === 'auto_schedule') {
      await executeAutoScheduleViewingWeek();
    } else if (confirmModal.type === 'reset_presets') {
      executeResetPresets();
    }
  };

  // Thao tác chỉnh sửa cấu hình Ca dạy mẫu
  const handleTogglePreset = (type: 'weekday' | 'weekend', id: string) => {
    soundEffects.playClick();
    if (type === 'weekday') {
      const updated = weekdayPresets.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p));
      savePresets(updated, weekendPresets);
    } else {
      const updated = weekendPresets.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p));
      savePresets(weekdayPresets, updated);
    }
  };

  const handleUpdatePresetTime = (
    type: 'weekday' | 'weekend',
    id: string,
    field: 'startTime' | 'endTime' | 'name',
    val: string
  ) => {
    if (type === 'weekday') {
      const updated = weekdayPresets.map((p) => (p.id === id ? { ...p, [field]: val } : p));
      savePresets(updated, weekendPresets);
    } else {
      const updated = weekendPresets.map((p) => (p.id === id ? { ...p, [field]: val } : p));
      savePresets(weekdayPresets, updated);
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
        setErrorMsg('Cần giữ lại ít nhất 1 ca dạy mẫu cho các ngày trong tuần.');
        return;
      }
      savePresets(weekdayPresets.filter((p) => p.id !== id), weekendPresets);
      setSuccessMsg('Đã xóa ca mẫu thành công.');
    } else {
      if (weekendPresets.length <= 1) {
        soundEffects.playError();
        setErrorMsg('Cần giữ lại ít nhất 1 ca dạy mẫu cho ngày cuối tuần.');
        return;
      }
      savePresets(weekdayPresets, weekendPresets.filter((p) => p.id !== id));
      setSuccessMsg('Đã xóa ca mẫu thành công.');
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Header Banner phong cách TutorFlow Tactile 3D */}
      <div className="bg-gradient-to-r from-teal-900 via-emerald-800 to-indigo-950 rounded-2xl sm:rounded-[28px] p-4 sm:p-7 text-white shadow-xl relative overflow-hidden border-2 border-teal-600/50 border-b-[6px] sm:border-b-[8px] border-b-teal-950">
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-400/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-400/20 text-teal-200 text-[11px] font-bold uppercase tracking-wider mb-2 border border-teal-400/30 backdrop-blur-xs">
              <Calendar className="w-3 h-3" /> Lựa chọn buổi học
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white">
              Lựa Chọn Buổi Học
            </h1>
            <p className="hidden sm:block text-teal-100/80 text-xs sm:text-sm mt-1 max-w-xl">
              Mở và quản lý các ca dạy trong tuần để học viên chủ động lựa chọn lịch học.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full md:w-auto">
            <button
              onClick={() => {
                soundEffects.playClick();
                setActiveTab('list');
              }}
              className={`px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-1.5 border-2 ${
                activeTab === 'list'
                  ? 'bg-white text-teal-950 border-white border-b-4 border-b-slate-300 shadow-md'
                  : 'bg-teal-950/60 text-teal-200 hover:bg-teal-900 hover:text-white border-teal-700/50 border-b-4 border-b-teal-950'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Danh sách ({slots.length})</span>
            </button>
            <button
              onClick={() => {
                soundEffects.playClick();
                setActiveTab('create-batch');
              }}
              className={`px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-1.5 border-2 ${
                activeTab === 'create-batch'
                  ? 'bg-emerald-500 text-white border-emerald-400 border-b-4 border-b-emerald-700 shadow-md'
                  : 'bg-emerald-600/80 text-white hover:bg-emerald-600 border-emerald-500/60 border-b-4 border-b-emerald-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Tạo nhanh</span>
            </button>
            <button
              onClick={() => {
                soundEffects.playClick();
                setActiveTab('customize-presets');
              }}
              className={`px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-1.5 border-2 ${
                activeTab === 'customize-presets'
                  ? 'bg-amber-400 text-amber-950 border-amber-300 border-b-4 border-b-amber-600 shadow-md'
                  : 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 hover:text-white border-amber-400/40 border-b-4 border-b-amber-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Cấu hình ca</span>
            </button>
            <button
              onClick={() => {
                soundEffects.playClick();
                setActiveTab('create-single');
              }}
              className={`px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-1.5 border-2 ${
                activeTab === 'create-single'
                  ? 'bg-indigo-600 text-white border-indigo-500 border-b-4 border-b-indigo-800 shadow-md'
                  : 'bg-teal-950/60 text-teal-200 hover:bg-teal-900 hover:text-white border-teal-700/50 border-b-4 border-b-teal-950'
              }`}
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Thêm ca lẻ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Thông báo Alert Lỗi (nếu có) */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 border-b-4 border-b-rose-400 text-rose-900 flex items-center justify-between gap-3 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5 font-bold text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-rose-600 hover:text-rose-800 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BỘ ĐIỀU KHIỂN CỔNG ĐĂNG KÝ & PHÒNG THỬ NGHIỆM CHU KỲ 2026 */}
      <BookingControlPanel
        tutorId={tutorId}
        bookingConfig={bookingConfig}
        onUpdateConfig={handleUpdateBookingConfig}
        onOpenStudentPreview={() => setIsStudentPreviewOpen(true)}
      />

      {/* THANH ĐIỀU HƯỚNG & QUẢN LÝ THEO TUẦN 2026 */}
      <div className="bg-white rounded-2xl sm:rounded-[28px] p-3.5 sm:p-6 border-2 border-teal-200 border-b-[4px] sm:border-b-[6px] border-b-teal-300 shadow-sm space-y-3 sm:space-y-4">
        {/* Hàng 1: Bộ chọn tuần và Trạng thái đếm tuần 2026 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-black uppercase">
                <CalendarCheck className="w-3 h-3 text-teal-600" /> Theo Tuần
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                viewingWeek.weekNumber === currentWeek.weekNumber
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : viewingWeek.weekNumber === nextWeek.weekNumber
                  ? 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                  : viewingWeek.weekNumber < currentWeek.weekNumber
                  ? 'bg-slate-100 text-slate-600 border border-slate-200'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}>
                {viewingWeek.weekNumber === currentWeek.weekNumber
                  ? 'Tuần hiện tại'
                  : viewingWeek.weekNumber === nextWeek.weekNumber
                  ? 'Tuần kế tiếp'
                  : viewingWeek.weekNumber < currentWeek.weekNumber
                  ? 'Tuần đã qua'
                  : 'Tuần tương lai'}
              </span>
            </div>

            <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
              {viewingWeek.label}
            </h2>
          </div>

          {/* Cụm nút điều hướng tuần */}
          <div className="flex items-center justify-between sm:justify-end gap-1 w-full sm:w-auto bg-slate-100 p-1 rounded-xl sm:rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={handleGoToPrevWeek}
              title="Xem tuần trước"
              className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white hover:bg-slate-200 active:scale-95 text-slate-700 font-bold border border-slate-200 transition-all flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleGoToCurrentWeek}
              className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-xs font-black transition-all border flex items-center gap-1.5 ${
                viewingWeek.weekNumber === currentWeek.weekNumber
                  ? 'bg-teal-700 text-white border-teal-800 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>Tuần này (T{currentWeek.weekNumber})</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  viewingWeek.weekNumber === currentWeek.weekNumber
                    ? 'bg-white/20 text-white'
                    : currentWeekSlots.length > 0
                    ? 'bg-teal-100 text-teal-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {currentWeekSlots.length} ca
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                const d = new Date(currentWeek.startDate);
                d.setDate(d.getDate() + 7);
                setSelectedWeekDate(d);
              }}
              className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-xs font-black transition-all border flex items-center gap-1.5 ${
                viewingWeek.weekNumber === nextWeek.weekNumber
                  ? 'bg-indigo-700 text-white border-indigo-800 shadow-xs'
                  : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
              }`}
            >
              <span>Tuần sau (T{nextWeek.weekNumber})</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  viewingWeek.weekNumber === nextWeek.weekNumber
                    ? 'bg-white/20 text-white'
                    : nextWeekSlots.length > 0
                    ? 'bg-indigo-100 text-indigo-800 font-black'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {nextWeekSlots.length} ca
              </span>
            </button>

            <button
              type="button"
              onClick={handleGoToNextWeek}
              title="Xem tuần tiếp theo"
              className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white hover:bg-slate-200 active:scale-95 text-slate-700 font-bold border border-slate-200 transition-all flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Banner thông báo khi tuần đang xem chưa có ca nhưng tuần khác có ca */}
        {slots.length > 0 && viewingWeekSlots.length === 0 && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300/80 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-950 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="font-black text-xs sm:text-sm text-amber-900">
                  Tuần {viewingWeek.weekNumber} ({viewingWeek.startDateStr} - {viewingWeek.endDateStr}) chưa có ca nào
                </div>
                <div className="text-[11px] sm:text-xs text-amber-800 mt-0.5">
                  Dữ liệu của bạn được bảo vệ an toàn! Hệ thống ghi nhận bạn đang có <span className="font-black text-amber-950 underline">{slots.length} ca dạy</span> ở các tuần khác
                  {nextWeekSlots.length > 0 ? ` (trong đó có ${nextWeekSlots.length} ca tại Tuần ${nextWeek.weekNumber})` : ''}.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {nextWeekSlots.length > 0 && viewingWeek.weekNumber !== nextWeek.weekNumber && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    const d = new Date(currentWeek.startDate);
                    d.setDate(d.getDate() + 7);
                    setSelectedWeekDate(d);
                  }}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Xem Tuần {nextWeek.weekNumber} ({nextWeekSlots.length} ca) ngay →</span>
                </button>
              )}
              {filterByViewingWeek && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    setFilterByViewingWeek(false);
                  }}
                  className="px-3 py-2 bg-white hover:bg-slate-100 active:scale-95 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  Xem tất cả ({slots.length} ca)
                </button>
              )}
            </div>
          </div>
        )}

        {/* Banner thông báo khi đang mở tuần sau nhưng đang xem tuần khác */}
        {bookingConfig.mode === 'manual_open_next' && viewingWeek.weekNumber !== nextWeek.weekNumber && viewingWeekSlots.length > 0 && (
          <div className="bg-amber-50 border-2 border-amber-200 border-b-4 border-b-amber-300 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <div className="font-black text-xs">Bạn đang mở đăng ký cho Tuần {nextWeek.weekNumber} ({nextWeek.startDateStr} - {nextWeek.endDateStr})</div>
                <div className="text-[11px] text-amber-700">Hiện tại bạn đang xem danh sách ca của Tuần {viewingWeek.weekNumber}. Chuyển sang Tuần {nextWeek.weekNumber} để xem các ca học viên đã đăng ký cho tuần sau.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                const d = new Date(currentWeek.startDate);
                d.setDate(d.getDate() + 7);
                setSelectedWeekDate(d);
              }}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shrink-0 transition-all cursor-pointer shadow-xs"
            >
              Xem Tuần {nextWeek.weekNumber} ngay →
            </button>
          </div>
        )}

        {/* Hàng 2: Thao tác nhanh cho Tuần đang chọn */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            {/* Nút 1-Click: Lên lịch mẫu cho cả tuần */}
            <button
              type="button"
              disabled={isAutoSchedulingWeek}
              onClick={handleAutoScheduleViewingWeek}
              className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all shadow-xs border-2 border-emerald-500 border-b-4 border-b-emerald-800 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isAutoSchedulingWeek ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tạo...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Lên mẫu Tuần {viewingWeek.weekNumber}</span>
                </>
              )}
            </button>

            {/* Nút Dọn dẹp ca tuần cũ đã chốt */}
            <button
              type="button"
              disabled={isCleaningOldSlots}
              onClick={handleCleanPastClosedSlots}
              className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-all border border-slate-300 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              title="Xóa các ca học của những tuần trước đó đã chốt"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Dọn ca cũ</span>
            </button>

            {/* Nút Xóa toàn bộ ca của tuần đang xem */}
            {viewingWeekSlots.length > 0 && (
              <button
                type="button"
                disabled={isCleaningOldSlots}
                onClick={handleCleanViewingWeekSlots}
                className="col-span-2 sm:col-span-1 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 active:scale-95 transition-all border border-rose-200 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                title="Xóa tất cả ca thuộc tuần đang xem để sắp xếp lại"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                <span>Xóa ({viewingWeekSlots.length} ca)</span>
              </button>
            )}
          </div>

          {/* Toggle Lọc theo tuần đang xem */}
          <label className="flex items-center justify-between sm:justify-start gap-2 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3 py-2 rounded-xl border border-slate-200 transition-colors w-full sm:w-auto text-xs font-bold text-slate-700">
            <span>
              Chỉ xem Tuần {viewingWeek.weekNumber} ({viewingWeekSlots.length} ca)
              {slots.length > viewingWeekSlots.length && (
                <span className="text-slate-400 font-normal ml-1">/ Tổng {slots.length} ca</span>
              )}
            </span>
            <input
              type="checkbox"
              checked={filterByViewingWeek}
              onChange={(e) => {
                soundEffects.playClick();
                setFilterByViewingWeek(e.target.checked);
              }}
              className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
            />
          </label>
        </div>
      </div>

      {/* Thống kê Bento Cards - Đồng bộ với TutorFlow Tactile 3D */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Card 1: Tổng số slot */}
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-slate-200 border-b-[4px] sm:border-b-[6px] border-b-slate-300 shadow-xs hover:border-slate-300 hover:border-b-slate-400 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-black text-slate-500 uppercase tracking-wider">Tổng Số Ca</span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shadow-xs group-hover:scale-110 transition-transform">
              <Calendar className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3 text-xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
            <span>{stats.total}</span>
            {filterByViewingWeek && slots.length > viewingWeekSlots.length && (
              <span className="text-xs font-bold text-slate-400">/ {slots.length} ca</span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            {filterByViewingWeek ? `Ca trong Tuần ${viewingWeek.weekNumber}` : 'Tất cả ca dạy'}
            {filterByViewingWeek && slots.length > viewingWeekSlots.length && (
              <span
                onClick={() => {
                  soundEffects.playClick();
                  setFilterByViewingWeek(false);
                }}
                className="text-teal-600 hover:underline cursor-pointer block font-bold mt-0.5"
              >
                (Bấm xem tất cả {slots.length} ca)
              </span>
            )}
          </p>
        </div>

        {/* Card 2: Còn trống */}
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-emerald-200 border-b-[4px] sm:border-b-[6px] border-b-emerald-300 shadow-xs hover:border-emerald-300 hover:border-b-emerald-400 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-black text-emerald-700 uppercase tracking-wider">Còn Trống</span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-xs group-hover:scale-110 transition-transform">
              <CheckCircle2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3 text-xl sm:text-3xl font-black text-emerald-600 tracking-tight">{stats.available}</div>
          <p className="hidden sm:block text-xs text-emerald-600/70 mt-1 font-medium">Chờ học viên chọn</p>
        </div>

        {/* Card 3: Đã có người đặt */}
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-indigo-200 border-b-[4px] sm:border-b-[6px] border-b-indigo-300 shadow-xs hover:border-indigo-300 hover:border-b-indigo-400 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-black text-indigo-700 uppercase tracking-wider">Đã Chọn</span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 shadow-xs group-hover:scale-110 transition-transform">
              <UserCheck className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3 text-xl sm:text-3xl font-black text-indigo-600 tracking-tight">{stats.booked}</div>
          <p className="text-xs text-indigo-600/70 mt-1 font-medium">
            Đã có học viên
            {totalBookedAllWeeks > stats.booked && (
              <span className="text-indigo-700 font-bold block mt-0.5">
                (Tổng {totalBookedAllWeeks} ca các tuần)
              </span>
            )}
          </p>
        </div>

        {/* Card 4: Tỷ lệ lấp đầy */}
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-amber-200 border-b-[4px] sm:border-b-[6px] border-b-amber-300 shadow-xs hover:border-amber-300 hover:border-b-amber-400 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-black text-amber-700 uppercase tracking-wider">Tỷ Lệ Đặt</span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shadow-xs group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3 text-xl sm:text-3xl font-black text-slate-900 tracking-tight">{stats.fillRate}%</div>
          <div className="w-full bg-slate-100 h-2 sm:h-2.5 rounded-full mt-1.5 sm:mt-2 overflow-hidden border border-slate-200/50">
            <div
              className="bg-gradient-to-r from-emerald-500 to-teal-600 h-full rounded-full transition-all duration-700"
              style={{ width: `${stats.fillRate}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* TAB 1: CẤU HÌNH CA DẠY MẶC ĐỊNH & TÙY CHỈNH */}
      {activeTab === 'customize-presets' && (
        <div className="bg-white rounded-[28px] p-6 sm:p-8 border-2 border-slate-200 border-b-[6px] border-b-slate-300 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black mb-2">
                <Settings2 className="w-3.5 h-3.5 text-amber-600" /> Tùy chỉnh danh mục ca dạy mẫu
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                Cấu Hình Ca Dạy Mặc Định (Thứ 2-6 & Thứ 7-CN)
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5 max-w-2xl">
                Bạn có thể sửa giờ, bật/tắt hoặc thêm bớt các ca dạy theo nhu cầu thực tế. Cấu hình sẽ tự động áp dụng khi tạo hàng loạt cho học viên đăng ký.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetPresetsToDefault}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-all flex items-center gap-1.5 border border-slate-300"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Khôi phục ban đầu
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setActiveTab('create-batch');
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all flex items-center gap-1.5 border-b-2 border-emerald-800"
              >
                <span>Dùng Tạo Hàng Loạt</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Box Nhóm 1: Thứ 2 đến Thứ 6 (Mặc định: 2 Ca) */}
            <div className="bg-gradient-to-br from-indigo-50/50 via-white to-slate-50/40 rounded-[24px] p-5 sm:p-6 border-2 border-indigo-200 border-b-[6px] border-b-indigo-300 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-black shadow-xs">
                    <Moon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-indigo-950">Từ Thứ 2 - Thứ 6</h3>
                    <p className="text-xs text-indigo-700 font-semibold">
                      Mặc định: 2 ca dạy buổi tối ({weekdayPresets.filter((p) => p.enabled).length} ca đang bật)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAddPreset('weekday')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 active:scale-95 transition-all flex items-center gap-1 border border-indigo-200"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm ca
                </button>
              </div>

              <div className="space-y-3 pt-2">
                {weekdayPresets.map((preset, idx) => (
                  <div
                    key={preset.id}
                    className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      preset.enabled
                        ? 'bg-white border-indigo-200 border-b-[4px] border-b-indigo-300 shadow-xs'
                        : 'bg-slate-50/80 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={preset.enabled}
                        onChange={() => handleTogglePreset('weekday', preset.id)}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={preset.name}
                        onChange={(e) => handleUpdatePresetTime('weekday', preset.id, 'name', e.target.value)}
                        className="w-20 font-black text-sm text-slate-800 bg-transparent border-b border-dashed border-slate-300 focus:border-indigo-500 outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <input
                          type="time"
                          value={preset.startTime}
                          onChange={(e) =>
                            handleUpdatePresetTime('weekday', preset.id, 'startTime', e.target.value)
                          }
                          className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                        />
                        <span className="text-xs text-slate-400 font-bold">-</span>
                        <input
                          type="time"
                          value={preset.endTime}
                          onChange={(e) =>
                            handleUpdatePresetTime('weekday', preset.id, 'endTime', e.target.value)
                          }
                          className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeletePreset('weekday', preset.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                        title="Xóa ca này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Box Nhóm 2: Thứ 7 và Chủ Nhật (Mặc định: 7 Ca) */}
            <div className="bg-gradient-to-br from-amber-50/50 via-white to-orange-50/40 rounded-[24px] p-5 sm:p-6 border-2 border-amber-200 border-b-[6px] border-b-amber-300 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 font-black shadow-xs">
                    <Sun className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-amber-950">Thứ 7 & Chủ Nhật</h3>
                    <p className="text-xs text-amber-700 font-semibold">
                      Mặc định: 7 ca dạy cả ngày ({weekendPresets.filter((p) => p.enabled).length} ca đang bật)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAddPreset('weekend')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 active:scale-95 transition-all flex items-center gap-1 border border-amber-200"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm ca
                </button>
              </div>

              <div className="space-y-2.5 pt-2 max-h-[460px] overflow-y-auto pr-1">
                {weekendPresets.map((preset, idx) => (
                  <div
                    key={preset.id}
                    className={`p-3 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      preset.enabled
                        ? 'bg-white border-amber-200 border-b-[4px] border-b-amber-300 shadow-xs'
                        : 'bg-slate-50/80 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={preset.enabled}
                        onChange={() => handleTogglePreset('weekend', preset.id)}
                        className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={preset.name}
                        onChange={(e) => handleUpdatePresetTime('weekend', preset.id, 'name', e.target.value)}
                        className="w-20 font-black text-sm text-slate-800 bg-transparent border-b border-dashed border-slate-300 focus:border-amber-500 outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <input
                          type="time"
                          value={preset.startTime}
                          onChange={(e) =>
                            handleUpdatePresetTime('weekend', preset.id, 'startTime', e.target.value)
                          }
                          className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                        />
                        <span className="text-xs text-slate-400 font-bold">-</span>
                        <input
                          type="time"
                          value={preset.endTime}
                          onChange={(e) =>
                            handleUpdatePresetTime('weekend', preset.id, 'endTime', e.target.value)
                          }
                          className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeletePreset('weekend', preset.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                        title="Xóa ca này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TẠO HÀNG LOẠT NHANH (BATCH CREATOR) */}
      {activeTab === 'create-batch' && (
        <div className="bg-white rounded-[28px] p-6 sm:p-8 border-2 border-slate-200 border-b-[6px] border-b-slate-300 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black mb-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Công cụ mở lịch dạy thần tốc
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                Tạo Hàng Loạt Khung Giờ Mẫu Tự Động
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                Chọn các ngày cần mở lịch. Hệ thống tự động phân loại Thứ 2-6 (2 ca tối) và Thứ 7-CN (7 ca cả ngày) cực kỳ chính xác.
              </p>
            </div>
            <button
              onClick={() => {
                soundEffects.playClick();
                setActiveTab('list');
              }}
              className="text-slate-400 hover:text-slate-600 p-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Bước 1: Chọn ngày áp dụng */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-sm font-black text-slate-800 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs">1</span>
                <span>Chọn các ngày áp dụng ({batchDates.length} ngày đã chọn):</span>
              </label>

              {/* Nút chọn nhanh chuẩn Tuần Thứ 2 -> Chủ Nhật */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {batchWeeks[0] && (
                  <button
                    type="button"
                    onClick={() => handleQuickSelectDates('week1')}
                    className="px-2.5 py-1 rounded-xl text-xs font-bold bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 transition-colors"
                  >
                    Tuần này ({batchWeeks[0].days[0]?.shortName}-{batchWeeks[0].days[6]?.shortName})
                  </button>
                )}
                {batchWeeks[1] && (
                  <button
                    type="button"
                    onClick={() => handleQuickSelectDates('week2')}
                    className="px-2.5 py-1 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200 transition-colors"
                  >
                    Tuần sau (T{batchWeeks[1].weekNumber})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleQuickSelectDates('weekdays')}
                  className="px-2.5 py-1 rounded-xl text-xs font-bold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition-colors"
                >
                  Tất cả T2 - T6
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSelectDates('weekend')}
                  className="px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition-colors"
                >
                  Tất cả T7 & CN
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSelectDates('all')}
                  className="px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 transition-colors"
                >
                  Cả 2 tuần (14 ngày)
                </button>
                {batchDates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleQuickSelectDates('clear')}
                    className="px-2.5 py-1 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    Bỏ chọn ({batchDates.length})
                  </button>
                )}
              </div>
            </div>

            {/* Hiển thị theo từng tuần chuẩn T2 -> CN */}
            <div className="space-y-3.5">
              {batchWeeks.map((week, wIdx) => {
                const weekDates = week.days.map((d) => d.dateStr);
                const isAllWeekSelected = weekDates.every((d) => batchDates.includes(d));

                return (
                  <div key={week.startDateStr} className="p-4 rounded-3xl bg-slate-50/80 border-2 border-slate-200/80 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider ${
                          wIdx === 0 ? 'bg-teal-700 text-white' : 'bg-indigo-700 text-white'
                        }`}>
                          {wIdx === 0 ? 'Tuần Đang Xem' : 'Tuần Kế Tiếp'}
                        </span>
                        <span className="text-sm font-black text-slate-900">{week.label}</span>
                        <span className="text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                          (Thứ 2 ➔ Chủ Nhật)
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          soundEffects.playClick();
                          if (isAllWeekSelected) {
                            setBatchDates((prev) => prev.filter((d) => !weekDates.includes(d)));
                          } else {
                            setBatchDates((prev) => Array.from(new Set([...prev, ...weekDates])));
                          }
                        }}
                        className={`text-xs font-bold px-3 py-1 rounded-xl border transition-colors cursor-pointer ${
                          isAllWeekSelected
                            ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {isAllWeekSelected ? '✕ Bỏ chọn tuần này' : '✓ Chọn trọn tuần này (7 ngày)'}
                      </button>
                    </div>

                    {/* 7 Cột Ngày cố định từ Thứ 2 đến Chủ Nhật */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                      {week.days.map((day) => {
                        const isSelected = batchDates.includes(day.dateStr);
                        return (
                          <button
                            key={day.dateStr}
                            type="button"
                            onClick={() => toggleBatchDate(day.dateStr)}
                            className={`py-3 px-2 rounded-2xl text-xs font-black border-2 transition-all text-center relative cursor-pointer ${
                              isSelected
                                ? day.isWeekend
                                  ? 'bg-amber-500 text-white border-amber-600 border-b-[5px] border-b-amber-700 shadow-sm -translate-y-0.5'
                                  : 'bg-emerald-600 text-white border-emerald-700 border-b-[5px] border-b-emerald-800 shadow-sm -translate-y-0.5'
                                : day.isWeekend
                                ? 'bg-amber-50/70 text-amber-900 border-amber-200/90 border-b-[4px] border-b-amber-300 hover:bg-amber-100/70'
                                : 'bg-white text-slate-700 border-slate-200 border-b-[4px] border-b-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span
                                className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded-md ${
                                  isSelected
                                    ? 'bg-black/20 text-white'
                                    : day.isWeekend
                                    ? 'bg-amber-200/80 text-amber-900'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {day.isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                              </span>
                              {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </div>
                            <div className="text-sm font-black">{day.label}</div>
                            <div className="text-[10px] opacity-75 mt-0.5 font-medium">{day.dateStr}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bước 2: Chế độ áp dụng ca */}
          <div className="space-y-3">
            <label className="text-sm font-black text-slate-800 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs">2</span>
              <span>Quy tắc sinh ca dạy:</span>
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Option 1: Thông minh theo T2-6 & T7-CN */}
              <div
                onClick={() => {
                  soundEffects.playClick();
                  setBatchMode('smart');
                }}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5 ${
                  batchMode === 'smart'
                    ? 'bg-emerald-50/70 border-emerald-500 border-b-[5px] border-b-emerald-600 text-emerald-950 shadow-xs'
                    : 'bg-white border-slate-200 border-b-[4px] border-b-slate-300 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className={`p-2 rounded-xl border mt-0.5 ${
                  batchMode === 'smart' ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sm">Tự động theo loại ngày (Khuyên dùng)</span>
                    {batchMode === 'smart' && <Check className="w-4 h-4 text-emerald-700 stroke-[3]" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    • <strong>T2 - T6:</strong> Áp dụng các ca tối (18h-19h30, 19h30-21h).<br />
                    • <strong>Thứ 7 & CN:</strong> Áp dụng 7 ca dạy cả ngày (từ 8h đến 21h).
                  </p>
                </div>
              </div>

              {/* Option 2: Thủ công chọn ca */}
              <div
                onClick={() => {
                  soundEffects.playClick();
                  setBatchMode('manual');
                  if (manualSelectedPresets.length === 0) {
                    setManualSelectedPresets([...weekdayPresets, ...weekendPresets].map((p) => p.id));
                  }
                }}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5 ${
                  batchMode === 'manual'
                    ? 'bg-indigo-50/70 border-indigo-500 border-b-[5px] border-b-indigo-600 text-indigo-950 shadow-xs'
                    : 'bg-white border-slate-200 border-b-[4px] border-b-slate-300 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className={`p-2 rounded-xl border mt-0.5 ${
                  batchMode === 'manual' ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                  <Sliders className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sm">Chọn thủ công từng ca</span>
                    {batchMode === 'manual' && <Check className="w-4 h-4 text-indigo-700 stroke-[3]" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Tùy ý tích chọn các ca cụ thể cần áp dụng cho tất cả những ngày đã chọn bên trên.
                  </p>
                </div>
              </div>
            </div>

            {/* Nếu là chế độ thủ công, hiển thị danh sách checkbox */}
            {batchMode === 'manual' && (
              <div className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-3 mt-3 animate-in fade-in duration-200">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Tích chọn các ca cần áp dụng:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {[...weekdayPresets, ...weekendPresets].map((p) => {
                    const isChecked = manualSelectedPresets.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer text-xs font-bold transition-all ${
                          isChecked
                            ? 'bg-white text-indigo-950 border-indigo-300 shadow-xs'
                            : 'bg-white/60 text-slate-500 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              soundEffects.playClick();
                              setManualSelectedPresets((prev) =>
                                prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                              );
                            }}
                            className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                          />
                          <span>{p.name} ({p.applicableFor === 'weekday' ? 'T2-6' : 'T7-CN'})</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {p.startTime}-{p.endTime}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bảng xem trước kết quả */}
          {batchDates.length > 0 && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-50/70 to-emerald-50/70 border-2 border-teal-200 border-b-[5px] border-b-teal-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-base shadow-xs shrink-0">
                  {plannedBatchSlots.length}
                </div>
                <div>
                  <h4 className="text-sm font-black text-teal-950">
                    Sẵn sàng tạo {plannedBatchSlots.length} khung giờ trống
                  </h4>
                  <p className="text-xs text-teal-700 font-medium mt-0.5">
                    Áp dụng cho {batchDates.length} ngày đã chọn theo cấu hình mặc định của bạn.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    setActiveTab('customize-presets');
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-teal-800 bg-white hover:bg-teal-50 border border-teal-200 transition-colors"
                >
                  Điều chỉnh giờ ca
                </button>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setActiveTab('list');
              }}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isSubmittingBatch || batchDates.length === 0 || plannedBatchSlots.length === 0}
              onClick={handleCreateBatch}
              className="px-6 py-3 rounded-2xl text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all shadow-md border-2 border-emerald-500 border-b-[5px] border-b-emerald-800 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
            >
              {isSubmittingBatch ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Đang tạo khung giờ...
                </>
              ) : (
                <>
                  <CalendarPlus className="w-4 h-4" /> Mở {plannedBatchSlots.length} Khung Giờ Cho Học Viên
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: THÊM 1 KHUNG GIỜ CỤ THỂ (SINGLE SLOT) */}
      {activeTab === 'create-single' && (
        <form
          onSubmit={handleCreateSingle}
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
                setActiveTab('list');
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

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setActiveTab('list');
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
                  <Plus className="w-4 h-4" /> Mở Khung Giờ
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* DANH SÁCH & BỘ LỌC - NỀN BOX CHÍNH TACTILE 3D (CHIA THEO THỨ NGÀY KIỂU GOOGLE CALENDAR) */}
      <div className="bg-white rounded-[28px] p-6 sm:p-8 border-2 border-slate-200 border-b-[6px] border-b-slate-300 shadow-sm space-y-6">
        {/* Thanh công cụ tìm kiếm, bộ lọc & chế độ xem Google Calendar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setFilterStatus('all');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  filterStatus === 'all'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả ({slots.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setFilterStatus('available');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  filterStatus === 'available'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Còn trống ({stats.available})
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setFilterStatus('booked');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  filterStatus === 'booked'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đã đặt ({stats.booked})
              </button>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 border-2 border-slate-200 rounded-xl px-3 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 outline-none"
              />
              {filterDate && (
                <button
                  type="button"
                  onClick={() => setFilterDate('')}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Chế độ xem: Từng Nhóm Ngày hoặc Bảng Tuần 7 Cột */}
            <div className="flex items-center bg-teal-50/80 p-1 rounded-2xl border border-teal-200">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setCalendarViewMode('day-grouped');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  calendarViewMode === 'day-grouped'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-teal-800 hover:bg-teal-100/60'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Xem Từng Ngày</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setCalendarViewMode('week-board');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  calendarViewMode === 'week-board'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-teal-800 hover:bg-teal-100/60'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Bảng Lịch Tuần (T2-CN)</span>
              </button>
            </div>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên học viên, ghi chú..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border-2 border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
            />
          </div>
        </div>

        {/* Thanh Chú Giải Màu Sắc Học Viên (Đồng Bộ Google Calendar) */}
        {bookedStudentsInSlots.length > 0 && (
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-slate-50 via-indigo-50/40 to-purple-50/40 border-2 border-indigo-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
            <div className="flex items-center gap-2 text-indigo-950 font-black text-xs shrink-0">
              <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <span>Đồng Bộ Màu Google Calendar:</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {bookedStudentsInSlots.map((st) => (
                <div
                  key={st.id}
                  className="px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border shadow-2xs transition-all"
                  style={{
                    backgroundColor: st.color.lightHex,
                    borderColor: st.color.borderHex,
                    color: st.color.textHex,
                  }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full ring-1 ring-white shadow-xs"
                    style={{ backgroundColor: st.color.hex }}
                  />
                  <span className="font-black">{st.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Loading state */}
        {isLoading ? (
          <div className="py-16 text-center text-slate-400 space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
            <p className="text-sm font-bold">Đang tải danh sách lịch học thời gian thực...</p>
          </div>
        ) : filteredSlots.length === 0 ? (
          <div className={`py-14 text-center border-2 border-dashed rounded-[24px] p-6 space-y-3 ${
            slots.length > 0 ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200 bg-slate-50/50'
          }`}>
            <Calendar className={`w-12 h-12 mx-auto ${slots.length > 0 ? 'text-amber-500' : 'text-slate-300'}`} />
            <h3 className="text-base font-black text-slate-800">
              {slots.length > 0
                ? `Không có ca nào trong Tuần ${viewingWeek.weekNumber}`
                : 'Chưa có khung giờ dạy nào trong hệ thống'}
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto">
              {slots.length > 0 ? (
                <>
                  Dữ liệu của bạn được bảo vệ an toàn! Bạn hiện đang có <strong className="text-indigo-700 font-bold">{slots.length} ca dạy</strong> ở các tuần khác
                  {nextWeekSlots.length > 0 ? ` (Tuần ${nextWeek.weekNumber} có ${nextWeekSlots.length} ca)` : ''}.
                </>
              ) : (
                `Hãy bấm "Lên mẫu Tuần ${viewingWeek.weekNumber}" bên dưới để hệ thống tự động sinh 24 ca dạy mẫu cho học viên đăng ký.`
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {nextWeekSlots.length > 0 && viewingWeek.weekNumber !== nextWeek.weekNumber && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    const d = new Date(currentWeek.startDate);
                    d.setDate(d.getDate() + 7);
                    setSelectedWeekDate(d);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" /> Chuyển sang Tuần {nextWeek.weekNumber} ({nextWeekSlots.length} ca)
                </button>
              )}
              {filterByViewingWeek && slots.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    setFilterByViewingWeek(false);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 active:scale-95 transition-all cursor-pointer shadow-xs"
                >
                  Xem tất cả các tuần ({slots.length} ca)
                </button>
              )}
              <button
                type="button"
                onClick={handleAutoScheduleViewingWeek}
                className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> Lên mẫu Tuần {viewingWeek.weekNumber} ngay (1 Click)
              </button>
            </div>
          </div>
        ) : calendarViewMode === 'week-board' ? (
          /* CHẾ ĐỘ BẢNG LỊCH TUẦN GOOGLE CALENDAR (T2 -> CN) - TỰ ĐỘNG XUỐNG DÒNG THÔNG MINH */
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase text-teal-800 bg-teal-100 px-3 py-1 rounded-full border border-teal-200">
                  Bảng Lịch Tuần (Thứ 2 ➔ Chủ Nhật)
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {viewingWeek.label}
                </span>
              </div>
              <span className="text-xs font-medium text-slate-400 italic">
                Các ngày sẽ tự động xuống hàng linh hoạt để hiển thị thông tin rõ nét nhất
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1850px]:grid-cols-7 gap-4 items-start">
              {viewingWeek.days.map((day) => {
                const daySlots = filteredSlots
                  .filter((s) => s.date === day.dateStr)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const todayStr = new Date().toISOString().split('T')[0];
                const isToday = day.dateStr === todayStr;
                const bookedCount = daySlots.filter((s) => s.status === 'booked').length;
                const availableCount = daySlots.length - bookedCount;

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
                    {/* Header Cột Thứ Ngày */}
                    <div className={`p-3.5 border-b rounded-t-2xl flex flex-col justify-between gap-2 ${
                      isToday
                        ? 'bg-teal-700 text-white border-teal-800'
                        : day.isWeekend
                        ? 'bg-amber-100 text-amber-950 border-amber-200'
                        : 'bg-slate-100 text-slate-800 border-slate-200'
                    }`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wider">
                          {day.shortName} - {day.dayName}
                        </span>
                        {isToday && (
                          <span className="text-[9px] font-black bg-white text-teal-800 px-2 py-0.5 rounded-md shadow-xs whitespace-nowrap">
                            HÔM NAY
                          </span>
                        )}
                        {!isToday && (
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${
                            day.isWeekend ? 'bg-amber-200/80 text-amber-900' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {day.isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <span className={`text-base font-black ${isToday ? 'text-teal-100' : 'text-slate-900'}`}>
                          {day.dateStr.split('-').slice(1).reverse().join('/')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenSingleSlotForDate(day.dateStr)}
                          title={`Thêm ca vào ${day.dayName} (${day.dateStr})`}
                          className={`p-1.5 rounded-lg transition-transform active:scale-95 cursor-pointer ${
                            isToday
                              ? 'bg-white/20 hover:bg-white text-white hover:text-teal-800'
                              : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-xs'
                          }`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-bold opacity-90 flex-wrap">
                        <span>{daySlots.length} ca</span>
                        <span>•</span>
                        <span className={isToday ? 'text-teal-200' : 'text-emerald-700'}>
                          {availableCount} trống
                        </span>
                        {bookedCount > 0 && (
                          <>
                            <span>•</span>
                            <span className={isToday ? 'text-amber-200' : 'text-indigo-700'}>
                              {bookedCount} đã đặt
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Danh sách các ca trong ngày (dọc) */}
                    <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto max-h-[520px]">
                      {daySlots.length === 0 ? (
                        <div className="py-8 text-center text-slate-400 space-y-2">
                          <p className="text-xs font-medium italic">Không có ca</p>
                          <button
                            type="button"
                            onClick={() => handleOpenSingleSlotForDate(day.dateStr)}
                            className="text-xs font-bold text-teal-700 hover:text-teal-900 bg-white hover:bg-teal-50 px-3 py-1.5 rounded-lg border border-teal-200 shadow-xs transition-colors cursor-pointer"
                          >
                            + Mở ca học
                          </button>
                        </div>
                      ) : (
                        daySlots.map((slot) => {
                          const isBooked = slot.status === 'booked';
                          const isBusy = actionSlotId === slot.id;
                          const studentColor = isBooked ? getSlotStudentPastelColor(slot) : null;

                          return (
                            <div
                              key={slot.id}
                              style={
                                isBooked && studentColor
                                  ? {
                                      borderLeftColor: studentColor.hex,
                                      borderLeftWidth: '5px',
                                    }
                                  : undefined
                              }
                              className={`p-3 rounded-xl border-2 transition-all flex flex-col justify-between gap-2 ${
                                isBooked
                                  ? 'bg-gradient-to-br from-slate-50/80 to-white border-slate-200 border-b-[4px] border-b-slate-300 text-slate-900 shadow-xs'
                                  : 'bg-white border-emerald-200 border-b-[4px] border-b-emerald-300 text-slate-800 hover:border-emerald-300 shadow-xs'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap ${
                                  isBooked ? 'bg-slate-800 text-white' : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                  {isBooked ? 'Đã Đặt' : 'Trống'}
                                </span>
                                <span className="text-xs font-black text-slate-800 flex items-center gap-1 whitespace-nowrap">
                                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>{slot.startTime} - {slot.endTime}</span>
                                </span>
                              </div>

                              {isBooked && studentColor && (
                                <div
                                  className="p-2 rounded-xl text-xs space-y-0.5 border shadow-2xs transition-all"
                                  style={{
                                    backgroundColor: studentColor.lightHex,
                                    borderColor: studentColor.borderHex,
                                    color: studentColor.textHex,
                                  }}
                                >
                                  <div className="font-black flex items-center justify-between gap-1 truncate">
                                    <div className="flex items-center gap-1.5 truncate">
                                      <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ring-1 ring-white"
                                        style={{ backgroundColor: studentColor.hex }}
                                      />
                                      <span className="truncate">{slot.studentName || 'Học viên'}</span>
                                    </div>
                                    <span
                                      className="text-[9px] font-black px-1.5 py-0.5 rounded-full border shrink-0"
                                      style={{
                                        backgroundColor: `${studentColor.hex}22`,
                                        borderColor: studentColor.borderHex,
                                        color: studentColor.textHex,
                                      }}
                                      title="Màu đồng bộ Google Calendar"
                                    >
                                      G-Cal
                                    </span>
                                  </div>
                                </div>
                              )}

                              {slot.notes && (
                                <p className="text-xs text-slate-500 italic truncate font-medium">
                                  {slot.notes}
                                </p>
                              )}

                              <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-100">
                                {isBooked ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleCancelBooking(slot)}
                                    title="Hủy đặt để mở lại ca"
                                    className="text-xs font-bold text-amber-700 hover:bg-amber-50 px-2 py-0.5 rounded border border-amber-200 transition-colors cursor-pointer"
                                  >
                                    Mở lại
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-emerald-700 font-bold">Sẵn sàng</span>
                                )}

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDeleteSlot(slot.id)}
                                  title="Xóa ca"
                                  className="text-slate-400 hover:text-rose-600 p-1 hover:bg-rose-50 rounded transition-colors cursor-pointer ml-auto"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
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
        ) : (
          /* CHẾ ĐỘ XEM TÁCH TỪNG THỨ NGÀY KIỂU GOOGLE CALENDAR (DAY-GROUPED BLOCKS) */
          <div className="space-y-6">
            {groupedSlotsByDate.map(({ dateStr, slots: daySlots }) => {
              const [y, m, d] = dateStr.split('-').map(Number);
              const dateObj = new Date(y, m - 1, d);
              const dayIndex = dateObj.getDay();
              const isWeekend = dayIndex === 0 || dayIndex === 6;
              const todayStr = new Date().toISOString().split('T')[0];
              const isToday = dateStr === todayStr;

              const bookedCount = daySlots.filter((s) => s.status === 'booked').length;
              const availableCount = daySlots.length - bookedCount;

              return (
                <div
                  key={dateStr}
                  className={`rounded-3xl border-2 transition-all p-5 sm:p-6 space-y-4 ${
                    isToday
                      ? 'bg-gradient-to-br from-teal-50/60 via-white to-slate-50/40 border-teal-300 border-b-[6px] border-b-teal-400 shadow-sm ring-2 ring-teal-200/50'
                      : isWeekend
                      ? 'bg-gradient-to-br from-amber-50/40 via-white to-slate-50/30 border-amber-200 border-b-[6px] border-b-amber-300 shadow-xs'
                      : 'bg-white border-slate-200 border-b-[6px] border-b-slate-300 shadow-xs'
                  }`}
                >
                  {/* Header Khối Thứ Ngày Chuẩn Google Calendar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-black shadow-xs border-2 ${
                          isToday
                            ? 'bg-teal-700 text-white border-teal-800'
                            : isWeekend
                            ? 'bg-amber-500 text-white border-amber-600'
                            : 'bg-indigo-600 text-white border-indigo-700'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-bold tracking-wider leading-none">
                          {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][dayIndex]}
                        </span>
                        <span className="text-base font-black leading-tight">
                          {pad2(d)}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base sm:text-lg font-black text-slate-900">
                            {formatVietnameseDate(dateStr)}
                          </h3>
                          {isToday && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800 border border-teal-300">
                              HÔM NAY
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              isWeekend
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {isWeekend ? 'Cuối tuần (Áp dụng 7 ca)' : 'Ngày thường (Áp dụng 2 ca)'}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs font-bold text-slate-500 mt-1">
                          <span>Tổng {daySlots.length} ca</span>
                          <span>•</span>
                          <span className="text-emerald-700 flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            {availableCount} ca còn trống
                          </span>
                          {bookedCount > 0 && (
                            <>
                              <span>•</span>
                              <span className="text-indigo-700 flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                                {bookedCount} ca đã đăng ký
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Nút thêm ca vào ngày này */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenSingleSlotForDate(dateStr)}
                        className="px-3.5 py-2 rounded-xl text-xs font-black text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5 text-teal-700" />
                        <span>Thêm ca vào ngày này</span>
                      </button>
                    </div>
                  </div>

                  {/* Lưới các ca trong ngày đó */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {daySlots.map((slot) => {
                      const isBooked = slot.status === 'booked';
                      const isBusy = actionSlotId === slot.id;
                      const studentColor = isBooked ? getSlotStudentPastelColor(slot) : null;

                      return (
                        <div
                          key={slot.id}
                          style={
                            isBooked && studentColor
                              ? {
                                  borderLeftColor: studentColor.hex,
                                  borderLeftWidth: '5px',
                                }
                              : undefined
                          }
                          className={`rounded-2xl p-4 border-2 transition-all flex flex-col justify-between relative overflow-hidden group ${
                            isBooked
                              ? 'bg-white border-slate-200 border-b-[5px] border-b-slate-300 hover:border-slate-300 shadow-xs'
                              : 'bg-white border-emerald-200 border-b-[5px] border-b-emerald-300 hover:border-emerald-300 shadow-xs'
                          }`}
                        >
                          <div>
                            {/* Header Thẻ: Trạng thái & Giờ */}
                            <div className="flex items-center justify-between gap-2 mb-2.5">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                  isBooked
                                    ? 'bg-slate-800 text-white shadow-xs'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {isBooked ? (
                                  <>
                                    <UserCheck className="w-3 h-3" /> Đã Đăng Ký
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" /> Còn Trống
                                  </>
                                )}
                              </span>

                              <div className="text-xs font-black text-slate-800 flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200/80">
                                <Clock className="w-3 h-3 text-slate-500" />
                                <span>
                                  {slot.startTime} - {slot.endTime}
                                </span>
                              </div>
                            </div>

                            {/* Khối học viên nếu đã đăng ký (Đồng bộ màu Google Calendar) */}
                            {isBooked && studentColor ? (
                              <div
                                className="p-3 rounded-xl border shadow-2xs mb-2.5 space-y-1.5 transition-all"
                                style={{
                                  backgroundColor: studentColor.lightHex,
                                  borderColor: studentColor.borderHex,
                                  color: studentColor.textHex,
                                }}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <div className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                                    <Users className="w-3 h-3" /> Học viên đăng ký:
                                  </div>
                                  <span
                                    className="text-[9px] font-black px-1.5 py-0.5 rounded-full border shrink-0"
                                    style={{
                                      backgroundColor: `${studentColor.hex}22`,
                                      borderColor: studentColor.borderHex,
                                      color: studentColor.textHex,
                                    }}
                                  >
                                    Google Calendar
                                  </span>
                                </div>
                                <div className="text-xs font-black flex items-center gap-2">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ring-2 ring-white"
                                    style={{ backgroundColor: studentColor.hex }}
                                  />
                                  <span>{slot.studentName || 'Học viên'}</span>
                                </div>
                                {slot.bookedAt && (
                                  <div className="text-[9px] opacity-75 font-medium">
                                    Thời gian đặt: {new Date(slot.bookedAt).toLocaleTimeString('vi-VN')} {new Date(slot.bookedAt).toLocaleDateString('vi-VN')}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100/80 mb-2.5 text-[11px] text-emerald-900 font-medium leading-relaxed">
                                Khung giờ đang mở. Học viên có thể đặt giữ chỗ trực tiếp trong cổng.
                              </div>
                            )}

                            {/* Ghi chú thêm nếu có */}
                            {slot.notes && (
                              <p className="text-[11px] text-slate-500 italic mb-2.5 font-medium">
                                Ghi chú: {slot.notes}
                              </p>
                            )}
                          </div>

                          {/* Actions Footer */}
                          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                            {isBooked ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCancelBooking(slot);
                                }}
                                title="Hủy đặt lịch để mở lại cho học viên khác"
                                className="text-[11px] font-bold text-amber-700 hover:text-amber-900 hover:bg-amber-100/70 px-2 py-1 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50 border border-amber-200 cursor-pointer"
                              >
                                {isBusy ? <RefreshCw className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
                                <span>Hủy đặt (Mở lại)</span>
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-bold">Sẵn sàng</span>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSlot(slot.id);
                              }}
                              title="Xóa vĩnh viễn khung giờ này"
                              className="text-xs font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50 ml-auto cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Universal TutorFlow Action Confirmation Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {confirmModal && confirmModal.isOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.15 }}
                className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 my-auto"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto shadow-xs ${
                    confirmModal.variant === 'danger'
                      ? 'bg-rose-100 text-rose-600'
                      : confirmModal.variant === 'warning'
                      ? 'bg-amber-100 text-amber-600'
                      : 'bg-emerald-100 text-emerald-600'
                  }`}
                >
                  {confirmModal.variant === 'danger' ? (
                    <Trash2 className="w-6 h-6" />
                  ) : confirmModal.variant === 'warning' ? (
                    <AlertCircle className="w-6 h-6" />
                  ) : (
                    <CalendarPlus className="w-6 h-6" />
                  )}
                </div>

                <div className="text-center space-y-2">
                  <h4 className="text-lg font-black text-slate-900">{confirmModal.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {confirmModal.description}
                  </p>
                  {confirmModal.subDescription && (
                    <div className="p-3 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-left text-[11px] font-bold text-amber-900 leading-relaxed">
                      {confirmModal.subDescription}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={actionSlotId !== null || isCleaningOldSlots || isAutoSchedulingWeek}
                    onClick={() => setConfirmModal(null)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {confirmModal.cancelText || 'Hủy Bỏ'}
                  </button>
                  <button
                    type="button"
                    disabled={actionSlotId !== null || isCleaningOldSlots || isAutoSchedulingWeek}
                    onClick={handleExecuteModalConfirm}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white transition-colors flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50 ${
                      confirmModal.variant === 'danger'
                        ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                        : confirmModal.variant === 'warning'
                        ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                        : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                    }`}
                  >
                    {actionSlotId !== null || isCleaningOldSlots || isAutoSchedulingWeek ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : confirmModal.variant === 'danger' ? (
                      <Trash2 className="w-3.5 h-3.5" />
                    ) : confirmModal.variant === 'warning' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <CalendarPlus className="w-3.5 h-3.5" />
                    )}
                    <span>{confirmModal.confirmText}</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* MODAL XEM THỬ GIAO DIỆN HỌC VIÊN TRỰC TIẾP (LIVE STUDENT PORTAL PREVIEW) */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isStudentPreviewOpen && (
            <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                className="bg-white w-full max-w-5xl max-h-[92vh] rounded-[32px] shadow-2xl border-4 border-slate-900 flex flex-col overflow-hidden my-auto"
              >
                {/* Header Modal Preview */}
                <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white font-black text-base">
                      👁️
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black tracking-tight">
                        Mô Phỏng Trực Tiếp Giao Diện Học Viên (Live Student Portal Preview)
                      </h3>
                      <p className="text-xs text-teal-100">
                        Mọi thiết lập mở/đóng/chốt hoặc giả lập thời gian chu kỳ Thứ 7 sẽ phản ánh trực tiếp tại đây!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      setIsStudentPreviewOpen(false);
                    }}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Body Modal Preview */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
                  <StudentBooking
                    tutorId={tutorId}
                    studentId="test_student_preview_mode"
                    studentName="Học Viên Thử Nghiệm"
                    isTutorPreview={true}
                    onClose={() => setIsStudentPreviewOpen(false)}
                  />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

export default BookingManager;
