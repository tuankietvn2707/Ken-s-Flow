"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMockDatabase = createMockDatabase;
var tokenService_js_1 = require("./tokenService.js");
function createMockDatabase() {
    // 1. Tạo Token hợp lệ cho Student A
    var tokenA = (0, tokenService_js_1.generateStudentAccessToken)(90);
    // 2. Tạo Token hết hạn cho Student A
    var expiredGen = (0, tokenService_js_1.generateStudentAccessToken)(-1); // Hết hạn ngày hôm qua
    // 3. Tạo Token đã bị thu hồi (sessionVersion = 0)
    var revokedGen = (0, tokenService_js_1.generateStudentAccessToken)(90);
    var store = {
        tutor_001: {
            student_001: {
                id: 'student_001',
                name: 'Nguyen Van A',
                status: 'active',
                fee: 250000,
                feeCycle: 8,
                notes: 'Ghi chú bí mật của gia sư về học viên A - KHÔNG ĐƯỢC LỘ',
                portalTokenHash: tokenA.tokenHash,
                tokenExpiresAt: tokenA.expiresAt,
                sessionVersion: 1,
                selectedMascot: 'owl',
                gems: 100,
            },
            student_expired: {
                id: 'student_expired',
                name: 'Hoc Vien Het Han',
                status: 'active',
                fee: 300000,
                notes: 'Hết hạn token',
                portalTokenHash: expiredGen.tokenHash,
                tokenExpiresAt: expiredGen.expiresAt,
                sessionVersion: 1,
            },
            student_revoked: {
                id: 'student_revoked',
                name: 'Hoc Vien Thu Hoi Phien',
                status: 'active',
                fee: 280000,
                notes: 'Đã bị gia sư bấm thu hồi phiên',
                portalTokenHash: revokedGen.tokenHash,
                tokenExpiresAt: revokedGen.expiresAt,
                sessionVersion: 0, // Bị thu hồi
            },
            student_inactive: {
                id: 'student_inactive',
                name: 'Hoc Vien Nghi Hoc',
                status: 'archived', // Inactive
                fee: 200000,
                portalTokenHash: (0, tokenService_js_1.hashStudentAccessToken)('tf_st_inactive_dummy_token_hash_for_testing_1234567890'),
                sessionVersion: 1,
            },
            student_002: {
                id: 'student_002',
                name: 'Tran Thi B',
                status: 'active',
                fee: 320000,
                notes: 'Học viên B',
                portalTokenHash: (0, tokenService_js_1.hashStudentAccessToken)('tf_st_student_b_dummy_token_hash_for_testing_1234567890'),
                sessionVersion: 1,
            },
        },
        tutor_002: {
            student_999: {
                id: 'student_999',
                name: 'Học viên của Gia sư 2',
                status: 'active',
                fee: 500000,
                sessionVersion: 1,
            },
        },
    };
    return {
        store: store,
        validToken: tokenA.rawToken,
        expiredToken: expiredGen.rawToken,
        revokedToken: revokedGen.rawToken,
    };
}
