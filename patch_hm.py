import re

with open('src/components/HomeworkManagement.tsx', 'r') as f:
    content = f.read()

# Add to general quiz type selector (there are two places: new question and existing question)
content = content.replace(
    "{ id: 'audio', label: 'Ghi âm' }",
    "{ id: 'audio', label: 'Ghi âm' },\n                                    { id: 'listen-fill', label: 'Nghe & Điền' }"
)

# Wait, there's the default new question
content = content.replace(
    "{ id: 'audio', label: 'Ghi âm' }",
    "{ id: 'audio', label: 'Ghi âm' },\n                                        { id: 'listen-fill', label: 'Nghe & Điền' }"
)

with open('src/components/HomeworkManagement.tsx', 'w') as f:
    f.write(content)
