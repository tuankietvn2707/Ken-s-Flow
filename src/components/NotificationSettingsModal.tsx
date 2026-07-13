import React, { useState, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Bell, Clock, Calendar, Check, Wallet, Sparkles, CheckSquare } from 'lucide-react';
import { auth, db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { motion } from 'motion/react';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendImmediateTest?: () => void;
}

export default function NotificationSettingsModal({ isOpen, onClose, onSendImmediateTest }: NotificationSettingsModalProps) {
  const [enabled, setEnabled] = useState(true);
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 0]); // Default to all days (0 = Sunday, 1-6 = Mon-Sat)
  const [selectedHours, setSelectedHours] = useState<number[]>([10, 15, 20]); // Default hours
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const daysOfWeek = [
    { value: 1, label: 'Thứ 2' },
    { value: 2, label: 'Thứ 3' },
    { value: 3, label: 'Thứ 4' },
    { value: 4, label: 'Thứ 5' },
    { value: 5, label: 'Thứ 6' },
    { value: 6, label: 'Thứ 7' },
    { value: 0, label: 'C.Nhật' },
  ];

  // Hours array from 0 to 24 (total 25 hours as requested by user)
  const hoursList = Array.from({ length: 25 }, (_, i) => i);

  useEffect(() => {
    if (!isOpen || !auth.currentUser) return;

    const loadSettings = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, 'users', auth.currentUser!.uid, 'settings', 'notification_config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setEnabled(data.expenseNotificationEnabled ?? true);
          if (Array.isArray(data.selectedDays)) {
            setSelectedDays(data.selectedDays);
          }
          if (Array.isArray(data.selectedHours)) {
            setSelectedHours(data.selectedHours);
          }
        }
      } catch (error) {
        console.error('Error fetching notification settings:', error);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [isOpen]);

  const toggleDay = (day: number) => {
    setSelectedDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const toggleHour = (hour: number) => {
    setSelectedHours(prev => 
      prev.includes(hour) ? prev.filter(h => h !== hour) : [...prev, hour]
    );
  };

  const selectAllDays = () => {
    setSelectedDays([1, 2, 3, 4, 5, 6, 0]);
  };

  const clearAllDays = () => {
    setSelectedDays([]);
  };

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      const docRef = doc(db, 'users', auth.currentUser.uid, 'settings', 'notification_config');
      await setDoc(docRef, {
        expenseNotificationEnabled: enabled,
        selectedDays,
        selectedHours,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      toast.success('Đã lưu cấu hình thông báo thành công!');
      onClose();
    } catch (error) {
      console.error('Error saving notification settings:', error);
      toast.error('Có lỗi xảy ra khi lưu cấu hình.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-indigo-600">
          <Bell className="w-5 h-5 animate-pulse text-indigo-500" />
          <span>Cấu hình thông báo nhắc nhở</span>
        </div>
      }
      maxWidth="lg"
    >
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Notification Feature Toggle */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="bg-indigo-100 text-indigo-600 p-2 rounded-xl mt-0.5 shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-slate-800">Thông báo cập nhật chi tiêu</p>
                <p className="text-xs text-slate-500 font-medium">
                  Tự động gửi thông báo nhắc nhở ghi nhận thu chi theo các khung giờ cài đặt dưới đây.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {enabled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-6 overflow-hidden"
            >
              {/* Day of week configuration */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-500" />
                    <span>Lặp lại các ngày trong tuần</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllDays}
                      className="text-[10px] font-bold text-indigo-600 hover:underline bg-transparent border-none p-0 cursor-pointer"
                    >
                      Chọn tất cả
                    </button>
                    <span className="text-slate-300 text-xs">|</span>
                    <button
                      type="button"
                      onClick={clearAllDays}
                      className="text-[10px] font-bold text-slate-500 hover:underline bg-transparent border-none p-0 cursor-pointer"
                    >
                      Bỏ chọn hết
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {daysOfWeek.map((day) => {
                    const isSelected = selectedDays.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleDay(day.value)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time Milestone grid 0h - 24h */}
              <div className="space-y-2.5">
                <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-indigo-500" />
                  <span>Chọn các khung giờ nhận thông báo (0h - 24h)</span>
                </label>
                <p className="text-[11px] text-slate-400 font-medium">
                  Nhấn chọn các cột mốc thời gian trong ngày để kích hoạt thông báo nhắc nhở chi tiêu tương ứng.
                </p>

                <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-2">
                  {hoursList.map((hour) => {
                    const isSelected = selectedHours.includes(hour);
                    return (
                      <button
                        key={hour}
                        type="button"
                        onClick={() => toggleHour(hour)}
                        className={`py-2 px-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer text-center relative overflow-hidden flex flex-col items-center justify-center min-h-[48px] ${
                          isSelected
                            ? 'bg-gradient-to-br from-indigo-500 to-sky-500 text-white border-transparent shadow-sm shadow-indigo-500/10'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-sm font-black">{hour}h</span>
                        {isSelected && (
                          <span className="absolute bottom-1 right-1 bg-white text-indigo-600 rounded-full p-0.5">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* Quick Demo Section */}
          <div className="p-4 rounded-2xl border border-dashed border-sky-200 bg-sky-50/30 space-y-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
              <div className="text-left">
                <p className="text-xs font-bold text-sky-900">Tính năng chạy ngầm & Tự động điều hướng</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Hệ thống định kỳ kiểm tra giờ để gửi thông báo nhắc nhở. Khi bạn click vào thông báo (danh sách trên hoặc thông báo đẩy), hệ thống sẽ tự động chuyển hướng trực tiếp sang tab <strong>Quản lý chi tiêu (Income/Expense)</strong>.
                </p>
              </div>
            </div>
            {onSendImmediateTest && (
              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onSendImmediateTest();
                    toast.success('Đã gửi thông báo kiểm tra thành công! Hãy mở danh sách thông báo hình chuông bên trên.');
                  }}
                  className="text-xs font-bold bg-white text-sky-600 hover:bg-sky-50 border-sky-200"
                >
                  Gửi thử thông báo nhắc nhở ngay 🔔
                </Button>
              </div>
            )}
          </div>

          {/* Modal Footer actions */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={saving}
              className="font-bold text-slate-600 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              isLoading={saving}
              className="font-bold bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-6"
            >
              Lưu cấu hình
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
