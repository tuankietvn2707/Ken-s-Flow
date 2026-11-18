import React from 'react';
import { Landmark, Copy, Check, QrCode, RefreshCw } from 'lucide-react';
import { formatVND } from '../../types';

interface TransferBillReceiptCardProps {
  receiptRef: React.RefObject<HTMLDivElement | null>;
  categoryLabel: string;
  amountDue: number;
  payerName: string;
  transferNote: string;
  copiedNote: boolean;
  onCopyNote: () => void;
  col1Label: string;
  col1Value: string;
  col2Label: string;
  col2Value: string;
  isQrLoading: boolean;
  qrDataUrl: string | null;
  accountName: string;
  accountNo: string;
  copiedAccount: boolean;
  onCopyAccount: () => void;
}

export const TransferBillReceiptCard: React.FC<TransferBillReceiptCardProps> = ({
  receiptRef,
  categoryLabel,
  amountDue,
  payerName,
  transferNote,
  copiedNote,
  onCopyNote,
  col1Label,
  col1Value,
  col2Label,
  col2Value,
  isQrLoading,
  qrDataUrl,
  accountName,
  accountNo,
  copiedAccount,
  onCopyAccount,
}) => {
  return (
    <div className="overflow-x-auto w-full pb-1 scrollbar-thin">
      <div
        ref={receiptRef}
        className="bg-white rounded-[32px] overflow-hidden border border-slate-200/90 shadow-[0_25px_60px_-15px_rgba(15,23,42,0.2)] text-slate-800 flex flex-row min-w-[740px] w-full"
      >
        <div className="flex-1 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5">
              <div className="w-13 h-13 rounded-2xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-500 shrink-0 shadow-2xs">
                <Landmark className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase">
                  BANK TRANSFER
                </h1>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-tight uppercase">
                  RECEIPT
                </h2>
                <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest mt-1">
                  {categoryLabel} • TUTORFLOW
                </p>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                SỐ TIỀN CẦN CHUYỂN / AMOUNT DUE
              </p>
              <div className="flex items-center gap-3 mt-1 flex-wrap">
                <span className="text-4xl font-black text-emerald-500 font-mono tracking-tight">
                  {formatVND(amountDue)}
                </span>
                <span className="px-3.5 py-1 bg-emerald-50 border border-emerald-200/90 text-emerald-600 font-black text-xs uppercase rounded-full shadow-2xs">
                  {payerName}
                </span>
              </div>
            </div>

            <div className="mt-5 bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-600/90 uppercase tracking-wider font-mono">
                  NỘI DUNG CHUYỂN KHOẢN (MEMO)
                </span>
                <button
                  onClick={onCopyNote}
                  className="text-amber-500 hover:text-amber-700 p-1 rounded-md transition-colors cursor-pointer"
                  title="Sao chép nội dung"
                  data-html2canvas-ignore="true"
                >
                  {copiedNote ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4 stroke-[2.2]" />
                  )}
                </button>
              </div>

              <div className="text-xl font-bold font-mono text-slate-900 tracking-wide mt-1.5 select-all">
                {transferNote}
              </div>

              <div className="border-t border-dashed border-amber-200/90 my-3.5" />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-black text-amber-600/80 uppercase tracking-wider font-mono">
                    {col1Label}
                  </p>
                  <p className="text-lg font-black text-slate-900 mt-0.5">{col1Value}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-amber-600/80 uppercase tracking-wider font-mono">
                    {col2Label}
                  </p>
                  <p className="text-lg font-black text-slate-900 font-mono mt-0.5">{col2Value}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="w-0 border-l-2 border-dashed border-slate-200 relative my-6 flex items-center justify-center shrink-0">
          <div className="absolute -top-10 -left-3.5 w-7 h-7 bg-slate-950/75 rounded-full"></div>
          <div className="absolute -bottom-10 -left-3.5 w-7 h-7 bg-slate-950/75 rounded-full"></div>
        </div>

        <div className="w-[280px] shrink-0 p-6 sm:p-7 flex flex-col items-center justify-center bg-slate-50/40">
          <div className="flex items-center justify-center gap-1.5 mb-3 text-slate-800">
            <QrCode className="w-4 h-4 text-emerald-600 stroke-[2.5]" />
            <span className="text-xs font-black uppercase tracking-wider">QUÉT MÃ VIETQR</span>
          </div>

          <div className="bg-white rounded-3xl p-3 border border-slate-200/90 shadow-md w-[220px] aspect-square flex items-center justify-center relative overflow-hidden">
            {isQrLoading ? (
              <div className="flex flex-col items-center justify-center text-center p-3 space-y-2">
                <RefreshCw className="w-7 h-7 text-emerald-500 animate-spin" />
                <p className="text-xs font-bold text-slate-400 animate-pulse">Đang tạo mã...</p>
              </div>
            ) : qrDataUrl ? (
              <img
                key={qrDataUrl}
                src={qrDataUrl}
                alt={`VietQR - ${payerName}`}
                className="w-full h-full object-contain rounded-2xl"
              />
            ) : (
              <div className="text-slate-400 text-xs font-medium text-center p-3">
                Chưa cấu hình VietQR
              </div>
            )}
          </div>

          <div className="mt-4 text-center w-full">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              TÀI KHOẢN THỤ HƯỞNG
            </p>
            <p className="text-base font-black text-slate-900 uppercase tracking-wide mt-1">
              {accountName || 'CHỦ TÀI KHOẢN'}
            </p>
            {accountNo && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full shadow-2xs">
                <span className="font-mono font-black text-emerald-600 text-sm select-all">
                  {accountNo}
                </span>
                <button
                  onClick={onCopyAccount}
                  className="text-emerald-600 hover:text-emerald-800 transition-colors cursor-pointer"
                  title="Sao chép STK"
                  data-html2canvas-ignore="true"
                >
                  {copiedAccount ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
