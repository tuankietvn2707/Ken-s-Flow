import React, { useState, useMemo } from 'react';
import { SalarySlip } from '../types';
import { Plus, Pencil, Trash, Banknote, Calendar, CheckCircle2, CircleDashed, TrendingUp, TrendingDown, DollarSign, Calculator, Receipt, Building } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatVND, parseDateSafe } from '../types';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Modal } from './ui/Modal';
import { NumberTicker } from './ui/NumberTicker';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  salarySlips: SalarySlip[];
  addSalarySlip: (slip: SalarySlip) => void;
  updateSalarySlip: (slip: SalarySlip) => void;
  deleteSalarySlip: (id: string) => void;
}

export default function SalaryTracker({ salarySlips, addSalarySlip, updateSalarySlip, deleteSalarySlip }: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlip, setEditingSlip] = useState<SalarySlip | null>(null);

  // Form State
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [receivedDate, setReceivedDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [companyName, setCompanyName] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'banking' | 'cash'>('banking');
  const [status, setStatus] = useState<'received' | 'pending'>('received');
  
  const [baseSalary, setBaseSalary] = useState<string>('');
  const [allowances, setAllowances] = useState<{ label: string; amount: number }[]>([]);
  const [bonus, setBonus] = useState<string>('');
  const [bonusNote, setBonusNote] = useState<string>('');
  
  const [bhxh, setBhxh] = useState<string>('');
  const [bhyt, setBhyt] = useState<string>('');
  const [bhtn, setBhtn] = useState<string>('');
  const [incomeTax, setIncomeTax] = useState<string>('');
  const [otherDeductions, setOtherDeductions] = useState<{ label: string; amount: number }[]>([]);
  
  const [notes, setNotes] = useState<string>('');

  const parseComma = (val: string | number) => String(val).replace(/,/g, '').replace(/\D/g, '');
  const formatComma = (val: string | number) => {
    const numStr = parseComma(val);
    if (!numStr) return '';
    return Number(numStr).toLocaleString('en-US');
  };

  const resetForm = () => {
    const d = new Date();
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    setReceivedDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    setCompanyName('');
    setPaymentMethod('banking');
    setStatus('received');
    setBaseSalary('');
    setAllowances([]);
    setBonus('');
    setBonusNote('');
    setBhxh('');
    setBhyt('');
    setBhtn('');
    setIncomeTax('');
    setOtherDeductions([]);
    setNotes('');
    setEditingSlip(null);
  };

  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (slip: SalarySlip) => {
    setEditingSlip(slip);
    setMonth(slip.month);
    setReceivedDate(slip.receivedDate);
    setCompanyName(slip.companyName || '');
    setPaymentMethod(slip.paymentMethod);
    setStatus(slip.status);
    
    setBaseSalary(slip.baseSalary === 0 ? '' : formatComma(slip.baseSalary));
    setAllowances(slip.allowances || []);
    setBonus(slip.bonus === 0 ? '' : formatComma(slip.bonus));
    setBonusNote(slip.bonusNote || '');
    
    setBhxh(slip.bhxh === 0 ? '' : formatComma(slip.bhxh));
    setBhyt(slip.bhyt === 0 ? '' : formatComma(slip.bhyt));
    setBhtn(slip.bhtn === 0 ? '' : formatComma(slip.bhtn));
    setIncomeTax(slip.incomeTax === 0 ? '' : formatComma(slip.incomeTax));
    setOtherDeductions(slip.otherDeductions || []);
    setNotes(slip.notes || '');
    
    setIsModalOpen(true);
  };

  // Helper for dynamic lists
  const handleAddAllowance = () => setAllowances([...allowances, { label: '', amount: 0 }]);
  const handleUpdateAllowance = (index: number, field: 'label' | 'amount', value: string) => {
    const newItems = [...allowances];
    if (field === 'amount') {
      newItems[index] = { ...newItems[index], amount: Number(parseComma(value)) };
    } else {
      newItems[index] = { ...newItems[index], label: value };
    }
    setAllowances(newItems);
  };
  const handleRemoveAllowance = (index: number) => setAllowances(allowances.filter((_, i) => i !== index));

  const handleAddDeduction = () => setOtherDeductions([...otherDeductions, { label: '', amount: 0 }]);
  const handleUpdateDeduction = (index: number, field: 'label' | 'amount', value: string) => {
    const newItems = [...otherDeductions];
    if (field === 'amount') {
      newItems[index] = { ...newItems[index], amount: Number(parseComma(value)) };
    } else {
      newItems[index] = { ...newItems[index], label: value };
    }
    setOtherDeductions(newItems);
  };
  const handleRemoveDeduction = (index: number) => setOtherDeductions(otherDeductions.filter((_, i) => i !== index));

  const calculateNet = (slip: SalarySlip) => {
    const gross = slip.baseSalary + slip.bonus + (slip.allowances?.reduce((sum, a) => sum + a.amount, 0) || 0);
    const deducts = slip.bhxh + slip.bhyt + slip.bhtn + slip.incomeTax + (slip.otherDeductions?.reduce((sum, a) => sum + a.amount, 0) || 0);
    return gross - deducts;
  };

  // Auto calculate insurances if baseSalary changes, optional features could be added but user usually enters real numbers.
  // Here we just provide a function to auto-fill based on common rules if user clicks a button, or let them type.

  const autoFillInsurances = () => {
    const base = Number(parseComma(baseSalary)) || 0;
    if (base > 0) {
      setBhxh(formatComma(base * 0.08));
      setBhyt(formatComma(base * 0.015));
      setBhtn(formatComma(base * 0.01));
    }
  };

  const previewGross = (Number(parseComma(baseSalary)) || 0) + (Number(parseComma(bonus)) || 0) + allowances.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const previewDeductions = (Number(parseComma(bhxh)) || 0) + (Number(parseComma(bhyt)) || 0) + (Number(parseComma(bhtn)) || 0) + (Number(parseComma(incomeTax)) || 0) + otherDeductions.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const previewNet = previewGross - previewDeductions;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!month || !receivedDate) return;

    const slip: SalarySlip = {
      id: editingSlip ? editingSlip.id : Date.now().toString(),
      month,
      receivedDate,
      companyName,
      paymentMethod,
      status,
      baseSalary: Number(parseComma(baseSalary)) || 0,
      allowances: allowances.filter(a => a.label.trim() && a.amount > 0),
      bonus: Number(parseComma(bonus)) || 0,
      bonusNote,
      bhxh: Number(parseComma(bhxh)) || 0,
      bhyt: Number(parseComma(bhyt)) || 0,
      bhtn: Number(parseComma(bhtn)) || 0,
      incomeTax: Number(parseComma(incomeTax)) || 0,
      otherDeductions: otherDeductions.filter(a => a.label.trim() && a.amount > 0),
      notes
    };

    if (editingSlip) {
      updateSalarySlip(slip);
    } else {
      addSalarySlip(slip);
    }
    setIsModalOpen(false);
  };

  // Stats Logic
  const sortedSlips = useMemo(() => {
    return [...salarySlips].sort((a, b) => b.month.localeCompare(a.month)); // newest first
  }, [salarySlips]);

  const latestSlip = sortedSlips[0];
  const latestNet = latestSlip ? calculateNet(latestSlip) : 0;

  const last6MonthsSlips = sortedSlips.slice(0, 6);
  const averageNet = last6MonthsSlips.length > 0
    ? last6MonthsSlips.reduce((sum, slip) => sum + calculateNet(slip), 0) / last6MonthsSlips.length
    : 0;

  const currentYearStr = new Date().getFullYear().toString();
  const currentYearTax = salarySlips
    .filter(s => s.month.startsWith(currentYearStr))
    .reduce((sum, slip) => sum + slip.incomeTax, 0);

  // Chart Logic (last 12 months)
  const chartData = useMemo(() => {
    const slips12 = sortedSlips.slice(0, 12).reverse(); // oldest first for chart
    return slips12.map(slip => ({
      name: slip.month,
      net: calculateNet(slip),
      gross: slip.baseSalary + slip.bonus + (slip.allowances?.reduce((sum, a) => sum + a.amount, 0) || 0)
    }));
  }, [sortedSlips]);

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex flex-col gap-1 items-start">
          <h1 className="text-3xl sm:text-4xl font-extrabold animate-rainbow-text tracking-tight drop-shadow-sm pb-1">Salary Management</h1>
          <p className="text-slate-600 font-medium text-lg">Track fixed income and deductions</p>
        </div>
        <Button onClick={openAddModal} className="flex items-center gap-2 whitespace-nowrap shadow-md">
          <Plus className="w-5 h-5" />
          Add Salary Slip
        </Button>
      </div>

      {/* Stats Cards - Sync with Dashboard bento grid style */}
      <motion.div 
        initial="hidden" animate="visible"
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {/* Card 1: Latest Net Income */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
          whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
          whileTap={{ scale: 0.985 }}
          className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(56,189,248,0.15)] overflow-hidden rounded-[28px] group relative p-6 flex flex-col justify-between min-h-[160px] transition-all"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-sky-200/40 to-sky-100/10 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-sky-400 to-sky-50 p-3 rounded-2xl shadow-md text-white group-hover:rotate-6 transition-transform duration-300">
                <Banknote className="h-5 w-5" />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Latest Net Income</span>
                <span className="text-xs font-semibold text-slate-500 mt-0.5">Thu nhập ròng gần nhất</span>
              </div>
            </div>
            <div className="mt-6 flex items-baseline justify-between">
              {latestSlip ? (
                <span className="text-xs text-sky-600/80 font-bold bg-sky-50 px-2.5 py-1 rounded-lg flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Tháng {latestSlip.month}
                </span>
              ) : (
                <span className="text-xs text-sky-600/80 font-bold bg-sky-50 px-2.5 py-1 rounded-lg">Chưa có dữ liệu</span>
              )}
              <span className="text-2xl font-display font-black text-slate-800 tracking-tight">
                <NumberTicker value={latestNet} isCurrency={true} />
              </span>
            </div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
        </motion.div>

        {/* Card 2: 6-Month Average */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
          whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
          whileTap={{ scale: 0.985 }}
          className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(16,185,129,0.15)] overflow-hidden rounded-[28px] group relative p-6 flex flex-col justify-between min-h-[160px] transition-all"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-200/40 to-emerald-100/10 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-emerald-400 to-emerald-50 p-3 rounded-2xl shadow-md text-white group-hover:rotate-6 transition-transform duration-300">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">6-Month Average</span>
                <span className="text-xs font-semibold text-slate-500 mt-0.5">Trung bình 6 tháng</span>
              </div>
            </div>
            <div className="mt-6 flex items-baseline justify-between">
              <span className="text-xs text-emerald-600/80 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg">Định kỳ</span>
              <span className="text-2xl font-display font-black text-slate-800 tracking-tight">
                <NumberTicker value={averageNet} isCurrency={true} />
              </span>
            </div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
        </motion.div>

        {/* Card 3: Personal Income Tax */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
          whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
          whileTap={{ scale: 0.985 }}
          className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(244,63,94,0.15)] overflow-hidden rounded-[28px] group relative p-6 flex flex-col justify-between min-h-[160px] transition-all"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-rose-200/40 to-rose-100/10 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-rose-400 to-rose-50 p-3 rounded-2xl shadow-md text-white group-hover:rotate-6 transition-transform duration-300">
                <Receipt className="h-5 w-5" />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Personal Income Tax</span>
                <span className="text-xs font-semibold text-slate-500 mt-0.5">Thuế TNCN năm {currentYearStr}</span>
              </div>
            </div>
            <div className="mt-6 flex items-baseline justify-between">
              <span className="text-xs text-rose-600/80 font-bold bg-rose-50 px-2.5 py-1 rounded-lg">Tổng lũy kế</span>
              <span className="text-2xl font-display font-black text-slate-800 tracking-tight">
                <NumberTicker value={currentYearTax} isCurrency={true} />
              </span>
            </div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
        </motion.div>
      </motion.div>

      {chartData.length > 0 && (
        <div className="bg-white/90  border border-white/80 shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-6 md:p-8 rounded-[24px]">
          <h2 className="text-xl font-extrabold text-sky-950 mb-6 tracking-tight">Net Income Trend (12 Months)</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`} tick={{ fontSize: 12, fill: '#64748b' }} dx={-10} />
                <Tooltip 
                  formatter={(value: number) => formatVND(value)}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                />
                <Area type="monotone" dataKey="net" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorNet)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Slip List */}
      <div className="space-y-6">
        <h2 className="text-2xl font-extrabold text-sky-950 tracking-tight">Salary History</h2>
        {sortedSlips.length === 0 ? (
          <div className="bg-white/90  border border-white/80 shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-12 rounded-[24px] text-center flex flex-col items-center">
            <div className="p-5 bg-sky-50 rounded-full mb-4 group-hover:scale-110 transition-transform">
              <Banknote className="w-12 h-12 text-sky-300" />
            </div>
            <p className="text-lg font-bold text-slate-600 tracking-tight">No salary data.</p>
            <p className="text-sm font-medium text-slate-500 mt-2">Click "Add Salary Slip" to start tracking your income.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnimatePresence>
              {sortedSlips.map((slip) => {
                const gross = slip.baseSalary + slip.bonus + (slip.allowances?.reduce((sum, a) => sum + a.amount, 0) || 0);
                const deducts = slip.bhxh + slip.bhyt + slip.bhtn + slip.incomeTax + (slip.otherDeductions?.reduce((sum, a) => sum + a.amount, 0) || 0);
                const net = gross - deducts;
                
                return (
                  <motion.div key={slip.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white/90  p-6 md:p-8 rounded-[24px] border border-white/60 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_40px_rgb(14,165,233,0.08)] transition-all duration-300 flex flex-col relative group overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-sky-100/50 rounded-full  -mr-10 -mt-10 opacity-50 group-hover:bg-sky-200/50 transition-colors pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-100/50 rounded-full  -ml-10 -mb-10 opacity-50 group-hover:bg-indigo-200/50 transition-colors pointer-events-none"></div>
                    
                    <div className="flex justify-between items-start mb-6 relative z-10 border-b border-slate-100 pb-5">
                      <div>
                        {slip.companyName && (
                          <div className="flex items-center gap-1.5 text-sm font-bold text-indigo-600 mb-2">
                             <Building className="w-4 h-4" />
                             {slip.companyName}
                          </div>
                        )}
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="text-2xl font-extrabold text-slate-800 tracking-tight">Month {slip.month}</h3>
                          {slip.status === 'received' ? (
                            <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-200 shadow-sm">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Received
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-1 rounded-full border border-amber-200 shadow-sm">
                              <CircleDashed className="w-3.5 h-3.5" /> Pending
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-500 flex items-center gap-2 mt-2">
                          <Calendar className="w-4 h-4" />
                          Date: {parseDateSafe(slip.receivedDate).toLocaleDateString('vi-VN')}
                          <span className="text-slate-300">|</span>
                          {slip.paymentMethod === 'banking' ? 'Banking' : 'Cash'}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEditModal(slip)} className="p-2 bg-slate-50 text-slate-600 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors shadow-sm">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => {
                          if (window.confirm('Are you sure you want to delete this slip?')) deleteSalarySlip(slip.id);
                        }} className="p-2 bg-slate-50 text-slate-600 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-colors shadow-sm">
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-2 text-sm text-slate-600 relative z-10 flex-1">
                      <div className="space-y-3 p-4 bg-emerald-50/40 rounded-2xl border border-emerald-100/50 hover:border-emerald-200/60 transition-colors shadow-sm">
                        <p className="font-bold text-emerald-700 border-b border-emerald-100/60 pb-2 mb-3 tracking-tight uppercase text-xs flex items-center gap-1.5">
                           <Plus className="w-3.5 h-3.5" /> Incomes
                        </p>
                        <div className="flex justify-between items-center bg-white/80 backdrop-blur-xl px-3 py-2 rounded-lg"><span>Base Salary:</span> <span className="font-bold text-emerald-800">{formatVND(slip.baseSalary)}</span></div>
                        {slip.allowances?.map((a, i) => (
                           <div key={i} className="flex justify-between items-center px-3 py-1"><span>{a.label}:</span> <span className="font-semibold text-emerald-800">{formatVND(a.amount)}</span></div>
                        ))}
                        {slip.bonus > 0 && (
                          <div className="flex justify-between items-center px-3 py-1 mt-1 border-t border-emerald-100/50 pt-2">
                            <span title={slip.bonusNote} className="truncate max-w-[120px]">Bonus {slip.bonusNote ? `(${slip.bonusNote})` : ''}:</span> 
                            <span className="font-bold text-emerald-800">+{formatVND(slip.bonus)}</span>
                          </div>
                        )}
                      </div>
                      <div className="space-y-3 p-4 bg-rose-50/40 rounded-2xl border border-rose-100/50 hover:border-rose-200/60 transition-colors shadow-sm">
                         <p className="font-bold text-rose-700 border-b border-rose-100/60 pb-2 mb-3 tracking-tight uppercase text-xs flex items-center gap-1.5">
                            <DollarSign className="w-3.5 h-3.5" /> Deductions
                         </p>
                        {slip.bhxh > 0 && <div className="flex justify-between items-center px-3 py-1"><span>Social Ins (8%):</span> <span className="font-semibold text-rose-800">-{formatVND(slip.bhxh)}</span></div>}
                        {slip.bhyt > 0 && <div className="flex justify-between items-center px-3 py-1"><span>Health Ins (1.5%):</span> <span className="font-semibold text-rose-800">-{formatVND(slip.bhyt)}</span></div>}
                        {slip.bhtn > 0 && <div className="flex justify-between items-center px-3 py-1"><span>Unemployment (1%):</span> <span className="font-semibold text-rose-800">-{formatVND(slip.bhtn)}</span></div>}
                        {slip.incomeTax > 0 && <div className="flex justify-between items-center bg-white/80 backdrop-blur-xl px-3 py-2 rounded-lg mt-1"><span>Income Tax:</span> <span className="font-bold text-rose-800">-{formatVND(slip.incomeTax)}</span></div>}
                        {slip.otherDeductions?.map((d, i) => (
                           <div key={i} className="flex justify-between items-center px-3 py-1"><span className="truncate max-w-[100px]">{d.label}:</span> <span className="font-semibold text-rose-800">-{formatVND(d.amount)}</span></div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 pt-5 flex items-center justify-between border-t border-slate-100 relative z-10 rounded-b-2xl bg-gradient-to-r from-sky-50 to-indigo-50/30 -mx-6 md:-mx-8 -mb-6 md:-mb-8 px-6 md:px-8 pb-6 md:pb-8">
                      <span className="text-slate-600 font-bold uppercase tracking-wider text-xs">Net Pay</span>
                      <span className="text-3xl font-extrabold text-indigo-600 drop-shadow-sm">{formatVND(net)}</span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingSlip ? 'Update Salary Slip' : 'Add Salary Slip'} maxWidth="3xl">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-slate-800 font-bold uppercase tracking-wider text-sm mb-2">
                <Calendar className="w-5 h-5 text-indigo-500 bg-indigo-50 p-1 rounded-lg" /> BASIC INFO
             </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 bg-slate-50/80 p-5 rounded-2xl border border-slate-200/60 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-100/40 rounded-full  -mr-10 -mt-10 pointer-events-none"></div>
                
                <div className="relative z-10">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-slate-400" /> Salary Month</label>
                  <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} required className="bg-white" />
                </div>
                <div className="relative z-10">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"><Building className="w-3.5 h-3.5 text-slate-400" /> Company Name (Optional)</label>
                  <Input type="text" placeholder="Company Name..." value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="bg-white" />
                </div>
                <div className="relative z-10">
                   <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-slate-400" /> Received Date</label>
                  <Input type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} required className="bg-white" />
                </div>
                <div className="relative z-10">
                   <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-slate-400" /> Status</label>
                   <select 
                      className="w-full h-11 px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 bg-white shadow-sm transition-all text-sm font-medium outline-none text-slate-700 appearance-none"
                      value={status} onChange={(e) => setStatus(e.target.value as 'received' | 'pending')}
                   >
                      <option value="received">Received</option>
                      <option value="pending">Pending</option>
                   </select>
                </div>
                 <div className="sm:col-span-2 relative z-10">
                   <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"><Banknote className="w-3.5 h-3.5 text-slate-400" /> Method</label>
                   <select 
                      className="w-full h-11 px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 bg-white shadow-sm transition-all text-sm font-medium outline-none text-slate-700 appearance-none"
                      value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'banking' | 'cash')}
                   >
                      <option value="banking">Banking</option>
                      <option value="cash">Cash</option>
                   </select>
                </div>
              </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 font-bold uppercase tracking-wider text-sm mb-2">
                <Plus className="w-6 h-6 bg-emerald-100 text-emerald-600 p-1 rounded-lg" /> INCOMES
              </div>
              
              <div className="bg-emerald-50/40 p-5 rounded-2xl border border-emerald-100/60 shadow-sm space-y-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-200/20 rounded-full  -mr-10 -mt-10 pointer-events-none"></div>
                <div className="relative z-10">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Base Salary (Gross)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 font-extrabold">đ</span>
                    <Input type="text" className="pl-10 text-emerald-900 font-bold bg-white border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500/20 shadow-sm" value={baseSalary} onChange={(e) => setBaseSalary(formatComma(e.target.value))} placeholder="e.g. 20,000,000" />
                  </div>
                </div>

                <div className="space-y-3 relative z-10">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex justify-between items-center">
                    Allowances
                    <button type="button" onClick={handleAddAllowance} className="text-xs text-sky-600 font-bold bg-white border border-sky-200 shadow-sm px-2.5 py-1.5 rounded-lg hover:bg-sky-50 transition-colors flex items-center gap-1"><Plus className="w-3.5 h-3.5"/> Add Allowance</button>
                  </label>
                  {allowances.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                       <Input placeholder="Allowance name..." value={item.label} onChange={(e) => handleUpdateAllowance(index, 'label', e.target.value)} className="flex-1 text-sm bg-white" />
                       <Input type="text" placeholder="Amount" value={item.amount === 0 ? '' : formatComma(item.amount)} onChange={(e) => handleUpdateAllowance(index, 'amount', e.target.value)} className="w-1/3 text-sm bg-white" />
                       <button type="button" onClick={() => handleRemoveAllowance(index)} className="p-2.5 bg-white text-rose-500 hover:bg-rose-50 hover:text-rose-600 border border-rose-100 rounded-xl transition-colors shadow-sm"><Trash className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>

                <div className="pt-5 border-t border-emerald-100 relative z-10">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Bonus (if any)</label>
                  <div className="flex gap-2">
                     <Input type="text" placeholder="Amount" className="w-1/3 bg-white" value={bonus} onChange={(e) => setBonus(formatComma(e.target.value))} />
                     <Input placeholder="Bonus note..." className="flex-1 bg-white" value={bonusNote} onChange={(e) => setBonusNote(e.target.value)} />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
               <div className="flex items-center justify-between font-bold uppercase tracking-wider text-sm mb-2">
                <div className="flex items-center gap-2 text-rose-700"><DollarSign className="w-6 h-6 bg-rose-100 text-rose-600 p-1.5 rounded-lg" /> DEDUCTIONS</div>
                <button type="button" onClick={autoFillInsurances} title="Auto calc Social (8%), Health (1.5%), Unemployment (1%)" className="text-xs bg-rose-50 border border-rose-200 shadow-sm text-rose-600 px-2.5 py-1.5 rounded-lg hover:bg-rose-100 font-bold flex items-center gap-1.5 transition-colors"><Calculator className="w-3.5 h-3.5"/> Auto Calc Insurances</button>
              </div>

             <div className="bg-rose-50/40 p-5 rounded-2xl border border-rose-100/60 shadow-sm space-y-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-rose-200/20 rounded-full  -mr-10 -mt-10 pointer-events-none"></div>
                <div className="grid grid-cols-3 gap-3 relative z-10">
                  <div>
                     <label className="block text-xs font-semibold text-slate-600 mb-1.5">Social Ins (8%)</label>
                     <Input type="text" className="h-11 text-sm bg-white" value={bhxh} onChange={(e) => setBhxh(formatComma(e.target.value))} />
                  </div>
                  <div>
                     <label className="block text-xs font-semibold text-slate-600 mb-1.5">Health Ins (1.5%)</label>
                     <Input type="text" className="h-11 text-sm bg-white" value={bhyt} onChange={(e) => setBhyt(formatComma(e.target.value))} />
                  </div>
                  <div>
                     <label className="block text-xs font-semibold text-slate-600 mb-1.5">Unemployment (1%)</label>
                     <Input type="text" className="h-11 text-sm bg-white" value={bhtn} onChange={(e) => setBhtn(formatComma(e.target.value))} />
                  </div>
                </div>

                 <div className="relative z-10">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Income Tax</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-rose-400 font-extrabold">đ</span>
                    <Input type="text" className="pl-10 text-rose-900 font-bold bg-white border-rose-200 focus:border-rose-500 focus:ring-rose-500/20 shadow-sm" value={incomeTax} onChange={(e) => setIncomeTax(formatComma(e.target.value))} />
                  </div>
                </div>

                 <div className="space-y-3 pt-5 border-t border-rose-100 relative z-10">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex justify-between items-center">
                    Other Deductions
                    <button type="button" onClick={handleAddDeduction} className="text-xs text-sky-600 font-bold bg-white border border-sky-200 shadow-sm px-2.5 py-1.5 rounded-lg hover:bg-sky-50 transition-colors flex items-center gap-1"><Plus className="w-3.5 h-3.5"/> Add Deduction</button>
                  </label>
                  {otherDeductions.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                       <Input placeholder="Deduction reason..." value={item.label} onChange={(e) => handleUpdateDeduction(index, 'label', e.target.value)} className="flex-1 text-sm bg-white" />
                       <Input type="text" placeholder="Amount" value={item.amount === 0 ? '' : formatComma(item.amount)} onChange={(e) => handleUpdateDeduction(index, 'amount', e.target.value)} className="w-1/3 text-sm bg-white" />
                       <button type="button" onClick={() => handleRemoveDeduction(index)} className="p-2.5 bg-white text-rose-500 hover:bg-rose-50 hover:text-rose-600 border border-rose-100 shadow-sm rounded-xl transition-colors"><Trash className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
             </div>
            </div>
          </div>
          
          <div className="relative overflow-hidden rounded-2xl shadow-lg border border-sky-500/20">
             <div className="absolute inset-0 bg-gradient-to-r from-sky-600 via-indigo-600 to-purple-600"></div>
             <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full  pointer-events-none"></div>
             <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full  pointer-events-none"></div>
             
             <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-6">
               <div>
                  <p className="text-sky-100 font-bold uppercase tracking-widest mb-2 text-sm flex items-center gap-2"><Banknote className="w-5 h-5"/> Net Projections</p>
                  <div className="flex items-center gap-3">
                     <span className="text-sm font-semibold text-emerald-200 bg-emerald-900/30 px-3 py-1 rounded-full border border-emerald-400/20" title="Total Gross">+{formatVND(previewGross)}</span>
                     <span className="text-white/40 font-light">-</span>
                     <span className="text-sm font-semibold text-rose-200 bg-rose-900/30 px-3 py-1 rounded-full border border-rose-400/20" title="Total Deductions">-{formatVND(previewDeductions)}</span>
                  </div>
               </div>
               <p className="text-4xl md:text-5xl font-extrabold text-white tracking-tight drop-shadow-md">{formatVND(previewNet)}</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="px-6">Cancel</Button>
            <Button type="submit" className="px-8 bg-sky-600 hover:bg-sky-700 shadow-lg shadow-sky-500/30">Save Slip</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
