#!/usr/bin/env bash
# security-poc/run-local-emulator-tests.sh
# Hướng dẫn và script chạy kiểm thử Firestore Emulator 100% trên môi trường local của bạn

set -e

echo "=========================================================================="
echo " KEN'S TUTORFLOW — LOCAL FIRESTORE RULES EMULATOR TEST RUNNER"
echo " GIAI ĐOẠN 2C.2C.1V-R2 — CHẠY TRỰC TIẾP TRÊN LOCAL EMULATOR CHÍNH THỨC"
echo "=========================================================================="

# 1. Kiểm tra Java Runtime
if ! command -v java &> /dev/null; then
    echo "❌ LỖI: Java Runtime chưa được cài đặt trên máy của bạn."
    echo "Firebase Local Emulator Suite yêu cầu Java Runtime Environment (JRE/JDK 21+)."
    echo "Vui lòng cài đặt: sudo apt install openjdk-21-jre-headless"
    exit 1
fi

echo "✅ Java Runtime: $(java -version 2>&1 | head -n 1)"

# 2. Kiểm tra Firebase CLI
if ! command -v firebase &> /dev/null; then
    echo "❌ LỖI: Firebase CLI chưa được cài đặt."
    echo "Cài đặt bằng lệnh: npm install -g firebase-tools"
    exit 1
fi

echo "✅ Firebase CLI version: $(firebase --version)"

# 3. Cài đặt test dependencies nếu chưa có
if ! npm list @firebase/rules-unit-testing &> /dev/null; then
    echo "📦 Đang cài đặt @firebase/rules-unit-testing..."
    npm install -D @firebase/rules-unit-testing
fi

# 4. Thực thi Emulator Suite với cấu hình riêng biệt không chạm production
echo "🚀 Đang khởi động Firestore Emulator và thực thi 40 test cases..."
firebase --config /app/applet/security-poc/firebase.test.json emulators:exec --only firestore --project demo-tutorflow-security-testing "npx tsx /app/applet/security-poc/emulator.test.ts"

echo "🎉 Hoàn tất kiểm thử Firestore Emulator cục bộ!"
