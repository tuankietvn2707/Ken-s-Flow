import React, { useLayoutEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { formatVND } from '../../types';
import type { BillField } from './receiptSummary';
import fonts from './fonts.css?inline';
import './receipt.css';

interface Props {
  receiptRef: React.RefObject<HTMLDivElement | null>;
  paid?: boolean;
  category: string;
  payer: BillField;
  amount: number;
  stats: BillField[];
  memo?: React.ReactNode;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}

function renderField({ label, value }: BillField) {
  return (
    <div key={label}>
      <small>{label}</small>
      <b>{value}</b>
    </div>
  );
}

// Fit the full document in the modal. The unscaled child is also the PNG/PDF source.
export function ReceiptPaper({
  receiptRef,
  paid,
  category,
  payer,
  amount,
  stats,
  memo,
  aside,
  children,
}: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const ZoomIcon = zoomed ? ZoomOut : ZoomIn;
  useLayoutEffect(() => {
    const frame = viewport.current!;
    const documentNode = receiptRef.current!;
    const resize = () => {
      const scale =
        zoomed && window.innerWidth < 640 ? 1 : frame.clientWidth / documentNode.offsetWidth;
      if (scale < 1) frame.scrollTo(0, 0);
      frame.style.height = Math.ceil(documentNode.offsetHeight * scale) + 'px';
      frame.style.setProperty('--paper-scale', String(scale));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    observer.observe(documentNode);
    resize();
    return () => observer.disconnect();
  }, [receiptRef, zoomed]);

  return (
    <>
      <button
        className="receipt-zoom"
        type="button"
        aria-pressed={zoomed}
        onClick={() => setZoomed(!zoomed)}
      >
        <ZoomIcon size={16} />
        {zoomed ? 'Thu nhỏ' : 'Phóng to'}
      </button>
      <div className={zoomed ? 'receipt-viewport zoomed' : 'receipt-viewport'} ref={viewport}>
        <style>{fonts}</style>
        <div className="receipt-scale">
          <div ref={receiptRef} className="receipt-export">
            <div className={paid ? 'tet-paper paid' : 'tet-paper due'}>
              <img alt="" className="border-top-art" src="/don-loc/header.svg" />
              <img alt="" className="swallow" src="/don-loc/en-xuan.svg" />
              <div className="paper-content">
                <div className="brand">
                  <img src="/logo.png" alt="" />
                  <div>
                    Ken’s Flow<small>TutorFlow · {category}</small>
                  </div>
                </div>
                <h1>{paid ? 'Biên lai ' + category.toLowerCase() : 'Phiếu chuyển khoản'}</h1>
                <img
                  className="goat"
                  src={paid ? '/don-loc/de-li-xi.webp' : '/don-loc/de-doc-sach.webp'}
                  alt=""
                />
                <div className="summary">
                  {renderField(payer)}
                  {renderField({
                    label: paid ? 'Đã thanh toán' : 'Số tiền cần chuyển',
                    value: formatVND(amount),
                  })}
                </div>
                {paid && (
                  <div className="stamp">
                    <svg
                      width="29"
                      height="29"
                      viewBox="0 0 26 26"
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="13" cy="13" r="11" />
                      <path d="M7.5 13L11.5 17L19 9" />
                    </svg>
                    Đã thu đủ
                  </div>
                )}
                {memo}
                <div className="stats">{stats.map(renderField)}</div>
                {children}
              </div>
              {aside}
              <img alt="" className="border-bottom-art" src="/don-loc/footer.svg" />
              <div className="tet">
                <div>Xuân Đinh Mùi</div>
                <img src="/don-loc/nam-moi.svg" className="nam" alt="2027" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
