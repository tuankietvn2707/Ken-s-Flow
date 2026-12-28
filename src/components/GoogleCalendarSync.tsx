import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'motion/react';
import { Calendar as CalendarIcon, ChevronDown, ChevronUp, Sparkles, Wand2, Flower2 } from 'lucide-react';
import { getCachedAccessToken, auth, googleCalendarProvider, setCachedAccessToken, setSigningIn, db } from '../firebase';
import { signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider } from 'firebase/auth';
import { doc, updateDoc, getDoc, setDoc, getDocFromCache } from 'firebase/firestore';
import { Student, StudentGroup, ClassSession, SyncedEvent } from '../types';
import { getGoogleCalendarColorId } from './StudentManagementUtils';
import { toast } from 'sonner';
import {
  CalendarAiMatch,
  CalendarEvent,
  CalendarMatchSource,
  getWeekStart,
  matchCalendarEventSmart,
} from './google-calendar/gcalTypes';
import { GoogleCalendarHeader } from './google-calendar/GoogleCalendarHeader';
import { GoogleCalendarDayGrid, MatchedEventItem } from './google-calendar/GoogleCalendarDayGrid';
import { GoogleCalendarModals } from './google-calendar/GoogleCalendarModals';
import { TetPanelGardenAccent } from './dashboard/TetBentoDecor';

interface Props {
  students?: Student[];
  groups?: StudentGroup[];
  classes?: ClassSession[];
  tutorName?: string;
  addClass?: (cls: ClassSession) => Promise<void>;
  updateStudent?: (student: Student, quiet?: boolean) => Promise<void>;
  isTetTheme?: boolean;
  isNationalDayTheme?: boolean;
  isChristmasTheme?: boolean;
}

interface ManualMatchOverride {
  matchType: 'group' | 'student' | 'none';
  targetId: string | null;
}

const AI_CACHE_STORAGE_PREFIX = 'tf_gcal_ai_matches_v2_';
const MANUAL_CACHE_STORAGE_PREFIX = 'tf_gcal_manual_matches_v1_';

function resolveEventTarget(
  event: CalendarEvent,
  students: Student[],
  groups: StudentGroup[],
  aiMatchMap: Record<string, CalendarAiMatch>,
  manualMatchMap: Record<string, ManualMatchOverride>,
  tutorName?: string
): {
  matchedGroup: StudentGroup | null;
  matchedStudent: Student | null;
  matchSource: CalendarMatchSource | null;
  matchReason: string;
  needsAi: boolean;
} {
  // 1. Explicit manual assignment or ignore by teacher
  const manual = manualMatchMap[event.id];
  if (manual) {
    if (manual.matchType === 'none') {
      return {
        matchedGroup: null,
        matchedStudent: null,
        matchSource: 'manual',
        matchReason: 'Đã ẩn khỏi lịch dạy',
        needsAi: false,
      };
    }
    if (manual.matchType === 'group' && manual.targetId) {
      const grp = groups.find((g) => g.id === manual.targetId) || null;
      if (grp) {
        return {
          matchedGroup: grp,
          matchedStudent: null,
          matchSource: 'manual',
          matchReason: `Đã gán thủ công vào nhóm "${grp.name}"`,
          needsAi: false,
        };
      }
    } else if (manual.matchType === 'student' && manual.targetId) {
      const std = students.find((s) => s.id === manual.targetId) || null;
      if (std) {
        return {
          matchedGroup: null,
          matchedStudent: std,
          matchSource: 'manual',
          matchReason: `Đã gán thủ công cho ${std.name}`,
          needsAi: false,
        };
      }
    }
  }

  // 2. Smart deterministic matching (handles group names, token sets, multi-member inference, and personal chore guard)
  const smart = matchCalendarEventSmart(event, students, groups, { tutorName });
  if (!smart.needsAi && (smart.matchedGroup || smart.matchedStudent)) {
    return {
      matchedGroup: smart.matchedGroup,
      matchedStudent: smart.matchedStudent,
      matchSource: smart.matchSource,
      matchReason: smart.reason,
      needsAi: false,
    };
  }

  // 3. AI matching result (resolves ambiguous names, nicknames, abbreviations, no-diacritic text)
  const aiMatch = aiMatchMap[event.id];
  if (aiMatch) {
    if (aiMatch.matchType === 'group' && aiMatch.targetId) {
      const grp = groups.find((g) => g.id === aiMatch.targetId) || null;
      if (grp) {
        return {
          matchedGroup: grp,
          matchedStudent: null,
          matchSource: 'ai',
          matchReason: aiMatch.reason || `AI ghép nhóm "${grp.name}"`,
          needsAi: false,
        };
      }
    }
    if (aiMatch.matchType === 'student' && aiMatch.targetId) {
      const std = students.find((s) => s.id === aiMatch.targetId) || null;
      if (std) {
        return {
          matchedGroup: null,
          matchedStudent: std,
          matchSource: 'ai',
          matchReason: aiMatch.reason || `AI nhận diện học viên ${std.name}`,
          needsAi: false,
        };
      }
    }
  }

  // 4. Fallback to smart match candidate if available
  if (smart.matchedGroup || smart.matchedStudent) {
    return {
      matchedGroup: smart.matchedGroup,
      matchedStudent: smart.matchedStudent,
      matchSource: smart.matchSource,
      matchReason: smart.reason,
      needsAi: smart.needsAi,
    };
  }

  return {
    matchedGroup: null,
    matchedStudent: null,
    matchSource: null,
    matchReason: '',
    needsAi: smart.needsAi,
  };
}

export default function GoogleCalendarSync({
  students = [],
  groups = [],
  classes = [],
  tutorName = '',
  addClass,
  updateStudent,
  isTetTheme = false,
  isNationalDayTheme = false,
  isChristmasTheme = false,
}: Props) {
  const effectiveTutorName = tutorName || auth.currentUser?.displayName || '';
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [firestoreLoading, setFirestoreLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isAiMatching, setIsAiMatching] = useState(false);
  const [error, setError] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(getCachedAccessToken());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [newSummary, setNewSummary] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [showCapacitorCalendarInfo, setShowCapacitorCalendarInfo] = useState(false);
  const [showUnmatchedPanel, setShowUnmatchedPanel] = useState(false);

  const [aiMatchMap, setAiMatchMap] = useState<Record<string, CalendarAiMatch>>({});
  const [manualMatchMap, setManualMatchMap] = useState<Record<string, ManualMatchOverride>>({});
  const lastAutoAiSignatureRef = useRef<string>('');

  const [recordingEvent, setRecordingEvent] = useState<{
    event: CalendarEvent;
    student?: Student;
    group?: StudentGroup;
    dateObj: Date;
  } | null>(null);
  const [recordTopic, setRecordTopic] = useState('');
  const [recordDuration, setRecordDuration] = useState(1);
  const [isRecordingSubmitting, setIsRecordingSubmitting] = useState(false);

  // Load cached AI & manual mappings for current tutor
  useEffect(() => {
    const uid = auth.currentUser?.uid || localStorage.getItem('tf_last_uid') || '';
    if (!uid) return;
    try {
      const savedAi = localStorage.getItem(`${AI_CACHE_STORAGE_PREFIX}${uid}`);
      if (savedAi) {
        const parsed = JSON.parse(savedAi);
        if (parsed && typeof parsed === 'object') setAiMatchMap(parsed);
      }
      const savedManual = localStorage.getItem(`${MANUAL_CACHE_STORAGE_PREFIX}${uid}`);
      if (savedManual) {
        const parsed = JSON.parse(savedManual);
        if (parsed && typeof parsed === 'object') setManualMatchMap(parsed);
      }
    } catch {}
  }, []);

  const persistAiMap = useCallback((nextMap: Record<string, CalendarAiMatch>) => {
    const uid = auth.currentUser?.uid || localStorage.getItem('tf_last_uid') || '';
    if (!uid) return;
    try {
      localStorage.setItem(`${AI_CACHE_STORAGE_PREFIX}${uid}`, JSON.stringify(nextMap));
    } catch {}
  }, []);

  const persistManualMap = useCallback((nextMap: Record<string, ManualMatchOverride>) => {
    const uid = auth.currentUser?.uid || localStorage.getItem('tf_last_uid') || '';
    if (!uid) return;
    try {
      localStorage.setItem(`${MANUAL_CACHE_STORAGE_PREFIX}${uid}`, JSON.stringify(nextMap));
    } catch {}
  }, []);

  const resolvedEvents = useMemo(() => {
    return events.map((event) => ({
      event,
      ...resolveEventTarget(event, students, groups, aiMatchMap, manualMatchMap, effectiveTutorName),
    }));
  }, [events, students, groups, aiMatchMap, manualMatchMap, effectiveTutorName]);

  const matchedEventsWithMeta: MatchedEventItem[] = useMemo(() => {
    return resolvedEvents
      .filter((item) => Boolean(item.matchedGroup || item.matchedStudent))
      .map(({ event, matchedGroup, matchedStudent, matchSource, matchReason }) => ({
        event,
        matchedGroup,
        matchedStudent,
        matchSource,
        matchReason,
      }));
  }, [resolvedEvents]);

  const unmatchedEvents = useMemo(() => {
    return resolvedEvents
      .filter((item) => !item.matchedGroup && !item.matchedStudent)
      .map((item) => item.event);
  }, [resolvedEvents]);

  const aiMatchedCount = useMemo(() => {
    return matchedEventsWithMeta.filter((m) => m.matchSource === 'ai' || m.matchSource === 'smart_group').length;
  }, [matchedEventsWithMeta]);

  const syncMatchedEventsToStudents = useCallback(
    async (
      targetEvents: CalendarEvent[],
      overrideAiMap: Record<string, CalendarAiMatch> = aiMatchMap,
      overrideManualMap: Record<string, ManualMatchOverride> = manualMatchMap
    ) => {
      if (!auth.currentUser || students.length === 0) return;
      const currentWeekStart = getWeekStart(new Date());

      if (targetEvents.length === 0) {
        for (const s of students) {
          const existingSyncedEvents = s.syncedEvents || [];
          const otherWeeksExisting = existingSyncedEvents.filter((e) => e.weekStart !== currentWeekStart);
          if (existingSyncedEvents.length !== otherWeeksExisting.length) {
            try {
              if (updateStudent) {
                await updateStudent({ ...s, syncedEvents: otherWeeksExisting }, true);
              } else if (auth.currentUser) {
                await updateDoc(doc(db, 'users', auth.currentUser.uid, 'students', s.id), {
                  syncedEvents: otherWeeksExisting,
                });
              }
            } catch (fbErr) {
              console.error(`Error clearing synced events for student ${s.id}:`, fbErr);
            }
          }
        }
        return;
      }

      const matchedEventsByStudentId: Record<string, CalendarEvent[]> = {};
      targetEvents.forEach((event) => {
        const resolved = resolveEventTarget(
          event,
          students,
          groups,
          overrideAiMap,
          overrideManualMap,
          effectiveTutorName
        );
        if (resolved.matchedGroup) {
          (resolved.matchedGroup.studentIds || []).forEach((sId) => {
            if (!matchedEventsByStudentId[sId]) matchedEventsByStudentId[sId] = [];
            if (!matchedEventsByStudentId[sId].some((e) => e.id === event.id)) {
              matchedEventsByStudentId[sId].push(event);
            }
          });
        } else if (resolved.matchedStudent) {
          const sId = resolved.matchedStudent.id;
          if (!matchedEventsByStudentId[sId]) matchedEventsByStudentId[sId] = [];
          if (!matchedEventsByStudentId[sId].some((e) => e.id === event.id)) {
            matchedEventsByStudentId[sId].push(event);
          }
        }
      });

      for (const s of students) {
        const matchedEventsForThisStudent = matchedEventsByStudentId[s.id] || [];
        const existingSyncedEvents = s.syncedEvents || [];
        const currentWeekExisting = existingSyncedEvents.filter((e) => e.weekStart === currentWeekStart);
        const otherWeeksExisting = existingSyncedEvents.filter((e) => e.weekStart !== currentWeekStart);

        const currentWeekNewSynced: SyncedEvent[] = matchedEventsForThisStudent.map((event) => {
          const existing = currentWeekExisting.find((e) => e.id === event.id);
          return {
            id: event.id,
            summary: event.summary,
            startDateTime: event.start.dateTime || event.start.date || '',
            endDateTime: event.end.dateTime || event.end.date || '',
            confirmed: existing ? existing.confirmed || false : false,
            confirmedAt: existing ? existing.confirmedAt || '' : '',
            weekStart: currentWeekStart,
          };
        });

        const newSyncedEvents = [...otherWeeksExisting, ...currentWeekNewSynced];
        if (JSON.stringify(newSyncedEvents) !== JSON.stringify(existingSyncedEvents)) {
          try {
            if (updateStudent) {
              await updateStudent({ ...s, syncedEvents: newSyncedEvents }, true);
            } else if (auth.currentUser) {
              await updateDoc(doc(db, 'users', auth.currentUser.uid, 'students', s.id), {
                syncedEvents: newSyncedEvents,
              });
            }
          } catch (fbErr) {
            console.error(`Error writing synced events for student ${s.id}:`, fbErr);
          }
        }
      }
    },
    [students, groups, aiMatchMap, manualMatchMap, updateStudent]
  );

  const runAiEventMatching = useCallback(
    async (
      targetEvents: CalendarEvent[],
      options: { forceAi?: boolean; silent?: boolean } = {}
    ): Promise<Record<string, CalendarAiMatch>> => {
      const { forceAi = false, silent = false } = options;
      if (targetEvents.length === 0 || (students.length === 0 && groups.length === 0)) {
        return aiMatchMap;
      }

      const candidates = forceAi
        ? targetEvents
        : targetEvents.filter((evt) => {
            if (manualMatchMap[evt.id]) return false;
            const smart = matchCalendarEventSmart(evt, students, groups, {
              tutorName: effectiveTutorName,
            });
            if (!smart.needsAi && (smart.matchedGroup || smart.matchedStudent || smart.reason)) return false;
            return !aiMatchMap[evt.id];
          });

      if (candidates.length === 0) {
        if (!silent) {
          toast.info('Tất cả sự kiện trong tuần đã được đối soát xong.');
        }
        return aiMatchMap;
      }

      setIsAiMatching(true);
      try {
        const res = await fetch('/api/calendar/match-events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            events: candidates.map((e) => ({
              id: e.id,
              summary: e.summary || '',
              description: e.description || '',
              location: e.location || '',
              start: e.start?.dateTime || e.start?.date || '',
              end: e.end?.dateTime || e.end?.date || '',
            })),
            groups: groups.map((g) => ({
              id: g.id,
              name: g.name,
              studentIds: g.studentIds || [],
              notes: g.notes || '',
            })),
            students: students.map((s) => ({
              id: s.id,
              name: s.name,
              firstName: s.firstName,
              lastName: s.lastName,
              classCode: s.classCode,
              goal: s.goal,
              schedule: s.schedule,
              notes: s.notes,
              status: s.status,
              role: s.role,
            })),
            tutorName: effectiveTutorName,
            forceAi,
          }),
        });

        if (!res.ok) {
          throw new Error('Không thể kết nối dịch vụ AI nhận diện lịch.');
        }

        const data = await res.json();
        const returnedMatches: CalendarAiMatch[] = Array.isArray(data?.matches) ? data.matches : [];

        const nextAiMap = { ...aiMatchMap };
        let newlyFoundCount = 0;
        for (const m of returnedMatches) {
          if (!m?.eventId) continue;
          const prev = nextAiMap[m.eventId];
          if (m.matchType !== 'none' && m.targetId && (!prev || prev.targetId !== m.targetId)) {
            newlyFoundCount++;
          }
          nextAiMap[m.eventId] = m;
        }

        setAiMatchMap(nextAiMap);
        persistAiMap(nextAiMap);

        await syncMatchedEventsToStudents(targetEvents, nextAiMap, manualMatchMap);

        if (!silent) {
          if (newlyFoundCount > 0) {
            toast.success(`AI đã nhận diện thêm ${newlyFoundCount} lịch học mới!`);
          } else {
            toast.info('AI đã quét xong — không phát hiện thêm lịch học trùng khớp mới.');
          }
        }
        return nextAiMap;
      } catch (err: any) {
        console.warn('[Calendar AI Match] Error:', err);
        if (!silent) {
          toast.error(err?.message || 'Lỗi khi quét nhận diện lịch bằng AI.');
        }
        return aiMatchMap;
      } finally {
        setIsAiMatching(false);
      }
    },
    [students, groups, aiMatchMap, manualMatchMap, persistAiMap, syncMatchedEventsToStudents]
  );

  // Auto-run AI matching whenever events or roster changes and there are unmatched/ambiguous events
  useEffect(() => {
    if (firestoreLoading || loading || events.length === 0) return;
    if (students.length === 0 && groups.length === 0) return;

    const pendingEvents = events.filter((evt) => {
      if (manualMatchMap[evt.id]) return false;
      const smart = matchCalendarEventSmart(evt, students, groups, {
        tutorName: effectiveTutorName,
      });
      if (!smart.needsAi && (smart.matchedGroup || smart.matchedStudent || smart.reason)) return false;
      return !aiMatchMap[evt.id];
    });

    if (pendingEvents.length === 0) return;

    const sig = `${pendingEvents.map((e) => `${e.id}:${e.summary}`).join('|')}__S${students.length}_G${groups.length}`;
    if (lastAutoAiSignatureRef.current === sig) return;
    lastAutoAiSignatureRef.current = sig;

    runAiEventMatching(events, { forceAi: false, silent: true });
  }, [events, students, groups, firestoreLoading, loading, aiMatchMap, manualMatchMap, runAiEventMatching]);

  const handleIgnoreMatchedEvent = async (e: React.MouseEvent, eventId: string) => {
    e.stopPropagation();
    const nextManualMap: Record<string, ManualMatchOverride> = {
      ...manualMatchMap,
      [eventId]: { matchType: 'none', targetId: null },
    };
    setManualMatchMap(nextManualMap);
    persistManualMap(nextManualMap);

    await syncMatchedEventsToStudents(events, aiMatchMap, nextManualMap);
    toast.success('Đã ẩn sự kiện cá nhân khỏi lịch dạy.');
  };

  const handleAssignUnmatchedEvent = async (eventId: string, selectedValue: string) => {
    if (!selectedValue) return;
    let override: ManualMatchOverride | null = null;
    if (selectedValue.startsWith('group:')) {
      override = { matchType: 'group', targetId: selectedValue.slice('group:'.length) };
    } else {
      override = { matchType: 'student', targetId: selectedValue };
    }

    const nextManualMap = { ...manualMatchMap, [eventId]: override };
    setManualMatchMap(nextManualMap);
    persistManualMap(nextManualMap);

    await syncMatchedEventsToStudents(events, aiMatchMap, nextManualMap);
    toast.success('Đã gán lịch học vào hệ thống thành công!');
  };

  const handleToggleConfirmEvent = async (
    eventId: string,
    studentOrGroupId: string,
    confirmed: boolean,
    isGroup = false
  ) => {
    const eventDetails = events.find((e) => e.id === eventId);
    const nowStr = new Date().toISOString();
    const currentWeekStart = getWeekStart(new Date());

    const applyUpdate = (list: SyncedEvent[]) => {
      let updated = [...list];
      if (eventDetails) {
        const existingIndex = updated.findIndex((e) => e.id === eventId);
        if (existingIndex >= 0) {
          updated[existingIndex] = { ...updated[existingIndex], confirmed, confirmedAt: confirmed ? nowStr : '' };
        } else {
          updated.push({
            id: eventId,
            summary: eventDetails.summary,
            startDateTime: eventDetails.start.dateTime || eventDetails.start.date || '',
            endDateTime: eventDetails.end.dateTime || eventDetails.end.date || '',
            weekStart: currentWeekStart,
            confirmed,
            confirmedAt: confirmed ? nowStr : '',
          });
        }
      } else {
        updated = updated.map((e) =>
          e.id === eventId ? { ...e, confirmed, confirmedAt: confirmed ? nowStr : '' } : e
        );
      }
      return updated;
    };

    if (isGroup) {
      const group = groups.find((g) => g.id === studentOrGroupId);
      if (!group) return;
      const uniqueStudentIds = Array.from(new Set((group.studentIds || []).filter(Boolean)));
      for (const sId of uniqueStudentIds) {
        const student = students.find((s) => s.id === sId);
        if (!student) continue;
        const updatedEvents = applyUpdate(student.syncedEvents || []);
        try {
          if (updateStudent) {
            await updateStudent({ ...student, syncedEvents: updatedEvents }, true);
          } else if (auth.currentUser) {
            await updateDoc(doc(db, 'users', auth.currentUser.uid, 'students', student.id), {
              syncedEvents: updatedEvents,
            });
          }
        } catch (err) {
          console.error(`Error updating group member ${student.name} event:`, err);
        }
      }
      toast.success(
        confirmed
          ? `Đã xác nhận lịch học cho tất cả thành viên nhóm "${group.name}"!`
          : `Đã hủy xác nhận lịch của nhóm "${group.name}".`
      );
      return;
    }

    const student = students.find((s) => s.id === studentOrGroupId);
    if (!student) return;
    const updatedEvents = applyUpdate(student.syncedEvents || []);
    try {
      if (updateStudent) {
        await updateStudent({ ...student, syncedEvents: updatedEvents });
      } else if (auth.currentUser) {
        await updateDoc(doc(db, 'users', auth.currentUser.uid, 'students', student.id), {
          syncedEvents: updatedEvents,
        });
      }
      toast.success(confirmed ? 'Xác nhận lịch học thành công!' : 'Đã hủy xác nhận lịch học.');
    } catch (err) {
      console.error('Error confirming event:', err);
      toast.error('Có lỗi xảy ra khi cập nhật trạng thái.');
    }
  };

  const handleConfirmAllEvents = async () => {
    if (!students || students.length === 0 || matchedEventsWithMeta.length === 0) return;
    let count = 0;
    const currentWeekStart = getWeekStart(new Date());

    for (const student of students) {
      const activeSyncedEvents = student.syncedEvents || [];
      const hasUnconfirmed = activeSyncedEvents.some((e) => e.weekStart === currentWeekStart && !e.confirmed);
      if (hasUnconfirmed) {
        const updatedEvents = activeSyncedEvents.map((e) => {
          if (e.weekStart === currentWeekStart && !e.confirmed) {
            count++;
            return { ...e, confirmed: true, confirmedAt: new Date().toISOString() };
          }
          return e;
        });
        try {
          if (updateStudent) {
            await updateStudent({ ...student, syncedEvents: updatedEvents });
          } else if (auth.currentUser) {
            await updateDoc(doc(db, 'users', auth.currentUser.uid, 'students', student.id), {
              syncedEvents: updatedEvents,
            });
          }
        } catch (err) {
          console.error(`Error confirming all events for student ${student.name}:`, err);
        }
      }
    }

    if (count > 0) {
      toast.success(`Đã tự động xác nhận ${count} lịch học của tuần này!`);
    } else {
      toast.info('Tất cả lịch học tuần này đã được xác nhận trước đó.');
    }
  };

  const fetchEvents = async () => {
    if (!accessToken) return;
    setLoading(true);
    setError('');
    try {
      const now = new Date();
      const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - dayOfWeek + 1);
      startOfWeek.setHours(0, 0, 0, 0);

      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(endOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${startOfWeek.toISOString()}&timeMax=${endOfWeek.toISOString()}&maxResults=100&orderBy=startTime&singleEvents=true`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setAccessToken(null);
          setCachedAccessToken(null);
          throw new Error(
            'Bạn cần đăng nhập lại và cấp quyền truy cập Lịch. Nếu đã cấp quyền mà vẫn lỗi, hãy đảm bảo bạn đã BẬT "Google Calendar API" trong Google Cloud Console dự án Firebase của bạn.'
          );
        }
        throw new Error('Lỗi đồng bộ dữ liệu: ' + res.status);
      }
      const data = await res.json();
      const fetchedItems: CalendarEvent[] = data.items || [];
      setEvents(fetchedItems);

      if (auth.currentUser) {
        try {
          const docRef = doc(db, 'users', auth.currentUser.uid, 'settings', 'googleCalendar');
          const syncedAt = new Date().toISOString();
          await setDoc(docRef, { events: fetchedItems, syncedAt }, { merge: true });
          setLastSyncedAt(syncedAt);
        } catch (dbErr) {
          console.error('Error saving events to Firestore:', dbErr);
        }
      }

      // Sync smart matches immediately, then let AI resolve any remaining ambiguous/unmatched events
      await syncMatchedEventsToStudents(fetchedItems, aiMatchMap, manualMatchMap);
      const hasPendingAi = fetchedItems.some((evt) => {
        if (manualMatchMap[evt.id]) return false;
        const smart = matchCalendarEventSmart(evt, students, groups, {
          tutorName: effectiveTutorName,
        });
        return (
          (smart.needsAi || (!smart.matchedGroup && !smart.matchedStudent && !smart.reason)) &&
          !aiMatchMap[evt.id]
        );
      });
      if (hasPendingAi) {
        await runAiEventMatching(fetchedItems, { forceAi: false, silent: true });
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Could not sync calendar events.');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectGoogle = async () => {
    const isCap =
      typeof window !== 'undefined' &&
      ((window as any).Capacitor ||
        window.location.protocol === 'capacitor:' ||
        (window.location.hostname === 'localhost' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)));

    if (isCap) {
      setShowCapacitorCalendarInfo(true);
      return;
    }

    setLoading(true);
    setSigningIn(true);
    setError('');
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    const hostname = typeof window !== 'undefined' ? window.location.hostname : 'hiện tại';

    try {
      const result = await signInWithPopup(auth, googleCalendarProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setCachedAccessToken(credential.accessToken);
        setAccessToken(credential.accessToken);
      }
    } catch (err: any) {
      console.warn('Google calendar connect popup error:', err);
      const errStr = String(err?.message || err?.code || '');
      if (err?.code === 'auth/unauthorized-domain' || errStr.includes('unauthorized-domain')) {
        setError(
          `Lỗi: Tên miền "${hostname}" chưa được thêm vào Firebase Authorized Domains. Vui lòng vào Firebase Console -> Authentication -> Settings -> Authorized domains và thêm tên miền "${hostname}".`
        );
      } else if (err?.code === 'auth/popup-closed-by-user' || errStr.includes('popup-closed-by-user')) {
        setError('Bạn đã đóng cửa sổ đăng nhập Google. Vui lòng bấm thử lại.');
      } else if (isInIframe) {
        setError('Đồng bộ Google Calendar bị hạn chế trong khung nhúng (Iframe/Preview). Vui lòng mở ứng dụng ở tab mới để kết nối.');
      } else if (
        err?.code === 'auth/operation-not-supported' ||
        err?.code === 'auth/popup-blocked' ||
        err?.code === 'auth/argument-error'
      ) {
        try {
          await signInWithRedirect(auth, googleCalendarProvider);
        } catch (redirectErr: any) {
          console.warn('Redirect connect safely caught:', redirectErr);
          setError(`Không thể kết nối Google Calendar (${err?.message || redirectErr?.message || 'Lỗi kết nối'}). Vui lòng thử lại.`);
        }
      } else {
        setError(err?.message || 'Không thể kết nối với Google.');
      }
    } finally {
      setLoading(false);
      setSigningIn(false);
    }
  };

  const deleteEvent = async (e: React.MouseEvent, eventId: string) => {
    e.preventDefault();
    if (!accessToken) return;
    if (!window.confirm('Bạn có chắc chắn muốn xóa lịch này không?')) return;
    try {
      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Không thể xóa sự kiện');
      fetchEvents();
    } catch (err) {
      console.error(err);
      toast.error('Đã xảy ra lỗi khi xóa sự kiện.');
    }
  };

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !newSummary || !newDate || !newStartTime || !newEndTime) return;
    try {
      const startDateTime = new Date(`${newDate}T${newStartTime}`);
      const endDateTime = new Date(`${newDate}T${newEndTime}`);

      const smart = matchCalendarEventSmart(newSummary, students, groups);
      const isExplicitGroup = selectedStudentId.startsWith('group:');
      const matchedStudent = !isExplicitGroup
        ? selectedStudentId
          ? students.find((s) => s.id === selectedStudentId)
          : !smart.matchedGroup
          ? smart.matchedStudent
          : undefined
        : undefined;
      const gcalColorId = getGoogleCalendarColorId(matchedStudent?.targetColor);

      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: newSummary,
          colorId: gcalColorId,
          start: { dateTime: startDateTime.toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
          end: { dateTime: endDateTime.toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
        }),
      });
      if (!res.ok) throw new Error('Không thể thêm sự kiện');
      toast.success('Đã thêm sự kiện lên Google Calendar!');
      setIsAddModalOpen(false);
      setSelectedStudentId('');
      setNewSummary('');
      setNewDate('');
      setNewStartTime('');
      setNewEndTime('');
      fetchEvents();
    } catch (err) {
      console.error(err);
      toast.error('Đã xảy ra lỗi khi thêm sự kiện.');
    }
  };

  const openRecordModal = (
    event: CalendarEvent,
    student: Student | undefined,
    group: StudentGroup | undefined,
    dateObj: Date
  ) => {
    if (!addClass) return;
    setRecordingEvent({ event, student, group, dateObj });
    setRecordTopic(event.summary);
    setRecordDuration(1);
  };

  const handleQuickRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addClass || !recordingEvent || isRecordingSubmitting) return;
    setIsRecordingSubmitting(true);
    try {
      const { event, student, group, dateObj } = recordingEvent;
      const yyyy = dateObj.getFullYear();
      const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
      const dd = String(dateObj.getDate()).padStart(2, '0');
      const isoDate = `${yyyy}-${mm}-${dd}`;
      const timeStr = event.start.dateTime ? dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';

      if (group) {
        const uniqueStudentIds = Array.from(new Set((group.studentIds || []).filter(Boolean))) as string[];
        if (uniqueStudentIds.length === 0) {
          toast.error('Nhóm này chưa có học viên nào!');
          return;
        }
        if (classes?.some((c) => c.groupId === group.id && c.date === isoDate && (!c.time || c.time === timeStr))) {
          toast.error('Buổi học nhóm này dường như đã được ghi nhận trên hệ thống rồi!');
          return;
        }
        const groupSessionId = `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const nowIso = new Date().toISOString();
        for (const mId of uniqueStudentIds) {
          await addClass({
            id: crypto.randomUUID(),
            studentId: mId,
            groupId: group.id,
            groupName: group.name,
            groupSessionId,
            type: 'class',
            date: isoDate,
            time: timeStr,
            topic: recordTopic,
            duration: recordDuration,
            isPaid: false,
            createdAt: nowIso,
          });
        }
        toast.success(`Đã ghi nhận buổi học cho ${uniqueStudentIds.length} học viên nhóm "${group.name}"!`);
        setRecordingEvent(null);
        return;
      }

      if (!student) return;
      if (classes?.some((c) => c.studentId === student.id && c.date === isoDate && (!c.time || c.time === timeStr))) {
        toast.error('Lớp học này dường như đã được ghi nhận vào hệ thống rồi!');
        return;
      }
      await addClass({
        id: crypto.randomUUID(),
        studentId: student.id,
        date: isoDate,
        time: timeStr,
        topic: recordTopic,
        duration: recordDuration,
        isPaid: false,
      });
      toast.success(`Đã ghi nhận lớp học cho ${student.name}!`);
      setRecordingEvent(null);
    } catch (err) {
      console.error('Error in handleQuickRecord:', err);
      toast.error('Có lỗi xảy ra khi ghi nhận!');
    } finally {
      setIsRecordingSubmitting(false);
    }
  };

  useEffect(() => {
    const loadSavedEvents = async (uid: string) => {
      try {
        const docRef = doc(db, 'users', uid, 'settings', 'googleCalendar');
        let docSnap: any;
        try {
          docSnap = await getDoc(docRef);
        } catch {
          try {
            docSnap = await getDocFromCache(docRef);
          } catch {
            docSnap = null;
          }
        }
        if (docSnap && docSnap.exists()) {
          const data = docSnap.data();
          if (data && Array.isArray(data.events)) {
            setEvents(data.events);
            if (data.syncedAt) setLastSyncedAt(data.syncedAt);
          }
        }
      } catch (err) {
        console.warn('Could not load saved calendar events from network or cache:', err);
      } finally {
        setFirestoreLoading(false);
      }
    };

    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) loadSavedEvents(user.uid);
      else setFirestoreLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const token = getCachedAccessToken();
      if (token && token !== accessToken) setAccessToken(token);
    }, 15000);
    return () => clearInterval(interval);
  }, [accessToken]);

  useEffect(() => {
    const handleRedirectResult = async () => {
      if (!auth || typeof auth.onAuthStateChanged !== 'function') return;
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          const credential = GoogleAuthProvider.credentialFromResult(result);
          if (credential?.accessToken) {
            setCachedAccessToken(credential.accessToken);
            setAccessToken(credential.accessToken);
            toast.success('Đồng bộ tài khoản Google thành công!');
          }
        }
      } catch (err: any) {
        console.warn('Passive getRedirectResult check safely ignored on mount:', err);
      }
    };
    handleRedirectResult();
  }, []);

  useEffect(() => {
    if (accessToken) fetchEvents();
  }, [accessToken]);

  const weekMetadata = useMemo(() => {
    const now = new Date();
    const todayDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek + 1);
    monday.setHours(0, 0, 0, 0);

    const dayLabels = [
      { short: 'Thứ 2', full: 'Thứ Hai' },
      { short: 'Thứ 3', full: 'Thứ Ba' },
      { short: 'Thứ 4', full: 'Thứ Tư' },
      { short: 'Thứ 5', full: 'Thứ Năm' },
      { short: 'Thứ 6', full: 'Thứ Sáu' },
      { short: 'Thứ 7', full: 'Thứ Bảy' },
      { short: 'Chủ Nhật', full: 'Chủ Nhật' },
    ];

    const days = dayLabels.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return {
        ...label,
        dateDisplay: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        dayNumber: String(d.getDate()).padStart(2, '0'),
        monthNumber: String(d.getMonth() + 1).padStart(2, '0'),
        isoDate,
        isToday: isoDate === todayDateStr,
      };
    });

    return { days, weekRangeDisplay: `${days[0].dateDisplay} – ${days[6].dateDisplay}/${monday.getFullYear()}` };
  }, []);

  const scheduleStats = useMemo(() => {
    let confirmedCount = 0;
    let recordedCount = 0;

    matchedEventsWithMeta.forEach(({ event, matchedGroup, matchedStudent }) => {
      const startStr = event.start.dateTime || event.start.date;
      const dateObj = startStr ? new Date(startStr) : new Date();
      const isoDate = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
      const timeStr = event.start.dateTime ? dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';

      const isConfirmed = matchedGroup
        ? matchedGroup.studentIds.length > 0 &&
          matchedGroup.studentIds.every((sId) => {
            const s = students.find((st) => st.id === sId);
            return s?.syncedEvents?.some((se) => se.id === event.id && se.confirmed);
          })
        : matchedStudent?.syncedEvents?.find((se) => se.id === event.id)?.confirmed || false;
      if (isConfirmed) confirmedCount++;

      const isRecorded = matchedGroup
        ? classes?.some((c) => c.groupId === matchedGroup.id && c.date === isoDate && (!c.time || c.time === timeStr))
        : matchedStudent
        ? classes?.some((c) => c.studentId === matchedStudent.id && c.date === isoDate && (!c.time || c.time === timeStr))
        : false;
      if (isRecorded) recordedCount++;
    });

    return {
      totalMatched: matchedEventsWithMeta.length,
      confirmedCount,
      recordedCount,
      pendingConfirmCount: Math.max(0, matchedEventsWithMeta.length - confirmedCount),
    };
  }, [matchedEventsWithMeta, students, classes]);

  if (firestoreLoading) {
    return (
      <div className="flex justify-center py-12">
        <div
          className={`animate-spin rounded-full h-8 w-8 border-b-2 ${
            isTetTheme ? 'border-[#aa291c]' : 'border-indigo-600'
          }`}
        ></div>
      </div>
    );
  }

  if (!accessToken && events.length === 0) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 flex flex-col gap-4 relative z-10">
        <div
          className={`dashboard-calendar rounded-[32px] p-6 lg:p-8 border-2 border-b-[8px] flex flex-col md:flex-row items-center justify-between gap-6 transition-all duration-300 relative overflow-hidden ${
            isTetTheme
              ? 'tet-calendar-frame bg-gradient-to-br from-[#fff5dc] via-[#fffbf0] to-[#fff4db] border-[#e7c488] border-b-[#c99649] shadow-[0_8px_24px_rgba(153,41,19,0.08)] hover:border-[#d99b44] hover:border-b-[#aa291c]'
              : 'bg-gradient-to-br from-indigo-50/40 via-purple-50/20 to-indigo-50/5 border-indigo-100 border-b-indigo-200 shadow-[0_4px_12px_rgba(99,102,241,0.04)] hover:shadow-[0_16px_32px_rgba(99,102,241,0.08)] hover:border-indigo-300 hover:border-b-indigo-400'
          }`}
        >
          {isTetTheme && (
            <>
              <div className="tet-chart-top-accent" aria-hidden="true" />
              <img
                src="/don-loc/xuan/dao-hong.svg"
                alt=""
                decoding="async"
                aria-hidden="true"
                className="pointer-events-none select-none absolute -right-4 -top-4 w-28 opacity-20 -rotate-12"
              />
              <img
                src="/don-loc/xuan/may-xuan.svg"
                alt=""
                decoding="async"
                aria-hidden="true"
                className="pointer-events-none select-none absolute left-4 -bottom-4 w-32 opacity-25"
              />
              <TetPanelGardenAccent />
            </>
          )}
          <div className="flex items-center gap-4 relative z-10">
            <div
              className={`border-2 p-3.5 rounded-2xl shadow-xs ${
                isTetTheme
                  ? 'bg-gradient-to-br from-[#aa291c] via-[#c32b19] to-[#d97706] border-[#f5c876]'
                  : 'bg-white border-slate-100'
              }`}
            >
              <CalendarIcon className={`w-6 h-6 ${isTetTheme ? 'text-[#fff6d6]' : 'text-indigo-500'}`} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className={`text-lg font-black tracking-tight ${isTetTheme ? 'text-[#8c1d13]' : 'text-slate-800'}`}>
                  Đồng bộ Google Calendar
                </h3>
                {isTetTheme && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#9b2116] bg-[#fff3d2] px-2.5 py-0.5 rounded-xl border border-[#e7ae5e]">
                    <Flower2 className="w-3 h-3 text-[#c32b19]" />
                    <span>Lịch Xuân Đinh Mùi 2027</span>
                  </span>
                )}
              </div>
              <p className={`text-sm mt-1 font-medium ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-500'}`}>
                Kết nối tài khoản Google để tự động lọc và nhận diện lịch dạy học viên/nhóm bằng AI trong tuần.
              </p>
            </div>
          </div>
          <button
            onClick={handleConnectGoogle}
            disabled={loading}
            className={`relative z-10 shrink-0 flex items-center justify-center gap-2.5 font-black px-6 py-3.5 rounded-2xl border-2 border-b-[5px] active:border-b-[2px] active:translate-y-[2px] shadow-sm transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${
              isTetTheme
                ? 'bg-[#fffdf6] hover:bg-[#fff2cf] text-[#7c291b] border-[#e7c488] border-b-[#c99649]'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 border-b-slate-300'
            }`}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {loading ? 'Đang kết nối...' : 'Tiếp tục với Google'}
          </button>
        </div>
        {error && (
          <div className="bg-rose-50 text-rose-600 px-4 py-3 rounded-xl text-sm border-2 border-rose-100 font-bold">
            {error}
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`dashboard-calendar mt-5 sm:mt-8 bg-white border-2 border-b-[6px] sm:border-b-[8px] shadow-[0_8px_24px_rgba(15,23,42,0.04)] rounded-[24px] sm:rounded-[32px] overflow-hidden transition-all duration-300 relative z-10 ${
        isTetTheme
          ? 'tet-calendar-frame border-[#e7c488] border-b-[#c99649] shadow-[0_10px_28px_rgba(153,41,19,0.09)] hover:border-[#d99b44]'
          : isChristmasTheme
            ? 'border-sky-200 border-b-sky-400 hover:border-sky-300'
            : isNationalDayTheme
              ? 'border-red-200 border-b-red-400/90 hover:border-red-300'
              : 'border-slate-200/90 border-b-slate-300 hover:border-slate-300'
      }`}
    >
      {isTetTheme && (
        <>
          <div className="tet-chart-top-accent" aria-hidden="true" />
          <TetPanelGardenAccent />
        </>
      )}

      <GoogleCalendarHeader
        isTetTheme={isTetTheme}
        isChristmasTheme={isChristmasTheme}
        isNationalDayTheme={isNationalDayTheme}
        weekRangeDisplay={weekMetadata.weekRangeDisplay}
        accessToken={accessToken}
        lastSyncedAt={lastSyncedAt}
        loading={loading}
        isAiMatching={isAiMatching}
        aiMatchedCount={aiMatchedCount}
        unmatchedCount={unmatchedEvents.length}
        totalEventsCount={events.length}
        matchedCount={matchedEventsWithMeta.length}
        scheduleStats={scheduleStats}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onSyncOrConnect={accessToken ? fetchEvents : handleConnectGoogle}
        onRunAiMatch={() => runAiEventMatching(events, { forceAi: true, silent: false })}
        onConfirmAllEvents={handleConfirmAllEvents}
      />

      <div className={`relative z-10 p-3 sm:p-6 space-y-4 ${isTetTheme ? 'bg-[#fdf4df]/45' : 'bg-slate-50/40'}`}>
        {loading && events.length === 0 ? (
          <div className="flex justify-center py-8">
            <div
              className={`animate-spin rounded-full h-8 w-8 border-b-2 ${
                isTetTheme ? 'border-[#aa291c]' : 'border-indigo-600'
              }`}
            ></div>
          </div>
        ) : error ? (
          <div className="text-center py-6">
            <p className="text-rose-500 font-medium bg-rose-50 inline-block px-4 py-2 rounded-lg">{error}</p>
          </div>
        ) : matchedEventsWithMeta.length === 0 ? (
          <div
            className={`text-center py-12 px-4 rounded-3xl border-2 border-dashed ${
              isTetTheme
                ? 'bg-[#fffdf7] border-[#e7c488]'
                : 'bg-white border-slate-200'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3 border ${
                isTetTheme
                  ? 'bg-[#fff3d2] text-[#aa291c] border-[#e7ae5e]'
                  : 'bg-indigo-50 text-indigo-500 border-indigo-100'
              }`}
            >
              {isTetTheme ? <Flower2 className="w-6 h-6" /> : <CalendarIcon className="w-6 h-6" />}
            </div>
            <p className={`font-extrabold text-base ${isTetTheme ? 'text-[#7c291b]' : 'text-slate-700'}`}>
              Chưa có lịch dạy nào khớp Học viên / Nhóm trong tuần này
            </p>
            <p className={`text-xs sm:text-sm mt-1 max-w-md mx-auto ${isTetTheme ? 'text-[#8e6d52]' : 'text-slate-400'}`}>
              Các lịch cá nhân hoặc việc cần làm không chứa tên Học viên / Nhóm học tập đã được tự động ẩn để bảng lịch luôn gọn gàng.
            </p>
            {events.length > 0 && (
              <button
                type="button"
                onClick={() => runAiEventMatching(events, { forceAi: true, silent: false })}
                disabled={isAiMatching}
                className={`mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer disabled:opacity-50 ${
                  isTetTheme
                    ? 'bg-gradient-to-r from-[#aa291c] to-[#c32b19] hover:from-[#8d1f14] hover:to-[#a82214]'
                    : 'bg-violet-600 hover:bg-violet-700'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>{isAiMatching ? 'Đang quét AI...' : 'Nhận diện lịch dạy bằng AI'}</span>
              </button>
            )}
          </div>
        ) : (
          <GoogleCalendarDayGrid
            weekDays={weekMetadata.days}
            matchedEventsWithMeta={matchedEventsWithMeta}
            students={students}
            classes={classes}
            accessToken={accessToken}
            isTetTheme={isTetTheme}
            isChristmasTheme={isChristmasTheme}
            isNationalDayTheme={isNationalDayTheme}
            canRecord={Boolean(addClass)}
            onOpenRecordModal={openRecordModal}
            onDeleteEvent={deleteEvent}
            onIgnoreEvent={handleIgnoreMatchedEvent}
            onToggleConfirmEvent={handleToggleConfirmEvent}
          />
        )}

        {/* Collapsible Unmatched Events Bar — ensures no group/student schedule silently disappears */}
        {unmatchedEvents.length > 0 && (
          <div
            className={`rounded-2xl border overflow-hidden ${
              isTetTheme
                ? 'border-[#e7c488] bg-[#fffdf7]'
                : 'border-slate-200/90 bg-white'
            }`}
          >
            <button
              type="button"
              onClick={() => setShowUnmatchedPanel((prev) => !prev)}
              className={`w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                isTetTheme ? 'hover:bg-[#fff6df]' : 'hover:bg-slate-50/80'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className={`w-4 h-4 shrink-0 ${isTetTheme ? 'text-[#c97a16]' : 'text-violet-500'}`} />
                <span className={`text-xs font-extrabold truncate ${isTetTheme ? 'text-[#74382a]' : 'text-slate-700'}`}>
                  Có {unmatchedEvents.length} sự kiện Google Calendar chưa ghép nhóm/học viên (đang tạm ẩn)
                </span>
              </div>
              <div className={`flex items-center gap-2 shrink-0 text-xs font-bold ${isTetTheme ? 'text-[#aa291c]' : 'text-indigo-600'}`}>
                <span>{showUnmatchedPanel ? 'Thu gọn' : 'Xem & gán nhanh'}</span>
                {showUnmatchedPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showUnmatchedPanel && (
              <div
                className={`border-t p-3 sm:p-4 space-y-2.5 ${
                  isTetTheme
                    ? 'border-[#f0d8ab] bg-[#fff8e7]/80'
                    : 'border-slate-100 bg-slate-50/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <p className={`text-[11px] font-medium ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-500'}`}>
                    Nếu có lịch dạy bị sót, bạn có thể bấm quét AI hoặc chọn trực tiếp Nhóm / Học viên để ghim vào bảng lịch.
                  </p>
                  <button
                    type="button"
                    onClick={() => runAiEventMatching(events, { forceAi: true, silent: false })}
                    disabled={isAiMatching}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-[11px] font-extrabold transition-colors cursor-pointer disabled:opacity-50 ${
                      isTetTheme
                        ? 'bg-[#aa291c] hover:bg-[#8d1f14]'
                        : 'bg-violet-600 hover:bg-violet-700'
                    }`}
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>{isAiMatching ? 'Đang quét AI...' : 'Quét lại tất cả bằng AI'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {unmatchedEvents.map((evt) => {
                    const startStr = evt.start?.dateTime || evt.start?.date || '';
                    const dObj = startStr ? new Date(startStr) : null;
                    const dateLabel =
                      dObj && !isNaN(dObj.getTime())
                        ? `${dObj.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })}${
                            evt.start?.dateTime
                              ? ` · ${dObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
                              : ''
                          }`
                        : '';

                    return (
                      <div
                        key={evt.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl border ${
                          isTetTheme
                            ? 'bg-[#fffdf7] border-[#ecd1a3]'
                            : 'bg-white border-slate-200/80'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className={`text-xs font-extrabold truncate ${isTetTheme ? 'text-[#613324]' : 'text-slate-800'}`}>
                            {evt.summary || '(Không có tiêu đề)'}
                          </div>
                          <div className={`text-[11px] font-semibold truncate ${isTetTheme ? 'text-[#967355]' : 'text-slate-400'}`}>
                            {dateLabel}
                            {evt.description ? ` — ${evt.description}` : ''}
                          </div>
                        </div>

                        <select
                          defaultValue=""
                          onChange={(e) => handleAssignUnmatchedEvent(evt.id, e.target.value)}
                          className={`text-xs font-bold border rounded-lg px-2.5 py-1.5 shrink-0 max-w-[200px] cursor-pointer focus:outline-none ${
                            isTetTheme
                              ? 'text-[#74382a] bg-[#fff8e7] border-[#e7c488] focus:border-[#aa291c]'
                              : 'text-slate-700 bg-slate-50 border-slate-200 focus:border-indigo-400'
                          }`}
                        >
                          <option value="" disabled>
                            -- Gán Nhóm / Học viên --
                          </option>
                          {groups.length > 0 && (
                            <optgroup label="Nhóm học">
                              {groups.map((g) => (
                                <option key={g.id} value={`group:${g.id}`}>
                                  [Nhóm] {g.name}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          <optgroup label="Học viên">
                            {students
                              .filter((s) => s.status !== 'inactive')
                              .map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                          </optgroup>
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <GoogleCalendarModals
        isTetTheme={isTetTheme}
        recordingEvent={recordingEvent}
        setRecordingEvent={setRecordingEvent}
        recordTopic={recordTopic}
        setRecordTopic={setRecordTopic}
        recordDuration={recordDuration}
        setRecordDuration={setRecordDuration}
        isRecordingSubmitting={isRecordingSubmitting}
        onQuickRecord={handleQuickRecord}
        isAddModalOpen={isAddModalOpen}
        setIsAddModalOpen={setIsAddModalOpen}
        students={students}
        groups={groups}
        selectedStudentId={selectedStudentId}
        setSelectedStudentId={setSelectedStudentId}
        newSummary={newSummary}
        setNewSummary={setNewSummary}
        newDate={newDate}
        setNewDate={setNewDate}
        newStartTime={newStartTime}
        setNewStartTime={setNewStartTime}
        newEndTime={newEndTime}
        setNewEndTime={setNewEndTime}
        onAddEvent={addEvent}
        showCapacitorCalendarInfo={showCapacitorCalendarInfo}
        setShowCapacitorCalendarInfo={setShowCapacitorCalendarInfo}
      />
    </motion.div>
  );
}
