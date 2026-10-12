"use strict";
// security-poc/mockData.ts
// Dữ liệu mô phỏng độc lập 100% cho 30 Test Cases phân quyền
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockData = void 0;
exports.mockData = {
    tutorA: {
        uid: 'tutor_001',
        email: 'tutor.a@example.com'
    },
    tutorB: {
        uid: 'tutor_002',
        email: 'tutor.b@example.com'
    },
    studentA: {
        uid: 'student_auth_001',
        token: {
            role: 'student',
            tutorId: 'tutor_001',
            studentId: 'student_001',
            sessionVersion: 1
        }
    },
    studentB: {
        uid: 'student_auth_002',
        token: {
            role: 'student',
            tutorId: 'tutor_001',
            studentId: 'student_002',
            sessionVersion: 1
        }
    },
    studentA_revokedSession: {
        uid: 'student_auth_001',
        token: {
            role: 'student',
            tutorId: 'tutor_001',
            studentId: 'student_001',
            sessionVersion: 0 // Phiên bản cũ đã bị thu hồi
        }
    },
    unauthenticatedUser: null,
    // Tài liệu mẫu trên Firestore
    documents: {
        studentA_profile: {
            path: 'users/tutor_001/students/student_001',
            data: {
                id: 'student_001',
                name: 'Nguyen Van A',
                fee: 250000,
                feeCycle: 8,
                notes: 'Ghi chú mật của gia sư về học viên A',
                status: 'active',
                sessionVersion: 1,
                portalTokenHash: 'hash_abc123',
                selectedMascot: 'owl',
                activeAccessory: 'none'
            }
        },
        studentB_profile: {
            path: 'users/tutor_001/students/student_002',
            data: {
                id: 'student_002',
                name: 'Tran Thi B',
                fee: 300000,
                feeCycle: 12,
                notes: 'Ghi chú mật về học viên B',
                status: 'active',
                sessionVersion: 1,
                portalTokenHash: 'hash_def456'
            }
        },
        classA: {
            path: 'users/tutor_001/classes/class_001',
            data: {
                id: 'class_001',
                studentId: 'student_001',
                date: '2026-10-15',
                topic: 'Unit 5 Review',
                duration: 90,
                isPaid: false,
                homework: 'Do exercises 1-5',
                homeworkDownloaded: false,
                studentSubmission: {
                    text: 'Bai lam cua em',
                    submittedAt: '2026-10-15T10:00:00Z',
                    isDraft: true,
                    revision: 1
                },
                studentQuizSubmission: {
                    score: '9/10',
                    submittedAt: '2026-10-15T10:05:00Z',
                    isDraft: false,
                    answers: { q1: 1, q2: 2 }
                },
                teacherFeedback: {
                    comment: 'Em lam tot lam',
                    grade: 'A'
                }
            }
        },
        classB: {
            path: 'users/tutor_001/classes/class_002',
            data: {
                id: 'class_002',
                studentId: 'student_002',
                date: '2026-10-16',
                topic: 'Unit 6 Vocabulary',
                duration: 90,
                isPaid: false,
                studentSubmission: {
                    text: 'Bai cua B',
                    revision: 1
                }
            }
        },
        classTutorB: {
            path: 'users/tutor_002/classes/class_999',
            data: {
                id: 'class_999',
                studentId: 'student_001', // Cùng mã studentId nhưng khác gia sư
                date: '2026-10-17',
                topic: 'Math Exam',
                isPaid: true
            }
        },
        timeSlot_Available: {
            path: 'time_slots/slot_avail_001',
            data: {
                id: 'slot_avail_001',
                tutorId: 'tutor_001',
                startTime: '2026-10-20T08:00:00Z',
                endTime: '2026-10-20T09:30:00Z',
                status: 'available',
                bookedByStudentId: null
            }
        },
        timeSlot_BookedByB: {
            path: 'time_slots/slot_booked_002',
            data: {
                id: 'slot_booked_002',
                tutorId: 'tutor_001',
                startTime: '2026-10-20T10:00:00Z',
                endTime: '2026-10-20T11:30:00Z',
                status: 'booked',
                bookedByStudentId: 'student_002'
            }
        },
        timeSlot_TutorB: {
            path: 'time_slots/slot_tutor_b_003',
            data: {
                id: 'slot_tutor_b_003',
                tutorId: 'tutor_002',
                startTime: '2026-10-20T14:00:00Z',
                endTime: '2026-10-20T15:30:00Z',
                status: 'available'
            }
        }
    }
};
