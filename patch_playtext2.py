with open('src/components/HomeworkManagement.tsx', 'r') as f:
    content = f.read()

import_stmt = "import { playTextToSpeech } from '../utils/audioUtils';\n"
if "playTextToSpeech" not in content[:1000]:
    content = content.replace("import { soundEffects } from '../utils/soundEffects';", "import { soundEffects } from '../utils/soundEffects';\n" + import_stmt)

with open('src/components/HomeworkManagement.tsx', 'w') as f:
    f.write(content)
