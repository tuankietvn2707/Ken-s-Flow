import { AvatarPicker } from './student-detail/AvatarPicker';
import { portraitFor, suggestedPortrait } from '../lib/learnerAvatars';
import React, { useState, useEffect } from 'react';
import { Student } from '../types';
import { User, BookOpen, CreditCard, AlertCircle, Palette, Sparkles, Check, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import { soundEffects } from '../utils/soundEffects';
import { PASTEL_PALETTE, getPastelColorConfig } from './StudentManagementUtils';

interface Props {
  editingId: string | null;
  initialData?: Student | null;
  students: Student[];
  onClose: () => void;
  onAdd: (student: Student) => Promise<void> | void;
  onUpdate: (student: Student) => Promise<void> | void;
}

export default function StudentForm({ editingId, initialData, students, onClose, onAdd, onUpdate }: Props) {
  const [newId] = useState(() => crypto.randomUUID());
  const [choice, setChoice] = useState<string>();
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    role: 'student' as 'student' | 'client',
    birthYear: '',
    gender: 'Nam',
    phone: '',
    email: '',
    occupation: '',
    currentLevel: '',
    goal: '',
    targetColor: '#D0E8FF',
    fee: '',
    feeCycle: '8',
    schedule: '',
    notes: '',
    status: 'active' as 'active' | 'inactive'
  });

  useEffect(() => {
    soundEffects.playOpen();
  }, []);

  useEffect(() => {
    setChoice(undefined);
    if (initialData) {
      let fName = initialData.firstName || '';
      let lName = initialData.lastName || '';
      
      if (!fName && !lName && initialData.name) {
        const parts = (initialData.name || '').split(' ');
        fName = parts.pop() || '';
        lName = parts.join(' ');
      }

      setFormData({
        firstName: fName,
        lastName: lName,
        role: initialData.role || 'student',
        birthYear: initialData.birthYear?.toString() || '',
        gender: initialData.gender || 'Nam',
        phone: initialData.phone || '',
        email: initialData.email || '',
        occupation: initialData.occupation || initialData.background || '',
        currentLevel: initialData.currentLevel || '',
        goal: initialData.goal || '',
        targetColor: initialData.targetColor || '#D0E8FF',
        fee: initialData.fee ? new Intl.NumberFormat('vi-VN').format(initialData.fee) : '',
        feeCycle: initialData.feeCycle?.toString() || '8',
        schedule: initialData.schedule || '',
        notes: initialData.notes || '',
        status: initialData.status || 'active'
      });
    }
  }, [initialData?.id]);

  const avatar = choice ?? (initialData ? portraitFor(initialData) :
    suggestedPortrait({id:newId, birthYear:Number(formData.birthYear) || '', gender:formData.gender},
      new Set(students.map(s => portraitFor(s).id)))).id;

  const handleFeeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value) {
      const formatted = new Intl.NumberFormat('vi-VN').format(Number(value));
      setFormData({ ...formData, fee: formatted });
    } else {
      setFormData({ ...formData, fee: '' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError('');
    setFieldErrors({});
    
    const errors: Record<string, string> = {};
    const currentYear = new Date().getFullYear();

    if (!formData.firstName.trim()) errors.firstName = 'Please enter First Name.';
    if (!formData.lastName.trim()) errors.lastName = 'Please enter Last Name.';
    
    if (formData.birthYear && (Number(formData.birthYear) < 1950 || Number(formData.birthYear) > currentYear)) {
      errors.birthYear = 'Invalid birth year.';
    }

    if (formData.role !== 'client') {
      if (!formData.fee) {
        errors.fee = 'Please enter Fee per session.';
      } else {
        const rawFeeStr = formData.fee.replace(/\D/g, '');
        if (!rawFeeStr || Number(rawFeeStr) <= 0) {
          errors.fee = 'Fee must be greater than 0.';
        }
      }
    }
    
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please check the input. Some fields are invalid.');
      return;
    }
    
    const rawFee = formData.role === 'client' ? '' : formData.fee.replace(/\D/g, '');
    const feeValue = rawFee ? Number(rawFee) : 0;
    const fullName = `${formData.lastName} ${formData.firstName}`.trim();
    
    const studentData: Student = {
      id: editingId || newId,
      ...(!editingId || choice ? {profileAvatar: avatar} : {}),
      name: fullName,
      firstName: formData.firstName,
      lastName: formData.lastName,
      role: formData.role,
      order: editingId ? (students.find(s => s.id === editingId)?.order || 0) : students.length,
      birthYear: formData.birthYear ? Number(formData.birthYear) : '',
      gender: formData.gender,
      phone: formData.phone,
      email: formData.email,
      occupation: formData.occupation,
      currentLevel: formData.currentLevel,
      goal: formData.goal,
      targetColor: formData.targetColor,
      fee: feeValue,
      feeCycle: Number(formData.feeCycle) || 8,
      schedule: formData.schedule,
      notes: formData.notes,
      status: formData.status
    };

    setIsSubmitting(true);
    try {
      if (editingId) {
        await onUpdate(studentData);
      } else {
        await onAdd(studentData);
      }
      onClose();
      soundEffects.playSuccess();
    } catch (error) {
      setFormError('An error occurred, please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={editingId ? 'Edit Student Details' : 'Add New Student'}
      maxWidth="4xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting && (
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
            {editingId ? 'Save Changes' : 'Add Student'}
          </Button>
        </>
      }
    >
      <AnimatePresence>
        {formError && (
          <motion.div 
            initial={{ opacity: 0, height: 0, scale: 0.95 }}
            animate={{ opacity: 1, height: 'auto', scale: 1 }}
            exit={{ opacity: 0, height: 0, scale: 0.95 }}
            className="mb-4 p-3 bg-rose-50 text-rose-700 text-sm rounded-xl border border-rose-200 flex items-start gap-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-semibold">Error</p>
              <p>{formError}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <form id="student-form" onSubmit={handleSubmit} className="space-y-6" noValidate>
        <AvatarPicker value={avatar} onChange={setChoice} disabled={isSubmitting} />
        {/* Phần 1: Thông tin cơ bản */}
        <fieldset className="bg-sky-50/40 p-4 rounded-2xl border border-sky-300/30">
          <legend className="text-sm font-semibold text-sky-600 bg-sky-50 px-3 py-1 rounded-full mb-2 flex items-center">
            <User className="w-4 h-4 mr-1.5" />
            Part 1: Basic Info & Background
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mt-3">
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">First Name <span className="text-rose-500">*</span></label>
              <Input
                type="text"
                placeholder="e.g. John"
                value={formData.firstName}
                onChange={e => {
                  setFormData({...formData, firstName: e.target.value});
                  if (fieldErrors.firstName) setFieldErrors({...fieldErrors, firstName: ''});
                }}
                className={fieldErrors.firstName ? 'border-rose-500 focus-visible:ring-rose-500' : ''}
              />
              {fieldErrors.firstName && <p className="mt-1 text-xs text-rose-500">{fieldErrors.firstName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Last Name <span className="text-rose-500">*</span></label>
              <Input
                type="text"
                placeholder="e.g. Doe"
                value={formData.lastName}
                onChange={e => {
                  setFormData({...formData, lastName: e.target.value});
                  if (fieldErrors.lastName) setFieldErrors({...fieldErrors, lastName: ''});
                }}
                className={fieldErrors.lastName ? 'border-rose-500 focus-visible:ring-rose-500' : ''}
              />
              {fieldErrors.lastName && <p className="mt-1 text-xs text-rose-500">{fieldErrors.lastName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Birth Year</label>
              <Input
                type="number"
                placeholder="e.g. 2009"
                value={formData.birthYear}
                onChange={e => {
                  setFormData({...formData, birthYear: e.target.value});
                  if (fieldErrors.birthYear) setFieldErrors({...fieldErrors, birthYear: ''});
                }}
                className={fieldErrors.birthYear ? 'border-rose-500 focus-visible:ring-rose-500' : ''}
              />
              {fieldErrors.birthYear && <p className="mt-1 text-xs text-rose-500">{fieldErrors.birthYear}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Gender</label>
              <Select
                value={formData.gender}
                onChange={e => setFormData({...formData, gender: e.target.value})}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Phone Number</label>
              <Input
                type="tel"
                placeholder="e.g. 0912345678"
                value={formData.phone}
                onChange={e => setFormData({...formData, phone: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Email Address</label>
              <Input
                type="email"
                placeholder="e.g. email@example.com"
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Role / Service</label>
              <Select
                value={formData.role}
                onChange={e => setFormData({...formData, role: e.target.value as 'student' | 'client'})}
              >
                <option value="student">👨‍🎓 Student</option>
                <option value="client">✍️ Client</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Occupation / Background</label>
              <Input
                type="text"
                placeholder="e.g. Student, Employee..."
                value={formData.occupation}
                onChange={e => setFormData({...formData, occupation: e.target.value})}
              />
            </div>
          </div>
        </fieldset>

        {/* Phần 2: Hồ sơ Học thuật */}
        <fieldset className="bg-sky-50/40 p-4 rounded-2xl border border-sky-300/30">
          <legend className="text-sm font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full mb-2 flex items-center">
            <BookOpen className="w-4 h-4 mr-1.5" />
            Part 2: Academic Profile
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mt-3">
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Current Level</label>
              <Select
                value={formData.currentLevel}
                onChange={e => setFormData({...formData, currentLevel: e.target.value})}
              >
                <option value="">Select level...</option>
                <option value="Beginner">Beginner</option>
                <option value="A1">A1</option>
                <option value="A2">A2</option>
                <option value="B1">B1</option>
                <option value="B2">B2</option>
                <option value="C1">C1</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Learning Goal</label>
              <Input
                type="text"
                placeholder="e.g. VSTEP, IELTS, Communication..."
                value={formData.goal}
                onChange={e => setFormData({...formData, goal: e.target.value})}
              />
            </div>
            <div className="sm:col-span-2 mt-2 bg-white/70 p-3.5 rounded-2xl border border-sky-100 shadow-2xs">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-sky-950">
                  <Palette className="w-3.5 h-3.5 text-sky-600" />
                  Màu sắc Pastel đại diện (Google Calendar & Avatar)
                </label>
                <span className="text-[11px] font-semibold text-sky-700/80">
                  Tự động đồng bộ màu Google Calendar
                </span>
              </div>

              {/* Pastel Swatches Grid */}
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mb-3">
                {PASTEL_PALETTE.map(pastel => {
                  const isSelected = formData.targetColor?.toLowerCase() === pastel.hex.toLowerCase();
                  return (
                    <button
                      key={pastel.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, targetColor: pastel.hex })}
                      className={`relative flex items-center justify-center p-2 rounded-xl border-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-sky-600 scale-105 shadow-sm ring-2 ring-sky-200'
                          : 'border-slate-200/80 hover:border-slate-300 hover:scale-102'
                      }`}
                      style={{ backgroundColor: pastel.hex }}
                      title={`${pastel.name} - Google Calendar Code: ${pastel.colorId}`}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: pastel.lightHex }} />
                        {isSelected && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/10 rounded-[10px]">
                            <Check className="w-4 h-4 text-slate-800 stroke-[3]" />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Custom Color Input & Live Preview */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2.5 border-t border-sky-100/80">
                <div className="flex items-center gap-2">
                  <div className="relative flex items-center">
                    <input
                      type="color"
                      value={formData.targetColor || '#A0C4FF'}
                      onChange={e => setFormData({ ...formData, targetColor: e.target.value })}
                      className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0.5 bg-white"
                      title="Chọn màu pastel tùy thích"
                    />
                  </div>
                  <Input
                    type="text"
                    value={formData.targetColor || ''}
                    onChange={e => setFormData({ ...formData, targetColor: e.target.value })}
                    placeholder="#A0C4FF"
                    className="w-28 h-8 text-xs font-mono py-1 px-2 uppercase"
                  />
                  <span className="text-xs text-slate-500 font-medium hidden sm:inline">Màu tùy chỉnh (HEX)</span>
                </div>

                {/* Live Preview Tag */}
                {(() => {
                  const activeConfig = getPastelColorConfig(formData.targetColor);
                  return (
                    <div 
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-2xs self-start sm:self-auto transition-all"
                      style={{
                        backgroundColor: activeConfig.lightHex || `${formData.targetColor}20`,
                        borderColor: activeConfig.borderHex || `${formData.targetColor}50`,
                        color: activeConfig.textHex || '#1e293b'
                      }}
                    >
                      <span 
                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs border border-white" 
                        style={{ backgroundColor: formData.targetColor || '#A0C4FF' }} 
                      />
                      <span>Xem trước thẻ & Lịch: {formData.firstName || 'Học viên'}</span>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </fieldset>

        {/* Phần 3: Quản lý Tài chính & Ghi chú */}
        <fieldset className="bg-sky-50/40 p-4 rounded-2xl border border-sky-300/30">
          <legend className="text-sm font-semibold text-amber-600 bg-amber-50 px-3 py-1 rounded-full mb-2 flex items-center">
            <CreditCard className="w-4 h-4 mr-1.5" />
            {formData.role === 'client' ? 'Part 3: Configuration & Notes' : 'Part 3: Financial & Notes'}
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mt-3">
            {formData.role !== 'client' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-sky-900 mb-1">Fee per session (VND) <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="e.g. 200,000"
                      value={formData.fee}
                      onChange={e => {
                        handleFeeChange(e);
                        if (fieldErrors.fee) setFieldErrors({...fieldErrors, fee: ''});
                      }}
                      className={`pr-12 ${fieldErrors.fee ? 'border-rose-500 focus-visible:ring-rose-500' : ''}`}
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <span className="text-sky-700/80 sm:text-sm">VND</span>
                    </div>
                  </div>
                  {fieldErrors.fee && <p className="mt-1 text-xs text-rose-500">{fieldErrors.fee}</p>}
                  {initialData && (
                    <p className="mt-1.5 text-[11px] font-medium text-sky-700/80 leading-relaxed">
                      Thay đổi học phí chỉ áp dụng cho các buổi mới. Toàn bộ buổi đã ghi nhận trước đó sẽ tự động giữ nguyên đơn giá cũ.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-sky-900 mb-1">Payment Cycle</label>
                  <Select
                    value={formData.feeCycle}
                    onChange={e => setFormData({...formData, feeCycle: e.target.value})}
                  >
                    <option value="8">8 sessions/time</option>
                    <option value="12">12 sessions/time</option>
                  </Select>
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Preferred Schedule</label>
              <Input
                type="text"
                placeholder="e.g. Tue/Thu Evening"
                value={formData.schedule}
                onChange={e => setFormData({...formData, schedule: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-sky-900 mb-1">Status</label>
              <Select
                value={formData.status}
                onChange={e => setFormData({...formData, status: e.target.value as 'active' | 'inactive'})}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-sky-900 mb-1">Private Notes</label>
              <Textarea
                rows={3}
                placeholder="Notes on strengths, weaknesses, learning path..."
                value={formData.notes}
                onChange={e => setFormData({...formData, notes: e.target.value})}
              />
            </div>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
