import React, { useState } from 'react';
import { Student, ClassSession, formatVND } from '../types';
import { Plus, Users, UserCheck, Wallet, Banknote, ArrowUpRight, BookOpen } from 'lucide-react';
import { motion } from 'motion/react';
import StudentForm from './StudentForm';
import StudentList from './StudentList';
import StudentDetail from './StudentDetail';
import { Button } from './ui/Button';
import { NumberTicker } from './ui/NumberTicker';
import { ThemeSettings } from './ThemeSettingsModal';
import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';

interface StudentManagementProps {
  students: Student[];
  addStudent: (student: Student) => void;
  updateStudent: (student: Student) => void;
  deleteStudent: (id: string) => void;
  classes: ClassSession[];
  markClassesAsPaid?: (studentId: string, classIds: string[], studentName: string, amount: number, unpaidSessions: number) => void;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
  onOpenMaterials?: () => void;
}

const StudentManagement: React.FC<StudentManagementProps> = ({ 
  students, 
  addStudent, 
  updateStudent, 
  deleteStudent, 
  classes, 
  markClassesAsPaid, 
  themeSettings, 
  setThemeSettings, 
  onOpenThemeSettings,
  onOpenMaterials
}: StudentManagementProps) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const handleOpenMaterialsManager = () => {
    window.open('/materials', '_blank', 'noopener,noreferrer');
  };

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

  return (
    <div className="space-y-8 pb-10 relative z-0 px-1 sm:px-2 pt-1">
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

      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.1 }}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
      >
        <div className="flex flex-col gap-1 items-start">
          <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${isNationalDayActive ? 'text-[#ffff00] font-black drop-shadow-md' : 'animate-rainbow-text text-3d-premium'}`}>Students Management</h1>
          <p className={`font-medium text-lg ${isNationalDayActive ? 'text-white/90 drop-shadow-sm' : 'text-slate-600'}`}>Track information, goals, and status</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto justify-start sm:justify-end flex-wrap sm:flex-nowrap">
          {/* Quản lý Giáo trình & Sách Lật 3D (FlipBuilder) */}
          <Button
            onClick={handleOpenMaterialsManager}
            className={`flex items-center gap-2 ${isNationalDayActive ? 'text-[#ffff00] bg-[#8a1713] hover:bg-[#b01e18] border-[#ffff00]/60 border-b-[#5a0e0b] shadow-[0_0_15px_rgba(255,255,0,0.3)]' : 'text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 border-indigo-700 border-b-indigo-900 shadow-indigo-500/20'} font-black h-12 px-5 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0 group`}
            title="Mở Quản lý Giáo trình dạy học & Trình lật sách 3D Flipbook"
          >
            <BookOpen className="w-5 h-5 shrink-0 text-indigo-200 group-hover:scale-110 transition-transform" />
            <span className="whitespace-nowrap">Quản lý Giáo trình (Flipbook)</span>
            <ArrowUpRight className="w-4 h-4 text-indigo-300 opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
          </Button>

          {/* Add Student Button */}
          <Button
            onClick={() => setIsFormOpen(true)}
            className={`flex items-center gap-2 ${isNationalDayActive ? 'text-[#ffff00] bg-[#da251d] hover:bg-[#eb2d25] hover:border-[#ffff00] hover:shadow-[0_0_15px_rgba(255,255,0,0.6)] border-[#b01e18] border-b-[#8a1713] shadow-[#da251d]/20' : 'text-white bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 shadow-sky-500/15'} font-black h-12 px-6 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0`}
          >
            <Plus className="w-5 h-5 shrink-0" />
            <span>Add Student</span>
          </Button>
        </div>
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
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] cursor-pointer overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-sky-200/50 to-sky-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-sky-300/40 group-hover:shadow-sky-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <Users className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayActive ? 'text-[#da251d]' : 'text-sky-600'} uppercase tracking-widest font-mono`}>ACTIVE STUDENTS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Học sinh hoạt động</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-2">

            <span className={`text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 border-red-100' : 'text-sky-700 bg-sky-50 border-sky-100'} font-extrabold px-2.5 py-1 rounded-xl border-2`}>Đang hoạt động</span>
            <div className="w-full flex justify-end">
<span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalActive} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 2: Total Clients */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-violet-400 hover:border-b-violet-500 hover:shadow-[0_20px_40px_-10px_rgba(139,92,246,0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] cursor-pointer overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-violet-200/50 to-violet-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-violet-400 to-violet-500 text-white border-violet-300/40 group-hover:shadow-violet-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <UserCheck className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayActive ? 'text-[#e5a800]' : 'text-violet-600'} uppercase tracking-widest font-mono`}>CLIENTS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Khách hàng / Đối tác</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-2">

            <span className={`text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 border-yellow-100' : 'text-violet-700 bg-violet-50 border-violet-100'} font-extrabold px-2.5 py-1 rounded-xl border-2`}>Hợp tác</span>
            <div className="w-full flex justify-end">
<span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalClients} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 3: Unpaid Accounts */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] cursor-pointer overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-amber-200/50 to-amber-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40 group-hover:shadow-amber-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <Wallet className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayActive ? 'text-[#da251d]' : 'text-amber-600'} uppercase tracking-widest font-mono`}>UNPAID STATS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Chưa đóng học phí</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-2">

            <span className={`text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 border-red-100' : 'text-amber-700 bg-amber-50 border-amber-100'} font-extrabold px-2.5 py-1 rounded-xl border-2`}>Cần thu</span>
            <div className="w-full flex justify-end">
<span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={unpaidCount} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 4: Total Capacity */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] cursor-pointer overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-emerald-200/50 to-emerald-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40 group-hover:shadow-emerald-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <Banknote className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayActive ? 'text-[#e5a800]' : 'text-emerald-600'} uppercase tracking-widest font-mono`}>FEE CAPACITY</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Tổng phí / buổi học</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-2">

            <span className={`text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 border-yellow-100' : 'text-emerald-700 bg-emerald-50 border-emerald-100'} font-extrabold px-2.5 py-1 rounded-xl border-2`}>Ước tính</span>
            <div className="w-full flex justify-end">
<span className="text-4xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalFeeCapacity} isCurrency />
            </span>
</div>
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
          onUpdateStudent={updateStudent}
          markClassesAsPaid={markClassesAsPaid}
        />
      )}
    </div>
  );
}

export default React.memo(StudentManagement);
