import { sessionColors } from '../google-calendar/sessionColors';
import type React from 'react';
import { Student, ClassSession } from '../../types';

export const POPULAR_BANKS = [
  { id: 'mbbank', name: 'MB Bank (Ngân hàng Quân Đội)' },
  { id: 'tcb', name: 'Techcombank (Kỹ Thương)' },
  { id: 'vcb', name: 'Vietcombank (Ngoại Thương)' },
  { id: 'bidv', name: 'BIDV (Đầu tư và Phát triển)' },
  { id: 'vtb', name: 'VietinBank (Công Thương)' },
  { id: 'acb', name: 'ACB (Á Châu)' },
  { id: 'tpb', name: 'TPBank (Tiên Phong)' },
  { id: 'vpb', name: 'VPBank (Việt Nam Thịnh Vượng)' },
  { id: 'shb', name: 'SHB (Sài Gòn - Hà Nội)' },
  { id: 'stb', name: 'Sacombank (Sài Gòn Thương Tín)' },
  { id: 'vba', name: 'Agribank (Nông nghiệp & PTNT)' },
  { id: 'vib', name: 'VIB (Quốc tế)' },
  { id: 'hdb', name: 'HDBank (Phát triển TP.HCM)' },
  { id: 'msb', name: 'MSB (Hàng Hải)' },
  { id: 'ocb', name: 'OCB (Phương Đông)' },
];

export interface FinancialEntry {
  student: Student;
  totalUnpaidSessions: number;
  totalOwed: number;
  potentialRevenue: number;
  unpaidClassIds: string[];
  unpaidClasses: ClassSession[];
  hasPaidClasses: boolean;
}

export const getVietQrBankId = (id: string): string => {
  const mapping: Record<string, string> = {
    mbbank: 'MB',
    tcb: 'TCB',
    vcb: 'VCB',
    bidv: 'BIDV',
    vtb: 'ICB',
    acb: 'ACB',
    tpb: 'TPB',
    vpb: 'VPB',
    shb: 'SHB',
    stb: 'STB',
    vba: 'VBA',
    vib: 'VIB',
    hdb: 'HDB',
    msb: 'MSB',
    ocb: 'OCB',
  };
  return mapping[id.toLowerCase()] || id.toUpperCase();
};

export const getDynamicSessionStyle = (unpaid: number, total: number): React.CSSProperties => {
  if (!total || total <= 0) return {};
  const ratio = Math.min(unpaid / total, 1);

  const full = ratio === 1;
  const hue = Math.floor(ratio * 220);
  const accent = full ? '#7dd3fc' : `hsl(${hue}, 85%, 85%)`;
  return {
    ...sessionColors({
      hex: accent,
      lightHex: full ? '#e0f2fe' : `hsl(${hue}, 100%, 96%)`,
      textHex: full ? '#0284c7' : `hsl(${hue}, 75%, 45%)`,
      borderHex: accent,
    }),
    boxShadow: full ? '0 0 12px rgba(56,189,248,0.5)' : undefined,
  };
};
