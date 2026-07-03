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
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight drop-shadow-sm pb-1 animate-rainbow-text">Students Management</h1>
          <p className="text-slate-600 font-medium text-lg">Track information, goals, and status</p>
        </div>
        <Button
          onClick={() => setIsFormOpen(true)}
          className="bg-sky-600 hover:bg-sky-700 text-white shadow-md hover:shadow-[0_0_20px_rgba(2,132,199,0.4)] transition-all duration-300 rounded-[16px] h-12 px-6 group border border-sky-500/50 relative overflow-hidden btn-magnetic"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
          <Plus className="w-5 h-5 mr-2 group-hover:scale-110 group-hover:rotate-90 transition-all duration-300 relative z-10" />
          <span className="font-semibold text-[15px] relative z-10">Add Student</span>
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
