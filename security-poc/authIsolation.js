"use strict";
/**
 * Kiến trúc Cô lập Firebase Auth Instance cho StudentPortal
 *
 * VẤN ĐỀ TRÊN CLIENT:
 * Nếu dùng chung default Firebase App (getAuth()), khi học viên đăng nhập bằng
 * signInWithCustomToken, phiên đăng nhập của GIÁO VIÊN trên cùng trình duyệt/PWA
 * sẽ bị ghi đè (logout gia sư).
 *
 * GIẢI PHÁP KIẾN TRÚC:
 * 1. Khởi tạo một Firebase App phụ (Secondary Firebase App): 'student-portal-app'.
 * 2. Cấu hình browserSessionPersistence hoặc inMemoryPersistence cho Student App
 *    để phiên của học viên:
 *    - Không lưu vào localStorage dùng chung của Gia sư.
 *    - Không làm thay đổi auth state của default Firebase App (giữ nguyên phiên gia sư).
 *    - Khi đóng tab học viên, phiên gia sư không bị ảnh hưởng.
 *    - Khi học viên refresh hoặc logout, phiên gia sư độc lập hoàn toàn.
 */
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
exports.STUDENT_APP_NAME = void 0;
exports.createIsolatedStudentAuthClient = createIsolatedStudentAuthClient;
exports.STUDENT_APP_NAME = 'student-portal-auth-isolated';
/**
 * Mô phỏng logic khởi tạo Secondary App và Auth cho StudentPortal
 * (Dùng cho POC và áp dụng ở StudentPortal sau khi nghiệm thu)
 */
function createIsolatedStudentAuthClient(config, getAppFn, initializeAppFn, getAuthFn, setPersistenceFn, browserSessionPersistence) {
    var studentApp;
    try {
        studentApp = getAppFn(exports.STUDENT_APP_NAME);
    }
    catch (_a) {
        studentApp = initializeAppFn(config, exports.STUDENT_APP_NAME);
    }
    var studentAuth = getAuthFn(studentApp);
    return {
        studentApp: studentApp,
        studentAuth: studentAuth,
        ensureSessionPersistence: function () {
            return __awaiter(this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            if (!(setPersistenceFn && browserSessionPersistence)) return [3 /*break*/, 2];
                            return [4 /*yield*/, setPersistenceFn(studentAuth, browserSessionPersistence)];
                        case 1:
                            _a.sent();
                            _a.label = 2;
                        case 2: return [2 /*return*/];
                    }
                });
            });
        },
    };
}
