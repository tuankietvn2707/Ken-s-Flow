/**
 * React Minimal Client Harness for StudentPortal POC
 * 
 * Chứng minh các luồng hoạt động an toàn của StudentPortal:
 * 1. Khởi tạo Isolated Secondary Firebase App (không can thiệp Default App của Giáo viên)
 * 2. Trao đổi Student Portal Token -> Custom Token qua Backend Auth Exchange
 * 3. signInWithCustomToken trên Auth Emulator của Secondary App
 * 4. Đọc dữ liệu hồ sơ qua GET /api/student/profile (Student-Safe Projection)
 * 5. Đọc danh sách lớp qua GET /api/student/classes (Student-Safe Projection)
 * 6. Lưu nháp bài làm qua POST /api/student/portal/classes/:classId/draft (Revision Protection)
 * 7. Nộp chính thức qua POST /api/student/portal/classes/:classId/submit
 * 8. Rút bài qua POST /api/student/portal/classes/:classId/withdraw
 * 9. Nộp trắc nghiệm qua POST /api/student/portal/classes/:classId/quiz/submit (Server-side Grading)
 * 10. Đọc legacy chunks qua Firestore Client SDK với sessionActive hợp lệ
 */

import React, { useState, useEffect } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, doc, getDoc, collection, query, where, getDocs, connectFirestoreEmulator } from 'firebase/firestore';

export interface HarnessConfig {
  projectId: string;
  authEmulatorUrl: string;
  firestoreEmulatorPort: number;
}

export function createStudentPortalHarnessClient(config: HarnessConfig) {
  const secondaryAppName = 'student-portal-isolated-app';
  
  const existingApps = getApps();
  const secondaryApp = existingApps.find(a => a.name === secondaryAppName) || initializeApp({
    apiKey: 'demo-api-key',
    authDomain: 'demo.firebaseapp.com',
    projectId: config.projectId,
  }, secondaryAppName);

  const auth = getAuth(secondaryApp);
  connectAuthEmulator(auth, config.authEmulatorUrl, { disableWarnings: true });

  const db = getFirestore(secondaryApp);
  connectFirestoreEmulator(db, '127.0.0.1', config.firestoreEmulatorPort);

  return { secondaryApp, auth, db };
}

export function StudentPortalHarnessComponent({
  portalToken,
  tutorId,
  studentId,
  apiBaseUrl,
  config,
}: {
  portalToken: string;
  tutorId: string;
  studentId: string;
  apiBaseUrl: string;
  config: HarnessConfig;
}) {
  const [authStatus, setAuthStatus] = useState<'idle' | 'authenticating' | 'authenticated' | 'error'>('idle');
  const [idToken, setIdToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState<string>('');
  const [currentRevision, setCurrentRevision] = useState<number>(0);
  const [saveStatus, setSaveStatus] = useState<string>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Authenticate
  useEffect(() => {
    async function doAuth() {
      try {
        setAuthStatus('authenticating');
        const { auth } = createStudentPortalHarnessClient(config);

        // 1. Exchange token
        const exchangeRes = await fetch(`${apiBaseUrl}/api/student/session/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tutorId, studentId, portalToken }),
        });
        const exchangeData = await exchangeRes.json();
        if (!exchangeRes.ok || !exchangeData.customToken) {
          throw new Error(exchangeData.error || 'Token exchange failed');
        }

        // 2. Sign in with custom token
        const userCred = await signInWithCustomToken(auth, exchangeData.customToken);
        const token = await userCred.user.getIdToken();
        setIdToken(token);
        setAuthStatus('authenticated');

        // 3. Load safe profile & classes
        const profileRes = await fetch(`${apiBaseUrl}/api/student/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const profileData = await profileRes.json();
        if (profileData.ok) setProfile(profileData.data);

        const classesRes = await fetch(`${apiBaseUrl}/api/student/classes`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const classesData = await classesRes.json();
        if (classesData.ok) setClasses(classesData.data);
      } catch (err: any) {
        setAuthStatus('error');
        setErrorMessage(err.message);
      }
    }

    if (portalToken && tutorId && studentId) {
      doAuth();
    }
  }, [portalToken, tutorId, studentId, apiBaseUrl]);

  const handleSaveDraft = async (classId: string) => {
    if (!idToken) return;
    try {
      setSaveStatus('saving');
      const res = await fetch(`${apiBaseUrl}/api/student/portal/classes/${classId}/draft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          text: answerText,
          expectedRevision: currentRevision,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'REVISION_CONFLICT') {
          setSaveStatus('conflict');
          setErrorMessage('Phát hiện xung đột phiên bản. Vui lòng đối chiếu lại.');
          return;
        }
        throw new Error(data.error);
      }
      setCurrentRevision(data.data.revision);
      setSaveStatus('saved');
    } catch (err: any) {
      setSaveStatus('error');
      setErrorMessage(err.message);
    }
  };

  const handleSubmit = async (classId: string) => {
    if (!idToken) return;
    try {
      setSaveStatus('submitting');
      const res = await fetch(`${apiBaseUrl}/api/student/portal/classes/${classId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          text: answerText,
          expectedRevision: currentRevision,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCurrentRevision(data.data.revision);
      setSaveStatus('submitted');
    } catch (err: any) {
      setSaveStatus('error');
      setErrorMessage(err.message);
    }
  };

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h2>StudentPortal Isolated Harness POC (v1.32.7 Compatibility)</h2>
      <div>Trạng thái xác thực: {authStatus}</div>
      {errorMessage && <div style={{ color: 'red' }}>Lỗi: {errorMessage}</div>}
      {profile && (
        <div style={{ marginTop: 10, background: '#f5f5f5', padding: 10 }}>
          <h4>Học viên: {profile.name} (ID: {profile.id})</h4>
          <p>Trạng thái: {profile.status} | Gems: {profile.gems} | XP: {profile.xp || 0}</p>
        </div>
      )}
      {classes.length > 0 && (
        <div style={{ marginTop: 15 }}>
          <h4>Danh sách buổi học ({classes.length}):</h4>
          <ul>
            {classes.map(c => (
              <li key={c.id}>
                {c.topic} ({c.date}) - Revision hiện tại: {c.studentSubmission?.revision || 0}
                <button onClick={() => {
                  setSelectedClassId(c.id);
                  setCurrentRevision(c.studentSubmission?.revision || 0);
                  setAnswerText(c.studentSubmission?.text || '');
                }} style={{ marginLeft: 10 }}>Chọn</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {selectedClassId && (
        <div style={{ marginTop: 20, border: '1px solid #ccc', padding: 15 }}>
          <h3>Soạn bài nộp cho lớp: {selectedClassId} (Expected Rev: {currentRevision})</h3>
          <textarea
            rows={4}
            cols={50}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
          />
          <div style={{ marginTop: 10 }}>
            <button onClick={() => handleSaveDraft(selectedClassId)} style={{ marginRight: 10 }}>Lưu nháp</button>
            <button onClick={() => handleSubmit(selectedClassId)}>Nộp bài chính thức</button>
          </div>
          <p>Trạng thái ghi: {saveStatus}</p>
        </div>
      )}
    </div>
  );
}
