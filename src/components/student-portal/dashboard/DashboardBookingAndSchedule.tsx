import React, { useMemo } from 'react';
import { CalendarCheck, ArrowRight, CalendarDays, Clock3, Expand } from 'lucide-react';
import type { BookingWindowInfo } from '../../../utils/bookingScheduleUtils';
import { studentWeek, weekRange, type WeekFilter, type WeekSources } from '../studentWeek';

interface Props extends WeekSources {
  filter: WeekFilter;
  onFilter: (value: WeekFilter) => void;
  openSchedule?: (value: WeekFilter) => void;
  bookingWindow?: BookingWindowInfo;
  onBook: () => void;
  fixedSchedule?: string;
}

export function DashboardBookingAndSchedule({
  filter,
  onFilter,
  openSchedule,
  bookingWindow,
  onBook,
  fixedSchedule,
  currentBookingTime,
  classes,
  studentBookedSlots,
  events,
}: Props) {
  const { week, days, count } = useMemo(
    () => studentWeek({ currentBookingTime, bookingWindow, classes, studentBookedSlots, events }, filter),
    [currentBookingTime, bookingWindow, classes, studentBookedSlots, events, filter],
  );
  // The registration target can still be this week while next week's gate is closed.
  const nextReservations = useMemo(() => {
    if (filter !== 'current') return [];
    const next = studentWeek(
      {
        currentBookingTime,
        bookingWindow,
        classes: [],
        studentBookedSlots: studentBookedSlots.filter((s) => s.reservedByTutor),
      },
      'target',
    );
    return next.days.flatMap((day) =>
      day.lessons.filter(lesson => lesson.status === 'Đã đặt trước')
        .map((lesson) => ({ ...lesson, dayName: day.dayName })),
    );
  }, [filter, currentBookingTime, bookingWindow, studentBookedSlots]);
  const target = bookingWindow?.targetWeek;
  const booked =
    target &&
    studentBookedSlots.filter((s) => s.date >= target.startDateStr && s.date <= target.endDateStr)
      .length;
  return (
    <section className="portal-paper portal-schedule" aria-label="Lịch học trong tuần">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="portal-icon">
            <CalendarDays size={22} />
          </span>
          <div>
            <h2>Lịch học {filter === 'current' ? 'tuần này' : 'tuần sau'}</h2>
            <div className="portal-caption">
              {weekRange(week.startDateStr, week.endDateStr)} · {count} buổi
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="portal-switch">
            {(['current', 'target'] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => onFilter(key)}
              >
                {key === 'current' ? 'Tuần này' : 'Tuần sau'}
              </button>
            ))}
          </div>
          {openSchedule && (
            <button
              className="portal-expand"
              title="Phóng to thời khóa biểu"
              aria-label="Phóng to thời khóa biểu"
              onClick={() => openSchedule(filter)}
            >
              <Expand size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="portal-days" aria-hidden="true">
        {days.map((d) => (
          <div key={d.dateStr} data-today={d.today} data-lesson={!!d.lessons.length}>
            <span>{d.shortName}</span>
            <strong>{d.dateStr.slice(-2)}</strong>
          </div>
        ))}
      </div>
      <div aria-live="polite">
        {days.flatMap((day) =>
          day.lessons.map((lesson, i) => (
            <div className="portal-lesson" key={day.dateStr + i}>
              <div>
                <strong>{day.dayName}</strong>
                <div className="portal-caption">
                  {day.dateStr.slice(-2)}/{day.dateStr.slice(5, 7)}
                  {day.today && ' · Hôm nay'}
                </div>
              </div>
              <div>
                <strong className="portal-time">
                  <Clock3 size={15} />
                  {lesson.start || 'Chưa rõ giờ'}
                  {lesson.start && lesson.end && ' – ' + lesson.end}
                </strong>
                <div className="portal-caption">{lesson.title}</div>
              </div>
              <span className="portal-badge" data-reserved={lesson.status === 'Đã đặt trước'}>
                {lesson.status}
              </span>
            </div>
          )),
        )}
        {!count && (
          <p className="portal-empty">
            Chưa có buổi học {filter === 'current' ? 'tuần này' : 'tuần sau'}.
          </p>
        )}
      </div>
      {fixedSchedule && (!openSchedule || !count) && (
        <p className="portal-caption mt-3">
          <b>Lịch học cố định</b> · {fixedSchedule}
        </p>
      )}
      {nextReservations.length > 0 && (
        <section className="portal-reservations" aria-label="Lịch đặt trước tuần sau">
          <div className="flex items-center gap-2 font-black">
            <CalendarCheck size={18} /> Giáo viên đã đặt trước · Tuần sau
          </div>
          {nextReservations.map((lesson) => (
            <div
              key={lesson.date + lesson.start}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
            >
              <span>
                {lesson.dayName}, {lesson.date.slice(8)}/{lesson.date.slice(5, 7)}
              </span>
              <strong className="tabular-nums">
                {lesson.start} – {lesson.end}
              </strong>
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="portal-caption">Bạn không cần đăng ký lại.</span>
            <button
              type="button"
              className="font-black underline underline-offset-4"
              onClick={() => onFilter('target')}
            >
              Xem tuần sau
            </button>
          </div>
        </section>
      )}
      <div className="portal-booking">
        <div>
          {target && bookingWindow && (
            <>
              <b>
                Đăng ký tuần {target.weekNumber} · {bookingWindow.statusBadge}
              </b>
              <p className="portal-caption">
                {weekRange(target.startDateStr, target.endDateStr)} · Đã đăng ký {booked} ca
              </p>
              {bookingWindow.secondsRemaining > 0 && (
                <p className="portal-caption">
                  {bookingWindow.isOpen ? 'Chốt ca sau ' : 'Mở cổng sau '}
                  {bookingWindow.formattedCountdown}
                </p>
              )}
            </>
          )}
        </div>
        <button type="button" className="portal-cta" onClick={onBook}>
          {bookingWindow?.isOpen ? 'Đặt lịch học' : 'Xem ca học'} <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
