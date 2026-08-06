import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Target, MessageCircle, X } from 'lucide-react';
import { Button } from './ui/Button';
import { Transaction, Goal, FinanceHistoryRecord } from '../types';

import FinanceOverview from './FinanceOverview';
import TransactionForm from './TransactionForm';
import TransactionList from './TransactionList';
import FinanceGoals from './FinanceGoals';
import FinanceHistory from './FinanceHistory';
import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';
import { ThemeSettings } from './ThemeSettingsModal';

export interface PersonalFinanceProps {
  transactions: Transaction[];
  financeHistory: FinanceHistoryRecord[];
  goals: Goal[];
  initialBalance: { cash: number; banking: number };
  addTransaction: (tx: Transaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addGoal: (goal: Goal) => Promise<void>;
  updateGoal: (goal: Goal) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  updateInitialBalance: (balance: { cash: number; banking: number }) => Promise<void>;
  consolidateAndResetBalance: (newBalances: { cash: number; banking: number }) => Promise<void>;
  deleteFinanceHistory: (batchIdStr: string) => Promise<void>;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
}

// Export formatting helpers for sub-components
export const formatNumber = (num: number | undefined | null) => {
  if (num === undefined || num === null || isNaN(Number(num))) return "0";
  return Number(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

export const parseNumber = (str: string) => {
  return parseInt(str.replace(/,/g, ''), 10) || 0;
};

const PersonalFinance: React.FC<PersonalFinanceProps> = ({
  transactions,
  financeHistory,
  goals,
  initialBalance,
  addTransaction,
  deleteTransaction,
  addGoal,
  updateGoal,
  deleteGoal,
  updateInitialBalance,
  consolidateAndResetBalance,
  deleteFinanceHistory,
  themeSettings,
  setThemeSettings,
  onOpenThemeSettings
}: PersonalFinanceProps) => {
  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');
  const isNationalDayActive = themeSettings ? themeSettings.isNationalDayEnabled : true;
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

  // Local state for initial balance inputs to prevent lag
  const [localCash, setLocalCash] = useState((initialBalance?.cash || 0).toString());
  const [localBanking, setLocalBanking] = useState((initialBalance?.banking || 0).toString());

  useEffect(() => {
    setLocalCash((initialBalance?.cash || 0).toString());
    setLocalBanking((initialBalance?.banking || 0).toString());
  }, [initialBalance]);

  // Calculate totals
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + (t.amount || 0), 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + (t.amount || 0), 0);
  
  const cashIncome = transactions.filter(t => t.type === 'income' && t.source === 'cash').reduce((sum, t) => sum + (t.amount || 0), 0);
  const cashExpense = transactions.filter(t => t.type === 'expense' && t.source === 'cash').reduce((sum, t) => sum + (t.amount || 0), 0);
  const currentCashBalance = (initialBalance.cash || 0) + cashIncome - cashExpense;

  const bankingIncome = transactions.filter(t => t.type === 'income' && t.source === 'banking').reduce((sum, t) => sum + (t.amount || 0), 0);
  const bankingExpense = transactions.filter(t => t.type === 'expense' && t.source === 'banking').reduce((sum, t) => sum + (t.amount || 0), 0);
  const currentBankingBalance = (initialBalance.banking || 0) + bankingIncome - bankingExpense;
  
  const currentBalance = currentCashBalance + currentBankingBalance;

  return (
    <div className="space-y-6 relative z-0 px-1 sm:px-2 pt-1">
      {/* Background Ambient Glows depending on theme */}
      {!isNationalDayActive && (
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
      <FinanceOverview 
        transactions={transactions}
        initialBalance={initialBalance}
        localCash={localCash}
        localBanking={localBanking}
        setLocalCash={setLocalCash}
        setLocalBanking={setLocalBanking}
        updateInitialBalance={updateInitialBalance}
        totalIncome={totalIncome}
        totalExpense={totalExpense}
        currentCashBalance={currentCashBalance}
        currentBankingBalance={currentBankingBalance}
        currentBalance={currentBalance}
        isNationalDayTheme={isNationalDayActive}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <FinanceGoals 
          goals={goals}
          addGoal={addGoal}
          updateGoal={updateGoal}
          deleteGoal={deleteGoal}
          addTransaction={addTransaction}
          isNationalDayTheme={isNationalDayActive}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <TransactionForm addTransaction={addTransaction} isNationalDayTheme={isNationalDayActive} />
        <TransactionList 
          transactions={transactions}
          currentCashBalance={currentCashBalance}
          currentBankingBalance={currentBankingBalance}
          deleteTransaction={deleteTransaction}
          consolidateAndResetBalance={consolidateAndResetBalance}
          isNationalDayTheme={isNationalDayActive}
        />
      </div>
      
      {financeHistory.length > 0 && (
        <FinanceHistory financeHistory={financeHistory} deleteFinanceHistory={deleteFinanceHistory} isNationalDayTheme={isNationalDayActive} />
      )}

    </div>
  );
}

export default React.memo(PersonalFinance);
