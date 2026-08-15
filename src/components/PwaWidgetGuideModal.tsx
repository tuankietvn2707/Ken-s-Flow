import React, { useState, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { motion, AnimatePresence } from 'motion/react';
import { Smartphone, Monitor, Share, PlusSquare, Download, Check, ExternalLink, Sparkles, LayoutGrid, Calendar, Wallet, BookOpen, Clock, ArrowRight, ShieldCheck } from 'lucide-react';
import { Student, ClassSession } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  students?: Student[];
  classes?: ClassSession[];
}

export function PwaWidgetGuideModal({ isOpen, onClose, students = [], classes = [] }: Props) {
  const [deviceType, setDeviceType] = useState<'ios' | 'macos' | 'android' | 'other'>('ios');
  const [activeTab, setActiveTab] = useState<'preview' | 'guide'>('preview');
  const [widgetSize, setWidgetSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [copied, setCopied] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Detect User Agent
    const ua = navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isMac = /Macintosh|Mac OS X/i.test(ua) && !isIOS;
    const isAndroid = /Android/i.test(ua);

    if (isIOS) setDeviceType('ios');
    else if (isMac) setDeviceType('macos');
    else if (isAndroid) setDeviceType('android');
    else setDeviceType('other');

    // Check standalone mode
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone) {
      setIsInstalled(true);
    }

    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Stats calculation for Widget Mockup
  const activeStudentsCount = students.filter(s => s.status !== 'inactive').length;
  
  const todayStr = new Date().toISOString().split('T')[0];
  const todayClasses = classes.filter(c => c.date === todayStr);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" maxWidth="3xl">
      <div className="p-1 sm:p-2 space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-sky-500/20">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-slate-900">Apple & Desktop Widget Guide</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  PWA Ready
                </span>
              </div>
              <p className="text-sm text-slate-500">
                Đưa TutorFlow lên Màn hình chính iPhone / iPad / MacBook để xem thông báo & lịch dạy tức thì
              </p>
            </div>
          </div>
          
          {/* Toggle Device/Mode Pills */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'preview'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />
              Xem Demo Widget
            </button>
            <button
              onClick={() => setActiveTab('guide')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'guide'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Download className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />
              Hướng Dẫn Cài Đặt
            </button>
          </div>
        </div>

        {/* Tab 1: Interactive Widget Preview */}
        {activeTab === 'preview' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-200/60">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <span>Kiểu màn hình:</span>
                <button
                  onClick={() => setDeviceType('ios')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${deviceType === 'ios' ? 'bg-sky-600 text-white' : 'bg-white border text-slate-600'}`}
                >
                  iPhone / iOS
                </button>
                <button
                  onClick={() => setDeviceType('macos')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${deviceType === 'macos' ? 'bg-slate-900 text-white' : 'bg-white border text-slate-600'}`}
                >
                  MacBook / macOS
                </button>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <span className="hidden sm:inline">Kích thước:</span>
                {(['small', 'medium', 'large'] as const).map(size => (
                  <button
                    key={size}
                    onClick={() => setWidgetSize(size)}
                    className={`px-2.5 py-1 rounded-lg uppercase text-[10px] tracking-wider transition-all ${
                      widgetSize === size
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated Device Wallpaper & Widget Stack */}
            <div className="relative rounded-3xl p-6 sm:p-10 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 shadow-2xl border border-slate-700/50 flex flex-col items-center justify-center min-h-[320px]">
              {/* Background Glows */}
              <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-sky-500/20 blur-3xl pointer-events-none"></div>
              <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none"></div>

              {/* iOS / macOS Device Header Bar Mockup */}
              <div className="w-full max-w-lg mb-6 flex items-center justify-between text-xs text-white/60 font-medium">
                <div className="flex items-center gap-2">
                  {deviceType === 'macos' ? (
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block"></span>
                      <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block"></span>
                      <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block"></span>
                      <span className="ml-2 font-mono text-[11px] text-slate-400">TutorFlow Widget v1.19.9</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 font-semibold text-white/90">
                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                      <span>09:41</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] uppercase tracking-wider text-sky-300 backdrop-blur-md">
                    {deviceType === 'macos' ? 'macOS Notification Center' : 'iOS Home Screen Widget'}
                  </span>
                </div>
              </div>

              {/* Dynamic Apple Widget Render */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${widgetSize}-${deviceType}`}
                  initial={{ opacity: 0, scale: 0.92, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className={`w-full transition-all duration-300 ${
                    widgetSize === 'small'
                      ? 'max-w-[200px]'
                      : widgetSize === 'medium'
                      ? 'max-w-[420px]'
                      : 'max-w-[500px]'
                  }`}
                >
                  {/* SMALL WIDGET (2x2) */}
                  {widgetSize === 'small' && (
                    <div className="bg-white/90 backdrop-blur-xl border border-white/40 p-4 rounded-[28px] shadow-2xl flex flex-col justify-between h-[180px] text-slate-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                            TF
                          </div>
                          <span className="text-xs font-bold text-slate-900">TutorFlow</span>
                        </div>
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                      </div>

                      <div className="my-auto">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Lịch Dạy Hôm Nay</p>
                        <h4 className="text-2xl font-black text-slate-900 mt-0.5">
                          {todayClasses.length} <span className="text-xs font-medium text-slate-500">ca dạy</span>
                        </h4>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Học viên active:</span>
                        <span className="font-bold text-sky-600">{activeStudentsCount} em</span>
                      </div>
                    </div>
                  )}

                  {/* MEDIUM WIDGET (2x4) */}
                  {widgetSize === 'medium' && (
                    <div className="bg-white/90 backdrop-blur-xl border border-white/50 p-5 rounded-[30px] shadow-2xl flex flex-col justify-between h-[180px] text-slate-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md">
                            <Calendar className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-slate-900 leading-tight">TutorFlow Center</h4>
                            <p className="text-[11px] text-slate-500">Lịch Học & Tổng Quan Dạy Học</p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700">
                          Live Data
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-3 my-2">
                        <div className="bg-sky-50/80 p-2.5 rounded-2xl border border-sky-100">
                          <p className="text-[10px] font-semibold text-sky-600 uppercase">Hôm nay</p>
                          <p className="text-lg font-black text-slate-900">{todayClasses.length} ca</p>
                        </div>
                        <div className="bg-indigo-50/80 p-2.5 rounded-2xl border border-indigo-100">
                          <p className="text-[10px] font-semibold text-indigo-600 uppercase">Học viên</p>
                          <p className="text-lg font-black text-slate-900">{activeStudentsCount} em</p>
                        </div>
                        <div className="bg-emerald-50/80 p-2.5 rounded-2xl border border-emerald-100">
                          <p className="text-[10px] font-semibold text-emerald-600 uppercase">Học phí</p>
                          <p className="text-lg font-black text-emerald-700">Đã chốt</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                        <span className="flex items-center gap-1 text-[11px]">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Tự động cập nhật trực tiếp
                        </span>
                        <span className="font-bold text-sky-600 hover:underline cursor-pointer" onClick={() => setActiveTab('guide')}>
                          Cài đặt Widget ➔
                        </span>
                      </div>
                    </div>
                  )}

                  {/* LARGE WIDGET (4x4) */}
                  {widgetSize === 'large' && (
                    <div className="bg-white/95 backdrop-blur-xl border border-white/60 p-6 rounded-[32px] shadow-2xl flex flex-col justify-between space-y-4 text-slate-800">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
                            <Wallet className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-base font-bold text-slate-900">Bảng Quản Lý TutorFlow</h4>
                            <p className="text-xs text-slate-500">Đồng bộ iPhone, iPad & Mac Desktop</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                          v1.19.9 Active
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                          <div>
                            <p className="text-xs text-slate-500">Lịch dạy hôm nay</p>
                            <p className="text-xl font-black text-slate-900">{todayClasses.length} ca dạy</p>
                          </div>
                          <Clock className="w-6 h-6 text-sky-500/40" />
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                          <div>
                            <p className="text-xs text-slate-500">Tổng học sinh</p>
                            <p className="text-xl font-black text-slate-900">{activeStudentsCount} học viên</p>
                          </div>
                          <BookOpen className="w-6 h-6 text-indigo-500/40" />
                        </div>
                      </div>

                      <div className="bg-gradient-to-r from-sky-500 to-indigo-600 p-3.5 rounded-2xl text-white flex items-center justify-between shadow-md">
                        <div className="flex items-center gap-2.5">
                          <ShieldCheck className="w-5 h-5 text-sky-200" />
                          <span className="text-xs font-medium">Nhấn vào Widget để truy cập ngay ứng dụng</span>
                        </div>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              <p className="mt-6 text-center text-xs text-slate-400">
                Giao diện mô phỏng Widget Apple khi được thêm vào Màn hình chính
              </p>
            </div>
          </div>
        )}

        {/* Tab 2: Detailed Installation Guide */}
        {activeTab === 'guide' && (
          <div className="space-y-5">
            {/* Direct PWA Install Button if browser supports it */}
            {deferredPrompt && !isInstalled && (
              <div className="bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 p-4 rounded-2xl text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
                    <Download className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Trình duyệt hỗ trợ cài đặt 1-Click!</h4>
                    <p className="text-xs text-white/80">Tải ứng dụng trực tiếp về máy không cần thao tác thủ công</p>
                  </div>
                </div>
                <Button onClick={handleInstallClick} className="bg-white text-indigo-700 hover:bg-slate-100 font-bold px-4 py-2 text-xs">
                  Cài Đặt Ngay
                </Button>
              </div>
            )}

            {/* Platform Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                onClick={() => setDeviceType('ios')}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                  deviceType === 'ios'
                    ? 'border-sky-500 bg-sky-50/50 text-sky-900 ring-2 ring-sky-500/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-600'
                }`}
              >
                <Smartphone className="w-5 h-5 text-sky-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold">iPhone / iPad</p>
                  <p className="text-[10px] text-slate-500">Safari iOS Widget</p>
                </div>
              </button>

              <button
                onClick={() => setDeviceType('macos')}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                  deviceType === 'macos'
                    ? 'border-slate-800 bg-slate-900 text-white ring-2 ring-slate-800/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-600'
                }`}
              >
                <Monitor className="w-5 h-5 text-indigo-400 shrink-0" />
                <div>
                  <p className="text-xs font-bold">MacBook / macOS</p>
                  <p className="text-[10px] opacity-70">Safari / Chrome Dock</p>
                </div>
              </button>

              <button
                onClick={() => setDeviceType('android')}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                  deviceType === 'android' || deviceType === 'other'
                    ? 'border-emerald-500 bg-emerald-50/50 text-emerald-900 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-600'
                }`}
              >
                <Smartphone className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold">Android & Khác</p>
                  <p className="text-[10px] text-slate-500">Chrome PWA App</p>
                </div>
              </button>
            </div>

            {/* Detailed Instructions Steps */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 space-y-4">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>Cách đưa TutorFlow ra Màn Hình Chính & Widget cho</span>
                <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-xs">
                  {deviceType === 'ios' ? 'iPhone / iPad (Safari)' : deviceType === 'macos' ? 'MacBook (macOS)' : 'Android / Windows'}
                </span>
              </h4>

              {deviceType === 'ios' && (
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200/60 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-sky-500 text-white font-bold flex items-center justify-center shrink-0">
                      1
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">Mở trang Web App bằng trình duyệt Safari</p>
                      <p className="text-slate-500 mt-0.5">Đảm bảo bạn đang mở liên kết ứng dụng bằng trình duyệt Safari mặc định trên iPhone.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200/60 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-sky-500 text-white font-bold flex items-center justify-center shrink-0">
                      2
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        Chạm vào biểu tượng Chia sẻ <Share className="w-4 h-4 text-sky-600 inline" /> ở thanh công cụ Safari
                      </p>
                      <p className="text-slate-500 mt-0.5">Nút này thường nằm ở chính giữa góc dưới màn hình iPhone của bạn.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200/60 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-sky-500 text-white font-bold flex items-center justify-center shrink-0">
                      3
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        Cuộn xuống và chọn "Thêm vào Màn hình chính" <PlusSquare className="w-4 h-4 text-sky-600 inline" />
                      </p>
                      <p className="text-slate-500 mt-0.5">Đặt tên "TutorFlow" và bấm <strong>Thêm (Add)</strong> ở góc trên bên phải.</p>
                    </div>
                  </div>
                </div>
              )}

              {deviceType === 'macos' && (
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200/60 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">
                      1
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">Trên Safari macOS (macOS Sonoma trở lên):</p>
                      <p className="text-slate-500 mt-0.5">Vào thanh Menu Safari trên cùng ➔ Chọn <strong>Tệp (File)</strong> ➔ chọn <strong>Thêm vào Dock (Add to Dock)</strong>.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200/60 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">
                      2
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">Trên Google Chrome macOS:</p>
                      <p className="text-slate-500 mt-0.5">Bấm biểu tượng <strong>Cài đặt (Install)</strong> nhỏ ở góc phải thanh địa chỉ (URL) hoặc Menu ⋮ ➔ <strong>Lưu & chia sẻ</strong> ➔ <strong>Cài đặt ứng dụng TutorFlow...</strong></p>
                    </div>
                  </div>
                </div>
              )}

              {deviceType === 'android' && (
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200/60 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0">
                      1
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">Mở Chrome trên điện thoại Android</p>
                      <p className="text-slate-500 mt-0.5">Chạm vào nút Menu 3 chấm (⋮) ở góc trên bên phải.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200/60 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0">
                      2
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">Chọn "Thêm vào màn hình chính" / "Cài đặt ứng dụng"</p>
                      <p className="text-slate-500 mt-0.5">Xác nhận để biểu tượng TutorFlow xuất hiện trên màn hình điện thoại.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-sky-600 transition-all cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <ExternalLink className="w-4 h-4 text-slate-500" />}
            <span>{copied ? 'Đã sao chép liên kết!' : 'Sao chép liên kết ứng dụng'}</span>
          </button>

          <Button onClick={onClose} className="w-full sm:w-auto bg-slate-900 text-white hover:bg-slate-800 font-bold px-5 py-2 text-xs">
            Đã Hểu
          </Button>
        </div>

      </div>
    </Modal>
  );
}
