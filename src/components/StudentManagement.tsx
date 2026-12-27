import { AssignAvatars } from './student-detail/AssignAvatars';
import React, { useState } from 'react';
import { Student, StudentGroup, ClassSession, formatVND } from '../types';
import { Plus, Users, UserCheck, Wallet, Banknote, UserPlus, Layers, Edit2, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import StudentForm from './StudentForm';
import StudentList from './StudentList';
import StudentDetail from './StudentDetail';
import { GroupManagementModal } from './groups/GroupManagementModal';
import { Button } from './ui/Button';
import { NumberTicker } from './ui/NumberTicker';
import { ThemeSettings } from './ThemeSettingsModal';
import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';

interface StudentManagementProps {
  students: Student[];
  groups?: StudentGroup[];
  addGroup?: (group: StudentGroup) => void;
  updateGroup?: (group: StudentGroup) => void;
  deleteGroup?: (groupId: string) => void;
  addStudent: (student: Student) => void;
  updateStudent: (student: Student, quiet?: boolean, reportFailure?: boolean) => void | Promise<void>;
  deleteStudent: (id: string) => void;
  classes: ClassSession[];
  markClassesAsPaid?: (studentId: string, classIds: string[], studentName: string, amount: number, unpaidSessions: number) => void;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
}

const StudentManagement: React.FC<StudentManagementProps> = ({ 
  students, 
  groups = [],
  addGroup = () => {},
  updateGroup = () => {},
  deleteGroup = () => {},
  addStudent, 
  updateStudent, 
  deleteStudent, 
  classes, 
  markClassesAsPaid, 
  themeSettings, 
  setThemeSettings, 
  onOpenThemeSettings
}: StudentManagementProps) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [activeTabFilter, setActiveTabFilter] = useState<'all' | 'individual' | 'groups'>('all');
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
    const studentClasses = classes.filter(c => c.studentId === s.id && !c.isSupplementary);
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
        className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4"
      >
        <div className="flex flex-col gap-1 items-start">
          <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${isNationalDayActive ? 'text-[#ffff00] font-black drop-shadow-md' : 'animate-rainbow-text text-3d-premium'}`}>Students Management</h1>
          <p className={`font-medium text-lg ${isNationalDayActive ? 'text-white/90 drop-shadow-sm' : 'text-slate-600'}`}>Track information, goals, and status</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto justify-start sm:justify-end flex-wrap">
          <AssignAvatars students={students}/>
          {/* Group Management Button */}
          <Button
            onClick={() => setIsGroupModalOpen(true)}
            className={`flex items-center gap-2 font-black h-12 px-5 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0 ${
              isNationalDayActive 
                ? 'text-amber-200 bg-red-950/80 hover:bg-red-900 border-red-800 border-b-red-900' 
                : 'text-sky-800 bg-sky-50/90 hover:bg-sky-100 border-sky-200 border-b-sky-300'
            }`}
          >
            <Users className="w-5 h-5 shrink-0 text-sky-600" />
            <span>Quản lý lớp nhóm ({groups.length})</span>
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
          onUpdate={student => updateStudent(student, false, true)}
        />
      )}

      {/* 3D KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {/* Card 1: Active Students */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]'} transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] cursor-pointer overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-sky-200/50 to-sky-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          <div className="flex items-center gap-2 sm:gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-sky-300/40 group-hover:shadow-sky-500/30'} p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
              <Users className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] sm:text-xs font-black ${isNationalDayActive ? 'text-[#da251d]' : 'text-sky-600'} uppercase tracking-wider sm:tracking-widest font-mono block truncate`}>ACTIVE STUDENTS</span>
              <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">Học sinh hoạt động</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2">

            <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 border-red-100' : 'text-sky-700 bg-sky-50 border-sky-100'} font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}>Đang hoạt động</span>
            <div className="w-full flex justify-end">
<span className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalActive} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 2: Total Clients */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-violet-400 hover:border-b-violet-500 hover:shadow-[0_20px_40px_-10px_rgba(139,92,246,0.25)]'} transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] cursor-pointer overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-violet-200/50 to-violet-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          <div className="flex items-center gap-2 sm:gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-violet-400 to-violet-500 text-white border-violet-300/40 group-hover:shadow-violet-500/30'} p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
              <UserCheck className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] sm:text-xs font-black ${isNationalDayActive ? 'text-[#e5a800]' : 'text-violet-600'} uppercase tracking-wider sm:tracking-widest font-mono block truncate`}>CLIENTS</span>
              <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">Khách hàng / Đối tác</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2">

            <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 border-yellow-100' : 'text-violet-700 bg-violet-50 border-violet-100'} font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}>Hợp tác</span>
            <div className="w-full flex justify-end">
<span className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalClients} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 3: Unpaid Accounts */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)]'} transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] cursor-pointer overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-amber-200/50 to-amber-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          <div className="flex items-center gap-2 sm:gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40 group-hover:shadow-amber-500/30'} p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
              <Wallet className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] sm:text-xs font-black ${isNationalDayActive ? 'text-[#da251d]' : 'text-amber-600'} uppercase tracking-wider sm:tracking-widest font-mono block truncate`}>UNPAID STATS</span>
              <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">Chưa đóng học phí</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2">

            <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 border-red-100' : 'text-amber-700 bg-amber-50 border-amber-100'} font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}>Cần thu</span>
            <div className="w-full flex justify-end">
<span className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={unpaidCount} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 4: Total Capacity */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]'} transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] cursor-pointer overflow-hidden relative`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-emerald-200/50 to-emerald-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          <div className="flex items-center gap-2 sm:gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40 group-hover:shadow-emerald-500/30'} p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
              <Banknote className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] sm:text-xs font-black ${isNationalDayActive ? 'text-[#e5a800]' : 'text-emerald-600'} uppercase tracking-wider sm:tracking-widest font-mono block truncate`}>FEE CAPACITY</span>
              <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">Tổng phí / buổi học</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2">

            <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 border-yellow-100' : 'text-emerald-700 bg-emerald-50 border-emerald-100'} font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}>Ước tính</span>
            <div className="w-full flex justify-end">
<span className="text-xl sm:text-4xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight truncate">
              <NumberTicker value={totalFeeCapacity} isCurrency />
            </span>
</div>
</div>
        </motion.div>
      </div>

      {/* Tab Switcher: Tất cả / Kèm 1-1 / Lớp học nhóm */}
      {(() => {
        const groupedStudentIds = new Set(groups.flatMap(g => g.studentIds || []));
        const individualStudents = students.filter(s => !groupedStudentIds.has(s.id));
        const displayedStudents = activeTabFilter === 'individual' ? individualStudents : students;

        return (
          <>
            <div className="flex items-center gap-2 p-1.5 bg-slate-100/80 rounded-2xl border border-slate-200/80 w-full sm:w-fit overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTabFilter('all')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                  activeTabFilter === 'all'
                    ? 'bg-white text-slate-800 shadow-sm border border-slate-200/80'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Users className="w-4 h-4 text-sky-500" />
                <span>Tất cả học viên ({students.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTabFilter('individual')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                  activeTabFilter === 'individual'
                    ? 'bg-white text-slate-800 shadow-sm border border-slate-200/80'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <UserCheck className="w-4 h-4 text-emerald-500" />
                <span>Kèm 1-1 riêng lẻ ({individualStudents.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTabFilter('groups')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                  activeTabFilter === 'groups'
                    ? 'bg-white text-slate-800 shadow-sm border border-slate-200/80'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Layers className="w-4 h-4 text-amber-500" />
                <span>Lớp học nhóm ({groups.length})</span>
              </button>
            </div>

            {activeTabFilter === 'groups' ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black text-slate-800">Danh sách các Lớp học nhóm</h3>
                    <p className="text-xs font-semibold text-slate-500">Mỗi buổi học nhóm có học phí bằng tổng học phí các thành viên cộng lại</p>
                  </div>
                  <Button
                    onClick={() => setIsGroupModalOpen(true)}
                    className="text-white bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-4 border-b-sky-700 shadow-md font-black rounded-xl px-4 py-2 text-xs cursor-pointer active:scale-95 transition-all"
                  >
                    <Plus className="w-4 h-4 mr-1 stroke-[3]" />
                    <span>Tạo nhóm mới</span>
                  </Button>
                </div>

                {groups.length === 0 ? (
                  <div className="text-center py-12 px-4 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
                      <Layers className="w-7 h-7" />
                    </div>
                    <h4 className="text-base font-black text-slate-700">Chưa có lớp học nhóm</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
                      Bấm tạo nhóm để gom học viên học cùng giờ. Các em vẫn có trang cá nhân và theo dõi công nợ học phí độc lập.
                    </p>
                    <Button
                      onClick={() => setIsGroupModalOpen(true)}
                      className="text-white bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-4 border-b-sky-700 shadow-md font-black rounded-xl px-5 py-2 text-xs"
                    >
                      <Plus className="w-4 h-4 mr-1.5" />
                      Tạo nhóm học viên đầu tiên
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {groups.map(g => {
                      const memberStudents = (g.studentIds || [])
                        .map(id => students.find(s => s.id === id))
                        .filter(Boolean) as Student[];

                      const groupFee = memberStudents.reduce((sum, s) => sum + (s.fee || 0), 0);

                      return (
                        <div
                          key={g.id}
                          className="bg-white rounded-3xl border-2 border-slate-200 border-b-4 border-b-slate-300 p-5 space-y-4 shadow-sm hover:border-sky-300 transition-all flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <span className={`px-3 py-1 rounded-xl border text-xs font-black ${g.color || 'bg-sky-50 text-sky-700 border-sky-200'}`}>
                                {g.name}
                              </span>
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                                {memberStudents.length} học viên
                              </span>
                            </div>

                            {g.notes && (
                              <p className="text-xs text-slate-500 font-medium line-clamp-2">
                                {g.notes}
                              </p>
                            )}

                            {/* Group Fee Highlight */}
                            <div className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl flex items-center justify-between">
                              <div>
                                <span className="text-[10px] font-black text-amber-800 uppercase tracking-wider block">
                                  Học phí 1 buổi của nhóm
                                </span>
                                <span className="text-[11px] text-slate-500 font-semibold">
                                  Tổng {memberStudents.length} bạn cộng lại
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-base font-black font-mono text-amber-700 block">
                                  {formatVND(groupFee)}
                                </span>
                                <span className="text-[9px] text-slate-400 font-bold">/ buổi</span>
                              </div>
                            </div>

                            {/* Member names */}
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                Thành viên:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {memberStudents.map(m => (
                                  <span
                                    key={m.id}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200/60"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                                    {m.name}
                                    <span className="text-[10px] font-mono text-slate-400 font-normal">
                                      ({formatVND(m.fee)})
                                    </span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setIsGroupModalOpen(true)}
                              className="px-3 py-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer"
                            >
                              Chỉnh sửa & Thành viên
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <StudentList 
                students={displayedStudents}
                classes={classes}
                onUpdate={updateStudent}
                onDelete={handleDelete}
                onSelect={setSelectedStudent}
                onEdit={editStudent}
              />
            )}
          </>
        );
      })()}

      {selectedStudent && (
        <StudentDetail 
          student={students.find(s => s.id === selectedStudent.id) ?? selectedStudent}
          classes={classes}
          onClose={() => setSelectedStudent(null)}
          onEdit={editStudent}
          onUpdateStudent={updateStudent}
          markClassesAsPaid={markClassesAsPaid}
        />
      )}

      {/* Group Management Modal */}
      <GroupManagementModal
        isOpen={isGroupModalOpen}
        onClose={() => setIsGroupModalOpen(false)}
        groups={groups}
        students={students}
        onAddGroup={addGroup}
        onUpdateGroup={updateGroup}
        onDeleteGroup={deleteGroup}
        isNationalDayTheme={isNationalDayActive}
      />
    </div>
  );
}

export default React.memo(StudentManagement);
