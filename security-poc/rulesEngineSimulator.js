"use strict";
// security-poc/rulesEngineSimulator.ts
// Công cụ giả lập công cụ đánh giá Rules theo đúng đặc tả của Firestore Security Rules v2
Object.defineProperty(exports, "__esModule", { value: true });
exports.RulesEvaluator = void 0;
var RulesEvaluator = /** @class */ (function () {
    function RulesEvaluator(initialData) {
        this.db = new Map();
        for (var _i = 0, _a = Object.entries(initialData); _i < _a.length; _i++) {
            var _b = _a[_i], path = _b[0], data = _b[1];
            this.db.set(path, JSON.parse(JSON.stringify(data)));
        }
    }
    RulesEvaluator.prototype.getDoc = function (path) {
        return this.db.get(path) || null;
    };
    RulesEvaluator.prototype.evaluate = function (req) {
        var _this = this;
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p;
        var auth = req.auth, method = req.method, path = req.path, queryFilters = req.queryFilters, updateData = req.updateData;
        var currentDoc = this.db.get(path);
        // Helpers
        var isAuthenticated = auth !== null && auth.uid !== null;
        var isTutor = function (userId) { return isAuthenticated && (auth === null || auth === void 0 ? void 0 : auth.uid) === userId; };
        var isStudent = function (userId, sId) {
            var _a, _b, _c;
            return isAuthenticated &&
                ((_a = auth === null || auth === void 0 ? void 0 : auth.token) === null || _a === void 0 ? void 0 : _a.role) === 'student' &&
                ((_b = auth === null || auth === void 0 ? void 0 : auth.token) === null || _b === void 0 ? void 0 : _b.tutorId) === userId &&
                ((_c = auth === null || auth === void 0 ? void 0 : auth.token) === null || _c === void 0 ? void 0 : _c.studentId) === sId;
        };
        var isClassOwner = function (userId, classData) {
            var _a, _b, _c;
            return isAuthenticated &&
                ((_a = auth === null || auth === void 0 ? void 0 : auth.token) === null || _a === void 0 ? void 0 : _a.role) === 'student' &&
                ((_b = auth === null || auth === void 0 ? void 0 : auth.token) === null || _b === void 0 ? void 0 : _b.tutorId) === userId &&
                classData &&
                classData.studentId === ((_c = auth === null || auth === void 0 ? void 0 : auth.token) === null || _c === void 0 ? void 0 : _c.studentId);
        };
        var isSessionActive = function (userId, sId) {
            var _a;
            var student = _this.getDoc("users/".concat(userId, "/students/").concat(sId));
            if (!student)
                return false;
            return (student.sessionVersion === ((_a = auth === null || auth === void 0 ? void 0 : auth.token) === null || _a === void 0 ? void 0 : _a.sessionVersion) &&
                student.status === 'active');
        };
        // 1. System collections
        if (path.startsWith('system/')) {
            if (method === 'get' || method === 'list')
                return { allowed: true };
            return { allowed: false, reason: 'System collection is read-only' };
        }
        // 2. Time Slots
        if (path.startsWith('time_slots/')) {
            if (method === 'get' || method === 'list')
                return { allowed: true };
            if (method === 'create') {
                if (isAuthenticated && (updateData === null || updateData === void 0 ? void 0 : updateData.tutorId) === (auth === null || auth === void 0 ? void 0 : auth.uid))
                    return { allowed: true };
                return { allowed: false, reason: 'Only tutor can create their own slot' };
            }
            if (method === 'delete') {
                if (isAuthenticated && (currentDoc === null || currentDoc === void 0 ? void 0 : currentDoc.tutorId) === (auth === null || auth === void 0 ? void 0 : auth.uid))
                    return { allowed: true };
                return { allowed: false, reason: 'Only tutor can delete their slot' };
            }
            if (method === 'update') {
                if (isAuthenticated && (currentDoc === null || currentDoc === void 0 ? void 0 : currentDoc.tutorId) === (auth === null || auth === void 0 ? void 0 : auth.uid))
                    return { allowed: true };
                // Student booking
                if (isAuthenticated &&
                    ((_a = auth === null || auth === void 0 ? void 0 : auth.token) === null || _a === void 0 ? void 0 : _a.role) === 'student' &&
                    (currentDoc === null || currentDoc === void 0 ? void 0 : currentDoc.tutorId) === ((_b = auth === null || auth === void 0 ? void 0 : auth.token) === null || _b === void 0 ? void 0 : _b.tutorId)) {
                    // Check slot steal: if current is booked and booking student != current student
                    if (currentDoc.status === 'available' &&
                        updateData.status === 'booked' &&
                        updateData.bookedByStudentId === ((_c = auth === null || auth === void 0 ? void 0 : auth.token) === null || _c === void 0 ? void 0 : _c.studentId)) {
                        return { allowed: true };
                    }
                    // Student cancel own slot
                    if (currentDoc.status === 'booked' &&
                        currentDoc.bookedByStudentId === ((_d = auth === null || auth === void 0 ? void 0 : auth.token) === null || _d === void 0 ? void 0 : _d.studentId) &&
                        updateData.status === 'available') {
                        return { allowed: true };
                    }
                    return { allowed: false, reason: 'Invalid slot update or slot already taken' };
                }
                return { allowed: false, reason: 'Unauthorized slot update' };
            }
        }
        // 3. User subcollections (/users/{userId}/...)
        var userMatch = path.match(/^users\/([^\/]+)(?:\/(.*))?$/);
        if (!userMatch) {
            return { allowed: false, reason: 'Default deny' };
        }
        var userId = userMatch[1];
        var subpath = userMatch[2] || '';
        // Tutor full permissions on their own space
        if (isTutor(userId)) {
            return { allowed: true };
        }
        // Subpath: students/{studentId}
        var studentMatch = subpath.match(/^students\/([^\/]+)(?:\/(.*))?$/);
        if (studentMatch) {
            var studentId = studentMatch[1];
            var nested = studentMatch[2];
            // Nested notifications: students/{studentId}/notifications/{notifId}
            if (nested && nested.startsWith('notifications/')) {
                if (method === 'get' || method === 'list') {
                    return { allowed: isStudent(userId, studentId) };
                }
                if (method === 'update') {
                    if (!isStudent(userId, studentId))
                        return { allowed: false };
                    var allowedFields_1 = ['read', 'readAt'];
                    var changedKeys = Object.keys(updateData || {});
                    var isAllowed = changedKeys.every(function (k) { return allowedFields_1.includes(k); });
                    return { allowed: isAllowed, reason: isAllowed ? undefined : 'Modifying restricted notification fields' };
                }
                return { allowed: false, reason: 'Student cannot create/delete personal notifications' };
            }
            // Root student doc
            if (method === 'get') {
                return { allowed: isStudent(userId, studentId) };
            }
            if (method === 'list') {
                return { allowed: false, reason: 'Student cannot list students' };
            }
            if (method === 'update') {
                if (!isStudent(userId, studentId))
                    return { allowed: false, reason: 'Not student' };
                if (!isSessionActive(userId, studentId))
                    return { allowed: false, reason: 'Session revoked' };
                var allowedFields_2 = [
                    'selectedMascot', 'activeAccessory', 'unlockedAccessories', 'claimedQuests', 'avatar', 'syncedEvents'
                ];
                var changedKeys = Object.keys(updateData || {});
                var isAllowed = changedKeys.every(function (k) { return allowedFields_2.includes(k); });
                if (!isAllowed)
                    return { allowed: false, reason: 'Updating fields outside allowlist' };
                // Ensure immutable fields were not tampered with
                if (updateData.fee !== undefined && updateData.fee !== currentDoc.fee)
                    return { allowed: false, reason: 'Cannot change fee' };
                if (updateData.status !== undefined && updateData.status !== currentDoc.status)
                    return { allowed: false, reason: 'Cannot change status' };
                return { allowed: true };
            }
            return { allowed: false, reason: 'Student cannot create/delete student profile' };
        }
        // Subpath: classes or classes/{classId}
        if (subpath === 'classes' || subpath.startsWith('classes/')) {
            if (subpath === 'classes' && method === 'list') {
                if (!isAuthenticated || ((_e = auth === null || auth === void 0 ? void 0 : auth.token) === null || _e === void 0 ? void 0 : _e.role) !== 'student' || ((_f = auth === null || auth === void 0 ? void 0 : auth.token) === null || _f === void 0 ? void 0 : _f.tutorId) !== userId) {
                    return { allowed: false, reason: 'Unauthorized list' };
                }
                // Firestore rules check: query MUST filter by studentId == auth.token.studentId
                var hasMatchingStudentFilter = queryFilters === null || queryFilters === void 0 ? void 0 : queryFilters.some(function (f) { var _a; return f.field === 'studentId' && f.op === '==' && f.value === ((_a = auth === null || auth === void 0 ? void 0 : auth.token) === null || _a === void 0 ? void 0 : _a.studentId); });
                return {
                    allowed: !!hasMatchingStudentFilter,
                    reason: hasMatchingStudentFilter ? undefined : 'Missing where studentId clause'
                };
            }
            var classMatch = subpath.match(/^classes\/([^\/]+)(?:\/(.*))?$/);
            if (classMatch) {
                var classId = classMatch[1];
                var nested = classMatch[2];
                // Nested subcollections
                if (nested) {
                    var parentClass = this.getDoc("users/".concat(userId, "/classes/").concat(classId));
                    var hasParentAccess = isClassOwner(userId, parentClass);
                    if (nested.startsWith('chunks/') || nested.startsWith('quizChunks/')) {
                        if (method === 'get' || method === 'list') {
                            return { allowed: hasParentAccess };
                        }
                        return { allowed: false, reason: 'Chunks are read-only for students' };
                    }
                    if (nested.startsWith('studentChunks/')) {
                        if (method === 'get' || method === 'list') {
                            return { allowed: hasParentAccess };
                        }
                        // LOCKED: Students can NEVER write/update/delete studentChunks
                        return { allowed: false, reason: 'Legacy studentChunks are locked for writing' };
                    }
                }
                // Root class doc
                if (method === 'get') {
                    return { allowed: isClassOwner(userId, currentDoc) };
                }
                if (method === 'list') {
                    if (!isAuthenticated || ((_g = auth === null || auth === void 0 ? void 0 : auth.token) === null || _g === void 0 ? void 0 : _g.role) !== 'student' || ((_h = auth === null || auth === void 0 ? void 0 : auth.token) === null || _h === void 0 ? void 0 : _h.tutorId) !== userId) {
                        return { allowed: false, reason: 'Unauthorized list' };
                    }
                    // Firestore rules check: query MUST filter by studentId == auth.token.studentId
                    var hasMatchingStudentFilter = queryFilters === null || queryFilters === void 0 ? void 0 : queryFilters.some(function (f) { var _a; return f.field === 'studentId' && f.op === '==' && f.value === ((_a = auth === null || auth === void 0 ? void 0 : auth.token) === null || _a === void 0 ? void 0 : _a.studentId); });
                    return {
                        allowed: !!hasMatchingStudentFilter,
                        reason: hasMatchingStudentFilter ? undefined : 'Missing where studentId clause'
                    };
                }
                if (method === 'update') {
                    if (!isClassOwner(userId, currentDoc))
                        return { allowed: false, reason: 'Not class owner' };
                    if (!isSessionActive(userId, currentDoc.studentId))
                        return { allowed: false, reason: 'Session revoked' };
                    var allowedKeys_1 = ['studentSubmission', 'studentQuizSubmission', 'homeworkDownloaded', 'homeworkDownloadedAt'];
                    var keys = Object.keys(updateData || {});
                    var isAllowlisted = keys.every(function (k) { return allowedKeys_1.includes(k); });
                    if (!isAllowlisted)
                        return { allowed: false, reason: 'Updating fields outside allowed keys' };
                    // Immutable fields guard
                    if (updateData.isPaid !== undefined && updateData.isPaid !== currentDoc.isPaid)
                        return { allowed: false, reason: 'Cannot change isPaid' };
                    if (updateData.teacherFeedback !== undefined && JSON.stringify(updateData.teacherFeedback) !== JSON.stringify(currentDoc.teacherFeedback)) {
                        return { allowed: false, reason: 'Cannot modify teacherFeedback' };
                    }
                    // Revision integrity guard
                    if (updateData.studentSubmission) {
                        var rev = updateData.studentSubmission.revision;
                        if (typeof rev !== 'number' || rev < 0)
                            return { allowed: false, reason: 'Invalid revision' };
                        var curRev = ((_j = currentDoc === null || currentDoc === void 0 ? void 0 : currentDoc.studentSubmission) === null || _j === void 0 ? void 0 : _j.revision) || 0;
                        if (rev < curRev)
                            return { allowed: false, reason: 'Revision cannot decrease' };
                    }
                    // Quiz score tamper guard
                    if (updateData.studentQuizSubmission) {
                        if ((currentDoc === null || currentDoc === void 0 ? void 0 : currentDoc.studentQuizSubmission) && !currentDoc.studentQuizSubmission.isDraft) {
                            if (updateData.studentQuizSubmission.score !== currentDoc.studentQuizSubmission.score) {
                                return { allowed: false, reason: 'Cannot tamper with existing score' };
                            }
                        }
                    }
                    return { allowed: true };
                }
                return { allowed: false, reason: 'Student cannot create/delete classes' };
            }
        }
        // Subpath: notifications/{notifId} (Tutor notifications)
        if (subpath.startsWith('notifications/')) {
            if (method === 'create') {
                var isAuthStudent = isAuthenticated &&
                    ((_k = auth === null || auth === void 0 ? void 0 : auth.token) === null || _k === void 0 ? void 0 : _k.role) === 'student' &&
                    ((_l = auth === null || auth === void 0 ? void 0 : auth.token) === null || _l === void 0 ? void 0 : _l.tutorId) === userId &&
                    (updateData === null || updateData === void 0 ? void 0 : updateData.studentId) === ((_m = auth === null || auth === void 0 ? void 0 : auth.token) === null || _m === void 0 ? void 0 : _m.studentId);
                var allowedTypes = ['homework_submit', 'homework_draft', 'booking_created', 'booking_cancelled'];
                var isValidType = allowedTypes.includes(updateData === null || updateData === void 0 ? void 0 : updateData.type);
                return { allowed: isAuthStudent && isValidType, reason: 'Invalid tutor notification creation' };
            }
            return { allowed: false, reason: 'Only tutor can read/update/delete notifications' };
        }
        // Subpath: settings
        if (subpath.startsWith('settings/')) {
            if (method === 'get') {
                var isAuthStudent = isAuthenticated && ((_o = auth === null || auth === void 0 ? void 0 : auth.token) === null || _o === void 0 ? void 0 : _o.role) === 'student' && ((_p = auth === null || auth === void 0 ? void 0 : auth.token) === null || _p === void 0 ? void 0 : _p.tutorId) === userId;
                return { allowed: isAuthStudent };
            }
            return { allowed: false, reason: 'Settings are read-only' };
        }
        // Finance collections: groups, transactions, financeHistory, salarySlips, goals
        var restrictedCollections = ['groups', 'transactions', 'financeHistory', 'salarySlips', 'goals'];
        if (restrictedCollections.some(function (c) { return subpath.startsWith("".concat(c, "/")); })) {
            return { allowed: false, reason: 'Restricted tutor internal collection' };
        }
        return { allowed: false, reason: 'Default deny' };
    };
    return RulesEvaluator;
}());
exports.RulesEvaluator = RulesEvaluator;
