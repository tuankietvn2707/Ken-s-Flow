"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudentAuthController = void 0;
var tokenService_js_1 = require("./tokenService.js");
var tokenSigner_js_1 = require("./tokenSigner.js");
var studentSafeContracts_js_1 = require("./studentSafeContracts.js");
/**
 * Backend Auth Controller cho Student Session
 */
var StudentAuthController = /** @class */ (function () {
    function StudentAuthController(studentRepo, tokenSigner) {
        this.studentRepo = studentRepo;
        this.tokenSigner = tokenSigner;
        this.rateLimitMap = new Map();
    }
    /**
     * Endpoint POC: POST /api/student/session/verify
     */
    StudentAuthController.prototype.verifySession = function (reqBody_1) {
        return __awaiter(this, arguments, void 0, function (reqBody, clientIp) {
            var headers, now, rateData, tutorId, studentId, portalToken, cleanTutorId, cleanStudentId, cleanToken, student, storedHash, isMatch, expiresTime, sessionVersion, uid, claims, customToken, studentSafeProfile;
            if (clientIp === void 0) { clientIp = '127.0.0.1'; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        headers = {
                            'Content-Type': 'application/json',
                            'Cache-Control': 'no-store, no-cache, must-revalidate, private',
                            'Pragma': 'no-cache',
                            'X-Content-Type-Options': 'nosniff',
                            'X-Frame-Options': 'DENY',
                        };
                        now = Date.now();
                        rateData = this.rateLimitMap.get(clientIp) || { count: 0, resetAt: now + 60000 };
                        if (now > rateData.resetAt) {
                            rateData.count = 0;
                            rateData.resetAt = now + 60000;
                        }
                        rateData.count++;
                        this.rateLimitMap.set(clientIp, rateData);
                        if (rateData.count > 15) { // Giới hạn 15 req/phút
                            return [2 /*return*/, {
                                    status: 429,
                                    headers: headers,
                                    body: {
                                        ok: false,
                                        code: 'AUTH_RATE_LIMITED',
                                        error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau giây lát.',
                                    },
                                }];
                        }
                        // 2. Kiểm tra cấu trúc request & kiểu dữ liệu
                        if (!reqBody || typeof reqBody !== 'object') {
                            return [2 /*return*/, {
                                    status: 400,
                                    headers: headers,
                                    body: { ok: false, code: 'AUTH_INVALID_REQUEST', error: 'Yêu cầu không hợp lệ.' },
                                }];
                        }
                        tutorId = reqBody.tutorId, studentId = reqBody.studentId, portalToken = reqBody.portalToken;
                        // 3. Giới hạn độ dài input & Format validation (phòng chống DoS và Injection)
                        if (typeof tutorId !== 'string' || tutorId.trim().length === 0 || tutorId.length > 64 ||
                            typeof studentId !== 'string' || studentId.trim().length === 0 || studentId.length > 64 ||
                            typeof portalToken !== 'string' || portalToken.trim().length === 0 || portalToken.length > 128) {
                            return [2 /*return*/, {
                                    status: 400,
                                    headers: headers,
                                    body: { ok: false, code: 'AUTH_INVALID_INPUT', error: 'Thông tin xác thực không đúng định dạng.' },
                                }];
                        }
                        cleanTutorId = tutorId.trim();
                        cleanStudentId = studentId.trim();
                        cleanToken = portalToken.trim();
                        // 4. Kiểm tra token format cơ bản (Prefix tf_st_, URL-safe Base64)
                        if (!(0, tokenService_js_1.isValidTokenFormat)(cleanToken)) {
                            // Tuyệt đối không log token thô
                            return [2 /*return*/, {
                                    status: 401,
                                    headers: headers,
                                    body: { ok: false, code: 'AUTH_INVALID_CREDENTIALS', error: 'Liên kết truy cập không hợp lệ hoặc đã hết hạn.' },
                                }];
                        }
                        return [4 /*yield*/, this.studentRepo.getStudent(cleanTutorId, cleanStudentId)];
                    case 1:
                        student = _a.sent();
                        if (!student) {
                            // Trả cùng một thông báo lỗi để chống User Enumeration
                            return [2 /*return*/, {
                                    status: 401,
                                    headers: headers,
                                    body: { ok: false, code: 'AUTH_INVALID_CREDENTIALS', error: 'Liên kết truy cập không hợp lệ hoặc đã hết hạn.' },
                                }];
                        }
                        // 6. Kiểm tra trạng thái học viên
                        if (student.status !== 'active') {
                            return [2 /*return*/, {
                                    status: 403,
                                    headers: headers,
                                    body: { ok: false, code: 'AUTH_STUDENT_INACTIVE', error: 'Tài khoản học viên hiện đang bị tạm khóa.' },
                                }];
                        }
                        storedHash = student.portalTokenHash;
                        if (!storedHash || typeof storedHash !== 'string') {
                            return [2 /*return*/, {
                                    status: 401,
                                    headers: headers,
                                    body: { ok: false, code: 'AUTH_INVALID_CREDENTIALS', error: 'Liên kết truy cập không hợp lệ hoặc đã hết hạn.' },
                                }];
                        }
                        isMatch = (0, tokenService_js_1.verifyTokenHashConstantTime)(cleanToken, storedHash);
                        if (!isMatch) {
                            return [2 /*return*/, {
                                    status: 401,
                                    headers: headers,
                                    body: { ok: false, code: 'AUTH_INVALID_CREDENTIALS', error: 'Liên kết truy cập không hợp lệ hoặc đã hết hạn.' },
                                }];
                        }
                        // 8. Kiểm tra thời hạn Token (TTL)
                        if (student.tokenExpiresAt) {
                            expiresTime = new Date(student.tokenExpiresAt).getTime();
                            if (!isNaN(expiresTime) && Date.now() > expiresTime) {
                                return [2 /*return*/, {
                                        status: 401,
                                        headers: headers,
                                        body: { ok: false, code: 'AUTH_TOKEN_EXPIRED', error: 'Liên kết truy cập đã hết hạn. Vui lòng liên hệ gia sư để nhận link mới.' },
                                    }];
                            }
                        }
                        sessionVersion = typeof student.sessionVersion === 'number' ? student.sessionVersion : 1;
                        if (sessionVersion < 1) {
                            return [2 /*return*/, {
                                    status: 403,
                                    headers: headers,
                                    body: { ok: false, code: 'AUTH_SESSION_REVOKED', error: 'Phiên truy cập đã bị thu hồi.' },
                                }];
                        }
                        uid = (0, tokenSigner_js_1.buildStudentUid)(cleanTutorId, cleanStudentId);
                        claims = {
                            role: 'student',
                            tutorId: cleanTutorId,
                            studentId: cleanStudentId,
                            sessionVersion: sessionVersion,
                        };
                        return [4 /*yield*/, this.tokenSigner.createCustomToken(uid, claims)];
                    case 2:
                        customToken = _a.sent();
                        studentSafeProfile = (0, studentSafeContracts_js_1.toStudentSafeProfile)(student);
                        return [2 /*return*/, {
                                status: 200,
                                headers: headers,
                                body: {
                                    ok: true,
                                    customToken: customToken,
                                    studentSafeProfile: studentSafeProfile,
                                },
                            }];
                }
            });
        });
    };
    return StudentAuthController;
}());
exports.StudentAuthController = StudentAuthController;
