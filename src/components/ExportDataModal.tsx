import { CURRENT_APP_VERSION } from '../appVersion';
import React, { useEffect, useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { FileSpreadsheet, Download, CheckCircle2, Users, BookOpen, Layers, Receipt, Wallet, DollarSign, Target, ShieldCheck, Sparkles, Clock } from 'lucide-react';
import { Student, ClassSession, StudentGroup, Transaction, FinanceHistoryRecord, SalarySlip, Goal } from '../types';
import { exportAccountDataToExcel } from '../utils/exportAccountToExcel';
import { loadAllClassesForExport, loadFinanceHistoryOnDemand, loadFinancialGoalsOnDemand, loadTransactionsOnDemand } from '../services/tutorDetailService';
import { triggerSuccessToast } from './ui/WaterDropletToast';
import confetti from 'canvas-confetti';

interface ExportDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: { email?: string | null; displayName?: string | null; uid?: string } | null;
  students: Student[];
  classes: ClassSession[];
  groups?: StudentGroup[];
  transactions?: Transaction[];
  financeHistory?: FinanceHistoryRecord[];
  salarySlips?: SalarySlip[];
  goals?: Goal[];
  initialBalance?: { cash: number; banking: number };
}

export function ExportDataModal({
  isOpen,
  onClose,
  user,
  students = [],
  classes = [],
  groups = [],
  transactions = [],
  financeHistory = [],
  salarySlips = [],
  goals = [],
  initialBalance = { cash: 0, banking: 0 }
}: ExportDataModalProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [fullClasses, setFullClasses] = useState<ClassSession[] | null>(null);

  useEffect(() => {
    if (!isOpen || !user?.uid) {
      setFullClasses(null);
      return;
    }
    let cancelled = false;
    loadAllClassesForExport(user.uid)
      .then((all) => {
        if (!cancelled) setFullClasses(all);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, user?.uid]);

  const effectiveClasses = fullClasses || classes;
  const unpaidCount = effectiveClasses.filter(c => !c.isPaid && !c.isSupplementary).length;
  const paidCount = effectiveClasses.filter(c => c.isPaid && !c.isSupplementary).length;

  const handleExport = async () => {
    setIsExporting(true);
    try {
      let exportClasses = fullClasses || classes;
      let exportTransactions = transactions;
      let exportHistory = financeHistory;
      let exportGoals = goals;

      if (user?.uid) {
        const [allCls, allTx, allHist, allGoals] = await Promise.all([
          fullClasses ? Promise.resolve(fullClasses) : loadAllClassesForExport(user.uid),
          transactions.length > 0 ? Promise.resolve(transactions) : loadTransactionsOnDemand(user.uid),
          financeHistory.length > 0 ? Promise.resolve(financeHistory) : loadFinanceHistoryOnDemand(user.uid),
          goals.length > 0 ? Promise.resolve(goals) : loadFinancialGoalsOnDemand(user.uid),
        ]);
        exportClasses = allCls;
        exportTransactions = allTx;
        exportHistory = allHist;
        exportGoals = allGoals;
      }

      exportAccountDataToExcel({
        user,
        students,
        classes: exportClasses,
        groups,
        transactions: exportTransactions,
        financeHistory: exportHistory,
        salarySlips,
        goals: exportGoals,
        initialBalance,
        appVersion: CURRENT_APP_VERSION
      });

      setIsExporting(false);
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 }
        });
      } catch (e) {}

      triggerSuccessToast('Đã xuất file Excel backup thành công!', {
        title: 'Xuất dữ liệu Excel',
        subText: `Đã sao lưu ${students.length} học viên & ${exportClasses.length} buổi học.`
      });
    } catch (err) {
      console.error('Error exporting excel:', err);
      setIsExporting(false);
    }
  };

  const statItems = [
    {
      icon: Users,
      color: 'bg-sky-50 text-sky-600 border-sky-100',
      label: 'Học viên & Khách hàng',
      count: students.length,
      unit: 'người'
    },
    {
      icon: BookOpen,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      label: 'Nhật ký buổi học',
      count: effectiveClasses.length,
      unit: `buổi (${unpaidCount} nợ, ${paidCount} thu)`
    },
    {
      icon: Layers,
      color: 'bg-amber-50 text-amber-600 border-amber-100',
      label: 'Nhóm học viên',
      count: groups.length,
      unit: 'nhóm'
    },
    {
      icon: Receipt,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      label: 'Lịch sử thu học phí',
      count: financeHistory.length,
      unit: 'đợt thu'
    },
    {
      icon: Wallet,
      color: 'bg-purple-50 text-purple-600 border-purple-100',
      label: 'Giao dịch sổ quỹ thu chi',
      count: transactions.length,
      unit: 'giao dịch'
    },
    {
      icon: DollarSign,
      color: 'bg-rose-50 text-rose-600 border-rose-100',
      label: 'Bảng lương gia sư',
      count: salarySlips.length,
      unit: 'phiếu'
    },
    {
      icon: Target,
      color: 'bg-teal-50 text-teal-600 border-teal-100',
      label: 'Mục tiêu tài chính',
      count: goals.length,
      unit: 'mục tiêu'
    }
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Xuất Toàn Bộ Dữ Liệu Tài Khoản (Excel)">
      <div className="space-y-5 p-1 select-none">
        {/* Header Hero */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-sky-500/10 border border-emerald-200/80 relative overflow-hidden">
          <div className="flex items-start gap-3.5 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
              <FileSpreadsheet className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h4 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Sao Lưu Dữ Liệu Toàn Diện
                </h4>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                  .XLSX MULTI-SHEET
                </span>
              </div>
              <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
                Xuất file Excel chuẩn hóa gồm 8-9 sheet riêng biệt chứa 100% hồ sơ học viên, toàn bộ nhật ký buổi học, công nợ, lịch sử thu học phí và sổ thu chi.
              </p>
              <div className="mt-2.5 flex items-center gap-3 text-[11px] font-semibold text-slate-500">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Tài khoản: <strong className="text-slate-700">{user?.email || 'TutorFlow'}</strong>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Bảo mật ngoại tuyến
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Data summary grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400">
              Dữ liệu sẽ được xuất vào file:
            </span>
            <span className="text-xs font-bold text-sky-700">
              {students.length + classes.length + groups.length + transactions.length + financeHistory.length} bản ghi
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
            {statItems.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={index}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${item.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-slate-700 font-bold truncate">{item.label}</span>
                  </div>
                  <span className="font-mono font-black text-slate-900 shrink-0 ml-2">
                    {item.count} <span className="text-[10px] font-medium text-slate-400">{item.unit}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Features highlight */}
        <div className="p-3 bg-sky-50/60 rounded-xl border border-sky-100 flex items-start gap-2.5 text-xs text-sky-900 font-medium leading-relaxed">
          <Sparkles className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <p>
            File xuất ra có thể mở mượt mà bằng <strong>Microsoft Excel</strong>, <strong>Google Sheets</strong>, Apple Numbers hoặc lưu trữ trên Google Drive / iCloud để backup phòng trường hợp khẩn cấp.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={isExporting}>
            Đóng
          </Button>
          <Button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2 shadow-sm shadow-emerald-600/30"
          >
            {isExporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Đang tạo file Excel...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>Tải File Excel Backup (.xlsx)</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
