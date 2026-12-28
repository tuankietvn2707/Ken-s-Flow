import React from 'react';
import { Check, Copy } from 'lucide-react';
import { ReceiptPaper } from './ReceiptPaper';
import type { BillField } from './receiptSummary';

interface Props {
  receiptRef: React.RefObject<HTMLDivElement | null>;
  categoryLabel: string;
  amountDue: number;
  payer: BillField;
  transferNote: string;
  copiedNote: boolean;
  onCopyNote: () => void;
  stats: BillField[];
  isQrLoading: boolean;
  qrDataUrl: string | null;
  bankName?: string;
  accountName: string;
  accountNo: string;
  copiedAccount: boolean;
  onCopyAccount: () => void;
}

function CopyButton({
  copied,
  onClick,
  label,
}: {
  copied: boolean;
  onClick: () => void;
  label: string;
}) {
  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      data-html2canvas-ignore
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      <Icon size={22} />
    </button>
  );
}

export function TransferBillReceiptCard(props: Props) {
  const { receiptRef, categoryLabel, payer, amountDue, stats, bankName, accountName, accountNo } =
    props;
  const memo = (
    <div className="memo">
      <small>Nội dung chuyển khoản</small>
      <b>{props.transferNote}</b>
      <CopyButton copied={props.copiedNote} onClick={props.onCopyNote} label="Sao chép nội dung" />
      <img alt="" className="mini" src="/don-loc/li-xi-ken.svg" />
    </div>
  );
  const aside = (
    <aside>
      <strong>Quét mã VietQR</strong>
      <div className="qwrap">
        {props.isQrLoading ? (
          'Đang tạo mã…'
        ) : props.qrDataUrl ? (
          <img className="qr" src={props.qrDataUrl} alt={'VietQR - ' + payer.value} />
        ) : (
          'Chưa cấu hình VietQR'
        )}
        <img className="tape" alt="" src="/don-loc/bang-keo-do.svg" />
      </div>
      <small>Thụ hưởng{bankName && ' · ' + bankName}</small>
      <b>{accountName || 'CHỦ TÀI KHOẢN'}</b>
      {accountNo && (
        <span>
          {accountNo}
          <CopyButton
            copied={props.copiedAccount}
            onClick={props.onCopyAccount}
            label="Sao chép số tài khoản"
          />
        </span>
      )}
    </aside>
  );
  return (
    <ReceiptPaper
      receiptRef={receiptRef}
      category={categoryLabel}
      payer={payer}
      amount={amountDue}
      stats={stats}
      memo={memo}
      aside={aside}
    />
  );
}
