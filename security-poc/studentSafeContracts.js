"use strict";
/**
 * Contract dữ liệu an toàn cho Học viên (Student-Safe Contracts)
 * Áp dụng nguyên tắc EXPLICIT ALLOWLIST PROJECTION:
 * Không bao giờ clone nguyên object rồi delete. Từng trường và từng nested object
 * đều được trích xuất theo allowlist tường minh.
 */
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.toStudentSafeProfile = void 0;
exports.projectStudentSafeProfile = projectStudentSafeProfile;
exports.projectStudentSafeFile = projectStudentSafeFile;
exports.projectStudentSafeQuiz = projectStudentSafeQuiz;
exports.projectStudentSafeSubmission = projectStudentSafeSubmission;
exports.projectStudentSafeQuizSubmission = projectStudentSafeQuizSubmission;
exports.projectStudentSafeTeacherFeedback = projectStudentSafeTeacherFeedback;
exports.projectStudentSafeClassSession = projectStudentSafeClassSession;
/**
 * EXPLICIT ALLOWLIST PROJECTION: Hồ sơ học viên
 * Loại bỏ: fee, feeCycle, notes, portalTokenHash, sessionVersion, bankInfo, paymentBatchId
 */
function projectStudentSafeProfile(rawDoc) {
    if (!rawDoc || typeof rawDoc !== 'object')
        return null;
    return {
        id: String(rawDoc.id || ''),
        name: String(rawDoc.name || 'Học viên'),
        status: rawDoc.status === 'archived' ? 'archived' : 'active',
        avatar: typeof rawDoc.avatar === 'string' ? rawDoc.avatar : undefined,
        selectedMascot: typeof rawDoc.selectedMascot === 'string' ? rawDoc.selectedMascot : undefined,
        activeAccessory: typeof rawDoc.activeAccessory === 'string' ? rawDoc.activeAccessory : undefined,
        unlockedAccessories: Array.isArray(rawDoc.unlockedAccessories)
            ? rawDoc.unlockedAccessories.map(String)
            : [],
        gems: typeof rawDoc.gems === 'number' ? rawDoc.gems : 0,
        xp: typeof rawDoc.xp === 'number' ? rawDoc.xp : undefined,
    };
}
exports.toStudentSafeProfile = projectStudentSafeProfile;
/**
 * EXPLICIT ALLOWLIST PROJECTION: File Metadata
 */
function projectStudentSafeFile(file) {
    if (!file || typeof file !== 'object')
        return null;
    return {
        name: String(file.name || 'file'),
        type: String(file.type || 'application/octet-stream'),
        size: typeof file.size === 'number' ? file.size : 0,
        chunkCount: typeof file.chunkCount === 'number' ? file.chunkCount : 1,
        totalSize: typeof file.totalSize === 'number' ? file.totalSize : undefined,
    };
}
/**
 * EXPLICIT ALLOWLIST PROJECTION: Quiz đề thi
 * Tuyệt đối không để lộ trường correctOption hoặc explanation bí mật của giáo viên
 */
function projectStudentSafeQuiz(quiz) {
    if (!quiz || typeof quiz !== 'object' || !Array.isArray(quiz.questions))
        return null;
    return {
        title: String(quiz.title || 'Bài tập trắc nghiệm'),
        description: typeof quiz.description === 'string' ? quiz.description : undefined,
        questions: quiz.questions.map(function (q) { return ({
            id: String(q.id || ''),
            question: String(q.question || ''),
            options: Array.isArray(q.options) ? q.options.map(String) : [],
            // Bỏ hoàn toàn correctOption, correctAnswers, explanation nội bộ
        }); }),
    };
}
/**
 * EXPLICIT ALLOWLIST PROJECTION: Bài nộp của học viên
 */
function projectStudentSafeSubmission(sub) {
    if (!sub || typeof sub !== 'object')
        return null;
    return {
        text: typeof sub.text === 'string' ? sub.text : undefined,
        submittedAt: typeof sub.submittedAt === 'string' ? sub.submittedAt : undefined,
        isDraft: typeof sub.isDraft === 'boolean' ? sub.isDraft : undefined,
        revision: typeof sub.revision === 'number' ? sub.revision : undefined,
        file: projectStudentSafeFile(sub.file) || undefined,
    };
}
/**
 * EXPLICIT ALLOWLIST PROJECTION: Bài nộp trắc nghiệm
 */
function projectStudentSafeQuizSubmission(sub) {
    if (!sub || typeof sub !== 'object')
        return null;
    return {
        submittedAt: typeof sub.submittedAt === 'string' ? sub.submittedAt : undefined,
        isDraft: typeof sub.isDraft === 'boolean' ? sub.isDraft : undefined,
        answers: sub.answers && typeof sub.answers === 'object' ? __assign({}, sub.answers) : undefined,
        score: typeof sub.score === 'string' ? sub.score : undefined,
    };
}
/**
 * EXPLICIT ALLOWLIST PROJECTION: Nhận xét của giáo viên (chỉ phần công khai)
 */
function projectStudentSafeTeacherFeedback(fb) {
    if (!fb || typeof fb !== 'object')
        return null;
    return {
        comment: typeof fb.comment === 'string' ? fb.comment : undefined,
        grade: typeof fb.grade === 'string' ? fb.grade : undefined,
        reviewedAt: typeof fb.reviewedAt === 'string' ? fb.reviewedAt : undefined,
        // Không trả teacherPrivateNotes
    };
}
/**
 * EXPLICIT ALLOWLIST PROJECTION: Buổi học (ClassSession)
 * Loại bỏ toàn bộ: fee, isPaid, teacherPrivateNotes, paymentBatchId, bankTransactionRef
 */
function projectStudentSafeClassSession(rawDoc) {
    if (!rawDoc || typeof rawDoc !== 'object')
        return null;
    return {
        id: String(rawDoc.id || ''),
        studentId: String(rawDoc.studentId || ''),
        date: String(rawDoc.date || ''),
        topic: String(rawDoc.topic || ''),
        duration: typeof rawDoc.duration === 'number' ? rawDoc.duration : undefined,
        homework: typeof rawDoc.homework === 'string' ? rawDoc.homework : undefined,
        homeworkFile: projectStudentSafeFile(rawDoc.homeworkFile),
        homeworkQuiz: projectStudentSafeQuiz(rawDoc.homeworkQuiz),
        homeworkDownloaded: Boolean(rawDoc.homeworkDownloaded),
        homeworkDownloadedAt: typeof rawDoc.homeworkDownloadedAt === 'string' ? rawDoc.homeworkDownloadedAt : undefined,
        studentSubmission: projectStudentSafeSubmission(rawDoc.studentSubmission),
        studentQuizSubmission: projectStudentSafeQuizSubmission(rawDoc.studentQuizSubmission),
        teacherFeedback: projectStudentSafeTeacherFeedback(rawDoc.teacherFeedback),
    };
}
