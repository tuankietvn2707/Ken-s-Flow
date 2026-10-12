"use strict";
// security-poc/runTests.ts
// Runner thực thi và in kết quả bảng test 30 case ra terminal
Object.defineProperty(exports, "__esModule", { value: true });
var securityTestSuite_js_1 = require("./securityTestSuite.js");
console.log('========================================================================');
console.log(' KEN\'S TUTORFLOW — ISOLATED FIRESTORE SECURITY RULES VALIDATION SUITE');
console.log(' GIAI ĐOẠN 2C.2C.1V — CHẠY ĐỘC LẬP TRÊN ISOLATED TEST HARNESS');
console.log('========================================================================\n');
var results = (0, securityTestSuite_js_1.runSecurityTestSuite)();
var passCount = 0;
var failCount = 0;
var blockedCount = 0;
console.log('| ID | Kết quả | Kỳ vọng | Thực tế | Mô tả kịch bản kiểm thử | Ghi chú / Nguyên nhân |');
console.log('| :--- | :---: | :---: | :---: | :--- | :--- |');
for (var _i = 0, results_1 = results; _i < results_1.length; _i++) {
    var r = results_1[_i];
    if (r.status === 'PASS')
        passCount++;
    else if (r.status === 'FAIL')
        failCount++;
    else
        blockedCount++;
    var icon = r.status === 'PASS' ? '✅ PASS' : r.status === 'FAIL' ? '❌ FAIL' : '⚠️ BLOCKED';
    console.log("| ".concat(r.id, " | ").concat(icon, " | ").concat(r.expected, " | ").concat(r.actual, " | ").concat(r.description, " | ").concat(r.note || '—', " |"));
}
console.log('\n------------------------------------------------------------------------');
console.log("T\u1ED4NG K\u1EBET: ".concat(passCount, "/30 PASS (").concat(((passCount / 30) * 100).toFixed(1), "%) | ").concat(failCount, " FAIL | ").concat(blockedCount, " BLOCKED"));
console.log('------------------------------------------------------------------------\n');
if (failCount === 0 && blockedCount === 0) {
    console.log('🎉 TẤT CẢ 30 TEST CASES ĐÃ ĐẠT CHUẨN XÁC MINH PHÂN QUYỀN AN TOÀN!');
}
else {
    console.error('CẢNH BÁO: Vẫn còn test case thất bại hoặc bị chặn!');
    process.exit(1);
}
