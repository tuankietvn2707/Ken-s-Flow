import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar as CalendarIcon, RefreshCw, Clock, ExternalLink, Plus, Trash2, X, Check, CheckCircle2, AlertTriangle, Smartphone } from 'lucide-react';
import { getCachedAccessToken, auth, googleCalendarProvider, setCachedAccessToken, setSigningIn, db } from '../firebase';
import { signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider } from 'firebase/auth';
import { doc, updateDoc, getDoc, setDoc, getDocFromCache } from 'firebase/firestore';
import { Student, StudentGroup, ClassSession, SyncedEvent } from '../types';
import { getAvatarColor, PASTEL_PALETTE, getPastelColorConfig, getGoogleCalendarColorId } from './StudentManagementUtils';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { toast } from 'sonner';

interface CalendarEvent {
  id: string;
  summary: string;
  colorId?: string;
  start: {
    dateTime?: string;
    date?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
  };
  htmlLink: string;
}

interface Props {
  students?: Student[];
  groups?: StudentGroup[];
  classes?: ClassSession[];
  addClass?: (cls: ClassSession) => Promise<void>;
  updateStudent?: (student: Student, quiet?: boolean) => Promise<void>;
  isNationalDayTheme?: boolean;
}

export default function GoogleCalendarSync({ students = [], groups = [], classes = [], addClass, updateStudent, isNationalDayTheme = false }: Props) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [firestoreLoading, setFirestoreLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(getCachedAccessToken());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [newSummary, setNewSummary] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [showCapacitorCalendarInfo, setShowCapacitorCalendarInfo] = useState(false);
  
  const [recordingEvent, setRecordingEvent] = useState<{ event: CalendarEvent, student?: Student, group?: StudentGroup, dateObj: Date } | null>(null);
  const [recordTopic, setRecordTopic] = useState('');
  const [recordDuration, setRecordDuration] = useState(1);
  const [isRecordingSubmitting, setIsRecordingSubmitting] = useState(false);

  // Nhận diện nhóm học viên từ tiêu đề lịch Google Calendar
  const getMatchedGroup = (summary?: string) => {
    if (!summary || !groups.length) return null;
    const normalizeStr = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/đ/g, "d").trim();
    const lowerSummary = normalizeStr(summary);
    
    return groups.find(g => {
      const gName = normalizeStr(g.name);
      if (!gName) return false;
      return lowerSummary.includes(gName);
    }) || null;
  };

  // Tính năng được coi như "AI matching" - nhận diện từ khoá thông minh dựa trên danh sách sinh viên
  const getMatchedStudent = (summary?: string) => {
    if (!summary || !students.length) return null;
    
    // Normalize both strings to remove Vietnamese accents for better matching
    const normalizeStr = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/đ/g, "d");
    
    const lowerSummary = normalizeStr(summary);
    
    const matchedStudent = students.find(s => {
      const name = normalizeStr(s.name);
      const full = normalizeStr(`${s.lastName || ''} ${s.firstName || ''}`.trim());
      
      const createWordRegex = (word: string) => {
        if (!word) return null;
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i');
      };

      // Extract all possible 2+ word combinations from a string
      // e.g. "doan thanh phat" => ["doan thanh phat", "doan thanh", "thanh phat"]
      const getCombinations = (str: string) => {
        const words = str.split(/\s+/).filter(Boolean);
        const combs: string[] = [];
        if (words.length >= 2) {
            combs.push(words.join(' ')); // Full match
            // Adding 2-word combinations if length >= 3
            if (words.length >= 3) {
               combs.push(words.slice(-2).join(' ')); // Last two words (e.g. Thanh Phat)
               combs.push(words.slice(0, 2).join(' ')); // First two words
            }
        } else if (words.length === 1) {
            combs.push(words[0]);
        }
        return combs;
      };

      const nameCombinations = getCombinations(name);
      const fullCombinations = getCombinations(full);
      
      const allCombs = Array.from(new Set([...nameCombinations, ...fullCombinations]));

      return allCombs.some(comb => {
        const regex = createWordRegex(comb);
        return regex && regex.test(lowerSummary);
      });
    });

    return matchedStudent || null;
  };

  const matchEventColor = (matchedStudent: Student | null) => {
    if (matchedStudent) {
      const avatarColorStr = getAvatarColor(matchedStudent.id);
      const colorMatch = avatarColorStr.match(/text-([a-z]+)-600/);
      if (colorMatch) {
         return colorMatch[1]; 
      }
    }
    return null;
  };

  const getWeekStart = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    
    const year = monday.getFullYear();
    const month = String(monday.getMonth() + 1).padStart(2, '0');
    const dayStr = String(monday.getDate()).padStart(2, '0');
    return `${year}-${month}-${dayStr}`;
  };

  const handleToggleConfirmEvent = async (eventId: string, studentOrGroupId: string, confirmed: boolean, isGroup = false) => {
    const eventDetails = events.find(e => e.id === eventId);
    const nowStr = new Date().toISOString();
    const currentWeekStart = getWeekStart(new Date());

    if (isGroup) {
      const group = groups.find(g => g.id === studentOrGroupId);
      if (!group) return;

      const uniqueStudentIds = Array.from(new Set((group.studentIds || []).filter(Boolean)));
      for (const sId of uniqueStudentIds) {
        const student = students.find(s => s.id === sId);
        if (!student) continue;

        let updatedEvents = student.syncedEvents ? [...student.syncedEvents] : [];
        if (eventDetails) {
          const existingIndex = updatedEvents.findIndex(e => e.id === eventId);
          if (existingIndex >= 0) {
            updatedEvents[existingIndex] = {
              ...updatedEvents[existingIndex],
              confirmed,
              confirmedAt: confirmed ? nowStr : ''
            };
          } else {
            updatedEvents.push({
              id: eventId,
              summary: eventDetails.summary,
              startDateTime: eventDetails.start.dateTime || eventDetails.start.date || '',
              endDateTime: eventDetails.end.dateTime || eventDetails.end.date || '',
              weekStart: currentWeekStart,
              confirmed,
              confirmedAt: confirmed ? nowStr : ''
            });
          }
        } else {
          updatedEvents = updatedEvents.map(e => {
            if (e.id === eventId) {
              return { ...e, confirmed, confirmedAt: confirmed ? nowStr : '' };
            }
            return e;
          });
        }

        try {
          if (updateStudent) {
            await updateStudent({ ...student, syncedEvents: updatedEvents }, true);
          } else if (auth.currentUser) {
            const studentRef = doc(db, 'users', auth.currentUser.uid, 'students', student.id);
            await updateDoc(studentRef, { syncedEvents: updatedEvents });
          }
        } catch (err) {
          console.error(`Error updating group member ${student.name} event:`, err);
        }
      }

      toast.success(confirmed ? `Đã xác nhận lịch học cho tất cả thành viên nhóm "${group.name}"!` : `Đã hủy xác nhận lịch của nhóm "${group.name}".`);
      return;
    }

    const student = students.find(s => s.id === studentOrGroupId);
    if (!student) return;

    let updatedEvents = student.syncedEvents ? [...student.syncedEvents] : [];
    
    if (eventDetails) {
      const existingIndex = updatedEvents.findIndex(e => e.id === eventId);
      if (existingIndex >= 0) {
        updatedEvents[existingIndex] = {
          ...updatedEvents[existingIndex],
          confirmed,
          confirmedAt: confirmed ? nowStr : ''
        };
      } else {
        updatedEvents.push({
          id: eventId,
          summary: eventDetails.summary,
          startDateTime: eventDetails.start.dateTime || eventDetails.start.date || '',
          endDateTime: eventDetails.end.dateTime || eventDetails.end.date || '',
          weekStart: currentWeekStart,
          confirmed,
          confirmedAt: confirmed ? nowStr : ''
        });
      }
    } else {
      // Fallback if event is somehow not in the current events list but exists in syncedEvents
      updatedEvents = updatedEvents.map(e => {
        if (e.id === eventId) {
          return {
            ...e,
            confirmed,
            confirmedAt: confirmed ? nowStr : ''
          };
        }
        return e;
      });
    }

    try {
      if (updateStudent) {
        await updateStudent({
          ...student,
          syncedEvents: updatedEvents
        });
      } else if (auth.currentUser) {
        const studentRef = doc(db, 'users', auth.currentUser.uid, 'students', student.id);
        await updateDoc(studentRef, { syncedEvents: updatedEvents });
      }
      toast.success(confirmed ? 'Xác nhận lịch học thành công!' : 'Đã hủy xác nhận lịch học.');
    } catch (err) {
      console.error('Error confirming event:', err);
      toast.error('Có lỗi xảy ra khi cập nhật trạng thái.');
    }
  };

  const handleConfirmAllEvents = async () => {
    if (!students || students.length === 0 || events.length === 0) return;
    
    let count = 0;
    const currentWeekStart = getWeekStart(new Date());

    for (const student of students) {
      const activeSyncedEvents = student.syncedEvents || [];
      const hasUnconfirmed = activeSyncedEvents.some(e => e.weekStart === currentWeekStart && !e.confirmed);
      
      if (hasUnconfirmed) {
        const updatedEvents = activeSyncedEvents.map(e => {
          if (e.weekStart === currentWeekStart && !e.confirmed) {
            count++;
            return {
              ...e,
              confirmed: true,
              confirmedAt: new Date().toISOString()
            };
          }
          return e;
        });

        try {
          if (updateStudent) {
            await updateStudent({
              ...student,
              syncedEvents: updatedEvents
            });
          } else if (auth.currentUser) {
            const studentRef = doc(db, 'users', auth.currentUser.uid, 'students', student.id);
            await updateDoc(studentRef, { syncedEvents: updatedEvents });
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

      const timeMin = startOfWeek.toISOString();
      const timeMax = endOfWeek.toISOString();

      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&timeMax=${timeMax}&maxResults=100&orderBy=startTime&singleEvents=true`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setAccessToken(null);
          setCachedAccessToken(null);
          throw new Error('Bạn cần đăng nhập lại và cấp quyền truy cập Lịch. Nếu đã cấp quyền mà vẫn lỗi, hãy đảm bảo bạn đã BẬT "Google Calendar API" trong Google Cloud Console dự án Firebase của bạn.');
        }
        throw new Error('Lỗi đồng bộ dữ liệu: ' + res.status);
      }
      const data = await res.json();
      const fetchedItems = data.items || [];
      setEvents(fetchedItems);

      // Save fetched events to Firestore for offline persistence across devices
      if (auth.currentUser) {
        try {
          const docRef = doc(db, 'users', auth.currentUser.uid, 'settings', 'googleCalendar');
          const syncedAt = new Date().toISOString();
          await setDoc(docRef, {
            events: fetchedItems,
            syncedAt
          }, { merge: true });
          setLastSyncedAt(syncedAt);
        } catch (dbErr) {
          console.error('Error saving events to Firestore:', dbErr);
        }
      }

      const currentWeekStart = getWeekStart(new Date());

      // Synced events logic
      if (fetchedItems.length > 0 && students.length > 0 && auth.currentUser) {
        // Group matched events by student ID (both directly and via groups)
        const matchedEventsByStudentId: Record<string, CalendarEvent[]> = {};
        fetchedItems.forEach((event: CalendarEvent) => {
          const matchedGroup = getMatchedGroup(event.summary);
          if (matchedGroup) {
            matchedGroup.studentIds.forEach(sId => {
              if (!matchedEventsByStudentId[sId]) {
                matchedEventsByStudentId[sId] = [];
              }
              if (!matchedEventsByStudentId[sId].some(e => e.id === event.id)) {
                matchedEventsByStudentId[sId].push(event);
              }
            });
          } else {
            const matchedStudent = getMatchedStudent(event.summary);
            if (matchedStudent) {
              if (!matchedEventsByStudentId[matchedStudent.id]) {
                matchedEventsByStudentId[matchedStudent.id] = [];
              }
              if (!matchedEventsByStudentId[matchedStudent.id].some(e => e.id === event.id)) {
                matchedEventsByStudentId[matchedStudent.id].push(event);
              }
            }
          }
        });
        
        // For each student, construct their syncedEvents array
        for (const s of students) {
          const matchedEventsForThisStudent = matchedEventsByStudentId[s.id] || [];
          const existingSyncedEvents = s.syncedEvents || [];
          
          // Filter out existing events that are from the current week start (to preserve confirmations)
          const currentWeekExisting = existingSyncedEvents.filter(e => e.weekStart === currentWeekStart);
          const otherWeeksExisting = existingSyncedEvents.filter(e => e.weekStart !== currentWeekStart);
          
          const currentWeekNewSynced: SyncedEvent[] = matchedEventsForThisStudent.map(event => {
            const startStr = event.start.dateTime || event.start.date || '';
            const endStr = event.end.dateTime || event.end.date || '';
            
            const existing = currentWeekExisting.find(e => e.id === event.id);
            return {
              id: event.id,
              summary: event.summary,
              startDateTime: startStr,
              endDateTime: endStr,
              confirmed: existing ? (existing.confirmed || false) : false,
              confirmedAt: existing ? (existing.confirmedAt || '') : '',
              weekStart: currentWeekStart
            };
          });
          
          const newSyncedEvents = [...otherWeeksExisting, ...currentWeekNewSynced];
          
          // Only update if changed
          const hasChanged = JSON.stringify(newSyncedEvents) !== JSON.stringify(existingSyncedEvents);
          if (hasChanged) {
            try {
              if (updateStudent) {
                await updateStudent({
                  ...s,
                  syncedEvents: newSyncedEvents
                }, true);
              } else if (auth.currentUser) {
                const studentRef = doc(db, 'users', auth.currentUser.uid, 'students', s.id);
                await updateDoc(studentRef, { syncedEvents: newSyncedEvents });
              }
            } catch (fbErr) {
              console.error(`Error writing synced events for student ${s.id}:`, fbErr);
            }
          }
        }
      } else if (fetchedItems.length === 0 && students.length > 0 && auth.currentUser) {
        // Clear synced events for everyone for CURRENT week only since we found 0 events in calendar
        for (const s of students) {
          const existingSyncedEvents = s.syncedEvents || [];
          const otherWeeksExisting = existingSyncedEvents.filter(e => e.weekStart !== currentWeekStart);
          if (existingSyncedEvents.length !== otherWeeksExisting.length) {
            try {
              if (updateStudent) {
                await updateStudent({
                  ...s,
                  syncedEvents: otherWeeksExisting
                }, true);
              } else if (auth.currentUser) {
                const studentRef = doc(db, 'users', auth.currentUser.uid, 'students', s.id);
                await updateDoc(studentRef, { syncedEvents: otherWeeksExisting });
              }
            } catch (fbErr) {
              console.error(`Error clearing synced events for student ${s.id}:`, fbErr);
            }
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Could not sync calendar events.');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectGoogle = async () => {
    // Kiểm tra xem có phải môi trường ứng dụng di động đóng gói (Capacitor) hay không
    const isCap = typeof window !== 'undefined' && (
      (window as any).Capacitor || 
      window.location.protocol === 'capacitor:' || 
      (window.location.hostname === 'localhost' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent))
    );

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
        setError(`Lỗi: Tên miền "${hostname}" chưa được thêm vào Firebase Authorized Domains. Vui lòng vào Firebase Console -> Authentication -> Settings -> Authorized domains và thêm tên miền "${hostname}".`);
      } else if (err?.code === 'auth/popup-closed-by-user' || errStr.includes('popup-closed-by-user')) {
        setError('Bạn đã đóng cửa sổ đăng nhập Google. Vui lòng bấm thử lại.');
      } else if (isInIframe) {
        setError('Đồng bộ Google Calendar bị hạn chế trong khung nhúng (Iframe/Preview). Vui lòng mở ứng dụng ở tab mới để kết nối.');
      } else if (err?.code === 'auth/operation-not-supported' || err?.code === 'auth/popup-blocked' || err?.code === 'auth/argument-error') {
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
    if (!window.confirm("Bạn có chắc chắn muốn xóa lịch này không?")) return;
    
    try {
      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Không thể xóa sự kiện');
      fetchEvents();
    } catch (err) {
      console.error(err);
      alert('Đã xảy ra lỗi khi xóa sự kiện.');
    }
  };

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !newSummary || !newDate || !newStartTime || !newEndTime) return;
    
    try {
      const startDateTime = new Date(`${newDate}T${newStartTime}`);
      const endDateTime = new Date(`${newDate}T${newEndTime}`);
      
      // Determine pastel color for this student / event
      const matchedStudent = selectedStudentId
        ? students.find(s => s.id === selectedStudentId)
        : getMatchedStudent(newSummary);
      const studentPastelColor = matchedStudent?.targetColor;
      const gcalColorId = getGoogleCalendarColorId(studentPastelColor);

      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events`, {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          summary: newSummary,
          colorId: gcalColorId,
          start: {
            dateTime: startDateTime.toISOString(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
          },
          end: {
            dateTime: endDateTime.toISOString(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
          }
        }),
      });
      
      if (!res.ok) throw new Error('Không thể thêm sự kiện');
      
      toast.success('Đã thêm sự kiện với màu Pastel tương ứng lên Google Calendar!');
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

  const openRecordModal = (event: CalendarEvent, student: Student | undefined, group: StudentGroup | undefined, dateObj: Date) => {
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
      
      // Check if a class already exists for this student on this date and time
      const yyyy = dateObj.getFullYear();
      const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
      const dd = String(dateObj.getDate()).padStart(2, '0');
      const isoDate = `${yyyy}-${mm}-${dd}`;
      
      const timeStr = event.start.dateTime ? dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
      
      if (group) {
        const uniqueStudentIds = Array.from(new Set((group.studentIds || []).filter(Boolean)));
        if (uniqueStudentIds.length === 0) {
          toast.error('Nhóm này chưa có học viên nào!');
          setIsRecordingSubmitting(false);
          return;
        }
        const alreadyRecorded = classes?.some(c => c.groupId === group.id && c.date === isoDate && (!c.time || c.time === timeStr));
        if (alreadyRecorded) {
          toast.error('Buổi học nhóm này dường như đã được ghi nhận trên hệ thống rồi!');
          setIsRecordingSubmitting(false);
          return;
        }
        try {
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
              createdAt: nowIso
            });
          }
          toast.success(`Đã ghi nhận buổi học cho ${uniqueStudentIds.length} học viên nhóm "${group.name}"!`);
          setRecordingEvent(null);
        } catch (e) {
          toast.error('Có lỗi xảy ra khi ghi nhận cho nhóm!');
        } finally {
          setIsRecordingSubmitting(false);
        }
        return;
      }

      if (!student) {
        setIsRecordingSubmitting(false);
        return;
      }

      if (classes?.some(c => c.studentId === student.id && c.date === isoDate && (!c.time || c.time === timeStr))) {
        toast.error('Lớp học này dường như đã được ghi nhận vào hệ thống rồi!');
        setIsRecordingSubmitting(false);
        return;
      }

      try {
        await addClass({
          id: crypto.randomUUID(),
          studentId: student.id,
          date: isoDate,
          time: timeStr,
          topic: recordTopic,
          duration: recordDuration,
          isPaid: false
        });
        toast.success(`Đã ghi nhận lớp học cho ${student.name}!`);
        setRecordingEvent(null);
      } catch (e) {
        toast.error('Có lỗi xảy ra khi ghi nhận!');
      } finally {
        setIsRecordingSubmitting(false);
      }
    } catch (err) {
      console.error('Error in handleQuickRecord:', err);
      setIsRecordingSubmitting(false);
    }
  };

  const formatSyncedTime = (isoString: string | null) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      return `${hours}:${minutes} ngày ${day}/${month}`;
    } catch {
      return '';
    }
  };

  useEffect(() => {
    const loadSavedEvents = async (uid: string) => {
      try {
        const docRef = doc(db, 'users', uid, 'settings', 'googleCalendar');
        let docSnap: any;
        try {
          docSnap = await getDoc(docRef);
        } catch (err) {
          try {
            docSnap = await getDocFromCache(docRef);
          } catch (cacheErr) {
            docSnap = null;
          }
        }
        if (docSnap && docSnap.exists()) {
          const data = docSnap.data();
          if (data && Array.isArray(data.events)) {
            setEvents(data.events);
            if (data.syncedAt) {
              setLastSyncedAt(data.syncedAt);
            }
          }
        }
      } catch (err) {
        console.warn('Could not load saved calendar events from network or cache:', err);
      } finally {
        setFirestoreLoading(false);
      }
    };

    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        loadSavedEvents(user.uid);
      } else {
        setFirestoreLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const checkToken = () => {
      const token = getCachedAccessToken();
      if (token && token !== accessToken) {
        setAccessToken(token);
      }
    };
    const interval = setInterval(checkToken, 15000);
    return () => clearInterval(interval);
  }, [accessToken]);

  useEffect(() => {
    // Xử lý kết quả redirect của Google nếu có
    const handleRedirectResult = async () => {
      if (!auth || typeof auth.onAuthStateChanged !== 'function') {
        console.warn('Firebase Auth is not fully initialized, skipping getRedirectResult.');
        return;
      }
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
        // Bỏ qua lỗi kiểm tra thụ động khi tải trang trong môi trường Preview / Iframe / Safari
        console.warn('Passive getRedirectResult check safely ignored on mount:', err);
      }
    };
    handleRedirectResult();
  }, []);

  useEffect(() => {
    if (accessToken) {
      fetchEvents();
    }
  }, [accessToken]);

  if (firestoreLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!accessToken && events.length === 0) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-8 flex flex-col gap-4"
      >
        <div className="bg-gradient-to-br from-indigo-50/40 via-purple-50/20 to-indigo-50/5 rounded-[32px] p-6 lg:p-8 border-2 border-indigo-100 border-b-[8px] border-b-indigo-200 shadow-[0_4px_12px_rgba(99,102,241,0.04)] flex flex-col md:flex-row items-center justify-between gap-6 hover:shadow-[0_16px_32px_rgba(99,102,241,0.08)] hover:border-indigo-300 hover:border-b-indigo-400 transition-all duration-300">
          <div className="flex items-center gap-4">
            <div className="bg-white border-2 border-slate-100 p-3.5 rounded-2xl shadow-xs">
              <CalendarIcon className="w-6 h-6 text-indigo-500" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-800 tracking-tight">Đồng bộ Google Calendar</h3>
              <p className="text-slate-500 text-sm mt-1 font-medium">Kết nối tài khoản Google để tự động đồng bộ lịch học của bạn.</p>
            </div>
          </div>
          <button
            onClick={handleConnectGoogle}
            disabled={loading}
            className="shrink-0 flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 text-slate-700 font-black px-6 py-3.5 rounded-2xl border-2 border-slate-200 border-b-[5px] border-b-slate-300 active:border-b-[2px] active:translate-y-[2px] shadow-sm transition-all disabled:opacity-50 disabled:pointer-events-none"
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
      className={`mt-8 bg-white border-2 border-b-[8px] shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden hover:shadow-[0_16px_36px_rgba(0,0,0,0.04)] transition-all duration-300 ${
        isNationalDayTheme ? 'border-red-200 border-b-red-300/90 hover:border-red-300 hover:border-b-red-400' : 'border-slate-200 border-b-slate-300/90 hover:border-slate-300 hover:border-b-slate-400'
      }`}
    >
      <div className={`p-6 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
        isNationalDayTheme ? 'bg-gradient-to-r from-red-50/80 to-transparent border-red-100' : 'bg-gradient-to-r from-indigo-50/50 to-transparent border-indigo-50'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${isNationalDayTheme ? 'bg-red-100 text-red-600' : 'bg-indigo-100 text-indigo-600'}`}>
              <CalendarIcon className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 tracking-tight">Lịch tuần này</h3>
          </div>
          {!accessToken && lastSyncedAt && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-100 mt-1 sm:mt-0 select-none">
              <Clock className="w-3.5 h-3.5 shrink-0 text-amber-500 animate-pulse" />
              <span>Xem ngoại tuyến (Đồng bộ: {formatSyncedTime(lastSyncedAt)})</span>
            </span>
          )}
          {accessToken && lastSyncedAt && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100 mt-1 sm:mt-0 select-none">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
              <span>Đã đồng bộ ({formatSyncedTime(lastSyncedAt)})</span>
            </span>
          )}
        </div>
        <div className="flex items-center flex-wrap gap-2">
          {accessToken && (
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 text-sm font-semibold text-white hover:bg-indigo-700 bg-indigo-600 px-3 py-1.5 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm
            </button>
          )}
          <button 
            onClick={accessToken ? fetchEvents : handleConnectGoogle}
            disabled={loading}
            className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 bg-white px-3 py-1.5 rounded-lg border border-indigo-100 shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
            title={accessToken ? "Đồng bộ thủ công" : "Nhấn để đăng nhập Google và đồng bộ lịch học mới"}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {accessToken ? 'Đồng bộ mới' : 'Đăng nhập & Đồng bộ'}
          </button>
          {events.length > 0 && (
            <button 
              onClick={handleConfirmAllEvents}
              className="flex items-center gap-2 text-sm font-semibold text-white hover:bg-emerald-700 bg-emerald-600 px-3 py-1.5 rounded-lg shadow-sm transition-colors cursor-pointer"
              title="Xác nhận tất cả lịch học của tuần này"
            >
              <Check className="w-4 h-4" />
              Xác nhận tất cả
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        {loading && events.length === 0 ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : error ? (
          <div className="text-center py-6">
            <p className="text-rose-500 font-medium bg-rose-50 inline-block px-4 py-2 rounded-lg">{error}</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
            <p className="text-slate-500 font-medium">Không có sự kiện sắp tới nào trong Google Calendar của bạn.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-7 gap-4">
            {(() => {
              const daysOfWeek = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];
              const groupedEvents = Array.from({ length: 7 }, () => [] as CalendarEvent[]);
              
              events.forEach(event => {
                const startStr = event.start.dateTime || event.start.date;
                const dateObj = startStr ? new Date(startStr) : new Date();
                let day = dateObj.getDay();
                day = day === 0 ? 6 : day - 1; 
                groupedEvents[day].push(event);
              });

              return daysOfWeek.map((dayName, index) => (
                <div key={dayName} className="flex flex-col gap-3">
                  <div className={`font-bold text-sm text-center py-2 rounded-xl border ${
                    isNationalDayTheme ? 'bg-red-50 text-red-700 border-red-200' : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}>
                    {dayName}
                  </div>
                  <div className="flex flex-col gap-3 min-h-[120px] bg-slate-50/50 rounded-2xl p-2 border border-slate-100">
                    {groupedEvents[index].length === 0 ? (
                      <div className="text-center text-slate-400 text-sm py-6">Trống</div>
                    ) : (
                      groupedEvents[index].map((event) => {
                        const startStr = event.start.dateTime || event.start.date;
                        const dateObj = startStr ? new Date(startStr) : new Date();
                        const isAllDay = !event.start.dateTime;
                        
                        let bgColor = 'bg-white';
                        let textColor = 'text-slate-800';
                        let hoverTextColor = 'group-hover:text-indigo-600';
                        let borderHover = 'hover:border-indigo-200';
                        let gradientFrom = 'from-indigo-50';
                        let gradientTo = 'to-purple-50';
                        let iconColor = 'text-indigo-400';

                        const matchedGroup = getMatchedGroup(event.summary);
                        const matchedStudent = !matchedGroup ? getMatchedStudent(event.summary) : null;
                        
                        // Pastel color config resolution
                        let pastel = matchedGroup
                          ? (PASTEL_PALETTE[3] || getPastelColorConfig())
                          : (matchedStudent
                            ? getPastelColorConfig(matchedStudent.targetColor)
                            : (event.colorId ? PASTEL_PALETTE.find(p => p.colorId === event.colorId) || getPastelColorConfig() : null));

                        const endStr = event.end?.dateTime || event.end?.date;
                        const endDateObj = endStr ? new Date(endStr) : null;
                        
                        const isConfirmed = matchedGroup
                          ? (matchedGroup.studentIds.length > 0 && matchedGroup.studentIds.every(sId => {
                              const s = students.find(st => st.id === sId);
                              return s?.syncedEvents?.some(se => se.id === event.id && se.confirmed);
                            }))
                          : (matchedStudent?.syncedEvents?.find(se => se.id === event.id)?.confirmed || false);
                        
                        return (
                          <div
                            key={event.id}
                            onClick={() => {
                              if (!addClass) return;
                              if (matchedGroup) {
                                openRecordModal(event, undefined, matchedGroup, dateObj);
                              } else if (matchedStudent) {
                                openRecordModal(event, matchedStudent, undefined, dateObj);
                              }
                            }}
                            className={`group block border shadow-2xs hover:shadow-md rounded-[18px] p-3.5 transition-all duration-300 relative overflow-hidden ${
                              addClass && (matchedStudent || matchedGroup) ? 'cursor-pointer' : ''
                            }`}
                            style={{
                              backgroundColor: pastel ? pastel.lightHex : '#FFFFFF',
                              borderColor: pastel ? pastel.borderHex : '#E2E8F0',
                            }}
                          >
                            <div 
                              className="absolute top-0 right-0 w-24 h-24 rounded-full -mr-8 -mt-8 opacity-20 pointer-events-none"
                              style={{ backgroundColor: pastel ? pastel.hex : '#A0C4FF' }}
                            />
                            <div className="relative z-10 w-full pr-6">
                              <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                                {matchedGroup ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300/80 text-[10px] font-black uppercase tracking-wide">
                                    👥 Nhóm: {matchedGroup.name} ({matchedGroup.studentIds.length} bạn)
                                  </span>
                                ) : (
                                  <>
                                    {pastel && (
                                      <span 
                                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs border border-white"
                                        style={{ backgroundColor: pastel.hex }}
                                      />
                                    )}
                                    {matchedStudent && (
                                      <span 
                                        className="text-[11px] font-extrabold uppercase tracking-wide truncate max-w-[130px]"
                                        style={{ color: pastel ? pastel.textHex : '#475569' }}
                                      >
                                        {matchedStudent.name}
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                              <h4 
                                className="font-bold text-sm line-clamp-2 leading-tight transition-colors"
                                style={{ color: pastel ? pastel.textHex : '#1E293B' }}
                              >
                                {event.summary || '(Không có tiêu đề)'}
                              </h4>
                              <div className="mt-2.5 flex flex-col gap-1">
                                <div className="flex items-center justify-between">
                                  <div className="flex flex-col gap-1.5 text-[11px] text-slate-600">
                                    <div className="flex items-center gap-1.5 font-medium">
                                      <Clock className="w-3.5 h-3.5 shrink-0 opacity-70" style={{ color: pastel ? pastel.textHex : '#64748B' }} />
                                      <span className="truncate">
                                        {isAllDay ? 'Cả ngày' : `${dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}${endDateObj ? ` - ${endDateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : ''}`}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                {matchedGroup ? (
                                  <div className="mt-2.5 pt-2 border-t border-black/5 flex items-center justify-between gap-1">
                                    {isConfirmed ? (
                                      <>
                                        <div className="flex items-center gap-1 bg-amber-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-xs">
                                          <Check className="w-2.5 h-2.5 stroke-[3.5px]" />
                                          Đã chốt cả nhóm
                                        </div>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleConfirmEvent(event.id, matchedGroup.id, false, true);
                                          }}
                                          className="text-[10px] text-slate-500 hover:text-rose-600 hover:underline transition-colors font-bold cursor-pointer bg-transparent border-none"
                                        >
                                          Hủy
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleConfirmEvent(event.id, matchedGroup.id, true, true);
                                        }}
                                        className="w-full bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold py-1 px-2 rounded-lg border-none shadow-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                      >
                                        <Check className="w-3 h-3 stroke-[3px]" />
                                        Xác nhận cả nhóm ({matchedGroup.studentIds.length})
                                      </button>
                                    )}
                                  </div>
                                ) : matchedStudent ? (
                                  <div className="mt-2.5 pt-2 border-t border-black/5 flex items-center justify-between gap-1">
                                    {isConfirmed ? (
                                      <>
                                        <div className="flex items-center gap-1 bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-xs">
                                          <Check className="w-2.5 h-2.5 stroke-[3.5px]" />
                                          Đã xác nhận
                                        </div>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleConfirmEvent(event.id, matchedStudent.id, false);
                                          }}
                                          className="text-[10px] text-slate-500 hover:text-rose-600 hover:underline transition-colors font-bold cursor-pointer bg-transparent border-none"
                                        >
                                          Hủy
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleConfirmEvent(event.id, matchedStudent.id, true);
                                        }}
                                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold py-1 px-2 rounded-lg border-none shadow-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                      >
                                        <Check className="w-3 h-3 stroke-[3px]" />
                                        Xác nhận lịch
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <div className="mt-2 pt-1 text-[10px] text-slate-400 italic">
                                    Không khớp học viên/nhóm
                                  </div>
                                )}
                              </div>
                            </div>
                            {accessToken && (
                              <button
                                onClick={(e) => { e.stopPropagation(); deleteEvent(e, event.id); }}
                                className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all z-20"
                                title="Xóa sự kiện"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <a 
                              href={event.htmlLink}
                              onClick={(e) => e.stopPropagation()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0 z-20"
                              title="Mở trong Google Calendar"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-slate-400 hover:text-indigo-600 transition-colors" />
                            </a>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ));
            })()}
          </div>
        )}
      </div>
      
      <Modal
        isOpen={recordingEvent !== null}
        onClose={() => setRecordingEvent(null)}
        title="Ghi nhận lớp học"
      >
        {recordingEvent && (
          <form onSubmit={handleQuickRecord} className="space-y-4 pt-4">
            <div className={`p-4 rounded-xl border mb-6 ${
              recordingEvent.group ? 'bg-amber-50/70 border-amber-200' : 'bg-sky-50/50 border-sky-100'
            }`}>
              <p className="text-sm font-semibold mb-1">
                {recordingEvent.group ? (
                  <span className="flex items-center gap-1.5 text-amber-900">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                    Lớp học nhóm: <strong className="text-amber-800">{recordingEvent.group.name}</strong> ({recordingEvent.group.studentIds.length} học viên)
                  </span>
                ) : (
                  <span className="text-sky-900">Học viên: <strong className="text-sky-700">{recordingEvent.student?.name}</strong></span>
                )}
              </p>
              <p className={`text-sm font-medium ${recordingEvent.group ? 'text-amber-800' : 'text-sky-800'}`}>
                Lịch học: {recordingEvent.dateObj.toLocaleDateString('vi-VN')} {recordingEvent.event.start.dateTime ? `lúc ${recordingEvent.dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : '(Cả ngày)'}
              </p>
            </div>
            
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Chủ đề / Nội dung bài học</label>
              <Input
                required
                value={recordTopic}
                onChange={(e) => setRecordTopic(e.target.value)}
                placeholder="VD: Luyện đề Listening Test 1..."
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Thời lượng (số buổi quy đổi)</label>
              <Input
                type="number"
                step="0.5"
                min="0.5"
                required
                value={recordDuration}
                onChange={(e) => setRecordDuration(Number(e.target.value))}
              />
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button type="button" variant="outline" disabled={isRecordingSubmitting} onClick={() => setRecordingEvent(null)}>
                Hủy
              </Button>
              <Button type="submit" disabled={isRecordingSubmitting}>
                {isRecordingSubmitting ? 'Đang ghi nhận...' : 'Ghi nhận'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Thêm Lịch Học Trên Google Calendar">
        <form onSubmit={addEvent} className="p-1 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Chọn Học Viên (Tự động gán màu Pastel & Tiêu đề)</label>
            <Select
              value={selectedStudentId}
              onChange={e => {
                const sId = e.target.value;
                setSelectedStudentId(sId);
                if (sId) {
                  const std = students.find(s => s.id === sId);
                  if (std) {
                    setNewSummary(`Lớp học: ${std.name}`);
                  }
                }
              }}
            >
              <option value="">-- Tự động nhận diện từ Tiêu đề hoặc chọn học viên --</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.goal ? `(${s.goal})` : ''}
                </option>
              ))}
            </Select>

            {selectedStudentId && (() => {
              const std = students.find(s => s.id === selectedStudentId);
              const pastel = getPastelColorConfig(std?.targetColor);
              return (
                <div 
                  className="mt-2 flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs font-bold shadow-2xs"
                  style={{ backgroundColor: pastel.lightHex, borderColor: pastel.borderHex, color: pastel.textHex }}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full shrink-0 shadow-2xs border border-white" style={{ backgroundColor: pastel.hex }} />
                    <span>Màu Pastel đồng bộ lên Google Calendar: {pastel.name}</span>
                  </div>
                  <span className="text-[11px] opacity-80">Mã màu GCal: #{pastel.colorId}</span>
                </div>
              );
            })()}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Tiêu đề sự kiện</label>
            <Input 
              value={newSummary} 
              onChange={e => setNewSummary(e.target.value)} 
              placeholder="Nhập tiêu đề hoặc tên học viên..." 
              required
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày diễn ra</label>
              <Input 
                type="date"
                value={newDate} 
                onChange={e => setNewDate(e.target.value)} 
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Giờ bắt đầu</label>
              <Input 
                type="time" 
                value={newStartTime} 
                onChange={e => setNewStartTime(e.target.value)} 
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Giờ kết thúc</label>
              <Input 
                type="time" 
                value={newEndTime} 
                onChange={e => setNewEndTime(e.target.value)} 
                required
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-6">
            <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)}>Hủy</Button>
            <Button type="submit">Lưu sự kiện & Đồng bộ Pastel</Button>
          </div>
        </form>
      </Modal>

      {/* Capacitor Google Calendar Sync Info Modal */}
      {showCapacitorCalendarInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 z-50"
          >
            <div className="p-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5 font-bold">
                  <Smartphone className="w-5 h-5 text-sky-500" />
                  <span className="text-base text-slate-800">Đồng bộ Google Calendar di động</span>
                </div>
                <button
                  onClick={() => setShowCapacitorCalendarInfo(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div className="flex gap-3 p-3.5 bg-sky-50/50 border border-sky-100/50 rounded-2xl">
                  <AlertTriangle className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Vì các giới hạn bảo mật Sandbox trên WebView di động (WKWebView), tính năng Đồng bộ trực tiếp Google Calendar qua Popup/Redirect <strong>không khả dụng</strong> trong ứng dụng di động đóng gói.
                  </p>
                </div>

                <div className="space-y-3.5">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Cách thiết lập đồng bộ lịch:</h4>
                  
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0">
                      💡
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-800">Sử dụng Trình duyệt Web (Safari/Chrome)</p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Bạn chỉ cần mở trình duyệt web (Safari trên iOS hoặc Chrome trên Android) trên điện thoại/máy tính của mình và truy cập địa chỉ:
                      </p>
                      <p className="text-xs font-semibold py-1.5 px-2 bg-slate-50 rounded-lg select-all text-sky-600 text-center">
                        https://ken-s-flow.vercel.app
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Đăng nhập vào tài khoản của bạn tại đó rồi thực hiện kết nối với Google Calendar. Hệ thống sẽ tự động liên kết tài khoản và đồng bộ lịch học đồng thời cho cả ứng dụng điện thoại này!
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <Button
                  onClick={() => setShowCapacitorCalendarInfo(false)}
                  className="w-full py-4 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-sm rounded-xl font-bold text-white shadow-md"
                >
                  Đã hiểu và tiếp tục
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

    </motion.div>
  );
}
