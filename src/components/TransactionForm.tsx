import React, { useState } from 'react';
import { motion } from 'motion/react';
import { TransactionType, PaymentSource, Transaction } from '../types';
import { Plus, Minus, ReceiptText, Sparkles, Send } from 'lucide-react';
import { parseNumber, formatNumber } from './PersonalFinance';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { soundEffects } from '../utils/soundEffects';

interface Props {
  addTransaction: (tx: Transaction) => Promise<void>;
  isNationalDayTheme?: boolean;
}

export default function TransactionForm({ addTransaction, isNationalDayTheme = false }: Props) {
  const [type, setType] = useState<TransactionType>('expense');
  const [source, setSource] = useState<PaymentSource>('cash');
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDescriptionBlur = async () => {
    if (!description || description.length < 3) return;
    setIsCategorizing(true);
    try {
      const descLower = description.toLowerCase();
      let autoCategory = '';

      if (type === 'income') {
        if (descLower.includes('lương') || descLower.includes('salary') || descLower.includes('tutor') || descLower.includes('dạy') || descLower.includes('học phí')) {
          autoCategory = 'Salary';
        } else if (descLower.includes('thưởng') || descLower.includes('bonus')) {
          autoCategory = 'Bonus';
        } else if (descLower.includes('lãi') || descLower.includes('interest')) {
          autoCategory = 'Investment & Interest';
        } else {
          autoCategory = 'Other Income';
        }
      } else {
        if (descLower.includes('ăn') || descLower.includes('uống') || descLower.includes('cafe') || descLower.includes('coffee') || descLower.includes('bánh') || descLower.includes('trà') || descLower.includes('food')) {
          autoCategory = 'Food & Dining';
        } else if (descLower.includes('mua') || descLower.includes('shopee') || descLower.includes('lazada') || descLower.includes('quần') || descLower.includes('áo') || descLower.includes('shopping')) {
          autoCategory = 'Shopping';
        } else if (descLower.includes('điện') || descLower.includes('nước') || descLower.includes('internet') || descLower.includes('wifi') || descLower.includes('bill') || descLower.includes('hóa đơn')) {
          autoCategory = 'Bills & Utilities';
        } else if (descLower.includes('xe') || descLower.includes('xăng') || descLower.includes('grab') || descLower.includes('taxi') || descLower.includes('bus') || descLower.includes('di chuyển')) {
          autoCategory = 'Transportation';
        } else if (descLower.includes('nhà') || descLower.includes('thuê') || descLower.includes('phòng') || descLower.includes('rent')) {
          autoCategory = 'Housing';
        } else {
          autoCategory = 'Other Expenses';
        }
      }

      await new Promise(resolve => setTimeout(resolve, 200));
      setCategory(autoCategory);
    } catch (error) {
      console.error('Categorization error:', error);
    } finally {
      setIsCategorizing(false);
    }
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const amount = parseNumber(amountStr);
    if (amount <= 0 || !description || !category) return;

    setIsSubmitting(true);
    const newTx: Transaction = {
      id: Date.now().toString(),
      type,
      source,
      amount,
      description,
      category,
      date,
    };

    try {
      await addTransaction(newTx);
      soundEffects.playSuccess();
      setAmountStr('');
      setDescription('');
      setCategory('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
      className="lg:col-span-1 bg-white border-2 border-slate-200 border-b-[10px] border-b-slate-300/90 shadow-[0_8px_24px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden relative"
    >
      <div className="bg-noise rounded-[32px]"></div>
      <div className="relative z-10 flex flex-col h-full">
      <div className="px-8 py-6 border-b border-slate-100 bg-white">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl ${isNationalDayTheme ? 'bg-[#da251d] text-[#ffff00] border border-[#b01e18]' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'} shadow-sm`}>
            <ReceiptText className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Add Transaction</h2>
        </div>
      </div>
      
      <div className="p-8">
        <form onSubmit={handleAddTransaction} className="space-y-5">
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-sky-50/80 rounded-2xl border border-sky-100/50">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 px-3 rounded-xl text-[13px] font-bold transition-all flex items-center justify-center gap-2 relative ${type === 'expense' ? 'text-rose-700 shadow-sm bg-white' : 'text-sky-900/50 hover:text-sky-900'}`}
            >
              <div className={`p-1 rounded-full ${type === 'expense' ? 'bg-rose-100 text-rose-600' : 'bg-transparent'}`}>
                <Minus className="w-3.5 h-3.5" />
              </div>
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`py-2 px-3 rounded-xl text-[13px] font-bold transition-all flex items-center justify-center gap-2 relative ${type === 'income' ? 'text-emerald-700 shadow-sm bg-white' : 'text-sky-900/50 hover:text-sky-900'}`}
            >
              <div className={`p-1 rounded-full ${type === 'income' ? 'bg-emerald-100 text-emerald-600' : 'bg-transparent'}`}>
                <Plus className="w-3.5 h-3.5" />
              </div>
              Income
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className={`cursor-pointer py-3 px-4 rounded-[16px] border flex flex-col items-center justify-center gap-1.5 transition-all text-center ${source === 'cash' ? 'bg-sky-50 border-sky-200 text-sky-800 shadow-[0_2px_10px_rgba(14,165,233,0.06)]' : 'border-sky-100 bg-white text-sky-900/50 hover:border-sky-300/50 hover:bg-white'} group`}>
              <input type="radio" value="cash" checked={source === 'cash'} onChange={() => setSource('cash')} className="sr-only" />
              <span className={`text-[13px] font-extrabold tracking-wide uppercase transition-colors ${source === 'cash' ? 'text-sky-700' : 'group-hover:text-sky-900/70'}`}>Cash</span>
            </label>
            <label className={`cursor-pointer py-3 px-4 rounded-[16px] border flex flex-col items-center justify-center gap-1.5 transition-all text-center ${source === 'banking' ? 'bg-blue-50 border-blue-200 text-blue-800 shadow-[0_2px_10px_rgba(59,130,246,0.06)]' : 'border-sky-100 bg-white text-sky-900/50 hover:border-sky-300/50 hover:bg-white'} group`}>
              <input type="radio" value="banking" checked={source === 'banking'} onChange={() => setSource('banking')} className="sr-only" />
              <span className={`text-[13px] font-extrabold tracking-wide uppercase transition-colors ${source === 'banking' ? 'text-blue-700' : 'group-hover:text-blue-900/70'}`}>Banking</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-sky-950/60 uppercase tracking-widest pl-1">Amount (VNĐ)</label>
            <div className={`relative flex items-center transition-all duration-300 rounded-[16px] border ${type === 'expense' ? 'focus-within:ring-2 focus-within:ring-rose-200 focus-within:border-rose-300 bg-rose-50/30' : 'focus-within:ring-2 focus-within:ring-emerald-200 focus-within:border-emerald-300 bg-emerald-50/30'}`}>
              <span className={`absolute left-4 font-bold text-lg ${type === 'expense' ? 'text-rose-500' : 'text-emerald-500'}`}>đ</span>
              <Input
                type="text"
                value={amountStr}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setAmountStr(val ? formatNumber(parseInt(val, 10)) : '');
                }}
                className={`pl-10 text-xl font-extrabold bg-transparent border-0 focus-visible:ring-0 shadow-none py-3 ${type === 'expense' ? 'text-rose-700' : 'text-emerald-700'} placeholder-opacity-40`}
                placeholder="0"
                required
              />
            </div>
          </div>
          
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-sky-950/60 uppercase tracking-widest pl-1">Description</label>
            <Input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={handleDescriptionBlur}
              placeholder="e.g.: Morning coffee"
              className="bg-white/80 backdrop-blur-xl border-sky-200/60 focus:border-sky-400 focus:ring-sky-400/20 py-2.5 rounded-[12px]"
              required
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="flex items-center justify-between text-xs font-bold text-sky-950/60 uppercase tracking-widest pl-1 pr-1">
              <span>Category</span>
              {isCategorizing && (
                <span className="flex items-center gap-1 text-[10px] text-sky-500 bg-sky-50 px-2 py-0.5 rounded-full normal-case tracking-normal">
                  <Sparkles className="w-3 h-3 animate-pulse" /> Categorizing...
                </span>
              )}
            </label>
            <Input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g.: Food"
              className={`bg-white border-sky-200/60 focus:border-sky-400 focus:ring-sky-400/20 py-2.5 rounded-[12px] transition-all ${isCategorizing ? 'opacity-50' : 'opacity-100'}`}
              required
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-sky-950/60 uppercase tracking-widest pl-1">Date</label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-white border-sky-200/60 focus:border-sky-400 focus:ring-sky-400/20 py-2.5 rounded-[12px] text-sky-900 font-medium"
              required
            />
          </div>
          
          <Button
            type="submit"
            disabled={isSubmitting || isCategorizing}
            className={`w-full mt-4 h-12 rounded-[16px] text-[15px] font-extrabold shadow-[0_4px_16px_rgba(0,0,0,0.1)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.15)] transition-all duration-300 flex items-center justify-center gap-2 ${
              isNationalDayTheme
                ? (type === 'expense'
                    ? 'bg-gradient-to-r from-[#da251d] to-[#b01e18] hover:from-[#eb2d25] hover:to-[#da251d] text-[#ffff00]'
                    : 'bg-gradient-to-r from-[#ffc107] to-[#ffb300] hover:from-[#ffca28] hover:to-[#ffc107] text-[#da251d]')
                : (type === 'expense'
                    ? 'bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white'
                    : 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white')
            }`}
          >
            {isSubmitting ? (
              <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : <Send className="w-4 h-4" />}
            Save Transaction
          </Button>
        </form>
      </div>
      </div>
    </motion.div>
  );
}
