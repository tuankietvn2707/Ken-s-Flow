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
exports.ControlledTestDoubleTokenSigner = exports.AdminSdkCustomTokenSigner = void 0;
exports.buildStudentUid = buildStudentUid;
var app_1 = require("firebase-admin/app");
var auth_1 = require("firebase-admin/auth");
/**
 * Định dạng UID duy nhất, an toàn, không trùng với UID giáo viên
 * Prefix "student:" đảm bảo không đụng auth.users của giáo viên
 */
function buildStudentUid(tutorId, studentId) {
    return "student:".concat(tutorId, ":").concat(studentId);
}
/**
 * Signer sử dụng Firebase Admin SDK chính thức
 * Hoạt động khi có GOOGLE_APPLICATION_CREDENTIALS hoặc FIREBASE_AUTH_EMULATOR_HOST
 */
var AdminSdkCustomTokenSigner = /** @class */ (function () {
    function AdminSdkCustomTokenSigner(app) {
        if (!(0, app_1.getApps)().length) {
            (0, app_1.initializeApp)({
                projectId: process.env.FIREBASE_PROJECT_ID || 'demo-tutorflow-security-testing',
            });
        }
        this.auth = (0, auth_1.getAuth)(app);
    }
    AdminSdkCustomTokenSigner.prototype.createCustomToken = function (uid, claims) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.auth.createCustomToken(uid, claims)];
                    case 1: return [2 /*return*/, _a.sent()];
                }
            });
        });
    };
    return AdminSdkCustomTokenSigner;
}());
exports.AdminSdkCustomTokenSigner = AdminSdkCustomTokenSigner;
/**
 * Controlled Test Double Signer
 * Sử dụng khi chạy trong môi trường Unit Test biệt lập không có Admin Service Account thực
 * Tạo định dạng JWT có chữ ký HMAC-SHA256 để kiểm thử giải mã và claims
 */
var ControlledTestDoubleTokenSigner = /** @class */ (function () {
    function ControlledTestDoubleTokenSigner(secret) {
        if (secret === void 0) { secret = 'test-double-poc-hmac-secret-32-bytes!'; }
        this.secret = secret;
    }
    ControlledTestDoubleTokenSigner.prototype.createCustomToken = function (uid, claims) {
        return __awaiter(this, void 0, void 0, function () {
            var header, now, payload, crypto, signature;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
                        now = Math.floor(Date.now() / 1000);
                        payload = Buffer.from(JSON.stringify({
                            uid: uid,
                            sub: uid,
                            iss: 'firebase-auth-poc-test-double',
                            aud: 'https://identitytoolkit.googleapis.com/google.identitytoolkit.v1.IdentityToolkit',
                            iat: now,
                            exp: now + 3600,
                            claims: {
                                role: claims.role,
                                tutorId: claims.tutorId,
                                studentId: claims.studentId,
                                sessionVersion: claims.sessionVersion,
                            }
                        })).toString('base64url');
                        return [4 /*yield*/, Promise.resolve().then(function () { return require('node:crypto'); })];
                    case 1:
                        crypto = _a.sent();
                        signature = crypto
                            .createHmac('sha256', this.secret)
                            .update("".concat(header, ".").concat(payload))
                            .digest('base64url');
                        return [2 /*return*/, "".concat(header, ".").concat(payload, ".").concat(signature)];
                }
            });
        });
    };
    ControlledTestDoubleTokenSigner.prototype.verifyCustomTokenTestDouble = function (token) {
        try {
            var parts = token.split('.');
            if (parts.length !== 3)
                return null;
            var payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
            return {
                uid: payload.uid,
                claims: payload.claims,
            };
        }
        catch (_a) {
            return null;
        }
    };
    return ControlledTestDoubleTokenSigner;
}());
exports.ControlledTestDoubleTokenSigner = ControlledTestDoubleTokenSigner;
