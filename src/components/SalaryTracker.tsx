import React, { useState, useMemo } from 'react';
import { SalarySlip } from '../types';
import { Plus, Pencil, Trash, Banknote, Calendar, CheckCircle2, CircleDashed, TrendingUp, TrendingDown, DollarSign, Calculator, Receipt, Building, PartyPopper } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatVND, parseDateSafe } from '../types';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Modal } from './ui/Modal';
import { NumberTicker } from './ui/NumberTicker';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { PaydayCountdown } from './PaydayCountdown';
import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';
import TetTabRibbon from './dashboard/TetTabRibbon';
import { TetBentoDecor, TetIconBlossomBadge, TetPanelGardenAccent } from './dashboard/TetBentoDecor';
import { ThemeSettings } from './ThemeSettingsModal';

interface SalaryTrackerProps {
  salarySlips: SalarySlip[];
  addSalarySlip: (slip: SalarySlip) => void;
  updateSalarySlip: (slip: SalarySlip) => void;
  deleteSalarySlip: (id: string) => void;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
}

const SalaryTracker: React.FC<SalaryTrackerProps> = ({ salarySlips, addSalarySlip, updateSalarySlip, deleteSalarySlip, themeSettings, setThemeSettings, onOpenThemeSettings }: SalaryTrackerProps) => {
  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');
  const isNationalDayActive = themeSettings
    ? themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled
    : false;
  const isTetActive = themeSettings?.activeThemeId === 'tet';
  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;

  const handleSubStyleChange = (newStyle: NationalDaySubStyle) => {
    if (setThemeSettings) {
      setThemeSettings(prev => {
        const updated = { ...prev, subStyle: newStyle };
        localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
        return updated;
      });
    } else {
      setLocalSubStyle(newStyle);
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlip, setEditingSlip] = useState<SalarySlip | null>(null);
  const [slipToDelete, setSlipToDelete] = useState<SalarySlip | null>(null);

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
    const totalAllowances = allowances.reduce((acc, curr) => acc + (Number(parseComma(String(curr.amount))) || 0), 0);
    const totalIncomeForInsurance = base + totalAllowances;
    
    if (totalIncomeForInsurance > 0) {
      setBhxh(formatComma(totalIncomeForInsurance * 0.08));
      setBhyt(formatComma(totalIncomeForInsurance * 0.015));
      setBhtn(formatComma(totalIncomeForInsurance * 0.01));
    }
  };

  const previewGross = (Number(parseComma(baseSalary)) || 0) + (Number(parseComma(bonus)) || 0) + allowances.reduce((acc, curr) => acc + (Number(parseComma(String(curr.amount))) || 0), 0);
  const previewDeductions = (Number(parseComma(bhxh)) || 0) + (Number(parseComma(bhyt)) || 0) + (Number(parseComma(bhtn)) || 0) + (Number(parseComma(incomeTax)) || 0) + otherDeductions.reduce((acc, curr) => acc + (Number(parseComma(String(curr.amount))) || 0), 0);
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
    <div className={`space-y-8 pb-10 relative z-0 px-1 sm:px-2 pt-1 ${isTetActive ? 'tet-tab-page' : ''}`}>
      {/* Background Ambient Glows depending on theme */}
      {!isNationalDayActive && !isTetActive && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-sky-400/15 via-indigo-400/10 to-transparent rounded-full pointer-events-none -z-10 blur-3xl"></div>
      )}

      {/* 2/9 National Day Theme Header Banner */}
      {isNationalDayActive && (
        <NationalDayThemeBanner 
          subStyle={currentSubStyle}
          onChangeSubStyle={handleSubStyleChange}
          onOpenThemeSettings={onOpenThemeSettings}
        />
      )}

      <PaydayCountdown isNationalDayTheme={isNationalDayActive} isTetTheme={isTetActive} subStyle={currentSubStyle} />
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex flex-col gap-1 items-start">
          {isTetActive && (
            <TetTabRibbon
              label="Tết Đinh Mùi 2027 · Quản Lý Lương"
              onOpenThemeSettings={onOpenThemeSettings}
            />
          )}
          <h1
            className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${
              isNationalDayActive
                ? 'text-[#ffff00] font-black drop-shadow-md'
                : isTetActive
                ? 'tet-tab-heading'
                : 'animate-rainbow-text text-3d-premium'
            }`}
          >
            {isTetActive ? (
              <>
                <span>Salary Management</span>
                <img src="/don-loc/xuan/mai-vang.svg" alt="" aria-hidden="true" />
              </>
            ) : (
              'Salary Management'
            )}
          </h1>
          <p
            className={`font-medium text-lg ${
              isNationalDayActive
                ? 'text-white/90 drop-shadow-sm'
                : isTetActive
                ? 'text-[#785b46]'
                : 'text-slate-600'
            }`}
          >
            Track fixed income and deductions
          </p>
        </div>
        <Button 
          onClick={openAddModal} 
          className={`flex items-center gap-2 whitespace-nowrap font-black h-12 px-6 rounded-2xl ${
            isNationalDayActive
              ? 'text-[#ffff00] bg-[#da251d] hover:bg-[#eb2d25] hover:border-[#ffff00] hover:shadow-[0_0_15px_rgba(255,255,0,0.6)] border-2 border-[#b01e18] border-b-[6px] border-b-[#8a1713] shadow-[#da251d]/20'
              : isTetActive
              ? 'text-[#fff7dc] bg-gradient-to-b from-[#c32b19] to-[#a11d14] hover:from-[#d43522] hover:to-[#b32218] border-2 border-[#e7ae5e] border-b-[6px] border-b-[#7c160e] shadow-[#aa291c]/20'
              : 'text-white bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-[6px] border-b-emerald-700 shadow-[0_4px_12px_rgba(16,185,129,0.15)]'
          } active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0`}
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Salary Slip</span>
        </Button>
      </div>

      {/* Stats Cards - Sync with Dashboard bento grid style */}
      <div
        className={
          isTetActive
            ? 'rounded-[28px] border border-[#e7c488]/80 bg-gradient-to-b from-[#fffbf0]/85 to-[#fff5dd]/70 p-2.5 sm:p-3.5 shadow-[0_8px_28px_rgba(153,41,19,0.06)]'
            : ''
        }
      >
        <motion.div 
          initial="hidden" animate="visible"
          variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
          className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-6"
        >
          {/* Card 1: Latest Net Income */}
          <motion.div 
            variants={{ hidden: { opacity: 0, y: 20, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
            whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
            className={`bg-white border-2 ${
              isTetActive
                ? 'tet-kpi tet-kpi-jade'
                : isNationalDayActive
                ? 'border-red-200 border-b-[6px] sm:border-b-[8px] border-b-[#da251d] hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]'
                : 'border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]'
            } shadow-[0_4px_12px_rgba(0,0,0,0.02)] transition-shadow transition-colors duration-300 overflow-hidden rounded-[20px] sm:rounded-[24px] group relative p-4 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[160px] cursor-pointer`}
          >
            {isTetActive && <TetBentoDecor variant="garden-swallow" />}
            <div className={`absolute inset-0 bg-gradient-to-r from-transparent ${isTetActive ? 'via-[#ffe8a3]/35' : 'via-white/40'} to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20`}></div>
            <div className={`absolute top-0 right-0 w-32 h-32 ${isTetActive ? 'bg-gradient-to-br from-[#b6dec9]/40 to-transparent' : isNationalDayActive ? 'bg-gradient-to-br from-red-200/50 to-amber-100/10' : 'bg-gradient-to-br from-sky-200/50 to-sky-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

            <div className="bg-noise rounded-[20px] sm:rounded-[24px]"></div>
            <div className="relative z-10 flex flex-col h-full justify-between w-full">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl ${
                  isTetActive
                    ? 'bg-gradient-to-br from-[#146554] to-[#0f4d40] text-[#fff4cf] border-2 border-[#8fd3b3]/60'
                    : isNationalDayActive
                    ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-2 border-[#ffc107]/40 group-hover:shadow-red-500/30'
                    : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-2 border-sky-300/40 group-hover:shadow-sky-500/30'
                } group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0 relative`}>
                  {isTetActive && <TetIconBlossomBadge variant="mai" className="w-4 h-4 sm:w-5 sm:h-5" />}
                  <Banknote className="h-4.5 w-4.5 sm:h-5 sm:w-5 stroke-[2.5]" />
                </div>
                <div className="flex flex-col text-left">
                  <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${isTetActive ? 'text-[#146554]' : isNationalDayActive ? 'text-slate-500 group-hover:text-[#da251d]' : 'text-slate-500 group-hover:text-sky-700'}`}>Latest Net Income</span>
                  <span className={`text-[12px] sm:text-[13px] font-semibold ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-400 group-hover:text-slate-500'} mt-0.5 transition-colors`}>Thu nhập ròng gần nhất</span>
                </div>
              </div>
              <div className="mt-3 sm:mt-6 flex flex-row sm:flex-col items-center sm:items-start justify-between gap-2">

                {latestSlip ? (
                  <span className={`text-xs font-extrabold px-2.5 py-1 rounded-xl flex items-center gap-1 border-2 transition-all duration-300 ${isTetActive ? 'text-[#146554] bg-[#e1f4e7] border-[#b6dec9]' : isNationalDayActive ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100 group-hover:scale-105 border-red-200' : 'text-sky-700 bg-sky-50 group-hover:bg-sky-100/90 group-hover:scale-105 border-sky-100'}`}>
                    <Calendar className="w-3 h-3" /> Tháng {latestSlip.month}
                  </span>
                ) : (
                  <span className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border-2 transition-all duration-300 ${isTetActive ? 'text-[#146554] bg-[#e1f4e7] border-[#b6dec9]' : isNationalDayActive ? 'text-[#da251d] bg-red-50 border-red-200' : 'text-sky-700 bg-sky-50 border-sky-100'}`}>Chưa có dữ liệu</span>
                )}
                <div className="sm:w-full flex justify-end">
                  <span className={`text-2xl sm:text-4xl lg:text-4xl font-mono font-black tracking-tight transition-colors duration-300 ${isTetActive ? 'text-[#146554]' : isNationalDayActive ? 'text-slate-800 group-hover:text-[#da251d]' : 'text-slate-800 group-hover:text-sky-600'}`}>
                    <NumberTicker value={latestNet} isCurrency={true} />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Card 2: 6-Month Average */}
          <motion.div 
            variants={{ hidden: { opacity: 0, y: 20, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
            whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
            className={`bg-white border-2 ${
              isTetActive
                ? 'tet-kpi tet-kpi-gold'
                : isNationalDayActive
                ? 'border-amber-200 border-b-[6px] sm:border-b-[8px] border-b-[#ffc107] hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]'
                : 'border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]'
            } shadow-[0_4px_12px_rgba(0,0,0,0.02)] transition-shadow transition-colors duration-300 overflow-hidden rounded-[20px] sm:rounded-[24px] group relative p-4 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[160px] cursor-pointer`}
          >
            {isTetActive && <TetBentoDecor variant="mai-bird" />}
            <div className={`absolute inset-0 bg-gradient-to-r from-transparent ${isTetActive ? 'via-[#ffe8a3]/35' : 'via-white/40'} to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20`}></div>
            <div className={`absolute top-0 right-0 w-32 h-32 ${isTetActive ? 'bg-gradient-to-br from-[#f4d48b]/45 to-transparent' : isNationalDayActive ? 'bg-gradient-to-br from-amber-200/50 to-yellow-100/10' : 'bg-gradient-to-br from-emerald-200/50 to-emerald-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

            <div className="bg-noise rounded-[20px] sm:rounded-[24px]"></div>
            <div className="relative z-10 flex flex-col h-full justify-between w-full">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl ${
                  isTetActive
                    ? 'bg-gradient-to-br from-[#c97e1b] to-[#9b510b] text-[#fff8dc] border-2 border-[#f4d48b]/70'
                    : isNationalDayActive
                    ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-2 border-amber-200/40 group-hover:shadow-amber-500/30'
                    : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-2 border-emerald-300/40 group-hover:shadow-emerald-500/30'
                } group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0 relative`}>
                  {isTetActive && <TetIconBlossomBadge variant="dao" className="w-4 h-4 sm:w-5 sm:h-5" />}
                  <TrendingUp className="h-4.5 w-4.5 sm:h-5 sm:w-5 stroke-[2.5]" />
                </div>
                <div className="flex flex-col text-left">
                  <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${isTetActive ? 'text-[#97500e]' : isNationalDayActive ? 'text-slate-500 group-hover:text-amber-800' : 'text-slate-500 group-hover:text-emerald-700'}`}>6-Month Average</span>
                  <span className={`text-[12px] sm:text-[13px] font-semibold ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-400 group-hover:text-slate-500'} mt-0.5 transition-colors`}>Trung bình 6 tháng</span>
                </div>
              </div>
              <div className="mt-3 sm:mt-6 flex flex-row sm:flex-col items-center sm:items-start justify-between gap-2">

                <span className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border-2 transition-all duration-300 ${isTetActive ? 'text-[#97500e] bg-[#fff0c4] border-[#f4d48b]' : isNationalDayActive ? 'text-amber-900 bg-amber-50 group-hover:bg-amber-100 group-hover:scale-105 border-amber-200' : 'text-emerald-700 bg-emerald-50 group-hover:bg-emerald-100/90 group-hover:scale-105 border-emerald-100'}`}>Định kỳ</span>
                <div className="sm:w-full flex justify-end">
                  <span className={`text-2xl sm:text-4xl lg:text-4xl font-mono font-black tracking-tight transition-colors duration-300 ${isTetActive ? 'text-[#97500e]' : isNationalDayActive ? 'text-slate-800 group-hover:text-amber-700' : 'text-slate-800 group-hover:text-emerald-600'}`}>
                    <NumberTicker value={averageNet} isCurrency={true} />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Card 3: Personal Income Tax */}
          <motion.div 
            variants={{ hidden: { opacity: 0, y: 20, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
            whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
            className={`bg-white border-2 ${
              isTetActive
                ? 'tet-kpi tet-kpi-ruby'
                : isNationalDayActive
                ? 'border-red-200 border-b-[6px] sm:border-b-[8px] border-b-[#b01e18] hover:border-[#b01e18] hover:border-b-[#8a1713] hover:shadow-[0_20px_40px_-10px_rgba(176,30,24,0.25)]'
                : 'border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 hover:border-rose-400 hover:border-b-rose-500 hover:shadow-[0_20px_40px_-10px_rgba(244,63,94,0.25)]'
            } shadow-[0_4px_12px_rgba(0,0,0,0.02)] transition-shadow transition-colors duration-300 overflow-hidden rounded-[20px] sm:rounded-[24px] group relative p-4 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[160px] cursor-pointer`}
          >
            {isTetActive && <TetBentoDecor variant="dao-lantern" />}
            <div className={`absolute inset-0 bg-gradient-to-r from-transparent ${isTetActive ? 'via-[#ffe8a3]/35' : 'via-white/40'} to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20`}></div>
            <div className={`absolute top-0 right-0 w-32 h-32 ${isTetActive ? 'bg-gradient-to-br from-[#f9bda6]/45 to-transparent' : isNationalDayActive ? 'bg-gradient-to-br from-red-300/40 to-red-100/10' : 'bg-gradient-to-br from-rose-200/50 to-rose-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

            <div className="bg-noise rounded-[20px] sm:rounded-[24px]"></div>
            <div className="relative z-10 flex flex-col h-full justify-between w-full">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl ${
                  isTetActive
                    ? 'bg-gradient-to-br from-[#c32b19] to-[#9b1b12] text-[#ffefb8] border-2 border-[#f2c47d]/60'
                    : isNationalDayActive
                    ? 'bg-gradient-to-br from-[#b01e18] to-[#8a1713] text-[#ffff00] border-2 border-red-300/40 group-hover:shadow-red-500/30'
                    : 'bg-gradient-to-br from-rose-400 to-rose-500 text-white border-2 border-rose-300/40 group-hover:shadow-rose-500/30'
                } group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0 relative`}>
                  {isTetActive && <TetIconBlossomBadge variant="lantern" className="w-4 h-4 sm:w-5 sm:h-5" />}
                  <Receipt className="h-4.5 w-4.5 sm:h-5 sm:w-5 stroke-[2.5]" />
                </div>
                <div className="flex flex-col text-left">
                  <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${isTetActive ? 'text-[#aa291c]' : isNationalDayActive ? 'text-slate-500 group-hover:text-[#b01e18]' : 'text-slate-500 group-hover:text-rose-700'}`}>Personal Income Tax</span>
                  <span className={`text-[12px] sm:text-[13px] font-semibold ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-400 group-hover:text-slate-500'} mt-0.5 transition-colors`}>Thuế TNCN năm {currentYearStr}</span>
                </div>
              </div>
              <div className="mt-3 sm:mt-6 flex flex-row sm:flex-col items-center sm:items-start justify-between gap-2">

                <span className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border-2 transition-all duration-300 ${isTetActive ? 'text-[#aa291c] bg-[#ffe8de] border-[#f6c4b1]' : isNationalDayActive ? 'text-[#b01e18] bg-red-50 group-hover:bg-red-100 group-hover:scale-105 border-red-200' : 'text-rose-700 bg-rose-50 group-hover:bg-rose-100/90 group-hover:scale-105 border-rose-100'}`}>Tổng lũy kế</span>
                <div className="sm:w-full flex justify-end">
                  <span className={`text-2xl sm:text-4xl lg:text-4xl font-mono font-black tracking-tight transition-colors duration-300 ${isTetActive ? 'text-[#aa291c]' : isNationalDayActive ? 'text-slate-800 group-hover:text-[#b01e18]' : 'text-slate-800 group-hover:text-rose-600'}`}>
                    <NumberTicker value={currentYearTax} isCurrency={true} />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {chartData.length > 0 && (
        <div
          className={`border-2 shadow-[0_8px_24px_rgba(0,0,0,0.02)] p-6 md:p-8 rounded-[32px] relative overflow-hidden group ${
            isTetActive
              ? 'bg-gradient-to-b from-[#fffdf7] to-[#fff6e3] border-[#eacfa7] border-b-[10px] border-b-[#d6a965] shadow-[0_10px_28px_rgba(153,41,19,0.07)]'
              : isNationalDayActive
              ? 'bg-white border-red-200 border-b-[10px] border-b-[#da251d]'
              : 'bg-white border-slate-200 border-b-[10px] border-b-slate-300'
          }`}
        >
          {isTetActive && (
            <>
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#aa291c] via-[#e7ae5e] to-[#146554]" />
              <TetPanelGardenAccent />
            </>
          )}
          <div className="bg-noise rounded-[32px]"></div>
          <div className="relative z-10">
            <h2
              className={`text-xl font-extrabold mb-6 tracking-tight ${
                isTetActive ? 'text-[#8c1d13]' : isNationalDayActive ? 'text-[#da251d]' : 'text-sky-950'
              }`}
            >
              Net Income Trend (12 Months)
            </h2>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isTetActive ? '#e09b2d' : isNationalDayActive ? '#da251d' : '#0ea5e9'} stopOpacity={isTetActive ? 0.42 : 0.3}/>
                      <stop offset="95%" stopColor={isTetActive ? '#aa291c' : isNationalDayActive ? '#da251d' : '#0ea5e9'} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isTetActive ? '#e8c892' : '#e2e8f0'} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: isTetActive ? '#7c291b' : '#64748b' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`} tick={{ fontSize: 12, fill: isTetActive ? '#8a5b42' : '#64748b' }} dx={-10} />
                  <Tooltip 
                    formatter={(value: number) => formatVND(value)}
                    contentStyle={
                      isTetActive
                        ? {
                            borderRadius: '16px',
                            border: '1.5px solid #e7ae5e',
                            backgroundColor: '#fffdf7',
                            color: '#4a2c23',
                            boxShadow: '0 8px 24px rgba(153,41,19,0.12)',
                          }
                        : { borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }
                    }
                  />
                  <Area type="monotone" dataKey="net" stroke={isTetActive ? '#aa291c' : isNationalDayActive ? '#da251d' : '#0ea5e9'} strokeWidth={3} fillOpacity={1} fill="url(#colorNet)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Slip List */}
      <div className="space-y-6">
        <h2
          className={`text-2xl font-extrabold tracking-tight ${
            isTetActive ? 'text-[#8c1d13]' : isNationalDayActive ? 'text-[#da251d]' : 'text-sky-950'
          }`}
        >
          Salary History
        </h2>
        {sortedSlips.length === 0 ? (
          <div
            className={`shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-12 rounded-[24px] text-center flex flex-col items-center border ${
              isTetActive
                ? 'bg-[#fffdf7] border-[#eacfa7]'
                : 'bg-white/90 border-white/80'
            }`}
          >
            <div className={`p-5 ${isTetActive ? 'bg-[#fff2d2] text-[#aa291c]' : isNationalDayActive ? 'bg-red-50 text-[#da251d]' : 'bg-sky-50 text-sky-300'} rounded-full mb-4 group-hover:scale-110 transition-transform`}>
              <Banknote className="w-12 h-12" />
            </div>
            <p className={`text-lg font-bold tracking-tight ${isTetActive ? 'text-[#8c1d13]' : 'text-slate-600'}`}>No salary data.</p>
            <p className={`text-sm font-medium mt-2 ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-500'}`}>Click "Add Salary Slip" to start tracking your income.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnimatePresence>
              {sortedSlips.map((slip) => {
                const gross = slip.baseSalary + slip.bonus + (slip.allowances?.reduce((sum, a) => sum + a.amount, 0) || 0);
                const deducts = slip.bhxh + slip.bhyt + slip.bhtn + slip.incomeTax + (slip.otherDeductions?.reduce((sum, a) => sum + a.amount, 0) || 0);
                const net = gross - deducts;
                
                return (
                  <motion.div key={slip.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} 
                    className={`border-2 shadow-[0_4px_12px_rgba(0,0,0,0.02)] p-6 md:p-8 rounded-[24px] flex flex-col relative group overflow-hidden ${
                      isTetActive
                        ? 'bg-[#fffdf7] border-[#eacfa7] border-b-[8px] border-b-[#d6a965] hover:border-[#aa291c] hover:border-b-[#8c1d13]'
                        : isNationalDayActive
                        ? 'bg-white border-red-100 border-b-[8px] border-b-red-300 hover:border-[#da251d] hover:border-b-[#b01e18]'
                        : 'bg-white border-slate-200 border-b-[8px] border-b-slate-300'
                    }`}
                  >
                    <div className="bg-noise rounded-[24px]"></div>
                    <div className="relative z-10 flex flex-col h-full flex-1">
                      <div className={`flex justify-between items-start mb-6 border-b pb-5 ${isTetActive ? 'border-[#f0dcb9]' : 'border-slate-100'}`}>
                        <div>
                          {slip.companyName && (
                            <div className={`flex items-center gap-1.5 text-sm font-bold ${isTetActive ? 'text-[#aa291c]' : isNationalDayActive ? 'text-[#da251d]' : 'text-indigo-600'} mb-2`}>
                               <Building className="w-4 h-4" />
                               {slip.companyName}
                            </div>
                          )}
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className={`text-2xl font-extrabold tracking-tight ${isTetActive ? 'text-[#4a2c23]' : 'text-slate-800'}`}>Month {slip.month}</h3>
                            {slip.status === 'received' ? (
                              <span className={`flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider ${
                                isTetActive
                                  ? 'text-[#146554] bg-[#e1f4e7] border-[#b6dec9]'
                                  : isNationalDayActive
                                  ? 'text-[#da251d] bg-red-50 border-red-200'
                                  : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                              } px-2 py-1 rounded-full border shadow-sm`}>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Received
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-1 rounded-full border border-amber-200 shadow-sm">
                                <CircleDashed className="w-3.5 h-3.5" /> Pending
                              </span>
                            )}
                          </div>
                          <p className={`text-sm font-medium flex items-center gap-2 mt-2 ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-500'}`}>
                            <Calendar className="w-4 h-4" />
                            Date: {parseDateSafe(slip.receivedDate).toLocaleDateString('vi-VN')}
                            <span className="text-slate-300">|</span>
                            {slip.paymentMethod === 'banking' ? 'Banking' : 'Cash'}
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => openEditModal(slip)}
                            aria-label={`Chỉnh sửa phiếu lương tháng ${slip.month}`}
                            className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center bg-slate-50 text-slate-600 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors shadow-sm border border-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSlipToDelete(slip)}
                            aria-label={`Xóa phiếu lương tháng ${slip.month}`}
                            className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center bg-slate-50 text-slate-600 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-colors shadow-sm border border-slate-100 cursor-pointer"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-2 text-sm text-slate-600 flex-1">
                        <div className="space-y-3 p-4 bg-emerald-50/40 rounded-2xl border border-emerald-100/50 hover:border-emerald-200/60 transition-colors shadow-sm">
                          <p className="font-bold text-emerald-700 border-b border-emerald-100/60 pb-2 mb-3 tracking-tight uppercase text-xs flex items-center gap-1.5">
                             <Plus className="w-3.5 h-3.5" /> Incomes
                          </p>
                          <div className="flex justify-between items-center bg-white border border-slate-100 px-3 py-2 rounded-lg"><span>Base Salary:</span> <span className="font-bold text-emerald-800">{formatVND(slip.baseSalary)}</span></div>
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
                          {slip.incomeTax > 0 && <div className="flex justify-between items-center bg-white border border-slate-100 px-3 py-2 rounded-lg mt-1"><span>Income Tax:</span> <span className="font-bold text-rose-800">-{formatVND(slip.incomeTax)}</span></div>}
                          {slip.otherDeductions?.map((d, i) => (
                             <div key={i} className="flex justify-between items-center px-3 py-1"><span className="truncate max-w-[100px]">{d.label}:</span> <span className="font-semibold text-rose-800">-{formatVND(d.amount)}</span></div>
                          ))}
                        </div>
                      </div>

                      <div
                        className={`mt-6 pt-5 flex items-center justify-between border-t rounded-b-2xl bg-gradient-to-r -mx-6 md:-mx-8 -mb-6 md:-mb-8 px-6 md:px-8 pb-6 md:pb-8 ${
                          isTetActive
                            ? 'border-[#f0dcb9] from-[#92131b] via-[#c32b19] to-[#8d101d]'
                            : isNationalDayActive
                            ? 'border-slate-100 from-[#da251d] via-[#b01e18] to-[#8a1713]'
                            : 'border-slate-100 from-sky-50 to-indigo-50/30'
                        }`}
                      >
                        <span className={`font-bold uppercase tracking-wider text-xs ${isTetActive ? 'text-[#ffebb8]' : isNationalDayActive ? 'text-white/90' : 'text-slate-600'}`}>Net Pay</span>
                        <span className={`text-3xl font-extrabold ${isTetActive ? 'text-[#fff3c4] drop-shadow-sm' : isNationalDayActive ? 'text-[#ffff00] drop-shadow-sm' : 'text-indigo-600 drop-shadow-sm'}`}>{formatVND(net)}</span>
                      </div>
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
                <Calendar className={`w-5 h-5 ${isNationalDayActive ? 'text-[#da251d] bg-red-50' : 'text-indigo-500 bg-indigo-50'} p-1 rounded-lg`} /> BASIC INFO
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
              <div className="flex items-center justify-between font-bold uppercase tracking-wider text-sm mb-2 min-h-[34px]">
                <div className="flex items-center gap-2 text-emerald-700">
                  <Plus className="w-6 h-6 bg-emerald-100 text-emerald-600 p-1 rounded-lg" /> INCOMES
                </div>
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
               <div className="flex items-center justify-between font-bold uppercase tracking-wider text-sm mb-2 min-h-[34px]">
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
          
          <div className={`relative overflow-hidden rounded-2xl shadow-lg border ${isNationalDayActive ? 'border-[#ffc107]/40' : 'border-sky-500/20'}`}>
             <div className={`absolute inset-0 bg-gradient-to-r ${isNationalDayActive ? 'from-[#da251d] via-[#b01e18] to-[#8a1713]' : 'from-sky-600 via-indigo-600 to-purple-600'}`}></div>
             <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full  pointer-events-none"></div>
             <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full  pointer-events-none"></div>
             
             <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-6">
               <div>
                  <p className={`font-bold uppercase tracking-widest mb-2 text-sm flex items-center gap-2 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-sky-100'}`}><Banknote className="w-5 h-5"/> Net Projections</p>
                  <div className="flex items-center gap-3">
                     <span className="text-sm font-semibold text-emerald-200 bg-emerald-900/30 px-3 py-1 rounded-full border border-emerald-400/20" title="Total Gross">+{formatVND(previewGross)}</span>
                     <span className="text-white/40 font-light">-</span>
                     <span className="text-sm font-semibold text-rose-200 bg-rose-900/30 px-3 py-1 rounded-full border border-rose-400/20" title="Total Deductions">-{formatVND(previewDeductions)}</span>
                  </div>
               </div>
               <p className={`text-4xl md:text-5xl font-extrabold tracking-tight drop-shadow-md ${isNationalDayActive ? 'text-[#ffff00]' : 'text-white'}`}>{formatVND(previewNet)}</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="px-6 font-bold">Cancel</Button>
            <Button type="submit" className={`px-8 font-black ${isNationalDayActive ? 'bg-[#da251d] hover:bg-[#b01e18] text-[#ffff00] border-2 border-[#b01e18] shadow-lg shadow-red-500/30' : 'bg-sky-600 hover:bg-sky-700 shadow-lg shadow-sky-500/30 text-white'}`}>Save Slip</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(slipToDelete)}
        onClose={() => setSlipToDelete(null)}
        title="Xác nhận xóa phiếu lương"
        maxWidth="md"
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600 leading-relaxed">
            Bạn có chắc chắn muốn xóa phiếu lương tháng{' '}
            <span className="font-bold text-slate-800">{slipToDelete?.month}</span>? Hành động này không thể hoàn tác.
          </p>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setSlipToDelete(null)}>
              Hủy bỏ
            </Button>
            <Button
              type="button"
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              onClick={() => {
                if (slipToDelete) {
                  deleteSalarySlip(slipToDelete.id);
                  setSlipToDelete(null);
                }
              }}
            >
              Xóa phiếu lương
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default React.memo(SalaryTracker);
