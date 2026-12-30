import React from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle, RotateCcw, QrCode, GraduationCap, Briefcase, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { formatVND } from '../../types';
import { FinancialEntry, getDynamicSessionStyle } from './financeHelpers';

interface FinanceRosterSectionProps {
  mode: 'student' | 'client';
  entries: FinancialEntry[];
  paginatedEntries: FinancialEntry[];
  page: number;
  perPage: number;
  totalPages: number;
  onPageChange: React.Dispatch<React.SetStateAction<number>>;
  onUndoLastPayment: (studentId: string) => void;
  onOpenPrintBill: (entry: FinancialEntry) => void;
  onMarkAsPaid: (entry: FinancialEntry) => void;
}

export const FinanceRosterSection: React.FC<FinanceRosterSectionProps> = ({
  mode,
  entries,
  paginatedEntries,
  page,
  perPage,
  totalPages,
  onPageChange,
  onUndoLastPayment,
  onOpenPrintBill,
  onMarkAsPaid,
}) => {
  const isStudent = mode === 'student';

  return (
    <div className={`space-y-4 ${!isStudent ? 'pt-4' : ''}`}>
      <div className="flex items-center gap-2 px-1">
        {isStudent ? (
          <>
            <GraduationCap className="w-5 h-5 text-sky-600" />
            <h2 className="text-xl font-extrabold text-sky-950 tracking-tight">Students</h2>
          </>
        ) : (
          <>
            <Briefcase className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-extrabold text-indigo-950 tracking-tight">
              Exam Solving & Supplementary Service Clients
            </h2>
          </>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 p-8 text-center rounded-[24px]">
          <p className="text-sm font-bold text-slate-400">
            {isStudent
              ? 'No students found. Please add a student to track financials.'
              : 'No clients found.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {paginatedEntries.map((entry) => {
            const {
              student,
              totalUnpaidSessions,
              totalOwed,
              potentialRevenue,
              unpaidClasses,
              hasPaidClasses,
            } = entry;
            const cycle = student.feeCycle || 8;

            return (
              <motion.div
                key={student.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className={`bg-white border-2 border-slate-200 border-b-[6px] border-b-slate-300 ${
                  isStudent
                    ? 'hover:border-sky-300 hover:border-b-sky-400'
                    : 'hover:border-indigo-300 hover:border-b-indigo-400'
                } p-5 rounded-[20px] flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-all duration-300 relative group`}
              >
                <div className="flex items-center gap-4 lg:w-1/4 min-w-[200px]">
                  <div
                    className={`${
                      isStudent
                        ? 'bg-sky-50 text-sky-600 border-sky-100'
                        : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                    } w-11 h-11 rounded-xl flex items-center justify-center font-black text-lg border-2 shrink-0`}
                  >
                    {student.name.charAt(0)}
                  </div>
                  <div>
                    <h3
                      className={`text-base font-extrabold text-slate-800 tracking-tight leading-tight transition-colors ${
                        isStudent ? 'group-hover:text-sky-600' : 'group-hover:text-indigo-600'
                      }`}
                    >
                      {student.name}
                    </h3>
                    {isStudent ? (
                      <p className="text-xs font-bold text-slate-400 mt-1 flex items-center gap-1">
                        <span>Mức phí:</span>
                        <span className="text-sky-600 font-extrabold">{formatVND(student.fee)}/buổi</span>
                      </p>
                    ) : (
                      <p className="text-xs font-bold text-slate-400 mt-1">Exam & Supplementary Client</p>
                    )}
                  </div>
                </div>

                {isStudent ? (
                  <div className="flex flex-col gap-1.5 flex-1 max-w-xs min-w-[180px]">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-400">Số buổi chưa thanh toán</span>
                      <span
                        className="session-tint px-2.5 py-0.5 rounded-lg font-extrabold border shadow-xs text-[11px]"
                        style={getDynamicSessionStyle(totalUnpaidSessions, cycle)}
                      >
                        {totalUnpaidSessions} / {cycle} buổi
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min((totalUnpaidSessions / cycle) * 100, 100)}%` }}
                        transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.2 }}
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          background:
                            totalUnpaidSessions >= cycle
                              ? 'linear-gradient(90deg, #38bdf8, #06b6d4, #2dd4bf)'
                              : `linear-gradient(90deg, hsl(${Math.floor(
                                  Math.min(totalUnpaidSessions / cycle, 1) * 220
                                )}, 85%, 55%), hsl(${Math.floor(
                                  Math.min(totalUnpaidSessions / cycle, 1) * 220 + 20
                                )}, 80%, 60%))`,
                          boxShadow:
                            totalUnpaidSessions >= cycle ? '0 0 10px rgba(56,189,248,0.4)' : 'none',
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-4 py-1.5 rounded-full text-xs font-extrabold border shadow-xs transition-all duration-300 ${
                        totalUnpaidSessions > 0
                          ? 'bg-orange-50 text-orange-700 border-orange-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full mr-2 ${
                          totalUnpaidSessions > 0 ? 'bg-orange-500 animate-pulse' : 'bg-emerald-500'
                        }`}
                      />
                      {totalUnpaidSessions} unpaid {totalUnpaidSessions === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                  <div className="flex flex-col gap-0.5 bg-emerald-50/60 border border-emerald-100 px-3.5 py-1.5 rounded-xl">
                    <span className="text-[9px] font-black text-emerald-600 uppercase tracking-wider font-mono">
                      POTENTIAL REVENUE
                    </span>
                    <span className="text-sm font-black text-emerald-700">{formatVND(potentialRevenue)}</span>
                  </div>

                  <div
                    className={`flex flex-col gap-0.5 px-3.5 py-1.5 rounded-xl border ${
                      totalOwed > 0
                        ? 'bg-rose-50/60 border-rose-100 text-rose-700'
                        : 'bg-slate-50 border-slate-200/60 text-slate-500'
                    }`}
                  >
                    <span
                      className={`text-[9px] font-black uppercase tracking-wider font-mono ${
                        totalOwed > 0 ? 'text-rose-600' : 'text-slate-400'
                      }`}
                    >
                      PENDING PAYMENT
                    </span>
                    <span className="text-sm font-black">{formatVND(totalOwed)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end lg:self-center flex-nowrap justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onUndoLastPayment(student.id);
                    }}
                    disabled={!hasPaidClasses}
                    title="Undo last payment"
                    className="h-10 w-10 text-slate-500 border-2 active:translate-y-[3px]"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (unpaidClasses.length === 0) return;
                      onOpenPrintBill(entry);
                    }}
                    disabled={unpaidClasses.length === 0}
                    title={
                      unpaidClasses.length === 0
                        ? isStudent
                          ? 'Không có buổi học chưa thanh toán để in bill'
                          : 'Không có buổi học/dịch vụ chưa thanh toán để in bill'
                        : isStudent
                        ? 'In phiếu chuyển khoản học phí'
                        : 'In phiếu chuyển khoản'
                    }
                    className="h-10 px-3.5 text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-extrabold disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <QrCode className="w-4 h-4 mr-1.5" />
                    In Bill
                  </Button>
                  <Button
                    type="button"
                    variant={unpaidClasses.length > 0 ? 'default' : 'secondary'}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (unpaidClasses.length === 0) return;
                      onMarkAsPaid(entry);
                    }}
                    disabled={unpaidClasses.length === 0}
                    className="h-10 px-4 text-xs font-black"
                  >
                    <CheckCircle className="w-4 h-4 mr-1.5" />
                    Mark as Paid
                  </Button>
                </div>
              </motion.div>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 bg-white/50 border border-slate-200/60 p-3 rounded-[16px]">
              <p className="text-sm font-medium text-slate-500">
                Hiển thị {(page - 1) * perPage + 1} - {Math.min(page * perPage, entries.length)} trong {entries.length}
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onPageChange((prev) => Math.max(1, prev - 1))}
                  disabled={page === 1}
                  className="h-8 w-8 p-0 rounded-lg"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                  if (p !== 1 && p !== totalPages && Math.abs(p - page) > 1) {
                    if (p === page - 2 || p === page + 2) {
                      return (
                        <span key={p} className="px-1 text-slate-400">
                          ...
                        </span>
                      );
                    }
                    return null;
                  }
                  return (
                    <Button
                      key={p}
                      variant={page === p ? 'default' : 'ghost'}
                      onClick={() => onPageChange(p)}
                      className={`h-8 w-8 p-0 rounded-lg text-sm font-bold transition-all ${
                        page === p
                          ? isStudent
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'bg-indigo-500 text-white shadow-sm'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </Button>
                  );
                })}

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onPageChange((prev) => Math.min(totalPages, prev + 1))}
                  disabled={page === totalPages}
                  className="h-8 w-8 p-0 rounded-lg"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
