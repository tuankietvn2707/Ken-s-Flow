import React, { useState } from 'react';
import { Images } from 'lucide-react';
import { toast } from 'sonner';
import type { Student } from '../../types';
import { auth, db } from '../../firebase';
import { planPortraits } from '../../lib/learnerAvatars';
import { assignMissingAvatars } from '../../services/studentAvatars';
import { invalidateStudentDetailCache } from '../../services/tutorDetailService';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { LearnerAvatar } from '../ui/LearnerAvatar';

export function AssignAvatars({students}: {students: Student[]}) {
  const [plan, setPlan] = useState<ReturnType<typeof planPortraits>>([]);
  const [saving, setSaving] = useState(false);
  const close = () => { if (!saving) setPlan([]); };
  async function save() {
    const uid = auth.currentUser?.uid;
    if (!uid || saving) return;
    setSaving(true);
    try {
      const ids = await assignMissingAvatars(db, uid, plan.map(({student,portrait}) =>
        ({id:student.id, profileAvatar:portrait.id})));
      ids.forEach(id => invalidateStudentDetailCache(uid, id));
      setPlan([]);
      toast.success('Đã gán ảnh cho ' + ids.length + ' học viên.');
    } catch {
      toast.error('Chưa lưu được ảnh. Hãy thử lại khi có kết nối.');
    } finally { setSaving(false); }
  }
  return <>
    <Button variant="outline" className="h-12 rounded-2xl gap-2 bg-white text-sky-800" onClick={() => {
      const pending = planPortraits(students).slice(0, 100);
      if (!pending.length) toast.info('Tất cả hồ sơ đang hoạt động đều đã có ảnh riêng.');
      else setPlan(pending);
    }}><Images size={18}/>Gán ảnh</Button>
    {plan.length > 0 && <Modal isOpen onClose={close} maxWidth="md" title="Gán ảnh đại diện"
      description="Chỉ áp dụng cho hồ sơ đang hoạt động chưa có ảnh riêng. Bạn có thể đổi từng ảnh trong hồ sơ sau khi lưu."
      footer={<>
        <Button variant="ghost" onClick={close} disabled={saving}>Hủy</Button>
        <Button onClick={save} disabled={saving}>{saving ? 'Đang lưu…' : 'Gán ảnh cho ' + plan.length + ' học viên'}</Button>
      </>}>
      <div className="grid gap-2 sm:grid-cols-2">
        {plan.map(({student, portrait}) => (
          <div key={student.id} className="flex gap-3 items-center rounded-2xl border border-slate-100 p-2">
            <div className="size-12 shrink-0 rounded-xl">
              <LearnerAvatar student={{...student,profileAvatar:portrait.id}}/>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{student.name}</p>
              <p className="text-xs text-slate-500">{portrait.name}</p>
            </div>
          </div>
        ))}
      </div>
    </Modal>}
  </>;
}
