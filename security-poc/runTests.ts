// security-poc/runTests.ts
// Runner thực thi và in kết quả bảng test 30 case ra terminal

import { runSecurityTestSuite } from './securityTestSuite.js';

console.log('========================================================================');
console.log(' KEN\'S TUTORFLOW — ISOLATED FIRESTORE SECURITY RULES VALIDATION SUITE');
console.log(' GIAI ĐOẠN 2C.2C.1V — CHẠY ĐỘC LẬP TRÊN ISOLATED TEST HARNESS');
console.log('========================================================================\n');

const results = runSecurityTestSuite();

let passCount = 0;
let failCount = 0;
let blockedCount = 0;

console.log('| ID | Kết quả | Kỳ vọng | Thực tế | Mô tả kịch bản kiểm thử | Ghi chú / Nguyên nhân |');
console.log('| :--- | :---: | :---: | :---: | :--- | :--- |');

for (const r of results) {
  if (r.status === 'PASS') passCount++;
  else if (r.status === 'FAIL') failCount++;
  else blockedCount++;

  const icon = r.status === 'PASS' ? '✅ PASS' : r.status === 'FAIL' ? '❌ FAIL' : '⚠️ BLOCKED';
  console.log(`| ${r.id} | ${icon} | ${r.expected} | ${r.actual} | ${r.description} | ${r.note || '—'} |`);
}

console.log('\n------------------------------------------------------------------------');
console.log(`TỔNG KẾT: ${passCount}/30 PASS (${((passCount/30)*100).toFixed(1)}%) | ${failCount} FAIL | ${blockedCount} BLOCKED`);
console.log('------------------------------------------------------------------------\n');

if (failCount === 0 && blockedCount === 0) {
  console.log('🎉 TẤT CẢ 30 TEST CASES ĐÃ ĐẠT CHUẨN XÁC MINH PHÂN QUYỀN AN TOÀN!');
} else {
  console.error('CẢNH BÁO: Vẫn còn test case thất bại hoặc bị chặn!');
  process.exit(1);
}
