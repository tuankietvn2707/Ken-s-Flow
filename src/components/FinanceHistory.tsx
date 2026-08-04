import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, Clock, FileSpreadsheet, CheckCircle, Trash2, AlertTriangle } from 'lucide-react';
import { FinanceHistoryRecord, formatVND } from '../types';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

interface Props {
  financeHistory: FinanceHistoryRecord[];
  deleteFinanceHistory: (batchIdStr: string) => Promise<void>;
  isNationalDayTheme?: boolean;
}

export default function FinanceHistory({ financeHistory, deleteFinanceHistory, isNationalDayTheme = false }: Props) {
  const [selectedHistoryRecord, setSelectedHistoryRecord] = useState<FinanceHistoryRecord | null>(null);
  const [deletingRecordId, setDeletingRecordId] = useState<string | null>(null);

  const itemsPerPage = 8;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(financeHistory.length / itemsPerPage));

  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [financeHistory.length, totalPages, currentPage]);

  const paginatedHistory = React.useMemo(() => {
    return financeHistory.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  }, [financeHistory, currentPage, itemsPerPage]);

  const groupedHistory = paginatedHistory.reduce((acc, record) => {
    const dateStr = new Date(record.timestamp).toISOString().split('T')[0];
    const month = dateStr.substring(0, 7); // YYYY-MM
    if (!acc[month]) acc[month] = [];
    acc[month].push(record);
    return acc;
  }, {} as Record<string, FinanceHistoryRecord[]>);

  const handleDelete = async () => {
    if (!deletingRecordId) return;
    await deleteFinanceHistory(deletingRecordId);
    setDeletingRecordId(null);
    if (selectedHistoryRecord?.id === deletingRecordId) {
      setSelectedHistoryRecord(null);
    }
  };

  return (
    <>
      <motion.div 
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
        className="bg-white border-2 border-slate-200 border-b-[10px] border-b-slate-300/90 shadow-[0_8px_24px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden relative"
      >
        <div className="bg-noise rounded-[32px]"></div>
        <div className="relative z-10 flex flex-col h-full">
        <div className="px-10 py-8 border-b border-slate-100 bg-white/30 flex items-center gap-4">
          <div className={`p-3 rounded-2xl ${isNationalDayTheme ? 'bg-[#da251d] text-[#ffff00] border border-[#b01e18]' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'} shadow-sm relative overflow-hidden`}>
            <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent"></div>
            <Clock className="w-6 h-6 relative z-10" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Transaction History</h2>
            <p className="text-[15px] font-medium text-slate-500 mt-1">Tuition collection sessions</p>
          </div>
        </div>
        
        <div className="p-10 bg-white/20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Object.keys(groupedHistory).sort().reverse().map((month, mIdx) => (
              <motion.div 
                initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: mIdx * 0.1 }}
                key={month} className="space-y-4"
              >
                <div className="flex items-center gap-3 mb-5">
                  <h3 className="text-[13px] font-black uppercase tracking-widest text-sky-950/40">{month.replace('-', '/')}</h3>
                  <div className="h-px bg-white/80 backdrop-blur-xl flex-1 rounded-full"></div>
                </div>
                
                <div className="space-y-4">
                  {groupedHistory[month].map(record => {
                    const date = new Date(record.timestamp);
                    return (
                      <div 
                        key={record.id} 
                        onClick={() => setSelectedHistoryRecord(record)}
                        className="p-5 bg-white/80 backdrop-blur-xl  rounded-[24px] border border-white shadow-[0_4px_16px_rgba(0,0,0,0.02)] hover:shadow-[0_12px_28px_rgba(0,0,0,0.06)] hover:-translate-y-1 cursor-pointer transition-all duration-300 group flex flex-col gap-4 relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-sky-100/50 rounded-full  -translate-y-1/2 translate-x-1/2 group-hover:bg-sky-200/50 transition-colors"></div>
                        
                        <div className="flex items-start justify-between relative z-10 w-full">
                          <div>
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="font-extrabold text-sky-950 text-[15px] max-w-[150px] truncate">{record.studentName}</span>
                              <span className="text-[11px] font-bold text-sky-600 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-100 shadow-sm">{date.toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                            <p className="text-[13px] font-medium text-sky-900/50">{date.toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                          </div>
                          
                          <div className="flex items-center gap-2">
                             <button
                               onClick={(e) => {
                                 e.stopPropagation();
                                 setDeletingRecordId(record.id);
                               }}
                               className="w-8 h-8 rounded-full bg-white border border-rose-100 shadow-sm flex items-center justify-center text-rose-400 group-hover:text-rose-600 group-hover:bg-rose-50 transition-colors z-20 hover:scale-110"
                               title="Delete transaction"
                             >
                               <Trash2 className="w-4 h-4" />
                             </button>
                             <div className="w-8 h-8 rounded-full bg-white border border-sky-100 shadow-sm flex items-center justify-center text-sky-400 group-hover:text-sky-600 group-hover:bg-sky-50 transition-colors">
                               <ChevronRight className="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform" />
                             </div>
                          </div>
                        </div>
                        
                        <div className="flex gap-4 pt-4 border-t border-sky-100/50 relative z-10 w-full justify-between items-center">
                           <div className="flex items-center gap-1.5 text-sky-700/80 bg-sky-50/80 px-2 py-1 rounded-lg">
                             <CheckCircle className="w-3.5 h-3.5 text-sky-500" />
                             <span className="text-[12px] font-bold">{record.unpaidSessions} sessions</span>
                           </div>
                           <span className="text-[16px] font-extrabold text-emerald-600">+{formatVND(record.amount)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ))}
          </div>
          
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-sky-100/30">
              <p className="text-sm font-medium text-sky-900/60">
                Hiển thị {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, financeHistory.length)} trong {financeHistory.length}
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="h-9 w-9 p-0 rounded-xl"
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                  if (page !== 1 && page !== totalPages && Math.abs(page - currentPage) > 1) {
                    if (page === currentPage - 2 || page === currentPage + 2) {
                      return <span key={page} className="px-1 text-slate-400">...</span>;
                    }
                    return null;
                  }
                  return (
                    <Button
                      key={page}
                      variant={currentPage === page ? 'default' : 'ghost'}
                      onClick={() => setCurrentPage(page)}
                      className={`h-9 w-9 p-0 rounded-xl text-sm font-bold transition-all ${
                        currentPage === page 
                          ? 'bg-sky-500 text-white shadow-sm' 
                          : 'text-sky-700 hover:bg-sky-50'
                      }`}
                    >
                      {page}
                    </Button>
                  )
                })}

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="h-9 w-9 p-0 rounded-xl"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </div>
            </div>
          )}

        </div>
      </div>
      </motion.div>

      <Modal
        isOpen={!!selectedHistoryRecord}
        onClose={() => setSelectedHistoryRecord(null)}
        maxWidth="lg"
        title={
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-[16px] bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold text-sky-950 tracking-tight">Receipt Details</h3>
              <p className="text-[14px] font-medium text-sky-900/60 mt-1">{selectedHistoryRecord ? new Date(selectedHistoryRecord.timestamp).toLocaleString('en-US') : ''}</p>
            </div>
          </div>
        }
      >
        {selectedHistoryRecord && (
          <div className="pt-4 space-y-6">
             <div className="p-6 bg-gradient-to-br from-white to-emerald-50 rounded-[24px] border border-emerald-100 shadow-[0_4px_16px_rgba(0,0,0,0.02)] text-center">
               <p className="text-[13px] font-bold text-sky-950/50 uppercase tracking-widest mb-1">{selectedHistoryRecord.studentName}</p>
               <h4 className="text-3xl font-black text-emerald-600">{formatVND(selectedHistoryRecord.amount)}</h4>
             </div>
             <div>
               <h4 className="font-extrabold text-sky-950 text-base mb-3 border-b border-sky-100 pb-2">Payment Information</h4>
               <div className="space-y-3">
                 <div className="flex justify-between items-center text-[14px]">
                   <span className="text-sky-700/70 font-medium">Student</span>
                   <span className="font-bold text-sky-950">{selectedHistoryRecord.studentName}</span>
                 </div>
                 <div className="flex justify-between items-center text-[14px]">
                   <span className="text-sky-700/70 font-medium">Sessions Collected</span>
                   <span className="font-bold text-sky-950">{selectedHistoryRecord.unpaidSessions} sessions</span>
                 </div>
                 <div className="flex justify-between items-center text-[14px]">
                   <span className="text-sky-700/70 font-medium">Transaction ID</span>
                   <span className="font-bold text-sky-950">{selectedHistoryRecord.id}</span>
                 </div>
               </div>
             </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={!!deletingRecordId}
        onClose={() => setDeletingRecordId(null)}
        maxWidth="sm"
        title="Delete Transaction History"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingRecordId(null)} className="flex-1 font-semibold rounded-[16px]">
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={handleDelete}
              className="flex-1 font-semibold rounded-[16px]"
            >
              Delete
            </Button>
          </>
        }
      >
        <div className="flex flex-col items-center pt-2 pb-6">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-rose-50 to-red-50 border border-white shadow-[0_4px_16px_rgba(244,63,94,0.1)] ring-1 ring-rose-100 mb-6 relative">
            <div className="absolute inset-0 bg-rose-400/20 rounded-full animate-ping opacity-50"></div>
            <AlertTriangle className="w-8 h-8 text-rose-500 relative z-10" />
          </div>
          <p className="text-sky-800/90 text-center text-[15px] leading-relaxed max-w-[260px]">
            Are you sure you want to delete this transaction history? This action will also revert the class sessions that were marked as <span className="font-bold text-emerald-600">Paid</span>.
          </p>
        </div>
      </Modal>
    </>
  );
}
