import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { Student, ClassSession } from '../types';
import { BookOpen, Calendar, CheckCircle2, XCircle, AlertCircle, TrendingUp, Wallet } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  tutorId: string;
  studentId: string;
}

export default function StudentPortal({ tutorId, studentId }: Props) {
  const [student, setStudent] = useState<Student | null>(null);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPortalData = async () => {
      try {
        const studentRef = doc(db, `users/${tutorId}/students`, studentId);
        const studentSnap = await getDoc(studentRef);

        if (!studentSnap.exists()) {
          setError('Không tìm thấy thông tin học viên. Liên kết có thể không hợp lệ.');
          setLoading(false);
          return;
        }

        setStudent(studentSnap.data() as Student);

        const classesRef = collection(db, `users/${tutorId}/classes`);
        const q = query(classesRef, where('studentId', '==', studentId));
        const classesSnap = await getDocs(q);
        
        const classesData = classesSnap.docs.map(doc => doc.data() as ClassSession);
        // Sort descending by date
        classesData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setClasses(classesData);

      } catch (err: any) {
        console.error("Error fetching portal data:", err);
        setError('Đã xảy ra lỗi khi tải dữ liệu. Chi tiết: ' + (err?.message || 'Unknown error'));
      } finally {
        setLoading(false);
      }
    };

    fetchPortalData();
  }, [tutorId, studentId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-red-100 max-w-md w-full text-center">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Không thể truy cập</h2>
          <p className="text-slate-600 mb-6">{error}</p>
          <button 
            onClick={() => window.location.href = '/'}
            className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-medium transition-colors"
          >
            Quay lại trang chủ
          </button>
        </div>
      </div>
    );
  }

  const sortedClasses = [...classes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const unpaidClassesCount = classes.filter(c => !c.isPaid).length;
  const unpaidTotal = unpaidClassesCount * (student.fee || 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-12 font-sans selection:bg-sky-200">
      <div className="bg-sky-600 text-white pt-12 pb-24 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center justify-center p-3 bg-white/20 backdrop-blur-md rounded-2xl mb-4"
          >
            <BookOpen className="w-8 h-8 text-white" />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold mb-2"
          >
            Cổng Thông Tin Học Viên
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-sky-100 font-medium text-lg"
          >
            Chào mừng {student.name}!
          </motion.p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-16 relative z-20 space-y-6">
        {/* Tuition summary */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-3xl p-6 shadow-lg shadow-sky-900/5 border border-sky-50 flex flex-col md:flex-row items-center gap-6"
        >
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-slate-500 font-medium uppercase tracking-wider text-sm mb-1">Học phí chưa thanh toán</h2>
            <div className="text-4xl font-extrabold text-slate-800">
              {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)}
            </div>
          </div>
          <div className="h-16 w-px bg-slate-100 hidden md:block"></div>
          <div className="flex gap-4 md:flex-col lg:flex-row text-center">
            <div className="bg-sky-50 rounded-2xl p-4 min-w-[120px]">
              <div className="text-sky-800 font-bold text-2xl">{unpaidClassesCount}</div>
              <div className="text-sky-600/80 text-xs uppercase font-semibold mt-1">Buổi chưa đóng</div>
            </div>
            <div className="bg-emerald-50 rounded-2xl p-4 min-w-[120px]">
              <div className="text-emerald-800 font-bold text-2xl">{classes.filter(c => c.isPaid).length}</div>
              <div className="text-emerald-600/80 text-xs uppercase font-semibold mt-1">Buổi đã đóng</div>
            </div>
          </div>
        </motion.div>

        {/* Progress & Target */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-3xl p-6 shadow-lg shadow-sky-900/5 border border-sky-50"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-indigo-100 rounded-xl">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="font-bold text-lg text-slate-800">Mục tiêu & Trình độ</h3>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-slate-500 text-sm font-medium mb-1">Trình độ hiện tại</p>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium text-slate-700">
                  {student.currentLevel || 'Chưa cập nhật'}
                </div>
              </div>
              <div>
                <p className="text-slate-500 text-sm font-medium mb-1">Mục tiêu hướng tới</p>
                <div className="bg-indigo-50 p-3 rounded-xl border border-indigo-100 font-medium text-indigo-700 flex items-center gap-2">
                  <span>🎯</span> {student.goal || 'Chưa cập nhật'}
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-3xl p-6 shadow-lg shadow-sky-900/5 border border-sky-50"
          >
             <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-fuchsia-100 rounded-xl">
                <Calendar className="w-5 h-5 text-fuchsia-600" />
              </div>
              <h3 className="font-bold text-lg text-slate-800">Thông tin khóa học</h3>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-slate-500 text-sm font-medium mb-1">Lịch học</p>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium text-slate-700">
                  {student.schedule || 'Chưa cập nhật'}
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <p className="text-slate-500 text-sm font-medium mb-1">Học phí / Buổi</p>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium text-slate-700">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(student.fee || 0)}
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-slate-500 text-sm font-medium mb-1">Chu kỳ đóng</p>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium text-slate-700">
                    {student.feeCycle || 8} buổi
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Classes List */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-3xl shadow-lg shadow-sky-900/5 border border-sky-50 overflow-hidden"
        >
           <div className="p-6 border-b border-slate-100">
             <h3 className="font-bold text-xl text-slate-800">Lịch sử học tập</h3>
             <p className="text-slate-500 text-sm mt-1">Danh sách các buổi học và đánh giá.</p>
           </div>
           
           {sortedClasses.length === 0 ? (
             <div className="p-12 text-center">
               <BookOpen className="w-12 h-12 text-slate-200 mx-auto mb-3" />
               <p className="text-slate-500 font-medium">Chưa có buổi học nào được ghi nhận.</p>
             </div>
           ) : (
             <div className="divide-y divide-slate-100">
                {sortedClasses.map(cls => (
                  <div key={cls.id} className="p-6 hover:bg-slate-50 transition-colors">
                    <div className="flex flex-col md:flex-row md:items-start gap-4">
                      
                      <div className="md:w-32 flex-shrink-0">
                        <div className="font-bold text-slate-800 mb-1">{cls.date}</div>
                        <div className="flex items-center gap-1.5 text-sm font-medium">
                          {cls.isPaid ? (
                            <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-4 h-4"/> Đã đóng</span>
                          ) : (
                             <span className="text-amber-600 flex items-center gap-1"><AlertCircle className="w-4 h-4"/> Chưa đóng</span>
                          )}
                        </div>
                      </div>

                      <div className="flex-1">
                        <h4 className="font-bold text-lg text-slate-800 mb-2">{cls.topic}</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                           {cls.strengths && (
                             <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                               <p className="font-semibold text-emerald-800 mb-1">Điểm mạnh:</p>
                               <p className="text-slate-700">{cls.strengths}</p>
                             </div>
                           )}
                           {cls.weaknesses && (
                             <div className="bg-amber-50/50 p-3 rounded-xl border border-amber-100">
                               <p className="font-semibold text-amber-800 mb-1">Cần cải thiện:</p>
                               <p className="text-slate-700">{cls.weaknesses}</p>
                             </div>
                           )}
                           {cls.mistakes && (
                             <div className="bg-red-50/50 p-3 rounded-xl border border-red-100">
                               <p className="font-semibold text-red-800 mb-1">Lỗi sai:</p>
                               <p className="text-slate-700">{cls.mistakes}</p>
                             </div>
                           )}
                           {cls.remedies && (
                             <div className="bg-sky-50/50 p-3 rounded-xl border border-sky-100">
                               <p className="font-semibold text-sky-800 mb-1">Cách khắc phục:</p>
                               <p className="text-slate-700">{cls.remedies}</p>
                             </div>
                           )}
                        </div>
                      </div>

                    </div>
                  </div>
                ))}
             </div>
           )}
        </motion.div>
      </div>
      
      <div className="mt-12 text-center text-slate-400 text-sm pb-8">
        Được gửi từ <span className="font-semibold text-slate-500">TutorFlow</span>
      </div>
    </div>
  );
}
