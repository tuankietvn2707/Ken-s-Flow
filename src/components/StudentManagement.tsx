import React, { useState } from 'react';
import { Student, ClassSession, formatVND } from '../types';
import { Plus, Users, UserCheck, Wallet, Banknote, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import StudentForm from './StudentForm';
import StudentList from './StudentList';
import StudentDetail from './StudentDetail';
import { Button } from './ui/Button';
import { NumberTicker } from './ui/NumberTicker';

interface Props {
  students: Student[];
  addStudent: (student: Student) => void;
  updateStudent: (student: Student) => void;
  deleteStudent: (id: string) => void;
  classes: ClassSession[];
  markClassesAsPaid?: (studentId: string, classIds: string[], studentName: string, amount: number, unpaidSessions: number) => void;
}

export default function StudentManagement({ students, addStudent, updateStudent, deleteStudent, classes, markClassesAsPaid }: Props) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const handleDelete = (id: string) => {
    deleteStudent(id);
    if (selectedStudent?.id === id) {
      setSelectedStudent(null);
    }
  };

  const editStudent = (student: Student) => {
    setEditingId(student.id);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
  };

  const initialData = editingId ? students.find(s => s.id === editingId) : null;

  const activeStudents = students.filter(s => s.status !== 'inactive');
  const totalActive = activeStudents.length;
  const totalClients = students.filter(s => s.role === 'client' && s.status !== 'inactive').length;
  
  const unpaidCount = students.filter(s => {
    if (s.status === 'inactive') return false;
    const studentClasses = classes.filter(c => c.studentId === s.id);
    return studentClasses.some(c => !c.isPaid);
  }).length;

  const totalFeeCapacity = activeStudents.reduce((sum, s) => sum + (s.fee || 0), 0);

  return (
    <div className="space-y-8 pb-10">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.1 }}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
      >
        <div className="flex flex-col gap-1 items-start">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 animate-rainbow-text text-3d-premium">Students Management</h1>
          <p className="text-slate-600 font-medium text-lg">Track information, goals, and status</p>
        </div>
        <Button
          onClick={() => setIsFormOpen(true)}
          className="flex items-center gap-2 text-white font-black h-12 px-6 rounded-2xl bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-[6px] border-b-sky-700 active:border-b-[2px] active:translate-y-[4px] shadow-[0_4px_12px_rgba(14,165,233,0.15)] hover:shadow-[0_8px_20px_rgba(14,165,233,0.3)] transition-all duration-75 select-none shrink-0"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Student</span>
        </Button>
      </motion.div>

      {isFormOpen && (
        <StudentForm
          editingId={editingId}
          initialData={initialData}
          students={students}
          onClose={closeForm}
          onAdd={addStudent}
          onUpdate={updateStudent}
        />
      )}

      {/* 3D KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Active Students */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className="group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)] transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] cursor-pointer overflow-hidden relative"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-sky-200/50 to-sky-100/10 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="bg-gradient-to-br from-sky-400 to-sky-500 p-3 rounded-2xl text-white border-2 border-sky-300/40 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-sky-500/30 transition-transform duration-300">
              <Users className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-sky-600 uppercase tracking-widest font-mono">ACTIVE STUDENTS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Học sinh hoạt động</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-sky-700 font-extrabold bg-sky-50 px-2.5 py-1 rounded-xl border-2 border-sky-100">Đang hoạt động</span>
            <span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalActive} />
            </span>
          </div>
        </motion.div>

        {/* Card 2: Total Clients */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className="group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-violet-400 hover:border-b-violet-500 hover:shadow-[0_20px_40px_-10px_rgba(139,92,246,0.25)] transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] cursor-pointer overflow-hidden relative"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-violet-200/50 to-violet-100/10 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="bg-gradient-to-br from-violet-400 to-violet-500 p-3 rounded-2xl text-white border-2 border-violet-300/40 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-violet-500/30 transition-transform duration-300">
              <UserCheck className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-violet-600 uppercase tracking-widest font-mono">CLIENTS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Khách hàng / Đối tác</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-violet-700 font-extrabold bg-violet-50 px-2.5 py-1 rounded-xl border-2 border-violet-100">Hợp tác</span>
            <span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalClients} />
            </span>
          </div>
        </motion.div>

        {/* Card 3: Unpaid Accounts */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className="group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)] transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] cursor-pointer overflow-hidden relative"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-200/50 to-amber-100/10 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-3 rounded-2xl text-white border-2 border-amber-300/40 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 transition-transform duration-300">
              <Wallet className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-amber-600 uppercase tracking-widest font-mono">UNPAID STATS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Chưa đóng học phí</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-amber-700 font-extrabold bg-amber-50 px-2.5 py-1 rounded-xl border-2 border-amber-100">Cần thu</span>
            <span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={unpaidCount} />
            </span>
          </div>
        </motion.div>

        {/* Card 4: Total Capacity */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className="group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)] transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] cursor-pointer overflow-hidden relative"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-200/50 to-emerald-100/10 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="bg-gradient-to-br from-emerald-400 to-emerald-500 p-3 rounded-2xl text-white border-2 border-emerald-300/40 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-emerald-500/30 transition-transform duration-300">
              <Banknote className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-emerald-600 uppercase tracking-widest font-mono">FEE CAPACITY</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Tổng phí / buổi học</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-emerald-700 font-extrabold bg-emerald-50 px-2.5 py-1 rounded-xl border-2 border-emerald-100">Ước tính</span>
            <span className="text-3xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalFeeCapacity} isCurrency />
            </span>
          </div>
        </motion.div>
      </div>

      <StudentList 
        students={students}
        classes={classes}
        onUpdate={updateStudent}
        onDelete={handleDelete}
        onSelect={setSelectedStudent}
        onEdit={editStudent}
      />

      {selectedStudent && (
        <StudentDetail 
          student={selectedStudent}
          classes={classes}
          onClose={() => setSelectedStudent(null)}
          onEdit={editStudent}
          markClassesAsPaid={markClassesAsPaid}
        />
      )}
    </div>
  );
}
