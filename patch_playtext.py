import re

# 1. Patch HomeworkManagement.tsx
with open('src/components/HomeworkManagement.tsx', 'r') as f:
    content = f.read()

func_def_pattern = r"const playTextToSpeech = \(text: string, rate: number = 1\.0\) => \{.*?\n\};\n"
content = re.sub(func_def_pattern, "", content, flags=re.DOTALL)

# Add import
import_stmt = "import { playTextToSpeech } from '../utils/audioUtils';\n"
content = content.replace("import { HomeworkQuiz, QuizQuestion } from '../../types';", "import { HomeworkQuiz, QuizQuestion } from '../../types';\n" + import_stmt)

with open('src/components/HomeworkManagement.tsx', 'w') as f:
    f.write(content)

# 2. Patch DuolingoQuiz.tsx
with open('src/components/student-portal/DuolingoQuiz.tsx', 'r') as f:
    content = f.read()

# Add import
content = content.replace("import { soundEffects } from '../../utils/soundEffects';", "import { soundEffects } from '../../utils/soundEffects';\nimport { playTextToSpeech } from '../../utils/audioUtils';")

with open('src/components/student-portal/DuolingoQuiz.tsx', 'w') as f:
    f.write(content)
