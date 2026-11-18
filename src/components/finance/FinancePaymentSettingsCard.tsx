import React from 'react';
import { motion } from 'motion/react';
import { CreditCard, QrCode, Save, Sparkles, Copy, Clock, Lock, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { POPULAR_BANKS, getVietQrBankId } from './financeHelpers';

interface FinancePaymentSettingsCardProps {
  bankId: string;
  setBankId: (v: string) => void;
  setBankName: (v: string) => void;
  accountNo: string;
  setAccountNo: (v: string) => void;
  accountName: string;
  setAccountName: (v: string) => void;
  qrTemplate: 'qr_only' | 'compact' | 'compact2';
  setQrTemplate: (v: 'qr_only' | 'compact' | 'compact2') => void;
  transferNoteTemplate: string;
  setTransferNoteTemplate: (v: string) => void;
  enabled: boolean;
  setEnabled: (v: boolean) => void;
  isSaving: boolean;
  onSavePaymentSettings: () => void;
  qrSecondsRef: React.RefObject<number>;
  qrSessionSeconds: number;
  qrNonce: number;
  isQrExpired: boolean;
  isQrRefreshing: boolean;
  onResetTeacherQr: (isAuto?: boolean) => void;
}

const formatQrTime = (totalSecs: number) => {
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const FinancePaymentSettingsCard: React.FC<FinancePaymentSettingsCardProps> = ({
  bankId,
  setBankId,
  setBankName,
  accountNo,
  setAccountNo,
  accountName,
  setAccountName,
  qrTemplate,
  setQrTemplate,
  transferNoteTemplate,
  setTransferNoteTemplate,
  enabled,
  setEnabled,
  isSaving,
  onSavePaymentSettings,
  qrSecondsRef,
  qrSessionSeconds,
  qrNonce,
  isQrExpired,
  isQrRefreshing,
  onResetTeacherQr,
}) => {
  const demoQrUrl = `https://img.vietqr.io/image/${getVietQrBankId(
    bankId
  )}-${accountNo}-${qrTemplate}.png?amount=100000&addInfo=DemoHocPhi%20${qrNonce
    .toString()
    .slice(-4)}&accountName=${encodeURIComponent(accountName)}&t=${qrNonce}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.3 }}
      className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] p-8 relative overflow-hidden"
    >
      <div className="bg-noise rounded-[32px]" />
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-2xl border border-sky-100">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Tuition Receiving Account Information</h3>
            <p className="text-slate-500 text-xs mt-0.5">
              Configure your bank account so students can pay via quick VietQR scan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Bank</label>
                <select
                  value={bankId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setBankId(id);
                    const name = POPULAR_BANKS.find((b) => b.id === id)?.name || '';
                    setBankName(name);
                  }}
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all cursor-pointer"
                >
                  <option value="">-- Select Bank --</option>
                  {POPULAR_BANKS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Account Number
                </label>
                <input
                  type="text"
                  placeholder="Enter account number..."
                  value={accountNo}
                  onChange={(e) => setAccountNo(e.target.value.replace(/\s+/g, ''))}
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Account Holder Name (Uppercase, no accents)
                </label>
                <input
                  type="text"
                  placeholder="e.g., NGUYEN VAN A"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Default Transfer Note Template
                </label>
                <input
                  type="text"
                  placeholder="e.g., Tuition [Student Name]"
                  value={transferNoteTemplate}
                  onChange={(e) => setTransferNoteTemplate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
                <p className="text-[10px] text-slate-400 mt-1 font-medium">
                  The system automatically replaces{' '}
                  <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-sky-600">[Student Name]</code> with
                  the actual student name during payment.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  VietQR Display Template
                </label>
                <div className="flex gap-2">
                  {(['qr_only', 'compact', 'compact2'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setQrTemplate(t)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        qrTemplate === t
                          ? 'bg-sky-50 border-sky-200 text-sky-700 shadow-sm'
                          : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      {t === 'qr_only' ? 'QR Only' : t === 'compact' ? 'Compact' : 'Full'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-50 rounded-2xl p-4 border border-slate-100/80">
                <div>
                  <p className="text-xs font-bold text-slate-700">Enable Student Payments</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                    Display payment info and QR code on student portal
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEnabled(!enabled)}
                  className={`w-12 h-6 rounded-full p-1 transition-all cursor-pointer ${
                    enabled ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-4 h-4 bg-white rounded-full shadow transition-all ${
                      enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button
                type="button"
                onClick={onSavePaymentSettings}
                disabled={isSaving || !bankId || !accountNo || !accountName}
                className="px-6 rounded-[14px] bg-sky-600 hover:bg-sky-700 text-white shadow-lg shadow-sky-600/20 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                {isSaving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Payment Settings
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-center border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-8">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-500 animate-pulse" /> Live Preview (Demo Scan for 100k VND)
            </h4>

            {bankId && accountNo && accountName ? (
              <div className="bg-slate-50/50 p-5 rounded-3xl border border-slate-200/80 flex flex-col items-center max-w-[300px] w-full text-center shadow-sm relative group">
                <div className="w-full mb-3 flex items-center justify-between bg-white px-3 py-2 rounded-2xl border border-slate-200/90 shadow-xs text-xs font-bold text-slate-700">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <Lock className="w-3.5 h-3.5" />
                    <span className="font-extrabold text-[11px]">QR Động Bảo Mật</span>
                  </div>
                  <div
                    className={`flex items-center gap-1 font-mono font-black text-xs px-2 py-0.5 rounded-lg border ${
                      isQrExpired
                        ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse'
                        : 'bg-sky-50 text-sky-700 border-sky-100'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-sky-600" />
                    <span>
                      {isQrExpired ? (
                        'HẾT HẠN'
                      ) : (
                        <span id="financial-qr-time">{formatQrTime(qrSecondsRef.current || 0)}</span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden mb-3">
                  <div
                    id="financial-qr-progress"
                    className={`h-full transition-all duration-1000 ${
                      isQrExpired
                        ? 'bg-rose-500'
                        : (qrSecondsRef.current || 0) < 60
                        ? 'bg-rose-500'
                        : (qrSecondsRef.current || 0) < 120
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{
                      width: `${isQrExpired ? 0 : ((qrSecondsRef.current || 0) / qrSessionSeconds) * 100}%`,
                    }}
                  />
                </div>

                <button
                  type="button"
                  className="absolute top-2 right-2 p-1.5 bg-sky-100/60 text-sky-700 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border-none outline-none z-10"
                  title="Copy Demo Link"
                  onClick={() => {
                    navigator.clipboard.writeText(demoQrUrl);
                    toast.success('Copied demo QR link!');
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>

                <div className="relative bg-white/80 backdrop-blur-xl p-3 rounded-2xl border border-slate-200 shadow-md w-full flex justify-center overflow-hidden">
                  <img
                    src={demoQrUrl}
                    alt="VietQR Demo Preview"
                    className={`w-44 h-44 object-contain rounded-xl transition-all duration-300 ${
                      isQrExpired ? 'filter blur-md opacity-20' : isQrRefreshing ? 'opacity-30 blur-xs' : 'opacity-100'
                    }`}
                  />

                  {isQrExpired && (
                    <div
                      onClick={() => onResetTeacherQr(false)}
                      className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center p-3 text-center text-white cursor-pointer rounded-2xl group/overlay"
                    >
                      <div className="w-10 h-10 rounded-full bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 mb-2 group-hover/overlay:scale-110 transition-transform">
                        <Lock className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-black text-rose-200">Mã QR đã hết hạn!</p>
                      <p className="text-[10px] text-slate-300 mt-1 font-medium leading-tight">
                        Nhấn vào đây để làm mới mã mới an toàn
                      </p>
                      <div className="mt-2.5 px-3 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 shadow-sm">
                        <RefreshCw className="w-3 h-3" /> Tạo mã mới
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3 w-full flex items-center justify-between text-xs">
                  <div>
                    <p className="text-xs font-black text-slate-800 tracking-tight uppercase text-left">
                      {accountName}
                    </p>
                    <p className="text-[10px] font-bold text-sky-600 mt-0.5 uppercase text-left">
                      {POPULAR_BANKS.find((b) => b.id === bankId)?.name.split('(')[0].trim()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onResetTeacherQr(false)}
                    disabled={isQrRefreshing}
                    className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 font-extrabold text-[11px] rounded-xl border border-sky-200/80 transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                    title="Cập nhật reset mã QR ngay lập tức"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isQrRefreshing ? 'animate-spin' : ''}`} />
                    <span>{isQrExpired ? 'Tạo mã mới' : 'Làm mới'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50/50 p-8 rounded-3xl border border-dashed border-slate-200/80 flex flex-col items-center justify-center text-slate-400 max-w-[280px] w-full aspect-square text-center">
                <QrCode className="w-12 h-12 text-slate-300 stroke-[1.5] mb-3" />
                <p className="text-xs font-semibold leading-relaxed px-4">
                  Please enter Bank, Account Number, and Name to preview the VietQR code.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
