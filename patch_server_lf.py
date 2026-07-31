with open('server.ts', 'r') as f:
    content = f.read()

content = content.replace(
    '5. Dạng sắp xếp câu (type: "ordering"): Yêu cầu học sinh sắp xếp các từ xáo trộn thành câu tiếng Anh hoàn chỉnh, đúng ngữ pháp. Đặt câu dịch tiếng Việt trong "questionText" (ví dụ: "Tôi muốn gọi một tách trà."). Đặt câu tiếng Anh hoàn chỉnh chính xác trong "correctText" (ví dụ: "I would like to order a cup of tea."). Đặt danh sách mảng chứa các từ tiếng Anh đơn lẻ của câu đó nhưng đã được xáo trộn ngẫu nhiên vào trường "options" (ví dụ: ["order", "tea.", "I", "like", "would", "a", "of", "to", "cup"]).',
    '5. Dạng sắp xếp câu (type: "ordering"): Yêu cầu học sinh sắp xếp các từ xáo trộn thành câu tiếng Anh hoàn chỉnh, đúng ngữ pháp. Đặt câu dịch tiếng Việt trong "questionText" (ví dụ: "Tôi muốn gọi một tách trà."). Đặt câu tiếng Anh hoàn chỉnh chính xác trong "correctText" (ví dụ: "I would like to order a cup of tea."). Đặt danh sách mảng chứa các từ tiếng Anh đơn lẻ của câu đó nhưng đã được xáo trộn ngẫu nhiên vào trường "options" (ví dụ: ["order", "tea.", "I", "like", "would", "a", "of", "to", "cup"]).\n6. Dạng nghe và điền (type: "listen-fill"): Câu hỏi âm thanh nghe và điền từ. Học sinh sẽ lắng nghe đoạn âm thanh câu tiếng Anh và sắp xếp các từ xáo trộn thành câu đúng. Đặt câu tiếng Anh hoàn chỉnh trong "correctText" (ví dụ: "Nice to meet you"). Đặt các từ đơn xáo trộn trong "options" (ví dụ: ["meet", "Nice", "you", "to"]). Đặt "questionText" là "Lắng nghe và sắp xếp các từ thành câu đúng:".'
)

sample_ordering = """  {
    "type": "ordering",
    "questionText": "Tôi học tiếng Anh mỗi ngày.",
    "correctText": "I study English every day",
    "options": ["English", "every", "study", "I", "day"],
    "explanation": "Cấu trúc Chủ ngữ + Động từ + Tân ngữ: **I study English** + trạng ngữ **every day**."
  }"""

sample_ordering_and_lf = """  {
    "type": "ordering",
    "questionText": "Tôi học tiếng Anh mỗi ngày.",
    "correctText": "I study English every day",
    "options": ["English", "every", "study", "I", "day"],
    "explanation": "Cấu trúc Chủ ngữ + Động từ + Tân ngữ: **I study English** + trạng ngữ **every day**."
  },
  {
    "type": "listen-fill",
    "questionText": "Lắng nghe và sắp xếp các từ thành câu đúng:",
    "correctText": "Nice to meet you",
    "options": ["meet", "Nice", "you", "to"],
    "explanation": "Câu tiếng Anh đúng trong đoạn audio là **Nice to meet you**."
  }"""

content = content.replace(sample_ordering, sample_ordering_and_lf)

content = content.replace(
    "} else if (question.type === 'ordering') {",
    "} else if (question.type === 'ordering' || question.type === 'listen-fill') {"
)

with open('server.ts', 'w') as f:
    f.write(content)

# Now copy server.ts to api/index.ts up to startServer
lines = content.split('\n')
api_lines = []
for line in lines:
    if line.startswith('async function startServer()'):
        break
    api_lines.append(line)
api_lines.append('\nexport default app;\n')

with open('api/index.ts', 'w') as f:
    f.write('\n'.join(api_lines))

