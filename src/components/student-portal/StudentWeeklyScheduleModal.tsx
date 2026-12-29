import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { Student } from '../../types';
import type { BookingWindowInfo } from '../../utils/bookingScheduleUtils';
import type { PortalTabType } from './StudentPortalUtils';
import type { WeekFilter, WeekSources } from './studentWeek';
import { DashboardBookingAndSchedule } from './dashboard/DashboardBookingAndSchedule';

interface Props extends WeekSources {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
  bookingWindow: BookingWindowInfo;
  modalScheduleWeekFilter: WeekFilter;
  setModalScheduleWeekFilter: (filter: WeekFilter) => void;
  isNationalDayActive: boolean;
  isTet: boolean;
  onGoToBookingTab: (tab: PortalTabType) => void;
}

export function StudentWeeklyScheduleModal(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (props.isOpen) dialog.current?.showModal();
  }, [props.isOpen]);
  if (!props.isOpen || typeof document === 'undefined') return null;
  const { student, isTet, isNationalDayActive, onClose } = props;
  return createPortal(
    <dialog
      ref={dialog}
      aria-label="Thời khóa biểu"
      className="portal-modal"
      data-portal-theme={isTet ? 'tet' : isNationalDayActive ? 'national-day' : 'default'}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex justify-between items-center px-4 py-3 font-black">
        Thời khóa biểu
        <button
          type="button"
          className="portal-expand"
          aria-label="Đóng thời khóa biểu"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>
      <DashboardBookingAndSchedule
        events={student.syncedEvents}
        fixedSchedule={student.schedule}
        currentBookingTime={props.currentBookingTime}
        classes={props.classes}
        studentBookedSlots={props.studentBookedSlots}
        bookingWindow={props.bookingWindow}
        filter={props.modalScheduleWeekFilter}
        onFilter={props.setModalScheduleWeekFilter}
        onBook={() => {
          onClose();
          props.onGoToBookingTab('booking');
        }}
      />
    </dialog>,
    document.body,
  );
}
