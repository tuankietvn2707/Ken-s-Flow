import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { db } from '../firebase';
import type { TimeSlot } from '../types/booking';
import { watchReservations } from '../services/booking/privateBookings';

const empty: TimeSlot[] = [];
export function useReservations(tutorId: string, studentId: string | null) {
  const [snapshot, setSnapshot] = useState<{
    tutorId: string;
    studentId: string | null;
    slots: TimeSlot[];
  }>();
  useEffect(() => {
    if (!tutorId || studentId === '') return;
    return watchReservations(
      db,
      tutorId,
      studentId,
      (slots) => setSnapshot({ tutorId, studentId, slots }),
      () => toast.error('Không tải được lịch đặt trước. Vui lòng tải lại trang.'),
    );
  }, [tutorId, studentId]);
  return snapshot?.tutorId === tutorId && snapshot.studentId === studentId ? snapshot.slots : empty;
}
