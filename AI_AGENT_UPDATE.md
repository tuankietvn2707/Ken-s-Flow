# TutorFlow v1.34.0 — Tạo bài tập AI và agent hỗ trợ

## Các thay đổi chính

- Đọc văn bản dán, TXT UTF-8 và DOCX thành nội dung nguồn thực sự. Giữ ảnh/PDF trong yêu cầu gửi tới Gemini. Có thể dùng văn bản dán cùng file.
- Dùng đầu ra JSON có schema, kiểm tra đủ số câu, 4 lựa chọn khác nhau, vị trí đáp án, lời giải thích, ô trống cloze và bộ từ sắp xếp câu. Đầu ra hỏng được yêu cầu sửa tối đa một lần.
- Hỗ trợ 1–50 câu trên giao diện; chia thành nhóm tối đa 8 câu để mỗi yêu cầu ngắn hơn. Không lặng lẽ giảm 50 câu xuống 30 câu.
- Agent biên soạn nhận yêu cầu và tài liệu; agent rà soát nhận lại bản soạn cùng nguồn để kiểm tra và sửa. Đây là hai vai trò trong quy trình có giới hạn, dùng các API đã cấu hình; không cài framework agent riêng và không tự giao bài cho học viên.
- Agent rà soát là tùy chọn, mặc định bật. Nếu rà soát không hoàn tất, giữ bản soạn đã qua kiểm tra cấu trúc và hiển thị cảnh báo rõ. Không đánh dấu bộ câu hỏi đó là đã rà soát.
- Có nút dừng, tiến độ theo số câu thực tế, chặn nhấp gửi hai lần, huỷ yêu cầu khi đổi bài/đóng màn hình và giữ các nhóm đã tạo nếu nhóm tiếp theo lỗi.
- Không tạo TTS cho từng câu trong lúc soạn đề. Âm thanh được tạo khi bấm nghe bằng luồng TTS sẵn có.
- Lỗi mạng, hạn mức, thiếu key, nguồn không hỗ trợ và timeout được trả thành thông báo dễ hiểu. Mỗi phản hồi có mã request để đối chiếu log; log mới không ghi API key hoặc nội dung nguồn.
- Đọc `.env.local` và `.env` khi chạy máy chủ; cấu hình thời lượng function Vercel 60 giây, ngân sách mỗi yêu cầu tạo đề 52 giây. Sửa wildcard production cho Express 5.
- Cập nhật các nơi hiển thị phiên bản và đồng bộ package-lock.

## Cách dùng

1. Mở **Bài tập** → tạo bài hoặc chỉnh sửa bài.
2. Nhập chủ đề/yêu cầu, dán nội dung hoặc chọn PDF/DOCX/TXT/ảnh. Mỗi file tối đa 2 MB; văn bản nguồn tối đa 60.000 ký tự. File `.doc` cũ cần lưu lại thành `.docx`.
3. Chọn số câu từ 1 đến 50. Bật **Agent hỗ trợ soạn và rà soát** để có thêm bước đối chiếu đề–đáp án. Chế độ này dùng thêm lượt gọi API và thời gian.
4. Bấm tạo. Kiểm tra câu hỏi, đáp án và lời giải thích trước khi lưu/giao bài. Việc agent rà soát không bảo đảm tuyệt đối độ chính xác sư phạm.
5. Nếu một nhóm sau lỗi, các nhóm trước vẫn còn trong bài. Chọn số câu còn thiếu để bổ sung. Nếu nguồn quá ngắn dẫn tới câu trùng, bổ sung nội dung hoặc yêu cầu rõ hơn.

## Đưa bản sửa vào Google AI Studio

- Giải nén bộ mã nguồn. Áp dụng các file mới/sửa bên dưới vào dự án AI Studio hiện tại, hoặc dùng một bản dự án sao chép để kiểm tra trước. Không đưa `node_modules` lên dự án.
- Nếu dùng trợ lý code của AI Studio, có thể gửi kèm các file mới/sửa và yêu cầu: “Áp dụng đúng bản sửa v1.34.0 trong các file đính kèm. Giữ nguyên những phần khác, không viết lại quy trình tạo quiz theo cách cũ.”
- Chạy `npm ci`, `npm run lint`, `npm run test:quiz-ai`, rồi `npm run build`.
- Kiểm tra tạo đề bằng chính API key/tài khoản đang dùng, sau đó triển khai lại dự án để website nhận code mới. Thay đổi trong bộ mã nguồn này không tự cập nhật website đang chạy.

### File mới

```text
src/types/quizGeneration.ts
src/server/ai/quizAgent.ts
src/server/ai/quizSource.ts
src/server/ai/quizProvider.ts
src/server/ai/quizRoute.ts
src/services/quizGenerationService.ts
src/components/homework/QuizAgentControls.tsx
tests/quizGeneration.test.ts
tests/quizGenerationHttp.test.ts
tests/fixtures/quiz-source.docx
AI_AGENT_UPDATE.md
```

### File đã sửa

```text
src/server/apiRoutes.ts
src/components/HomeworkManagement.tsx
src/App.tsx
src/components/StudentPortal.tsx
src/components/ClientPortal.tsx
src/components/AppUpdateModal.tsx
server.ts
api/index.ts
package.json
package-lock.json
vercel.json
.env.example
```

## Cấu hình API

Chạy local: sao chép `.env.example` thành `.env.local`, điền key. Trên AI Studio/Vercel dùng Secrets hoặc Environment Variables. Không dán API key vào React hoặc commit file môi trường có key.

```dotenv
GEMINI_API_KEY=your_key
# Tùy chọn:
GEMINI_API_KEY_BACKUP=
OPENAI_API_KEY=
AI_QUIZ_GEMINI_MODELS=gemini-3.8-flash,gemini-3.5-flash-lite
AI_QUIZ_OPENAI_MODEL=gpt-4o-mini
```

- Có thể đổi danh sách model theo model mà tài khoản của bạn được phép dùng. Mỗi vai trò có số lần thử hữu hạn và cùng bị giới hạn bởi thời gian của yêu cầu.
- OpenAI được dùng dự phòng cho nguồn văn bản và JPG/PNG/WebP. PDF/HEIC cần Gemini trong bản này; hệ thống không được bỏ file đi để tạo bài từ chủ đề chung.
- Các test tự động dùng dữ liệu và phản hồi mô phỏng, không tiêu thụ API trả phí. Cần kiểm tra thêm chất lượng soạn bài, quota và quyền model bằng tài khoản triển khai thực tế.

## Phạm vi

Bản này sửa quy trình **tạo bài tập AI**. Các vấn đề phân quyền portal, chữ ký bài nộp, lưu file chia nhỏ và đơn giá lịch sử trong lần rà soát trước cần được xử lý bằng một thay đổi riêng; không xem việc các test tạo đề đạt là xác nhận toàn bộ ứng dụng đã an toàn.

## Tài liệu đối chiếu

- [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output)
- [Google GenAI GenerateContentConfig](https://googleapis.github.io/js-genai/release_docs/interfaces/types.GenerateContentConfig.html)
- [Gemini models](https://ai.google.dev/gemini-api/docs/models)
- [Vercel maximum duration](https://vercel.com/docs/functions/configuring-functions/duration)
