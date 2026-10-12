"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TOKEN_CONFIG = void 0;
exports.generateStudentAccessToken = generateStudentAccessToken;
exports.hashStudentAccessToken = hashStudentAccessToken;
exports.verifyTokenHashConstantTime = verifyTokenHashConstantTime;
exports.isValidTokenFormat = isValidTokenFormat;
var node_crypto_1 = require("node:crypto");
/**
 * Cấu hình bảo mật Token
 * - 256-bit cryptographic entropy (32 bytes ngẫu nhiên)
 * - URL-safe Base64 encoding (không ký tự +, /, =)
 * - SHA-256 hash lưu trữ (Firestore không bao giờ lưu raw token)
 */
exports.TOKEN_CONFIG = {
    ENTROPY_BYTES: 32, // 256 bits
    DEFAULT_TTL_DAYS: 90, // Thời hạn mặc định 90 ngày
    PREFIX: 'tf_st_', // Prefix nhận diện token học viên TutorFlow
};
/**
 * Tạo Secure Student Access Token với CSPRNG (crypto.randomBytes)
 * Tuyệt đối không dùng Math.random(), không dùng tutorId/studentId làm secret
 */
function generateStudentAccessToken(ttlDays) {
    if (ttlDays === void 0) { ttlDays = exports.TOKEN_CONFIG.DEFAULT_TTL_DAYS; }
    var randomBytes = node_crypto_1.default.randomBytes(exports.TOKEN_CONFIG.ENTROPY_BYTES);
    // Base64URL encoding (RFC 4648 §5)
    var base64UrlToken = randomBytes
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    var rawToken = "".concat(exports.TOKEN_CONFIG.PREFIX).concat(base64UrlToken);
    var tokenHash = hashStudentAccessToken(rawToken);
    var now = new Date();
    var expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);
    return {
        rawToken: rawToken,
        tokenHash: tokenHash,
        issuedAt: now.toISOString(),
        expiresAt: expires.toISOString(),
    };
}
/**
 * Băm token bằng SHA-256 an toàn
 * Toàn bộ so sánh hash phải dùng timingSafeEqual để chống Timing Attack
 */
function hashStudentAccessToken(rawToken) {
    if (!rawToken || typeof rawToken !== 'string') {
        throw new Error('Invalid token format');
    }
    return node_crypto_1.default.createHash('sha256').update(rawToken.trim()).digest('hex');
}
/**
 * Xác minh token an toàn chống timing attack
 */
function verifyTokenHashConstantTime(rawToken, storedHash) {
    if (!rawToken || !storedHash)
        return false;
    try {
        var computedHash = hashStudentAccessToken(rawToken);
        var bufA = Buffer.from(computedHash, 'utf8');
        var bufB = Buffer.from(storedHash, 'utf8');
        if (bufA.length !== bufB.length)
            return false;
        return node_crypto_1.default.timingSafeEqual(bufA, bufB);
    }
    catch (_a) {
        return false;
    }
}
/**
 * Kiểm tra cấu trúc token format trước khi xử lý sâu
 */
function isValidTokenFormat(rawToken) {
    if (typeof rawToken !== 'string')
        return false;
    var trimmed = rawToken.trim();
    // Prefix 'tf_st_' + 43 ký tự Base64URL (cho 32 bytes) = 49 ký tự
    // Cho phép linh hoạt từ 40 đến 128 ký tự an toàn
    var regex = /^tf_st_[A-Za-z0-9_-]{40,100}$/;
    return regex.test(trimmed);
}
